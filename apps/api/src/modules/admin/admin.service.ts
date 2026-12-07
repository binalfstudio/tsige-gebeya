// =============================================================
// Admin Service — platform-wide stats and management
// =============================================================

import { prisma } from '@/prisma'
import { NotFoundError } from '@/shared/utils/errors'
import { AccountStatus, ListingStatus, OrderStatus, Prisma, SellerVerificationStatus } from '@prisma/client'

// ── Local pagination helper ──────────────────────────────────

function paginate(params: { page?: number; limit?: number }) {
  const page  = Math.max(1,  params.page  ?? 1)
  const limit = Math.min(100, params.limit ?? 20)
  return { page, limit, skip: (page - 1) * limit, take: limit }
}

// ── Dashboard overview stats ──────────────────────────────────

export async function getAdminStats() {
  const [
    totalUsers,
    totalListings,
    totalOrders,
    totalRevenue,
    newUsersToday,
    newListingsToday,
    pendingListings,
    activeListings,
    listingsByCategory,
    ordersByStatus,
    recentOrders,
  ] = await prisma.$transaction([
    prisma.user.count(),
    prisma.listing.count({ where: { status: { not: 'DELETED' } } }),
    prisma.order.count(),
    prisma.payment.aggregate({ where: { status: 'COMPLETED' }, _sum: { amount: true } }),
    prisma.user.count({ where: { createdAt: { gte: new Date(new Date().setHours(0,0,0,0)) } } }),
    prisma.listing.count({ where: { createdAt: { gte: new Date(new Date().setHours(0,0,0,0)) } } }),
    prisma.listing.count({ where: { status: 'PENDING_REVIEW' } }),
    prisma.listing.count({ where: { status: 'ACTIVE' } }),
    prisma.listing.groupBy({
      by: ['categoryId'],
      _count: { _all: true },
      orderBy: { _count: { id: 'desc' } },
      take: 5,
    }),
    prisma.order.groupBy({ by: ['status'], _count: { _all: true }, orderBy: { status: 'asc' } }),
    prisma.order.findMany({
      take: 5,
      orderBy: { createdAt: 'desc' },
      select: {
        id: true, status: true, totalAmount: true, currency: true, createdAt: true,
        buyer: { select: { firstName: true, lastName: true } },
        listing: { select: { title: true } },
      },
    }),
  ])

  // Resolve category names
  const catIds = listingsByCategory.map(r => r.categoryId)
  const cats = await prisma.category.findMany({ where: { id: { in: catIds } }, select: { id: true, name: true } })
  const catMap = Object.fromEntries(cats.map(c => [c.id, c.name]))

  return {
    users:    { total: totalUsers,    newToday: newUsersToday },
    listings: { total: totalListings, newToday: newListingsToday, pending: pendingListings, active: activeListings },
    orders:   { total: totalOrders,   byStatus: Object.fromEntries(ordersByStatus.map(s => [s.status, (s._count as { _all: number })._all])) },
    revenue:  { total: Number(totalRevenue._sum.amount ?? 0) },
    topCategories: listingsByCategory.map(r => ({ name: catMap[r.categoryId] ?? r.categoryId, count: (r._count as { _all: number })._all })),
    recentOrders,
  }
}

// ── Listings management ───────────────────────────────────────

export async function adminListListings(params: {
  page?: number; limit?: number; status?: string; search?: string
}) {
  const { skip, take, page } = paginate(params)

  const where: Prisma.ListingWhereInput = {
    ...(params.status ? { status: params.status as ListingStatus } : {}),
    ...(params.search ? {
      OR: [
        { title: { contains: params.search, mode: 'insensitive' as const } },
        { description: { contains: params.search, mode: 'insensitive' as const } },
      ],
    } : {}),
  }

  const [total, data] = await prisma.$transaction([
    prisma.listing.count({ where }),
    prisma.listing.findMany({
      where,
      select: {
        id: true, title: true, description: true, status: true, price: true, currency: true,
        createdAt: true, publishedAt: true, views: true, slug: true,
        category: { select: { name: true } },
        location: { select: { name: true } },
        seller: { select: { id: true, firstName: true, lastName: true, email: true } },
        images: { select: { url: true, isPrimary: true }, take: 3, orderBy: { isPrimary: 'desc' } },
      },
      orderBy: { createdAt: 'desc' },
      skip, take,
    }),
  ])

  return { data, pagination: { total, page, limit: take, totalPages: Math.ceil(total / take) } }
}

