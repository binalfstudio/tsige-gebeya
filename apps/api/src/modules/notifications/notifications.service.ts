// =============================================================
// Notifications Service
// In-app notifications — stored in DB, delivered via REST poll
// and real-time Socket.IO push.
// Future phases: FCM push (Android), email, SMS.
// =============================================================

import { NotificationType, Prisma } from '@prisma/client'
import { prisma } from '@/prisma'
import { NotFoundError } from '@/shared/utils/errors'
import { parsePagination } from '@/shared/utils/pagination'
import { getSocketIO } from '@/shared/socket/socket.gateway'
import type { Request } from 'express'

// ── Shared select ─────────────────────────────────────────────

const NOTIFICATION_SELECT = {
  id:        true,
  userId:    true,
  type:      true,
  title:     true,
  body:      true,
  data:      true,
  isRead:    true,
  createdAt: true,
} as const

// ── List notifications (paginated) ───────────────────────────

export async function listNotifications(userId: string, req: Request) {
  const { page, limit, skip } = parsePagination(req)

  const unreadOnly = req.query['unread'] === 'true'

  const where = {
    userId,
    ...(unreadOnly ? { isRead: false } : {}),
  }

  const [notifications, total] = await prisma.$transaction([
    prisma.notification.findMany({
      where,
      select:  NOTIFICATION_SELECT,
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit,
    }),
    prisma.notification.count({ where }),
  ])

  const unreadCount = await prisma.notification.count({
    where: { userId, isRead: false },
  })

  return { notifications, page, limit, total, unreadCount }
}

// ── Mark one notification read ────────────────────────────────

export async function markRead(notificationId: string, userId: string): Promise<void> {
  const n = await prisma.notification.findFirst({
    where:  { id: notificationId, userId },
    select: { id: true },
  })
  if (!n) throw new NotFoundError('Notification not found.', 'NOTIFICATION_NOT_FOUND')

  await prisma.notification.update({
    where: { id: notificationId },
    data:  { isRead: true },
  })
}

// ── Mark all read ─────────────────────────────────────────────

export async function markAllRead(userId: string): Promise<void> {
  await prisma.notification.updateMany({
    where: { userId, isRead: false },
    data:  { isRead: true },
  })
}

// ── Delete one notification ───────────────────────────────────

export async function deleteNotification(notificationId: string, userId: string): Promise<void> {
  const n = await prisma.notification.findFirst({
    where:  { id: notificationId, userId },
    select: { id: true },
  })
  if (!n) throw new NotFoundError('Notification not found.', 'NOTIFICATION_NOT_FOUND')
  await prisma.notification.delete({ where: { id: notificationId } })
}

// ── Unread count ──────────────────────────────────────────────

export async function getUnreadCount(userId: string): Promise<number> {
  return prisma.notification.count({
    where: { userId, isRead: false },
  })
}

// ── Create notification (called from other services) ──────────
// Persists to DB and emits real-time event via Socket.IO.

export async function createNotification(
  userId: string,
  type: NotificationType,
  title: string,
  body: string,
  data?: Prisma.InputJsonObject,
) {
  const notification = await prisma.notification.create({
    data: {
      userId,
      type,
      title,
      body,
      data: data !== undefined ? (data as Prisma.InputJsonValue) : Prisma.JsonNull,
    },
    select: NOTIFICATION_SELECT,
  })

  // Push real-time notification to user's socket room
  const io = getSocketIO()
  if (io) {
    io.to(`user:${userId}`).emit('notification:new', notification)
  }

  return notification
}
