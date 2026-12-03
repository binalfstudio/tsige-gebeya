import type { Request, Response } from 'express'
import { sendSuccess } from '@/shared/utils/response'
import { ValidationError } from '@/shared/utils/errors'
import { z } from 'zod'
import {
  createReview, listSellerReviews, getReviewForOrder, deleteReview, adminListReviews,
} from './reviews.service'

const CreateReviewSchema = z.object({
  sellerId:  z.string().cuid(),
  listingId: z.string().cuid().optional(),
  orderId:   z.string().cuid().optional(),
  rating:    z.number().int().min(1).max(5),
  title:     z.string().max(120).optional(),
  content:   z.string().max(2000).optional(),
})

export async function handleCreateReview(req: Request, res: Response) {
  const parsed = CreateReviewSchema.safeParse(req.body)
  if (!parsed.success) throw new ValidationError('Invalid review data.', parsed.error.issues)
  const review = await createReview(req.user!.id, parsed.data)
  sendSuccess(res, review, 201)
}

export async function handleListSellerReviews(req: Request, res: Response) {
  const { sellerId } = req.params
  const page  = Number(req.query.page  ?? 1)
  const limit = Number(req.query.limit ?? 10)
  const result = await listSellerReviews(sellerId!, { page, limit })
  sendSuccess(res, result)
}

export async function handleGetOrderReview(req: Request, res: Response) {
  const review = await getReviewForOrder(req.params.orderId!, req.user!.id)
  sendSuccess(res, review ?? null)
}

export async function handleDeleteReview(req: Request, res: Response) {
  const roles = req.user!.roles as string[]
  const isAdmin = roles.some(r => ['ADMIN', 'SUPER_ADMIN', 'MODERATOR'].includes(r))
  const result = await deleteReview(req.params.id!, req.user!.id, isAdmin)
  sendSuccess(res, result)
}

export async function handleAdminListReviews(req: Request, res: Response) {
  const page  = Number(req.query.page  ?? 1)
  const limit = Number(req.query.limit ?? 20)
  const result = await adminListReviews({ page, limit })
  sendSuccess(res, result)
}
