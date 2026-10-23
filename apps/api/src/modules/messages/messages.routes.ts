// =============================================================
// Messages Routes — all require authentication
// Static routes BEFORE /:id
// =============================================================

import { Router, IRouter } from 'express'
import { authenticate } from '@/shared/middleware/auth.middleware'
import { validateBody, validateParams } from '@/shared/middleware/validate.middleware'
import { asyncHandler } from '@/shared/utils/asyncHandler'
import { z } from 'zod'
import { IdParamSchema } from '@ethiopian-marketplace/validation'
import {
  handleStartConversation,
  handleGetConversations,
  handleGetConversation,
  handleGetMessages,
  handleSendMessage,
  handleMarkRead,
  handleUnreadCount,
} from './messages.controller'

export const messagesRouter: IRouter = Router()

messagesRouter.use(authenticate)

// Static routes first
messagesRouter.get('/unread-count', asyncHandler(handleUnreadCount))

// Collection
messagesRouter.get('/', asyncHandler(handleGetConversations))
messagesRouter.post(
  '/',
  validateBody(z.object({
    recipientId: z.string().cuid(),
    listingId:   z.string().cuid().optional(),
    message:     z.string().min(1, 'Message cannot be empty').max(2000).trim(),
  })),
  asyncHandler(handleStartConversation),
)

// Single conversation
messagesRouter.get('/:id',          validateParams(IdParamSchema), asyncHandler(handleGetConversation))
messagesRouter.get('/:id/messages', validateParams(IdParamSchema), asyncHandler(handleGetMessages))
messagesRouter.patch('/:id/read',   validateParams(IdParamSchema), asyncHandler(handleMarkRead))
messagesRouter.post(
  '/:id/messages',
  validateParams(IdParamSchema),
  validateBody(z.object({
    content: z.string().min(1, 'Message cannot be empty').max(2000).trim(),
  })),
  asyncHandler(handleSendMessage),
)
