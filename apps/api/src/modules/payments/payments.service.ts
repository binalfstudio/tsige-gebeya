// =============================================================
// Payments Service — Chapa Integration
// Initiates, verifies, and handles webhooks for Chapa payments.
// Chapa docs: https://developer.chapa.co/docs
// =============================================================

import crypto from 'crypto'
import { prisma } from '@/prisma'
import { config } from '@/config'
import { NotFoundError, ForbiddenError, BusinessError } from '@/shared/utils/errors'
import { logger } from '@/shared/utils/logger'

const CHAPA_BASE = 'https://api.chapa.co/v1'

// ── Chapa API helper (uses built-in fetch) ────────────────────

function getChapaKey(): string {
  return (config as Record<string, unknown>).CHAPA_SECRET_KEY as string | undefined
    ?? process.env.CHAPA_SECRET_KEY ?? ''
}

async function chapaRequest(
  path: string,
  init: { method?: 'GET' | 'POST'; body?: Record<string, unknown> } = {},
): Promise<Record<string, unknown>> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 15_000)

  try {
    const headers: Record<string, string> = {
      Authorization: `Bearer ${getChapaKey()}`,
    }
    if (init.body !== undefined) {
      headers['Content-Type'] = 'application/json'
    }

    const resp = await fetch(`${CHAPA_BASE}${path}`, {
      method: init.method ?? 'GET',
      headers,
      body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
      signal: controller.signal,
    })
    if (!resp.ok) {
      const text = await resp.text().catch(() => '')
      throw new Error(`Chapa API ${resp.status}: ${text}`)
    }
    return await (resp.json() as Promise<Record<string, unknown>>)
  } finally {
    clearTimeout(timer)
  }
}

async function chapaPost(path: string, body: Record<string, unknown>): Promise<Record<string, unknown>> {
  return chapaRequest(path, { method: 'POST', body })
}

async function chapaGet(path: string): Promise<Record<string, unknown>> {
  return chapaRequest(path, { method: 'GET' })
}

// ── Initiate Chapa payment for an order ──────────────────────

export async function initiatePayment(orderId: string, userId: string) {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    select: {
      id: true,
      buyerId: true,
      totalAmount: true,
      currency: true,
      status: true,
      payment: { select: { id: true, status: true, checkoutUrl: true } },
      buyer: { select: { firstName: true, lastName: true, email: true, phone: true } },
      listing: { select: { title: true } },
    },
  })

  if (!order) throw new NotFoundError('Order not found.')
  if (order.buyerId !== userId) throw new ForbiddenError('Only the buyer can initiate payment.')
  if (!['PENDING', 'CONFIRMED'].includes(order.status)) {
    throw new BusinessError('This order is not in a payable state.', 'ORDER_NOT_PAYABLE')
  }

  // Return existing checkout URL if already initiated
  if (order.payment?.status === 'PENDING' && order.payment.checkoutUrl) {
    return { checkoutUrl: order.payment.checkoutUrl, paymentId: order.payment.id }
  }

  const txRef = `TSIGE-${orderId}-${Date.now()}`
  const returnUrl = `${process.env.WEB_URL ?? 'http://localhost:5173'}/dashboard/orders/${orderId}?payment=callback`
  const webhookUrl = `${process.env.API_URL ?? 'http://localhost:4000'}/api/v1/payments/webhook`

  let checkoutUrl: string | null = null

  try {
    const chapaResp = await chapaPost('/transaction/initialize', {
      amount:          order.totalAmount.toString(),
      currency:        order.currency === 'ETB' ? 'ETB' : 'USD',
      email:           order.buyer.email ?? `${userId}@tsige.gebeya`,
      first_name:      order.buyer.firstName,
      last_name:       order.buyer.lastName,
      phone_number:    order.buyer.phone ?? '',
      tx_ref:          txRef,
      return_url:      returnUrl,
      callback_url:    webhookUrl,
      customization: {
        title: 'Tsige Gebeya',
        description: `Payment for: ${order.listing.title}`,
        logo: `${process.env.WEB_URL ?? 'http://localhost:5173'}/brand/tsige-gebeya-logo.png`,
      },
    })

    const chapaData = chapaResp.data as Record<string, unknown> | undefined
    checkoutUrl = (chapaData?.checkout_url ?? chapaResp.checkout_url) as string | null
  } catch (err) {
    // If Chapa secret key is not configured (dev environment), generate a test URL
    logger.warn({ err }, 'Chapa API unavailable — using mock checkout URL for dev')
    checkoutUrl = `${process.env.WEB_URL ?? 'http://localhost:5173'}/dashboard/orders/${orderId}?payment=mock&tx_ref=${txRef}`
  }

  // Upsert payment record
  const payment = await prisma.payment.upsert({
    where: { orderId },
    create: {
      orderId,
      provider: 'CHAPA',
      status: 'PENDING',
      amount: order.totalAmount,
      currency: order.currency,
      providerReference: txRef,
      checkoutUrl,
    },
    update: {
      checkoutUrl,
      providerReference: txRef,
      status: 'PENDING',
    },
  })

  // Log transaction
  await prisma.paymentTransaction.create({
    data: {
      paymentId: payment.id,
      event: 'INITIATED',
      payload: { txRef, checkoutUrl, orderId },
    },
  })

  return { checkoutUrl, paymentId: payment.id }
}

