import type { Request, Response } from 'express'
import { sendSuccess } from '@/shared/utils/response'
import { ValidationError } from '@/shared/utils/errors'
import { persistUploadedMedia } from '@/shared/services/storage/media-store'
import { z } from 'zod'
import { OrderStatus } from '@prisma/client'
import {
  createOrder,
  getOrder,
  listOrders,
  updateOrderStatus,
  cancelOrder,
  adminListOrders,
  getOrderStats,
  uploadReceipt,
  verifyReceipt,
  rejectReceipt,
} from './orders.service'

const CreateOrderSchema = z.object({
  listingId:         z.string().cuid(),
  deliveryAddressId: z.string().cuid().optional(),
  notes:             z.string().max(500).optional(),
})

const UpdateStatusSchema = z.object({
  status: z.nativeEnum(OrderStatus),
  reason: z.string().max(500).optional(),
})

export async function handleCreateOrder(req: Request, res: Response) {
  const parsed = CreateOrderSchema.safeParse(req.body)
  if (!parsed.success) throw new ValidationError('Invalid order data.', parsed.error.issues)
  const order = await createOrder(req.user!.id, parsed.data)
  sendSuccess(res, order, 201)
}

export async function handleGetOrder(req: Request, res: Response) {
  const order = await getOrder(req.params.id!, req.user!.id)
  sendSuccess(res, order)
}

export async function handleListOrders(req: Request, res: Response) {
  const role   = (req.query.role as 'buyer' | 'seller') ?? 'buyer'
  const status = req.query.status as OrderStatus | undefined
  const page   = Number(req.query.page ?? 1)
  const limit  = Number(req.query.limit ?? 20)
  const result = await listOrders(req.user!.id, { role, status, page, limit })
  sendSuccess(res, result)
}

export async function handleUpdateStatus(req: Request, res: Response) {
  const parsed = UpdateStatusSchema.safeParse(req.body)
  if (!parsed.success) throw new ValidationError('Invalid status update.', parsed.error.issues)
  const order = await updateOrderStatus(req.params.id!, req.user!.id, parsed.data)
  sendSuccess(res, order)
}

export async function handleCancelOrder(req: Request, res: Response) {
  const { reason } = req.body as { reason?: string }
  const order = await cancelOrder(req.params.id!, req.user!.id, reason)
  sendSuccess(res, order)
}

export async function handleAdminListOrders(req: Request, res: Response) {
  const status = req.query.status as OrderStatus | undefined
  const page   = Number(req.query.page ?? 1)
  const limit  = Number(req.query.limit ?? 20)
  const result = await adminListOrders({ status, page, limit })
  sendSuccess(res, result)
}

export async function handleAdminOrderStats(_req: Request, res: Response) {
  const stats = await getOrderStats()
  sendSuccess(res, stats)
}

export async function handleUploadReceipt(req: Request, res: Response) {
  const file = req.file
  let receiptUrl = (req.body as { receiptUrl?: string })?.receiptUrl
  const transactionRef = (req.body as { transactionRef?: string })?.transactionRef

  if (file) {
    receiptUrl = `/uploads/receipts/${file.filename}`
    await persistUploadedMedia(file.path, receiptUrl, file.mimetype)
  }

  if (!receiptUrl) {
    throw new ValidationError('Receipt image is required.')
  }

  const order = await uploadReceipt(req.params.id!, req.user!.id, receiptUrl, transactionRef)
  sendSuccess(res, order)
}

export async function handleVerifyReceipt(req: Request, res: Response) {
  const order = await verifyReceipt(req.params.id!, req.user!.id)
  sendSuccess(res, order)
}

export async function handleRejectReceipt(req: Request, res: Response) {
  const { reason } = req.body as { reason?: string }
  const order = await rejectReceipt(req.params.id!, req.user!.id, reason)
  sendSuccess(res, order)
}
