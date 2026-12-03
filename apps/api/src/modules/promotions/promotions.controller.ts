// =============================================================
// Promotions Controller
// =============================================================

import type { Request, Response, NextFunction } from 'express'
import { sendSuccess } from '@/shared/utils/response'
import {
  listPromotionPackages,
  listMyPromotions,
  createPromotion,
  cancelPromotion,
} from './promotions.service'

// GET /api/v1/promotions/packages
export async function handleListPackages(_req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const packages = await listPromotionPackages()
    sendSuccess(res, packages)
  } catch (e) { next(e) }
}

// GET /api/v1/promotions/mine
export async function handleMyPromotions(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const promotions = await listMyPromotions(req.user!.id)
    sendSuccess(res, promotions)
  } catch (e) { next(e) }
}

// POST /api/v1/promotions
export async function handleCreatePromotion(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const promotion = await createPromotion(
      req.user!.id,
      req.body as { listingId: string; packageId: string },
    )
    sendSuccess(res, promotion, 201)
  } catch (e) { next(e) }
}

// POST /api/v1/promotions/:id/cancel
export async function handleCancelPromotion(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const result = await cancelPromotion(req.params['id'] ?? '', req.user!.id)
    sendSuccess(res, result)
  } catch (e) { next(e) }
}
