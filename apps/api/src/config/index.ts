// =============================================================
// Ethiopian Marketplace — Environment Configuration
// All environment variables are validated at startup.
// If any required variable is missing the app exits immediately
// with a clear error — not silently at runtime.
// =============================================================

import fs from 'fs'
import path from 'path'
import { z } from 'zod'

// Load .env from apps/api/.env (or cwd/.env) if variables are not already in process.env
function loadLocalEnv(): void {
  const candidates = [
    path.resolve(process.cwd(), '.env'),
    path.resolve(__dirname, '../../.env'),
  ]
  for (const envPath of candidates) {
    if (!fs.existsSync(envPath)) continue
    const content = fs.readFileSync(envPath, 'utf-8')
    for (const rawLine of content.split(/\r?\n/)) {
      const line = rawLine.trim()
      if (!line || line.startsWith('#')) continue
      const eq = line.indexOf('=')
      if (eq === -1) continue
      const key = line.slice(0, eq).trim()
      let val = line.slice(eq + 1).trim()
      if (
        (val.startsWith('"') && val.endsWith('"')) ||
        (val.startsWith("'") && val.endsWith("'"))
      ) {
        val = val.slice(1, -1)
      }
      if (process.env[key] === undefined) {
        process.env[key] = val
      }
    }
    break
  }
}

loadLocalEnv()

const envSchema = z.object({
  // ── Application ─────────────────────────────────────────────
  NODE_ENV: z.enum(['development', 'staging', 'production']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(4000),

  // ── Database ─────────────────────────────────────────────────
  DATABASE_URL: z.string().min(1, 'DATABASE_URL is required'),

  // ── Authentication ────────────────────────────────────────────
  JWT_SECRET: z.string().min(32, 'JWT_SECRET must be at least 32 characters'),
  JWT_REFRESH_SECRET: z
    .string()
    .min(32, 'JWT_REFRESH_SECRET must be at least 32 characters'),
  JWT_ACCESS_EXPIRES_IN: z.string().default('15m'),
  JWT_REFRESH_EXPIRES_IN: z.string().default('7d'),

  // ── AI ────────────────────────────────────────────────────────
  AI_PROVIDER: z.enum(['gemini', 'openai']).default('gemini'),
  AI_MODEL: z.string().default('gemini-flash-lite-latest'),
  // Optional in dev — AI endpoints return graceful error if not set
  AI_API_KEY: z.string().default('placeholder'),

  // ── File Storage ──────────────────────────────────────────────
  STORAGE_PROVIDER: z.enum(['r2', 's3', 'cloudinary']).default('r2'),

  // Cloudflare R2
  R2_ACCOUNT_ID: z.string().optional(),
  R2_ACCESS_KEY_ID: z.string().optional(),
  R2_SECRET_ACCESS_KEY: z.string().optional(),
  R2_BUCKET_NAME: z.string().optional(),
  R2_PUBLIC_URL: z.string().url().optional(),

  // AWS S3 (alternative)
  S3_REGION: z.string().optional(),
  S3_BUCKET_NAME: z.string().optional(),
  S3_ACCESS_KEY_ID: z.string().optional(),
  S3_SECRET_ACCESS_KEY: z.string().optional(),
  S3_PUBLIC_URL: z.string().url().optional(),

  // ── Payments ──────────────────────────────────────────────────
  CHAPA_SECRET_KEY: z.string().optional(),
  CHAPA_WEBHOOK_SECRET: z.string().optional(),
  CHAPA_BASE_URL: z.string().url().default('https://api.chapa.co/v1'),

  // ── Email ─────────────────────────────────────────────────────
  EMAIL_PROVIDER: z.enum(['smtp']).default('smtp'),
  EMAIL_FROM_NAME: z.string().default('Ethiopian Marketplace'),
  EMAIL_FROM_ADDRESS: z.string().email().default('noreply@ethiopian-market.com'),
  EMAIL_SMTP_HOST: z.string().default('smtp.gmail.com'),
  EMAIL_SMTP_PORT: z.coerce.number().int().default(587),
  EMAIL_SMTP_SECURE: z
    .string()
    .transform((v) => v === 'true')
    .default('false'),
  EMAIL_SMTP_USER: z.string().optional(),
  EMAIL_SMTP_PASS: z.string().optional(),

  // ── CORS ──────────────────────────────────────────────────────
  CORS_ORIGINS: z.string().default('http://localhost:5173,http://localhost:5174'),

  // ── Rate Limiting ─────────────────────────────────────────────
  RATE_LIMIT_WINDOW_MS: z.coerce.number().int().default(60_000),
  RATE_LIMIT_MAX: z.coerce.number().int().default(200),
  RATE_LIMIT_AUTH_MAX: z.coerce.number().int().default(10),

  // ── Frontend URLs ─────────────────────────────────────────────
  WEB_URL: z.string().url().default('http://localhost:5173'),
  ADMIN_URL: z.string().url().default('http://localhost:5174'),

  // ── Google OAuth (optional until configured) ─────────────────
  GOOGLE_CLIENT_ID: z.string().optional(),
  GOOGLE_CLIENT_SECRET: z.string().optional(),
  API_URL: z.string().url().optional(),

  // ── Logging ───────────────────────────────────────────────────
  LOG_LEVEL: z.enum(['debug', 'info', 'warn', 'error']).default('debug'),
  LOG_FORMAT: z.enum(['pretty', 'json']).default('pretty'),
})

function parseConfig() {
  const result = envSchema.safeParse(process.env)

  if (!result.success) {
    const formatted = result.error.issues
      .map((issue) => `  • ${issue.path.join('.')}: ${issue.message}`)
      .join('\n')

    process.stderr.write(
      `\n[config] ❌ Environment validation failed:\n${formatted}\n\nFix the above variables in your .env file and restart.\n`,
    )
    process.exit(1)
  }

  return result.data
}

export const config = parseConfig()

// Derived helpers
export const isDev = config.NODE_ENV === 'development'
export const isProd = config.NODE_ENV === 'production'
export const isStaging = config.NODE_ENV === 'staging'

// Parsed CORS origins array
export const corsOrigins = config.CORS_ORIGINS.split(',').map((o) => o.trim())

export type Config = typeof config
