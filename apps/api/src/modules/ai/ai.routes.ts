import { Router, IRouter } from 'express'
import { authenticate, optionalAuth, requireRole } from '@/shared/middleware/auth.middleware'
import { aiRateLimit } from '@/shared/middleware/rateLimit.middleware'
import { asyncHandler } from '@/shared/utils/asyncHandler'
import { handleListingAssist, handleBuyerAssist, handleModerate } from './ai.controller'

export const aiRouter: IRouter = Router()

const sellerAuth = [authenticate, requireRole('SELLER', 'ADMIN', 'SUPER_ADMIN')]

// Listing assistant — seller only (generates listing drafts)
aiRouter.post('/listing-assist', ...sellerAuth, aiRateLimit, asyncHandler(handleListingAssist))

// Buyer assistant — available to both signed-in users and guests
aiRouter.post('/buyer-assist', optionalAuth, aiRateLimit, asyncHandler(handleBuyerAssist))

// Moderation check — seller only (called before publish)
aiRouter.post('/moderate', ...sellerAuth, asyncHandler(handleModerate))
