import { NavLink, Outlet } from 'react-router-dom'
import { LayoutDashboard, ListPlus, ShoppingBag, User, MessageSquare, Heart } from 'lucide-react'
import { useMe } from '@/hooks/useAuth'
import { cn } from '@/lib/utils'

const navItems = [
  { to: '/dashboard',             label: 'Overview',     icon: LayoutDashboard, end: true },
  { to: '/dashboard/listings',    label: 'My Listings',  icon: ShoppingBag },
  { to: '/dashboard/listings/new',label: 'Post New Ad',  icon: ListPlus },
  { to: '/conversations',         label: 'Messages',     icon: MessageSquare },
  { to: '/favorites',             label: 'Saved',        icon: Heart },
  { to: '/dashboard/profile',     label: 'Profile',      icon: User },
]

export function SellerDashboardLayout() {
  const { data: user } = useMe()
  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container py-6">
        <div className="flex gap-6 items-start">
          {/* Sidebar */}
          <aside className="hidden md:flex flex-col w-56 shrink-0 sticky top-24 gap-2">
            {/* Avatar */}
            <div className="bg-white rounded-2xl border border-gray-100 shadow-card p-4 mb-1">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-accent-500 flex items-center justify-center text-white font-bold text-base shrink-0">
                  {user?.firstName[0]?.toUpperCase()}
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-gray-900 truncate">{user?.firstName} {user?.lastName}</p>
                  <p className="text-xs text-gray-400 truncate">{user?.email ?? user?.phone}</p>
                </div>
              </div>
            </div>

            {/* Nav */}
            <div className="bg-white rounded-2xl border border-gray-100 shadow-card p-2">
              {navItems.map(({ to, label, icon: Icon, end }) => (
                <NavLink
                  key={to}
                  to={to}
                  end={end}
                  className={({ isActive }) => cn(
                    'flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors',
                    isActive
                      ? 'bg-accent-50 text-accent-700 font-semibold'
                      : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900',
                  )}
                >
                  {({ isActive }) => (
                    <>
                      <span className={cn('shrink-0', isActive ? 'text-accent-500' : 'text-gray-400')}>
                        <Icon size={16} />
                      </span>
                      {label}
                    </>
                  )}
                </NavLink>
              ))}
            </div>
          </aside>

          {/* Main */}
          <main className="flex-1 min-w-0">
            <Outlet />
          </main>
        </div>
      </div>
    </div>
  )
}
