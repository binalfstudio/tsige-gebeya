// =============================================================
// useAdmin — Admin dashboard hooks
// =============================================================

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '@/lib/api'
import type { PaginationMeta } from '@/lib/api'

// ── Types ─────────────────────────────────────────────────────

export interface AdminStats {
  users: { total: number; newToday: number }
  listings: { total: number; newToday: number; pending: number; active: number }
  orders: { total: number; byStatus: Record<string, number> }
  revenue: { total: number }
  topCategories: Array<{ name: string; count: number }>
  recentOrders: Array<{
    id: string; status: string; totalAmount: number; currency: string; createdAt: string
    buyer: { firstName: string; lastName: string }
    listing: { title: string }
  }>
}

export interface AdminListing {
  id: string; title: string; status: string; price: number; currency: string
  createdAt: string; publishedAt: string | null; views: number; slug: string
  category: { name: string }
  location: { name: string }
  seller: { id: string; firstName: string; lastName: string; email: string }
  images: Array<{ url: string; isPrimary: boolean }>
}

export interface AdminUser {
  id: string; firstName: string; lastName: string; email: string | null; phone: string | null
  status: string; emailVerified: boolean; createdAt: string; lastLoginAt: string | null
  roles: Array<{ role: string }>
  sellerProfile: { id: string; businessName: string; isVerified: boolean; totalListings: number } | null
}

// ── Keys ──────────────────────────────────────────────────────

export const adminKeys = {
  stats:    ['admin', 'stats'] as const,
  listings: (p: object) => ['admin', 'listings', p] as const,
  users:    (p: object) => ['admin', 'users', p] as const,
}

// ── Stats ──────────────────────────────────────────────────────

export function useAdminStats() {
  return useQuery({
    queryKey: adminKeys.stats,
    queryFn: async () => {
      const { data } = await api.get<AdminStats>('/admin/stats')
      return data
    },
    staleTime: 30_000,
  })
}

// ── Listings management ──────────────────────────────────────

export function useAdminListings(params: { page?: number; status?: string; search?: string } = {}) {
  return useQuery({
    queryKey: adminKeys.listings(params),
    queryFn: async () => {
      const q = new URLSearchParams()
      if (params.page)   q.set('page',   String(params.page))
      if (params.status) q.set('status', params.status)
      if (params.search) q.set('search', params.search)
      const { data } = await api.get<{ data: AdminListing[]; pagination: PaginationMeta }>(`/admin/listings?${q}`)
      return data
    },
  })
}

export function useAdminUpdateListing() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      const { data } = await api.patch(`/admin/listings/${id}`, { status })
      return data
    },
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['admin'] }),
  })
}

// ── Users management ──────────────────────────────────────────

export function useAdminUsers(params: { page?: number; status?: string; search?: string } = {}) {
  return useQuery({
    queryKey: adminKeys.users(params),
    queryFn: async () => {
      const q = new URLSearchParams()
      if (params.page)   q.set('page',   String(params.page))
      if (params.status) q.set('status', params.status)
      if (params.search) q.set('search', params.search)
      const { data } = await api.get<{ data: AdminUser[]; pagination: PaginationMeta }>(`/admin/users?${q}`)
      return data
    },
  })
}

export function useAdminUpdateUser() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      const { data } = await api.patch(`/admin/users/${id}`, { status })
      return data
    },
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['admin'] }),
  })
}
