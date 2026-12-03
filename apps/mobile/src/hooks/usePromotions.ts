import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '@/lib/api'

export type PromotionType = 'FEATURED' | 'TOP_LISTING' | 'SPONSORED' | 'URGENT'
export type PromotionStatus = 'ACTIVE' | 'EXPIRED' | 'CANCELLED'

export interface PromotionPackage {
  id: string
  name: string
  nameAm: string | null
  type: PromotionType
  durationDays: number
  price: number | string
  description: string | null
  isActive: boolean
  sortOrder: number
}

export interface Promotion {
  id: string
  listingId: string
  sellerId: string
  packageId: string
  type: PromotionType
  status: PromotionStatus
  startedAt: string
  expiresAt: string
  amountPaid: number | string
  createdAt: string
  package: {
    id: string
    name: string
    nameAm: string | null
    type: PromotionType
    durationDays: number
    price: number | string
  }
  listing: {
    id: string
    title: string
    slug: string
    price: number | string
    currency: string
    featuredUntil: string | null
    images: Array<{ url: string }>
  }
}

export const promotionKeys = {
  packages: ['promotions', 'packages'] as const,
  mine:     ['promotions', 'mine'] as const,
}

export function usePromotionPackages() {
  return useQuery({
    queryKey: promotionKeys.packages,
    queryFn: async () => {
      const { data } = await api.get<{ data: PromotionPackage[] }>('/promotions/packages')
      return data.data
    },
  })
}

export function useMyPromotions() {
  return useQuery({
    queryKey: promotionKeys.mine,
    queryFn: async () => {
      const { data } = await api.get<{ data: Promotion[] }>('/promotions/mine')
      return data.data
    },
  })
}

export function usePromoteListing() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (input: { listingId: string; packageId: string }) => {
      const { data } = await api.post<{ data: Promotion }>('/promotions', input)
      return data.data
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: promotionKeys.mine })
      void qc.invalidateQueries({ queryKey: ['listings'] })
    },
  })
}

export function useCancelPromotion() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (promotionId: string) => {
      const { data } = await api.post<{ data: { id: string; status: PromotionStatus } }>(
        `/promotions/${promotionId}/cancel`,
      )
      return data.data
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: promotionKeys.mine })
      void qc.invalidateQueries({ queryKey: ['listings'] })
    },
  })
}
