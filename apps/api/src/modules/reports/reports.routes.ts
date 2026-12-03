// =============================================================
// Reports Routes — static routes before /:id
// =============================================================

import { Router, IRouter } from 'express'
import { authenticate, requireRole } from '@/shared/middleware/auth.middleware'
import { validateBody, validateParams } from '@/shared/middleware/validate.middleware'
import { asyncHandler } from '@/shared/utils/asyncHandler'
import { CreateReportSchema, IdParamSchema, ResolveReportSchema } from '@ethiopian-marketplace/validation'
import { z } from 'zod'
import {
  handleCreateReport,
  handleMyReports,
  handleListReports,
  handleResolveReport,
} from './reports.controller'

export const reportsRouter: IRouter = Router()

const modAuth = [authenticate, requireRole('ADMIN', 'SUPER_ADMIN', 'MODERATOR')]

const ResolveWithActionSchema = ResolveReportSchema.extend({
  action: z.enum(['NONE', 'REMOVE_LISTING', 'WARN_USER', 'SUSPEND_USER']).optional(),
})

reportsRouter.get('/mine', authenticate, asyncHandler(handleMyReports))
reportsRouter.post('/', authenticate, validateBody(CreateReportSchema), asyncHandler(handleCreateReport))

// Moderation queue (admin / moderator)
reportsRouter.get('/', ...modAuth, asyncHandler(handleListReports))
reportsRouter.patch(
  '/:id/resolve',
  ...modAuth,
  validateParams(IdParamSchema),
  validateBody(ResolveWithActionSchema),
  asyncHandler(handleResolveReport),
)
