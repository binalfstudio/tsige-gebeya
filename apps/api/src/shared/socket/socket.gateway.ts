// =============================================================
// Socket.IO Gateway
// Handles real-time messaging between buyers and sellers.
//
// Architecture:
//   Client connects with JWT in handshake auth
//   → Gateway verifies JWT, attaches userId to socket
//   → Client joins room: "user:<userId>" for private events
//   → Client joins room: "conversation:<id>" when viewing chat
//
// Events emitted by server:
//   message:new      — new message in a conversation
//   message:read     — messages marked as read
//   conversation:new — a new conversation was started with user
//
// Events received from client:
//   conversation:join  { conversationId }
//   conversation:leave { conversationId }
//   message:send       { conversationId, content }
//   message:read       { conversationId }
// =============================================================

import { Server as HttpServer } from 'http'
import { Server as SocketServer, Socket } from 'socket.io'
import jwt from 'jsonwebtoken'
import { config, corsOrigins } from '@/config'
import { logger } from '@/shared/utils/logger'
import { prisma } from '@/prisma'

interface AuthSocket extends Socket {
  userId: string
}

interface JwtPayload {
  sub: string
  roles: string[]
  iat: number
  exp: number
}

let io: SocketServer | null = null

export function initSocketGateway(httpServer: HttpServer): SocketServer {
  io = new SocketServer(httpServer, {
    cors: {
      origin: corsOrigins,
      credentials: true,
      methods: ['GET', 'POST'],
    },
    pingTimeout:  60000,
    pingInterval: 25000,
  })

  // ── Authentication middleware ─────────────────────────────
  io.use((socket, next) => {
    const auth     = socket.handshake.auth as Record<string, unknown>
    const rawToken = auth['token']
    const rawAuth  = socket.handshake.headers['authorization']
    const token    =
      (typeof rawToken === 'string' ? rawToken : undefined) ??
      (typeof rawAuth  === 'string' ? rawAuth.replace('Bearer ', '') : undefined)

    if (!token) {
      return next(new Error('Authentication required'))
    }

    try {
      const payload = jwt.verify(token, config.JWT_SECRET) as JwtPayload
      ;(socket as AuthSocket).userId = payload.sub
      next()
    } catch {
      next(new Error('Invalid or expired token'))
    }
  })

  // ── Connection handler ────────────────────────────────────
  io.on('connection', (rawSocket) => {
    const socket = rawSocket as AuthSocket
    const userId = socket.userId

    logger.debug({ userId, socketId: socket.id }, 'Socket connected')

    // Every user joins their private room so they can receive direct events
    void socket.join(`user:${userId}`)

    // ── Join a conversation room ──────────────────────────
    socket.on('conversation:join', async ({ conversationId }: { conversationId: string }) => {
      // Verify the user is a participant before joining the room
      const participant = await prisma.conversationParticipant.findUnique({
        where: { conversationId_userId: { conversationId, userId } },
        select: { id: true },
      }).catch(() => null)

      if (!participant) {
        socket.emit('error', { code: 'FORBIDDEN', message: 'Not a participant in this conversation' })
        return
      }

      void socket.join(`conversation:${conversationId}`)
      logger.debug({ userId, conversationId }, 'Joined conversation room')
    })

    // ── Leave a conversation room ─────────────────────────
    socket.on('conversation:leave', ({ conversationId }: { conversationId: string }) => {
      void socket.leave(`conversation:${conversationId}`)
    })

    // ── Mark messages as read ─────────────────────────────
    socket.on('message:read', async ({ conversationId }: { conversationId: string }) => {
      try {
        await prisma.conversationParticipant.updateMany({
          where:  { conversationId, userId },
          data:   { unreadCount: 0, lastReadAt: new Date() },
        })

        // Notify other participants that this user read the messages
        socket.to(`conversation:${conversationId}`).emit('message:read', {
          conversationId,
          readBy: userId,
          readAt: new Date().toISOString(),
        })
      } catch (err) {
        logger.error({ err, conversationId }, 'Failed to mark messages as read')
      }
    })

    // ── Disconnect ────────────────────────────────────────
    socket.on('disconnect', (reason) => {
      logger.debug({ userId, socketId: socket.id, reason }, 'Socket disconnected')
    })

    socket.on('error', (err) => {
      logger.error({ userId, socketId: socket.id, err: err.message }, 'Socket error')
    })
  })

  logger.info('Socket.IO gateway initialized')
  return io
}

// ── Helpers for emitting events from services ─────────────────

/**
 * Emit a new message to all participants in a conversation room.
 * Called by the messages service after persisting the message.
 */
export function emitNewMessage(conversationId: string, message: unknown): void {
  if (!io) return
  io.to(`conversation:${conversationId}`).emit('message:new', message)
}

/**
 * Emit a new conversation event to a specific user's private room.
 * Called when a buyer starts a new conversation with a seller.
 */
export function emitNewConversation(userId: string, conversation: unknown): void {
  if (!io) return
  io.to(`user:${userId}`).emit('conversation:new', conversation)
}

/**
 * Get number of connected sockets for a user (useful for presence).
 */
export async function getUserSocketCount(userId: string): Promise<number> {
  if (!io) return 0
  const sockets = await io.in(`user:${userId}`).fetchSockets()
  return sockets.length
}

export function getSocketIO(): SocketServer | null {
  return io
}
