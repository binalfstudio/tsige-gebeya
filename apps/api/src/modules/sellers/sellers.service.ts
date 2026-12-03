// =============================================================
// Sellers Service
// Manages seller profile creation, updates, and public view.
// When a user becomes a seller, the SELLER role is added to
// their account — they keep BUYER as well (unified user model).
// =============================================================

import { UserRole, SellerVerificationStatus, Prisma } from '@prisma/client'
import { prisma } from '@/prisma'
import {
  ConflictError,
  NotFoundError,
} from '@/shared/utils/errors'
import { logger } from '@/shared/utils/logger'
import { parsePagination } from '@/shared/utils/pagination'
import type { Request } from 'express'
import type {
  CreateSellerProfileInput,
  UpdateSellerProfileInput,
} from './sellers.types'

// ── Shared select shape for seller profile ────────────────────

const SELLER_SELECT = {
  id: true,
  userId: true,
  businessName: true,
  businessNameAm: true,
  description: true,
  descriptionAm: true,
  logoUrl: true,
  bannerUrl: true,
  rating: true,
  totalReviews: true,
  totalListings: true,
  totalSales: true,
  isVerified: true,
  verificationStatus: true,
  locationId: true,
  websiteUrl: true,
  socialLinks: true,
  createdAt: true,
  updatedAt: true,
  location: {
    select: { id: true, name: true, nameAm: true, slug: true },
  },
  user: {
    select: {
      id: true,
      firstName: true,
      lastName: true,
      avatarUrl: true,
      createdAt: true,
    },
  },
} as const

// ── Create seller profile ─────────────────────────────────────

export async function createSellerProfile(
  userId: string,
  input: CreateSellerProfileInput,
) {
  // Check user doesn't already have a seller profile
  const existing = await prisma.sellerProfile.findUnique({
    where: { userId },
    select: { id: true },
  })
  if (existing) {
    throw new ConflictError(
      'You already have a seller profile.',
      'SELLER_PROFILE_EXISTS',
    )
  }

  const profile = await prisma.$transaction(async (tx) => {
    // Create the seller profile
    const created = await tx.sellerProfile.create({
      data: {
        userId,
        businessName: input.businessName,
        businessNameAm: input.businessNameAm ?? null,
        description: input.description ?? null,
        descriptionAm: input.descriptionAm ?? null,
        locationId: input.locationId ?? null,
        websiteUrl: input.websiteUrl ?? null,
        socialLinks: input.socialLinks ?? Prisma.JsonNull,
        verificationStatus: SellerVerificationStatus.PENDING,
      },
      select: SELLER_SELECT,
    })

    // Grant the SELLER role (upsert — don't error if already has it)
    await tx.userRole_Assignment.upsert({
      where: { userId_role: { userId, role: UserRole.SELLER } },
      update: {},
      create: { userId, role: UserRole.SELLER },
    })

    return created
  })

  logger.info({ userId, sellerId: profile.id }, 'Seller profile created')
  return profile
}

// ── Get own seller profile ────────────────────────────────────

export async function getMySellerProfile(userId: string) {
  const profile = await prisma.sellerProfile.findUnique({
    where: { userId },
    select: SELLER_SELECT,
  })
  if (!profile) {
    throw new NotFoundError(
      'You do not have a seller profile yet.',
      'SELLER_PROFILE_NOT_FOUND',
    )
  }
  return profile
}

// ── Get public seller profile ─────────────────────────────────

export async function getPublicSellerProfile(sellerId: string) {
  const profile = await prisma.sellerProfile.findUnique({
    where: { id: sellerId },
    select: SELLER_SELECT,
  })
  if (!profile) {
    throw new NotFoundError('Seller not found.', 'SELLER_PROFILE_NOT_FOUND')
  }
  return profile
}

// ── Update seller profile ─────────────────────────────────────

export async function updateSellerProfile(
  userId: string,
  input: UpdateSellerProfileInput,
) {
  const existing = await prisma.sellerProfile.findUnique({
    where: { userId },
    select: { id: true },
  })
  if (!existing) {
    throw new NotFoundError('Seller profile not found.', 'SELLER_PROFILE_NOT_FOUND')
  }

  const profile = await prisma.sellerProfile.update({
    where: { userId },
    data: {
      ...(input.businessName !== undefined && { businessName: input.businessName }),
      ...(input.businessNameAm !== undefined && { businessNameAm: input.businessNameAm }),
      ...(input.description !== undefined && { description: input.description }),
      ...(input.descriptionAm !== undefined && { descriptionAm: input.descriptionAm }),
      ...(input.locationId !== undefined && { locationId: input.locationId }),
      ...(input.websiteUrl !== undefined && { websiteUrl: input.websiteUrl }),
      ...(input.socialLinks !== undefined && { socialLinks: input.socialLinks }),
    },
    select: SELLER_SELECT,
  })

  logger.info({ userId, sellerId: existing.id }, 'Seller profile updated')
  return profile
}

