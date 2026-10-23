import { Request, Response, NextFunction } from 'express'
import { sendSuccess, sendPaginated, sendNoContent } from '@/shared/utils/response'
import {
  listNotifications,
  markRead,
  markAllRead,
  deleteNotification,
  getUnreadCount,
} from './notifications.service'

export async function handleList(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { notifications, page, limit, total } = await listNotifications(req.user!.id, req)
    sendPaginated(res, notifications, { page, limit, total })
  } catch (e) { next(e) }
}

export async function handleMarkRead(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    await markRead(req.params['id'] ?? '', req.user!.id)
    sendSuccess(res, { message: 'Marked as read.' })
  } catch (e) { next(e) }
}

export async function handleMarkAllRead(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    await markAllRead(req.user!.id)
    sendSuccess(res, { message: 'All notifications marked as read.' })
  } catch (e) { next(e) }
}

export async function handleDelete(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    await deleteNotification(req.params['id'] ?? '', req.user!.id)
    sendNoContent(res)
  } catch (e) { next(e) }
}

export async function handleUnreadCount(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    sendSuccess(res, { count: await getUnreadCount(req.user!.id) })
  } catch (e) { next(e) }
}
