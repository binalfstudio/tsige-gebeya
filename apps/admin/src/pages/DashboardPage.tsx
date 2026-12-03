import React from 'react'
import { useQuery } from '@tanstack/react-query'
import { fetchAdminStats } from '../api/admin.api'
import { StatCard } from '../components/ui/StatCard'
import { Badge } from '../components/ui/Badge'
import {
  Users,
  Tag,
  Clock,
  ShoppingBag,
  Coins,
  ArrowRight,
  TrendingUp,
  AlertCircle,
  Loader2,
} from 'lucide-react'
import { Link } from 'react-router-dom'

export const DashboardPage: React.FC = () => {
  const { data: stats, isLoading, error } = useQuery({
    queryKey: ['admin-stats'],
    queryFn: fetchAdminStats,
    refetchInterval: 15000,
  })

  if (isLoading) {
    return (
      <div className="h-64 flex flex-col items-center justify-center text-slate-400">
        <Loader2 size={32} className="animate-spin text-emerald-600 mb-2" />
        <p className="text-sm">Loading platform analytics…</p>
      </div>
    )
  }

  if (error || !stats) {
    return (
      <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm flex items-center gap-3">
        <AlertCircle size={20} />
        <span>Failed to load platform metrics. Make sure the API server is running on port 4000.</span>
      </div>
    )
  }

  return (
    <div className="space-y-8">
      {/* ── KPI Grid ────────────────────────────────────────── */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-5">
        <StatCard
          title="Total Users"
          value={stats.users.total.toLocaleString()}
          subtitle={`+${stats.users.newToday} registered today`}
          icon={<Users size={22} />}
          color="blue"
        />
        <StatCard
          title="Active Listings"
          value={stats.listings.active.toLocaleString()}
          subtitle={`${stats.listings.total} total listings`}
          icon={<Tag size={22} />}
          color="emerald"
        />
        <StatCard
          title="Pending Review"
          value={stats.listings.pending}
          subtitle="Requires moderation"
          icon={<Clock size={22} />}
          color="amber"
        />
        <StatCard
          title="Total Orders"
          value={stats.orders.total.toLocaleString()}
          subtitle="Completed & in progress"
          icon={<ShoppingBag size={22} />}
          color="indigo"
        />
        <StatCard
          title="Gross Revenue"
          value={`${Number(stats.revenue.total).toLocaleString()} ETB`}
          subtitle="Processed payments"
          icon={<Coins size={22} />}
          color="emerald"
        />
      </div>

      {/* ── Pending moderation alert banner ─────────────────── */}
      {stats.listings.pending > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500 text-white flex items-center justify-center">
              <Clock size={20} />
            </div>
            <div>
              <h4 className="text-sm font-bold text-amber-900">
                {stats.listings.pending} Listing{stats.listings.pending > 1 ? 's' : ''} Awaiting Review
              </h4>
              <p className="text-xs text-amber-700">
                New listings submitted by sellers require admin approval before appearing in search.
              </p>
            </div>
          </div>
          <Link
            to="/listings?status=PENDING_REVIEW"
            className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold rounded-xl flex items-center gap-1.5 transition-colors"
          >
            <span>Review Now</span>
            <ArrowRight size={14} />
          </Link>
        </div>
      )}

      {/* ── Two Column: Recent Orders & Top Categories ───────── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Recent Orders (2 cols) */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h3 className="font-bold text-base text-slate-900">Recent Platform Orders</h3>
              <p className="text-xs text-slate-500">Real-time buyer checkout activity</p>
            </div>
            <Link
              to="/orders"
              className="text-xs font-semibold text-emerald-600 hover:text-emerald-700 flex items-center gap-1"
            >
              <span>View all orders</span>
              <ArrowRight size={13} />
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 uppercase tracking-wider font-semibold border-y border-slate-100">
                <tr>
                  <th className="py-2.5 px-3">Order ID</th>
                  <th className="py-2.5 px-3">Listing</th>
                  <th className="py-2.5 px-3">Buyer</th>
                  <th className="py-2.5 px-3">Amount</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {stats.recentOrders.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-6 text-center text-slate-400">
                      No orders recorded yet.
                    </td>
                  </tr>
                ) : (
                  stats.recentOrders.map((o) => (
                    <tr key={o.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3 px-3 font-mono font-medium text-slate-700">
                        #{o.id.slice(-6)}
                      </td>
                      <td className="py-3 px-3 font-medium text-slate-900 max-w-[180px] truncate">
                        {o.listing.title}
                      </td>
                      <td className="py-3 px-3 text-slate-600">
                        {o.buyer.firstName} {o.buyer.lastName}
                      </td>
                      <td className="py-3 px-3 font-semibold text-slate-900">
                        {Number(o.totalAmount).toLocaleString()} {o.currency}
                      </td>
                      <td className="py-3 px-3">
                        <Badge status={o.status} />
                      </td>
                      <td className="py-3 px-3 text-slate-400">
                        {new Date(o.createdAt).toLocaleDateString()}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Top Categories Breakdown (1 col) */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-bold text-base text-slate-900">Top Categories</h3>
              <p className="text-xs text-slate-500">Distribution by active items</p>
            </div>
            <TrendingUp size={18} className="text-emerald-600" />
          </div>

          <div className="flex-1 flex flex-col justify-between space-y-3">
            {stats.topCategories.map((c, i) => (
              <div key={i} className="space-y-1">
                <div className="flex items-center justify-between text-xs font-medium">
                  <span className="text-slate-700">{c.name}</span>
                  <span className="text-slate-900 font-bold">{c.count} items</span>
                </div>
                <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-emerald-600 rounded-full"
                    style={{
                      width: `${Math.min(
                        100,
                        (c.count / Math.max(1, stats.listings.total)) * 100 * 3
                      )}%`,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="pt-5 mt-5 border-t border-slate-100">
            <Link
              to="/categories"
              className="w-full py-2 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs flex items-center justify-center gap-1.5 transition-colors"
            >
              <span>Manage All Categories</span>
              <ArrowRight size={13} />
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}
