// =============================================================
// Express Application
// Wires all middleware, routes, and error handling.
// Module routes are registered here as they are built.
// The health check endpoint is the only route in Milestone 1.
// =============================================================

import express, { Application, Request, Response, NextFunction } from 'express'
import helmet from 'helmet'
import cors from 'cors'
import compression from 'compression'
import pinoHttp from 'pino-http'
import path from 'path'
import fs from 'fs'

import { config, corsOrigins, isDev } from '@/config'
import { logger } from '@/shared/utils/logger'
import { findStoredMedia } from '@/shared/services/storage/media-store'
import { requestIdMiddleware } from '@/shared/middleware/requestId.middleware'
import { errorMiddleware } from '@/shared/middleware/error.middleware'
import { generalRateLimit } from '@/shared/middleware/rateLimit.middleware'
import { sendSuccess, sendError } from '@/shared/utils/response'

// ── Module routers ────────────────────────────────────────────
import { authRouter }       from '@/modules/auth/auth.routes'
import { usersRouter }      from '@/modules/users/users.routes'
import { sellersRouter }    from '@/modules/sellers/sellers.routes'
import { locationsRouter }  from '@/modules/locations/locations.routes'
import { categoriesRouter } from '@/modules/categories/categories.routes'
import { listingsRouter }   from '@/modules/listings/listings.routes'
import { searchRouter }     from '@/modules/search/search.routes'
import { favoritesRouter }  from '@/modules/favorites/favorites.routes'
import { messagesRouter }    from '@/modules/messages/messages.routes'
import { notificationsRouter } from '@/modules/notifications/notifications.routes'
import { ordersRouter }     from '@/modules/orders/orders.routes'
import { paymentsRouter }   from '@/modules/payments/payments.routes'
import { reviewsRouter }    from '@/modules/reviews/reviews.routes'
import { adminRouter }      from '@/modules/admin/admin.routes'
import { aiRouter }         from '@/modules/ai/ai.routes'
import { reportsRouter }    from '@/modules/reports/reports.routes'
import { promotionsRouter } from '@/modules/promotions/promotions.routes'

function isOriginAllowed(origin: string, allowedList: string[]): boolean {
  return allowedList.some((pattern) => {
    if (pattern === '*') return true
    if (!pattern.includes('*')) return pattern === origin
    const escaped = pattern.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '[^.]+')
    return new RegExp(`^${escaped}$`).test(origin)
  })
}

