import { useEffect } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useMe } from '@/hooks/useAuth'
import { connectSocket, disconnectSocket } from '@/lib/socket'
import { conversationKeys } from '@/hooks/useConversations'
import { notificationKeys } from '@/hooks/useNotifications'

interface IncomingMessage {
  id: string
  conversationId: string
  senderId: string
  content: string
  status: string
  isDeleted: boolean
  createdAt: string
  sender: { id: string; firstName: string; lastName: string; avatarUrl: string | null }
}

/**
 * Keeps React Query caches in sync with the backend Socket.IO gateway.
 * Mounted once at the app root — opens a socket while a user session
 * exists and closes it on logout.
 */
export function useRealtimeSync(): void {
  const { data: me } = useMe()
  const qc = useQueryClient()
  const userId = me?.id

  useEffect(() => {
    if (!userId) {
      disconnectSocket()
      return
    }

    const socket = connectSocket()

    const onNewMessage = (msg: IncomingMessage) => {
      // Append to the open conversation without a refetch. Dedupe against
      // the sender's own optimistic append.
      qc.setQueryData(
        conversationKeys.messages(msg.conversationId),
        (old: IncomingMessage[] | undefined) => {
          if (!Array.isArray(old)) return old
          if (old.some((m) => m.id === msg.id)) return old
          return [...old, msg]
        },
      )
      void qc.invalidateQueries({ queryKey: conversationKeys.list })
      void qc.invalidateQueries({ queryKey: notificationKeys.all })
    }

    const onConversationNew = () => void qc.invalidateQueries({ queryKey: conversationKeys.list })
    const onNotificationNew = () => void qc.invalidateQueries({ queryKey: notificationKeys.all })
    const onMessageRead = () => void qc.invalidateQueries({ queryKey: conversationKeys.list })

    socket.on('message:new', onNewMessage)
    socket.on('conversation:new', onConversationNew)
    socket.on('notification:new', onNotificationNew)
    socket.on('message:read', onMessageRead)

    return () => {
      socket.off('message:new', onNewMessage)
      socket.off('conversation:new', onConversationNew)
      socket.off('notification:new', onNotificationNew)
      socket.off('message:read', onMessageRead)
      disconnectSocket()
    }
  }, [userId, qc])
}
