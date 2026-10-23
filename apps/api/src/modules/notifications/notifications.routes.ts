import { Router, IRouter } from 'express'
import { authenticate } from '@/shared/middleware/auth.middleware'
import { asyncHandler } from '@/shared/utils/asyncHandler'
import { validateParams } from '@/shared/middleware/validate.middleware'
import { IdParamSchema } from '@ethiopian-marketplace/validation'
import {
  handleList,
  handleMarkRead,
  handleMarkAllRead,
  handleDelete,
  handleUnreadCount,
} from './notifications.controller'

export const notificationsRouter: IRouter = Router()

notificationsRouter.use(authenticate)

// Static routes before /:id
notificationsRouter.get('/unread-count',    asyncHandler(handleUnreadCount))
notificationsRouter.patch('/read-all',      asyncHandler(handleMarkAllRead))

// Collection + individual
notificationsRouter.get('/',                asyncHandler(handleList))
notificationsRouter.patch('/:id/read',      validateParams(IdParamSchema), asyncHandler(handleMarkRead))
notificationsRouter.delete('/:id',          validateParams(IdParamSchema), asyncHandler(handleDelete))
