// =============================================================
// Reports & Moderation Service
// Users can report listings or accounts; admins/moderators
// review, resolve, and take moderation actions.
// =============================================================

import {
  AccountStatus,
  ListingStatus,
  ModerationActionType,
  NotificationType,
  Prisma,
  ReportReason,
  ReportStatus,
} from '@prisma/client'
import { prisma } from '@/prisma'
import { BusinessError, ConflictError, NotFoundError } from '@/shared/utils/errors'
import { parsePagination } from '@/shared/utils/pagination'
import { createNotification } from '@/modules/notifications/notifications.service'
import { logger } from '@/shared/utils/logger'
import type { Request } from 'express'

export interface CreateReportInput {
  listingId?: string
  reportedUserId?: string
  reason: ReportReason
  details?: string
}

export type ModerationActionChoice =
  | 'NONE'
  | 'REMOVE_LISTING'
  | 'WARN_USER'
  | 'SUSPEND_USER'

export interface ResolveReportInput {
  status: 'RESOLVED_ACTION_TAKEN' | 'RESOLVED_NO_ACTION' | 'DISMISSED'
  resolution?: string
  action?: ModerationActionChoice
}

const REPORT_SELECT = {
  id: true,
  reporterId: true,
  listingId: true,
  reportedUserId: true,
  reason: true,
  details: true,
  status: true,
  resolvedBy: true,
  resolvedAt: true,
  resolution: true,
  createdAt: true,
  updatedAt: true,
  reporter: {
    select: { id: true, firstName: true, lastName: true, email: true },
  },
  listing: {
    select: {
      id: true,
      title: true,
      slug: true,
      status: true,
      sellerId: true,
      images: { select: { url: true }, take: 1 },
    },
  },
  reportedUser: {
    select: { id: true, firstName: true, lastName: true, email: true, status: true },
  },
  resolver: {
    select: { id: true, firstName: true, lastName: true },
  },
} as const

// ── Create a report ───────────────────────────────────────────

export async function createReport(reporterId: string, input: CreateReportInput) {
  let targetSellerId = input.reportedUserId ?? null

  if (input.listingId) {
    const listing = await prisma.listing.findUnique({
      where: { id: input.listingId },
      select: { id: true, sellerId: true, title: true },
    })
    if (!listing) {
      throw new NotFoundError('Listing not found.', 'LISTING_NOT_FOUND')
    }
    if (listing.sellerId === reporterId) {
      throw new BusinessError('You cannot report your own listing.', 'CANNOT_REPORT_OWN')
    }
    targetSellerId = targetSellerId ?? listing.sellerId
  }

  if (input.reportedUserId) {
    if (input.reportedUserId === reporterId) {
      throw new BusinessError('You cannot report yourself.', 'CANNOT_REPORT_SELF')
    }
    const targetUser = await prisma.user.findUnique({
      where: { id: input.reportedUserId },
      select: { id: true },
    })
    if (!targetUser) {
      throw new NotFoundError('Reported user not found.', 'USER_NOT_FOUND')
    }
  }

  // Prevent duplicate open report by same user on same target
  const existing = await prisma.report.findFirst({
    where: {
      reporterId,
      status: { in: [ReportStatus.PENDING, ReportStatus.UNDER_REVIEW] },
      ...(input.listingId ? { listingId: input.listingId } : { reportedUserId: input.reportedUserId }),
    },
    select: { id: true },
  })
  if (existing) {
    throw new ConflictError(
      'You already have an open report for this item. Our moderation team is reviewing it.',
      'ALREADY_REPORTED',
    )
  }

  const report = await prisma.report.create({
    data: {
      reporterId,
      listingId: input.listingId ?? null,
      reportedUserId: targetSellerId,
      reason: input.reason,
      details: input.details ?? null,
    },
    select: REPORT_SELECT,
  })

  return report
}

// ── Reporter's own reports ────────────────────────────────────

export async function getMyReports(reporterId: string, req: Request) {
  const { page, limit, skip } = parsePagination(req)

  const where = { reporterId }
  const [reports, total] = await prisma.$transaction([
    prisma.report.findMany({
      where,
      select: REPORT_SELECT,
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit,
    }),
    prisma.report.count({ where }),
  ])

  return { reports, page, limit, total }
}

