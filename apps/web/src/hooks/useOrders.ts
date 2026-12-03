// =============================================================
// useOrders — Orders + Payments + Receipts + Reviews hooks (Web)
// =============================================================

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '@/lib/api'
import type { PaginationMeta } from '@/lib/api'

// ── Types ─────────────────────────────────────────────────────

export type OrderStatus =
  | 'PENDING' | 'CONFIRMED' | 'PROCESSING' | 'SHIPPED'
  | 'DELIVERED' | 'COMPLETED' | 'CANCELLED' | 'REFUNDED' | 'DISPUTED'

export type PaymentStatus = 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED' | 'REFUNDED' | 'CANCELLED'

export interface OrderListing {
  id: string; title: string; slug: string; price: number; currency: string
  images: Array<{ url: string; isPrimary: boolean }>
}

export interface OrderUser {
  id: string; firstName: string; lastName: string; email: string | null; phone: string | null; avatarUrl: string | null
}

export interface OrderPayment {
  id: string; provider: string; status: PaymentStatus
  amount: number; checkoutUrl: string | null; verifiedAt: string | null; providerTransactionId: string | null
  providerReference?: string | null; failureReason?: string | null
}

export interface Order {
  id: string; status: OrderStatus; totalAmount: number; currency: string
  notes: string | null; completedAt: string | null; cancelledAt: string | null
  cancellationReason: string | null; createdAt: string; updatedAt: string
  conversationId?: string | null
  listing: OrderListing; buyer: OrderUser; seller: OrderUser
  deliveryAddress: {
    id: string; label: string; recipientName: string; phone: string
    streetAddress?: string | null; addressLine1?: string | null; city?: string | null; region?: string | null
    location?: { id: string; name: string; nameAm: string | null } | null
  } | null
  payment: OrderPayment | null
}

export interface Review {
  id: string; rating: number; title: string | null; content: string | null
  isVerifiedPurchase: boolean; createdAt: string
  reviewer: { id: string; firstName: string; lastName: string; avatarUrl: string | null }
  listing: { id: string; title: string; slug: string } | null
  order: { id: string; status: string } | null
}

// ── Query keys ────────────────────────────────────────────────

export const orderKeys = {
  all:    ['orders'] as const,
  list:   (p: object) => ['orders', 'list', p] as const,
  detail: (id: string) => ['orders', 'detail', id] as const,
}

export const reviewKeys = {
  forOrder:  (orderId: string) => ['reviews', 'order', orderId] as const,
  forSeller: (sellerId: string, page: number) => ['reviews', 'seller', sellerId, page] as const,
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
      const res = await api.get<{
        data: { data: Order[]; pagination: PaginationMeta } | Order[]
        pagination?: PaginationMeta
      }>(`/orders?${q}`)
      const inner = res.data?.data
      if (Array.isArray(inner)) {
        return {
          data: inner,
          pagination: res.data?.pagination ?? {
            page: 1, limit: 20, total: inner.length, totalPages: 1,
            hasNextPage: false, hasPreviousPage: false,
          },
        }
      }
      return inner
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

export function useUpdateOrderStatus(orderId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (input: { status: OrderStatus; reason?: string }) => {
      const { data } = await api.patch<{ data: Order }>(`/orders/${orderId}/status`, input)
      return data.data
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: orderKeys.detail(orderId) })
      void qc.invalidateQueries({ queryKey: orderKeys.all })
    },
  })
}

export function useCancelOrder(orderId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (reason?: string) => {
      const { data } = await api.post<{ data: Order }>(`/orders/${orderId}/cancel`, { reason })
      return data.data
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: orderKeys.detail(orderId) })
      void qc.invalidateQueries({ queryKey: orderKeys.all })
    },
  })
}

// ── Manual Payment Receipt Upload & Seller Verification ───────

export function useUploadReceipt(orderId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ file, transactionRef }: { file: File; transactionRef?: string }) => {
      const formData = new FormData()
      formData.append('receipt', file)
      if (transactionRef) formData.append('transactionRef', transactionRef)

      const { data } = await api.post<{ data: Order }>(
        `/orders/${orderId}/receipt`,
        formData,
        { headers: { 'Content-Type': 'multipart/form-data' } },
      )
      return data.data
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: orderKeys.detail(orderId) })
      void qc.invalidateQueries({ queryKey: orderKeys.all })
    },
  })
}

export function useVerifyReceipt(orderId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async () => {
      const { data } = await api.post<{ data: Order }>(`/orders/${orderId}/verify-receipt`)
      return data.data
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: orderKeys.detail(orderId) })
      void qc.invalidateQueries({ queryKey: orderKeys.all })
    },
  })
}

export function useRejectReceipt(orderId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (reason?: string) => {
      const { data } = await api.post<{ data: Order }>(`/orders/${orderId}/reject-receipt`, { reason })
      return data.data
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: orderKeys.detail(orderId) })
      void qc.invalidateQueries({ queryKey: orderKeys.all })
    },
  })
}

// ── Chapa Payments ────────────────────────────────────────────

export function useInitiatePayment() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (orderId: string) => {
      const { data } = await api.post<{ data: { checkoutUrl: string; paymentId: string } }>(
        `/payments/orders/${orderId}/pay`,
      )
      return data.data
    },
    onSuccess: (_data, orderId) => {
      void qc.invalidateQueries({ queryKey: orderKeys.detail(orderId) })
    },
  })
}

export function useVerifyPayment() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (txRef: string) => {
      const { data } = await api.get<{ data: { already: boolean } }>(`/payments/verify/${txRef}`)
      return data.data
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: orderKeys.all })
    },
  })
}

// ── Reviews ───────────────────────────────────────────────────

export function useSellerReviews(sellerId: string, page = 1) {
  return useQuery({
    queryKey: reviewKeys.forSeller(sellerId, page),
    queryFn: async () => {
      const { data } = await api.get<{ data: { data: Review[]; pagination: PaginationMeta } }>(
        `/reviews/sellers/${sellerId}?page=${page}`,
      )
      return data.data
    },
    enabled: !!sellerId,
  })
}

export function useOrderReview(orderId: string) {
  return useQuery({
    queryKey: reviewKeys.forOrder(orderId),
    queryFn: async () => {
      const { data } = await api.get<{ data: Review | null }>(`/reviews/orders/${orderId}`)
      return data.data
    },
    enabled: !!orderId,
  })
}

export function useCreateReview() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (input: {
      sellerId: string; listingId?: string; orderId?: string
      rating: number; title?: string; content?: string
    }) => {
      const { data } = await api.post<{ data: Review }>('/reviews', input)
      return data.data
    },
    onSuccess: (_data, vars) => {
      if (vars.orderId) void qc.invalidateQueries({ queryKey: reviewKeys.forOrder(vars.orderId) })
      if (vars.sellerId) void qc.invalidateQueries({ queryKey: reviewKeys.forSeller(vars.sellerId, 1) })
      void qc.invalidateQueries({ queryKey: orderKeys.all })
    },
  })
}
