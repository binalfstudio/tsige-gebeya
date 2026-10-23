// =============================================================
// Favorites Controller
// =============================================================

import { Request, Response, NextFunction } from 'express'
import { sendSuccess, sendPaginated, sendNoContent } from '@/shared/utils/response'
import { addFavorite, removeFavorite, listFavorites } from './favorites.service'

// GET /api/v1/favorites
export async function handleListFavorites(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { favorites, page, limit, total } = await listFavorites(req.user!.id, req)
    sendPaginated(res, favorites, { page, limit, total })
  } catch (e) { next(e) }
}

// POST /api/v1/favorites/:listingId
export async function handleAddFavorite(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const fav = await addFavorite(req.user!.id, req.params['listingId'] ?? '')
    sendSuccess(res, fav, 201)
  } catch (e) { next(e) }
}

// DELETE /api/v1/favorites/:listingId
export async function handleRemoveFavorite(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    await removeFavorite(req.user!.id, req.params['listingId'] ?? '')
    sendNoContent(res)
  } catch (e) { next(e) }
}
