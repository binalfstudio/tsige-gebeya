// =============================================================
// AI Service — the single entry point for all AI features
// Wraps the provider, handles request logging, and exposes
// typed assistant methods for each AI feature.
//
// Architecture:
//   AIService
//     ├── listingAssistant   → generate a listing draft from seller input
//     ├── buyerAssistant     → find + explain listings from natural language
//     └── moderationAssistant → flag suspicious listing content
//
// AI SAFETY INVARIANT:
//   All output is validated by Zod before any DB write.
//   Unknown fields are set to null with confidence "unknown".
//   AI never invents facts — the seller reviews everything.
// =============================================================

import { z } from 'zod'
import { PrismaClient } from '@prisma/client'
import { AIProvider, AIRequestLog, AIConfidence } from './ai.interface'
import { GeminiProvider } from './gemini.provider'
import { OpenAIProvider } from './openai.provider'
import { config } from '@/config'
import { logger } from '@/shared/utils/logger'

// ── Provider factory ──────────────────────────────────────────

function createProvider(): AIProvider {
  if (config.AI_PROVIDER === 'gemini') return new GeminiProvider()
  if (config.AI_PROVIDER === 'openai') return new OpenAIProvider()
  // Unreachable — Zod enum validation at startup prevents unknown values
  throw new Error('Unknown AI_PROVIDER in configuration.')
}

// ── Listing Draft Schema ──────────────────────────────────────
// Zod schema for the AI Listing Assistant output.
// Every field that can be uncertain has a confidence level.
// Unknown fields are explicitly null — the AI must NOT invent values.

const ConfidenceSchema = z.enum(['high', 'medium', 'low', 'unknown']) satisfies z.ZodType<AIConfidence>

const ListingDraftSchema = z.object({
  suggestedCategory: z.object({
    name: z.string(),
    confidence: ConfidenceSchema,
  }),
  title: z.object({
    en: z.string(),
    am: z.string().nullable(),
  }),
  description: z.object({
    en: z.string(),
    am: z.string().nullable(),
  }),
  price: z.object({
    value: z.number().nullable(),
    currency: z.literal('ETB'),
    confidence: ConfidenceSchema,
  }),
  condition: z.object({
    value: z
      .enum(['NEW', 'LIKE_NEW', 'GOOD', 'FAIR', 'FOR_PARTS'])
      .nullable(),
    confidence: ConfidenceSchema,
  }),
  attributes: z.array(
    z.object({
      key: z.string(),
      label: z.string(),
      value: z.union([z.string(), z.number(), z.boolean()]).nullable(),
      confidence: ConfidenceSchema,
    }),
  ),
  tags: z.array(z.string()),
  missingInformation: z.array(z.string()),
  qualitySuggestions: z.array(z.string()),
})

export type ListingDraft = z.infer<typeof ListingDraftSchema>

// ── Moderation Signal Schema ──────────────────────────────────

const ModerationSignalSchema = z.object({
  isProblematic: z.boolean(),
  riskLevel: z.enum(['none', 'low', 'medium', 'high']),
  flags: z.array(
    z.object({
      type: z.enum([
        'PROHIBITED_ITEM',
        'SPAM',
        'DUPLICATE_DESCRIPTION',
        'SUSPICIOUS_PRICING',
        'INAPPROPRIATE_CONTENT',
        'MISLEADING_CATEGORY',
      ]),
      explanation: z.string(),
      confidence: ConfidenceSchema,
    }),
  ),
  suggestedCategory: z.string().nullable(),
  summary: z.string(),
})

export type ModerationSignal = z.infer<typeof ModerationSignalSchema>

// ── System prompts ────────────────────────────────────────────

const LISTING_ASSISTANT_SYSTEM_PROMPT = `You are an expert marketplace listing assistant for an Ethiopian marketplace.

Your job is to help sellers create accurate, high-quality product listings from their natural-language descriptions.

RULES — you must follow these strictly:
1. Extract ONLY information explicitly mentioned in the seller's input.
2. If a field is not mentioned, set value to null and confidence to "unknown".
3. NEVER invent specifications, battery health, warranty, condition, or price.
4. NEVER fabricate brand, model, RAM, storage, mileage, year, or any other spec.
5. Generate both English and Amharic versions of title and description.
6. For Amharic input: understand it and generate responses in both languages.
7. Return ONLY valid JSON matching the provided schema. No extra text.
8. Tags must be relevant keywords in English (lowercase).
9. qualitySuggestions must give actionable advice to improve the listing.
10. missingInformation must list what the seller should add to make the listing better.

Output JSON schema:
{
  "suggestedCategory": { "name": string, "confidence": "high"|"medium"|"low"|"unknown" },
  "title": { "en": string, "am": string|null },
  "description": { "en": string, "am": string|null },
  "price": { "value": number|null, "currency": "ETB", "confidence": "high"|"medium"|"low"|"unknown" },
  "condition": { "value": "NEW"|"LIKE_NEW"|"GOOD"|"FAIR"|"FOR_PARTS"|null, "confidence": "high"|"medium"|"low"|"unknown" },
  "attributes": [ { "key": string, "label": string, "value": string|number|boolean|null, "confidence": "high"|"medium"|"low"|"unknown" } ],
  "tags": string[],
  "missingInformation": string[],
  "qualitySuggestions": string[]
}`

