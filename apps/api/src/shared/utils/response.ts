// =============================================================
// Standard API response helpers
// Every response from the API follows the same envelope shape.
// Controllers use these helpers — never build raw res.json() calls.
// =============================================================

import { Response } from 'express'
import { ZodIssue } from 'zod'

// ── Response types ────────────────────────────────────────────

interface ResponseMeta {
  requestId: string
  timestamp: string
}

interface PaginationMeta {
  page: number
  limit: number
  total: number
  totalPages: number
  hasNextPage: boolean
  hasPreviousPage: boolean
}

interface ErrorResponseBody {
  success: false
  error: {
    code: string
    message: string
    details?: ZodIssue[]
  }
  meta: ResponseMeta
}

// ── Builders ──────────────────────────────────────────────────

/**
 * Send a successful response.
 *
 * @example
 * sendSuccess(res, { id: '...', title: '...' }, 201)
 */
export function sendSuccess<T>(
  res: Response,
  data: T,
  statusCode = 200,
): void {
  res.status(statusCode).json({
    success: true,
    data,
    meta: buildMeta(res),
  })
}

/**
 * Send a paginated list response.
 *
 * @example
 * sendPaginated(res, listings, { page: 1, limit: 20, total: 342 })
 */
export function sendPaginated<T>(
  res: Response,
  data: T[],
  pagination: { page: number; limit: number; total: number },
): void {
  const totalPages = Math.ceil(pagination.total / pagination.limit)

  res.status(200).json({
    success: true,
    data,
    pagination: {
      page: pagination.page,
      limit: pagination.limit,
      total: pagination.total,
      totalPages,
      hasNextPage: pagination.page < totalPages,
      hasPreviousPage: pagination.page > 1,
    } satisfies PaginationMeta,
    meta: buildMeta(res),
  })
}

/**
 * Send a 204 No Content response (e.g. after DELETE).
 */
export function sendNoContent(res: Response): void {
  res.status(204).send()
}

/**
 * Send an error response — used by the global error middleware.
 * Controllers should throw errors, not call this directly.
 */
export function sendError(
  res: Response,
  statusCode: number,
  code: string,
  message: string,
  details?: ZodIssue[],
): void {
  const body: ErrorResponseBody = {
    success: false,
    error: {
      code,
      message,
      ...(details !== undefined ? { details } : {}),
    },
    meta: buildMeta(res),
  }
  res.status(statusCode).json(body)
}

// ── Internal helpers ──────────────────────────────────────────

function buildMeta(res: Response): ResponseMeta {
  return {
    requestId: (res.locals['requestId'] as string | undefined) ?? 'unknown',
    timestamp: new Date().toISOString(),
  }
}
