import { Router, IRouter } from 'express'
import { authenticate, requireRole } from '@/shared/middleware/auth.middleware'
import { asyncHandler } from '@/shared/utils/asyncHandler'
import { handleListingAssist, handleBuyerAssist, handleModerate } from './ai.controller'

export const aiRouter: IRouter = Router()

const auth       = [authenticate]
const sellerAuth = [authenticate, requireRole('SELLER', 'ADMIN', 'SUPER_ADMIN')]

// Listing assistant — seller only (generates listing drafts)
aiRouter.post('/listing-assist', ...sellerAuth, asyncHandler(handleListingAssist))

// Buyer assistant — any logged-in user
aiRouter.post('/buyer-assist', ...auth, asyncHandler(handleBuyerAssist))

// Moderation check — seller only (called before publish)
aiRouter.post('/moderate', ...sellerAuth, asyncHandler(handleModerate))
