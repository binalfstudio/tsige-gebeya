// =============================================================
// Promotions & Featured Listings Service
// Sellers can boost active listings using promotion packages,
// extending featuredUntil so listings rank higher and show
// Featured badges across web and Android.
// =============================================================

import { ListingStatus, NotificationType, PromotionStatus, PromotionType } from '@prisma/client'
import { prisma } from '@/prisma'
import { BusinessError, ForbiddenError, NotFoundError } from '@/shared/utils/errors'
import { createNotification } from '@/modules/notifications/notifications.service'
import { logger } from '@/shared/utils/logger'

const DEFAULT_PACKAGES = [
  {
    name: 'Featured Boost (3 Days)',
    nameAm: 'ተለይቶ የቀረበ (3 ቀናት)',
    type: PromotionType.FEATURED,
    durationDays: 3,
    price: 150,
    description: 'Highlight your item on the Home screen Featured section for 3 days.',
    sortOrder: 1,
  },
  {
    name: 'Featured Pro (7 Days)',
    nameAm: 'ተለይቶ የቀረበ ፕሮ (7 ቀናት)',
    type: PromotionType.FEATURED,
    durationDays: 7,
    price: 300,
    description: 'Best value: 7 days of Featured placement & priority search visibility.',
    sortOrder: 2,
  },
  {
    name: 'Top Listing (14 Days)',
    nameAm: 'ከፍተኛ ዝርዝር (14 ቀናት)',
    type: PromotionType.TOP_LISTING,
    durationDays: 14,
    price: 550,
    description: 'Pin your listing above standard ads in search and category feeds for 2 weeks.',
    sortOrder: 3,
  },
  {
    name: 'Urgent Sale (7 Days)',
    nameAm: 'አስቸኳይ ሽያጭ (7 ቀናት)',
    type: PromotionType.URGENT,
    durationDays: 7,
    price: 250,
    description: 'Attract fast buyers with priority placement for quick sales.',
    sortOrder: 4,
  },
] as const

async function ensureDefaultPackages() {
  const count = await prisma.promotionPackage.count()
  if (count === 0) {
    await prisma.promotionPackage.createMany({
      data: DEFAULT_PACKAGES.map((pkg) => ({
        name: pkg.name,
        nameAm: pkg.nameAm,
        type: pkg.type,
        durationDays: pkg.durationDays,
        price: pkg.price,
        description: pkg.description,
        isActive: true,
        sortOrder: pkg.sortOrder,
      })),
    })
  }
}

const PROMOTION_SELECT = {
  id: true,
  listingId: true,
  sellerId: true,
  packageId: true,
  type: true,
  status: true,
  startedAt: true,
  expiresAt: true,
  amountPaid: true,
  createdAt: true,
  package: {
    select: {
      id: true,
      name: true,
      nameAm: true,
      type: true,
      durationDays: true,
      price: true,
    },
  },
  listing: {
    select: {
      id: true,
      title: true,
      slug: true,
      price: true,
      currency: true,
      featuredUntil: true,
      images: { select: { url: true }, take: 1 },
    },
  },
} as const

// ── List available packages (public) ──────────────────────────

export async function listPromotionPackages() {
  await ensureDefaultPackages()
  return prisma.promotionPackage.findMany({
    where: { isActive: true },
    orderBy: { sortOrder: 'asc' },
  })
}

// ── List seller's promotions ──────────────────────────────────

export async function listMyPromotions(sellerId: string) {
  // Automatically expire any promotions whose expiresAt has passed
  const now = new Date()
  await prisma.promotion.updateMany({
    where: {
      sellerId,
      status: PromotionStatus.ACTIVE,
      expiresAt: { lte: now },
    },
    data: { status: PromotionStatus.EXPIRED },
  })

  return prisma.promotion.findMany({
    where: { sellerId },
    select: PROMOTION_SELECT,
    orderBy: { createdAt: 'desc' },
  })
}

// ── Activate a promotion on a listing ─────────────────────────

export async function createPromotion(
  sellerId: string,
  input: { listingId: string; packageId: string },
) {
  const [listing, pkg] = await Promise.all([
    prisma.listing.findUnique({
      where: { id: input.listingId },
      select: { id: true, sellerId: true, status: true, title: true, featuredUntil: true },
    }),
    prisma.promotionPackage.findUnique({
      where: { id: input.packageId },
    }),
  ])

  if (!listing) throw new NotFoundError('Listing not found.', 'LISTING_NOT_FOUND')
  if (listing.sellerId !== sellerId) {
    throw new ForbiddenError('You can only promote your own listings.')
  }
  if (listing.status !== ListingStatus.ACTIVE) {
    throw new BusinessError(
      'Only published active listings can be promoted. Please publish this listing first.',
      'LISTING_NOT_ACTIVE',
    )
  }

  if (!pkg || !pkg.isActive) {
    throw new NotFoundError('Promotion package not found.', 'PACKAGE_NOT_FOUND')
  }

  const now = new Date()
  const baseDate =
    listing.featuredUntil && listing.featuredUntil > now ? listing.featuredUntil : now
  const expiresAt = new Date(baseDate.getTime() + pkg.durationDays * 24 * 60 * 60 * 1000)

  const promotion = await prisma.$transaction(async (tx) => {
    const created = await tx.promotion.create({
      data: {
        listingId: listing.id,
        sellerId,
        packageId: pkg.id,
        type: pkg.type,
        status: PromotionStatus.ACTIVE,
        startedAt: now,
        expiresAt,
        amountPaid: pkg.price,
      },
      select: PROMOTION_SELECT,
    })

    await tx.listing.update({
      where: { id: listing.id },
      data: { featuredUntil: expiresAt },
    })

    return created
  })

  try {
    await createNotification(
      sellerId,
      NotificationType.SYSTEM,
      'Listing Promoted! ⭐',
      `"${listing.title}" is now boosted with "${pkg.name}" until ${expiresAt.toLocaleDateString()}.`,
      { listingId: listing.id, promotionId: promotion.id },
    )
  } catch (err) {
    logger.error({ err }, 'Failed to notify seller of listing promotion')
  }

  return promotion
}

// ── Cancel an active promotion ────────────────────────────────

export async function cancelPromotion(promotionId: string, sellerId: string) {
  const promo = await prisma.promotion.findUnique({
    where: { id: promotionId },
    select: { id: true, sellerId: true, listingId: true, status: true },
  })

  if (!promo) throw new NotFoundError('Promotion not found.', 'PROMOTION_NOT_FOUND')
  if (promo.sellerId !== sellerId) {
    throw new ForbiddenError('You can only cancel your own promotions.')
  }
  if (promo.status !== PromotionStatus.ACTIVE) {
    throw new BusinessError('Only active promotions can be cancelled.', 'PROMOTION_NOT_ACTIVE')
  }

  const now = new Date()

  await prisma.$transaction(async (tx) => {
    await tx.promotion.update({
      where: { id: promotionId },
      data: { status: PromotionStatus.CANCELLED },
    })

    const nextActive = await tx.promotion.findFirst({
      where: {
        listingId: promo.listingId,
        status: PromotionStatus.ACTIVE,
        expiresAt: { gt: now },
      },
      orderBy: { expiresAt: 'desc' },
      select: { expiresAt: true },
    })

    await tx.listing.update({
      where: { id: promo.listingId },
      data: { featuredUntil: nextActive?.expiresAt ?? null },
    })
  })

  return { id: promotionId, status: PromotionStatus.CANCELLED }
}
