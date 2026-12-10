// =============================================================
// Auth Service
// All authentication business logic lives here.
// Controllers call these methods and return the results.
//
// Security invariants enforced here:
//   - Passwords never stored plaintext (bcrypt cost 12)
//   - Refresh tokens stored only as SHA-256 hashes
//   - Token reuse detection triggers full session revocation
//   - Account status checked before every token issuance
//   - Error messages are generic — no user enumeration
// =============================================================

import { UserRole, AccountStatus, VerificationType } from '@prisma/client'
import { prisma } from '@/prisma'
import { config } from '@/config'
import { emailService } from '@/shared/services/email/email.service'
import {
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
} from '@/shared/middleware/auth.middleware'
import {
  hashPassword,
  verifyPassword,
  generateToken,
  generateOTP,
  hashToken,
} from '@/shared/utils/crypto'
import {
  ConflictError,
  InvalidCredentialsError,
  UnauthorizedError,
  ForbiddenError,
  NotFoundError,
  TokenExpiredError,
  TokenInvalidError,
  TokenReuseError,
  AccountSuspendedError,
  AccountBannedError,
  AccountPendingVerificationError,
  BusinessError,
} from '@/shared/utils/errors'
import { logger } from '@/shared/utils/logger'
import type {
  RegisterInput,
  LoginInput,
  AuthResult,
  AuthTokenPair,
  SafeUser,
} from './auth.types'

// OTP / token expiry constants
const OTP_EXPIRES_MINUTES = 15
const RESET_TOKEN_EXPIRES_MINUTES = 60
const REFRESH_TOKEN_EXPIRES_DAYS = 7

// ── Helpers ───────────────────────────────────────────────────

function toSafeUser(
  user: {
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
    createdAt: Date
    roles: { role: UserRole }[]
  },
): SafeUser {
  return {
    id: user.id,
    email: user.email,
    phone: user.phone,
    firstName: user.firstName,
    lastName: user.lastName,
    avatarUrl: user.avatarUrl,
    preferredLanguage: user.preferredLanguage,
    status: user.status,
    emailVerified: user.emailVerified,
    phoneVerified: user.phoneVerified,
    roles: user.roles.map((r) => r.role),
    createdAt: user.createdAt,
  }
}

function buildTokens(userId: string, roles: UserRole[]): AuthTokenPair {
  return {
    accessToken: signAccessToken(userId, roles),
    refreshToken: signRefreshToken(userId),
  }
}

function isEmailVerificationRequired(): boolean {
  return config.NODE_ENV !== 'development' && Boolean(config.EMAIL_SMTP_USER && config.EMAIL_SMTP_PASS)
}

function assertAccountActive(status: AccountStatus): void {
  if (status === AccountStatus.SUSPENDED) throw new AccountSuspendedError()
  if (status === AccountStatus.BANNED) throw new AccountBannedError()
  if (status === AccountStatus.DEACTIVATED) {
    throw new ForbiddenError('This account has been deactivated.', 'ACCOUNT_DEACTIVATED')
  }
  if (status === AccountStatus.PENDING_VERIFICATION) {
    throw new AccountPendingVerificationError()
  }
}

// ── Register ──────────────────────────────────────────────────

