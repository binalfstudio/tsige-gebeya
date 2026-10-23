// =============================================================
// Global Error Handling Middleware
// Must be registered LAST in the Express middleware chain.
// Catches all errors thrown by controllers/services and formats
// them into the standard API response envelope.
// Never exposes stack traces or internal DB errors in production.
// =============================================================

import { Request, Response, NextFunction } from 'express'
import { Prisma } from '@prisma/client'
import { ZodError } from 'zod'
import { isAppError } from '@/shared/utils/errors'
import { sendError } from '@/shared/utils/response'
import { logger } from '@/shared/utils/logger'
import { isProd } from '@/config'

export function errorMiddleware(
  err: unknown,
  req: Request,
  res: Response,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  _next: NextFunction,
): void {
  const requestId = req.requestId ?? 'unknown'

  // ── 1. Known application errors (operational) ──────────────
  if (isAppError(err)) {
    // Log at warn level — these are expected business errors
    logger.warn(
      { requestId, code: err.code, statusCode: err.statusCode, path: req.path },
      err.message,
    )
    // details is typed as unknown on AppError; only pass ZodIssue[] through
    const details = Array.isArray(err.details)
      ? (err.details as import('zod').ZodIssue[])
      : undefined
    sendError(res, err.statusCode, err.code, err.message, details)
    return
  }

  // ── 2. Zod validation errors (should be caught by validate middleware,
  //        but handle here as a safety net) ───────────────────
  if (err instanceof ZodError) {
    logger.warn({ requestId, issues: err.issues }, 'Unhandled Zod validation error')
    sendError(res, 400, 'VALIDATION_ERROR', 'Invalid request data.', err.issues)
    return
  }

  // ── 3. Prisma known errors ─────────────────────────────────
  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    const prismaError = handlePrismaError(err)
    logger.warn(
      { requestId, prismaCode: err.code, meta: err.meta },
      prismaError.message,
    )
    sendError(res, prismaError.statusCode, prismaError.code, prismaError.message)
    return
  }

  if (err instanceof Prisma.PrismaClientValidationError) {
    logger.warn({ requestId }, 'Prisma validation error')
    sendError(res, 400, 'VALIDATION_ERROR', 'Invalid data provided.')
    return
  }

  // ── 4. Unknown / unexpected errors ────────────────────────
  // Log at error level with full details for debugging
  logger.error(
    {
      requestId,
      err: err instanceof Error
        ? { message: err.message, name: err.name, stack: isProd ? undefined : err.stack }
        : err,
      path: req.path,
      method: req.method,
    },
    'Unexpected server error',
  )

  // Never expose internal details to production clients
  sendError(
    res,
    500,
    'INTERNAL_ERROR',
    'An unexpected error occurred. Please try again later.',
  )
}

// ── Prisma error mapper ────────────────────────────────────────

function handlePrismaError(err: Prisma.PrismaClientKnownRequestError): {
  statusCode: number
  code: string
  message: string
} {
  switch (err.code) {
    case 'P2002': {
      // Unique constraint violation
      const fields = (err.meta?.['target'] as string[] | undefined)?.join(', ') ?? 'field'
      return {
        statusCode: 409,
        code: 'CONFLICT',
        message: `A record with this ${fields} already exists.`,
      }
    }
    case 'P2025':
      // Record not found
      return { statusCode: 404, code: 'NOT_FOUND', message: 'Record not found.' }

    case 'P2003':
      // Foreign key constraint
      return {
        statusCode: 400,
        code: 'INVALID_REFERENCE',
        message: 'Referenced record does not exist.',
      }

    case 'P2014':
      // Relation violation
      return {
        statusCode: 400,
        code: 'RELATION_VIOLATION',
        message: 'This operation violates a required relation.',
      }

    default:
      return {
        statusCode: 500,
        code: 'DATABASE_ERROR',
        message: 'A database error occurred.',
      }
  }
}
