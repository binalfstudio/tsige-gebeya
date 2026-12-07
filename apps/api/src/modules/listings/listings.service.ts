// =============================================================
// Listings Service
// Core marketplace listing management.
// Slug generation, EAV attributes, status transitions,
// view counting, and paginated browse are all here.
// =============================================================

import { ListingStatus, Prisma } from '@prisma/client'
import { prisma } from '@/prisma'
import {
  NotFoundError,
  ForbiddenError,
  BusinessError,
} from '@/shared/utils/errors'
import { parsePagination } from '@/shared/utils/pagination'
import { logger } from '@/shared/utils/logger'
import { deleteStoredMedia } from '@/shared/services/storage/media-store'
import type { Request } from 'express'
import type { CreateListingInput, UpdateListingInput, ListingQueryParams } from './listings.types'

// ── Shared select ─────────────────────────────────────────────

const LISTING_SELECT = {
  id: true,
  sellerId: true,
  categoryId: true,
  locationId: true,
  title: true,
  titleAm: true,
  description: true,
  descriptionAm: true,
  price: true,
  currency: true,
  isNegotiable: true,
  condition: true,
  status: true,
  slug: true,
  tags: true,
  views: true,
  favoritesCount: true,
  latitude: true,
  longitude: true,
  publishedAt: true,
  expiresAt: true,
  featuredUntil: true,
  aiGenerated: true,
  createdAt: true,
  updatedAt: true,
  images: {
    select: {
      id: true, url: true, thumbnailUrl: true,
      width: true, height: true, isPrimary: true, sortOrder: true,
    },
    orderBy: [
      { isPrimary: 'desc' as const },
      { sortOrder: 'asc' as const },
    ] as Array<{ isPrimary?: 'asc' | 'desc'; sortOrder?: 'asc' | 'desc' }>,
  },
  attributes: {
    select: {
      id: true,
      value: true,
      categoryAttribute: {
        select: { id: true, name: true, nameAm: true, key: true, type: true, unit: true },
      },
    },
  },
  category: { select: { id: true, name: true, nameAm: true, slug: true } },
  location: { select: { id: true, name: true, nameAm: true, slug: true } },
  seller: {
    select: {
      sellerProfile: {
        select: {
          id: true, businessName: true, businessNameAm: true,
          logoUrl: true, isVerified: true, rating: true,
        },
      },
    },
  },
}

// Card-only select (browse list) — lighter than full detail
const LISTING_CARD_SELECT = {
  id: true,
  sellerId: true,
  categoryId: true,
  locationId: true,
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
    select: { url: true, thumbnailUrl: true },
    orderBy: [
      { isPrimary: 'desc' as const },
      { sortOrder: 'asc' as const },
    ] as Array<{ isPrimary?: 'asc' | 'desc'; sortOrder?: 'asc' | 'desc' }>,
    take: 1,
  },
  category: { select: { id: true, name: true, nameAm: true, slug: true } },
  location: { select: { id: true, name: true, nameAm: true, slug: true } },
}

// ── Helper: resolve a categoryId to itself + all child IDs ────
// Ensures browsing a root category also returns sub-category listings.
async function resolveCategoryIds(categoryId: string): Promise<string[]> {
  const children = await prisma.category.findMany({
    where: { parentId: categoryId, isActive: true },
    select: { id: true },
  })
  return [categoryId, ...children.map((c) => c.id)]
}

// ── Helpers ───────────────────────────────────────────────────

