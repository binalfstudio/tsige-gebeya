import { useQuery } from '@tanstack/react-query'
import { api } from '@/lib/api'

export interface Category {
  id: string; name: string; nameAm: string | null; slug: string
  parentId: string | null; iconUrl: string | null; sortOrder: number
  children?: Category[]
  _count?: { listings: number }
}

export interface CategoryAttribute {
  id: string; name: string; nameAm: string | null; key: string
  type: string; options: string | null; unit: string | null
  isRequired: boolean; isFilterable: boolean
}

export function useCategoryTree() {
  return useQuery({
    queryKey: ['categories', 'tree'],
    queryFn: async () => {
      const { data } = await api.get<{ data: Category[] }>('/categories/tree')
      return data.data
    },
    staleTime: 30 * 60 * 1000,
  })
}

export function useCategoryAttributes(idOrSlug: string) {
  return useQuery({
    queryKey: ['categories', 'attrs', idOrSlug],
    queryFn: async () => {
      const { data } = await api.get<{ data: CategoryAttribute[] }>(`/categories/${idOrSlug}/attributes`)
      return data.data
    },
    enabled: !!idOrSlug,
    staleTime: 30 * 60 * 1000,
  })
}
