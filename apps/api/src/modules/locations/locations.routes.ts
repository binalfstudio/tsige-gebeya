// =============================================================
// Locations Routes — all public, read-only
// Static routes (/tree, /search) MUST be before /:id
// =============================================================

import { Router, IRouter } from 'express'
import { validateParams } from '@/shared/middleware/validate.middleware'
import { asyncHandler } from '@/shared/utils/asyncHandler'
import { IdParamSchema } from '@ethiopian-marketplace/validation'
import {
  handleListRegions,
  handleGetTree,
  handleSearchLocations,
  handleGetLocation,
  handleGetChildren,
} from './locations.controller'

export const locationsRouter: IRouter = Router()

locationsRouter.get('/', asyncHandler(handleListRegions))
locationsRouter.get('/tree', asyncHandler(handleGetTree))
locationsRouter.get('/search', asyncHandler(handleSearchLocations))
locationsRouter.get('/:id', validateParams(IdParamSchema), asyncHandler(handleGetLocation))
locationsRouter.get('/:id/children', validateParams(IdParamSchema), asyncHandler(handleGetChildren))
