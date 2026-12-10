// =============================================================
// Google OAuth HTTP Handlers
// =============================================================

import { Request, Response, NextFunction } from 'express'
import { config } from '@/config'
import { sendSuccess } from '@/shared/utils/response'
import {
  buildGoogleOAuthStartUrl,
  completeGoogleOAuthCallback,
  exchangeGoogleOAuthCode,
  resolveSafeRedirectUri,
  verifyGoogleTokenAndLogin,
  verifyState,
} from './google-oauth.service'

function resolveCallbackUrl(req: Request): string {
  if (config.API_URL) {
    return `${config.API_URL.replace(/\/$/, '')}/api/v1/auth/google/callback`
  }
  const proto = req.get('x-forwarded-proto')?.split(',')[0]?.trim() || req.protocol || 'https'
  const host = req.get('x-forwarded-host')?.split(',')[0]?.trim() || req.get('host') || 'tsige-api.onrender.com'
  return `${proto}://${host}/api/v1/auth/google/callback`
}

function redirectWithError(res: Response, redirectUri: string, message: string): void {
  const url = new URL(redirectUri)
  url.searchParams.set('error', message)
  res.redirect(302, url.toString())
}

// GET /api/v1/auth/google/start?redirectUri=...
export async function handleGoogleStart(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  const rawRedirect = typeof req.query.redirectUri === 'string' ? req.query.redirectUri : undefined
  const safeRedirect = resolveSafeRedirectUri(rawRedirect)
  try {
    const authUrl = buildGoogleOAuthStartUrl({
      callbackUrl: resolveCallbackUrl(req),
      redirectUri: safeRedirect,
    })
    res.redirect(302, authUrl)
  } catch (err) {
    if (rawRedirect) {
      const msg = err instanceof Error ? err.message : 'Google Sign-In unavailable.'
      redirectWithError(res, safeRedirect, msg)
      return
    }
    next(err)
  }
}

// GET /api/v1/auth/google/callback?code=...&state=...
export async function handleGoogleCallback(
  req: Request,
  res: Response,
): Promise<void> {
  const state = typeof req.query.state === 'string' ? req.query.state : ''
  let fallbackRedirect = 'tsigegebeya://oauth'
  try {
    if (state) {
      fallbackRedirect = verifyState(state).redirectUri
    }
  } catch {
    // Keep default mobile scheme redirect
  }

  const googleError = typeof req.query.error === 'string' ? req.query.error : undefined
  if (googleError) {
    const msg = googleError === 'access_denied' ? 'Google sign-in was cancelled.' : `Google sign-in failed (${googleError}).`
    redirectWithError(res, fallbackRedirect, msg)
    return
  }

  const code = typeof req.query.code === 'string' ? req.query.code : ''
  if (!code || !state) {
    redirectWithError(res, fallbackRedirect, 'Missing Google authorization response.')
    return
  }

  try {
    const { redirectUrl } = await completeGoogleOAuthCallback({
      code,
      state,
      callbackUrl: resolveCallbackUrl(req),
    })
    res.redirect(302, redirectUrl)
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Google sign-in failed.'
    redirectWithError(res, fallbackRedirect, msg)
  }
}

// POST /api/v1/auth/google/exchange
export async function handleGoogleExchange(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { code } = req.body as { code: string }
    const result = exchangeGoogleOAuthCode(code)
    sendSuccess(res, result)
  } catch (err) {
    next(err)
  }
}

// POST /api/v1/auth/google
export async function handleGoogleTokenLogin(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { idToken, accessToken } = req.body as { idToken?: string; accessToken?: string }
    const result = await verifyGoogleTokenAndLogin({ idToken, accessToken })
    sendSuccess(res, result)
  } catch (err) {
    next(err)
  }
}
