// =============================================================
// Search Routes — all public
// Static paths before /:id
// =============================================================

import { Router, IRouter } from 'express'
import { asyncHandler } from '@/shared/utils/asyncHandler'
import { handleSearch, handleSuggestions, handleRelated } from './search.controller'

export const searchRouter: IRouter = Router()

searchRouter.get('/',               asyncHandler(handleSearch))
searchRouter.get('/suggestions',    asyncHandler(handleSuggestions))
searchRouter.get('/related/:id',    asyncHandler(handleRelated))
