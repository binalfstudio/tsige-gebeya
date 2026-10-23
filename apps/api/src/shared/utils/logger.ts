// =============================================================
// Structured logger — pino
// Uses JSON format in production/staging, pretty-print in dev.
// Never log passwords, tokens, API keys, or sensitive PII.
// Always include requestId in per-request logs.
// =============================================================

import pino from 'pino'
import { config } from '@/config'

export const logger = pino({
  level: config.LOG_LEVEL,

  // Pretty-print in development for readability; JSON in production
  ...(config.LOG_FORMAT === 'pretty'
    ? {
        transport: {
          target: 'pino-pretty',
          options: {
            colorize: true,
            translateTime: 'SYS:HH:MM:ss',
            ignore: 'pid,hostname',
            messageFormat: '{msg}',
          },
        },
      }
    : {}),

  // Base fields added to every log line
  base: {
    env: config.NODE_ENV,
  },

  // Redact sensitive fields anywhere in log objects
  redact: {
    paths: [
      'password',
      'passwordHash',
      'token',
      'accessToken',
      'refreshToken',
      'authorization',
      'Authorization',
      '*.password',
      '*.passwordHash',
      '*.token',
      '*.accessToken',
      '*.refreshToken',
      '*.apiKey',
      '*.api_key',
      '*.secret',
    ],
    censor: '[REDACTED]',
  },
})

/**
 * Create a child logger bound to a specific request context.
 * Use this inside request handlers for contextual log lines.
 *
 * @example
 * const log = requestLogger(req.requestId, req.user?.id)
 * log.info({ action: 'listing.created', listingId }, 'Listing created')
 */
export function requestLogger(requestId: string, userId?: string) {
  return logger.child({ requestId, userId })
}

export type Logger = typeof logger
