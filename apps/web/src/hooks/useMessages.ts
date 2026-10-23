import {
  useQuery, useMutation, useQueryClient,
} from '@tanstack/react-query'
import { useEffect, useRef } from 'react'
import { api } from '@/lib/api'
import { connectSocket, getSocket } from '@/lib/socket'
import type { PaginationMeta } from '@/lib/api'

// ── Types ─────────────────────────────────────────────────────

export interface Participant {
  userId:     string
  unreadCount:number
  isBlocked:  boolean
  lastReadAt: string | null
  user: { id: string; firstName: string; lastName: string; avatarUrl: string | null }
}

export interface ConversationListing {
  id: string; title: string; price: number
  images: Array<{ url: string; thumbnailUrl: string | null }>
}

export interface Conversation {
  id:           string
  listingId:    string | null
  lastMessageAt:string | null
  createdAt:    string
  participants: Participant[]
  listing:      ConversationListing | null
  lastMessage?: { id: string; content: string; senderId: string; createdAt: string } | null
  unreadCount:  number
}

export interface Message {
  id:             string
  conversationId: string
  senderId:       string
  content:        string
  status:         string
  isDeleted:      boolean
  createdAt:      string
  sender: { id: string; firstName: string; lastName: string; avatarUrl: string | null }
}

// ── Query keys ────────────────────────────────────────────────

export const msgKeys = {
  conversations: ['conversations'] as const,
  conversation:  (id: string) => ['conversations', id] as const,
  messages:      (id: string) => ['conversations', id, 'messages'] as const,
  unread:        ['conversations', 'unread'] as const,
}

// ── Conversations list ────────────────────────────────────────

export function useConversations() {
  const qc = useQueryClient()

  const query = useQuery({
    queryKey: msgKeys.conversations,
    queryFn: async () => {
      const { data } = await api.get<{ data: Conversation[]; pagination: PaginationMeta }>('/conversations')
      return data
    },
    refetchInterval: 30_000, // Poll every 30s as fallback
  })

  // ── Real-time: new conversation event ─────────────────────
  useEffect(() => {
    const s = connectSocket()
    s.on('conversation:new', () => {
      void qc.invalidateQueries({ queryKey: msgKeys.conversations })
    })
    s.on('message:new', (msg: Message) => {
      // Bump the conversation in the list
      void qc.invalidateQueries({ queryKey: msgKeys.conversations })
      // If we have messages for this conv cached, append
      void qc.invalidateQueries({ queryKey: msgKeys.messages(msg.conversationId) })
    })
    return () => {
      s.off('conversation:new')
      s.off('message:new')
    }
  }, [qc])

  return query
}

// ── Single conversation ───────────────────────────────────────

export function useConversation(id: string) {
  return useQuery({
    queryKey: msgKeys.conversation(id),
    queryFn: async () => {
      const { data } = await api.get<{ data: Conversation }>(`/conversations/${id}`)
      return data.data
    },
    enabled: !!id,
  })
}

// ── Messages (infinite scroll) ────────────────────────────────

export function useMessages(conversationId: string) {
  const qc = useQueryClient()
  const socketRef = useRef<ReturnType<typeof getSocket> | null>(null)

  const query = useQuery({
    queryKey: msgKeys.messages(conversationId),
    queryFn: async () => {
      const { data } = await api.get<{ data: Message[]; pagination: PaginationMeta }>(
        `/conversations/${conversationId}/messages?limit=50`,
      )
      // API returns newest-first; reverse for display (oldest at top)
      return { ...data, data: [...data.data].reverse() }
    },
    enabled: !!conversationId,
  })

  // ── Real-time: join room, receive messages ─────────────────
  useEffect(() => {
    if (!conversationId) return

    const s = connectSocket()
    socketRef.current = s

    s.emit('conversation:join', { conversationId })

    s.on('message:new', (msg: Message) => {
      if (msg.conversationId !== conversationId) return
      qc.setQueryData(
        msgKeys.messages(conversationId),
        (old: { data: Message[]; pagination: PaginationMeta } | undefined) => {
          if (!old) return old
          const exists = old.data.some((m: Message) => m.id === msg.id)
          if (exists) return old
          return { ...old, data: [...old.data, msg] }
        },
      )
    })

    // Mark as read when entering the conversation
    s.emit('message:read', { conversationId })
    void api.patch(`/conversations/${conversationId}/read`)

    return () => {
      s.emit('conversation:leave', { conversationId })
      s.off('message:new')
    }
  }, [conversationId, qc])

  return query
}

