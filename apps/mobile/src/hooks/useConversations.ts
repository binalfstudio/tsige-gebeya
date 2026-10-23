import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '@/lib/api'
import { useMe } from '@/hooks/useAuth'

export interface ConversationParticipant {
  userId: string
  unreadCount: number
  user: { id: string; firstName: string; lastName: string; avatarUrl: string | null }
}

export interface ConversationListing {
  id: string
  title: string
  price: number
  images: Array<{ url: string; thumbnailUrl: string | null }>
}

export interface Conversation {
  id: string
  listingId: string | null
  lastMessageAt: string | null
  createdAt: string
  participants: ConversationParticipant[]
  listing: ConversationListing | null
  lastMessage: { id: string; content: string; senderId: string; createdAt: string } | null
  unreadCount: number
}

// Query keys are shared so realtime updates can target the list
// without disturbing the open conversation's message cache.
export const conversationKeys = {
  list: ['conversations', 'list'] as const,
  messages: (conversationId: string) => ['conversations', conversationId, 'messages'] as const,
}

export function useConversations() {
  const { data: me } = useMe()
  return useQuery({
    queryKey: conversationKeys.list,
    queryFn: async () => {
      const { data } = await api.get<{ data: Conversation[] }>('/conversations')
      return data.data
    },
    enabled: !!me,
  })
}

export function useStartConversation() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (input: {
      recipientId: string
      listingId?: string
      message: string
    }): Promise<{ id: string }> => {
      const { data } = await api.post<{ data: { id: string } }>('/conversations', input)
      return data.data
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: conversationKeys.list })
    },
  })
}
