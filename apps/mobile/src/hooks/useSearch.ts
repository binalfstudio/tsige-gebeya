import { useInfiniteQuery, useQuery } from '@tanstack/react-query'
import { api } from '@/lib/api'
import type { ListingCard, Pagination } from './useListings'

export interface SearchParams {
  q?: string; categoryId?: string; locationId?: string
  minPrice?: number; maxPrice?: number; condition?: string
  sortBy?: string; sortOrder?: string; limit?: number
}

function buildQuery(params: SearchParams, page: number): string {
  const q = new URLSearchParams()
  Object.entries(params).forEach(([k, v]) => { if (v !== undefined && v !== '') q.set(k, String(v)) })
  q.set('page', String(page))
  return q.toString()
}

/**
 * Paginated search against GET /api/v1/search.
 * Pages accumulate so the results grid can scroll infinitely.
 */
export function useSearch(params: SearchParams) {
  return useInfiniteQuery({
    queryKey: ['search', params],
    queryFn: async ({ pageParam }) => {
      const { data } = await api.get<{ data: ListingCard[]; pagination: Pagination }>(
        `/search?${buildQuery(params, pageParam)}`,
      )
      return data
    },
    initialPageParam: 1,
    getNextPageParam: (last) => (last.pagination.hasNextPage ? last.pagination.page + 1 : undefined),
  })
}

export function useRelatedListings(listingId: string) {
  return useQuery({
    queryKey: ['search', 'related', listingId],
    queryFn: async () => {
      const { data } = await api.get<{ data: ListingCard[] }>(`/search/related/${listingId}`)
      return data.data
    },
    enabled: !!listingId,
  })
}

export function useSearchSuggestions(q: string) {
  return useQuery({
    queryKey: ['search', 'suggestions', q],
    queryFn: async () => {
      const { data } = await api.get<{ data: string[] }>(`/search/suggestions?q=${encodeURIComponent(q)}`)
      return data.data
    },
    enabled: q.trim().length >= 2,
    staleTime: 30_000,
  })
}