function generateSlug(title: string, id: string): string {
  const base = title
    .toLowerCase()
    .replace(/[^\w\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 60)
    .replace(/-$/, '')
  return `${base}-${id.slice(-8)}`
}

async function assertOwner(listingId: string, userId: string) {
  const listing = await prisma.listing.findUnique({
    where: { id: listingId },
    select: { id: true, sellerId: true, status: true },
  })
  if (!listing) throw new NotFoundError('Listing not found.', 'LISTING_NOT_FOUND')
  if (listing.sellerId !== userId) throw new ForbiddenError('You do not own this listing.', 'LISTING_FORBIDDEN')
  return listing
}

async function validateCategoryAndLocation(categoryId: string, locationId: string) {
  const [category, location] = await Promise.all([
    prisma.category.findFirst({ where: { id: categoryId, isActive: true }, select: { id: true } }),
    prisma.location.findFirst({ where: { id: locationId, isActive: true }, select: { id: true } }),
  ])
  if (!category) throw new NotFoundError('Category not found.', 'CATEGORY_NOT_FOUND')
  if (!location) throw new NotFoundError('Location not found.', 'LOCATION_NOT_FOUND')
}

// ── Create ────────────────────────────────────────────────────

export async function createListing(sellerId: string, input: CreateListingInput) {
  // Verify seller has a seller profile
  const seller = await prisma.sellerProfile.findUnique({
    where: { userId: sellerId },
    select: { id: true },
  })
  if (!seller) {
    throw new BusinessError(
      'You need to create a seller profile before posting a listing.',
      'SELLER_PROFILE_REQUIRED',
    )
  }

  await validateCategoryAndLocation(input.categoryId, input.locationId)

  // Create listing first to get the ID for slug generation
  const listing = await prisma.listing.create({
    data: {
      sellerId,
      categoryId: input.categoryId,
      locationId: input.locationId,
      title: input.title,
      titleAm: input.titleAm ?? null,
      description: input.description,
      descriptionAm: input.descriptionAm ?? null,
      price: input.price,
      currency: input.currency ?? 'ETB',
      isNegotiable: input.isNegotiable ?? false,
      condition: input.condition,
      status: ListingStatus.DRAFT,
      slug: `temp-${Date.now()}`, // Replaced immediately below
      tags: input.tags ?? [],
      latitude: input.latitude ?? null,
      longitude: input.longitude ?? null,
      attributes: input.attributes?.length
        ? {
            create: input.attributes.map((a) => ({
              categoryAttributeId: a.categoryAttributeId,
              value: a.value,
            })),
          }
        : undefined,
    },
    select: { id: true, title: true },
  })

  // Update with proper slug now that we have the ID
  const slug = generateSlug(input.title, listing.id)
  const updated = await prisma.listing.update({
    where: { id: listing.id },
    data: { slug },
    select: LISTING_SELECT,
  })

  // Increment seller's totalListings counter
  await prisma.sellerProfile.update({
    where: { userId: sellerId },
    data: { totalListings: { increment: 1 } },
  })

  logger.info({ sellerId, listingId: listing.id }, 'Listing created')
  return updated
}

// ── Get single listing (public) ───────────────────────────────

export async function getListingByIdOrSlug(idOrSlug: string, viewerId?: string) {
  const listing = await prisma.listing.findFirst({
    where: {
      AND: [
        { OR: [{ id: idOrSlug }, { slug: idOrSlug }] },
        viewerId
          ? {
              OR: [
                { status: { in: [ListingStatus.ACTIVE, ListingStatus.SOLD] } },
                { sellerId: viewerId },
              ],
            }
          : { status: { in: [ListingStatus.ACTIVE, ListingStatus.SOLD] } },
      ],
    },
    select: {
      ...LISTING_SELECT,
      _count: { select: { favorites: true } },
    },
  })
  if (!listing) throw new NotFoundError('Listing not found.', 'LISTING_NOT_FOUND')

  // Check if viewer has favorited this listing
  let isFavorited = false
  if (viewerId) {
    const fav = await prisma.favorite.findUnique({
      where: { userId_listingId: { userId: viewerId, listingId: listing.id } },
      select: { id: true },
    })
    isFavorited = !!fav
  }

  // Increment view count asynchronously only for publicly active listings
  if (listing.status === ListingStatus.ACTIVE) {
    prisma.listing.update({
      where: { id: listing.id },
      data: { views: { increment: 1 } },
    }).catch(() => { /* silent — view count is non-critical */ })
  }

  return { ...listing, isFavorited }
}

// ── Get own listing (seller — includes drafts) ────────────────

export async function getMyListing(listingId: string, sellerId: string) {
  const listing = await prisma.listing.findFirst({
    where: { id: listingId, sellerId },
    select: LISTING_SELECT,
  })
  if (!listing) throw new NotFoundError('Listing not found.', 'LISTING_NOT_FOUND')
  return listing
}

// ── Browse listings (public, paginated) ───────────────────────

export async function browseListings(params: ListingQueryParams) {
  const page = params.page ?? 1
  const limit = Math.min(params.limit ?? 20, 100)
  const skip = (page - 1) * limit

  // Resolve categoryId → include root + all children so browsing
  // "Electronics" also returns "Phones & Tablets", "Computers" etc.
  const categoryIds = params.categoryId
    ? await resolveCategoryIds(params.categoryId)
    : null

  const where: Prisma.ListingWhereInput = {
    status: ListingStatus.ACTIVE,
    ...(categoryIds  && { categoryId: { in: categoryIds } }),
    ...(params.locationId && { locationId: params.locationId }),
    ...(params.sellerId   && { sellerId: params.sellerId }),
    ...(params.condition  && { condition: params.condition }),
    ...(params.featured   && { featuredUntil: { gt: new Date() } }),
    price: {
      ...(params.minPrice !== undefined && { gte: params.minPrice }),
      ...(params.maxPrice !== undefined && { lte: params.maxPrice }),
    },
  }

  // Build orderBy — featured listings always bubble up first
  const sortField = params.sortBy ?? 'publishedAt'
  const sortOrder = params.sortOrder ?? 'desc'
  const orderBy: Prisma.ListingOrderByWithRelationInput[] = [
    { featuredUntil: 'desc' },
    { [sortField]: sortOrder },
  ]

  const [listings, total] = await prisma.$transaction([
    prisma.listing.findMany({ where, select: LISTING_CARD_SELECT, skip, take: limit, orderBy }),
    prisma.listing.count({ where }),
  ])

  return { listings, page, limit, total }
}

// ── Seller's own listings (includes all statuses) ─────────────

export async function getMyListings(sellerId: string, req: Request) {
  const { page, limit, skip } = parsePagination(req)
  const statusFilter = req.query['status'] as string | undefined

  const where: Prisma.ListingWhereInput = {
    sellerId,
    ...(statusFilter && { status: statusFilter as ListingStatus }),
  }

  const [listings, total] = await prisma.$transaction([
    prisma.listing.findMany({
      where,
      select: LISTING_CARD_SELECT,
      skip,
      take: limit,
      orderBy: { createdAt: 'desc' },
    }),
    prisma.listing.count({ where }),
  ])

  return { listings, page, limit, total }
}

// ── Update ────────────────────────────────────────────────────

export async function updateListing(listingId: string, sellerId: string, input: UpdateListingInput) {
  const existing = await assertOwner(listingId, sellerId)

  if (existing.status === ListingStatus.DELETED) {
    throw new BusinessError('Cannot edit a deleted listing.', 'LISTING_ALREADY_DELETED')
  }

  if (input.categoryId ?? input.locationId) {
    await validateCategoryAndLocation(
      input.categoryId ?? existing.status, // just for type — validated below
      input.locationId ?? existing.status,
    )
  }

  if (input.categoryId) {
    const cat = await prisma.category.findFirst({ where: { id: input.categoryId, isActive: true }, select: { id: true } })
    if (!cat) throw new NotFoundError('Category not found.', 'CATEGORY_NOT_FOUND')
  }
  if (input.locationId) {
    const loc = await prisma.location.findFirst({ where: { id: input.locationId, isActive: true }, select: { id: true } })
    if (!loc) throw new NotFoundError('Location not found.', 'LOCATION_NOT_FOUND')
  }

  // If title changes, regenerate slug
  let slug: string | undefined
  if (input.title) {
    slug = generateSlug(input.title, listingId)
  }

  return prisma.$transaction(async (tx) => {
    // Update attributes if provided
    if (input.attributes !== undefined) {
      await tx.listingAttribute.deleteMany({ where: { listingId } })
      if (input.attributes.length > 0) {
        await tx.listingAttribute.createMany({
          data: input.attributes.map((a) => ({
            listingId,
            categoryAttributeId: a.categoryAttributeId,
            value: a.value,
          })),
        })
      }
    }

    return tx.listing.update({
      where: { id: listingId },
      data: {
        ...(input.categoryId !== undefined && { categoryId: input.categoryId }),
        ...(input.locationId !== undefined && { locationId: input.locationId }),
        ...(input.title !== undefined && { title: input.title }),
        ...(input.titleAm !== undefined && { titleAm: input.titleAm }),
        ...(input.description !== undefined && { description: input.description }),
        ...(input.descriptionAm !== undefined && { descriptionAm: input.descriptionAm }),
        ...(input.price !== undefined && { price: input.price }),
        ...(input.currency !== undefined && { currency: input.currency }),
        ...(input.isNegotiable !== undefined && { isNegotiable: input.isNegotiable }),
        ...(input.condition !== undefined && { condition: input.condition }),
        ...(input.tags !== undefined && { tags: input.tags }),
        ...(input.latitude !== undefined && { latitude: input.latitude }),
        ...(input.longitude !== undefined && { longitude: input.longitude }),
        ...(slug && { slug }),
        // Editing a published, pending, or rejected listing moves it back to draft for admin re-review
        ...((existing.status === ListingStatus.ACTIVE ||
          existing.status === ListingStatus.PENDING_REVIEW ||
          existing.status === ListingStatus.REJECTED) && { status: ListingStatus.DRAFT }),
      },
      select: LISTING_SELECT,
    })
  })
}

// ── Publish ───────────────────────────────────────────────────

export async function publishListing(listingId: string, sellerId: string) {
  const existing = await assertOwner(listingId, sellerId)

  const publishable: ListingStatus[] = [
    ListingStatus.DRAFT,
    ListingStatus.EXPIRED,
    ListingStatus.REJECTED,
  ]
  if (!publishable.includes(existing.status)) {
    throw new BusinessError(
      `Cannot submit a listing with status "${existing.status}".`,
      'LISTING_INVALID_STATUS',
    )
  }

  // Verify listing has at least one image
  const imageCount = await prisma.listingImage.count({ where: { listingId } })
  if (imageCount === 0) {
    throw new BusinessError(
      'Please upload at least one image before submitting for review.',
      'LISTING_NO_IMAGES',
    )
  }

  const listing = await prisma.listing.update({
    where: { id: listingId },
    data: {
      status: ListingStatus.PENDING_REVIEW,
    },
    select: LISTING_SELECT,
  })

  logger.info({ sellerId, listingId }, 'Listing submitted for admin verification')
  return listing
}

// ── Unpublish ─────────────────────────────────────────────────

export async function unpublishListing(listingId: string, sellerId: string) {
  await assertOwner(listingId, sellerId)

  return prisma.listing.update({
    where: { id: listingId },
    data: { status: ListingStatus.DRAFT },
    select: LISTING_SELECT,
  })
}

// ── Mark as sold ──────────────────────────────────────────────

export async function markAsSold(listingId: string, sellerId: string) {
  const existing = await assertOwner(listingId, sellerId)
  if (existing.status !== ListingStatus.ACTIVE) {
    throw new BusinessError('Only active listings can be marked as sold.', 'LISTING_INVALID_STATUS')
  }

  return prisma.listing.update({
    where: { id: listingId },
    data: { status: ListingStatus.SOLD },
    select: LISTING_SELECT,
  })
}

// ── Delete ────────────────────────────────────────────────────

export async function deleteListing(listingId: string, sellerId: string): Promise<void> {
  const existing = await assertOwner(listingId, sellerId)
  if (existing.status === ListingStatus.DELETED) {
    throw new BusinessError('Listing is already deleted.', 'LISTING_ALREADY_DELETED')
  }

  await prisma.$transaction([
    prisma.listing.update({
      where: { id: listingId },
      data: { status: ListingStatus.DELETED },
    }),
    prisma.sellerProfile.update({
      where: { userId: sellerId },
      data: { totalListings: { decrement: 1 } },
    }),
  ])

  logger.info({ sellerId, listingId }, 'Listing deleted')
}

// ── Image management ──────────────────────────────────────────

export async function addListingImage(
  listingId: string,
  sellerId: string,
  imageData: { url: string; thumbnailUrl?: string; width?: number; height?: number; sizeBytes?: number },
) {
  await assertOwner(listingId, sellerId)

  const count = await prisma.listingImage.count({ where: { listingId } })
  if (count >= 10) {
    throw new BusinessError('A listing can have at most 10 images.', 'TOO_MANY_IMAGES')
  }

  const isPrimary = count === 0 // First image is primary
  return prisma.listingImage.create({
    data: {
      listingId,
      url: imageData.url,
      thumbnailUrl: imageData.thumbnailUrl ?? null,
      width: imageData.width ?? null,
      height: imageData.height ?? null,
      sizeBytes: imageData.sizeBytes ?? null,
      isPrimary,
      sortOrder: count,
    },
  })
}

export async function deleteListingImage(
  listingId: string,
  imageId: string,
  sellerId: string,
): Promise<void> {
  await assertOwner(listingId, sellerId)

  const image = await prisma.listingImage.findFirst({
    where: { id: imageId, listingId },
    select: { id: true, url: true, isPrimary: true },
  })
  if (!image) throw new NotFoundError('Image not found.', 'IMAGE_NOT_FOUND')

  await prisma.listingImage.delete({ where: { id: imageId } })
  await deleteStoredMedia(image.url)

  // Promote next image to primary if deleted was primary
  if (image.isPrimary) {
    const next = await prisma.listingImage.findFirst({
      where: { listingId },
      orderBy: { sortOrder: 'asc' },
      select: { id: true },
    })
    if (next) {
      await prisma.listingImage.update({ where: { id: next.id }, data: { isPrimary: true } })
    }
  }
}

export async function reorderListingImages(
  listingId: string,
  sellerId: string,
  orderedImageIds: string[],
): Promise<void> {
  await assertOwner(listingId, sellerId)

  await prisma.$transaction(
    orderedImageIds.map((imageId, index) =>
      prisma.listingImage.updateMany({
        where: { id: imageId, listingId },
        data: { sortOrder: index, isPrimary: index === 0 },
      }),
    ),
  )
}

// ── Admin moderation ──────────────────────────────────────────

export async function adminUpdateListingStatus(
  listingId: string,
  status: ListingStatus,
  moderatorId: string,
  reason?: string,
): Promise<void> {
  const listing = await prisma.listing.findUnique({ where: { id: listingId }, select: { id: true, sellerId: true } })
  if (!listing) throw new NotFoundError('Listing not found.', 'LISTING_NOT_FOUND')

  await prisma.listing.update({ where: { id: listingId }, data: { status } })

  // Record moderation action
  const actionMap: Record<string, 'LISTING_APPROVED' | 'LISTING_REJECTED' | 'LISTING_REMOVED'> = {
    ACTIVE: 'LISTING_APPROVED',
    REJECTED: 'LISTING_REJECTED',
    DELETED: 'LISTING_REMOVED',
  }
  const actionType = actionMap[status]
  if (actionType) {
    await prisma.moderationAction.create({
      data: {
        moderatorId,
        actionType,
        targetListingId: listingId,
        targetUserId: listing.sellerId,
        reason: reason ?? 'Admin action',
      },
    })
  }

  logger.info({ moderatorId, listingId, status }, 'Admin updated listing status')
}
