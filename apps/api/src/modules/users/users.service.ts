// =============================================================
// Users Service
// Profile management and address CRUD for authenticated users.
// =============================================================

import { AccountStatus } from '@prisma/client'
import { prisma } from '@/prisma'
import { hashPassword, verifyPassword } from '@/shared/utils/crypto'
import {
  NotFoundError,
  BusinessError,
} from '@/shared/utils/errors'
import { logger } from '@/shared/utils/logger'
import type { UpdateProfileInput, CreateAddressInput } from './users.types'

// ── User select shape (never return passwordHash) ─────────────

const USER_SELECT = {
  id: true,
  email: true,
  phone: true,
  firstName: true,
  lastName: true,
  avatarUrl: true,
  preferredLanguage: true,
  status: true,
  emailVerified: true,
  phoneVerified: true,
  createdAt: true,
  updatedAt: true,
  roles: { select: { role: true } },
} as const

// ── Get profile ───────────────────────────────────────────────

export async function getProfile(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: USER_SELECT,
  })
  if (!user) throw new NotFoundError('User not found.', 'USER_NOT_FOUND')
  return { ...user, roles: user.roles.map((r) => r.role) }
}

// ── Update profile ────────────────────────────────────────────

export async function updateProfile(userId: string, input: UpdateProfileInput) {
  const user = await prisma.user.update({
    where: { id: userId },
    data: {
      ...(input.firstName !== undefined && { firstName: input.firstName }),
      ...(input.lastName !== undefined && { lastName: input.lastName }),
      ...(input.avatarUrl !== undefined && { avatarUrl: input.avatarUrl }),
      ...(input.preferredLanguage !== undefined && {
        preferredLanguage: input.preferredLanguage,
      }),
    },
    select: USER_SELECT,
  })
  logger.info({ userId }, 'Profile updated')
  return { ...user, roles: user.roles.map((r) => r.role) }
}

// ── Change password ───────────────────────────────────────────

export async function changePassword(
  userId: string,
  currentPassword: string,
  newPassword: string,
): Promise<void> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { passwordHash: true },
  })
  if (!user) throw new NotFoundError('User not found.', 'USER_NOT_FOUND')

  const valid = await verifyPassword(currentPassword, user.passwordHash)
  if (!valid) {
    throw new BusinessError('Current password is incorrect.', 'INCORRECT_PASSWORD')
  }

  const newHash = await hashPassword(newPassword)
  await prisma.user.update({
    where: { id: userId },
    data: { passwordHash: newHash },
  })

  // Revoke all sessions after password change
  await prisma.session.updateMany({
    where: { userId },
    data: { isActive: false },
  })

  logger.info({ userId }, 'Password changed — all sessions revoked')
}

// ── Deactivate account ────────────────────────────────────────

export async function deactivateAccount(userId: string): Promise<void> {
  await prisma.$transaction([
    prisma.user.update({
      where: { id: userId },
      data: { status: AccountStatus.DEACTIVATED },
    }),
    prisma.session.updateMany({
      where: { userId },
      data: { isActive: false },
    }),
  ])
  logger.info({ userId }, 'Account deactivated')
}

// ── Addresses ─────────────────────────────────────────────────

const ADDRESS_INCLUDE = {
  location: {
    select: { id: true, name: true, nameAm: true, slug: true },
  },
} as const

export async function listAddresses(userId: string) {
  return prisma.address.findMany({
    where: { userId },
    include: ADDRESS_INCLUDE,
    orderBy: [{ isDefault: 'desc' }, { createdAt: 'asc' }],
  })
}

