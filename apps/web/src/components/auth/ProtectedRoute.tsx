import { Navigate, useLocation } from 'react-router-dom'
import { useMe } from '@/hooks/useAuth'
import { tokenStorage } from '@/lib/api'
import { PageSpinner } from '@/components/ui/Spinner'

interface ProtectedRouteProps {
  children:      React.ReactNode
  requireSeller?: boolean
}

export function ProtectedRoute({ children, requireSeller }: ProtectedRouteProps) {
  const location  = useLocation()
  const hasToken  = !!tokenStorage.getAccess()
  const { data: user, isLoading } = useMe()

  if (!hasToken) {
    return <Navigate to="/auth/login" state={{ from: location.pathname }} replace />
  }

  if (isLoading) return <PageSpinner />

  if (!user) {
    return <Navigate to="/auth/login" state={{ from: location.pathname }} replace />
  }

  if (requireSeller && !user.roles.includes('SELLER')) {
    return <Navigate to="/dashboard/become-seller" replace />
  }

  return <>{children}</>
}
