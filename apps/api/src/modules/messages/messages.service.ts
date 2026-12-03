// =============================================================
// Messages Service
// Handles conversation creation, message sending, and retrieval.
// After each message is persisted, the socket gateway is called
// to emit real-time events to all room participants.
// =============================================================

import { MessageStatus, NotificationType } from '@prisma/client'
import { prisma } from '@/prisma'
import {
  NotFoundError,
  ForbiddenError,
  BusinessError,
} from '@/shared/utils/errors'
import { parsePagination } from '@/shared/utils/pagination'
import { emitNewMessage, emitNewConversation } from '@/shared/socket/socket.gateway'
import { logger } from '@/shared/utils/logger'
import type { Request } from 'express'
import type { StartConversationInput, SendMessageInput } from './messages.types'

// ── Shared selects ─────────────────────────────────────────────

const PARTICIPANT_SELECT = {
  userId:     true,
  unreadCount:true,
  isBlocked:  true,
  lastReadAt: true,
  user: {
    select: {
      id:        true,
      firstName: true,
      lastName:  true,
      avatarUrl: true,
    },
  },
} as const

const CONVERSATION_SELECT = {
  id:           true,
  listingId:    true,
  lastMessageAt:true,
  createdAt:    true,
  participants: { select: PARTICIPANT_SELECT },
  listing: {
    select: {
      id:    true,
      title: true,
      price: true,
      images: {
        where: { isPrimary: true },
        select: { url: true, thumbnailUrl: true },
        take: 1,
      },
    },
  },
} as const

const MESSAGE_SELECT = {
  id:             true,
  conversationId: true,
  senderId:       true,
  content:        true,
  status:         true,
  isDeleted:      true,
  createdAt:      true,
  sender: {
    select: {
      id:        true,
      firstName: true,
      lastName:  true,
      avatarUrl: true,
    },
  },
} as const

// ── Start a conversation ──────────────────────────────────────

export async function startConversation(
  senderId: string,
  input: StartConversationInput,
) {
  const { recipientId, listingId, message } = input

  if (senderId === recipientId) {
    throw new BusinessError('You cannot start a conversation with yourself.', 'CANNOT_MESSAGE_SELF')
  }

  // Verify recipient exists
  const recipient = await prisma.user.findUnique({
    where:  { id: recipientId },
    select: { id: true, firstName: true },
  })
  if (!recipient) throw new NotFoundError('User not found.', 'USER_NOT_FOUND')

  // Check if a conversation between these two already exists for this listing
  const existingConv = await prisma.conversation.findFirst({
    where: {
      listingId: listingId ?? null,
      participants: {
        every: { userId: { in: [senderId, recipientId] } },
      },
    },
    include: { participants: { select: PARTICIPANT_SELECT } },
  })

  if (existingConv) {
    // Reuse existing conversation — just send the message
    const msg = await createMessage(existingConv.id, senderId, message)
    return { id: existingConv.id, conversation: existingConv, message: msg, isNew: false }
  }

  // Create new conversation + first message in a transaction
  const result = await prisma.$transaction(async (tx) => {
    const conv = await tx.conversation.create({
      data: {
        listingId: listingId ?? null,
        participants: {
          create: [
            { userId: senderId,     unreadCount: 0 },
            { userId: recipientId,  unreadCount: 1 },
          ],
        },
      },
      include: { participants: { select: PARTICIPANT_SELECT } },
    })

    const msg = await tx.message.create({
      data: {
        conversationId: conv.id,
        senderId,
        content: message,
        status: MessageStatus.SENT,
      },
      select: MESSAGE_SELECT,
    })

    await tx.conversation.update({
      where: { id: conv.id },
      data:  { lastMessageAt: new Date() },
    })

    return { conv, msg }
  })

  // Emit real-time events
  const convWithListing = await prisma.conversation.findUnique({
    where:   { id: result.conv.id },
    select:  CONVERSATION_SELECT,
  })

  emitNewConversation(recipientId, convWithListing)
  emitNewMessage(result.conv.id, result.msg)

  // Create in-app notification for recipient
  await createMessageNotification(
    recipientId,
    result.conv.id,
    result.msg.sender.firstName,
    message,
  )

  logger.info({ senderId, recipientId, convId: result.conv.id }, 'Conversation started')
  return { id: result.conv.id, conversation: result.conv, message: result.msg, isNew: true }
}

// ── Send a message ────────────────────────────────────────────