export async function adminUpdateListingStatus(
  listingId: string,
  status: ListingStatus,
  moderatorId?: string,
  reason?: string,
) {
  const listing = await prisma.listing.findUnique({
    where: { id: listingId },
    select: { id: true, sellerId: true, title: true, publishedAt: true },
  })
  if (!listing) throw new NotFoundError('Listing not found.')

  const now = new Date()
  const expiresAt = new Date(now)
  expiresAt.setDate(expiresAt.getDate() + 60)

  const updated = await prisma.listing.update({
    where: { id: listingId },
    data: {
      status,
      ...(status === 'ACTIVE'
        ? { publishedAt: listing.publishedAt ?? now, expiresAt }
        : {}),
    },
    select: { id: true, status: true, title: true },
  })

  if (moderatorId) {
    const actionMap: Record<string, 'LISTING_APPROVED' | 'LISTING_REJECTED' | 'LISTING_REMOVED'> = {
      ACTIVE: 'LISTING_APPROVED',
      REJECTED: 'LISTING_REJECTED',
      DELETED: 'LISTING_REMOVED',
    }
    const actionType = actionMap[status]
    if (actionType) {
      await prisma.moderationAction.create({
        data: {
          moderatorId,
          actionType,
          targetListingId: listingId,
          targetUserId: listing.sellerId,
          reason: reason ?? 'Admin verification decision',
        },
      }).catch(() => {})
    }
  }

  if (status === 'ACTIVE' || status === 'REJECTED') {
    await prisma.notification.create({
      data: {
        userId: listing.sellerId,
        type: status === 'ACTIVE' ? 'LISTING_APPROVED' : 'LISTING_REJECTED',
        title: status === 'ACTIVE' ? 'Product Approved!' : 'Product Not Approved',
        body:
          status === 'ACTIVE'
            ? `"${listing.title}" has been verified by admin and is now live in the marketplace.`
            : reason
              ? `"${listing.title}" was not approved: ${reason}`
              : `"${listing.title}" was not approved by admin. Please review and update it.`,
        data: { listingId: listing.id },
      },
    }).catch(() => {})
  }

  return updated
}

// ── Users management ──────────────────────────────────────────

export async function adminListUsers(params: {
  page?: number; limit?: number; search?: string; status?: string
}) {
  const { skip, take, page } = paginate(params)

  const where: Prisma.UserWhereInput = {
    ...(params.status ? { status: params.status as AccountStatus } : {}),
    ...(params.search ? {
      OR: [
        { firstName: { contains: params.search, mode: 'insensitive' as const } },
        { lastName:  { contains: params.search, mode: 'insensitive' as const } },
        { email:     { contains: params.search, mode: 'insensitive' as const } },
      ],
    } : {}),
  }

  const [total, data] = await prisma.$transaction([
    prisma.user.count({ where }),
    prisma.user.findMany({
      where,
      select: {
        id: true, firstName: true, lastName: true, email: true, phone: true,
        status: true, emailVerified: true, createdAt: true, lastLoginAt: true,
        roles: { select: { role: true } },
        sellerProfile: { select: { id: true, businessName: true, isVerified: true, totalListings: true } },
      },
      orderBy: { createdAt: 'desc' },
      skip, take,
    }),
  ])

  return { data, pagination: { total, page, limit: take, totalPages: Math.ceil(total / take) } }
}

export async function adminUpdateUserStatus(userId: string, status: AccountStatus) {
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { id: true } })
  if (!user) throw new NotFoundError('User not found.')
  return prisma.user.update({
    where: { id: userId },
    data: { status },
    select: { id: true, status: true, firstName: true, lastName: true },
  })
}

// ── Orders management ─────────────────────────────────────────

export async function adminListOrders(params: {
  page?: number; limit?: number; status?: string; search?: string
}) {
  const { skip, take, page } = paginate(params)

  const where: Prisma.OrderWhereInput = {
    ...(params.status ? { status: params.status as OrderStatus } : {}),
    ...(params.search ? {
      OR: [
        { id: { contains: params.search, mode: 'insensitive' as const } },
        { listing: { title: { contains: params.search, mode: 'insensitive' as const } } },
        { buyer: { firstName: { contains: params.search, mode: 'insensitive' as const } } },
        { buyer: { lastName: { contains: params.search, mode: 'insensitive' as const } } },
        { seller: { firstName: { contains: params.search, mode: 'insensitive' as const } } },
        { seller: { lastName: { contains: params.search, mode: 'insensitive' as const } } },
      ],
    } : {}),
  }

  const [total, data] = await prisma.$transaction([
    prisma.order.count({ where }),
    prisma.order.findMany({
      where,
      select: {
        id: true,
        status: true,
        totalAmount: true,
        currency: true,
        notes: true,
        createdAt: true,
        completedAt: true,
        cancelledAt: true,
        buyer: { select: { id: true, firstName: true, lastName: true, email: true, phone: true } },
        seller: { select: { id: true, firstName: true, lastName: true, email: true, phone: true } },
        listing: {
          select: {
            id: true,
            title: true,
            slug: true,
            images: { select: { url: true }, take: 1, orderBy: { isPrimary: 'desc' } },
          },
        },
        payment: {
          select: { id: true, provider: true, status: true, amount: true, currency: true },
        },
      },
      orderBy: { createdAt: 'desc' },
      skip, take,
    }),
  ])

  return { data, pagination: { total, page, limit: take, totalPages: Math.ceil(total / take) } }
}

