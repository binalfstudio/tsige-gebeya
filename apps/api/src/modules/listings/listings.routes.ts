// =============================================================
// Listings Routes
// Static routes before /:id.
// =============================================================

import { Router, IRouter } from 'express'
import { authenticate, optionalAuth, requireRole } from '@/shared/middleware/auth.middleware'
import { validateBody } from '@/shared/middleware/validate.middleware'
import { asyncHandler } from '@/shared/utils/asyncHandler'
import { CreateListingSchema, UpdateListingSchema } from '@ethiopian-marketplace/validation'
import { z } from 'zod'
import { ListingStatus } from '@prisma/client'
import {
  handleBrowse, handleCreate, handleMyListings, handleGetListing,
  handleUpdate, handlePublish, handleUnpublish, handleMarkSold,
  handleDelete, handleAddImage, handleDeleteImage, handleReorderImages,
  handleAdminStatus,
} from './listings.controller'

export const listingsRouter: IRouter = Router()

const sellerAuth = [authenticate, requireRole('SELLER')]
const adminAuth  = [authenticate, requireRole('ADMIN', 'SUPER_ADMIN', 'MODERATOR')]

// ── Public browse ─────────────────────────────────────────────
listingsRouter.get('/', asyncHandler(handleBrowse))

// ── Seller's own listings — must be BEFORE /:id ───────────────
listingsRouter.get('/me', authenticate, asyncHandler(handleMyListings))

// ── Create listing ────────────────────────────────────────────
listingsRouter.post('/', ...sellerAuth, validateBody(CreateListingSchema), asyncHandler(handleCreate))

// ── Single listing (public, optional auth for isFavorited) ────
listingsRouter.get('/:id', optionalAuth, asyncHandler(handleGetListing))

// ── Seller mutations ──────────────────────────────────────────
listingsRouter.patch('/:id', ...sellerAuth, validateBody(UpdateListingSchema), asyncHandler(handleUpdate))
listingsRouter.delete('/:id', ...sellerAuth, asyncHandler(handleDelete))
listingsRouter.post('/:id/publish', ...sellerAuth, asyncHandler(handlePublish))
listingsRouter.post('/:id/unpublish', ...sellerAuth, asyncHandler(handleUnpublish))
listingsRouter.post('/:id/sold', ...sellerAuth, asyncHandler(handleMarkSold))

// ── Image management (URL-based for now; file upload in M10) ──
listingsRouter.post(
  '/:id/images',
  ...sellerAuth,
  validateBody(z.object({
    url: z.string().url(),
    thumbnailUrl: z.string().url().optional(),
    width: z.number().int().positive().optional(),
    height: z.number().int().positive().optional(),
    sizeBytes: z.number().int().positive().optional(),
  })),
  asyncHandler(handleAddImage),
)
listingsRouter.delete('/:id/images/:imageId', ...sellerAuth, asyncHandler(handleDeleteImage))
listingsRouter.patch(
  '/:id/images/reorder',
  ...sellerAuth,
  validateBody(z.object({ imageIds: z.array(z.string().cuid()).min(1) })),
  asyncHandler(handleReorderImages),
)

// ── Admin moderation ──────────────────────────────────────────
listingsRouter.patch(
  '/:id/admin-status',
  ...adminAuth,
  validateBody(z.object({
    status: z.nativeEnum(ListingStatus),
    reason: z.string().max(500).optional(),
  })),
  asyncHandler(handleAdminStatus),
)
