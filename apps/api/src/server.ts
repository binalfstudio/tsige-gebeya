// =============================================================
// HTTP Server Entry Point
// Creates the Express app, starts the HTTP server, and handles
// graceful shutdown so in-flight requests complete cleanly.
// =============================================================

import http from 'http'
import { PrismaClient } from '@prisma/client'
import { createApp } from '@/app'
import { config } from '@/config'
import { logger } from '@/shared/utils/logger'
import { initSocketGateway } from '@/shared/socket/socket.gateway'

// ── Prisma client (singleton for the process) ─────────────────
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

// Log slow / all queries in development for N+1 detection
if (config.NODE_ENV === 'development') {
  prisma.$on('query', (e) => {
    if (e.duration > 200) {
      logger.warn({ query: e.query, duration: e.duration }, 'Slow query detected')
    }
  })
}

prisma.$on('warn', (e) => logger.warn({ message: e.message }, 'Prisma warning'))
prisma.$on('error', (e) => logger.error({ message: e.message }, 'Prisma error'))

// ── Bootstrap ─────────────────────────────────────────────────

async function bootstrap(): Promise<void> {
  // 1. Validate environment config (already done at import time in config/index.ts,
  //    but this makes the startup sequence explicit in logs)
  logger.info({ env: config.NODE_ENV, port: config.PORT }, 'Starting Ethiopian Marketplace API')

  // 2. Connect to PostgreSQL
  try {
    await prisma.$connect()
    logger.info('PostgreSQL connected')
  } catch (err) {
    logger.error({ err }, 'Failed to connect to PostgreSQL — aborting startup')
    process.exit(1)
  }

  // 3. Create Express app
  const app = createApp()

  // 4. Create HTTP server
  const server = http.createServer(app)

  // 5. Attach Socket.IO gateway to the HTTP server
  initSocketGateway(server)
  logger.info('Socket.IO gateway attached')

  // 6. Start listening
  server.listen(config.PORT, () => {
    logger.info(
      {
        port: config.PORT,
        env: config.NODE_ENV,
        health: `http://localhost:${config.PORT}/api/v1/health`,
      },
      '🚀 Server is running',
    )
  })

  // ── Graceful shutdown ──────────────────────────────────────

  let isShuttingDown = false

  function shutdown(signal: string): Promise<void> {
    if (isShuttingDown) return Promise.resolve()
    isShuttingDown = true

    logger.info({ signal }, 'Received shutdown signal — starting graceful shutdown')

    return new Promise<void>((resolve) => {
      // Force shutdown after 10 seconds
      setTimeout(() => {
        logger.error('Graceful shutdown timed out — forcing exit')
        process.exit(1)
      }, 10_000).unref()

      // Stop accepting new connections
      server.close((closeErr) => {
        if (closeErr) {
          logger.error({ err: closeErr }, 'Error closing HTTP server')
        } else {
          logger.info('HTTP server closed')
        }

        // Disconnect Prisma
        prisma.$disconnect()
          .then(() => {
            logger.info('Prisma disconnected — graceful shutdown complete')
            resolve()
            process.exit(closeErr ? 1 : 0)
          })
          .catch((disconnectErr: unknown) => {
            logger.error({ err: disconnectErr }, 'Error disconnecting Prisma')
            resolve()
            process.exit(1)
          })
      })
    })
  }

  process.on('SIGTERM', () => void shutdown('SIGTERM'))
  process.on('SIGINT', () => void shutdown('SIGINT'))

  // ── Unhandled rejection / exception safety net ─────────────

  process.on('unhandledRejection', (reason: unknown) => {
    logger.error({ reason: String(reason) }, 'Unhandled promise rejection')
    // In production, exit so the process manager (e.g. Railway) restarts cleanly
    if (config.NODE_ENV === 'production') {
      shutdown('unhandledRejection').catch(() => process.exit(1))
    }
  })

  process.on('uncaughtException', (err) => {
    logger.error({ err }, 'Uncaught exception — shutting down')
    shutdown('uncaughtException').catch(() => process.exit(1))
  })
}

// Run
bootstrap().catch((err: unknown) => {
  logger.error({ err }, 'Bootstrap failed')
  process.exit(1)
})