export async function register(input: RegisterInput): Promise<{ userId: string }> {
  const { email, phone, password, firstName, lastName, preferredLanguage = 'en', role = 'BUYER', businessName } = input

  if (!email && !phone) {
    throw new BusinessError('Either email or phone is required.', 'MISSING_IDENTIFIER')
  }

  // Check uniqueness
  if (email) {
    const existing = await prisma.user.findUnique({ where: { email }, select: { id: true } })
    if (existing) throw new ConflictError('An account with this email already exists.', 'EMAIL_ALREADY_EXISTS')
  }
  if (phone) {
    const existing = await prisma.user.findUnique({ where: { phone }, select: { id: true } })
    if (existing) throw new ConflictError('An account with this phone number already exists.', 'PHONE_ALREADY_EXISTS')
  }

  if (role === 'SELLER' && !businessName?.trim()) {
    throw new BusinessError('A store name is required when registering as a seller.', 'BUSINESS_NAME_REQUIRED')
  }

  const passwordHash = await hashPassword(password)

  const autoActivate = !isEmailVerificationRequired()

  const user = await prisma.$transaction(async (tx) => {
    const created = await tx.user.create({
      data: {
        email: email ?? null,
        phone: phone ?? null,
        passwordHash,
        firstName,
        lastName,
        preferredLanguage,
        // Auto-activate when running in dev or when SMTP credentials are not configured
        status: autoActivate ? AccountStatus.ACTIVE : AccountStatus.PENDING_VERIFICATION,
        emailVerified: autoActivate,
        phoneVerified: false,
        roles: {
          create: role === 'SELLER'
            ? [{ role: UserRole.BUYER }, { role: UserRole.SELLER }]
            : [{ role: UserRole.BUYER }],
        },
      },
      select: { id: true, email: true, firstName: true, preferredLanguage: true },
    })

    // If registering as seller, auto-create their seller profile
    if (role === 'SELLER' && businessName?.trim()) {
      await tx.sellerProfile.create({
        data: {
          userId: created.id,
          businessName: businessName.trim(),
          verificationStatus: 'PENDING',
        },
      })
    }

    return created
  })

  // Send verification OTP only when email verification is actively configured
  if (email && !autoActivate) {
    await sendEmailVerificationOTP(user.id, email, firstName, preferredLanguage as 'en' | 'am')
  } else {
    logger.info({ userId: user.id, email, role }, 'Account auto-activated — email verification skipped')
  }

  logger.info({ userId: user.id, role }, 'User registered')
  return { userId: user.id }
}

// ── Verify Email ──────────────────────────────────────────────

export async function verifyEmail(
  userId: string,
  code: string,
): Promise<AuthResult> {
  const hashedCode = hashToken(code)

  const verification = await prisma.verification.findFirst({
    where: {
      userId,
      type: VerificationType.EMAIL,
      tokenHash: hashedCode,
      usedAt: null,
    },
    select: { id: true, expiresAt: true },
  })

  if (!verification) {
    throw new BusinessError('Invalid or expired verification code.', 'INVALID_VERIFICATION_CODE')
  }

  if (verification.expiresAt < new Date()) {
    throw new BusinessError('Verification code has expired.', 'VERIFICATION_CODE_EXPIRED')
  }

  // Mark used + activate account in a transaction
  const user = await prisma.$transaction(async (tx) => {
    await tx.verification.update({
      where: { id: verification.id },
      data: { usedAt: new Date() },
    })
    return tx.user.update({
      where: { id: userId },
      data: { emailVerified: true, status: AccountStatus.ACTIVE },
      include: { roles: true },
    })
  })

  // Issue tokens immediately after verification
  const roles = user.roles.map((r) => r.role)
  const tokens = buildTokens(user.id, roles)
  await createSession(user.id, tokens.refreshToken)

  logger.info({ userId }, 'Email verified')
  return { tokens, user: toSafeUser(user) }
}

// ── Login ─────────────────────────────────────────────────────

export async function login(input: LoginInput): Promise<AuthResult> {
  const { identifier, password } = input

  // Find by email or phone
  const user = await prisma.user.findFirst({
    where: {
      OR: [
        { email: identifier.toLowerCase() },
        { phone: identifier },
      ],
    },
    include: { roles: true },
  })

  // Constant-time: always run bcrypt even if user not found
  const dummyHash = '$2a$12$dummyhashfortimingnormalisation.AAAAAAAAAAAAA'
  const passwordMatch = user
    ? await verifyPassword(password, user.passwordHash)
    : await verifyPassword(password, dummyHash).then(() => false)

  if (!user || !passwordMatch) {
    throw new InvalidCredentialsError()
  }

  const shouldAutoActivatePending =
    !isEmailVerificationRequired() && user.status === AccountStatus.PENDING_VERIFICATION

  // Enforce full account status checks except when auto-activating pending users without SMTP
  if (!shouldAutoActivatePending) {
    assertAccountActive(user.status)
  }

  const roles = user.roles.map((r) => r.role)
  const tokens = buildTokens(user.id, roles)

  const [, updatedUser] = await prisma.$transaction([
    // Create new session
    prisma.session.create({
      data: {
        userId: user.id,
        refreshTokenHash: hashToken(tokens.refreshToken),
        expiresAt: new Date(Date.now() + REFRESH_TOKEN_EXPIRES_DAYS * 86_400_000),
      },
    }),
    // Update last login timestamp (and activate pending accounts when email verification is disabled)
    prisma.user.update({
      where: { id: user.id },
      data: shouldAutoActivatePending
        ? {
            lastLoginAt: new Date(),
            status: AccountStatus.ACTIVE,
            emailVerified: user.email ? true : user.emailVerified,
          }
        : { lastLoginAt: new Date() },
      include: { roles: true },
    }),
  ])

  logger.info({ userId: user.id }, 'User logged in')
  return { tokens, user: toSafeUser(updatedUser) }
}

