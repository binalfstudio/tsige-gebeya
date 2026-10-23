// =============================================================
// Locations Controller
// =============================================================

import { Request, Response, NextFunction } from 'express'
import { LocationLevel } from '@prisma/client'
import { sendSuccess } from '@/shared/utils/response'
import {
  listRegions,
  getLocation,
  getLocationChildren,
  getLocationTree,
  searchLocations,
} from './locations.service'

export async function handleListRegions(_req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    sendSuccess(res, await listRegions())
  } catch (err) { next(err) }
}

export async function handleGetTree(_req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    sendSuccess(res, await getLocationTree())
  } catch (err) { next(err) }
}

export async function handleSearchLocations(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const q = String(req.query['q'] ?? '')
    const levelRaw = req.query['level']
    const level =
      levelRaw && Object.values(LocationLevel).includes(levelRaw as LocationLevel)
        ? (levelRaw as LocationLevel)
        : undefined
    sendSuccess(res, await searchLocations(q, level))
  } catch (err) { next(err) }
}

export async function handleGetLocation(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const id = req.params['id'] ?? ''
    sendSuccess(res, await getLocation(id))
  } catch (err) { next(err) }
}

export async function handleGetChildren(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const id = req.params['id'] ?? ''
    sendSuccess(res, await getLocationChildren(id))
  } catch (err) { next(err) }
}
