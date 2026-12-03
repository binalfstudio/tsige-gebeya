import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '@/lib/api'
import { useMe } from '@/hooks/useAuth'

export interface WebNotification {
  id: string
  userId: string
  type: string
  title: string
  body: string
  data: Record<string, string> | null
  isRead: boolean
  createdAt: string
}

export const notificationKeys = {
  all:    ['web-notifications'] as const,
  list:   ['web-notifications', 'list'] as const,
  unread: ['web-notifications', 'unread'] as const,
}

export function useNotifications(enabled = true) {
  const { data: me } = useMe()
  return useQuery({
    queryKey: notificationKeys.list,
    queryFn: async () => {
      const { data } = await api.get<{ data: WebNotification[] }>('/notifications?page=1&limit=15')
      return data.data
    },
    enabled: !!me && enabled,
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
    refetchInterval: 30_000,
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
