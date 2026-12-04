// =============================================================
// Listings Controller
// =============================================================

import { Request, Response, NextFunction } from 'express'
import { sendSuccess, sendPaginated, sendNoContent } from '@/shared/utils/response'
import {
  createListing, getListingByIdOrSlug, getMyListing,
  browseListings, getMyListings, updateListing,
  publishListing, unpublishListing, markAsSold,
  deleteListing, addListingImage, deleteListingImage,
  reorderListingImages, adminUpdateListingStatus,
} from './listings.service'
import type { CreateListingInput, UpdateListingInput, ListingQueryParams } from './listings.types'
import { ListingStatus, ListingCondition } from '@prisma/client'
import { persistUploadedMedia } from '@/shared/services/storage/media-store'

// GET /api/v1/listings
export async function handleBrowse(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const params: ListingQueryParams = {
      page: req.query['page'] ? Number(req.query['page']) : 1,
      limit: req.query['limit'] ? Math.min(Number(req.query['limit']), 100) : 20,
      sortBy: (req.query['sortBy'] as ListingQueryParams['sortBy']) ?? 'publishedAt',
      sortOrder: (req.query['sortOrder'] as 'asc' | 'desc') ?? 'desc',
      categoryId: req.query['categoryId'] as string | undefined,
      locationId: req.query['locationId'] as string | undefined,
      minPrice: req.query['minPrice'] ? Number(req.query['minPrice']) : undefined,
      maxPrice: req.query['maxPrice'] ? Number(req.query['maxPrice']) : undefined,
      condition: req.query['condition'] as ListingCondition | undefined,
      sellerId: req.query['sellerId'] as string | undefined,
      featured: req.query['featured'] === 'true',
    }
    const { listings, page, limit, total } = await browseListings(params)
    sendPaginated(res, listings, { page, limit, total })
  } catch (e) { next(e) }
}

// POST /api/v1/listings
export async function handleCreate(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    sendSuccess(res, await createListing(req.user!.id, req.body as CreateListingInput), 201)
  } catch (e) { next(e) }
}

// GET /api/v1/listings/me
export async function handleMyListings(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { listings, page, limit, total } = await getMyListings(req.user!.id, req)
    sendPaginated(res, listings, { page, limit, total })
  } catch (e) { next(e) }
}

// GET /api/v1/listings/:id  (public — ACTIVE or SOLD only)
export async function handleGetListing(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    sendSuccess(res, await getListingByIdOrSlug(req.params['id'] ?? '', req.user?.id))
  } catch (e) { next(e) }
}

// GET /api/v1/listings/:id/draft  (seller-auth — returns any status including DRAFT)
export async function handleGetDraftListing(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    sendSuccess(res, await getMyListing(req.params['id'] ?? '', req.user!.id))
  } catch (e) { next(e) }
}

// PATCH /api/v1/listings/:id
export async function handleUpdate(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    sendSuccess(res, await updateListing(req.params['id'] ?? '', req.user!.id, req.body as UpdateListingInput))
  } catch (e) { next(e) }
}

// POST /api/v1/listings/:id/publish
export async function handlePublish(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    sendSuccess(res, await publishListing(req.params['id'] ?? '', req.user!.id))
  } catch (e) { next(e) }
}

// POST /api/v1/listings/:id/unpublish
export async function handleUnpublish(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    sendSuccess(res, await unpublishListing(req.params['id'] ?? '', req.user!.id))
  } catch (e) { next(e) }
}

// POST /api/v1/listings/:id/sold
export async function handleMarkSold(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    sendSuccess(res, await markAsSold(req.params['id'] ?? '', req.user!.id))
  } catch (e) { next(e) }
}

// DELETE /api/v1/listings/:id
export async function handleDelete(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    await deleteListing(req.params['id'] ?? '', req.user!.id)
    sendNoContent(res)
  } catch (e) { next(e) }
}

// POST /api/v1/listings/:id/images  (URL-based)
export async function handleAddImage(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const body = req.body as { url: string; thumbnailUrl?: string; width?: number; height?: number }
    const image = await addListingImage(req.params['id'] ?? '', req.user!.id, body)
    sendSuccess(res, image, 201)
  } catch (e) { next(e) }
}

// POST /api/v1/listings/:id/images/upload  (multipart file upload — Milestone 4)
export async function handleImageUpload(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const file = req.file
    if (!file) {
      res.status(400).json({ error: { code: 'NO_FILE', message: 'No image file provided.' } })
      return
    }

    // Store as a relative path so both web (Vite proxy) and mobile (prepends API_URL) work.
    // Web:    /uploads/listings/foo.jpg  → Vite proxies to http://localhost:4000/uploads/...
    // Mobile: API_URL + /uploads/listings/foo.jpg  (mobile prepends its base URL)
    const relativePath = `/uploads/listings/${file.filename}`
    const sizeBytes = await persistUploadedMedia(file.path, relativePath, file.mimetype)

    const image = await addListingImage(req.params['id'] ?? '', req.user!.id, {
      url: relativePath,
      sizeBytes,
    })
    sendSuccess(res, image, 201)
  } catch (e) { next(e) }
}

// DELETE /api/v1/listings/:id/images/:imageId
export async function handleDeleteImage(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    await deleteListingImage(req.params['id'] ?? '', req.params['imageId'] ?? '', req.user!.id)
    sendNoContent(res)
  } catch (e) { next(e) }
}

// PATCH /api/v1/listings/:id/images/reorder
export async function handleReorderImages(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { imageIds } = req.body as { imageIds: string[] }
    await reorderListingImages(req.params['id'] ?? '', req.user!.id, imageIds)
    sendSuccess(res, { message: 'Images reordered.' })
  } catch (e) { next(e) }
}

// PATCH /api/v1/admin/listings/:id/status (admin)
export async function handleAdminStatus(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { status, reason } = req.body as { status: ListingStatus; reason?: string }
    await adminUpdateListingStatus(req.params['id'] ?? '', status, req.user!.id, reason)
    sendSuccess(res, { message: 'Listing status updated.' })
  } catch (e) { next(e) }
}