// ── Refresh ───────────────────────────────────────────────────

export async function refresh(rawRefreshToken: string): Promise<AuthTokenPair> {
  // Verify JWT structure first
  const userId = verifyRefreshToken(rawRefreshToken)
  if (!userId) throw new TokenInvalidError()

  const tokenHash = hashToken(rawRefreshToken)

  const session = await prisma.session.findFirst({
    where: { userId, refreshTokenHash: tokenHash, isActive: true },
    select: { id: true, refreshTokenHash: true, expiresAt: true },
  })

  if (!session) {
    // No active session matches this token — could be reuse of a rotated token.
    // Check if there are any active sessions at all; if so, possible reuse attack.
    const anyActive = await prisma.session.findFirst({ where: { userId, isActive: true } })
    if (anyActive) {
      // Possible token reuse — revoke all sessions as a precaution
      await prisma.session.updateMany({ where: { userId }, data: { isActive: false } })
      logger.warn({ userId }, 'Refresh token reuse detected — all sessions revoked')
      throw new TokenReuseError()
    }
    // No active sessions at all — token is simply expired/invalid
    throw new TokenInvalidError()
  }

  if (session.expiresAt < new Date()) {
    await prisma.session.update({ where: { id: session.id }, data: { isActive: false } })
    throw new TokenExpiredError()
  }

  // Fetch user for role info
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: { roles: true },
  })
  if (!user) throw new UnauthorizedError()
  assertAccountActive(user.status)

  const roles = user.roles.map((r) => r.role)
  const newTokens = buildTokens(userId, roles)

  // Rotate: update session with new token hash
  await prisma.session.update({
    where: { id: session.id },
    data: {
      refreshTokenHash: hashToken(newTokens.refreshToken),
      lastUsedAt: new Date(),
      expiresAt: new Date(Date.now() + REFRESH_TOKEN_EXPIRES_DAYS * 86_400_000),
    },
  })

  return newTokens
}

// ── Logout ────────────────────────────────────────────────────

export async function logout(rawRefreshToken: string): Promise<void> {
  const tokenHash = hashToken(rawRefreshToken)

  await prisma.session.updateMany({
    where: { refreshTokenHash: tokenHash },
    data: { isActive: false },
  })
}

// ── Logout all sessions ────────────────────────────────────────

export async function logoutAll(userId: string): Promise<void> {
  await prisma.session.updateMany({
    where: { userId },
    data: { isActive: false },
  })
}

// ── Forgot password ───────────────────────────────────────────

export async function forgotPassword(identifier: string): Promise<void> {
  const user = await prisma.user.findFirst({
    where: {
      OR: [
        { email: identifier.toLowerCase() },
        { phone: identifier },
      ],
    },
    select: { id: true, email: true, firstName: true, preferredLanguage: true, status: true },
  })

  // Always return success — never reveal whether account exists
  if (!user || !user.email) return

  if (
    user.status === AccountStatus.BANNED ||
    user.status === AccountStatus.DEACTIVATED
  ) return

  const token = generateToken()
  const tokenHash = hashToken(token)
  const expiresAt = new Date(Date.now() + RESET_TOKEN_EXPIRES_MINUTES * 60_000)

  // Invalidate any existing reset tokens
  await prisma.verification.deleteMany({
    where: { userId: user.id, type: VerificationType.PASSWORD_RESET },
  })

  await prisma.verification.create({
    data: {
      userId: user.id,
      type: VerificationType.PASSWORD_RESET,
      tokenHash,
      expiresAt,
    },
  })

  // In development, log the token so it can be used without SMTP
  if (config.NODE_ENV === 'development') {
    logger.info({ userId: user.id, resetToken: token }, '📧 DEV: Password reset token (use this to reset)')
  }

  await emailService.sendPasswordResetEmail({
    to: user.email,
    firstName: user.firstName,
    resetToken: token,
    expiresInMinutes: RESET_TOKEN_EXPIRES_MINUTES,
    language: (user.preferredLanguage as 'en' | 'am') ?? 'en',
  })
}

