import { Router, IRouter } from 'express'
import { authenticate } from '@/shared/middleware/auth.middleware'
import { asyncHandler } from '@/shared/utils/asyncHandler'
import {
  handleInitiatePayment,
  handleVerifyPayment,
  handleWebhook,
  handleGetPayment,
} from './payments.controller'

export const paymentsRouter: IRouter = Router()

// ── Public (Chapa webhook — raw body needed for HMAC) ─────────
paymentsRouter.post('/webhook', asyncHandler(handleWebhook))

// ── Authenticated ─────────────────────────────────────────────
paymentsRouter.post('/orders/:orderId/pay', authenticate, asyncHandler(handleInitiatePayment))
paymentsRouter.get( '/orders/:orderId',     authenticate, asyncHandler(handleGetPayment))
paymentsRouter.get( '/verify/:txRef',       authenticate, asyncHandler(handleVerifyPayment))
