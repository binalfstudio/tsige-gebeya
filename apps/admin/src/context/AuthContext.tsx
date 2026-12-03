import React, { createContext, useContext, useState, useEffect } from 'react'
import { AdminUser, loginAdmin, fetchCurrentAdmin } from '../api/auth.api'

interface AuthContextType {
  user: AdminUser | null
  isAuthenticated: boolean
  isAdmin: boolean
  loading: boolean
  login: (email: string, password: string) => Promise<void>
  logout: () => void
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

function checkAdminRole(user: AdminUser | null): boolean {
  if (!user || !user.roles) return false
  return user.roles.some((r) => {
    const roleStr = typeof r === 'string' ? r : r.role
    return roleStr === 'ADMIN' || roleStr === 'SUPER_ADMIN'
  })
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AdminUser | null>(() => {
    const saved = localStorage.getItem('admin_user')
    if (saved) {
      try {
        return JSON.parse(saved)
      } catch {
        return null
      }
    }
    return null
  })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const token = localStorage.getItem('admin_token')
    if (token) {
      fetchCurrentAdmin()
        .then((userData) => {
          setUser(userData)
          localStorage.setItem('admin_user', JSON.stringify(userData))
        })
        .catch(() => {
          localStorage.removeItem('admin_token')
          localStorage.removeItem('admin_user')
          setUser(null)
        })
        .finally(() => setLoading(false))
    } else {
      setLoading(false)
    }
  }, [])

  const login = async (email: string, password: string) => {
    const res = await loginAdmin(email, password)
    const hasAdminRole = checkAdminRole(res.user)
    if (!hasAdminRole) {
      throw new Error('Access denied: You do not have administrator privileges.')
    }
    localStorage.setItem('admin_token', res.tokens.accessToken)
    localStorage.setItem('admin_user', JSON.stringify(res.user))
    setUser(res.user)
  }

  const logout = () => {
    localStorage.removeItem('admin_token')
    localStorage.removeItem('admin_user')
    setUser(null)
    window.location.href = '/login'
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: Boolean(user && localStorage.getItem('admin_token')),
        isAdmin: checkAdminRole(user),
        loading,
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}
