// =============================================================
// Categories Controller
// =============================================================

import { Request, Response, NextFunction } from 'express'
import { sendSuccess, sendNoContent } from '@/shared/utils/response'
import {
  listRootCategories, getCategoryTree, getCategory,
  getCategoryChildren, getCategoryAttributes,
  createCategory, updateCategory, deleteCategory,
  createCategoryAttribute,
} from './categories.service'
import type { CreateCategoryInput, CreateAttributeInput } from './categories.service'

export async function handleListCategories(_req: Request, res: Response, next: NextFunction): Promise<void> {
  try { sendSuccess(res, await listRootCategories()) } catch (e) { next(e) }
}

export async function handleGetTree(_req: Request, res: Response, next: NextFunction): Promise<void> {
  try { sendSuccess(res, await getCategoryTree()) } catch (e) { next(e) }
}

export async function handleGetCategory(req: Request, res: Response, next: NextFunction): Promise<void> {
  try { sendSuccess(res, await getCategory(req.params['id'] ?? '')) } catch (e) { next(e) }
}

export async function handleGetChildren(req: Request, res: Response, next: NextFunction): Promise<void> {
  try { sendSuccess(res, await getCategoryChildren(req.params['id'] ?? '')) } catch (e) { next(e) }
}

export async function handleGetAttributes(req: Request, res: Response, next: NextFunction): Promise<void> {
  try { sendSuccess(res, await getCategoryAttributes(req.params['id'] ?? '')) } catch (e) { next(e) }
}

export async function handleCreateCategory(req: Request, res: Response, next: NextFunction): Promise<void> {
  try { sendSuccess(res, await createCategory(req.body as CreateCategoryInput), 201) } catch (e) { next(e) }
}

export async function handleUpdateCategory(req: Request, res: Response, next: NextFunction): Promise<void> {
  try { sendSuccess(res, await updateCategory(req.params['id'] ?? '', req.body as Partial<CreateCategoryInput>)) } catch (e) { next(e) }
}

export async function handleDeleteCategory(req: Request, res: Response, next: NextFunction): Promise<void> {
  try { await deleteCategory(req.params['id'] ?? ''); sendNoContent(res) } catch (e) { next(e) }
}

export async function handleCreateAttribute(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const input = req.body as CreateAttributeInput
    sendSuccess(res, await createCategoryAttribute(req.params['id'] ?? '', input), 201)
  } catch (e) { next(e) }
}