// ── Verify Chapa payment ──────────────────────────────────────

export async function verifyPayment(txRef: string) {
  const payment = await prisma.payment.findFirst({
    where: { providerReference: txRef },
    select: {
      id: true,
      status: true,
      orderId: true,
      order: { select: { sellerId: true } },
    },
  })

  if (!payment) throw new NotFoundError('Payment not found.')
  if (payment.status === 'COMPLETED') return { already: true, payment }

  let verified = false
  let chapaStatus = 'unknown'

  try {
    const resp = await chapaGet(`/transaction/verify/${txRef}`)
    const data = resp.data as Record<string, unknown> | undefined
    chapaStatus = (data?.status ?? resp.status) as string
    verified = chapaStatus === 'success'
  } catch {
    // In dev: accept mock verification
    if (txRef.startsWith('TSIGE-') && process.env.NODE_ENV === 'development') {
      verified = true
      chapaStatus = 'success (mock)'
    } else {
      logger.error({ txRef }, 'Chapa verification failed')
      throw new BusinessError('Payment verification failed. Please contact support.', 'PAYMENT_VERIFY_FAILED')
    }
  }

  if (!verified) {
    await prisma.payment.update({
      where: { id: payment.id },
      data: { status: 'FAILED', failureReason: `Chapa status: ${chapaStatus}` },
    })
    await prisma.paymentTransaction.create({
      data: { paymentId: payment.id, event: 'VERIFY_FAILED', payload: { txRef, chapaStatus } },
    })
    throw new BusinessError('Payment was not successful.', 'PAYMENT_NOT_SUCCESSFUL')
  }

  // Mark payment + order as completed in a transaction
  const [updatedPayment] = await prisma.$transaction([
    prisma.payment.update({
      where: { id: payment.id },
      data: {
        status: 'COMPLETED',
        providerTransactionId: txRef,
        verifiedAt: new Date(),
        webhookData: { chapaStatus },
      },
    }),
    prisma.order.update({
      where: { id: payment.orderId },
      data: { status: 'CONFIRMED' },
    }),
    prisma.paymentTransaction.create({
      data: {
        paymentId: payment.id,
        event: 'PAYMENT_SUCCESS',
        payload: { txRef, chapaStatus },
      },
    }),
  ])

  // Notify seller
  await prisma.notification.create({
    data: {
      userId: payment.order.sellerId,
      type: 'PAYMENT_RECEIVED',
      title: 'Payment Received',
      body: 'A buyer has completed payment for your listing.',
      data: { orderId: payment.orderId },
    },
  })

  return { already: false, payment: updatedPayment }
}

// ── Chapa webhook ─────────────────────────────────────────────

export async function handleChapaWebhook(payload: Record<string, unknown>, signature: string) {
  const webhookSecret = process.env.CHAPA_WEBHOOK_SECRET ?? ''

  if (webhookSecret) {
    const expected = crypto
      .createHmac('sha256', webhookSecret)
      .update(JSON.stringify(payload))
      .digest('hex')
    if (expected !== signature) {
      logger.warn({ signature }, 'Chapa webhook signature mismatch')
      return { accepted: false }
    }
  }

  const txRef  = payload.tx_ref as string | undefined
  const status = payload.status as string | undefined

  if (!txRef) return { accepted: true, note: 'no tx_ref' }

  logger.info({ txRef, status }, 'Chapa webhook received')

  try {
    await verifyPayment(txRef)
  } catch {
    // If already completed or failed, log and move on
    logger.info({ txRef }, 'Webhook verify: already processed or failed')
  }

  return { accepted: true }
}

// ── Get payment for order ─────────────────────────────────────

export async function getPaymentForOrder(orderId: string, userId: string) {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    select: {
      buyerId: true,
      sellerId: true,
      payment: {
        include: { transactions: { orderBy: { createdAt: 'asc' } } },
      },
    },
  })

  if (!order) throw new NotFoundError('Order not found.')
  if (order.buyerId !== userId && order.sellerId !== userId) {
    throw new ForbiddenError('Access denied.')
  }

  return order.payment
}
