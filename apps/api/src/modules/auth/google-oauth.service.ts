// =============================================================
// Google OAuth Service
// Handles Google Sign-In via mobile/web OAuth redirect flow
// (/google/start -> /google/callback -> /google/exchange) and
// direct Google ID/access token verification (/auth/google).
// =============================================================

import crypto from 'crypto'
import { AccountStatus, UserRole } from '@prisma/client'
import { prisma } from '@/prisma'
import { config } from '@/config'
import {
  BusinessError,
  ServiceUnavailableError,
  UnauthorizedError,
} from '@/shared/utils/errors'
import { logger } from '@/shared/utils/logger'
import { issueSessionForUser } from './auth.service'
import type { AuthResult } from './auth.types'

interface GoogleUserProfile {
  sub?: string
  email?: string
  email_verified?: boolean | string
  given_name?: string
  family_name?: string
  name?: string
  picture?: string
  aud?: string
}

interface OAuthStatePayload {
  redirectUri: string
  nonce: string
  exp: number
}

const STATE_TTL_MS = 10 * 60_000
const EXCHANGE_TTL_MS = 2 * 60_000
const DEFAULT_MOBILE_REDIRECT = 'tsigegebeya://oauth'

/** Single-use exchange codes mapping short-lived OAuth code -> AuthResult. */
const exchangeStore = new Map<string, { result: AuthResult; expiresAt: number }>()

function pruneExpiredExchangeCodes(): void {
  const now = Date.now()
  for (const [key, entry] of exchangeStore.entries()) {
    if (entry.expiresAt <= now) {
      exchangeStore.delete(key)
    }
  }
}

export function getGoogleClientIds(): string[] {
  return (config.GOOGLE_CLIENT_ID ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
}

function getPrimaryGoogleClientId(): string {
  return getGoogleClientIds()[0] ?? ''
}

export function isGoogleOAuthConfigured(): boolean {
  return Boolean(getPrimaryGoogleClientId() && config.GOOGLE_CLIENT_SECRET?.trim())
}

/** Validate redirect URIs against app scheme & trusted web origins. */
export function isAllowedRedirectUri(uri: string): boolean {
  const trimmed = uri.trim()
  if (!trimmed) return false
  if (trimmed.startsWith('tsigegebeya://') || trimmed.startsWith('exp://')) {
    return true
  }
  try {
    const parsed = new URL(trimmed)
    if (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1') {
      return parsed.protocol === 'http:' || parsed.protocol === 'https:'
    }
    const allowedOrigins = [config.WEB_URL, config.ADMIN_URL]
      .filter(Boolean)
      .map((u) => new URL(u).origin)
    return allowedOrigins.includes(parsed.origin)
  } catch {
    return false
  }
}

export function resolveSafeRedirectUri(raw?: string): string {
  if (raw && isAllowedRedirectUri(raw)) {
    return raw.trim()
  }
  return DEFAULT_MOBILE_REDIRECT
}

function signState(payload: OAuthStatePayload): string {
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url')
  const sig = crypto
    .createHmac('sha256', config.JWT_SECRET)
    .update(encoded)
    .digest('base64url')
  return `${encoded}.${sig}`
}

export function verifyState(state: string): OAuthStatePayload {
  const parts = state.split('.')
  if (parts.length !== 2) {
    throw new UnauthorizedError('Invalid Google OAuth state parameter.', 'INVALID_OAUTH_STATE')
  }
  const [encoded, sig] = parts as [string, string]
  const expectedSig = crypto
    .createHmac('sha256', config.JWT_SECRET)
    .update(encoded)
    .digest('base64url')

  const sigBuf = Buffer.from(sig, 'utf8')
  const expectedBuf = Buffer.from(expectedSig, 'utf8')
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    throw new UnauthorizedError('Google OAuth state signature mismatch.', 'INVALID_OAUTH_STATE')
  }

  let parsed: OAuthStatePayload
  try {
    parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as OAuthStatePayload
  } catch {
    throw new UnauthorizedError('Malformed Google OAuth state.', 'INVALID_OAUTH_STATE')
  }

  if (!parsed.exp || parsed.exp < Date.now() || !isAllowedRedirectUri(parsed.redirectUri)) {
    throw new UnauthorizedError('Google OAuth session expired. Please try again.', 'OAUTH_STATE_EXPIRED')
  }
  return parsed
}

