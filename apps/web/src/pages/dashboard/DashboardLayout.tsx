import { NavLink, Outlet, Link } from 'react-router-dom'
import {
  LayoutDashboard, ListPlus, ShoppingBag, User,
  MessageSquare, Heart, Package, Store,
} from 'lucide-react'
import { useMe } from '@/hooks/useAuth'
import { useMySellerProfile } from '@/hooks/useSellers'
import { cn } from '@/lib/utils'
import { BrandLogo } from '@/components/brand/BrandLogo'
import { Navbar } from '@/components/layout/Navbar'

export function SellerDashboardLayout() {
  const { data: user }   = useMe()
  const { data: seller } = useMySellerProfile()
  const isSeller = !!(user?.roles.includes('SELLER') && seller)

  const navItems = [
    { to: '/dashboard',              label: 'Overview',    icon: LayoutDashboard, end: true  },
    ...(isSeller ? [
      { to: '/dashboard/listings',     label: 'My Listings', icon: ShoppingBag,   end: false },
      { to: '/dashboard/listings/new', label: 'Post New Ad', icon: ListPlus,      end: false },
    ] : []),
    { to: '/dashboard/orders',       label: 'Orders',      icon: Package,         end: false },
    { to: '/conversations',          label: 'Messages',    icon: MessageSquare,   end: false },
    { to: '/favorites',              label: 'Saved',       icon: Heart,           end: false },
    { to: '/dashboard/profile',      label: 'Profile',     icon: User,            end: false },
  ]

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <Navbar />
      <div className="container py-6 flex-1">
        {/* Mobile dashboard quick nav */}
        <div className="flex md:hidden gap-1.5 overflow-x-auto pb-3 mb-4">
          {navItems.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) => cn(
                'flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap border transition-colors',
                isActive
                  ? 'bg-[#E9F6EF] text-[#075C3D] border-[#087A50]/30'
                  : 'bg-white text-gray-600 border-gray-200',
              )}
            >
              <Icon size={13} />
              {label}
            </NavLink>
          ))}
        </div>

        <div className="flex gap-6 items-start">

          {/* ── Sidebar ──────────────────────────────────────── */}
          <aside className="hidden md:flex flex-col w-60 shrink-0 sticky top-24 gap-2">

            {/* Brand logo */}
            <div className="bg-white rounded-2xl border border-gray-100 shadow-card px-4 py-2 mb-1 flex items-center justify-center">
              <BrandLogo size="sm" variant="plain" />
            </div>

            {/* User profile card */}
            <div className="bg-white rounded-2xl border border-gray-100 shadow-card p-4 mb-1">
              <div className="flex items-center gap-3">
                <div
                  className="w-10 h-10 rounded-xl flex items-center justify-center text-white font-bold text-base shrink-0"
                  style={{ backgroundColor: '#087A50' }}
                >
                  {user?.firstName[0]?.toUpperCase()}
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-gray-900 truncate">{user?.firstName} {user?.lastName}</p>
                  <p className="text-xs text-gray-400 truncate">{user?.email ?? user?.phone}</p>
                </div>
              </div>
            </div>

            {/* Navigation */}
            <div className="bg-white rounded-2xl border border-gray-100 shadow-card p-2">
              {navItems.map(({ to, label, icon: Icon, end }) => (
                <NavLink
                  key={to}
                  to={to}
                  end={end}
                  className={({ isActive }) => cn(
                    'flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors',
                    isActive
                      ? 'font-semibold'
                      : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900',
                  )}
                  style={({ isActive }) => isActive
                    ? { backgroundColor: '#E9F6EF', color: '#075C3D' }
                    : {}
                  }
                >
                  {({ isActive }) => (
                    <>
                      <span className="shrink-0" style={{ color: isActive ? '#087A50' : '#9ca3af' }}>
                        <Icon size={16} />
                      </span>
                      {label}
                    </>
                  )}
                </NavLink>
              ))}
            </div>

            {/* Start Selling CTA — only for non-sellers */}
            {user && !isSeller && (
              <Link
                to="/dashboard/become-seller"
                className="flex items-center gap-3 bg-accent-500 hover:bg-accent-600 text-white rounded-2xl p-4 shadow-sm transition-colors"
              >
                <Store size={18} className="shrink-0" />
                <div>
                  <p className="text-sm font-bold">Start Selling</p>
                  <p className="text-xs text-white/80">Set up your store</p>
                </div>
              </Link>
            )}
          </aside>

          {/* ── Main content ─────────────────────────────────── */}
          <main className="flex-1 min-w-0">
            <Outlet />
          </main>

        </div>
      </div>
    </div>
  )
}
