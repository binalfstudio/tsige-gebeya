import type { Request, Response } from 'express'
import { sendSuccess } from '@/shared/utils/response'
import { initiatePayment, verifyPayment, handleChapaWebhook, getPaymentForOrder } from './payments.service'

export async function handleInitiatePayment(req: Request, res: Response) {
  const { orderId } = req.params
  const result = await initiatePayment(orderId!, req.user!.id)
  sendSuccess(res, result, 201)
}

export async function handleVerifyPayment(req: Request, res: Response) {
  const { txRef } = req.params
  const result = await verifyPayment(txRef!)
  sendSuccess(res, result)
}

export async function handleWebhook(req: Request, res: Response) {
  const signature = (req.headers['x-chapa-signature'] as string) ?? ''
  const result = await handleChapaWebhook(req.body as Record<string, unknown>, signature)
  // Always return 200 to Chapa — retry logic is on their side
  res.status(200).json(result)
}

export async function handleGetPayment(req: Request, res: Response) {
  const payment = await getPaymentForOrder(req.params.orderId!, req.user!.id)
  sendSuccess(res, payment)
}
