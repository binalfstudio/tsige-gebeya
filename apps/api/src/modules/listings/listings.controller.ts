// =============================================================
// Listings Controller
// =============================================================

import { Request, Response, NextFunction } from 'express'
import { sendSuccess, sendPaginated, sendNoContent } from '@/shared/utils/response'
import {
  createListing, getListingByIdOrSlug,
  browseListings, getMyListings, updateListing,
  publishListing, unpublishListing, markAsSold,
  deleteListing, addListingImage, deleteListingImage,
  reorderListingImages, adminUpdateListingStatus,
} from './listings.service'
import type { CreateListingInput, UpdateListingInput, ListingQueryParams } from './listings.types'
import { ListingStatus, ListingCondition } from '@prisma/client'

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

// GET /api/v1/listings/:id
export async function handleGetListing(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    sendSuccess(res, await getListingByIdOrSlug(req.params['id'] ?? '', req.user?.id))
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

// POST /api/v1/listings/:id/images  (URL-based, for Milestone 3)
export async function handleAddImage(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const body = req.body as { url: string; thumbnailUrl?: string; width?: number; height?: number }
    const image = await addListingImage(req.params['id'] ?? '', req.user!.id, body)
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
