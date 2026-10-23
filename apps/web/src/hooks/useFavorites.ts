import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '@/lib/api'
import type { PaginationMeta } from '@/lib/api'
import type { ListingCard } from './useListings'

export interface Favorite {
  id: string
  listing: ListingCard
  createdAt: string
}

export const favoriteKeys = {
  all:  ['favorites'] as const,
  list: (page?: number) => ['favorites', 'list', page] as const,
}

export function useFavorites(page = 1) {
  return useQuery({
    queryKey: favoriteKeys.list(page),
    queryFn: async () => {
      const { data } = await api.get<{ data: Favorite[]; pagination: PaginationMeta }>(`/favorites?page=${page}`)
      return data
    },
  })
}

export function useToggleFavorite() {
  const qc = useQueryClient()

  const addMutation = useMutation({
    mutationFn: (listingId: string) => api.post(`/favorites/${listingId}`),
    onSuccess: () => void qc.invalidateQueries({ queryKey: favoriteKeys.all }),
  })

  const removeMutation = useMutation({
    mutationFn: (listingId: string) => api.delete(`/favorites/${listingId}`),
    onSuccess: () => void qc.invalidateQueries({ queryKey: favoriteKeys.all }),
  })

  return { addMutation, removeMutation }
}
