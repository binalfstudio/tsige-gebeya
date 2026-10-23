// =============================================================
// Messages Module Types
// =============================================================

export interface StartConversationInput {
  /** The other participant (seller or buyer) */
  recipientId: string
  /** Optional: the listing this conversation is about */
  listingId?: string
  /** First message content */
  message: string
}

export interface SendMessageInput {
  content: string
}

export interface ConversationResponse {
  id: string
  listingId: string | null
  lastMessageAt: string | null
  createdAt: string
  participants: Array<{
    userId:      string
    unreadCount: number
    isBlocked:   boolean
    lastReadAt:  string | null
    user: {
      id:        string
      firstName: string
      lastName:  string
      avatarUrl: string | null
    }
  }>
  lastMessage?: {
    id:        string
    content:   string
    senderId:  string
    createdAt: string
  } | null
  listing?: {
    id:    string
    title: string
    price: number
    images: Array<{ url: string; thumbnailUrl: string | null }>
  } | null
  unreadCount: number
}

export interface MessageResponse {
  id:             string
  conversationId: string
  senderId:       string
  content:        string
  status:         string
  isDeleted:      boolean
  createdAt:      string
  sender: {
    id:        string
    firstName: string
    lastName:  string
    avatarUrl: string | null
  }
}
