// =============================================================
// Promotions Routes
// =============================================================

import { Router, IRouter } from 'express'
import { z } from 'zod'
import { authenticate, requireRole } from '@/shared/middleware/auth.middleware'
import { validateBody, validateParams } from '@/shared/middleware/validate.middleware'
import { asyncHandler } from '@/shared/utils/asyncHandler'
import { IdParamSchema } from '@ethiopian-marketplace/validation'
import {
  handleListPackages,
  handleMyPromotions,
  handleCreatePromotion,
  handleCancelPromotion,
} from './promotions.controller'

export const promotionsRouter: IRouter = Router()

const sellerAuth = [authenticate, requireRole('SELLER', 'ADMIN', 'SUPER_ADMIN')]

const CreatePromotionSchema = z.object({
  listingId: z.string().cuid(),
  packageId: z.string().cuid(),
})

promotionsRouter.get('/packages', asyncHandler(handleListPackages))
promotionsRouter.get('/mine', ...sellerAuth, asyncHandler(handleMyPromotions))
promotionsRouter.post('/', ...sellerAuth, validateBody(CreatePromotionSchema), asyncHandler(handleCreatePromotion))
promotionsRouter.post('/:id/cancel', ...sellerAuth, validateParams(IdParamSchema), asyncHandler(handleCancelPromotion))
