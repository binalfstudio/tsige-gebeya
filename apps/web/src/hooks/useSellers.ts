import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '@/lib/api'
import type { PaginationMeta } from '@/lib/api'
import type { ListingCard } from './useListings'

export interface SellerProfile {
  id: string; userId: string; businessName: string; businessNameAm: string | null
  description: string | null; descriptionAm: string | null
  logoUrl: string | null; bannerUrl: string | null
  rating: number; totalReviews: number; totalListings: number; totalSales: number
  isVerified: boolean; verificationStatus: string
  locationId: string | null; websiteUrl: string | null
  socialLinks: Record<string, string> | null; createdAt: string
  location?: { id: string; name: string; nameAm: string | null; slug: string } | null
  user?: { id: string; firstName: string; lastName: string; avatarUrl: string | null; createdAt: string }
}

export const sellerKeys = {
  my:      ['sellers', 'me'] as const,
  profile: (id: string) => ['sellers', 'profile', id] as const,
  listings:(id: string, page?: number) => ['sellers', 'listings', id, page] as const,
}

export function useMySellerProfile() {
  return useQuery({
    queryKey: sellerKeys.my,
    queryFn: async () => {
      const { data } = await api.get<{ data: SellerProfile }>('/sellers/me')
      return data.data
    },
    retry: false, // 404 = not a seller yet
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
    queryKey: sellerKeys.listings(id, page),
    queryFn: async () => {
      const { data } = await api.get<{ data: ListingCard[]; pagination: PaginationMeta }>(`/sellers/${id}/listings?page=${page}`)
      return data
    },
    enabled: !!id,
  })
}

export function useCreateSellerProfile() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (input: {
      businessName: string; businessNameAm?: string
      description?: string; descriptionAm?: string
      locationId?: string; websiteUrl?: string | null
      socialLinks?: Record<string, string>
    }) => {
      const { data } = await api.post<{ data: SellerProfile }>('/sellers', input)
      return data.data
    },
    onSuccess: (profile) => {
      qc.setQueryData(sellerKeys.my, profile)
      // Invalidate 'me' to get updated roles
      void qc.invalidateQueries({ queryKey: ['auth', 'me'] })
    },
  })
}

export interface SellerProfileUpdateInput {
  businessName?: string; businessNameAm?: string
  description?: string; descriptionAm?: string
  locationId?: string; websiteUrl?: string | null
  socialLinks?: Record<string, string>
}

export function useUpdateSellerProfile() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (input: SellerProfileUpdateInput) => {
      const { data } = await api.patch<{ data: SellerProfile }>('/sellers/me', input)
      return data.data
    },
    onSuccess: (profile) => qc.setQueryData(sellerKeys.my, profile),
  })
}
