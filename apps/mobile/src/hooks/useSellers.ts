import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '@/lib/api'
import type { ListingCard, Pagination } from './useListings'

export interface SellerProfile {
  id: string; userId: string; businessName: string; businessNameAm: string | null
  description: string | null; logoUrl: string | null; bannerUrl: string | null
  rating: number; totalReviews: number; totalListings: number; totalSales: number
  isVerified: boolean; createdAt: string
  location?: { id: string; name: string; nameAm: string | null } | null
}

export function useMySellerProfile() {
  return useQuery({
    queryKey: ['sellers', 'me'],
    queryFn: async () => {
      const { data } = await api.get<{ data: SellerProfile }>('/sellers/me')
      return data.data
    },
    retry: false,
  })
}

export function useSellerProfile(id: string) {
  return useQuery({
    queryKey: ['sellers', 'profile', id],
    queryFn: async () => {
      const { data } = await api.get<{ data: SellerProfile }>(`/sellers/${id}`)
      return data.data
    },
    enabled: !!id,
  })
}

export function useSellerListings(id: string, page = 1) {
  return useQuery({
    queryKey: ['sellers', 'listings', id, page],
    queryFn: async () => {
      const { data } = await api.get<{ data: ListingCard[]; pagination: Pagination }>(`/sellers/${id}/listings?page=${page}&limit=12`)
      return data
    },
    enabled: !!id,
  })
}

export function useCreateSellerProfile() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (input: { businessName: string; businessNameAm?: string; description?: string }) => {
      const { data } = await api.post<{ data: SellerProfile }>('/sellers', input)
      return data.data
    },
    onSuccess: (profile) => {
      qc.setQueryData(['sellers', 'me'], profile)
      void qc.invalidateQueries({ queryKey: ['auth', 'me'] })
    },
  })
}
