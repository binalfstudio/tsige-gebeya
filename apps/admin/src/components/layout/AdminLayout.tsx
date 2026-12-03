import React from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { Sidebar } from './Sidebar'
import { useQuery } from '@tanstack/react-query'
import { fetchAdminStats } from '../../api/admin.api'

export const AdminLayout: React.FC = () => {
  const location = useLocation()
  const { data: stats } = useQuery({
    queryKey: ['admin-stats'],
    queryFn: fetchAdminStats,
    refetchInterval: 30000,
  })

  // Format breadcrumb title
  const getPageTitle = () => {
    switch (location.pathname) {
      case '/':
        return 'System Overview & Analytics'
      case '/listings':
        return 'Marketplace Listings Moderation'
      case '/users':
        return 'User & Seller Management'
      case '/orders':
        return 'Platform Orders & Transactions'
      case '/categories':
        return 'Categories & Catalog Hierarchy'
      case '/reports':
        return 'Trust, Safety & Moderation Reports'
      case '/ai':
        return 'AI Intelligence & Usage Auditing'
      default:
        return 'Admin Console'
    }
  }

  return (
    <div className="flex min-h-screen bg-slate-50">
      <Sidebar pendingCount={stats?.listings?.pending ?? 0} />

      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Header */}
        <header className="h-16 bg-white border-b border-slate-200 px-8 flex items-center justify-between sticky top-0 z-30 shadow-xs">
          <div>
            <h2 className="text-base font-bold text-slate-800">{getPageTitle()}</h2>
          </div>

          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 text-xs text-slate-500 font-medium">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span>Backend Connected: Localhost:4000</span>
            </div>
          </div>
        </header>

        {/* Main Content Area */}
        <main className="flex-1 p-8 overflow-y-auto">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
