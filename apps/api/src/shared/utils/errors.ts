// =============================================================
// Custom error class hierarchy
// All application errors extend AppError.
// The global error middleware catches these and formats them
// into the standard API response envelope.
// =============================================================

import { ZodIssue } from 'zod'

// ── Base ──────────────────────────────────────────────────────

export class AppError extends Error {
  public readonly code: string
  public readonly statusCode: number
  public readonly details?: unknown
  public readonly isOperational: boolean

  constructor(
    code: string,
    message: string,
    statusCode: number,
    details?: unknown,
    isOperational = true,
  ) {
    super(message)
    this.name = this.constructor.name
    this.code = code
    this.statusCode = statusCode
    this.details = details
    this.isOperational = isOperational

    // Preserve proper prototype chain for instanceof checks
    Object.setPrototypeOf(this, new.target.prototype)
    Error.captureStackTrace(this, this.constructor)
  }
}

// ── 400 Bad Request ───────────────────────────────────────────

export class ValidationError extends AppError {
  constructor(
    message: string,
    details?: ZodIssue[],
    code = 'VALIDATION_ERROR',
  ) {
    super(code, message, 400, details)
  }
}

// ── 401 Unauthorized ──────────────────────────────────────────

export class UnauthorizedError extends AppError {
  constructor(message = 'Authentication required.', code = 'UNAUTHORIZED') {
    super(code, message, 401)
  }
}

// ── 403 Forbidden ─────────────────────────────────────────────

export class ForbiddenError extends AppError {
  constructor(message = 'You do not have permission to perform this action.', code = 'FORBIDDEN') {
    super(code, message, 403)
  }
}

// ── 404 Not Found ─────────────────────────────────────────────

export class NotFoundError extends AppError {
  constructor(message = 'Resource not found.', code = 'NOT_FOUND') {
    super(code, message, 404)
  }
}

// ── 409 Conflict ──────────────────────────────────────────────

export class ConflictError extends AppError {
  constructor(message: string, code = 'CONFLICT') {
    super(code, message, 409)
  }
}

// ── 422 Business Logic Error ──────────────────────────────────

export class BusinessError extends AppError {
  constructor(message: string, code: string, details?: unknown) {
    super(code, message, 422, details)
  }
}

// ── 429 Rate Limit ────────────────────────────────────────────

export class RateLimitError extends AppError {
  constructor(message = 'Too many requests. Please try again later.', code = 'RATE_LIMIT_EXCEEDED') {
    super(code, message, 429)
  }
}

// ── 503 Service Unavailable ───────────────────────────────────

export class ServiceUnavailableError extends AppError {
  constructor(message = 'Service temporarily unavailable.', code = 'SERVICE_UNAVAILABLE') {
    super(code, message, 503)
  }
}

// ── Auth-specific errors ───────────────────────────────────────

export class InvalidCredentialsError extends UnauthorizedError {
  constructor() {
    super('Invalid email or password.', 'INVALID_CREDENTIALS')
  }
}

export class TokenExpiredError extends UnauthorizedError {
  constructor() {
    super('Your session has expired. Please log in again.', 'TOKEN_EXPIRED')
  }
}

export class TokenInvalidError extends UnauthorizedError {
  constructor() {
    super('Invalid authentication token.', 'TOKEN_INVALID')
  }
}

export class TokenReuseError extends UnauthorizedError {
  constructor() {
    super(
      'Token reuse detected. All sessions have been revoked for your security.',
      'TOKEN_REUSE_DETECTED',
    )
  }
}

export class AccountSuspendedError extends ForbiddenError {
  constructor() {
    super('Your account has been suspended.', 'ACCOUNT_SUSPENDED')
  }
}

export class AccountBannedError extends ForbiddenError {
  constructor() {
    super('Your account has been banned.', 'ACCOUNT_BANNED')
  }
}

export class AccountPendingVerificationError extends ForbiddenError {
  constructor() {
    super(
      'Please verify your email or phone number before continuing.',
      'ACCOUNT_PENDING_VERIFICATION',
    )
  }
}

// ── Helper ────────────────────────────────────────────────────

/**
 * Type guard — is this an expected operational error or an unknown crash?
 */
export function isAppError(err: unknown): err is AppError {
  return err instanceof AppError
}
