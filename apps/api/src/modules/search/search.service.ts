// =============================================================
// Search Service
// Phase 1: PostgreSQL full-text search + attribute filters.
// Architecture is designed so Meilisearch/Typesense can replace
// the DB query later without touching controllers or routes.
// =============================================================

import { Prisma, ListingStatus, ListingCondition } from '@prisma/client'
import { prisma } from '@/prisma'

// ── Helper: resolve a categoryId to itself + all child IDs ────
// This ensures clicking a root category (e.g. "Electronics") also
// returns listings stored under its sub-categories.
async function resolveCategoryIds(categoryId: string): Promise<string[]> {
  const children = await prisma.category.findMany({
    where: { parentId: categoryId, isActive: true },
    select: { id: true },
  })
  const childIds = children.map((c) => c.id)
  return [categoryId, ...childIds]
}

// ── Search params ─────────────────────────────────────────────

export interface SearchParams {
  q?: string
  categoryId?: string
  locationId?: string
  minPrice?: number
  maxPrice?: number
  condition?: ListingCondition
  sortBy?: 'price' | 'createdAt' | 'publishedAt' | 'views'
  sortOrder?: 'asc' | 'desc'
  page?: number
  limit?: number
  // Dynamic attribute filters: e.g. { ram_gb: '8', brand: 'Samsung' }
  attrs?: Record<string, string>
}

// ── Card select — same shape as listings browse ───────────────

const SEARCH_SELECT = {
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
  seller: {
    select: {
      sellerProfile: {
        select: { id: true, businessName: true, logoUrl: true, isVerified: true, rating: true },
      },
    },
  },
} as const

// ── Main search ───────────────────────────────────────────────

export async function searchListings(params: SearchParams) {
  const page  = Math.max(1, params.page ?? 1)
  const limit = Math.min(params.limit ?? 20, 100)
  const skip  = (page - 1) * limit

  // Resolve categoryId → include the category itself + all its children
  // so tapping a root category (e.g. "Electronics") shows sub-category listings too.
  const categoryIds = params.categoryId
    ? await resolveCategoryIds(params.categoryId)
    : null

  // ── Base where clause ─────────────────────────────────────
  const where: Prisma.ListingWhereInput = {
    status: ListingStatus.ACTIVE,
    ...(categoryIds  && { categoryId: { in: categoryIds } }),
    ...(params.locationId  && { locationId: params.locationId }),
    ...(params.condition   && { condition: params.condition }),
    price: {
      ...(params.minPrice !== undefined && { gte: params.minPrice }),
      ...(params.maxPrice !== undefined && { lte: params.maxPrice }),
    },
  }

  // ── Keyword search ────────────────────────────────────────
  // PostgreSQL ilike on title + description.
  // Future: replace with full-text tsvector search or Meilisearch.
  if (params.q && params.q.trim().length > 0) {
    const kw = params.q.trim()
    where.OR = [
      { title:       { contains: kw, mode: 'insensitive' } },
      { titleAm:     { contains: kw, mode: 'insensitive' } },
      { description: { contains: kw, mode: 'insensitive' } },
      { tags:        { has: kw.toLowerCase() } },
    ]
  }

  // ── Attribute filters ─────────────────────────────────────
  // Each attr filter adds an AND condition: listing must have
  // a ListingAttribute with matching key AND value.
  if (params.attrs && Object.keys(params.attrs).length > 0) {
    const attrConditions = Object.entries(params.attrs).map(([key, value]) => ({
      attributes: {
        some: {
          value: { contains: value, mode: 'insensitive' as const },
          categoryAttribute: { key },
        },
      },
    }))
    where.AND = attrConditions
  }

  // ── Sorting ───────────────────────────────────────────────
  const sortField = params.sortBy ?? 'publishedAt'
  const sortOrder = params.sortOrder ?? 'desc'
  const orderBy: Prisma.ListingOrderByWithRelationInput[] = [
    { featuredUntil: 'desc' }, // Featured always first
    { [sortField]: sortOrder },
  ]

  const [listings, total] = await prisma.$transaction([
    prisma.listing.findMany({ where, select: SEARCH_SELECT, skip, take: limit, orderBy }),
    prisma.listing.count({ where }),
  ])

  return { listings, page, limit, total, query: params.q ?? '' }
}

// ── Autocomplete suggestions ──────────────────────────────────

export async function getSearchSuggestions(q: string, limit = 8) {
  if (!q || q.trim().length < 2) return []

  const kw = q.trim()

  // Pull distinct titles that match — lightweight, no full select
  const results = await prisma.listing.findMany({
    where: {
      status: ListingStatus.ACTIVE,
      OR: [
        { title:   { contains: kw, mode: 'insensitive' } },
        { titleAm: { contains: kw, mode: 'insensitive' } },
      ],
    },
    select: { title: true, titleAm: true, slug: true, category: { select: { name: true, nameAm: true } } },
    take: limit,
    orderBy: { views: 'desc' }, // Most-viewed first
    distinct: ['title'],
  })

  return results.map((r) => ({
    title:    r.title,
    titleAm:  r.titleAm,
    slug:     r.slug,
    category: r.category,
  }))
}

// ── Related listings ──────────────────────────────────────────

export async function getRelatedListings(listingId: string, limit = 6) {
  const source = await prisma.listing.findUnique({
    where: { id: listingId },
    select: { categoryId: true, locationId: true, price: true },
  })
  if (!source) return []

  const price = Number(source.price)
  return prisma.listing.findMany({
    where: {
      status:     ListingStatus.ACTIVE,
      categoryId: source.categoryId,
      id:         { not: listingId },
      price:      { gte: price * 0.5, lte: price * 2.0 }, // ±50% price range
    },
    select: {
      id: true, title: true, titleAm: true, price: true, currency: true,
      condition: true, slug: true, createdAt: true,
      images: {
        select: { url: true, thumbnailUrl: true },
        orderBy: [
          { isPrimary: 'desc' as const },
          { sortOrder: 'asc' as const },
        ] as Array<{ isPrimary?: 'asc' | 'desc'; sortOrder?: 'asc' | 'desc' }>,
        take: 1,
      },
      location: { select: { name: true, nameAm: true } },
    },
    take: limit,
    orderBy: { publishedAt: 'desc' },
  })
}
