// =============================================================
// AI Service — single entry point for all AI features
// AI SAFETY: all output Zod-validated. Seller reviews everything.
// AI never invents facts. Keys never leave the server.
// =============================================================

import { z } from 'zod'
import { PrismaClient } from '@prisma/client'
import { AIProvider, AIProviderResult, AIRequestLog, AIConfidence } from './ai.interface'
import { GeminiProvider } from './gemini.provider'
import { OpenAIProvider } from './openai.provider'
import { FallbackAIProvider } from './fallback.provider'
import { config } from '@/config'
import { logger } from '@/shared/utils/logger'

// ── Provider factory ──────────────────────────────────────────

function createProvider(): AIProvider {
  if (!config.AI_API_KEY || config.AI_API_KEY.startsWith('placeholder')) {
    logger.info('Using FallbackAIProvider (intelligent local offline processor)')
    return new FallbackAIProvider()
  }
  if (config.AI_PROVIDER === 'gemini') return new GeminiProvider()
  if (config.AI_PROVIDER === 'openai') return new OpenAIProvider()
  return new FallbackAIProvider()
}

// ── Schemas ───────────────────────────────────────────────────

const ConfidenceSchema = z.enum(['high', 'medium', 'low', 'unknown']) satisfies z.ZodType<AIConfidence>

export const ListingDraftSchema = z.object({
  suggestedCategory: z.object({ name: z.string(), confidence: ConfidenceSchema }),
  title:       z.object({ en: z.string(), am: z.string().nullable() }),
  description: z.object({ en: z.string(), am: z.string().nullable() }),
  price:       z.object({ value: z.number().nullable(), currency: z.literal('ETB'), confidence: ConfidenceSchema }),
  condition:   z.object({ value: z.enum(['NEW','LIKE_NEW','GOOD','FAIR','FOR_PARTS']).nullable(), confidence: ConfidenceSchema }),
  attributes:  z.array(z.object({ key: z.string(), label: z.string(), value: z.union([z.string(), z.number(), z.boolean()]).nullable(), confidence: ConfidenceSchema })),
  tags:        z.array(z.string()),
  missingInformation:  z.array(z.string()),
  qualitySuggestions:  z.array(z.string()),
})

export type ListingDraft = z.infer<typeof ListingDraftSchema>

export const ModerationSignalSchema = z.object({
  isProblematic: z.boolean(),
  riskLevel: z.enum(['none', 'low', 'medium', 'high']),
  flags: z.array(z.object({
    type: z.enum(['PROHIBITED_ITEM','SPAM','DUPLICATE_DESCRIPTION','SUSPICIOUS_PRICING','INAPPROPRIATE_CONTENT','MISLEADING_CATEGORY']),
    explanation: z.string(),
    confidence: ConfidenceSchema,
  })),
  suggestedCategory: z.string().nullable(),
  summary: z.string(),
})

export type ModerationSignal = z.infer<typeof ModerationSignalSchema>

const ParsedQuerySchema = z.object({
  keywords:     z.array(z.string()),
  categoryName: z.string().nullable(),
  locationName: z.string().nullable(),
  minPrice:     z.number().nullable(),
  maxPrice:     z.number().nullable(),
  condition:    z.enum(['NEW','LIKE_NEW','GOOD','FAIR','FOR_PARTS']).nullable(),
  language:     z.enum(['en','am','mixed']),
  searchQuery:  z.string(),
})

const RankerOutputSchema = z.object({
  results: z.array(z.object({
    listingId:      z.string(),
    relevanceScore: z.number().min(0).max(1),
    explanation:    z.string(),
  })),
  summary:             z.string(),
  followUpSuggestions: z.array(z.string()),
})

// ── System prompts ────────────────────────────────────────────

