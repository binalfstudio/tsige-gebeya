// =============================================================
// Orders Service
// Handles order lifecycle: creation, status transitions,
// buyer/seller views, and seller notifications.
// =============================================================

import { OrderStatus, NotificationType, Prisma } from '@prisma/client'
import { prisma } from '@/prisma'
import {
  NotFoundError,
  ForbiddenError,
  BusinessError,
} from '@/shared/utils/errors'
import { createNotification } from '@/modules/notifications/notifications.service'
import { startConversation } from '@/modules/messages/messages.service'
import { logger } from '@/shared/utils/logger'
import type { CreateOrderInput, UpdateOrderStatusInput, OrderQueryParams } from './orders.types'
import { ORDER_TRANSITIONS } from './orders.types'

// ── Local pagination helper (parsePagination expects a Request) ──

function paginate(params: { page?: number; limit?: number }) {
  const page  = Math.max(1,  params.page  ?? 1)
  const limit = Math.min(100, params.limit ?? 20)
  return { page, limit, skip: (page - 1) * limit, take: limit }
}

// ── Shared select ─────────────────────────────────────────────

const ORDER_SELECT = {
  id: true,
  status: true,
  totalAmount: true,
  currency: true,
  notes: true,
  completedAt: true,
  cancelledAt: true,
  cancellationReason: true,
  createdAt: true,
  updatedAt: true,
  listing: {
    select: {
      id: true,
      title: true,
      slug: true,
      price: true,
      currency: true,
      images: {
        select: { url: true, isPrimary: true },
        orderBy: { isPrimary: 'desc' as const },
        take: 1,
      },
    },
  },
  buyer: {
    select: { id: true, firstName: true, lastName: true, email: true, phone: true, avatarUrl: true },
  },
  seller: {
    select: { id: true, firstName: true, lastName: true, email: true, phone: true, avatarUrl: true },
  },
  deliveryAddress: {
    select: {
      id: true, label: true, recipientName: true, phone: true,
      streetAddress: true,
      location: { select: { id: true, name: true, nameAm: true } },
    },
  },
  payment: {
    select: {
      id: true, provider: true, status: true, amount: true,
      checkoutUrl: true, verifiedAt: true, providerTransactionId: true,
      providerReference: true, failureReason: true,
    },
  },
} satisfies Prisma.OrderSelect

// ── Create order ─────────────────────────────────────────────

export async function createOrder(buyerId: string, input: CreateOrderInput) {
  const listing = await prisma.listing.findUnique({
    where: { id: input.listingId },
    select: { id: true, title: true, status: true, price: true, currency: true, sellerId: true },
  })

  if (!listing) throw new NotFoundError('Listing not found.')
  if (listing.status !== 'ACTIVE') throw new BusinessError('This listing is not available for purchase.', 'LISTING_NOT_AVAILABLE')
  if (listing.sellerId === buyerId) throw new BusinessError('You cannot buy your own listing.', 'CANNOT_BUY_OWN')

  // Check for an existing pending order for this listing by this buyer
  const existing = await prisma.order.findFirst({
    where: { buyerId, listingId: input.listingId, status: { in: ['PENDING', 'CONFIRMED', 'PROCESSING'] } },
    select: { id: true },
  })
  if (existing) throw new BusinessError('You already have an active order for this listing.', 'ORDER_ALREADY_EXISTS')

  const newOrder = await prisma.order.create({
    data: {
      buyerId,
      sellerId: listing.sellerId,
      listingId: listing.id,
      totalAmount: listing.price,
      currency: listing.currency,
      deliveryAddressId: input.deliveryAddressId ?? null,
      notes: input.notes ?? null,
    },
    select: ORDER_SELECT,
  })

  // Connect buyer & seller immediately upon order placement
  try {
    const orderNum = newOrder.id.slice(-6).toUpperCase()
    const listingTitle = newOrder.listing?.title ?? listing.title
    const conv = await startConversation(
      buyerId,
      {
        recipientId: listing.sellerId,
        listingId: listing.id,
        message: `🛒 Hi! I have placed Order #${orderNum} for "${listingTitle}". Total: ${newOrder.totalAmount} ${newOrder.currency}.`,
      },
    )

    // Send notifications to both seller and buyer
    await createNotification(
      listing.sellerId,
      NotificationType.ORDER_CREATED,
      'New Order Received! 🛒',
      `Order #${orderNum} for "${listingTitle}" was placed by buyer. You are now connected in chat.`,
      { orderId: newOrder.id, conversationId: conv.id },
    )

    await createNotification(
      buyerId,
      NotificationType.ORDER_CREATED,
      'Order Placed Successfully! 🛒',
      `Your order #${orderNum} for "${listingTitle}" has been placed. You can chat with the seller anytime.`,
      { orderId: newOrder.id, conversationId: conv.id },
    )
  } catch (err) {
    logger.error({ err }, 'Failed to connect buyer/seller on order creation')
  }

  return newOrder
}

