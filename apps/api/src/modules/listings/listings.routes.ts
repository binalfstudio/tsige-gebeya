// =============================================================
// Listings Routes
// Static routes before /:id.
// =============================================================

import { Router, IRouter } from 'express'
import multer from 'multer'
import path from 'path'
import fs from 'fs'
import { authenticate, optionalAuth, requireRole } from '@/shared/middleware/auth.middleware'
import { validateBody } from '@/shared/middleware/validate.middleware'
import { asyncHandler } from '@/shared/utils/asyncHandler'
import { CreateListingSchema, UpdateListingSchema } from '@ethiopian-marketplace/validation'
import { z } from 'zod'
import { ListingStatus } from '@prisma/client'
import {
  handleBrowse, handleCreate, handleMyListings, handleGetListing, handleGetDraftListing,
  handleUpdate, handlePublish, handleUnpublish, handleMarkSold,
  handleDelete, handleAddImage, handleDeleteImage, handleReorderImages,
  handleAdminStatus, handleImageUpload,
} from './listings.controller'

export const listingsRouter: IRouter = Router()

const sellerAuth = [authenticate, requireRole('SELLER')]
const adminAuth  = [authenticate, requireRole('ADMIN', 'SUPER_ADMIN', 'MODERATOR')]

// ── Multer — disk storage for listing image uploads ───────────────
const uploadDir = path.join(process.cwd(), 'public', 'uploads', 'listings')
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true })

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadDir),
  filename:    (_req, file, cb) => {
    const ext  = path.extname(file.originalname).toLowerCase() || '.jpg'
    const name = `${Date.now()}-${Math.random().toString(36).slice(2)}${ext}`
    cb(null, name)
  },
})

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10 MB max
  fileFilter: (_req, file, cb) => {
    const allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/gif']
    if (allowed.includes(file.mimetype)) cb(null, true)
    else cb(new Error('Only JPEG, PNG, WebP, and GIF images are allowed.'))
  },
})

// ── Public browse ─────────────────────────────────────────────────
listingsRouter.get('/', asyncHandler(handleBrowse))

// ── Seller's own listings — must be BEFORE /:id ───────────────────
listingsRouter.get('/me', authenticate, asyncHandler(handleMyListings))

// ── Create listing ────────────────────────────────────────────────
listingsRouter.post('/', ...sellerAuth, validateBody(CreateListingSchema), asyncHandler(handleCreate))

// ── Single listing (public, optional auth for isFavorited) ────────
listingsRouter.get('/:id', optionalAuth, asyncHandler(handleGetListing))

// ── Draft fetch for seller (includes DRAFT status) ────────────────
listingsRouter.get('/:id/draft', ...sellerAuth, asyncHandler(handleGetDraftListing))

// ── Seller mutations ──────────────────────────────────────────────
listingsRouter.patch('/:id', ...sellerAuth, validateBody(UpdateListingSchema), asyncHandler(handleUpdate))
listingsRouter.delete('/:id', ...sellerAuth, asyncHandler(handleDelete))
listingsRouter.post('/:id/publish', ...sellerAuth, asyncHandler(handlePublish))
listingsRouter.post('/:id/unpublish', ...sellerAuth, asyncHandler(handleUnpublish))
listingsRouter.post('/:id/sold', ...sellerAuth, asyncHandler(handleMarkSold))

// ── Multipart image upload (Milestone 4) — BEFORE the URL-only route ──
listingsRouter.post(
  '/:id/images/upload',
  ...sellerAuth,
  upload.single('image'),
  asyncHandler(handleImageUpload),
)

// ── Image management (URL-based) ──────────────────────────────────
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

// ── Admin moderation ──────────────────────────────────────────────
listingsRouter.patch(
  '/:id/admin-status',
  ...adminAuth,
  validateBody(z.object({
    status: z.nativeEnum(ListingStatus),
    reason: z.string().max(500).optional(),
  })),
  asyncHandler(handleAdminStatus),
)
