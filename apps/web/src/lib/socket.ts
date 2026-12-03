// =============================================================
// Socket.IO Client — singleton
// Connects to the API with JWT auth from localStorage.
// Connection is lazy — only connects when explicitly called.
// =============================================================

import { io, type Socket } from 'socket.io-client'
import { API_ORIGIN } from '@/app/env'
import { tokenStorage } from './api'

let socket: Socket | null = null

export function getSocket(): Socket {
  if (socket && socket.connected) return socket

  const token = tokenStorage.getAccess()

  socket = io(API_ORIGIN || '/', {
    path: '/socket.io',
    auth: { token: token ?? '' },
    autoConnect: false,
    reconnection: true,
    reconnectionDelay:    1000,
    reconnectionAttempts: 5,
    transports: ['websocket', 'polling'],
  })

  return socket
}

export function connectSocket(): Socket {
  const s = getSocket()
  if (!s.connected) s.connect()
  return s
}

export function disconnectSocket(): void {
  socket?.disconnect()
  socket = null
}

export function updateSocketToken(): void {
  const token = tokenStorage.getAccess()
  if (socket) {
    socket.auth = { token: token ?? '' }
    if (socket.connected) {
      socket.disconnect()
      socket.connect()
    }
  }
}