// ── Get single order ──────────────────────────────────────────

export async function getOrder(orderId: string, userId: string) {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    select: { ...ORDER_SELECT, buyerId: true, sellerId: true },
  })

  if (!order) throw new NotFoundError('Order not found.')
  if (order.buyerId !== userId && order.sellerId !== userId) {
    throw new ForbiddenError('You do not have access to this order.')
  }

  // Find existing conversation connecting buyer and seller for this listing
  const conv = await prisma.conversation.findFirst({
    where: {
      listingId: order.listing?.id,
      participants: { every: { userId: { in: [order.buyerId, order.sellerId] } } },
    },
    select: { id: true },
  })

  return {
    ...order,
    conversationId: conv?.id ?? null,
  }
}

// ── List orders (buyer or seller) ────────────────────────────

export async function listOrders(userId: string, params: OrderQueryParams) {
  const { skip, take, page } = paginate(params)
  const role = params.role ?? 'buyer'

  const where: Prisma.OrderWhereInput = {
    ...(role === 'buyer' ? { buyerId: userId } : { sellerId: userId }),
    ...(params.status ? { status: params.status } : {}),
  }

  const [total, data] = await prisma.$transaction([
    prisma.order.count({ where }),
    prisma.order.findMany({
      where,
      select: ORDER_SELECT,
      orderBy: { createdAt: 'desc' },
      skip,
      take,
    }),
  ])

  return {
    data,
    pagination: { total, page, limit: take, totalPages: Math.ceil(total / take) },
  }
}

// ── Update order status ───────────────────────────────────────