const LISTING_SYSTEM = `You are an expert marketplace listing assistant for an Ethiopian marketplace.
Help sellers create accurate listings from natural-language descriptions.
RULES:
1. Extract ONLY information explicitly mentioned.
2. If a field is not mentioned, set value to null and confidence to "unknown".
3. NEVER invent specs, battery health, warranty, condition, or price.
4. Generate both English and Amharic title and description.
5. Return ONLY valid JSON. No extra text.
Output schema: {"suggestedCategory":{"name":string,"confidence":"high"|"medium"|"low"|"unknown"},"title":{"en":string,"am":string|null},"description":{"en":string,"am":string|null},"price":{"value":number|null,"currency":"ETB","confidence":"high"|"medium"|"low"|"unknown"},"condition":{"value":"NEW"|"LIKE_NEW"|"GOOD"|"FAIR"|"FOR_PARTS"|null,"confidence":"high"|"medium"|"low"|"unknown"},"attributes":[{"key":string,"label":string,"value":string|number|boolean|null,"confidence":"high"|"medium"|"low"|"unknown"}],"tags":string[],"missingInformation":string[],"qualitySuggestions":string[]}`

const MODERATION_SYSTEM = `You are a content moderation assistant for an Ethiopian marketplace.
Review the listing and identify potential policy violations.
RULES: Flag only clearly problematic content. Return ONLY valid JSON.`

const BUYER_PARSE_SYSTEM = `You are a search query parser for an Ethiopian marketplace.
Parse the buyer's query into structured search parameters.
Rules: extract keywords, price range, condition, category. Set null for missing fields.
searchQuery must be clean English keywords.
Output: {"keywords":string[],"categoryName":string|null,"locationName":string|null,"minPrice":number|null,"maxPrice":number|null,"condition":"NEW"|"LIKE_NEW"|"GOOD"|"FAIR"|"FOR_PARTS"|null,"language":"en"|"am"|"mixed","searchQuery":string}`

const BUYER_RANK_SYSTEM = `You are a product recommendation assistant for an Ethiopian marketplace.
Rank the provided real listings by relevance to the buyer's query.
RULES:
1. Only rank listings provided — NEVER invent listings.
2. Relevance: 1.0=perfect, 0.0=irrelevant. Include score>=0.3 only.
3. Keep explanations short (1-2 sentences).
4. summary: friendly response to the buyer.
5. followUpSuggestions: 2-3 search refinement tips.
6. Return ONLY valid JSON.
Schema: {"results":[{"listingId":string,"relevanceScore":number,"explanation":string}],"summary":string,"followUpSuggestions":string[]}`

// ── AI Service class ──────────────────────────────────────────

class AIService {
  private readonly provider: AIProvider
  private readonly fallback: AIProvider

  constructor() {
    this.provider = createProvider()
    this.fallback = new FallbackAIProvider()
  }

  private async executeWithFallback<T>(
    options: Parameters<AIProvider['generateStructuredOutput']>[0],
  ): Promise<AIProviderResult<T>> {
    try {
      return await this.provider.generateStructuredOutput<T>(options as never)
    } catch (err) {
      if (this.provider.name === 'local-fallback') throw err
      logger.warn({ err, primaryProvider: this.provider.name }, 'Primary AI provider failed — falling back to local processor')
      return await this.fallback.generateStructuredOutput<T>(options as never)
    }
  }

  // ── Listing Assistant ───────────────────────────────────────

  async generateListingDraft(
    input: { rawText: string; images?: Buffer[]; language?: 'en' | 'am' | 'mixed' },
    prisma: PrismaClient,
    userId: string,
  ): Promise<{ draft: ListingDraft; aiRequestId: string }> {
    const log: Partial<AIRequestLog> = {
      userId, type: 'LISTING_GENERATION',
      provider: `${this.provider.name}/${this.provider.model}`,
    }

    let result
    try {
      result = await this.executeWithFallback<ListingDraft>({
        systemPrompt: LISTING_SYSTEM,
        userPrompt:   `Seller's description:\n\n${input.rawText}`,
        schema:       ListingDraftSchema,
        images:       input.images,
        temperature:  0.3,
        maxTokens:    4096,
      })
      log.provider         = `${this.provider.name}/${result.model}`
      log.promptTokens     = result.promptTokens
      log.completionTokens = result.completionTokens
      log.totalTokens      = result.totalTokens
      log.durationMs       = result.durationMs
      log.success          = true
    } catch (err) {
      log.success      = false
      log.errorMessage = err instanceof Error ? err.message : 'Unknown error'
      await this.logRequest(prisma, log as AIRequestLog).catch(() => {})
      throw err
    }

    const aiRequest = await this.logRequest(prisma, log as AIRequestLog)
    return { draft: result.data, aiRequestId: aiRequest.id }
  }

