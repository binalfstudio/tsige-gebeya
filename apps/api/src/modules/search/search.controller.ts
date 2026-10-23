// =============================================================
// Search Controller
// =============================================================

import { Request, Response, NextFunction } from 'express'
import { sendSuccess, sendPaginated } from '@/shared/utils/response'
import { searchListings, getSearchSuggestions, getRelatedListings } from './search.service'
import { ListingCondition } from '@prisma/client'
import type { SearchParams } from './search.service'

// GET /api/v1/search
export async function handleSearch(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    // Pull known params; remaining query params become attribute filters
    const {
      q, categoryId, locationId, minPrice, maxPrice,
      condition, sortBy, sortOrder, page, limit, ...rest
    } = req.query

    // Filter out internal Express query params — keep only attr filters
    const attrKeys = Object.keys(rest).filter((k) => !['_', 'callback'].includes(k))
    const attrs: Record<string, string> = {}
    for (const key of attrKeys) {
      if (typeof rest[key] === 'string') attrs[key] = rest[key]
    }

    const params: SearchParams = {
      q:          typeof q          === 'string' ? q          : undefined,
      categoryId: typeof categoryId === 'string' ? categoryId : undefined,
      locationId: typeof locationId === 'string' ? locationId : undefined,
      minPrice:   minPrice ? Number(minPrice)  : undefined,
      maxPrice:   maxPrice ? Number(maxPrice)  : undefined,
      condition:  condition as ListingCondition | undefined,
      sortBy:     sortBy    as SearchParams['sortBy'],
      sortOrder:  sortOrder as 'asc' | 'desc' | undefined,
      page:       page  ? Number(page)  : 1,
      limit:      limit ? Math.min(Number(limit), 100) : 20,
      attrs:      Object.keys(attrs).length > 0 ? attrs : undefined,
    }

    const { listings, page: p, limit: l, total } = await searchListings(params)
    sendPaginated(res, listings, { page: p, limit: l, total })
  } catch (e) { next(e) }
}

// GET /api/v1/search/suggestions?q=...
export async function handleSuggestions(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const q = typeof req.query['q'] === 'string' ? req.query['q'] : ''
    sendSuccess(res, await getSearchSuggestions(q))
  } catch (e) { next(e) }
}

// GET /api/v1/search/related/:id
export async function handleRelated(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    sendSuccess(res, await getRelatedListings(req.params['id'] ?? ''))
  } catch (e) { next(e) }
}
