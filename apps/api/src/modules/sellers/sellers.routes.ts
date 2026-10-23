// =============================================================
// Sellers Routes
// NOTE: /me routes MUST be before /:id to prevent Express
// matching the literal string "me" as a dynamic :id parameter.
// =============================================================

import { Router, IRouter } from 'express'
import { authenticate, requireRole } from '@/shared/middleware/auth.middleware'
import { validateBody, validateParams } from '@/shared/middleware/validate.middleware'
import { asyncHandler } from '@/shared/utils/asyncHandler'
import {
  CreateSellerProfileSchema,
  UpdateSellerProfileSchema,
  IdParamSchema,
} from '@ethiopian-marketplace/validation'
import { z } from 'zod'
import {
  handleCreateSellerProfile,
  handleGetMySellerProfile,
  handleUpdateSellerProfile,
  handleGetPublicSellerProfile,
  handleGetSellerListings,
  handleSubmitVerification,
  handleGetSellerReviews,
} from './sellers.controller'

export const sellersRouter: IRouter = Router()

// ── Authenticated seller routes ───────────────────────────────

sellersRouter.post('/', authenticate, validateBody(CreateSellerProfileSchema), asyncHandler(handleCreateSellerProfile))
sellersRouter.get('/me', authenticate, asyncHandler(handleGetMySellerProfile))
sellersRouter.patch('/me', authenticate, requireRole('SELLER'), validateBody(UpdateSellerProfileSchema), asyncHandler(handleUpdateSellerProfile))

sellersRouter.post(
  '/me/verify',
  authenticate,
  requireRole('SELLER'),
  validateBody(
    z.object({
      documentType: z.enum([
        'NATIONAL_ID',
        'PASSPORT',
        'TRADE_LICENSE',
        'BUSINESS_REGISTRATION',
        'OTHER',
      ]),
      documentUrl: z.string().url('Invalid document URL'),
    }),
  ),
  asyncHandler(handleSubmitVerification),
)

// ── Public routes ─────────────────────────────────────────────

sellersRouter.get('/:id', validateParams(IdParamSchema), asyncHandler(handleGetPublicSellerProfile))
sellersRouter.get('/:id/listings', validateParams(IdParamSchema), asyncHandler(handleGetSellerListings))
sellersRouter.get('/:id/reviews', validateParams(IdParamSchema), asyncHandler(handleGetSellerReviews))