  // ── Buyer Assistant ─────────────────────────────────────────

  async runBuyerAssistant(
    query: string,
    prisma: PrismaClient,
    userId?: string,
  ) {
    // Step 1: parse NL query
    const parseResult = await this.executeWithFallback<z.infer<typeof ParsedQuerySchema>>({
      systemPrompt: BUYER_PARSE_SYSTEM,
      userPrompt:   `Buyer's query: "${query}"`,
      schema:       ParsedQuerySchema,
      temperature:  0.2,
      maxTokens:    512,
    })
    const parsed = parseResult.data

    // Step 2: resolve category name → ID
    let categoryId: string | undefined
    if (parsed.categoryName) {
      const cat = await prisma.category.findFirst({
        where: { name: { contains: parsed.categoryName, mode: 'insensitive' }, isActive: true },
        select: { id: true },
      })
      if (cat) categoryId = cat.id
    }

    // Step 3: real DB search with progressive relaxation so natural-language queries find matches
    const { searchListings } = await import('@/modules/search/search.service')
    const baseFilters = {
      categoryId,
      minPrice:  parsed.minPrice ?? undefined,
      maxPrice:  parsed.maxPrice ?? undefined,
      condition: (parsed.condition ?? undefined) as never,
      limit:     12,
      page:      1,
    }

    let searchResult = await searchListings({
      ...baseFilters,
      q: parsed.searchQuery || parsed.keywords[0] || undefined,
    })

    // Try individual keywords if multi-word phrase or primary keyword returned nothing
    if (searchResult.listings.length === 0 && parsed.keywords.length > 0) {
      for (const kw of parsed.keywords) {
        const kwResult = await searchListings({ ...baseFilters, q: kw })
        if (kwResult.listings.length > 0) {
          searchResult = kwResult
          break
        }
      }
    }

    // Fall back to category + price range if keyword text was too specific
    if (searchResult.listings.length === 0 && categoryId) {
      searchResult = await searchListings(baseFilters)
    }

    // If strict budget yielded 0 results, return closest options sorted by price instead of empty
    if (searchResult.listings.length === 0 && (parsed.maxPrice !== null || parsed.minPrice !== null)) {
      searchResult = await searchListings({
        categoryId,
        q: parsed.searchQuery || parsed.keywords[0] || undefined,
        condition: (parsed.condition ?? undefined) as never,
        sortBy: parsed.maxPrice !== null ? 'price' : 'publishedAt',
        sortOrder: parsed.maxPrice !== null ? 'asc' : 'desc',
        limit: 12,
        page: 1,
      })
      if (searchResult.listings.length === 0 && categoryId) {
        searchResult = await searchListings({
          categoryId,
          sortBy: 'price',
          sortOrder: 'asc',
          limit: 12,
          page: 1,
        })
      }
    }

    if (searchResult.listings.length === 0) {
      await this.logRequest(prisma, {
        userId, type: 'BUYER_ASSIST', provider: this.provider.name,
        promptTokens: parseResult.promptTokens, completionTokens: parseResult.completionTokens,
        totalTokens: parseResult.totalTokens, durationMs: parseResult.durationMs, success: true,
      })
      return {
        listings: [], parsedQuery: parsed,
        summary: `No listings found for "${query}". Try different keywords or browse categories.`,
        followUpSuggestions: ['Try broader keywords', 'Browse all categories', 'Check back later'],
      }
    }

    // Step 4: rank real results with AI
    const listingsSummary = searchResult.listings.slice(0, 10).map(l => ({
      id: l.id, title: l.title,
      price: `${Number(l.price).toLocaleString()} ETB`,
      condition: l.condition, location: l.location.name,
    }))

    const rankResult = await this.executeWithFallback<z.infer<typeof RankerOutputSchema>>({
      systemPrompt: BUYER_RANK_SYSTEM,
      userPrompt:   `Buyer query: "${query}"\n\nListings:\n${JSON.stringify(listingsSummary, null, 2)}`,
      schema:       RankerOutputSchema,
      temperature:  0.3,
      maxTokens:    2048,
    })

    // Merge ranking with full data
    const listingMap = new Map(searchResult.listings.map(l => [l.id, l]))
    const rankedListings = rankResult.data.results
      .sort((a, b) => b.relevanceScore - a.relevanceScore)
      .map(r => ({ ...listingMap.get(r.listingId), relevanceScore: r.relevanceScore, explanation: r.explanation }))
      .filter(l => l.id)

    await this.logRequest(prisma, {
      userId, type: 'BUYER_ASSIST', provider: this.provider.name,
      promptTokens:     parseResult.promptTokens     + rankResult.promptTokens,
      completionTokens: parseResult.completionTokens + rankResult.completionTokens,
      totalTokens:      parseResult.totalTokens      + rankResult.totalTokens,
      durationMs:       parseResult.durationMs       + rankResult.durationMs,
      success: true,
    })

    return {
      listings:            rankedListings,
      summary:             rankResult.data.summary,
      followUpSuggestions: rankResult.data.followUpSuggestions,
      parsedQuery:         parsed,
    }
  }

