// =============================================================
// Categories Routes
// Public reads. Admin writes protected by requireRole.
// Static routes before /:id.
// =============================================================

import { Router, IRouter } from 'express'
import { authenticate, requireRole } from '@/shared/middleware/auth.middleware'
import { asyncHandler } from '@/shared/utils/asyncHandler'
import { z } from 'zod'
import { validateBody } from '@/shared/middleware/validate.middleware'
import { AttributeType } from '@prisma/client'
import {
  handleListCategories, handleGetTree, handleGetCategory,
  handleGetChildren, handleGetAttributes,
  handleCreateCategory, handleUpdateCategory, handleDeleteCategory,
  handleCreateAttribute,
} from './categories.controller'

export const categoriesRouter: IRouter = Router()

// ── Public ────────────────────────────────────────────────────
categoriesRouter.get('/', asyncHandler(handleListCategories))
categoriesRouter.get('/tree', asyncHandler(handleGetTree))
categoriesRouter.get('/:id', asyncHandler(handleGetCategory))
categoriesRouter.get('/:id/children', asyncHandler(handleGetChildren))
categoriesRouter.get('/:id/attributes', asyncHandler(handleGetAttributes))

// ── Admin writes ──────────────────────────────────────────────
const adminAuth = [authenticate, requireRole('ADMIN', 'SUPER_ADMIN')]

const CategorySchema = z.object({
  name: z.string().min(1).max(100),
  nameAm: z.string().max(100).optional(),
  description: z.string().max(500).optional(),
  descriptionAm: z.string().max(500).optional(),
  slug: z.string().min(1).max(100).regex(/^[a-z0-9-]+$/, 'Slug must be lowercase letters, numbers, and hyphens'),
  parentId: z.string().cuid().optional(),
  iconUrl: z.string().url().optional(),
  imageUrl: z.string().url().optional(),
  sortOrder: z.number().int().min(0).optional(),
})

const AttributeSchema = z.object({
  name: z.string().min(1).max(100),
  nameAm: z.string().max(100).optional(),
  key: z.string().min(1).max(50).regex(/^[a-z0-9_]+$/, 'Key must be lowercase letters, numbers, and underscores'),
  type: z.nativeEnum(AttributeType),
  options: z.array(z.string()).optional(),
  unit: z.string().max(20).optional(),
  isRequired: z.boolean().optional(),
  isFilterable: z.boolean().optional(),
  sortOrder: z.number().int().min(0).optional(),
})

categoriesRouter.post('/', ...adminAuth, validateBody(CategorySchema), asyncHandler(handleCreateCategory))
categoriesRouter.patch('/:id', ...adminAuth, validateBody(CategorySchema.partial()), asyncHandler(handleUpdateCategory))
categoriesRouter.delete('/:id', ...adminAuth, asyncHandler(handleDeleteCategory))
categoriesRouter.post('/:id/attributes', ...adminAuth, validateBody(AttributeSchema), asyncHandler(handleCreateAttribute))