// ── Get seller's public listings ──────────────────────────────
// (lightweight preview — full listing logic is in listings module)

export async function getSellerListings(sellerId: string, req: Request) {
  // Verify seller exists first
  const seller = await prisma.sellerProfile.findUnique({
    where: { id: sellerId },
    select: { userId: true },
  })
  if (!seller) throw new NotFoundError('Seller not found.', 'SELLER_PROFILE_NOT_FOUND')

  const { page, limit, skip } = parsePagination(req)

  const [listings, total] = await prisma.$transaction([
    prisma.listing.findMany({
      where: { sellerId: seller.userId, status: 'ACTIVE' },
      select: {
        id: true,
        title: true,
        titleAm: true,
        price: true,
        currency: true,
        isNegotiable: true,
        condition: true,
        status: true,
        slug: true,
        views: true,
        favoritesCount: true,
        featuredUntil: true,
        publishedAt: true,
        createdAt: true,
        images: {
          where: { isPrimary: true },
          select: { url: true, thumbnailUrl: true },
          take: 1,
        },
        category: { select: { id: true, name: true, nameAm: true, slug: true } },
        location: { select: { id: true, name: true, nameAm: true, slug: true } },
      },
      skip,
      take: limit,
      orderBy: { publishedAt: 'desc' },
    }),
    prisma.listing.count({
      where: { sellerId: seller.userId, status: 'ACTIVE' },
    }),
  ])

  return { listings, page, limit, total }
}

// ── Submit verification documents ────────────────────────────

export async function submitVerification(
  userId: string,
  documentType: string,
  documentUrl: string,
) {
  const profile = await prisma.sellerProfile.findUnique({
    where: { userId },
    select: { id: true, verificationStatus: true },
  })
  if (!profile) {
    throw new NotFoundError('Seller profile not found.', 'SELLER_PROFILE_NOT_FOUND')
  }
  if (profile.verificationStatus === SellerVerificationStatus.VERIFIED) {
    throw new ConflictError('Seller is already verified.', 'ALREADY_VERIFIED')
  }

  await prisma.$transaction(async (tx) => {
    // Upsert verification record
    await tx.sellerVerification.upsert({
      where: { sellerId: profile.id },
      update: {
        documentType,
        documentUrl,
        status: SellerVerificationStatus.PENDING,
        reviewedAt: null,
        rejectionReason: null,
      },
      create: {
        sellerId: profile.id,
        documentType,
        documentUrl,
        status: SellerVerificationStatus.PENDING,
      },
    })
    // Reset profile status to PENDING
    await tx.sellerProfile.update({
      where: { id: profile.id },
      data: { verificationStatus: SellerVerificationStatus.PENDING },
    })
  })

  logger.info({ userId, sellerId: profile.id }, 'Verification documents submitted')
}

// ── Seller reviews (preview — full reviews module later) ──────

export async function getSellerReviews(sellerId: string, req: Request) {
  const seller = await prisma.sellerProfile.findUnique({
    where: { id: sellerId },
    select: { id: true },
  })
  if (!seller) throw new NotFoundError('Seller not found.', 'SELLER_PROFILE_NOT_FOUND')

  const { page, limit, skip } = parsePagination(req)

  const [reviews, total] = await prisma.$transaction([
    prisma.review.findMany({
      where: { sellerId, isDeleted: false },
      select: {
        id: true,
        rating: true,
        title: true,
        content: true,
        isVerifiedPurchase: true,
        createdAt: true,
        reviewer: {
          select: { id: true, firstName: true, lastName: true, avatarUrl: true },
        },
        listing: { select: { id: true, title: true } },
      },
      skip,
      take: limit,
      orderBy: { createdAt: 'desc' },
    }),
    prisma.review.count({ where: { sellerId, isDeleted: false } }),
  ])

  return { reviews, page, limit, total }
}