const MODERATION_SYSTEM_PROMPT = `You are a content moderation assistant for an Ethiopian marketplace.

Review the provided listing and identify potential issues.

RULES:
1. Flag only what is clearly problematic — do not flag ambiguous content.
2. Never automatically accuse sellers of fraud — flag for human review.
3. Assign confidence levels honestly.
4. Return ONLY valid JSON matching the schema.

Prohibited categories include: weapons, drugs, counterfeit goods, adult content,
endangered animals, and other items prohibited under Ethiopian law.`

// ── AI Service class ──────────────────────────────────────────

class AIService {
  private readonly provider: AIProvider

  constructor() {
    this.provider = createProvider()
  }

  // ── Listing Assistant ───────────────────────────────────────

  /**
   * Generate a structured listing draft from seller's natural-language input.
   * Supports English, Amharic, and mixed Amharic/English text.
   * Optionally analyzes product images.
   *
   * IMPORTANT: The returned draft MUST be reviewed by the seller before publishing.
   */
  async generateListingDraft(
    input: {
      rawText: string
      images?: Buffer[]
      language?: 'en' | 'am' | 'mixed'
    },
    prisma: PrismaClient,
    userId: string,
  ): Promise<{ draft: ListingDraft; aiRequestId: string }> {
    const userPrompt = `Seller's product description:\n\n${input.rawText}`

    const log: Partial<AIRequestLog> = {
      userId,
      type: 'LISTING_GENERATION',
      provider: this.provider.name + '/' + this.provider.model,
    }

    let result
    try {
      result = await this.provider.generateStructuredOutput({
        systemPrompt: LISTING_ASSISTANT_SYSTEM_PROMPT,
        userPrompt,
        schema: ListingDraftSchema,
        images: input.images,
        temperature: 0.3,
        maxTokens: 4096,
      })

      log.promptTokens = result.promptTokens
      log.completionTokens = result.completionTokens
      log.totalTokens = result.totalTokens
      log.durationMs = result.durationMs
      log.success = true
    } catch (err) {
      log.success = false
      log.errorMessage = err instanceof Error ? err.message : 'Unknown error'

      // Log the failed AI request before re-throwing
      await this.logRequest(prisma, log as AIRequestLog).catch(() => {
        // Don't let logging failure mask the real error
      })

      throw err
    }

    const aiRequest = await this.logRequest(prisma, log as AIRequestLog)

    return { draft: result.data, aiRequestId: aiRequest.id }
  }

  // ── Moderation Assistant ────────────────────────────────────

  /**
   * Analyze a listing for potential policy violations.
   * Returns flags for human moderator review — never auto-removes.
   */
  async analyzeListingForModeration(
    listing: {
      title: string
      description: string
      categoryName: string
      price: number
    },
    prisma: PrismaClient,
    userId: string,
  ): Promise<ModerationSignal> {
    const userPrompt = `Listing to review:
Title: ${listing.title}
Category: ${listing.categoryName}
Price: ${listing.price} ETB
Description: ${listing.description}`

    const log: Partial<AIRequestLog> = {
      userId,
      type: 'MODERATION_CHECK',
      provider: this.provider.name + '/' + this.provider.model,
    }

    let result
    try {
      result = await this.provider.generateStructuredOutput({
        systemPrompt: MODERATION_SYSTEM_PROMPT,
        userPrompt,
        schema: ModerationSignalSchema,
        temperature: 0.2,
        maxTokens: 1024,
      })

      log.promptTokens = result.promptTokens
      log.completionTokens = result.completionTokens
      log.totalTokens = result.totalTokens
      log.durationMs = result.durationMs
      log.success = true
    } catch (err) {
      log.success = false
      log.errorMessage = err instanceof Error ? err.message : 'Unknown error'
      await this.logRequest(prisma, log as AIRequestLog).catch(() => {})
      throw err
    }

    await this.logRequest(prisma, log as AIRequestLog)
    return result.data
  }

  // ── Internal ─────────────────────────────────────────────────

  private async logRequest(
    prisma: PrismaClient,
    log: AIRequestLog,
  ): Promise<{ id: string }> {
    try {
      return await prisma.aIRequest.create({
        data: {
          userId: log.userId,
          type: log.type,
          provider: log.provider,
          promptTokens: log.promptTokens,
          completionTokens: log.completionTokens,
          totalTokens: log.totalTokens,
          durationMs: log.durationMs,
          success: log.success,
          errorMessage: log.errorMessage,
        },
        select: { id: true },
      })
    } catch (err) {
      logger.error({ err }, 'Failed to log AI request — continuing')
      return { id: 'unknown' }
    }
  }
}

// Singleton instance
export const aiService = new AIService()
export { ListingDraftSchema, ModerationSignalSchema }
