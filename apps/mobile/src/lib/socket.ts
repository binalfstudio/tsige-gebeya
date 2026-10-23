// =============================================================
// Realtime transport (Socket.IO)
// Connects to the existing API Socket.IO gateway. The backend
// authenticates the handshake with the JWT access token, so a
// socket is only opened while a session exists.
//
// The token is read from SecureStore on every (re)connection, so a
// rotated token after a refresh is picked up automatically.
// =============================================================

import { io, type Socket } from 'socket.io-client'
import { API_URL, tokenStorage } from '@/lib/api'

// Socket.IO is served from the API origin root, not under /api/v1
export const SOCKET_URL = API_URL.replace(/\/api\/v\d+\/?$/, '')

let socket: Socket | null = null

export function getSocket(): Socket | null {
  return socket
}

export function connectSocket(): Socket {
  if (socket) {
    if (!socket.connected) socket.connect()
    return socket
  }

  socket = io(SOCKET_URL, {
    auth: (cb) => {
      void tokenStorage.getAccess().then((token) => cb({ token: token ?? '' }))
    },
    transports: ['websocket'],
    reconnection: true,
    reconnectionDelay: 1000,
    reconnectionDelayMax: 5000,
  })

  return socket
}

export function disconnectSocket(): void {
  if (!socket) return
  socket.removeAllListeners()
  socket.disconnect()
  socket = null
}
