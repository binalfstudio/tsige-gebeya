// =============================================================
// Prisma Client Singleton
// Import `prisma` from this file in every module.
// The PrismaClient is created once and reused for the lifetime
// of the process — never create `new PrismaClient()` in modules.
// =============================================================

import { PrismaClient } from '@prisma/client'
import { config } from '@/config'
import { logger } from '@/shared/utils/logger'

export const prisma = new PrismaClient({
  log:
    config.NODE_ENV === 'development'
      ? [
          { emit: 'event', level: 'query' },
          { emit: 'event', level: 'warn' },
          { emit: 'event', level: 'error' },
        ]
      : [
          { emit: 'event', level: 'warn' },
          { emit: 'event', level: 'error' },
        ],
})

// Log slow queries in development (>200ms = potential N+1 or missing index)
if (config.NODE_ENV === 'development') {
  prisma.$on('query', (e) => {
    if (e.duration > 200) {
      logger.warn({ query: e.query, params: e.params, duration: e.duration }, 'Slow query')
    }
  })
}

prisma.$on('warn', (e) => logger.warn({ message: e.message }, 'Prisma warning'))
prisma.$on('error', (e) => logger.error({ message: e.message }, 'Prisma error'))
