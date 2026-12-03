import { Router, IRouter } from 'express'
import { authenticate, requireRole } from '@/shared/middleware/auth.middleware'
import { asyncHandler } from '@/shared/utils/asyncHandler'
import {
  handleCreateReview,
  handleListSellerReviews,
  handleGetOrderReview,
  handleDeleteReview,
  handleAdminListReviews,
} from './reviews.controller'

export const reviewsRouter: IRouter = Router()

const auth      = [authenticate]
const adminAuth = [authenticate, requireRole('ADMIN', 'SUPER_ADMIN', 'MODERATOR')]

// ── Public ────────────────────────────────────────────────────
reviewsRouter.get('/sellers/:sellerId', asyncHandler(handleListSellerReviews))

// ── Authenticated ─────────────────────────────────────────────
reviewsRouter.post( '/',                ...auth,      asyncHandler(handleCreateReview))
reviewsRouter.get(  '/orders/:orderId', ...auth,      asyncHandler(handleGetOrderReview))
reviewsRouter.delete('/:id',            ...auth,      asyncHandler(handleDeleteReview))

// ── Admin ─────────────────────────────────────────────────────
reviewsRouter.get('/admin/all',         ...adminAuth, asyncHandler(handleAdminListReviews))
