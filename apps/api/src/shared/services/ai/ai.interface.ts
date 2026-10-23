// =============================================================
// AI Provider Interface
// All AI calls go through this abstraction.
// Switching from Gemini → OpenAI → Claude requires only a new
// provider implementation — no changes to any business module.
//
// SAFETY RULE: AI output is ALWAYS validated against a Zod schema
// before any database write. Fields not confirmed by the seller
// or verifiable by the system are null with confidence "unknown".
// =============================================================

import { ZodSchema } from 'zod'

// ── Core interface ────────────────────────────────────────────

export interface AIGenerateOptions<T> {
  /** System-level persona and output format instructions */
  systemPrompt: string
  /** The actual user/seller input */
  userPrompt: string
  /** Zod schema to validate and parse the AI's JSON response */
  schema: ZodSchema<T>
  /** Optional image buffers (product photos) */
  images?: Buffer[]
  /** 0.0–1.0. Use low values (0.2–0.4) for structured generation */
  temperature?: number
  /** Maximum tokens to generate */
  maxTokens?: number
}

export interface AIProviderResult<T> {
  data: T
  promptTokens: number
  completionTokens: number
  totalTokens: number
  durationMs: number
  /** Which model was actually used */
  model: string
}

export interface AIProvider {
  /**
   * Generate structured output validated against a Zod schema.
   * The provider must return valid JSON matching the schema.
   * Throws ServiceUnavailableError if the provider is down.
   * Throws ValidationError if the response cannot be parsed.
   */
  generateStructuredOutput<T>(
    options: AIGenerateOptions<T>,
  ): Promise<AIProviderResult<T>>

  /** Provider name for logging/tracking */
  readonly name: string
  /** Model identifier for logging/tracking */
  readonly model: string
}

// ── Confidence type ───────────────────────────────────────────
// Used in all AI output schemas to signal certainty level.

export type AIConfidence = 'high' | 'medium' | 'low' | 'unknown'

// ── AI Request type ───────────────────────────────────────────
// Used to log every AI call in the ai_requests table.

export interface AIRequestLog {
  userId: string
  type: import('@prisma/client').AIRequestType
  provider: string
  promptTokens?: number
  completionTokens?: number
  totalTokens?: number
  durationMs?: number
  success: boolean
  errorMessage?: string
}
