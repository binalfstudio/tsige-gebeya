import { useQuery } from '@tanstack/react-query'
import { api } from '@/lib/api'

export interface Location {
  id: string; name: string; nameAm: string | null; level: string
  parentId: string | null; slug: string; isActive: boolean
  children?: Location[]
  parent?: { id: string; name: string; nameAm: string | null } | null
}

export const locationKeys = {
  tree:     ['locations', 'tree'] as const,
  children: (id: string) => ['locations', 'children', id] as const,
  search:   (q: string)  => ['locations', 'search', q] as const,
}

export function useLocationTree() {
  return useQuery({
    queryKey: locationKeys.tree,
    queryFn: async () => {
      const { data } = await api.get<{ data: Location[] }>('/locations/tree')
      return data.data
    },
    staleTime: 60 * 60 * 1000, // 1 hour
  })
}

export function useLocationChildren(id: string) {
  return useQuery({
    queryKey: locationKeys.children(id),
    queryFn: async () => {
      const { data } = await api.get<{ data: Location[] }>(`/locations/${id}/children`)
      return data.data
    },
    enabled: !!id,
    staleTime: 60 * 60 * 1000,
  })
}

export function useLocationSearch(q: string) {
  return useQuery({
    queryKey: locationKeys.search(q),
    queryFn: async () => {
      const { data } = await api.get<{ data: Location[] }>(`/locations/search?q=${encodeURIComponent(q)}`)
      return data.data
    },
    enabled: q.trim().length >= 2,
    staleTime: 60_000,
  })
}
