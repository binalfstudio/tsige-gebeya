import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '@/lib/api'
import type { ListingCard, Pagination } from './useListings'

export interface Favorite { id: string; listing: ListingCard; createdAt: string }

export function useFavorites(page = 1) {
  return useQuery({
    queryKey: ['favorites', page],
    queryFn: async () => {
      const { data } = await api.get<{ data: Favorite[]; pagination: Pagination }>(`/favorites?page=${page}`)
      return data
    },
  })
}

export function useToggleFavorite() {
  const qc = useQueryClient()
  const add = useMutation({
    mutationFn: (listingId: string) => api.post(`/favorites/${listingId}`),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['favorites'] }),
  })
  const remove = useMutation({
    mutationFn: (listingId: string) => api.delete(`/favorites/${listingId}`),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['favorites'] }),
  })
  return { add, remove }
}
