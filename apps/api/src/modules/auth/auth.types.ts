// =============================================================
// Auth Module Types
// =============================================================

import { UserRole, AccountStatus } from '@prisma/client'

// ── Token pair returned to clients ───────────────────────────

export interface AuthTokenPair {
  accessToken: string
  refreshToken: string
}

// ── Authenticated user context (attached to req.user) ────────

export interface AuthUser {
  id: string
  roles: UserRole[]
}

// ── Safe user shape returned in API responses ─────────────────
// Never include passwordHash or sensitive internal fields.

export interface SafeUser {
  id: string
  email: string | null
  phone: string | null
  firstName: string
  lastName: string
  avatarUrl: string | null
  preferredLanguage: string
  status: AccountStatus
  emailVerified: boolean
  phoneVerified: boolean
  roles: UserRole[]
  createdAt: Date
}

// ── Service input types ────────────────────────────────────────

export interface RegisterInput {
  email?: string
  phone?: string
  password: string
  firstName: string
  lastName: string
  preferredLanguage?: string
  /** Optional role chosen at sign-up. Defaults to BUYER. */
  role?: 'BUYER' | 'SELLER'
  /** Required when role === 'SELLER'. Name of the store. */
  businessName?: string
}

export interface LoginInput {
  /** Email address or Ethiopian phone number */
  identifier: string
  password: string
}

export interface RefreshInput {
  refreshToken: string
}

export interface VerifyEmailInput {
  userId: string
  code: string
}

export interface ForgotPasswordInput {
  identifier: string
}

export interface ResetPasswordInput {
  token: string
  password: string
}

// ── Service return types ──────────────────────────────────────

export interface AuthResult {
  tokens: AuthTokenPair
  user: SafeUser
}
