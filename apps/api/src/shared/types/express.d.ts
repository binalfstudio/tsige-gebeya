// =============================================================
// Express Request type augmentation
// Adds typed fields that middleware attaches to every request.
// This file is automatically picked up by TypeScript via tsconfig.
// =============================================================

import 'express'

declare global {
  namespace Express {
    interface Request {
      /**
       * Unique identifier for this request.
       * Set by requestId.middleware.ts.
       * Appears in all log lines and the X-Request-ID response header.
       */
      requestId: string

      /**
       * Authenticated user context.
       * Set by auth.middleware.ts after JWT validation.
       * undefined on unauthenticated routes.
       */
      user?: {
        id: string
        roles: import('@prisma/client').UserRole[]
      }
    }
  }
}