export function createApp(): Application {
  const app = express()

  // ── Trust proxy (required when behind a load balancer/nginx) ─
  app.set('trust proxy', 1)

  // ── Security headers (Helmet) ─────────────────────────────────
  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          styleSrc: ["'self'", "'unsafe-inline'"],
          imgSrc: ["'self'", 'data:', 'https:'],
          scriptSrc: ["'self'"],
        },
      },
      crossOriginEmbedderPolicy: false, // Allow embedding marketplace images
      // Web & Admin run on separate origins and load /uploads/* images in <img> tags
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    }),
  )

  // ── CORS ──────────────────────────────────────────────────────
  app.use(
    cors({
      origin: (origin, callback) => {
        // Allow requests with no origin (mobile apps, curl, Postman)
        if (!origin) return callback(null, true)

        if (isOriginAllowed(origin, corsOrigins)) {
          return callback(null, true)
        }

        logger.warn({ origin }, 'CORS: rejected request from disallowed origin')
        callback(new Error(`CORS: origin ${origin} is not allowed`))
      },
      methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
      allowedHeaders: [
        'Content-Type',
        'Authorization',
        'Accept-Language',
        'X-Request-ID',
      ],
      exposedHeaders: ['X-Request-ID', 'X-RateLimit-Remaining'],
      credentials: true,
      maxAge: 86400, // 24h preflight cache
    }),
  )

  // ── HTTP request logging (pino-http) ──────────────────────────
  app.use(
    pinoHttp({
      logger,
      // Assign the requestId from our middleware so pino-http uses the same ID
      genReqId: (req) => (req as Request).requestId,
      // Don't log health check requests to keep logs clean
      autoLogging: {
        ignore: (req: { url?: string }) =>
          req.url === '/health' || req.url === '/api/v1/health',
      },
      customLogLevel: (_req, res: { statusCode?: number }, err: Error | undefined) => {
        if (err ?? (res.statusCode !== undefined && res.statusCode >= 500)) return 'error'
        if (res.statusCode !== undefined && res.statusCode >= 400) return 'warn'
        return 'info'
      },
      serializers: {
        req: (req: { method: string; url: string; id: string }) => ({
          method: req.method,
          url: req.url,
          requestId: req.id,
        }),
        res: (res: { statusCode: number }) => ({
          statusCode: res.statusCode,
        }),
      },
    }),
  )

  // ── Request ID ────────────────────────────────────────────────
  // Must come before pino-http so genReqId can pick it up
  app.use(requestIdMiddleware)

  // ── Compression ───────────────────────────────────────────────
  app.use(compression())

  // ── Body parsing ─────────────────────────────────────────────
  app.use(express.json({ limit: '10mb' }))
  app.use(express.urlencoded({ extended: true, limit: '10mb' }))

  // ── Serve uploaded files (listing images, avatars) ────────────
  const publicDir = path.join(process.cwd(), 'public')
  if (!fs.existsSync(publicDir)) fs.mkdirSync(publicDir, { recursive: true })
  // Images are stored in public/uploads/... so we serve /uploads → public/uploads/
  const uploadsDir = path.join(publicDir, 'uploads')
  if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true })
  app.use('/uploads', express.static(uploadsDir, { maxAge: '30d' }))

  // Fallback to PostgreSQL-backed MediaFile when container disk was reset on deploy/sleep
  app.get('/uploads/*', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const media = await findStoredMedia(req.path)
      if (!media) {
        next()
        return
      }
      res.setHeader('Content-Type', media.mimeType)
      res.setHeader('Cache-Control', 'public, max-age=31536000, immutable')
      res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin')
      res.send(media.data)
    } catch (err) {
      next(err)
    }
  })

  // ── Global rate limiting ──────────────────────────────────────
  app.use('/api/', generalRateLimit)

  // ─────────────────────────────────────────────────────────────
  // ROUTES
  // ─────────────────────────────────────────────────────────────

  // ── Health check ──────────────────────────────────────────────
  // Public endpoint — used by load balancers and monitoring
  app.get(
    ['/health', '/api/v1/health'],
    (_req: Request, res: Response) => {
      sendSuccess(res, {
        status: 'ok',
        environment: config.NODE_ENV,
        timestamp: new Date().toISOString(),
        version: '0.1.0',
      })
    },
  )

  // ── API v1 routes ─────────────────────────────────────────────
  app.use('/api/v1/auth',        authRouter)
  app.use('/api/v1/users',       usersRouter)
  app.use('/api/v1/sellers',     sellersRouter)
  app.use('/api/v1/locations',   locationsRouter)
  app.use('/api/v1/categories',  categoriesRouter)
  app.use('/api/v1/listings',    listingsRouter)
  app.use('/api/v1/search',      searchRouter)
  app.use('/api/v1/favorites',       favoritesRouter)
  app.use('/api/v1/conversations',   messagesRouter)
  app.use('/api/v1/notifications',   notificationsRouter)
  app.use('/api/v1/orders',          ordersRouter)
  app.use('/api/v1/payments',        paymentsRouter)
  app.use('/api/v1/reviews',         reviewsRouter)
  app.use('/api/v1/admin',           adminRouter)
  app.use('/api/v1/ai',              aiRouter)
  app.use('/api/v1/reports',         reportsRouter)
  app.use('/api/v1/promotions',      promotionsRouter)

  // ── 404 handler ───────────────────────────────────────────────
  app.use((req: Request, res: Response) => {
    sendError(res, 404, 'NOT_FOUND', `Route ${req.method} ${req.path} does not exist.`)
  })

  // ── Global error handler ──────────────────────────────────────
  // MUST be last — Express identifies error middleware by 4 params
  app.use(
    (err: unknown, req: Request, res: Response, next: NextFunction) => {
      errorMiddleware(err, req, res, next)
    },
  )

  // Log registered route groups on startup (dev only)
  if (isDev) {
    logger.debug('Express application configured')
  }

  return app
}
