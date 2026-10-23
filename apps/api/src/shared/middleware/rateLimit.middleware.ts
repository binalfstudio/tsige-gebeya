// =============================================================
// Rate Limiting Middleware
// Different limits for different route groups:
//   - General API      200 req / window (per user or IP)
//   - Auth endpoints   10 req / window (per IP — brute force protection)
//   - Password reset   5 req / hour (per IP)
//   - AI endpoints     20 req / hour (per user)
//   - File uploads     50 req / hour (per user)
// =============================================================

import rateLimit from 'express-rate-limit'
import { Request, Response } from 'express'
import { config } from '@/config'
import { sendError } from '@/shared/utils/response'

// ── Shared handler for 429 responses ──────────────────────────

const rateLimitHandler = (_req: Request, res: Response): void => {
  sendError(
    res,
    429,
    'RATE_LIMIT_EXCEEDED',
    'Too many requests. Please slow down and try again later.',
  )
}

// ── General API limit ─────────────────────────────────────────

/**
 * Applied to all /api/v1/* routes.
 * 200 requests per window per IP (unauthenticated) or user (authenticated).
 */
export const generalRateLimit = rateLimit({
  windowMs: config.RATE_LIMIT_WINDOW_MS,
  max: config.RATE_LIMIT_MAX,
  standardHeaders: true,   // Return rate limit info in RateLimit-* headers
  legacyHeaders: false,     // Disable X-RateLimit-* legacy headers
  handler: rateLimitHandler,
  keyGenerator: (req) => {
    // Per-user key when authenticated, fallback to IP
    return req.user?.id ?? (req.ip ?? 'unknown')
  },
})

// ── Auth rate limit ───────────────────────────────────────────

/**
 * Applied to auth routes (login, register).
 * Strict: 10 requests per window per IP — brute force protection.
 */
export const authRateLimit = rateLimit({
  windowMs: config.RATE_LIMIT_WINDOW_MS,
  max: config.RATE_LIMIT_AUTH_MAX,
  standardHeaders: true,
  legacyHeaders: false,
  handler: rateLimitHandler,
  // Always key by IP for auth endpoints (user may not be authenticated)
  keyGenerator: (req) => req.ip ?? 'unknown',
  skipSuccessfulRequests: false,
})

// ── Password reset limit ──────────────────────────────────────

/**
 * Very strict: 5 requests per hour per IP.
 */
export const passwordResetRateLimit = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  handler: rateLimitHandler,
  keyGenerator: (req) => req.ip ?? 'unknown',
})

// ── AI endpoint limit ─────────────────────────────────────────

/**
 * 20 AI requests per hour per user.
 * Applied to /api/v1/ai/* routes.
 */
export const aiRateLimit = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  handler: rateLimitHandler,
  keyGenerator: (req) => req.user?.id ?? (req.ip ?? 'unknown'),
})

// ── File upload limit ─────────────────────────────────────────

/**
 * 50 upload requests per hour per user.
 */
export const uploadRateLimit = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 50,
  standardHeaders: true,
  legacyHeaders: false,
  handler: rateLimitHandler,
  keyGenerator: (req) => req.user?.id ?? (req.ip ?? 'unknown'),
})
