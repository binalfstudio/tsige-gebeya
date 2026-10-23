// =============================================================
// asyncHandler — wraps async Express route handlers
// Catches any rejected promise and forwards to next(err),
// avoiding the @typescript-eslint/no-misused-promises error
// that occurs when passing async functions directly to Express.
// =============================================================

import { Request, Response, NextFunction, RequestHandler } from 'express'

type AsyncRouteHandler = (
  req: Request,
  res: Response,
  next: NextFunction,
) => Promise<void>

/**
 * Wrap an async route handler so Express receives a synchronous
 * function that internally catches promise rejections.
 *
 * @example
 * router.get('/me', authenticate, asyncHandler(handleGetProfile))
 */
export function asyncHandler(fn: AsyncRouteHandler): RequestHandler {
  return (req: Request, res: Response, next: NextFunction): void => {
    fn(req, res, next).catch(next)
  }
}