export async function sendMessage(
  conversationId: string,
  senderId: string,
  input: SendMessageInput,
) {
  // Verify sender is a participant
  const participant = await prisma.conversationParticipant.findUnique({
    where:  { conversationId_userId: { conversationId, userId: senderId } },
    select: { id: true, isBlocked: true },
  })
  if (!participant) {
    throw new ForbiddenError('You are not a participant in this conversation.', 'FORBIDDEN')
  }
  if (participant.isBlocked) {
    throw new BusinessError('You have been blocked in this conversation.', 'USER_BLOCKED')
  }

  const message = await createMessage(conversationId, senderId, input.content)

  // Increment unread count for other participants
  await prisma.conversationParticipant.updateMany({
    where: { conversationId, userId: { not: senderId } },
    data:  { unreadCount: { increment: 1 } },
  })

  // Update conversation timestamp
  await prisma.conversation.update({
    where: { id: conversationId },
    data:  { lastMessageAt: new Date() },
  })

  // Emit real-time event
  emitNewMessage(conversationId, message)

  // Notify other participants
  const otherParticipants = await prisma.conversationParticipant.findMany({
    where:  { conversationId, userId: { not: senderId } },
    select: { userId: true },
  })

  await Promise.all(
    otherParticipants.map((p) =>
      createMessageNotification(p.userId, conversationId, message.sender.firstName, input.content),
    ),
  )

  return message
}

// ── Get conversations ─────────────────────────────────────────

export async function getConversations(userId: string, req: Request) {
  const { page, limit, skip } = parsePagination(req)

  const [conversations, total] = await prisma.$transaction([
    prisma.conversation.findMany({
      where: {
        participants: { some: { userId } },
      },
      select: {
        ...CONVERSATION_SELECT,
        messages: {
          orderBy: { createdAt: 'desc' },
          take: 1,
          select: {
            id:        true,
            content:   true,
            senderId:  true,
            createdAt: true,
          },
        },
      },
      orderBy: { lastMessageAt: 'desc' },
      skip,
      take: limit,
    }),
    prisma.conversation.count({
      where: { participants: { some: { userId } } },
    }),
  ])

  // Attach lastMessage and per-user unreadCount
  const result = conversations.map((conv) => {
    const myParticipant = conv.participants.find((p) => p.userId === userId)
    return {
      ...conv,
      lastMessage: conv.messages[0] ?? null,
      unreadCount: myParticipant?.unreadCount ?? 0,
    }
  })

  return { conversations: result, page, limit, total }
}

// ── Get messages in a conversation ────────────────────────────

export async function getMessages(
  conversationId: string,
  userId: string,
  req: Request,
) {
  // Verify participant
  const participant = await prisma.conversationParticipant.findUnique({
    where:  { conversationId_userId: { conversationId, userId } },
    select: { id: true },
  })
  if (!participant) {
    throw new ForbiddenError('You are not a participant in this conversation.', 'FORBIDDEN')
  }

  const { page, limit, skip } = parsePagination(req)

  const [messages, total] = await prisma.$transaction([
    prisma.message.findMany({
      where:   { conversationId, isDeleted: false },
      select:  MESSAGE_SELECT,
      orderBy: { createdAt: 'desc' },   // newest first (client reverses for display)
      skip,
      take: limit,
    }),
    prisma.message.count({
      where: { conversationId, isDeleted: false },
    }),
  ])

  // Mark messages as read for this user
  await prisma.conversationParticipant.update({
    where: { conversationId_userId: { conversationId, userId } },
    data:  { unreadCount: 0, lastReadAt: new Date() },
  })

  return { messages, page, limit, total }
}

// ── Get single conversation ───────────────────────────────────

export async function getConversation(conversationId: string, userId: string) {
  const conv = await prisma.conversation.findUnique({
    where:  { id: conversationId },
    select: CONVERSATION_SELECT,
  })
  if (!conv) throw new NotFoundError('Conversation not found.', 'CONVERSATION_NOT_FOUND')

  const isParticipant = conv.participants.some((p) => p.userId === userId)
  if (!isParticipant) {
    throw new ForbiddenError('You are not a participant in this conversation.', 'FORBIDDEN')
  }

  return conv
}

// ── Mark conversation as read ─────────────────────────────────

export async function markConversationRead(
  conversationId: string,
  userId: string,
): Promise<void> {
  await prisma.conversationParticipant.update({
    where: { conversationId_userId: { conversationId, userId } },
    data:  { unreadCount: 0, lastReadAt: new Date() },
  })
}

// ── Total unread count across all conversations ───────────────

export async function getTotalUnread(userId: string): Promise<number> {
  const result = await prisma.conversationParticipant.aggregate({
    where: { userId },
    _sum:  { unreadCount: true },
  })
  return result._sum.unreadCount ?? 0
}

// ── Internal helpers ──────────────────────────────────────────

async function createMessage(
  conversationId: string,
  senderId: string,
  content: string,
) {
  return prisma.message.create({
    data: {
      conversationId,
      senderId,
      content,
      status: MessageStatus.SENT,
    },
    select: MESSAGE_SELECT,
  })
}

async function createMessageNotification(
  userId: string,
  conversationId: string,
  senderName: string,
  messagePreview: string,
): Promise<void> {
  const preview = messagePreview.length > 60
    ? messagePreview.slice(0, 57) + '…'
    : messagePreview

  await prisma.notification.create({
    data: {
      userId,
      type:  NotificationType.MESSAGE_RECEIVED,
      title: `New message from ${senderName}`,
      body:  preview,
      data:  { conversationId } as import('@prisma/client').Prisma.InputJsonValue,
    },
  }).catch(() => {
    // Notification creation is non-critical — never crash on failure
  })
}
