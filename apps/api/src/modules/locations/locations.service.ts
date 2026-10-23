// =============================================================
// Locations Service
// Read-only. Locations are seeded — not user-created.
// Exposes the Ethiopian administrative hierarchy for dropdowns,
// listing creation, and search filtering.
// =============================================================

import { LocationLevel } from '@prisma/client'
import { prisma } from '@/prisma'
import { NotFoundError } from '@/shared/utils/errors'

// ── Shared select ─────────────────────────────────────────────

const LOCATION_SELECT = {
  id: true,
  name: true,
  nameAm: true,
  level: true,
  parentId: true,
  slug: true,
  latitude: true,
  longitude: true,
  isActive: true,
  sortOrder: true,
} as const

// ── Get all regions ───────────────────────────────────────────

export async function listRegions() {
  return prisma.location.findMany({
    where: { level: LocationLevel.REGION, isActive: true },
    select: LOCATION_SELECT,
    orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
  })
}

// ── Get single location ───────────────────────────────────────

export async function getLocation(id: string) {
  const location = await prisma.location.findFirst({
    where: { id, isActive: true },
    select: {
      ...LOCATION_SELECT,
      parent: { select: LOCATION_SELECT },
    },
  })
  if (!location) throw new NotFoundError('Location not found.', 'LOCATION_NOT_FOUND')
  return location
}

// ── Get children of a location ────────────────────────────────

export async function getLocationChildren(parentId: string) {
  // Verify parent exists
  const parent = await prisma.location.findFirst({
    where: { id: parentId, isActive: true },
    select: { id: true, level: true },
  })
  if (!parent) throw new NotFoundError('Location not found.', 'LOCATION_NOT_FOUND')

  return prisma.location.findMany({
    where: { parentId, isActive: true },
    select: LOCATION_SELECT,
    orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
  })
}

// ── Full location tree (regions → cities) ────────────────────
// Used to populate dropdowns. Returns regions with their
// immediate city-level children embedded.

export async function getLocationTree() {
  const regions = await prisma.location.findMany({
    where: { level: LocationLevel.REGION, isActive: true },
    select: {
      ...LOCATION_SELECT,
      children: {
        where: { isActive: true },
        select: {
          ...LOCATION_SELECT,
          children: {
            where: { isActive: true },
            select: LOCATION_SELECT,
            orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
          },
        },
        orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
      },
    },
    orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
  })
  return regions
}

// ── Search locations ──────────────────────────────────────────

export async function searchLocations(query: string, level?: LocationLevel) {
  if (!query || query.trim().length < 2) return []

  const q = query.trim()

  return prisma.location.findMany({
    where: {
      isActive: true,
      ...(level ? { level } : {}),
      OR: [
        { name: { contains: q, mode: 'insensitive' } },
        { nameAm: { contains: q, mode: 'insensitive' } },
        { slug: { contains: q.toLowerCase(), mode: 'insensitive' } },
      ],
    },
    select: {
      ...LOCATION_SELECT,
      parent: { select: { id: true, name: true, nameAm: true } },
    },
    orderBy: [{ level: 'asc' }, { name: 'asc' }],
    take: 20,
  })
}
