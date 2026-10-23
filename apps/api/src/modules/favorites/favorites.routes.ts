// =============================================================
// Favorites Routes — all require authentication
// =============================================================

import { Router, IRouter } from 'express'
import { authenticate } from '@/shared/middleware/auth.middleware'
import { asyncHandler } from '@/shared/utils/asyncHandler'
import { handleListFavorites, handleAddFavorite, handleRemoveFavorite } from './favorites.controller'

export const favoritesRouter: IRouter = Router()

favoritesRouter.use(authenticate)

favoritesRouter.get('/',                  asyncHandler(handleListFavorites))
favoritesRouter.post('/:listingId',        asyncHandler(handleAddFavorite))
favoritesRouter.delete('/:listingId',      asyncHandler(handleRemoveFavorite))
