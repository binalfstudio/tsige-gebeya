import { useQuery } from '@tanstack/react-query'
import { api } from '@/lib/api'

export interface Location {
  id: string; name: string; nameAm: string | null; level: string
  parentId: string | null; slug: string; children?: Location[]
}

export function useLocationTree() {
  return useQuery({
    queryKey: ['locations', 'tree'],
    queryFn: async () => {
      const { data } = await api.get<{ data: Location[] }>('/locations/tree')
      return data.data
    },
    staleTime: 60 * 60 * 1000,
  })
}
