// =============================================================
// Auth Routes
// =============================================================

import { Router, IRouter } from 'express'
import {
  handleGoogleStart,
  handleGoogleCallback,
  handleGoogleExchange,
  handleGoogleTokenLogin,
} from './google-oauth.controller'
import { validateBody } from '@/shared/middleware/validate.middleware'
import { authenticate } from '@/shared/middleware/auth.middleware'
import {
  authRateLimit,
  passwordResetRateLimit,
} from '@/shared/middleware/rateLimit.middleware'
import { asyncHandler } from '@/shared/utils/asyncHandler'
import {
  RegisterSchema,
  LoginSchema,
  RefreshTokenSchema,
  ForgotPasswordSchema,
  ResetPasswordSchema,
} from '@ethiopian-marketplace/validation'
import { z } from 'zod'
import {
  handleRegister,
  handleLogin,
  handleLogout,
  handleLogoutAll,
  handleRefresh,
  handleVerifyEmail,
  handleResendVerification,
  handleForgotPassword,
  handleResetPassword,
  handleMe,
} from './auth.controller'

export const authRouter: IRouter = Router()

const GoogleExchangeSchema = z.object({
  code: z.string().min(1),
})

const GoogleTokenSchema = z.object({
  idToken: z.string().min(1).optional(),
  accessToken: z.string().min(1).optional(),
}).refine((data) => Boolean(data.idToken || data.accessToken), {
  message: 'idToken or accessToken is required',
})

// ── Public routes (rate-limited) ──────────────────────────────

authRouter.post('/register', authRateLimit, validateBody(RegisterSchema), asyncHandler(handleRegister))
authRouter.post('/login', authRateLimit, validateBody(LoginSchema), asyncHandler(handleLogin))
authRouter.post('/refresh', authRateLimit, validateBody(RefreshTokenSchema), asyncHandler(handleRefresh))
authRouter.get('/google/start', authRateLimit, asyncHandler(handleGoogleStart))
authRouter.get('/google/callback', asyncHandler(handleGoogleCallback))
authRouter.post('/google/exchange', authRateLimit, validateBody(GoogleExchangeSchema), asyncHandler(handleGoogleExchange))
authRouter.post('/google', authRateLimit, validateBody(GoogleTokenSchema), asyncHandler(handleGoogleTokenLogin))

authRouter.post(
  '/verify-email',
  authRateLimit,
  validateBody(z.object({
    userId: z.string().cuid(),
    code: z.string().length(6).regex(/^\d{6}$/),
  })),
  asyncHandler(handleVerifyEmail),
)

authRouter.post(
  '/resend-verification',
  authRateLimit,
  validateBody(z.object({ userId: z.string().cuid() })),
  asyncHandler(handleResendVerification),
)

authRouter.post('/forgot-password', passwordResetRateLimit, validateBody(ForgotPasswordSchema), asyncHandler(handleForgotPassword))
authRouter.post('/reset-password', passwordResetRateLimit, validateBody(ResetPasswordSchema), asyncHandler(handleResetPassword))

// ── Authenticated routes ──────────────────────────────────────

authRouter.post('/logout', authenticate, validateBody(RefreshTokenSchema), asyncHandler(handleLogout))
authRouter.post('/logout-all', authenticate, asyncHandler(handleLogoutAll))
authRouter.get('/me', authenticate, asyncHandler(handleMe))