export async function createAddress(userId: string, input: CreateAddressInput) {
  // If marked as default, clear any existing default first
  if (input.isDefault) {
    await prisma.address.updateMany({
      where: { userId, isDefault: true },
      data: { isDefault: false },
    })
  }

  const count = await prisma.address.count({ where: { userId } })

  const address = await prisma.address.create({
    data: {
      userId,
      label:         input.label,
      recipientName: input.recipientName,
      phone:         input.phone,
      // Relational fields (web)
      locationId:    input.locationId    ?? null,
      streetAddress: input.streetAddress ?? null,
      latitude:      input.latitude      ?? null,
      longitude:     input.longitude     ?? null,
      // Flat fields (mobile)
      addressLine1:  input.addressLine1  ?? null,
      addressLine2:  input.addressLine2  ?? null,
      city:          input.city          ?? null,
      region:        input.region        ?? null,
      country:       input.country       ?? 'Ethiopia',
      // Auto-default if it's the first address
      isDefault: input.isDefault ?? count === 0,
    },
    include: ADDRESS_INCLUDE,
  })

  return address
}

export async function updateAddress(
  userId: string,
  addressId: string,
  input: Partial<CreateAddressInput>,
) {
  const existing = await prisma.address.findFirst({
    where: { id: addressId, userId },
    select: { id: true },
  })
  if (!existing) throw new NotFoundError('Address not found.', 'ADDRESS_NOT_FOUND')

  if (input.isDefault) {
    await prisma.address.updateMany({
      where: { userId, isDefault: true, id: { not: addressId } },
      data: { isDefault: false },
    })
  }

  return prisma.address.update({
    where: { id: addressId },
    data: {
      ...(input.label         !== undefined && { label:         input.label }),
      ...(input.recipientName !== undefined && { recipientName: input.recipientName }),
      ...(input.phone         !== undefined && { phone:         input.phone }),
      // Relational (web)
      ...(input.locationId    !== undefined && { locationId:    input.locationId }),
      ...(input.streetAddress !== undefined && { streetAddress: input.streetAddress }),
      ...(input.latitude      !== undefined && { latitude:      input.latitude }),
      ...(input.longitude     !== undefined && { longitude:     input.longitude }),
      // Flat (mobile)
      ...(input.addressLine1  !== undefined && { addressLine1:  input.addressLine1 }),
      ...(input.addressLine2  !== undefined && { addressLine2:  input.addressLine2 }),
      ...(input.city          !== undefined && { city:          input.city }),
      ...(input.region        !== undefined && { region:        input.region }),
      ...(input.country       !== undefined && { country:       input.country }),
      ...(input.isDefault     !== undefined && { isDefault:     input.isDefault }),
    },
    include: ADDRESS_INCLUDE,
  })
}

export async function deleteAddress(userId: string, addressId: string): Promise<void> {
  const existing = await prisma.address.findFirst({
    where: { id: addressId, userId },
    select: { id: true, isDefault: true },
  })
  if (!existing) throw new NotFoundError('Address not found.', 'ADDRESS_NOT_FOUND')

  await prisma.address.delete({ where: { id: addressId } })

  // If deleted was default, promote the oldest remaining address
  if (existing.isDefault) {
    const next = await prisma.address.findFirst({
      where: { userId },
      orderBy: { createdAt: 'asc' },
      select: { id: true },
    })
    if (next) {
      await prisma.address.update({
        where: { id: next.id },
        data: { isDefault: true },
      })
    }
  }
}

export async function setDefaultAddress(
  userId: string,
  addressId: string,
): Promise<void> {
  const existing = await prisma.address.findFirst({
    where: { id: addressId, userId },
    select: { id: true },
  })
  if (!existing) throw new NotFoundError('Address not found.', 'ADDRESS_NOT_FOUND')

  await prisma.$transaction([
    prisma.address.updateMany({
      where: { userId },
      data: { isDefault: false },
    }),
    prisma.address.update({
      where: { id: addressId },
      data: { isDefault: true },
    }),
  ])
}

// ── Public user profile (for viewing a seller, etc.) ──────────

export async function getPublicProfile(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId, status: AccountStatus.ACTIVE },
    select: {
      id: true,
      firstName: true,
      lastName: true,
      avatarUrl: true,
      createdAt: true,
    },
  })
  if (!user) throw new NotFoundError('User not found.', 'USER_NOT_FOUND')
  return user
}