export async function updateOrderStatus(
  orderId: string,
  userId: string,
  input: UpdateOrderStatusInput,
) {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    select: {
      id: true,
      status: true,
      buyerId: true,
      sellerId: true,
      listingId: true,
      listing: { select: { id: true, title: true } },
    },
  })

  if (!order) throw new NotFoundError('Order not found.')
  if (order.buyerId !== userId && order.sellerId !== userId) {
    throw new ForbiddenError('You do not have access to this order.')
  }

  const newStatus = input.status
  const allowed = ORDER_TRANSITIONS[order.status] ?? []
  if (!allowed.includes(newStatus)) {
    throw new BusinessError(
      `Cannot transition order from ${order.status} to ${newStatus}.`,
      'INVALID_STATUS_TRANSITION',
    )
  }

  // Role-based guards
  const isBuyer  = order.buyerId  === userId
  const isSeller = order.sellerId === userId

  const sellerOnly: OrderStatus[] = ['CONFIRMED', 'PROCESSING', 'SHIPPED']
  const buyerOnly:  OrderStatus[] = ['COMPLETED', 'DISPUTED']
  const either:     OrderStatus[] = ['CANCELLED']

  if (sellerOnly.includes(newStatus) && !isSeller) throw new ForbiddenError('Only the seller can set this status.')
  if (buyerOnly.includes(newStatus)  && !isBuyer)  throw new ForbiddenError('Only the buyer can set this status.')
  if (!either.includes(newStatus) && !sellerOnly.includes(newStatus) && !buyerOnly.includes(newStatus)) {
    // DELIVERED only by seller
    if (newStatus === 'DELIVERED' && !isSeller) throw new ForbiddenError('Only the seller can mark as delivered.')
  }

  const now = new Date()
  const updatedOrder = await prisma.order.update({
    where: { id: orderId },
    data: {
      status: newStatus,
      ...(newStatus === 'COMPLETED'  ? { completedAt: now } : {}),
      ...(newStatus === 'CANCELLED'  ? { cancelledAt: now, cancellationReason: input.reason ?? null } : {}),
    },
    select: ORDER_SELECT,
  })

  // ── Connect buyer & seller and send notifications on completion or status change ──
  try {
    const orderNum = updatedOrder.id.slice(-6).toUpperCase()
    const listingTitle = updatedOrder.listing?.title ?? order.listing?.title ?? 'Item'

    if (newStatus === 'COMPLETED' || newStatus === 'DELIVERED') {
      const senderId = isBuyer ? order.buyerId : order.sellerId
      const recipientId = isBuyer ? order.sellerId : order.buyerId

      // Connect seller and buyer with an automated completion message
      const conv = await startConversation(
        senderId,
        {
          recipientId,
          listingId: order.listingId,
          message: `🎉 Order #${orderNum} for "${listingTitle}" is finished (${newStatus})! Buyer and seller are connected. Thank you for your business.`,
        },
      )

      // Send in-app notification to buyer
      await createNotification(
        order.buyerId,
        NotificationType.ORDER_STATUS_CHANGED,
        'Order Finished & Completed! 🎉',
        `Your order #${orderNum} for "${listingTitle}" is finished. You and the seller are connected in messages.`,
        { orderId: updatedOrder.id, conversationId: conv.id, status: newStatus },
      )

      // Send in-app notification to seller
      await createNotification(
        order.sellerId,
        NotificationType.ORDER_STATUS_CHANGED,
        'Order Finished & Completed! 🎉',
        `Order #${orderNum} for "${listingTitle}" has been completed! You and the buyer are connected in messages.`,
        { orderId: updatedOrder.id, conversationId: conv.id, status: newStatus },
      )
    } else {
      // General status notification to the other party
      const notifyTarget = isBuyer ? order.sellerId : order.buyerId
      await createNotification(
        notifyTarget,
        NotificationType.ORDER_STATUS_CHANGED,
        `Order ${newStatus} 📦`,
        `Order #${orderNum} for "${listingTitle}" has been updated to ${newStatus}.`,
        { orderId: updatedOrder.id, status: newStatus },
      )
    }
  } catch (err) {
    logger.error({ err }, 'Failed to send notification or connect users on order status update')
  }

  return updatedOrder
}

// ── Cancel order ─────────────────────────────────────────────

export async function cancelOrder(orderId: string, userId: string, reason?: string) {
  return updateOrderStatus(orderId, userId, { status: 'CANCELLED', reason })
}

// ── Admin: list all orders ────────────────────────────────────

export async function adminListOrders(params: OrderQueryParams) {
  const { skip, take, page } = paginate(params)

  const where: Prisma.OrderWhereInput = {
    ...(params.status ? { status: params.status } : {}),
  }

  const [total, data] = await prisma.$transaction([
    prisma.order.count({ where }),
    prisma.order.findMany({
      where,
      select: ORDER_SELECT,
      orderBy: { createdAt: 'desc' },
      skip,
      take,
    }),
  ])

  return {
    data,
    pagination: { total, page, limit: take, totalPages: Math.ceil(total / take) },
  }
}

// ── Admin stats ───────────────────────────────────────────────

export async function getOrderStats() {
  const [total, byStatus] = await prisma.$transaction([
    prisma.order.count(),
    prisma.order.groupBy({ by: ['status'], _count: { _all: true }, orderBy: { status: 'asc' } }),
  ])

  return {
    total,
    byStatus: byStatus.reduce<Record<string, number>>((acc, s) => {
      acc[s.status] = (s._count as { _all: number })._all
      return acc
    }, {}),
  }
}

// ── Payment Receipt Screenshot Upload & Verification ─────────