  // ── Moderation Assistant ────────────────────────────────────

  async analyzeListingForModeration(
    listing: { title: string; description: string; categoryName: string; price: number },
    prisma: PrismaClient,
    userId: string,
  ): Promise<ModerationSignal> {
    const log: Partial<AIRequestLog> = {
      userId, type: 'MODERATION_CHECK',
      provider: `${this.provider.name}/${this.provider.model}`,
    }

    let result
    try {
      result = await this.executeWithFallback<ModerationSignal>({
        systemPrompt: MODERATION_SYSTEM,
        userPrompt: `Title: ${listing.title}\nCategory: ${listing.categoryName}\nPrice: ${listing.price} ETB\nDescription: ${listing.description}`,
        schema:       ModerationSignalSchema,
        temperature:  0.2,
        maxTokens:    1024,
      })
      log.promptTokens = result.promptTokens; log.completionTokens = result.completionTokens
      log.totalTokens  = result.totalTokens;  log.durationMs       = result.durationMs
      log.success      = true
    } catch (err) {
      log.success = false; log.errorMessage = err instanceof Error ? err.message : 'Unknown'
      await this.logRequest(prisma, log as AIRequestLog).catch(() => {})
      throw err
    }

    await this.logRequest(prisma, log as AIRequestLog)
    return result.data
  }

  // ── Internal ─────────────────────────────────────────────────

  private async logRequest(
    prisma: PrismaClient,
    log: Omit<AIRequestLog, 'userId'> & { userId?: string },
  ): Promise<{ id: string }> {
    if (!log.userId) return { id: 'guest' }
    try {
      return await prisma.aIRequest.create({
        data: {
          userId:           log.userId,
          type:             log.type,
          provider:         log.provider,
          promptTokens:     log.promptTokens,
          completionTokens: log.completionTokens,
          totalTokens:      log.totalTokens,
          durationMs:       log.durationMs,
          success:          log.success,
          errorMessage:     log.errorMessage,
        },
        select: { id: true },
      })
    } catch (err) {
      logger.error({ err }, 'Failed to log AI request — continuing')
      return { id: 'unknown' }
    }
  }
}

// Singleton
export const aiService = new AIService()
