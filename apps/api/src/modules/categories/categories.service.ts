// =============================================================
// Categories Service
// Read operations are public. Write operations (admin CRUD)
// are protected by role guards at the route level.
// =============================================================

import { AttributeType, Prisma } from '@prisma/client'
import { prisma } from '@/prisma'
import { NotFoundError, ConflictError } from '@/shared/utils/errors'
import { logger } from '@/shared/utils/logger'

// ── Shared selects ────────────────────────────────────────────

const CATEGORY_SELECT = {
  id: true,
  name: true,
  nameAm: true,
  description: true,
  descriptionAm: true,
  slug: true,
  parentId: true,
  iconUrl: true,
  imageUrl: true,
  sortOrder: true,
  isActive: true,
  createdAt: true,
} as const

const ATTRIBUTE_SELECT = {
  id: true,
  categoryId: true,
  name: true,
  nameAm: true,
  key: true,
  type: true,
  options: true,
  unit: true,
  isRequired: true,
  isFilterable: true,
  sortOrder: true,
  isActive: true,
} as const

// ── Public reads ──────────────────────────────────────────────

export async function listRootCategories() {
  return prisma.category.findMany({
    where: { parentId: null, isActive: true },
    select: CATEGORY_SELECT,
    orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
  })
}

export async function getCategoryTree() {
  const roots = await prisma.category.findMany({
    where: { parentId: null, isActive: true },
    select: {
      ...CATEGORY_SELECT,
      children: {
        where: { isActive: true },
        select: {
          ...CATEGORY_SELECT,
          children: {
            where: { isActive: true },
            select: CATEGORY_SELECT,
            orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
          },
          _count: { select: { listings: { where: { status: 'ACTIVE' } } } },
        },
        orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
      },
      _count: { select: { listings: { where: { status: 'ACTIVE' } } } },
    },
    orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
  })
  return roots
}

export async function getCategory(idOrSlug: string) {
  const category = await prisma.category.findFirst({
    where: {
      isActive: true,
      OR: [{ id: idOrSlug }, { slug: idOrSlug }],
    },
    select: {
      ...CATEGORY_SELECT,
      parent: { select: { id: true, name: true, nameAm: true, slug: true } },
      _count: { select: { listings: { where: { status: 'ACTIVE' } } } },
    },
  })
  if (!category) throw new NotFoundError('Category not found.', 'CATEGORY_NOT_FOUND')
  return category
}

export async function getCategoryChildren(idOrSlug: string) {
  const parent = await prisma.category.findFirst({
    where: { OR: [{ id: idOrSlug }, { slug: idOrSlug }], isActive: true },
    select: { id: true },
  })
  if (!parent) throw new NotFoundError('Category not found.', 'CATEGORY_NOT_FOUND')

  return prisma.category.findMany({
    where: { parentId: parent.id, isActive: true },
    select: {
      ...CATEGORY_SELECT,
      _count: { select: { listings: { where: { status: 'ACTIVE' } } } },
    },
    orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
  })
}

export async function getCategoryAttributes(idOrSlug: string) {
  const category = await prisma.category.findFirst({
    where: { OR: [{ id: idOrSlug }, { slug: idOrSlug }], isActive: true },
    select: { id: true },
  })
  if (!category) throw new NotFoundError('Category not found.', 'CATEGORY_NOT_FOUND')

  return prisma.categoryAttribute.findMany({
    where: { categoryId: category.id, isActive: true },
    select: ATTRIBUTE_SELECT,
    orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
  })
}

// ── Admin writes ──────────────────────────────────────────────

export interface CreateCategoryInput {
  name: string
  nameAm?: string
  description?: string
  descriptionAm?: string
  slug: string
  parentId?: string
  iconUrl?: string
  imageUrl?: string
  sortOrder?: number
}

