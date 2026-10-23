import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '@/lib/api'
import { useMe } from '@/hooks/useAuth'

export interface AppNotification {
  id: string
  userId: string
  type: string
  title: string
  body: string
  data: Record<string, string> | null
  isRead: boolean
  createdAt: string
}

export interface NotificationPagination {
  page: number
  limit: number
  total: number
  totalPages: number
  hasNextPage: boolean
  hasPreviousPage: boolean
}

export const notificationKeys = {
  all: ['notifications'] as const,
  list: ['notifications', 'list'] as const,
  unread: ['notifications', 'unread-count'] as const,
}

export function useNotifications() {
  const { data: me } = useMe()
  return useInfiniteQuery({
    queryKey: notificationKeys.list,
    queryFn: async ({ pageParam }) => {
      const { data } = await api.get<{ data: AppNotification[]; pagination: NotificationPagination }>(
        `/notifications?page=${pageParam}&limit=20`,
      )
      return data
    },
    initialPageParam: 1,
    getNextPageParam: (last) => (last.pagination.hasNextPage ? last.pagination.page + 1 : undefined),
    enabled: !!me,
  })
}

export function useUnreadNotificationCount() {
  const { data: me } = useMe()
  return useQuery({
    queryKey: notificationKeys.unread,
    queryFn: async () => {
      const { data } = await api.get<{ data: { count: number } }>('/notifications/unread-count')
      return data.data.count
    },
    enabled: !!me,
  })
}

export function useMarkNotificationRead() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => api.patch(`/notifications/${id}/read`),
    onSuccess: () => void qc.invalidateQueries({ queryKey: notificationKeys.all }),
  })
}

export function useMarkAllNotificationsRead() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: () => api.patch('/notifications/read-all'),
    onSuccess: () => void qc.invalidateQueries({ queryKey: notificationKeys.all }),
  })
}

export function useDeleteNotification() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => api.delete(`/notifications/${id}`),
    onSuccess: () => void qc.invalidateQueries({ queryKey: notificationKeys.all }),
  })
}
