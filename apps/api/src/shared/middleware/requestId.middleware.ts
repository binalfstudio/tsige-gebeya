// =============================================================
// Request ID Middleware
// Assigns a unique ID to every incoming request.
// The ID is attached to req.requestId, res.locals.requestId,
// and sent back in the X-Request-ID response header.
// All log lines within a request should include this ID.
// =============================================================

import { Request, Response, NextFunction } from 'express'
import { v4 as uuidv4 } from 'uuid'

export function requestIdMiddleware(req: Request, res: Response, next: NextFunction): void {
  // Honor an upstream request ID (e.g. from a load balancer) if present
  const incomingId = req.headers['x-request-id']
  const requestId =
    typeof incomingId === 'string' && incomingId.length > 0 ? incomingId : uuidv4()

  req.requestId = requestId
  res.locals['requestId'] = requestId

  // Echo the ID back to the client for correlation in logs
  res.setHeader('X-Request-ID', requestId)

  next()
}
