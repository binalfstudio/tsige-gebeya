import { QueryClientProvider } from '@tanstack/react-query'
import { ReactQueryDevtools }   from '@tanstack/react-query-devtools'
import { queryClient }          from '@/lib/queryClient'
import { AppRouter }            from './Router'
import { connectSocket, disconnectSocket } from '@/lib/socket'
import { tokenStorage } from '@/lib/api'
import { useEffect } from 'react'
import { isDev }                from './env'

export function App() {
  // Connect socket when user has a token; disconnect on logout
  useEffect(() => {
    if (tokenStorage.getAccess()) connectSocket()
    const handler = () => disconnectSocket()
    window.addEventListener('auth:logout', handler)
    return () => window.removeEventListener('auth:logout', handler)
  }, [])

  return (
    <QueryClientProvider client={queryClient}>
      <AppRouter />
      {isDev && <ReactQueryDevtools initialIsOpen={false} />}
    </QueryClientProvider>
  )
}
