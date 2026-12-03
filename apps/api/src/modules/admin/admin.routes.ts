import { Router, IRouter } from 'express'
import { authenticate, requireRole } from '@/shared/middleware/auth.middleware'
import { asyncHandler } from '@/shared/utils/asyncHandler'
import {
  handleGetStats,
  handleAdminListings,
  handleAdminUpdateListing,
  handleAdminUsers,
  handleAdminUpdateUser,
  handleAdminOrders,
  handleAdminUpdateOrder,
  handleAdminVerifySeller,
  handleAdminCategories,
  handleAdminCreateCategory,
  handleAdminAIUsage,
} from './admin.controller'

export const adminRouter: IRouter = Router()
const adminAuth = [authenticate, requireRole('ADMIN', 'SUPER_ADMIN')]

adminRouter.get( '/stats',             ...adminAuth, asyncHandler(handleGetStats))
adminRouter.get( '/dashboard/stats',   ...adminAuth, asyncHandler(handleGetStats))
adminRouter.get( '/listings',          ...adminAuth, asyncHandler(handleAdminListings))
adminRouter.patch('/listings/:id',     ...adminAuth, asyncHandler(handleAdminUpdateListing))
adminRouter.get( '/users',             ...adminAuth, asyncHandler(handleAdminUsers))
adminRouter.patch('/users/:id',        ...adminAuth, asyncHandler(handleAdminUpdateUser))
adminRouter.get( '/orders',            ...adminAuth, asyncHandler(handleAdminOrders))
adminRouter.patch('/orders/:id/status', ...adminAuth, asyncHandler(handleAdminUpdateOrder))
adminRouter.patch('/sellers/:id/verify', ...adminAuth, asyncHandler(handleAdminVerifySeller))
adminRouter.get( '/categories',        ...adminAuth, asyncHandler(handleAdminCategories))
adminRouter.post('/categories',        ...adminAuth, asyncHandler(handleAdminCreateCategory))
adminRouter.get( '/ai-usage',          ...adminAuth, asyncHandler(handleAdminAIUsage))