function deriveNames(profile: GoogleUserProfile, email: string): { firstName: string; lastName: string } {
  const given = profile.given_name?.trim()
  const family = profile.family_name?.trim()
  if (given && family) return { firstName: given, lastName: family }

  const full = profile.name?.trim()
  if (full) {
    const parts = full.split(/\s+/).filter(Boolean)
    if (parts.length >= 2) {
      return { firstName: parts[0]!, lastName: parts.slice(1).join(' ') }
    }
    if (parts.length === 1) {
      return { firstName: parts[0]!, lastName: 'User' }
    }
  }

  const prefix = email.split('@')[0]?.trim() || 'Gebeya'
  return { firstName: given || prefix, lastName: family || 'User' }
}

/** Find existing user by verified Google email or register a new BUYER account. */
export async function loginWithGoogleProfile(profile: GoogleUserProfile): Promise<AuthResult> {
  const isVerified = profile.email_verified === true || profile.email_verified === 'true'
  const email = profile.email?.trim().toLowerCase()

  if (!email || !isVerified) {
    throw new UnauthorizedError(
      'Your Google account must have a verified email address.',
      'GOOGLE_EMAIL_UNVERIFIED',
    )
  }

  let user = await prisma.user.findUnique({
    where: { email },
    select: { id: true, status: true, emailVerified: true, avatarUrl: true },
  })

  if (user) {
    if (
      (user.status === AccountStatus.PENDING_VERIFICATION || !user.emailVerified) ||
      (!user.avatarUrl && profile.picture)
    ) {
      await prisma.user.update({
        where: { id: user.id },
        data: {
          ...(user.status === AccountStatus.PENDING_VERIFICATION ? { status: AccountStatus.ACTIVE } : {}),
          ...(!user.emailVerified ? { emailVerified: true } : {}),
          ...(!user.avatarUrl && profile.picture ? { avatarUrl: profile.picture } : {}),
        },
      })
    }
    logger.info({ userId: user.id }, 'User authenticated with Google')
    return issueSessionForUser(user.id)
  }

  const { firstName, lastName } = deriveNames(profile, email)
  // Non-bcrypt sentinel guarantees password login never matches a Google-only account until changed
  const unmatchablePasswordHash = `google:${crypto.randomBytes(32).toString('hex')}`

  try {
    const created = await prisma.user.create({
      data: {
        email,
        passwordHash: unmatchablePasswordHash,
        firstName,
        lastName,
        avatarUrl: profile.picture ?? null,
        emailVerified: true,
        status: AccountStatus.ACTIVE,
        roles: { create: { role: UserRole.BUYER } },
      },
      select: { id: true },
    })
    logger.info({ userId: created.id }, 'New user created via Google Sign-In')
    return issueSessionForUser(created.id)
  } catch (err: unknown) {
    const code = (err as { code?: string })?.code
    if (code === 'P2002') {
      const existing = await prisma.user.findUnique({ where: { email }, select: { id: true } })
      if (existing) {
        return issueSessionForUser(existing.id)
      }
    }
    throw err
  }
}

export function buildGoogleOAuthStartUrl(params: {
  callbackUrl: string
  redirectUri: string
}): string {
  if (!isGoogleOAuthConfigured()) {
    throw new ServiceUnavailableError(
      'Google Sign-In is not configured yet. Add GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in the backend environment.',
      'GOOGLE_OAUTH_NOT_CONFIGURED',
    )
  }

  const state = signState({
    redirectUri: resolveSafeRedirectUri(params.redirectUri),
    nonce: crypto.randomBytes(16).toString('hex'),
    exp: Date.now() + STATE_TTL_MS,
  })

  const url = new URL('https://accounts.google.com/o/oauth2/v2/auth')
  url.searchParams.set('client_id', getPrimaryGoogleClientId())
  url.searchParams.set('redirect_uri', params.callbackUrl)
  url.searchParams.set('response_type', 'code')
  url.searchParams.set('scope', 'openid email profile')
  url.searchParams.set('prompt', 'select_account')
  url.searchParams.set('access_type', 'online')
  url.searchParams.set('state', state)
  return url.toString()
}

