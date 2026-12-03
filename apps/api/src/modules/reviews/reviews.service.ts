// =============================================================
// Reviews Service
// Buyers can leave reviews on sellers after a completed order.
// Rating updates are kept consistent via aggregation queries.
// =============================================================

import { Prisma } from '@prisma/client'
import { prisma } from '@/prisma'
import { NotFoundError, ForbiddenError, BusinessError, ConflictError } from '@/shared/utils/errors'

// ── Local pagination helper ──────────────────────────────────

function paginate(params: { page?: number; limit?: number }) {
  const page  = Math.max(1,  params.page  ?? 1)
  const limit = Math.min(100, params.limit ?? 20)
  return { page, limit, skip: (page - 1) * limit, take: limit }
}

const REVIEW_SELECT = {
  id: true,
  rating: true,
  title: true,
  content: true,
  isVerifiedPurchase: true,
  createdAt: true,
  reviewer: { select: { id: true, firstName: true, lastName: true, avatarUrl: true } },
  listing: { select: { id: true, title: true, slug: true } },
  order: { select: { id: true, status: true } },
} satisfies Prisma.ReviewSelect

// ── Create review ─────────────────────────────────────────────

export async function createReview(reviewerId: string, input: {
  sellerId: string
  listingId?: string
  orderId?: string
  rating: number
  title?: string
  content?: string
}) {
  // Validate rating
  if (input.rating < 1 || input.rating > 5) {
    throw new BusinessError('Rating must be between 1 and 5.', 'INVALID_RATING')
  }

  // If orderId provided — verify the reviewer is the buyer and order is completed
  let isVerifiedPurchase = false
  if (input.orderId) {
    const order = await prisma.order.findUnique({
      where: { id: input.orderId },
      select: { buyerId: true, sellerId: true, status: true },
    })
    if (!order) throw new NotFoundError('Order not found.')
    if (order.buyerId !== reviewerId) throw new ForbiddenError('Only the buyer can review this order.')
    if (!['COMPLETED', 'DELIVERED'].includes(order.status)) {
      throw new BusinessError('You can only review completed orders.', 'ORDER_NOT_COMPLETED')
    }

    // Prevent duplicate review per order
    const existing = await prisma.review.findFirst({
      where: { reviewerId, orderId: input.orderId, isDeleted: false },
    })
    if (existing) throw new ConflictError('You have already reviewed this order.')

    isVerifiedPurchase = true
  }

  // Verify the seller profile exists
  const seller = await prisma.sellerProfile.findUnique({
    where: { id: input.sellerId },
    select: { id: true, userId: true },
  })
  if (!seller) throw new NotFoundError('Seller not found.')

  // Cannot review yourself
  if (seller.userId === reviewerId) throw new ForbiddenError('You cannot review yourself.')

  const review = await prisma.review.create({
    data: {
      reviewerId,
      sellerId: input.sellerId,
      listingId: input.listingId ?? null,
      orderId: input.orderId ?? null,
      rating: input.rating,
      title: input.title ?? null,
      content: input.content ?? null,
      isVerifiedPurchase,
    },
    select: REVIEW_SELECT,
  })

  // Update seller aggregate rating
  await recalcSellerRating(input.sellerId)

  return review
}

// ── List reviews for a seller ─────────────────────────────────

export async function listSellerReviews(
  sellerId: string,
  params: { page?: number; limit?: number },
) {
  const { skip, take, page } = paginate(params)

  const where: Prisma.ReviewWhereInput = { sellerId, isDeleted: false }

  const [total, data] = await prisma.$transaction([
    prisma.review.count({ where }),
    prisma.review.findMany({
      where,
      select: REVIEW_SELECT,
      orderBy: { createdAt: 'desc' },
      skip,
      take,
    }),
  ])

  return { data, pagination: { total, page, limit: take, totalPages: Math.ceil(total / take) } }
}

// ── Get review by order ───────────────────────────────────────

export async function getReviewForOrder(orderId: string, userId: string) {
  return prisma.review.findFirst({
    where: { orderId, reviewerId: userId, isDeleted: false },
    select: REVIEW_SELECT,
  })
}

// ── Delete review (owner or admin) ────────────────────────────

export async function deleteReview(reviewId: string, userId: string, isAdmin = false) {
  const review = await prisma.review.findUnique({
    where: { id: reviewId },
    select: { id: true, reviewerId: true, sellerId: true },
  })
  if (!review) throw new NotFoundError('Review not found.')
  if (!isAdmin && review.reviewerId !== userId) throw new ForbiddenError('You cannot delete this review.')

  await prisma.review.update({ where: { id: reviewId }, data: { isDeleted: true } })
  await recalcSellerRating(review.sellerId)
  return { deleted: true }
}

// ── Recalculate seller rating ─────────────────────────────────

async function recalcSellerRating(sellerId: string) {
  const agg = await prisma.review.aggregate({
    where: { sellerId, isDeleted: false },
    _avg: { rating: true },
    _count: { id: true },
  })

  await prisma.sellerProfile.update({
    where: { id: sellerId },
    data: {
      rating: agg._avg.rating ?? 0,
      totalReviews: agg._count.id,
    },
  })
}

// ── Admin: list all reviews ───────────────────────────────────

export async function adminListReviews(params: { page?: number; limit?: number }) {
  const { skip, take, page } = paginate(params)

  const [total, data] = await prisma.$transaction([
    prisma.review.count({ where: { isDeleted: false } }),
    prisma.review.findMany({
      where: { isDeleted: false },
      select: REVIEW_SELECT,
      orderBy: { createdAt: 'desc' },
      skip,
      take,
    }),
  ])

  return { data, pagination: { total, page, limit: take, totalPages: Math.ceil(total / take) } }
}
