import { useQuery, useMutation, useQueryClient, keepPreviousData } from '@tanstack/react-query'
import { api } from '@/lib/api'
import type { PaginationMeta } from '@/lib/api'

// ── Types ─────────────────────────────────────────────────────

export interface ListingImage { id: string; url: string; thumbnailUrl: string | null; isPrimary: boolean; sortOrder: number }
export interface ListingAttr   { id: string; value: string; categoryAttribute: { id: string; name: string; nameAm: string | null; key: string; type: string; unit: string | null } }
export interface ListingCategory { id: string; name: string; nameAm: string | null; slug: string }
export interface ListingLocation { id: string; name: string; nameAm: string | null; slug: string }
export interface ListingSeller   { sellerProfile: { id: string; businessName: string; businessNameAm: string | null; logoUrl: string | null; isVerified: boolean; rating: number } | null }

export interface Listing {
  id: string; sellerId: string; categoryId: string; locationId: string
  title: string; titleAm: string | null; description: string; descriptionAm: string | null
  price: number; currency: string; isNegotiable: boolean; condition: string; status: string
  slug: string; tags: string[]; views: number; favoritesCount: number
  latitude: number | null; longitude: number | null
  publishedAt: string | null; expiresAt: string | null; featuredUntil: string | null
  aiGenerated: boolean; createdAt: string; updatedAt: string
  images: ListingImage[]; attributes: ListingAttr[]
  category: ListingCategory; location: ListingLocation; seller?: ListingSeller
  isFavorited?: boolean
}

export interface ListingCard {
  id: string; sellerId: string; categoryId: string; locationId: string
  title: string; titleAm: string | null; price: number; currency: string
  isNegotiable: boolean; condition: string; status: string; slug: string
  views: number; favoritesCount: number; featuredUntil: string | null; publishedAt: string | null; createdAt: string
  images: Array<{ url: string; thumbnailUrl: string | null }>
  category: ListingCategory; location: ListingLocation
}

export interface BrowseParams {
  page?: number; limit?: number; categoryId?: string; locationId?: string
  minPrice?: number; maxPrice?: number; condition?: string
  sortBy?: string; sortOrder?: string; featured?: boolean
}

// ── Query keys ────────────────────────────────────────────────

export const listingKeys = {
  all:      ['listings'] as const,
  browse:   (p: BrowseParams) => ['listings', 'browse', p] as const,
  detail:   (id: string) => ['listings', 'detail', id] as const,
  mine:     (p?: { page?: number; status?: string }) => ['listings', 'mine', p] as const,
}

// ── Browse ────────────────────────────────────────────────────

export function useBrowseListings(params: BrowseParams) {
  return useQuery({
    queryKey: listingKeys.browse(params),
    queryFn: async () => {
      const q = new URLSearchParams()
      Object.entries(params).forEach(([k, v]) => { if (v !== undefined) q.set(k, String(v)) })
      const { data } = await api.get<{ data: ListingCard[]; pagination: PaginationMeta }>(`/listings?${q}`)
      return data
    },
    placeholderData: keepPreviousData,
  })
}

// ── Single listing ────────────────────────────────────────────

export function useListing(idOrSlug: string) {
  return useQuery({
    queryKey: listingKeys.detail(idOrSlug),
    queryFn: async () => {
      const { data } = await api.get<{ data: Listing }>(`/listings/${idOrSlug}`)
      return data.data
    },
    enabled: !!idOrSlug,
  })
}

// ── My listings (seller) ──────────────────────────────────────

export function useMyListings(params?: { page?: number; status?: string }) {
  return useQuery({
    queryKey: listingKeys.mine(params),
    queryFn: async () => {
      const q = new URLSearchParams()
      if (params?.page)   q.set('page', String(params.page))
      if (params?.status) q.set('status', params.status)
      const { data } = await api.get<{ data: ListingCard[]; pagination: PaginationMeta }>(`/listings/me?${q}`)
      return data
    },
  })
}

// ── Create listing ────────────────────────────────────────────

