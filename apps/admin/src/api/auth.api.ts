import { apiClient } from './client'

export interface AdminUser {
  id: string
  email: string
  firstName: string
  lastName: string
  roles: string[] | Array<{ role: string }>
}

export interface LoginResponse {
  user: AdminUser
  tokens: {
    accessToken: string
    refreshToken: string
  }
}

export async function loginAdmin(email: string, password: string): Promise<LoginResponse> {
  const res = await apiClient.post<{ success: boolean; data: LoginResponse }>('/auth/login', {
    identifier: email,
    password,
  })
  return res.data.data
}

export async function fetchCurrentAdmin(): Promise<AdminUser> {
  const res = await apiClient.get<{ success: boolean; data: AdminUser }>('/auth/me')
  return res.data.data
}
