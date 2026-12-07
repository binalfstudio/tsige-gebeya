import React from 'react'
import { NavLink } from 'react-router-dom'
import {
  LayoutDashboard,
  Tag,
  Users,
  ShoppingBag,
  FolderTree,
  Sparkles,
  Flag,
  LogOut,
  ExternalLink,
} from 'lucide-react'
import { useAuth } from '../../context/AuthContext'

interface SidebarProps {
  pendingCount?: number
}

export const Sidebar: React.FC<SidebarProps> = ({ pendingCount = 0 }) => {
  const { user, logout } = useAuth()

  const navItems = [
    { label: 'Dashboard', path: '/', icon: <LayoutDashboard size={19} /> },
    {
      label: 'Listings',
      path: '/listings',
      icon: <Tag size={19} />,
      badge: pendingCount > 0 ? pendingCount : undefined,
    },
    { label: 'Users & Sellers', path: '/users', icon: <Users size={19} /> },
    { label: 'Orders', path: '/orders', icon: <ShoppingBag size={19} /> },
    { label: 'Categories', path: '/categories', icon: <FolderTree size={19} /> },
    { label: 'Reports & Safety', path: '/reports', icon: <Flag size={19} /> },
    { label: 'AI Intelligence', path: '/ai', icon: <Sparkles size={19} /> },
  ]

  return (
    <aside className="w-64 bg-slate-900 text-slate-300 flex flex-col shrink-0 min-h-screen">
      {/* Brand header */}
      <div className="px-4 py-3.5 border-b border-slate-800 space-y-1.5">
        <div className="bg-white rounded-xl px-2.5 py-1.5 inline-flex items-center shadow-xs">
          <img
            src="/brand/tsige-gebeya-logo.png"
            alt="Tsige Gebeya Logo"
            className="h-8 w-auto object-contain"
          />
        </div>
        <p className="text-[11px] text-emerald-400 font-semibold uppercase tracking-wider pl-0.5">
          Admin Console
        </p>
      </div>

      {/* Nav items */}
      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {navItems.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            end={item.path === '/'}
            className={({ isActive }) =>
              `flex items-center justify-between px-3.5 py-2.5 rounded-xl font-medium text-sm transition-colors ${
                isActive
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
              }`
            }
          >
            <div className="flex items-center gap-3">
              {item.icon}
              <span>{item.label}</span>
            </div>
            {item.badge !== undefined && (
              <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-amber-500 text-white">
                {item.badge}
              </span>
            )}
          </NavLink>
        ))}

        <div className="pt-4 border-t border-slate-800/80 my-2">
          <a
            href={import.meta.env.VITE_WEB_URL ?? 'https://tsige-web.onrender.com'}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-between px-3.5 py-2 rounded-xl text-xs font-medium text-slate-400 hover:text-white hover:bg-slate-800/40 transition-colors"
          >
            <span className="flex items-center gap-2">
              <ExternalLink size={15} />
              <span>View Live Marketplace</span>
            </span>
          </a>
        </div>
      </nav>

      {/* Footer profile & logout */}
      <div className="p-4 border-t border-slate-800 bg-slate-900/60">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-full bg-slate-700 flex items-center justify-center font-bold text-xs text-white uppercase shrink-0">
              {user?.firstName?.[0] || 'A'}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-white truncate">
                {user ? `${user.firstName} ${user.lastName}` : 'Admin'}
              </p>
              <p className="text-2xs text-slate-400 truncate">{user?.email}</p>
            </div>
          </div>
          <button
            onClick={logout}
            title="Log Out"
            className="p-1.5 text-slate-400 hover:text-rose-400 hover:bg-slate-800 rounded-lg transition-colors"
          >
            <LogOut size={16} />
          </button>
        </div>
      </div>
    </aside>
  )
}
