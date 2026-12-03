import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import axios from 'axios'
import { api, tokenStorage, API_URL } from '@/lib/api'
import { authKeys } from '@/hooks/useAuth'
import type { ListingCard, Pagination } from './useListings'

export interface SellerProfile {
  id: string; userId: string; businessName: string; businessNameAm: string | null
  description: string | null; descriptionAm: string | null
  logoUrl: string | null; bannerUrl: string | null
  rating: number; totalReviews: number; totalListings: number; totalSales: number
  isVerified: boolean; createdAt: string
  location?: { id: string; name: string; nameAm: string | null } | null
}

export interface SellerReview {
  id: string; rating: number; title: string | null; content: string | null
  createdAt: string
  reviewer: { id: string; firstName: string; lastName: string; avatarUrl: string | null }
  listing: { id: string; title: string; slug: string } | null
}

const sellerKeys = {
  mine:    ['sellers', 'me'] as const,
  profile: (id: string) => ['sellers', 'profile', id] as const,
  reviews: (id: string) => ['sellers', 'reviews', id] as const,
}

export function useMySellerProfile() {
  return useQuery({
    queryKey: sellerKeys.mine,
    queryFn: async () => {
      const { data } = await api.get<{ data: SellerProfile }>('/sellers/me')
      return data.data
    },
    retry: false,
  })
}

export function useSellerProfile(id: string) {
  return useQuery({
    queryKey: sellerKeys.profile(id),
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

export function useSellerReviews(id: string) {
  return useQuery({
    queryKey: sellerKeys.reviews(id),
    queryFn: async () => {
      const { data } = await api.get<{ data: SellerReview[]; pagination: Pagination }>(`/sellers/${id}/reviews?limit=10`)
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
    onSuccess: async (profile) => {
      qc.setQueryData(sellerKeys.mine, profile)

      // ── Refresh the JWT so the new SELLER role takes effect immediately ──
      // The old token only has BUYER. We call /auth/refresh with the stored
      // refresh token to get a new access token that includes SELLER.
      try {
        const refreshToken = await tokenStorage.getRefresh()
        if (refreshToken) {
          const { data } = await axios.post<{
            data: { accessToken: string; refreshToken: string }
          }>(`${API_URL}/auth/refresh`, { refreshToken })
          await tokenStorage.setTokens(data.data.accessToken, data.data.refreshToken)
        }
      } catch {
        // Refresh failed — the user will need to log out and back in.
        // The Alert is shown by BecomeSellerScreen's onError fallback.
      }

      // Re-fetch /auth/me once so the React Query cache reflects SELLER role.
      // invalidateQueries marks it stale and schedules a background refetch.
      void qc.invalidateQueries({ queryKey: authKeys.me })
    },
  })
}

export function useUpdateSellerProfile() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (data: {
      businessName?: string; businessNameAm?: string
      description?: string; descriptionAm?: string
      locationId?: string; websiteUrl?: string | null
    }) => {
      const { data: res } = await api.patch<{ data: SellerProfile }>('/sellers/me', data)
      return res.data
    },
    onSuccess: () => void qc.invalidateQueries({ queryKey: sellerKeys.mine }),
  })
}

