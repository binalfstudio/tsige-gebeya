// =============================================================
// Pagination utilities
// Parses and validates page/limit query params.
// Builds Prisma skip/take values.
// =============================================================

import { Request } from 'express'

export const PAGINATION_DEFAULTS = {
  page: 1,
  limit: 20,
  maxLimit: 100,
} as const

export interface PaginationParams {
  page: number
  limit: number
  skip: number
}

/**
 * Parse pagination query params from a request.
 * Falls back to defaults and clamps limit to maxLimit.
 *
 * @example
 * const { page, limit, skip } = parsePagination(req)
 * const listings = await prisma.listing.findMany({ skip, take: limit })
 */
export function parsePagination(req: Request): PaginationParams {
  const rawPage = parseInt(String(req.query['page'] ?? PAGINATION_DEFAULTS.page), 10)
  const rawLimit = parseInt(String(req.query['limit'] ?? PAGINATION_DEFAULTS.limit), 10)

  const page = isNaN(rawPage) || rawPage < 1 ? PAGINATION_DEFAULTS.page : rawPage
  const limit = isNaN(rawLimit) || rawLimit < 1
    ? PAGINATION_DEFAULTS.limit
    : Math.min(rawLimit, PAGINATION_DEFAULTS.maxLimit)

  return {
    page,
    limit,
    skip: (page - 1) * limit,
  }
}

/**
 * Build sort parameters for Prisma orderBy.
 * Validates the sortBy field against an allow-list.
 *
 * @example
 * const sort = parseSorting(req, ['price', 'createdAt', 'publishedAt'], 'createdAt')
 * // { createdAt: 'desc' }
 */
export function parseSorting<T extends string>(
  req: Request,
  allowedFields: readonly T[],
  defaultField: T,
  defaultOrder: 'asc' | 'desc' = 'desc',
): Record<T, 'asc' | 'desc'> {
  const rawSortBy = String(req.query['sortBy'] ?? defaultField)
  const rawOrder = String(req.query['sortOrder'] ?? defaultOrder)

  const sortBy = (allowedFields as readonly string[]).includes(rawSortBy)
    ? (rawSortBy as T)
    : defaultField

  const order: 'asc' | 'desc' = rawOrder === 'asc' ? 'asc' : 'desc'

  return { [sortBy]: order } as Record<T, 'asc' | 'desc'>
}
