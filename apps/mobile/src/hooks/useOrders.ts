// =============================================================
// useOrders — Orders + Reviews hooks for Mobile
// =============================================================

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '@/lib/api'

export type OrderStatus =
  | 'PENDING' | 'CONFIRMED' | 'PROCESSING' | 'SHIPPED'
  | 'DELIVERED' | 'COMPLETED' | 'CANCELLED' | 'REFUNDED' | 'DISPUTED'

export type PaymentStatus = 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED' | 'REFUNDED' | 'CANCELLED'

export interface OrderListing {
  id: string
  title: string
  slug: string
  price: number
  currency: string
  images: Array<{ url: string; isPrimary: boolean }>
}

export interface OrderUser {
  id: string
  firstName: string
  lastName: string
  email: string | null
  phone: string | null
  avatarUrl: string | null
}

export interface OrderPayment {
  id: string
  provider: string
  status: PaymentStatus
  amount: number
  checkoutUrl: string | null
  verifiedAt: string | null
  providerTransactionId: string | null
  providerReference: string | null
  failureReason: string | null
}

export interface Order {
  id: string
  status: OrderStatus
  totalAmount: number
  currency: string
  notes: string | null
  completedAt: string | null
  cancelledAt: string | null
  cancellationReason: string | null
  createdAt: string
  updatedAt: string
  listing: OrderListing
  buyer: OrderUser
  seller: OrderUser
  deliveryAddress: {
    id: string
    label: string
    recipientName: string
    phone: string
    streetAddress?: string | null
    addressLine1?: string | null
    addressLine2?: string | null
    city?: string | null
    region?: string | null
  } | null
  payment: OrderPayment | null
}

export interface Review {
  id: string
  rating: number
  title: string | null
  content: string | null
  isVerifiedPurchase: boolean
  createdAt: string
  reviewer: { id: string; firstName: string; lastName: string; avatarUrl: string | null }
  listing: { id: string; title: string; slug: string } | null
  order: { id: string; status: string } | null
}

export const orderKeys = {
  all:    ['orders'] as const,
  list:   (p: object) => ['orders', 'list', p] as const,
  detail: (id: string) => ['orders', 'detail', id] as const,
}

export const reviewKeys = {
  forOrder: (orderId: string) => ['reviews', 'order', orderId] as const,
}

// ── Orders ────────────────────────────────────────────────────

export function useOrders(params: { role?: 'buyer' | 'seller'; status?: string; page?: number } = {}) {
  return useQuery({
    queryKey: orderKeys.list(params),
    queryFn: async () => {
      const q = new URLSearchParams()
      if (params.role)   q.set('role',   params.role)
      if (params.status) q.set('status', params.status)
      if (params.page)   q.set('page',   String(params.page))
      const res = await api.get<any>(`/orders?${q}`)
      const raw = res.data?.data
      if (Array.isArray(raw)) return raw
      if (Array.isArray(raw?.data)) return raw.data
      return []
    },
  })
}

export function useOrder(orderId: string) {
  return useQuery({
    queryKey: orderKeys.detail(orderId),
    queryFn: async () => {
      const { data } = await api.get<{ data: Order }>(`/orders/${orderId}`)
      return data.data
    },
    enabled: !!orderId,
  })
}

// ── Upload payment receipt screenshot ─────────────────────────

export function useUploadReceipt() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({
      orderId,
      receiptUri,
      transactionRef,
    }: {
      orderId: string
      receiptUri: string
      transactionRef?: string
    }) => {
      const formData = new FormData()
      const filename = receiptUri.split('/').pop() ?? 'receipt.jpg'
      const match = /\.(\w+)$/.exec(filename)
      const ext = match ? match[1].toLowerCase() : 'jpg'
      const type = `image/${ext === 'jpg' ? 'jpeg' : ext}`

      formData.append('receipt', {
        uri: receiptUri,
        name: filename,
        type,
      } as unknown as Blob)

      if (transactionRef) {
        formData.append('transactionRef', transactionRef)
      }

      const { data } = await api.post<{ data: Order }>(
        `/orders/${orderId}/receipt`,
        formData,
        {
          headers: {
            'Content-Type': 'multipart/form-data',
          },
        },
      )
      return data.data
    },
    onSuccess: (_, vars) => {
      void qc.invalidateQueries({ queryKey: orderKeys.detail(vars.orderId) })
      void qc.invalidateQueries({ queryKey: orderKeys.all })
    },
  })
}

// ── Verify payment receipt (Seller action) ───────────────────

export function useVerifyReceipt() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (orderId: string) => {
      const { data } = await api.post<{ data: Order }>(`/orders/${orderId}/verify-receipt`)
      return data.data
    },
    onSuccess: (_, orderId) => {
      void qc.invalidateQueries({ queryKey: orderKeys.detail(orderId) })
      void qc.invalidateQueries({ queryKey: orderKeys.all })
    },
  })
}

// ── Reject payment receipt (Seller action) ────────────────────

export function useRejectReceipt() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ orderId, reason }: { orderId: string; reason?: string }) => {
      const { data } = await api.post<{ data: Order }>(`/orders/${orderId}/reject-receipt`, { reason })
      return data.data
    },
    onSuccess: (_, vars) => {
      void qc.invalidateQueries({ queryKey: orderKeys.detail(vars.orderId) })
      void qc.invalidateQueries({ queryKey: orderKeys.all })
    },
  })
}

// ── Place order ───────────────────────────────────────────────

export function usePlaceOrder() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (input: { listingId: string; deliveryAddressId?: string; notes?: string }) => {
      const { data } = await api.post<{ data: Order }>('/orders', input)
      return data.data
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: orderKeys.all })
    },
  })
}

// ── Update order status ───────────────────────────────────────

export function useUpdateOrderStatus() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ orderId, status, reason }: { orderId: string; status: OrderStatus; reason?: string }) => {
      const { data } = await api.patch<{ data: Order }>(`/orders/${orderId}/status`, { status, reason })
      return data.data
    },
    onSuccess: (_, vars) => {
      void qc.invalidateQueries({ queryKey: orderKeys.detail(vars.orderId) })
      void qc.invalidateQueries({ queryKey: orderKeys.all })
    },
  })
}

// ── Cancel order ──────────────────────────────────────────────

export function useCancelOrder() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ orderId, reason }: { orderId: string; reason?: string }) => {
      const { data } = await api.post<{ data: Order }>(`/orders/${orderId}/cancel`, { reason })
      return data.data
    },
    onSuccess: (_, vars) => {
      void qc.invalidateQueries({ queryKey: orderKeys.detail(vars.orderId) })
      void qc.invalidateQueries({ queryKey: orderKeys.all })
    },
  })
}

// ── Reviews ───────────────────────────────────────────────────

export function useOrderReview(orderId: string) {
  return useQuery({
    queryKey: reviewKeys.forOrder(orderId),
    queryFn: async () => {
      try {
        const { data } = await api.get<{ data: Review | null }>(`/reviews/orders/${orderId}`)
        return data.data
      } catch {
        return null
      }
    },
    enabled: !!orderId,
  })
}

export function useCreateReview() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (input: {
      sellerId:  string
      listingId?: string
      orderId?:   string
      rating:    number
      title?:    string
      content?:  string
    }) => {
      const { data } = await api.post<{ data: Review }>('/reviews', input)
      return data.data
    },
    onSuccess: (_, vars) => {
      if (vars.orderId) void qc.invalidateQueries({ queryKey: reviewKeys.forOrder(vars.orderId) })
      void qc.invalidateQueries({ queryKey: orderKeys.all })
    },
  })
}