// ── Reset password ────────────────────────────────────────────

export async function resetPassword(
  rawToken: string,
  newPassword: string,
): Promise<void> {
  const tokenHash = hashToken(rawToken)

  const verification = await prisma.verification.findFirst({
    where: {
      type: VerificationType.PASSWORD_RESET,
      tokenHash,
      usedAt: null,
    },
    select: { id: true, userId: true, expiresAt: true },
  })

  if (!verification) {
    throw new BusinessError('Invalid or expired reset token.', 'INVALID_RESET_TOKEN')
  }

  if (verification.expiresAt < new Date()) {
    throw new BusinessError('Password reset token has expired.', 'RESET_TOKEN_EXPIRED')
  }

  const newHash = await hashPassword(newPassword)

  await prisma.$transaction([
    prisma.user.update({
      where: { id: verification.userId },
      data: { passwordHash: newHash },
    }),
    prisma.verification.update({
      where: { id: verification.id },
      data: { usedAt: new Date() },
    }),
    // Revoke all sessions — user must log in again after reset
    prisma.session.updateMany({
      where: { userId: verification.userId },
      data: { isActive: false },
    }),
  ])

  logger.info({ userId: verification.userId }, 'Password reset')
}

// ── Get current user ──────────────────────────────────────────

export async function getMe(userId: string): Promise<SafeUser> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: { roles: true },
  })
  if (!user) throw new NotFoundError('User not found.', 'USER_NOT_FOUND')
  return toSafeUser(user)
}

// ── Resend verification OTP ───────────────────────────────────

export async function resendVerification(userId: string): Promise<void> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      email: true,
      firstName: true,
      preferredLanguage: true,
      emailVerified: true,
      status: true,
    },
  })

  if (!user || !user.email) throw new NotFoundError('User not found.', 'USER_NOT_FOUND')

  if (user.emailVerified) {
    throw new BusinessError('Email is already verified.', 'ALREADY_VERIFIED')
  }

  await sendEmailVerificationOTP(
    user.id,
    user.email,
    user.firstName,
    (user.preferredLanguage as 'en' | 'am') ?? 'en',
  )
}

// ── Internal helpers ──────────────────────────────────────────

async function sendEmailVerificationOTP(
  userId: string,
  email: string,
  firstName: string,
  language: 'en' | 'am',
): Promise<void> {
  const otp = generateOTP(6)
  const otpHash = hashToken(otp)
  const expiresAt = new Date(Date.now() + OTP_EXPIRES_MINUTES * 60_000)

  // Remove any previous unused email verifications
  await prisma.verification.deleteMany({
    where: { userId, type: VerificationType.EMAIL, usedAt: null },
  })

  await prisma.verification.create({
    data: {
      userId,
      type: VerificationType.EMAIL,
      tokenHash: otpHash,
      expiresAt,
    },
  })

  // In development, log the OTP so it can be used without SMTP
  if (config.NODE_ENV === 'development') {
    logger.info({ userId, otp, expiresInMinutes: OTP_EXPIRES_MINUTES }, '📧 DEV: Email OTP (use this for verification)')
  }

  await emailService.sendVerificationEmail({
    to: email,
    firstName,
    otp,
    expiresInMinutes: OTP_EXPIRES_MINUTES,
    language,
  })
}

async function createSession(userId: string, rawRefreshToken: string): Promise<void> {
  await prisma.session.create({
    data: {
      userId,
      refreshTokenHash: hashToken(rawRefreshToken),
      expiresAt: new Date(Date.now() + REFRESH_TOKEN_EXPIRES_DAYS * 86_400_000),
    },
  })
}

/**
 * Issue fresh access/refresh tokens and create a session for an existing active user.
 * Shared helper used by OAuth flows without duplicating token or user mapping logic.
 */
export async function issueSessionForUser(userId: string): Promise<AuthResult> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: { roles: true },
  })
  if (!user) throw new UnauthorizedError()
  assertAccountActive(user.status)

  const roles = user.roles.map((r) => r.role)
  const tokens = buildTokens(user.id, roles)
  await createSession(user.id, tokens.refreshToken)

  return { tokens, user: toSafeUser(user) }
}