export async function uploadReceipt(
  orderId: string,
  buyerId: string,
  receiptUrl: string,
  transactionRef?: string,
) {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    select: {
      id: true,
      buyerId: true,
      sellerId: true,
      totalAmount: true,
      currency: true,
      listingId: true,
      listing: { select: { title: true } },
    },
  })

  if (!order) throw new NotFoundError('Order not found.')
  if (order.buyerId !== buyerId) throw new ForbiddenError('Only the buyer can upload payment receipt.')

  await prisma.payment.upsert({
    where: { orderId },
    create: {
      orderId,
      provider: 'MANUAL',
      status: 'PROCESSING',
      amount: order.totalAmount,
      currency: order.currency,
      providerReference: receiptUrl,
      providerTransactionId: transactionRef ?? null,
      failureReason: null,
    },
    update: {
      provider: 'MANUAL',
      status: 'PROCESSING',
      providerReference: receiptUrl,
      providerTransactionId: transactionRef ?? null,
      failureReason: null,
    },
  })

  // Notify seller that payment receipt screenshot was uploaded
  try {
    const orderNum = order.id.slice(-6).toUpperCase()
    await createNotification(
      order.sellerId,
      NotificationType.PAYMENT_RECEIVED,
      'Payment Screenshot Uploaded! 📸',
      `Buyer uploaded payment proof for Order #${orderNum} ("${order.listing.title}"). Tap to review and verify.`,
      { orderId, receiptUrl },
    )
  } catch (err) {
    logger.error({ err }, 'Failed to send receipt notification to seller')
  }

  return getOrder(orderId, buyerId)
}

export async function verifyReceipt(orderId: string, sellerId: string) {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    select: {
      id: true,
      buyerId: true,
      sellerId: true,
      status: true,
      listing: { select: { title: true } },
    },
  })

  if (!order) throw new NotFoundError('Order not found.')
  if (order.sellerId !== sellerId) throw new ForbiddenError('Only the seller can verify payment.')

  const now = new Date()

  await prisma.payment.updateMany({
    where: { orderId },
    data: {
      status: 'COMPLETED',
      verifiedAt: now,
      failureReason: null,
    },
  })

  // Move order from PENDING to CONFIRMED
  if (order.status === 'PENDING') {
    await prisma.order.update({
      where: { id: orderId },
      data: { status: 'CONFIRMED' },
    })
  }

  // Notify buyer that payment is confirmed
  try {
    const orderNum = order.id.slice(-6).toUpperCase()
    await createNotification(
      order.buyerId,
      NotificationType.PAYMENT_RECEIVED,
      'Payment Verified! ✅',
      `Seller verified your payment receipt for Order #${orderNum} ("${order.listing.title}"). Your order is confirmed!`,
      { orderId },
    )
  } catch (err) {
    logger.error({ err }, 'Failed to send payment verified notification to buyer')
  }

  return getOrder(orderId, sellerId)
}

export async function rejectReceipt(orderId: string, sellerId: string, reason?: string) {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    select: {
      id: true,
      buyerId: true,
      sellerId: true,
      listing: { select: { title: true } },
    },
  })

  if (!order) throw new NotFoundError('Order not found.')
  if (order.sellerId !== sellerId) throw new ForbiddenError('Only the seller can reject payment.')

  await prisma.payment.updateMany({
    where: { orderId },
    data: {
      status: 'FAILED',
      failureReason: reason ?? 'Seller could not verify payment receipt screenshot.',
    },
  })

  // Notify buyer that receipt was rejected
  try {
    const orderNum = order.id.slice(-6).toUpperCase()
    await createNotification(
      order.buyerId,
      NotificationType.PAYMENT_RECEIVED,
      'Payment Receipt Issue ⚠️',
      `Seller requested a clearer payment proof for Order #${orderNum}: ${reason ?? 'Please re-upload a valid payment screenshot.'}`,
      { orderId, reason },
    )
  } catch (err) {
    logger.error({ err }, 'Failed to send payment rejected notification to buyer')
  }

  return getOrder(orderId, sellerId)
}
