import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api, tokenStorage } from '@/lib/api'

// ── Types ─────────────────────────────────────────────────────

export interface User {
  id: string
  email: string | null
  phone: string | null
  firstName: string
  lastName: string
  avatarUrl: string | null
  preferredLanguage: string
  status: string
  emailVerified: boolean
  phoneVerified: boolean
  roles: string[]
  createdAt: string
}

export interface AuthTokens {
  accessToken:  string
  refreshToken: string
}

// ── Query keys ────────────────────────────────────────────────

export const authKeys = {
  me: ['auth', 'me'] as const,
}

// ── Get current user ──────────────────────────────────────────

export function useMe() {
  return useQuery({
    queryKey: authKeys.me,
    queryFn: async () => {
      const { data } = await api.get<{ data: User }>('/auth/me')
      return data.data
    },
    enabled: !!tokenStorage.getAccess(),
    retry: false,
  })
}

// ── Login ─────────────────────────────────────────────────────

export function useLogin() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (input: { identifier: string; password: string }) => {
      const { data } = await api.post<{ data: { tokens: AuthTokens; user: User } }>('/auth/login', input)
      return data.data
    },
    onSuccess: ({ tokens, user }) => {
      tokenStorage.setTokens(tokens.accessToken, tokens.refreshToken)
      qc.setQueryData(authKeys.me, user)
    },
  })
}

// ── Register ──────────────────────────────────────────────────

export function useRegister() {
  return useMutation({
    mutationFn: async (input: {
      email?: string
      phone?: string
      password: string
      firstName: string
      lastName: string
      preferredLanguage?: string
    }) => {
      const { data } = await api.post<{ data: { userId: string } }>('/auth/register', input)
      return data.data
    },
  })
}

// ── Verify email ──────────────────────────────────────────────

export function useVerifyEmail() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (input: { userId: string; code: string }) => {
      const { data } = await api.post<{ data: { tokens: AuthTokens; user: User } }>('/auth/verify-email', input)
      return data.data
    },
    onSuccess: ({ tokens, user }) => {
      tokenStorage.setTokens(tokens.accessToken, tokens.refreshToken)
      qc.setQueryData(authKeys.me, user)
    },
  })
}

// ── Logout ────────────────────────────────────────────────────

export function useLogout() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async () => {
      const refresh = tokenStorage.getRefresh()
      if (refresh) {
        await api.post('/auth/logout', { refreshToken: refresh }).catch(() => {})
      }
    },
    onSettled: () => {
      tokenStorage.clear()
      qc.clear()
    },
  })
}

// ── Forgot password ───────────────────────────────────────────

export function useForgotPassword() {
  return useMutation({
    mutationFn: (input: { identifier: string }) =>
      api.post('/auth/forgot-password', input),
  })
}

// ── Reset password ────────────────────────────────────────────

export function useResetPassword() {
  return useMutation({
    mutationFn: (input: { token: string; password: string; confirmPassword: string }) =>
      api.post('/auth/reset-password', input),
  })
}

// ── Helpers ───────────────────────────────────────────────────

export function useIsAuthenticated(): boolean {
  return !!tokenStorage.getAccess()
}

export function useIsSeller(user?: User | null): boolean {
  return user?.roles.includes('SELLER') ?? false
}

export function useIsAdmin(user?: User | null): boolean {
  return user?.roles.some((r) => ['ADMIN', 'SUPER_ADMIN'].includes(r)) ?? false
}
