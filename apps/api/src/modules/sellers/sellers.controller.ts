// =============================================================
// Sellers Controller
// =============================================================

import { Request, Response, NextFunction } from 'express'
import { sendSuccess, sendPaginated } from '@/shared/utils/response'
import {
  createSellerProfile,
  getMySellerProfile,
  getPublicSellerProfile,
  updateSellerProfile,
  getSellerListings,
  submitVerification,
  getSellerReviews,
} from './sellers.service'
import type {
  CreateSellerProfileInput,
  UpdateSellerProfileInput,
  SubmitVerificationInput,
} from './sellers.types'

export async function handleCreateSellerProfile(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    sendSuccess(res, await createSellerProfile(req.user!.id, req.body as CreateSellerProfileInput), 201)
  } catch (err) { next(err) }
}

export async function handleGetMySellerProfile(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    sendSuccess(res, await getMySellerProfile(req.user!.id))
  } catch (err) { next(err) }
}

export async function handleUpdateSellerProfile(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    sendSuccess(res, await updateSellerProfile(req.user!.id, req.body as UpdateSellerProfileInput))
  } catch (err) { next(err) }
}

export async function handleGetPublicSellerProfile(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const id = req.params['id'] ?? ''
    sendSuccess(res, await getPublicSellerProfile(id))
  } catch (err) { next(err) }
}

export async function handleGetSellerListings(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const id = req.params['id'] ?? ''
    const { listings, page, limit, total } = await getSellerListings(id, req)
    sendPaginated(res, listings, { page, limit, total })
  } catch (err) { next(err) }
}

export async function handleSubmitVerification(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { documentType, documentUrl } = req.body as SubmitVerificationInput
    await submitVerification(req.user!.id, documentType, documentUrl)
    sendSuccess(res, { message: 'Verification documents submitted for review.' })
  } catch (err) { next(err) }
}

export async function handleGetSellerReviews(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const id = req.params['id'] ?? ''
    const { reviews, page, limit, total } = await getSellerReviews(id, req)
    sendPaginated(res, reviews, { page, limit, total })
  } catch (err) { next(err) }
}