export async function createCategory(input: CreateCategoryInput) {
  const existing = await prisma.category.findUnique({ where: { slug: input.slug }, select: { id: true } })
  if (existing) throw new ConflictError(`A category with slug "${input.slug}" already exists.`, 'CATEGORY_SLUG_EXISTS')

  if (input.parentId) {
    const parent = await prisma.category.findUnique({ where: { id: input.parentId }, select: { id: true } })
    if (!parent) throw new NotFoundError('Parent category not found.', 'CATEGORY_NOT_FOUND')
  }

  const category = await prisma.category.create({
    data: {
      name: input.name,
      nameAm: input.nameAm ?? null,
      description: input.description ?? null,
      descriptionAm: input.descriptionAm ?? null,
      slug: input.slug,
      parentId: input.parentId ?? null,
      iconUrl: input.iconUrl ?? null,
      imageUrl: input.imageUrl ?? null,
      sortOrder: input.sortOrder ?? 0,
      isActive: true,
    },
    select: CATEGORY_SELECT,
  })

  logger.info({ categoryId: category.id, slug: category.slug }, 'Category created')
  return category
}

export async function updateCategory(id: string, input: Partial<CreateCategoryInput>) {
  const existing = await prisma.category.findUnique({ where: { id }, select: { id: true } })
  if (!existing) throw new NotFoundError('Category not found.', 'CATEGORY_NOT_FOUND')

  if (input.slug) {
    const slugConflict = await prisma.category.findFirst({
      where: { slug: input.slug, id: { not: id } },
      select: { id: true },
    })
    if (slugConflict) throw new ConflictError(`Slug "${input.slug}" is already in use.`, 'CATEGORY_SLUG_EXISTS')
  }

  return prisma.category.update({
    where: { id },
    data: {
      ...(input.name !== undefined && { name: input.name }),
      ...(input.nameAm !== undefined && { nameAm: input.nameAm }),
      ...(input.description !== undefined && { description: input.description }),
      ...(input.descriptionAm !== undefined && { descriptionAm: input.descriptionAm }),
      ...(input.slug !== undefined && { slug: input.slug }),
      ...(input.parentId !== undefined && { parentId: input.parentId }),
      ...(input.iconUrl !== undefined && { iconUrl: input.iconUrl }),
      ...(input.imageUrl !== undefined && { imageUrl: input.imageUrl }),
      ...(input.sortOrder !== undefined && { sortOrder: input.sortOrder }),
    },
    select: CATEGORY_SELECT,
  })
}

export async function deleteCategory(id: string): Promise<void> {
  const existing = await prisma.category.findUnique({
    where: { id },
    select: { id: true, _count: { select: { listings: true, children: true } } },
  })
  if (!existing) throw new NotFoundError('Category not found.', 'CATEGORY_NOT_FOUND')
  if (existing._count.listings > 0) {
    throw new ConflictError('Cannot delete a category that has listings.', 'CATEGORY_HAS_LISTINGS')
  }
  if (existing._count.children > 0) {
    throw new ConflictError('Cannot delete a category that has subcategories.', 'CATEGORY_HAS_CHILDREN')
  }

  await prisma.category.update({ where: { id }, data: { isActive: false } })
  logger.info({ categoryId: id }, 'Category soft-deleted')
}

// ── Admin attribute management ────────────────────────────────

export interface CreateAttributeInput {
  name: string
  nameAm?: string
  key: string
  type: AttributeType
  options?: string[]
  unit?: string
  isRequired?: boolean
  isFilterable?: boolean
  sortOrder?: number
}

export async function createCategoryAttribute(categoryId: string, input: CreateAttributeInput) {
  const category = await prisma.category.findUnique({ where: { id: categoryId }, select: { id: true } })
  if (!category) throw new NotFoundError('Category not found.', 'CATEGORY_NOT_FOUND')

  const existing = await prisma.categoryAttribute.findUnique({
    where: { categoryId_key: { categoryId, key: input.key } },
    select: { id: true },
  })
  if (existing) throw new ConflictError(`Attribute key "${input.key}" already exists for this category.`, 'ATTRIBUTE_KEY_EXISTS')

  return prisma.categoryAttribute.create({
    data: {
      categoryId,
      name: input.name,
      nameAm: input.nameAm ?? null,
      key: input.key,
      type: input.type,
      options: input.options ? JSON.stringify(input.options) : Prisma.JsonNull,
      unit: input.unit ?? null,
      isRequired: input.isRequired ?? false,
      isFilterable: input.isFilterable ?? true,
      sortOrder: input.sortOrder ?? 0,
      isActive: true,
    },
    select: ATTRIBUTE_SELECT,
  })
}