// ── Start conversation ────────────────────────────────────────

export function useStartConversation() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (input: { recipientId: string; listingId?: string; message: string }) => {
      const { data } = await api.post<{ data: { conversation: Conversation; message: Message; isNew: boolean } }>(
        '/conversations',
        input,
      )
      return data.data
    },
    onSuccess: () => void qc.invalidateQueries({ queryKey: msgKeys.conversations }),
  })
}

// ── Send message ──────────────────────────────────────────────

export function useSendMessage(conversationId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (content: string) => {
      const { data } = await api.post<{ data: Message }>(
        `/conversations/${conversationId}/messages`,
        { content },
      )
      return data.data
    },
    onSuccess: (msg) => {
      // Optimistically already added by socket; invalidate for consistency
      qc.setQueryData(
        msgKeys.messages(conversationId),
        (old: { data: Message[]; pagination: PaginationMeta } | undefined) => {
          if (!old) return old
          const exists = old.data.some((m: Message) => m.id === msg.id)
          if (exists) return old
          return { ...old, data: [...old.data, msg] }
        },
      )
      void qc.invalidateQueries({ queryKey: msgKeys.conversations })
    },
  })
}

// ── Unread count ──────────────────────────────────────────────

export function useUnreadCount() {
  const qc = useQueryClient()

  const query = useQuery({
    queryKey: msgKeys.unread,
    queryFn: async () => {
      const { data } = await api.get<{ data: { total: number } }>('/conversations/unread-count')
      return data.data.total
    },
    refetchInterval: 60_000,
  })

  // Real-time: bump count on new message
  useEffect(() => {
    const s = connectSocket()
    s.on('message:new', () => void qc.invalidateQueries({ queryKey: msgKeys.unread }))
    return () => { s.off('message:new') }
  }, [qc])

  return query
}

// ── Notifications ─────────────────────────────────────────────

export interface Notification {
  id: string; userId: string; type: string; title: string; body: string
  data: Record<string, string> | null; isRead: boolean; createdAt: string
}

export const notifKeys = {
  list:   ['notifications'] as const,
  unread: ['notifications', 'unread'] as const,
}

export function useNotifications() {
  return useQuery({
    queryKey: notifKeys.list,
    queryFn: async () => {
      const { data } = await api.get<{ data: Notification[]; pagination: PaginationMeta }>('/notifications?limit=30')
      return data
    },
    refetchInterval: 60_000,
  })
}

export function useNotificationUnreadCount() {
  const qc = useQueryClient()

  const query = useQuery({
    queryKey: notifKeys.unread,
    queryFn: async () => {
      const { data } = await api.get<{ data: { count: number } }>('/notifications/unread-count')
      return data.data.count
    },
  })

  useEffect(() => {
    const s = connectSocket()
    s.on('notification:new', () => {
      void qc.invalidateQueries({ queryKey: notifKeys.list })
      void qc.invalidateQueries({ queryKey: notifKeys.unread })
    })
    return () => { s.off('notification:new') }
  }, [qc])

  return query
}

export function useMarkNotificationRead() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => api.patch(`/notifications/${id}/read`),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: notifKeys.list })
      void qc.invalidateQueries({ queryKey: notifKeys.unread })
    },
  })
}

export function useMarkAllNotificationsRead() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: () => api.patch('/notifications/read-all'),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: notifKeys.list })
      void qc.invalidateQueries({ queryKey: notifKeys.unread })
    },
  })
}
