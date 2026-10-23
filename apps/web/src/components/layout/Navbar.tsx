import { useState, useRef, useEffect } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import {
  Heart, MessageSquare, PlusCircle, ShoppingBag,
  User, LogOut, LayoutDashboard, Menu, X, ChevronDown,
} from 'lucide-react'
import { useMe, useLogout, useIsSeller } from '@/hooks/useAuth'
import { Button } from '@/components/ui/Button'
import { SearchBar } from '@/components/search/SearchBar'
import { cn } from '@/lib/utils'

export function Navbar() {
  const { t, i18n } = useTranslation()
  const navigate    = useNavigate()
  const location    = useLocation()
  const { data: user } = useMe()
  const logout         = useLogout()
  const isSeller       = useIsSeller(user)

  const [mobileOpen,   setMobileOpen]   = useState(false)
  const [userMenuOpen, setUserMenuOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (!menuRef.current?.contains(e.target as Node)) setUserMenuOpen(false)
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  useEffect(() => setMobileOpen(false), [location.pathname])

  function handleLogout() {
    setUserMenuOpen(false)
    logout.mutate(undefined, { onSettled: () => navigate('/') })
  }

  const isAm = i18n.language === 'am'

  return (
    <header className="sticky top-0 z-50 bg-brand-800 border-b border-brand-700/50 shadow-nav">
      <div className="container">
        <div className="flex items-center h-16 gap-3">

          {/* ── Logo ─────────────────────────────────────── */}
          <Link to="/" className="flex items-center gap-2 shrink-0 group">
            <div className="w-8 h-8 rounded-xl bg-accent-500 flex items-center justify-center shadow group-hover:bg-accent-600 transition-colors">
              <ShoppingBag size={16} className="text-white" />
            </div>
            <span className="font-extrabold text-white text-lg tracking-tight hidden sm:block">
              Ethio<span className="text-accent-400">Market</span>
            </span>
          </Link>

          {/* ── Search ────────────────────────────────────── */}
          <div className="flex-1 hidden md:block max-w-lg mx-3">
            <SearchBar size="sm" />
          </div>

          {/* ── Actions ───────────────────────────────────── */}
          <div className="flex items-center gap-1 ml-auto">
            {/* Language */}
            <button
              onClick={() => void i18n.changeLanguage(isAm ? 'en' : 'am')}
              className="hidden lg:flex items-center px-2.5 py-1.5 text-xs font-semibold text-gray-300 hover:text-white hover:bg-white/10 rounded-lg transition-colors"
            >
              {isAm ? 'EN' : 'አማ'}
            </button>

            {user ? (
              <>
                {/* Post ad */}
                <Button
                  onClick={() => navigate('/dashboard/listings/new')}
                  size="sm"
                  className="hidden sm:flex bg-accent-500 hover:bg-accent-600 text-white border-0 mr-1"
                >
                  <PlusCircle size={14} />
                  <span className="hidden md:inline">{t('nav.sell')}</span>
                </Button>

                {/* Icon nav */}
                <DarkNavIcon to="/conversations" label="Messages">
                  <MessageSquare size={18} />
                </DarkNavIcon>
                <DarkNavIcon to="/favorites" label="Saved">
                  <Heart size={18} />
                </DarkNavIcon>

                {/* User dropdown */}
                <div className="relative ml-1" ref={menuRef}>
                  <button
                    onClick={() => setUserMenuOpen(v => !v)}
                    className={cn(
                      'flex items-center gap-1.5 pl-2 pr-2.5 py-1.5 rounded-xl transition-colors',
                      userMenuOpen ? 'bg-white/15' : 'hover:bg-white/10',
                    )}
                  >
                    <div className="w-7 h-7 rounded-lg bg-accent-500 flex items-center justify-center text-white text-xs font-bold shrink-0">
                      {user.firstName[0]?.toUpperCase()}
                    </div>
                    <ChevronDown size={12} className={cn('text-gray-400 hidden sm:block transition-transform duration-200', userMenuOpen && 'rotate-180')} />
                  </button>

                  {userMenuOpen && (
                    <div className="absolute right-0 top-full mt-2 w-56 bg-white rounded-2xl shadow-card-lg border border-gray-100 z-50 py-1.5 animate-in">
                      <div className="px-4 py-3 border-b border-gray-100">
                        <p className="text-sm font-bold text-gray-900 truncate">{user.firstName} {user.lastName}</p>
                        <p className="text-xs text-gray-400 mt-0.5 truncate">{user.email ?? user.phone}</p>
                      </div>
                      <div className="py-1">
                        <DropItem to="/dashboard"         icon={<LayoutDashboard size={14} />} label={t('nav.dashboard')}  onClick={() => setUserMenuOpen(false)} />
                        {isSeller && <DropItem to="/dashboard/listings" icon={<ShoppingBag size={14} />}    label={t('nav.myListings')} onClick={() => setUserMenuOpen(false)} />}
                        <DropItem to="/dashboard/profile" icon={<User size={14} />}            label={t('nav.profile')}    onClick={() => setUserMenuOpen(false)} />
                      </div>
                      <div className="border-t border-gray-100 pt-1">
                        <button
                          onClick={handleLogout}
                          className="flex items-center gap-3 w-full px-4 py-2.5 text-sm text-red-600 hover:bg-red-50 transition-colors"
                        >
                          <LogOut size={14} />{t('nav.logout')}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <>
                <Link to="/auth/login">
                  <Button variant="ghost" size="sm" className="text-gray-300 hover:text-white hover:bg-white/10">
                    {t('nav.login')}
                  </Button>
                </Link>
                <Link to="/auth/register">
                  <Button size="sm" className="bg-accent-500 hover:bg-accent-600 text-white border-0">
                    {t('nav.register')}
                  </Button>
                </Link>
              </>
            )}

            {/* Mobile hamburger */}
            <button
              className="md:hidden p-2 ml-1 text-gray-300 hover:text-white hover:bg-white/10 rounded-lg transition-colors"
              onClick={() => setMobileOpen(v => !v)}
            >
              {mobileOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>

        {/* Mobile panel */}
        {mobileOpen && (
          <div className="md:hidden border-t border-white/10 py-3 space-y-2 animate-in">
            <SearchBar size="sm" onSearch={() => setMobileOpen(false)} />
            {user ? (
              <div className="flex gap-2 pt-1">
                <Link to="/dashboard/listings/new" className="flex-1">
                  <Button className="w-full bg-accent-500 hover:bg-accent-600 text-white" size="md">
                    <PlusCircle size={14} /> Post Ad
                  </Button>
                </Link>
                <button
                  onClick={() => void i18n.changeLanguage(isAm ? 'en' : 'am')}
                  className="px-3 text-sm font-bold text-gray-300 border border-white/20 rounded-xl hover:bg-white/10"
                >
                  {isAm ? 'EN' : 'አማ'}
                </button>
              </div>
            ) : (
              <div className="flex gap-2 pt-1">
                <Link to="/auth/login"    className="flex-1"><Button variant="secondary" size="md" className="w-full">Sign In</Button></Link>
                <Link to="/auth/register" className="flex-1"><Button size="md" className="w-full bg-accent-500 hover:bg-accent-600 text-white">Register</Button></Link>
              </div>
            )}
          </div>
        )}
      </div>
    </header>
  )
}

function DarkNavIcon({ to, label, children }: { to: string; label: string; children: React.ReactNode }) {
  const location = useLocation()
  const isActive = location.pathname.startsWith(to)
  return (
    <Link
      to={to}
      aria-label={label}
      className={cn(
        'p-2 rounded-xl transition-colors',
        isActive ? 'text-accent-400 bg-white/10' : 'text-gray-300 hover:text-white hover:bg-white/10',
      )}
    >
      {children}
    </Link>
  )
}

function DropItem({ to, icon, label, onClick }: { to: string; icon: React.ReactNode; label: string; onClick: () => void }) {
  return (
    <Link
      to={to}
      onClick={onClick}
      className="flex items-center gap-3 px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 hover:text-gray-900 transition-colors"
    >
      <span className="text-gray-400">{icon}</span>
      {label}
    </Link>
  )
}
