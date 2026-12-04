// =============================================================
// AI Module Controller
// All AI keys stay on the server — never sent to clients.
// =============================================================

import { Request, Response, NextFunction } from 'express'
import { z } from 'zod'
import { sendSuccess } from '@/shared/utils/response'
import { ValidationError, BusinessError } from '@/shared/utils/errors'
import { aiService } from '@/shared/services/ai/ai.service'
import { prisma } from '@/prisma'
import { AIRequestType } from '@prisma/client'

// ── Rate limit helper ─────────────────────────────────────────

async function checkDailyLimit(userId: string, type: AIRequestType, max: number) {
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const count = await prisma.aIRequest.count({
    where: { userId, type, success: true, createdAt: { gte: today } },
  })
  if (count >= max) {
    throw new BusinessError(
      `Daily limit of ${max} AI requests reached. Try again tomorrow.`,
      'AI_RATE_LIMIT_EXCEEDED',
    )
  }
}

// ── POST /api/v1/ai/listing-assist ────────────────────────────
// Takes seller's raw description, returns a structured draft.
// The seller MUST review all fields before publishing.

const ListingAssistSchema = z.object({
  rawText:  z.string().min(10, 'Please describe your item (at least 10 characters)').max(2000),
  language: z.enum(['en', 'am', 'mixed']).default('en'),
})

export async function handleListingAssist(
  req: Request, res: Response, next: NextFunction,
): Promise<void> {
  try {
    const parsed = ListingAssistSchema.safeParse(req.body)
    if (!parsed.success) throw new ValidationError('Invalid input', parsed.error.issues)

    await checkDailyLimit(req.user!.id, AIRequestType.LISTING_GENERATION, 20)

    const { draft, aiRequestId } = await aiService.generateListingDraft(
      { rawText: parsed.data.rawText, language: parsed.data.language },
      prisma,
      req.user!.id,
    )

    // Save the generation record for audit
    await prisma.aIListingGeneration.create({
      data: {
        aiRequestId,
        sellerId: req.user!.id,
        rawInput: parsed.data.rawText,
        generatedOutput: draft as object,
      },
    })

    sendSuccess(res, { draft, aiRequestId })
  } catch (e) { next(e) }
}

// ── POST /api/v1/ai/buyer-assist ──────────────────────────────
// Parses a natural-language query, runs a real DB search,
// then uses AI to rank and explain results.

const BuyerAssistSchema = z.object({
  query: z.string().min(3, 'Tell me what you are looking for').max(500),
})

export async function handleBuyerAssist(
  req: Request, res: Response, next: NextFunction,
): Promise<void> {
  try {
    const parsed = BuyerAssistSchema.safeParse(req.body)
    if (!parsed.success) throw new ValidationError('Invalid query', parsed.error.issues)

    if (req.user?.id) {
      await checkDailyLimit(req.user.id, AIRequestType.BUYER_ASSIST, 50)
    }

    const result = await aiService.runBuyerAssistant(
      parsed.data.query,
      prisma,
      req.user?.id,
    )

    sendSuccess(res, result)
  } catch (e) { next(e) }
}

// ── POST /api/v1/ai/moderate ─────────────────────────────────
// Pre-screen a listing draft before publish. Returns flags
// for human review — NEVER auto-removes listings.

const ModerateSchema = z.object({
  title:        z.string().min(1).max(150),
  description:  z.string().min(1).max(5000),
  categoryName: z.string().min(1),
  price:        z.number().positive(),
})

export async function handleModerate(
  req: Request, res: Response, next: NextFunction,
): Promise<void> {
  try {
    const parsed = ModerateSchema.safeParse(req.body)
    if (!parsed.success) throw new ValidationError('Invalid listing data', parsed.error.issues)

    const signal = await aiService.analyzeListingForModeration(
      parsed.data,
      prisma,
      req.user!.id,
    )

    sendSuccess(res, signal)
  } catch (e) { next(e) }
}
