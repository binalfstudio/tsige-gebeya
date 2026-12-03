import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useMemo, useCallback } from 'react'
import { useNavigation } from '@react-navigation/native'
import { api } from '@/lib/api'
import { useMe } from '@/hooks/useAuth'
import type { ListingCard, Pagination } from './useListings'

export interface Favorite {
  id: string
  listing: ListingCard
  createdAt: string
}

export const favoriteKeys = {
  all:  ['favorites'] as const,
  list: (page = 1) => ['favorites', 'list', page] as const,
}

export function useFavorites(page = 1) {
  const { data: me } = useMe()

  return useQuery({
    queryKey: favoriteKeys.list(page),
    queryFn: async () => {
      const res = await api.get<any>(`/favorites?page=${page}`)
      const raw = res.data?.data
      const list = Array.isArray(raw) ? raw : (Array.isArray(raw?.data) ? raw.data : [])
      const pagination = res.data?.pagination ?? {
        total: list.length,
        page: 1,
        limit: 20,
        totalPages: 1,
        hasNextPage: false,
        hasPreviousPage: false,
      }
      return { data: list as Favorite[], pagination: pagination as Pagination }
    },
    enabled: !!me,
  })
}

export function useToggleFavorite() {
  const qc = useQueryClient()

  const add = useMutation({
    mutationFn: (listingId: string) => api.post(`/favorites/${listingId}`),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: favoriteKeys.all })
      void qc.invalidateQueries({ queryKey: ['listings'] })
    },
  })

  const remove = useMutation({
    mutationFn: (listingId: string) => api.delete(`/favorites/${listingId}`),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: favoriteKeys.all })
      void qc.invalidateQueries({ queryKey: ['listings'] })
    },
  })

  return { add, remove }
}

export function useFavoriteIds() {
  const { data: me } = useMe()
  const { data } = useFavorites(1)

  return useMemo(() => {
    if (!me || !data?.data) return new Set<string>()
    return new Set<string>(data.data.map((fav) => fav.listing.id))
  }, [me, data])
}

export function useFavoriteToggle() {
  const { data: me } = useMe()
  const nav = useNavigation<any>()
  const favoriteIds = useFavoriteIds()
  const { add, remove } = useToggleFavorite()

  const isFavorited = useCallback(
    (listingId: string) => favoriteIds.has(listingId),
    [favoriteIds],
  )

  const toggleFavorite = useCallback(
    (listingId: string) => {
      if (!me) {
        nav.navigate('Auth')
        return
      }
      if (favoriteIds.has(listingId)) {
        remove.mutate(listingId)
      } else {
        add.mutate(listingId)
      }
    },
    [me, nav, favoriteIds, add, remove],
  )

  return { isFavorited, toggleFavorite, add, remove, favoriteIds }
}
