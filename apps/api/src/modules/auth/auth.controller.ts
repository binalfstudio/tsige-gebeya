// =============================================================
// Auth Controller
// HTTP layer only — parse request, call service, return response.
// No business logic here.
// =============================================================

import { Request, Response, NextFunction } from 'express'
import { sendSuccess, sendNoContent } from '@/shared/utils/response'
import {
  register,
  login,
  logout,
  logoutAll,
  refresh,
  verifyEmail,
  forgotPassword,
  resetPassword,
  getMe,
  resendVerification,
} from './auth.service'

// POST /api/v1/auth/register
export async function handleRegister(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const result = await register(req.body as Parameters<typeof register>[0])
    sendSuccess(res, result, 201)
  } catch (err) {
    next(err)
  }
}

// POST /api/v1/auth/login
export async function handleLogin(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const result = await login(req.body as Parameters<typeof login>[0])
    sendSuccess(res, result)
  } catch (err) {
    next(err)
  }
}

// POST /api/v1/auth/logout
export async function handleLogout(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { refreshToken } = req.body as { refreshToken: string }
    await logout(refreshToken)
    sendNoContent(res)
  } catch (err) {
    next(err)
  }
}

// POST /api/v1/auth/logout-all
export async function handleLogoutAll(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    // req.user is guaranteed by authenticate middleware
    await logoutAll(req.user!.id)
    sendNoContent(res)
  } catch (err) {
    next(err)
  }
}

// POST /api/v1/auth/refresh
export async function handleRefresh(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { refreshToken } = req.body as { refreshToken: string }
    const tokens = await refresh(refreshToken)
    sendSuccess(res, tokens)
  } catch (err) {
    next(err)
  }
}

// POST /api/v1/auth/verify-email
export async function handleVerifyEmail(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { userId, code } = req.body as { userId: string; code: string }
    const result = await verifyEmail(userId, code)
    sendSuccess(res, result)
  } catch (err) {
    next(err)
  }
}

// POST /api/v1/auth/resend-verification
export async function handleResendVerification(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { userId } = req.body as { userId: string }
    await resendVerification(userId)
    sendSuccess(res, { message: 'Verification code sent.' })
  } catch (err) {
    next(err)
  }
}

// POST /api/v1/auth/forgot-password
export async function handleForgotPassword(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { identifier } = req.body as { identifier: string }
    await forgotPassword(identifier)
    // Always return success — never reveal account existence
    sendSuccess(res, {
      message: 'If an account exists, a reset link has been sent.',
    })
  } catch (err) {
    next(err)
  }
}

// POST /api/v1/auth/reset-password
export async function handleResetPassword(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { token, password } = req.body as { token: string; password: string }
    await resetPassword(token, password)
    sendSuccess(res, { message: 'Password reset successfully. Please log in.' })
  } catch (err) {
    next(err)
  }
}

// GET /api/v1/auth/me
export async function handleMe(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const user = await getMe(req.user!.id)
    sendSuccess(res, user)
  } catch (err) {
    next(err)
  }
}
