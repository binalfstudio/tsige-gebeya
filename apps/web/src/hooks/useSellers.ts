import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api, tokenStorage } from '@/lib/api'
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
    onSuccess: async (profile) => {
      // 1. Update seller profile cache immediately
      qc.setQueryData(sellerKeys.my, profile)

      // 2. Rotate the JWT — the old token only carries BUYER role.
      //    Call /auth/refresh with the stored refresh token to get a
      //    new access token that includes SELLER. This is the same
      //    approach used by the mobile app (apps/mobile/src/hooks/useSellers.ts).
      try {
        const stored = tokenStorage.getRefresh()
        if (stored) {
          const { data } = await api.post<{
            data: { accessToken: string; refreshToken: string }
          }>('/auth/refresh', { refreshToken: stored })
          tokenStorage.setTokens(data.data.accessToken, data.data.refreshToken)
        }
      } catch {
        // Refresh failed — user will need to log out and back in.
        // The BecomeSellerPage shows an error message via onError.
      }

      // 3. Re-fetch /auth/me so React Query cache reflects SELLER role.
      await qc.refetchQueries({ queryKey: ['auth', 'me'] })

      // 4. Invalidate my-listings cache since seller now has the role.
      void qc.invalidateQueries({ queryKey: ['listings', 'mine'] })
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