export async function completeGoogleOAuthCallback(params: {
  code: string
  state: string
  callbackUrl: string
}): Promise<{ redirectUrl: string }> {
  if (!isGoogleOAuthConfigured()) {
    throw new ServiceUnavailableError('Google Sign-In is not configured on the server.', 'GOOGLE_OAUTH_NOT_CONFIGURED')
  }

  const { redirectUri } = verifyState(params.state)

  const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      code: params.code,
      client_id: getPrimaryGoogleClientId(),
      client_secret: config.GOOGLE_CLIENT_SECRET!.trim(),
      redirect_uri: params.callbackUrl,
      grant_type: 'authorization_code',
    }).toString(),
  })

  if (!tokenRes.ok) {
    const errText = await tokenRes.text()
    logger.warn({ status: tokenRes.status, errText }, 'Google OAuth token exchange failed')
    throw new UnauthorizedError('Google sign-in authorization failed. Please try again.')
  }

  const tokenData = (await tokenRes.json()) as { access_token?: string; id_token?: string }
  if (!tokenData.access_token) {
    throw new UnauthorizedError('Google did not return an access token.')
  }

  const userRes = await fetch('https://openidconnect.googleapis.com/v1/userinfo', {
    headers: { Authorization: `Bearer ${tokenData.access_token}` },
  })

  if (!userRes.ok) {
    throw new UnauthorizedError('Failed to fetch Google user profile.')
  }

  const profile = (await userRes.json()) as GoogleUserProfile
  const result = await loginWithGoogleProfile(profile)

  pruneExpiredExchangeCodes()
  const exchangeCode = crypto.randomBytes(24).toString('hex')
  exchangeStore.set(exchangeCode, {
    result,
    expiresAt: Date.now() + EXCHANGE_TTL_MS,
  })

  const target = new URL(redirectUri)
  target.searchParams.set('code', exchangeCode)
  return { redirectUrl: target.toString() }
}

export function exchangeGoogleOAuthCode(code: string): AuthResult {
  pruneExpiredExchangeCodes()
  const entry = exchangeStore.get(code)
  if (!entry) {
    throw new BusinessError(
      'Google sign-in session expired or already used. Please try again.',
      'INVALID_OAUTH_CODE',
    )
  }
  exchangeStore.delete(code)
  if (entry.expiresAt < Date.now()) {
    throw new BusinessError('Google sign-in session expired. Please try again.', 'OAUTH_CODE_EXPIRED')
  }
  return entry.result
}

export async function verifyGoogleTokenAndLogin(params: {
  idToken?: string
  accessToken?: string
}): Promise<AuthResult> {
  const { idToken, accessToken } = params
  if (!idToken && !accessToken) {
    throw new BusinessError('Either idToken or accessToken is required.', 'MISSING_GOOGLE_TOKEN')
  }

  let profile: GoogleUserProfile

  if (idToken) {
    const res = await fetch(
      `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(idToken)}`,
    )
    if (!res.ok) {
      throw new UnauthorizedError('Invalid or expired Google ID token.')
    }
    profile = (await res.json()) as GoogleUserProfile
    const configuredIds = getGoogleClientIds()
    if (configuredIds.length > 0 && (!profile.aud || !configuredIds.includes(profile.aud))) {
      throw new UnauthorizedError('Google token audience mismatch.', 'INVALID_GOOGLE_AUDIENCE')
    }
  } else {
    const res = await fetch('https://openidconnect.googleapis.com/v1/userinfo', {
      headers: { Authorization: `Bearer ${accessToken}` },
    })
    if (!res.ok) {
      throw new UnauthorizedError('Invalid or expired Google access token.')
    }
    profile = (await res.json()) as GoogleUserProfile
  }

  return loginWithGoogleProfile(profile)
}
