import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api, tokenStorage } from '@/lib/api'
import { setPersistedLanguage, isAppLanguage } from '@/localization'
import { useEffect, useState } from 'react'

export interface User {
  id: string; email: string | null; phone: string | null
  firstName: string; lastName: string; avatarUrl: string | null
  preferredLanguage: string; status: string
  emailVerified: boolean; phoneVerified: boolean
  roles: string[]; createdAt: string
}

export const authKeys = { me: ['auth', 'me'] as const }

export function useMe() {
  const [hasToken, setHasToken] = useState<boolean | null>(null)

  useEffect(() => {
    tokenStorage.getAccess().then((t) => setHasToken(!!t))
  }, [])

  return useQuery({
    queryKey: authKeys.me,
    queryFn: async () => {
      const { data } = await api.get<{ data: User }>('/auth/me')
      return data.data
    },
    enabled: hasToken === true,
    retry: false,
  })
}

export function useLogin() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (input: { identifier: string; password: string }) => {
      const { data } = await api.post<{ data: { tokens: { accessToken: string; refreshToken: string }; user: User } }>('/auth/login', input)
      return data.data
    },
    onSuccess: async ({ tokens, user }) => {
      await tokenStorage.setTokens(tokens.accessToken, tokens.refreshToken)
      qc.setQueryData(authKeys.me, user)
      // Honour the language saved on the user's account.
      if (isAppLanguage(user.preferredLanguage)) {
        await setPersistedLanguage(user.preferredLanguage)
      }
    },
  })
}

export function useUpdateProfile() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (input: {
      firstName?: string; lastName?: string; avatarUrl?: string | null
      preferredLanguage?: 'en' | 'am'
    }) => {
      const { data } = await api.patch<{ data: User }>('/users/me', input)
      return data.data
    },
    onSuccess: (user) => qc.setQueryData(authKeys.me, user),
  })
}

export function useRegister() {
  return useMutation({
    mutationFn: async (input: {
      email?: string; phone?: string; password: string
      firstName: string; lastName: string; preferredLanguage?: string
      role?: 'BUYER' | 'SELLER'; businessName?: string
    }) => {
      const { data } = await api.post<{ data: { userId: string } }>('/auth/register', input)
      return data.data
    },
  })
}

export function useVerifyEmail() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (input: { userId: string; code: string }) => {
      const { data } = await api.post<{ data: { tokens: { accessToken: string; refreshToken: string }; user: User } }>('/auth/verify-email', input)
      return data.data
    },
    onSuccess: async ({ tokens, user }) => {
      await tokenStorage.setTokens(tokens.accessToken, tokens.refreshToken)
      qc.setQueryData(authKeys.me, user)
    },
  })
}

export function useLogout() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async () => {
      const refresh = await tokenStorage.getRefresh()
      if (refresh) await api.post('/auth/logout', { refreshToken: refresh }).catch(() => {})
    },
    onSettled: async () => {
      await tokenStorage.clear()
      qc.clear()
    },
  })
}

export function useIsSeller(user?: User | null): boolean {
  return user?.roles.includes('SELLER') ?? false
}

export function useChangePassword() {
  return useMutation({
    mutationFn: async (input: { currentPassword: string; newPassword: string }) => {
      await api.post('/users/me/change-password', input)
    },
  })
}

export function useGoogleLogin() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (code: string) => {
      const { data } = await api.post<{
        data: { tokens: { accessToken: string; refreshToken: string }; user: User }
      }>('/auth/google/exchange', { code })
      return data.data
    },
    onSuccess: async ({ tokens, user }) => {
      await tokenStorage.setTokens(tokens.accessToken, tokens.refreshToken)
      qc.setQueryData(authKeys.me, user)
      if (isAppLanguage(user.preferredLanguage)) {
        await setPersistedLanguage(user.preferredLanguage)
      }
    },
  })
}