// ── Admin / Moderator: list all reports ───────────────────────

export async function listReports(req: Request) {
  const { page, limit, skip } = parsePagination(req)
  const status = req.query['status'] as ReportStatus | undefined
  const reason = req.query['reason'] as ReportReason | undefined

  const where: Prisma.ReportWhereInput = {
    ...(status ? { status } : {}),
    ...(reason ? { reason } : {}),
  }

  const [reports, total, pendingCount] = await prisma.$transaction([
    prisma.report.findMany({
      where,
      select: REPORT_SELECT,
      orderBy: [{ status: 'asc' }, { createdAt: 'desc' }],
      skip,
      take: limit,
    }),
    prisma.report.count({ where }),
    prisma.report.count({ where: { status: ReportStatus.PENDING } }),
  ])

  return { reports, page, limit, total, pendingCount }
}

// ── Admin / Moderator: resolve report & optionally take action ─

export async function resolveReport(
  reportId: string,
  moderatorId: string,
  input: ResolveReportInput,
) {
  const report = await prisma.report.findUnique({
    where: { id: reportId },
    select: {
      id: true,
      reporterId: true,
      listingId: true,
      reportedUserId: true,
      reason: true,
      listing: { select: { id: true, title: true, sellerId: true } },
    },
  })

  if (!report) {
    throw new NotFoundError('Report not found.', 'REPORT_NOT_FOUND')
  }

  const targetUserId = report.reportedUserId ?? report.listing?.sellerId ?? null
  const action = input.action ?? 'NONE'
  const now = new Date()

  const updated = await prisma.$transaction(async (tx) => {
    let modActionType: ModerationActionType = ModerationActionType.REPORT_RESOLVED

    if (action === 'REMOVE_LISTING' && report.listingId) {
      await tx.listing.update({
        where: { id: report.listingId },
        data: { status: ListingStatus.REJECTED },
      })
      modActionType = ModerationActionType.LISTING_REMOVED
    } else if (action === 'SUSPEND_USER' && targetUserId) {
      await tx.user.update({
        where: { id: targetUserId },
        data: { status: AccountStatus.SUSPENDED },
      })
      modActionType = ModerationActionType.USER_SUSPENDED
    } else if (action === 'WARN_USER' && targetUserId) {
      modActionType = ModerationActionType.USER_WARNED
    }

    const resReport = await tx.report.update({
      where: { id: reportId },
      data: {
        status: input.status,
        resolvedBy: moderatorId,
        resolvedAt: now,
        resolution: input.resolution ?? null,
      },
      select: REPORT_SELECT,
    })

    await tx.moderationAction.create({
      data: {
        moderatorId,
        actionType: modActionType,
        targetListingId: report.listingId,
        targetUserId,
        targetReportId: report.id,
        reason: input.resolution || `Resolved report (${input.status})`,
      },
    })

    return resReport
  })

  // Notify reporter & affected seller/user
  try {
    await createNotification(
      report.reporterId,
      NotificationType.REPORT_ACTION_TAKEN,
      'Report Reviewed',
      input.status === 'RESOLVED_ACTION_TAKEN'
        ? 'Thank you for helping keep Tsige Gebeya safe. Action has been taken on your report.'
        : 'Your report has been reviewed by our moderation team.',
      { reportId: report.id, status: input.status },
    )

    if (action === 'REMOVE_LISTING' && targetUserId && report.listing) {
      await createNotification(
        targetUserId,
        NotificationType.LISTING_REJECTED,
        'Listing Removed by Moderation',
        `Your listing "${report.listing.title}" was removed following a policy review.`,
        { listingId: report.listing.id, reason: input.resolution ?? report.reason },
      )
    } else if (action === 'WARN_USER' && targetUserId) {
      await createNotification(
        targetUserId,
        NotificationType.REPORT_ACTION_TAKEN,
        'Account Policy Warning',
        input.resolution || 'Please ensure your listings and behavior follow Tsige Gebeya guidelines.',
        { reportId: report.id },
      )
    }
  } catch (err) {
    logger.error({ err }, 'Failed to send report resolution notification')
  }

  return updated
}
