// =============================================================
// Favorites Service
// Add/remove listings from a buyer's saved list.
// Maintains the denormalized favoritesCount on Listing.
// =============================================================

import { prisma } from '@/prisma'
import { NotFoundError, ConflictError, BusinessError } from '@/shared/utils/errors'
import { parsePagination } from '@/shared/utils/pagination'
import type { Request } from 'express'

const FAVORITE_LISTING_SELECT = {
  id: true,
  listing: {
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
  },
  createdAt: true,
} as const

// ── Add favorite ──────────────────────────────────────────────

export async function addFavorite(userId: string, listingId: string) {
  // Verify listing exists and is active
  const listing = await prisma.listing.findFirst({
    where: { id: listingId, status: 'ACTIVE' },
    select: { id: true, sellerId: true },
  })
  if (!listing) throw new NotFoundError('Listing not found or not available.', 'LISTING_NOT_FOUND')

  // Sellers cannot favorite their own listings
  if (listing.sellerId === userId) {
    throw new BusinessError('You cannot favorite your own listing.', 'CANNOT_FAVORITE_OWN')
  }

  // Check if already favorited
  const existing = await prisma.favorite.findUnique({
    where: { userId_listingId: { userId, listingId } },
    select: { id: true },
  })
  if (existing) throw new ConflictError('Listing is already in your favorites.', 'ALREADY_FAVORITED')

  const [favorite] = await prisma.$transaction([
    prisma.favorite.create({
      data: { userId, listingId },
      select: FAVORITE_LISTING_SELECT,
    }),
    prisma.listing.update({
      where: { id: listingId },
      data: { favoritesCount: { increment: 1 } },
    }),
  ])

  return favorite
}

// ── Remove favorite ───────────────────────────────────────────

export async function removeFavorite(userId: string, listingId: string): Promise<void> {
  const existing = await prisma.favorite.findUnique({
    where: { userId_listingId: { userId, listingId } },
    select: { id: true },
  })
  if (!existing) throw new NotFoundError('Listing is not in your favorites.', 'NOT_FAVORITED')

  await prisma.$transaction([
    prisma.favorite.delete({
      where: { userId_listingId: { userId, listingId } },
    }),
    prisma.listing.update({
      where: { id: listingId },
      data: { favoritesCount: { decrement: 1 } },
    }),
  ])
}

// ── List favorites ────────────────────────────────────────────

export async function listFavorites(userId: string, req: Request) {
  const { page, limit, skip } = parsePagination(req)

  const [favorites, total] = await prisma.$transaction([
    prisma.favorite.findMany({
      where: { userId },
      select: FAVORITE_LISTING_SELECT,
      skip,
      take: limit,
      orderBy: { createdAt: 'desc' },
    }),
    prisma.favorite.count({ where: { userId } }),
  ])

  return { favorites, page, limit, total }
}

// ── Check if a listing is favorited ──────────────────────────

export async function isFavorited(userId: string, listingId: string): Promise<boolean> {
  const fav = await prisma.favorite.findUnique({
    where: { userId_listingId: { userId, listingId } },
    select: { id: true },
  })
  return !!fav
}
