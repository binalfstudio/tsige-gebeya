// =============================================================
// Messages Controller — HTTP layer only
// =============================================================

import { Request, Response, NextFunction } from 'express'
import { sendSuccess, sendPaginated } from '@/shared/utils/response'
import {
  startConversation,
  sendMessage,
  getConversations,
  getConversation,
  getMessages,
  markConversationRead,
  getTotalUnread,
} from './messages.service'
import type { StartConversationInput, SendMessageInput } from './messages.types'

// POST /api/v1/conversations
export async function handleStartConversation(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const result = await startConversation(req.user!.id, req.body as StartConversationInput)
    sendSuccess(res, result, 201)
  } catch (e) { next(e) }
}

// GET /api/v1/conversations
export async function handleGetConversations(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { conversations, page, limit, total } = await getConversations(req.user!.id, req)
    sendPaginated(res, conversations, { page, limit, total })
  } catch (e) { next(e) }
}

// GET /api/v1/conversations/:id
export async function handleGetConversation(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    sendSuccess(res, await getConversation(req.params['id'] ?? '', req.user!.id))
  } catch (e) { next(e) }
}

// GET /api/v1/conversations/:id/messages
export async function handleGetMessages(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { messages, page, limit, total } = await getMessages(req.params['id'] ?? '', req.user!.id, req)
    sendPaginated(res, messages, { page, limit, total })
  } catch (e) { next(e) }
}

// POST /api/v1/conversations/:id/messages
export async function handleSendMessage(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    sendSuccess(res, await sendMessage(req.params['id'] ?? '', req.user!.id, req.body as SendMessageInput), 201)
  } catch (e) { next(e) }
}

// PATCH /api/v1/conversations/:id/read
export async function handleMarkRead(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    await markConversationRead(req.params['id'] ?? '', req.user!.id)
    sendSuccess(res, { message: 'Marked as read.' })
  } catch (e) { next(e) }
}

// GET /api/v1/conversations/unread-count
export async function handleUnreadCount(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    sendSuccess(res, { total: await getTotalUnread(req.user!.id) })
  } catch (e) { next(e) }
}
