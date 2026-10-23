import { useQuery, keepPreviousData } from '@tanstack/react-query'
import { api } from '@/lib/api'
import type { PaginationMeta } from '@/lib/api'
import type { ListingCard } from './useListings'

export interface SearchParams {
  q?: string; categoryId?: string; locationId?: string
  minPrice?: number; maxPrice?: number; condition?: string
  sortBy?: string; sortOrder?: string; page?: number; limit?: number
  [key: string]: string | number | undefined  // attribute filters
}

export interface Suggestion { title: string; titleAm: string | null; slug: string; category: { name: string; nameAm: string | null } }

export const searchKeys = {
  results:     (p: SearchParams)   => ['search', 'results', p] as const,
  suggestions: (q: string)          => ['search', 'suggestions', q] as const,
  related:     (id: string)         => ['search', 'related', id] as const,
}

export function useSearch(params: SearchParams) {
  return useQuery({
    queryKey: searchKeys.results(params),
    queryFn: async () => {
      const q = new URLSearchParams()
      Object.entries(params).forEach(([k, v]) => { if (v !== undefined && v !== '') q.set(k, String(v)) })
      const { data } = await api.get<{ data: ListingCard[]; pagination: PaginationMeta }>(`/search?${q}`)
      return data
    },
    placeholderData: keepPreviousData,
    enabled: true,
  })
}

export function useSearchSuggestions(q: string) {
  return useQuery({
    queryKey: searchKeys.suggestions(q),
    queryFn: async () => {
      const { data } = await api.get<{ data: Suggestion[] }>(`/search/suggestions?q=${encodeURIComponent(q)}`)
      return data.data
    },
    enabled: q.trim().length >= 2,
    staleTime: 60_000,
  })
}

export function useRelatedListings(listingId: string) {
  return useQuery({
    queryKey: searchKeys.related(listingId),
    queryFn: async () => {
      const { data } = await api.get<{ data: ListingCard[] }>(`/search/related/${listingId}`)
      return data.data
    },
    enabled: !!listingId,
  })
}
