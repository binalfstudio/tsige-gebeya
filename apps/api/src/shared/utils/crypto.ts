// =============================================================
// Cryptographic utilities
// Token generation, hashing, and comparison helpers.
// Used by auth, verification, and session management.
// =============================================================

import crypto from 'crypto'
import bcrypt from 'bcryptjs'

// ── Constants ─────────────────────────────────────────────────

const BCRYPT_ROUNDS = 12
const TOKEN_BYTES = 32 // 256-bit tokens

// ── Password ──────────────────────────────────────────────────

/**
 * Hash a plain-text password with bcrypt (cost 12).
 */
export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, BCRYPT_ROUNDS)
}

/**
 * Compare a plain-text password against a bcrypt hash.
 * Constant-time comparison via bcrypt.
 */
export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash)
}

// ── Secure tokens ─────────────────────────────────────────────

/**
 * Generate a cryptographically random token (hex string).
 * Default: 32 bytes → 64 hex chars (256 bits entropy).
 * Used for refresh tokens, password reset tokens, OTP seeds.
 */
export function generateToken(bytes = TOKEN_BYTES): string {
  return crypto.randomBytes(bytes).toString('hex')
}

/**
 * Generate a random numeric OTP of the given length.
 * Used for email/phone verification codes.
 */
export function generateOTP(length = 6): string {
  const max = Math.pow(10, length)
  const min = Math.pow(10, length - 1)
  // Secure random number in range [min, max)
  const range = max - min
  const bytesNeeded = Math.ceil(Math.log2(range) / 8)
  let otp: number

  do {
    const buf = crypto.randomBytes(bytesNeeded)
    otp = (buf.readUIntBE(0, bytesNeeded) % range) + min
  } while (otp >= max) // rejection sampling for uniform distribution

  return String(otp).padStart(length, '0')
}

// ── Hashing for storage ───────────────────────────────────────

/**
 * Hash a token for safe storage in the database.
 * We store hashes of refresh tokens and OTPs — never plaintext.
 * SHA-256 is appropriate here (tokens are already high-entropy random).
 */
export function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex')
}

/**
 * Constant-time comparison of two strings.
 * Prevents timing attacks when comparing tokens.
 */
export function safeCompare(a: string, b: string): boolean {
  if (a.length !== b.length) return false
  try {
    return crypto.timingSafeEqual(Buffer.from(a, 'hex'), Buffer.from(b, 'hex'))
  } catch {
    return false
  }
}

// ── HMAC ──────────────────────────────────────────────────────

/**
 * Compute an HMAC-SHA256 signature.
 * Used for webhook signature validation (Chapa, etc.).
 */
export function computeHmac(secret: string, payload: string): string {
  return crypto.createHmac('sha256', secret).update(payload).digest('hex')
}

/**
 * Validate a webhook signature in constant time.
 */
export function validateWebhookSignature(
  secret: string,
  payload: string,
  signature: string,
): boolean {
  const expected = computeHmac(secret, payload)
  try {
    return crypto.timingSafeEqual(
      Buffer.from(expected, 'hex'),
      Buffer.from(signature.replace(/^sha256=/, ''), 'hex'),
    )
  } catch {
    return false
  }
}