export async function adminUpdateOrderStatus(orderId: string, status: OrderStatus) {
  const order = await prisma.order.findUnique({ where: { id: orderId }, select: { id: true } })
  if (!order) throw new NotFoundError('Order not found.')
  return prisma.order.update({
    where: { id: orderId },
    data: {
      status,
      ...(status === 'COMPLETED' ? { completedAt: new Date() } : {}),
      ...(status === 'CANCELLED' ? { cancelledAt: new Date() } : {}),
    },
    select: { id: true, status: true },
  })
}

// ── Seller verification ───────────────────────────────────────

export async function adminVerifySeller(sellerId: string, isVerified: boolean) {
  const profile = await prisma.sellerProfile.findFirst({
    where: { OR: [{ id: sellerId }, { userId: sellerId }] },
    select: { id: true, userId: true },
  })
  if (!profile) throw new NotFoundError('Seller profile not found.')

  const status: SellerVerificationStatus = isVerified ? 'VERIFIED' : 'REJECTED'
  return prisma.sellerProfile.update({
    where: { id: profile.id },
    data: {
      isVerified,
      verificationStatus: status,
    },
    select: { id: true, isVerified: true, verificationStatus: true, businessName: true },
  })
}

// ── Categories management ─────────────────────────────────────

export async function adminListCategories() {
  const categories = await prisma.category.findMany({
    include: {
      _count: { select: { listings: true, children: true } },
      parent: { select: { id: true, name: true } },
      children: {
        include: {
          _count: { select: { listings: true } },
        },
      },
    },
    orderBy: { sortOrder: 'asc' },
  })
  return categories
}

export async function adminGetAIUsage() {
  const [
    totalRequests,
    successRequests,
    failedRequests,
    requestsByType,
    tokenAggregate,
    recentRequests,
  ] = await prisma.$transaction([
    prisma.aIRequest.count(),
    prisma.aIRequest.count({ where: { success: true } }),
    prisma.aIRequest.count({ where: { success: false } }),
    prisma.aIRequest.groupBy({
      by: ['type'],
      _count: { _all: true },
      orderBy: { type: 'asc' },
    }),
    prisma.aIRequest.aggregate({
      _sum: { totalTokens: true },
      _avg: { durationMs: true },
    }),
    prisma.aIRequest.findMany({
      take: 10,
      orderBy: { createdAt: 'desc' },
      include: {
        user: { select: { id: true, firstName: true, lastName: true, email: true } },
        generation: { select: { rawInput: true } },
      },
    }),
  ])

  return {
    totalRequests,
    successRequests,
    failedRequests,
    successRate: totalRequests > 0 ? Math.round((successRequests / totalRequests) * 100) : 100,
    totalTokens: tokenAggregate._sum.totalTokens ?? 0,
    avgDurationMs: Math.round(tokenAggregate._avg.durationMs ?? 0),
    byType: Object.fromEntries(requestsByType.map((r) => [r.type, (r._count as { _all: number })._all])),
    recentRequests: recentRequests.map((r) => ({
      id: r.id,
      type: r.type,
      provider: r.provider,
      totalTokens: r.totalTokens,
      durationMs: r.durationMs,
      success: r.success,
      errorMessage: r.errorMessage,
      createdAt: r.createdAt,
      user: r.user,
      rawInput: r.generation?.rawInput ?? null,
    })),
  }
}

export async function adminCreateCategory(data: {
  name: string
  nameAm?: string
  slug: string
  description?: string
  iconUrl?: string
  parentId?: string
  sortOrder?: number
}) {
  return prisma.category.create({
    data: {
      name: data.name,
      nameAm: data.nameAm,
      slug: data.slug,
      description: data.description,
      iconUrl: data.iconUrl,
      parentId: data.parentId || null,
      sortOrder: data.sortOrder ?? 0,
    },
  })
}
