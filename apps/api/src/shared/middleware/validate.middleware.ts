// =============================================================
// Zod Validation Middleware
// Validates request body, query params, and URL params
// against a Zod schema before the request reaches the controller.
// On failure throws a ValidationError with field-level details.
// On success, replaces req.body / req.query / req.params with
// the parsed (typed + coerced) data from Zod.
// =============================================================

import { Request, Response, NextFunction } from 'express'
import { ZodSchema } from 'zod'
import { ValidationError } from '@/shared/utils/errors'

type ValidateTarget = 'body' | 'query' | 'params'

/**
 * Validate request.body against a Zod schema.
 *
 * @example
 * router.post('/register', validateBody(RegisterSchema), authController.register)
 */
export function validateBody<T>(schema: ZodSchema<T>) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    validate(schema, req.body, 'body', req, next)
  }
}

/**
 * Validate request.query against a Zod schema.
 *
 * @example
 * router.get('/listings', validateQuery(ListingQuerySchema), listingsController.list)
 */
export function validateQuery<T>(schema: ZodSchema<T>) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    validate(schema, req.query, 'query', req, next)
  }
}

/**
 * Validate request.params against a Zod schema.
 *
 * @example
 * router.get('/:id', validateParams(IdParamSchema), listingsController.getById)
 */
export function validateParams<T>(schema: ZodSchema<T>) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    validate(schema, req.params, 'params', req, next)
  }
}

// ── Internal ──────────────────────────────────────────────────

function validate<T>(
  schema: ZodSchema<T>,
  data: unknown,
  target: ValidateTarget,
  req: Request,
  next: NextFunction,
): void {
  const result = schema.safeParse(data)

  if (!result.success) {
    next(new ValidationError(`Invalid ${target} data.`, result.error.issues))
    return
  }

  // Replace the raw input with the parsed + coerced output
  // so controllers receive fully typed data
  if (target === 'body') req.body = result.data
  else if (target === 'query') {
    // Express uses a read-only-like object for query; reassign via Object.assign
    Object.assign(req.query, result.data)
  } else if (target === 'params') {
    Object.assign(req.params, result.data)
  }

  next()
}
