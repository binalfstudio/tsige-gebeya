import { useQuery, useMutation, useQueryClient, keepPreviousData } from '@tanstack/react-query'
import { api } from '@/lib/api'

export interface ListingImage  { id: string; url: string; thumbnailUrl: string | null; isPrimary: boolean; sortOrder: number }
export interface ListingAttr   { id: string; value: string; categoryAttribute: { id: string; name: string; nameAm: string | null; key: string; unit: string | null } }
export interface ListingCategory { id: string; name: string; nameAm: string | null; slug: string }
export interface ListingLocation { id: string; name: string; nameAm: string | null; slug: string }

export interface Listing {
  id: string; sellerId: string; categoryId: string; locationId: string
  title: string; titleAm: string | null; description: string; descriptionAm: string | null
  price: number; currency: string; isNegotiable: boolean; condition: string; status: string
  slug: string; tags: string[]; views: number; favoritesCount: number
  publishedAt: string | null; featuredUntil: string | null; createdAt: string; updatedAt: string
  images: ListingImage[]; attributes: ListingAttr[]
  category: ListingCategory; location: ListingLocation
  seller?: { sellerProfile: { id: string; businessName: string; logoUrl: string | null; isVerified: boolean; rating: number } | null }
  isFavorited?: boolean
}

export interface ListingCard {
  id: string; sellerId: string; title: string; titleAm: string | null
  price: number; currency: string; isNegotiable: boolean; condition: string
  status: string; slug: string; views: number; favoritesCount: number
  featuredUntil: string | null; publishedAt: string | null; createdAt: string
  images: Array<{ url: string; thumbnailUrl: string | null }>
  category: ListingCategory; location: ListingLocation
}

export interface Pagination { page: number; limit: number; total: number; totalPages: number; hasNextPage: boolean; hasPreviousPage: boolean }

export const listingKeys = {
  browse: (p: object) => ['listings', 'browse', p] as const,
  detail: (id: string) => ['listings', 'detail', id] as const,
  mine:   (p?: object) => ['listings', 'mine', p] as const,
}

export function useBrowseListings(params: Record<string, string | number | boolean | undefined>) {
  return useQuery({
    queryKey: listingKeys.browse(params),
    queryFn: async () => {
      const q = new URLSearchParams()
      Object.entries(params).forEach(([k, v]) => { if (v !== undefined) q.set(k, String(v)) })
      const { data } = await api.get<{ data: ListingCard[]; pagination: Pagination }>(`/listings?${q}`)
      return data
    },
    placeholderData: keepPreviousData,
  })
}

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

export function useMyListings(params?: { page?: number; status?: string }) {
  return useQuery({
    queryKey: listingKeys.mine(params),
    queryFn: async () => {
      const q = new URLSearchParams()
      if (params?.page)   q.set('page', String(params.page))
      if (params?.status) q.set('status', params.status)
      const { data } = await api.get<{ data: ListingCard[]; pagination: Pagination }>(`/listings/me?${q}`)
      return data
    },
  })
}

export function useCreateListing() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (input: {
      categoryId: string; locationId: string; title: string; titleAm?: string
      description: string; price: number; isNegotiable?: boolean
      condition: string; tags?: string[]
      attributes?: Array<{ categoryAttributeId: string; value: string }>
    }) => {
      const { data } = await api.post<{ data: Listing }>('/listings', input)
      return data.data
    },
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['listings', 'mine'] }),
  })
}

export function usePublishListing() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      const { data } = await api.post<{ data: Listing }>(`/listings/${id}/publish`)
      return data.data
    },
    onSuccess: (_, id) => void qc.invalidateQueries({ queryKey: listingKeys.detail(id) }),
  })
}

export function useDeleteListing() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => api.delete(`/listings/${id}`),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['listings', 'mine'] }),
  })
}

export function useAddListingImage() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ listingId, url }: { listingId: string; url: string }) => {
      const { data } = await api.post(`/listings/${listingId}/images`, { url })
      return data
    },
    onSuccess: (_data, { listingId }) => void qc.invalidateQueries({ queryKey: listingKeys.detail(listingId) }),
  })
}

export function useUpdateListing() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, data }: {
      id: string
      data: {
        title?: string; titleAm?: string; description?: string; descriptionAm?: string
        price?: number; condition?: string; isNegotiable?: boolean
        categoryId?: string; locationId?: string; tags?: string[]
      }
    }) => {
      const { data: res } = await api.patch<{ data: Listing }>(`/listings/${id}`, data)
      return res.data
    },
    onSuccess: (listing) => {
      void qc.invalidateQueries({ queryKey: listingKeys.detail(listing.slug) })
      void qc.invalidateQueries({ queryKey: ['listings', 'mine'] })
    },
  })
}

export function useMarkListingSold() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => { await api.post(`/listings/${id}/sold`) },
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['listings', 'mine'] }),
  })
}