export function useCreateListing() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (input: {
      categoryId: string; locationId: string; title: string; titleAm?: string
      description: string; descriptionAm?: string; price: number; currency?: string
      isNegotiable?: boolean; condition: string; tags?: string[]
      attributes?: Array<{ categoryAttributeId: string; value: string }>
    }) => {
      const { data } = await api.post<{ data: Listing }>('/listings', input)
      return data.data
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['listings', 'mine'] }),
  })
}

// ── Update listing ────────────────────────────────────────────

export function useUpdateListing(id: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (input: Partial<{
      categoryId: string; locationId: string; title: string; titleAm?: string
      description: string; descriptionAm?: string; price: number; currency?: string
      isNegotiable?: boolean; condition: string; tags?: string[]
      attributes?: Array<{ categoryAttributeId: string; value: string }>
    }>) => {
      const { data } = await api.patch<{ data: Listing }>(`/listings/${id}`, input)
      return data.data
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: listingKeys.detail(id) })
      void qc.invalidateQueries({ queryKey: ['listings', 'mine'] })
    },
  })
}

// ── Publish / unpublish / mark sold ──────────────────────────

export function usePublishListing() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      const { data } = await api.post<{ data: Listing }>(`/listings/${id}/publish`)
      return data.data
    },
    onSuccess: (_, id) => {
      void qc.invalidateQueries({ queryKey: listingKeys.detail(id) })
      void qc.invalidateQueries({ queryKey: ['listings', 'mine'] })
    },
  })
}

export function useUnpublishListing() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      const { data } = await api.post<{ data: Listing }>(`/listings/${id}/unpublish`)
      return data.data
    },
    onSuccess: (_, id) => {
      void qc.invalidateQueries({ queryKey: listingKeys.detail(id) })
      void qc.invalidateQueries({ queryKey: ['listings', 'mine'] })
    },
  })
}

// ── Delete listing ────────────────────────────────────────────

export function useDeleteListing() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => api.delete(`/listings/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['listings', 'mine'] }),
  })
}

// ── Add image ─────────────────────────────────────────────────

export function useAddListingImage() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ listingId, url, thumbnailUrl }: { listingId: string; url: string; thumbnailUrl?: string }) => {
      const { data } = await api.post(`/listings/${listingId}/images`, { url, thumbnailUrl })
      return data
    },
    onSuccess: (_data, { listingId }) => {
      void qc.invalidateQueries({ queryKey: listingKeys.detail(listingId) })
      void qc.invalidateQueries({ queryKey: ['listings', 'mine'] })
    },
  })
}

// ── Upload image file (multipart) ─────────────────────────────
// Uses POST /listings/:id/images/upload — same endpoint as mobile.
// Replaces the URL-only approach so sellers can upload from device.

export function useUploadListingImage() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ listingId, file }: { listingId: string; file: File }) => {
      const form = new FormData()
      form.append('image', file)
      const { data } = await api.post(`/listings/${listingId}/images/upload`, form, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      return data
    },
    onSuccess: (_data, { listingId }) => {
      void qc.invalidateQueries({ queryKey: listingKeys.detail(listingId) })
      void qc.invalidateQueries({ queryKey: ['listings', 'mine'] })
    },
  })
}

// ── Get seller's own listing (includes DRAFT status) ──────────
// Uses GET /listings/:id/draft — authenticated, bypasses the
// public endpoint's ACTIVE/SOLD-only filter.

export function useMyListing(listingId: string | null) {
  return useQuery({
    queryKey: listingId ? [...listingKeys.detail(listingId), 'draft'] : [],
    queryFn: async () => {
      const { data } = await api.get<{ data: Listing }>(`/listings/${listingId}/draft`)
      return data.data
    },
    enabled: !!listingId,
    refetchInterval: listingId ? 2000 : false,
  })
}

// ── Delete listing image ───────────────────────────────────────

export function useDeleteListingImage(listingId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (imageId: string) => {
      await api.delete(`/listings/${listingId}/images/${imageId}`)
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: listingKeys.detail(listingId) })
      void qc.invalidateQueries({ queryKey: ['listings', 'mine'] })
    },
  })
}
