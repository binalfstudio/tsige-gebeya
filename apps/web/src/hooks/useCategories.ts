import { useQuery } from '@tanstack/react-query'
import { api } from '@/lib/api'

export interface Category {
  id: string; name: string; nameAm: string | null; description: string | null
  descriptionAm: string | null; slug: string; parentId: string | null
  iconUrl: string | null; imageUrl: string | null; sortOrder: number; isActive: boolean
  children?: Category[]
  _count?: { listings: number }
}

export interface CategoryAttribute {
  id: string; categoryId: string; name: string; nameAm: string | null
  key: string; type: string; options: string | null; unit: string | null
  isRequired: boolean; isFilterable: boolean; sortOrder: number
}

export const categoryKeys = {
  all:        ['categories'] as const,
  tree:       ['categories', 'tree'] as const,
  roots:      ['categories', 'roots'] as const,
  detail:     (id: string) => ['categories', 'detail', id] as const,
  attributes: (id: string) => ['categories', 'attrs', id] as const,
}

export function useCategoryTree() {
  return useQuery({
    queryKey: categoryKeys.tree,
    queryFn: async () => {
      const { data } = await api.get<{ data: Category[] }>('/categories/tree')
      return data.data
    },
    staleTime: 30 * 60 * 1000, // Categories change rarely — 30 min cache
  })
}

export function useRootCategories() {
  return useQuery({
    queryKey: categoryKeys.roots,
    queryFn: async () => {
      const { data } = await api.get<{ data: Category[] }>('/categories')
      return data.data
    },
    staleTime: 30 * 60 * 1000,
  })
}

export function useCategory(idOrSlug: string) {
  return useQuery({
    queryKey: categoryKeys.detail(idOrSlug),
    queryFn: async () => {
      const { data } = await api.get<{ data: Category }>(`/categories/${idOrSlug}`)
      return data.data
    },
    enabled: !!idOrSlug,
  })
}

export function useCategoryAttributes(idOrSlug: string) {
  return useQuery({
    queryKey: categoryKeys.attributes(idOrSlug),
    queryFn: async () => {
      const { data } = await api.get<{ data: CategoryAttribute[] }>(`/categories/${idOrSlug}/attributes`)
      return data.data
    },
    enabled: !!idOrSlug,
    staleTime: 30 * 60 * 1000,
  })
}
