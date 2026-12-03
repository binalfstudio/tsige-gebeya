import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  LayoutDashboard, Users, Package, DollarSign, TrendingUp,
  ShoppingBag, Clock, CheckCircle2,
} from 'lucide-react'
import { useAdminStats, useAdminListings, useAdminUsers, useAdminUpdateListing, useAdminUpdateUser } from '@/hooks/useAdmin'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { PageSpinner } from '@/components/ui/Spinner'
import { Pagination } from '@/components/ui/Pagination'
import { formatPrice, formatDate, timeAgo, getPrimaryImage } from '@/lib/utils'
import { cn } from '@/lib/utils'

type Tab = 'overview' | 'listings' | 'users'

export function AdminDashboardPage() {
  const [tab, setTab] = useState<Tab>('overview')

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <h1 className="text-xl font-extrabold text-gray-900 flex items-center gap-2">
          <LayoutDashboard size={20} className="text-accent-500" /> Admin Dashboard
        </h1>
        {/* Tabs */}
        <div className="flex items-center bg-gray-100 rounded-xl p-1 gap-1">
          {([
            { id: 'overview', label: 'Overview', icon: TrendingUp },
            { id: 'listings', label: 'Listings', icon: Package },
            { id: 'users',    label: 'Users',    icon: Users },
          ] as Array<{ id: Tab; label: string; icon: React.ElementType }>).map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              className={cn(
                'px-4 py-1.5 text-sm font-medium rounded-lg transition-colors flex items-center gap-1.5',
                tab === id ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-900',
              )}
            >
              <Icon size={13} /> {label}
            </button>
          ))}
        </div>
      </div>

      {/* Tab content */}
      {tab === 'overview' && <OverviewTab />}
      {tab === 'listings' && <ListingsTab />}
      {tab === 'users'    && <UsersTab />}
    </div>
  )
}

// ── Overview Tab ──────────────────────────────────────────────

function OverviewTab() {
  const { data: stats, isLoading } = useAdminStats()

  if (isLoading || !stats) return <PageSpinner />

  const cards = [
    { label: 'Total Users',   value: stats.users.total,         sub: `+${stats.users.newToday} today`,   icon: Users,       bg: 'bg-blue-50',    text: 'text-blue-600' },
    { label: 'Total Listings',  value: stats.listings.total,     sub: `+${stats.listings.newToday} today`, icon: Package,   bg: 'bg-emerald-50', text: 'text-emerald-600' },
    { label: 'Active Listings', value: stats.listings.active,    sub: `${stats.listings.pending} pending`, icon: CheckCircle2, bg: 'bg-amber-50', text: 'text-amber-600' },
    { label: 'Total Orders',    value: stats.orders.total,       sub: 'all time',                         icon: ShoppingBag, bg: 'bg-purple-50', text: 'text-purple-600' },
  ]

  return (
    <div className="space-y-5">
      {/* Stat cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {cards.map(({ label, value, sub, icon: Icon, bg, text }) => (
          <div key={label} className="bg-white rounded-2xl border border-gray-100 shadow-card p-4">
            <div className={cn('w-10 h-10 rounded-xl flex items-center justify-center mb-3', bg, text)}>
              <Icon size={18} />
            </div>
            <p className="text-2xl font-extrabold text-gray-900 tabular-nums">{value.toLocaleString()}</p>
            <p className="text-xs text-gray-400 font-medium mt-0.5">{label}</p>
            <p className="text-[10px] text-gray-300 mt-0.5">{sub}</p>
          </div>
        ))}
      </div>

      {/* Revenue banner */}
      <div className="bg-gradient-to-r from-brand-800 to-brand-700 rounded-2xl p-5 text-white relative overflow-hidden">
        <div className="absolute right-0 top-0 bottom-0 w-40 opacity-10">
          <DollarSign size={120} className="absolute -right-4 top-1/2 -translate-y-1/2" />
        </div>
        <p className="text-sm text-gray-300 font-medium mb-1">Total Revenue</p>
        <p className="text-3xl font-extrabold tabular-nums">
          {formatPrice(stats.revenue.total, 'ETB')}
        </p>
        <p className="text-xs text-gray-400 mt-1">From completed payments</p>
      </div>

      <div className="grid md:grid-cols-2 gap-5">
        {/* Top categories */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-card p-5">
          <h2 className="font-bold text-gray-900 text-sm mb-4 flex items-center gap-2">
            <Package size={14} className="text-accent-500" /> Top Categories
          </h2>
          <div className="space-y-3">
            {stats.topCategories.map((cat, i) => {
              const max = stats.topCategories[0]?.count ?? 1
              return (
                <div key={cat.name} className="flex items-center gap-3">
                  <span className="text-xs text-gray-400 font-semibold w-4">{i + 1}</span>
                  <span className="text-sm text-gray-700 font-medium w-32 truncate">{cat.name}</span>
                  <div className="flex-1 h-6 bg-gray-100 rounded-lg overflow-hidden">
                    <div className="h-full bg-accent-400 rounded-lg flex items-center px-2"
                      style={{ width: `${(cat.count / max) * 100}%` }}>
                      <span className="text-[10px] font-bold text-white">{cat.count}</span>
                    </div>
                  </div>
                </div>
              )
            })}
            {stats.topCategories.length === 0 && (
              <p className="text-sm text-gray-400 text-center py-4">No data yet</p>
            )}
          </div>
        </div>

        {/* Recent orders */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-card p-5">
          <h2 className="font-bold text-gray-900 text-sm mb-4 flex items-center gap-2">
            <Clock size={14} className="text-accent-500" /> Recent Orders
          </h2>
          <div className="space-y-2">
            {stats.recentOrders.map((order) => (
              <Link
                key={order.id}
                to={`/dashboard/orders/${order.id}`}
                className="flex items-center gap-3 p-2 rounded-lg hover:bg-gray-50 transition-colors"
              >
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-900 truncate">{order.listing.title}</p>
                  <p className="text-xs text-gray-400">{order.buyer.firstName} {order.buyer.lastName} · {timeAgo(order.createdAt)}</p>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-sm font-bold text-gray-900 tabular-nums">{formatPrice(order.totalAmount, order.currency)}</p>
                  <p className="text-[10px] text-gray-400">{order.status}</p>
                </div>
              </Link>
            ))}
            {stats.recentOrders.length === 0 && (
              <p className="text-sm text-gray-400 text-center py-4">No orders yet</p>
            )}
          </div>
        </div>
      </div>

      {/* Orders by status */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-card p-5">
        <h2 className="font-bold text-gray-900 text-sm mb-4">Orders by Status</h2>
        <div className="grid grid-cols-3 sm:grid-cols-5 md:grid-cols-9 gap-2">
          {Object.entries(stats.orders.byStatus).map(([status, count]) => (
            <div key={status} className="text-center bg-gray-50 rounded-xl p-3 border border-gray-100">
              <p className="text-lg font-extrabold text-gray-900">{count}</p>
              <p className="text-[10px] text-gray-400 font-medium mt-0.5">{status}</p>
            </div>
          ))}
          {Object.keys(stats.orders.byStatus).length === 0 && (
            <p className="text-sm text-gray-400 col-span-full text-center py-4">No orders yet</p>
          )}
        </div>
      </div>
    </div>
  )
}

// ── Listings Tab ──────────────────────────────────────────────

function ListingsTab() {
  const [status, setStatus] = useState('')
  const [search, setSearch] = useState('')
  const [page, setPage]     = useState(1)
  const { data, isLoading } = useAdminListings({ status: status || undefined, search: search || undefined, page })
  const updateListing = useAdminUpdateListing()

  if (isLoading) return <PageSpinner />

  const STATUS_FILTERS = ['', 'ACTIVE', 'PENDING_REVIEW', 'DRAFT', 'SOLD', 'EXPIRED', 'REJECTED']

  return (
    <div className="space-y-4">
      {/* Search + filter */}
      <div className="flex gap-2 flex-wrap">
        <input
          type="text"
          placeholder="Search listings…"
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1) }}
          className="flex-1 min-w-[200px] rounded-xl border border-gray-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-accent-400"
        />
        <select
          value={status}
          onChange={(e) => { setStatus(e.target.value); setPage(1) }}
          className="rounded-xl border border-gray-200 px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-accent-400"
        >
          {STATUS_FILTERS.map(s => (
            <option key={s} value={s}>{s || 'All Statuses'}</option>
          ))}
        </select>
      </div>

      {/* Table */}
      {!data || data.data.length === 0 ? (
        <div className="bg-white rounded-2xl border border-dashed border-gray-200 p-12 text-center">
          <Package size={36} className="mx-auto text-gray-200 mb-3" />
          <p className="text-sm text-gray-500">No listings found</p>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 text-gray-500 text-xs uppercase tracking-wide">
                <tr>
                  <th className="text-left px-4 py-3 font-semibold">Listing</th>
                  <th className="text-left px-4 py-3 font-semibold">Seller</th>
                  <th className="text-left px-4 py-3 font-semibold">Status</th>
                  <th className="text-right px-4 py-3 font-semibold">Price</th>
                  <th className="text-right px-4 py-3 font-semibold">Views</th>
                  <th className="text-center px-4 py-3 font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {data.data.map((listing) => (
                  <tr key={listing.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-4 py-3">
                      <Link to={`/listings/${listing.slug}`} className="flex items-center gap-2">
                        <img src={getPrimaryImage(listing.images)} alt="" className="w-10 h-10 rounded-lg object-cover bg-gray-100 shrink-0" />
                        <span className="font-medium text-gray-900 line-clamp-1 max-w-[180px]">{listing.title}</span>
                      </Link>
                    </td>
                    <td className="px-4 py-3 text-gray-500">
                      {listing.seller.firstName} {listing.seller.lastName}
                    </td>
                    <td className="px-4 py-3"><Badge variant="gray">{listing.status}</Badge></td>
                    <td className="px-4 py-3 text-right font-semibold text-gray-900 tabular-nums">
                      {formatPrice(listing.price, listing.currency)}
                    </td>
                    <td className="px-4 py-3 text-right text-gray-400">{listing.views}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-center gap-1">
                        {listing.status !== 'ACTIVE' && (
                          <Button
                            size="sm"
                            variant="secondary"
                            loading={updateListing.isPending}
                            onClick={() => updateListing.mutate({ id: listing.id, status: 'ACTIVE' })}
                          >
                            Approve
                          </Button>
                        )}
                        {listing.status === 'ACTIVE' && (
                          <Button
                            size="sm"
                            variant="ghost"
                            className="text-red-500"
                            loading={updateListing.isPending}
                            onClick={() => updateListing.mutate({ id: listing.id, status: 'REJECTED' })}
                          >
                            Reject
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {data && data.pagination.totalPages > 1 && (
        <Pagination page={page} totalPages={data.pagination.totalPages} onPageChange={setPage} />
      )}
    </div>
  )
}

// ── Users Tab ─────────────────────────────────────────────────

function UsersTab() {
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')
  const [page, setPage]     = useState(1)
  const { data, isLoading } = useAdminUsers({ search: search || undefined, status: status || undefined, page })
  const updateUser = useAdminUpdateUser()

  if (isLoading) return <PageSpinner />

  return (
    <div className="space-y-4">
      {/* Search + filter */}
      <div className="flex gap-2 flex-wrap">
        <input
          type="text"
          placeholder="Search by name or email…"
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1) }}
          className="flex-1 min-w-[200px] rounded-xl border border-gray-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-accent-400"
        />
        <select
          value={status}
          onChange={(e) => { setStatus(e.target.value); setPage(1) }}
          className="rounded-xl border border-gray-200 px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-accent-400"
        >
          <option value="">All Statuses</option>
          <option value="ACTIVE">Active</option>
          <option value="SUSPENDED">Suspended</option>
          <option value="BANNED">Banned</option>
          <option value="PENDING_VERIFICATION">Pending</option>
        </select>
      </div>

      {/* Table */}
      {!data || data.data.length === 0 ? (
        <div className="bg-white rounded-2xl border border-dashed border-gray-200 p-12 text-center">
          <Users size={36} className="mx-auto text-gray-200 mb-3" />
          <p className="text-sm text-gray-500">No users found</p>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 text-gray-500 text-xs uppercase tracking-wide">
                <tr>
                  <th className="text-left px-4 py-3 font-semibold">User</th>
                  <th className="text-left px-4 py-3 font-semibold">Roles</th>
                  <th className="text-left px-4 py-3 font-semibold">Status</th>
                  <th className="text-left px-4 py-3 font-semibold">Seller</th>
                  <th className="text-left px-4 py-3 font-semibold">Joined</th>
                  <th className="text-center px-4 py-3 font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {data.data.map((user) => (
                  <tr key={user.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-gray-900">{user.firstName} {user.lastName}</p>
                      <p className="text-xs text-gray-400">{user.email ?? user.phone}</p>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex gap-1 flex-wrap">
                        {user.roles.map((r, i) => (
                          <Badge key={i} variant="accent">{r.role}</Badge>
                        ))}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant={
                        user.status === 'ACTIVE' ? 'green' :
                        user.status === 'SUSPENDED' ? 'yellow' :
                        user.status === 'BANNED' ? 'red' : 'gray'
                      }>
                        {user.status.replace(/_/g, ' ')}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-gray-500">
                      {user.sellerProfile ? (
                        <div>
                          <p className="font-medium text-gray-700 text-xs">{user.sellerProfile.businessName}</p>
                          <p className="text-[10px] text-gray-400">{user.sellerProfile.totalListings} listings</p>
                        </div>
                      ) : (
                        <span className="text-gray-300">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-xs text-gray-400">{formatDate(user.createdAt)}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-center gap-1">
                        {user.status === 'ACTIVE' ? (
                          <Button
                            size="sm"
                            variant="ghost"
                            className="text-red-500"
                            loading={updateUser.isPending}
                            onClick={() => updateUser.mutate({ id: user.id, status: 'SUSPENDED' })}
                          >
                            Suspend
                          </Button>
                        ) : (
                          <Button
                            size="sm"
                            variant="secondary"
                            loading={updateUser.isPending}
                            onClick={() => updateUser.mutate({ id: user.id, status: 'ACTIVE' })}
                          >
                            Activate
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {data && data.pagination.totalPages > 1 && (
        <Pagination page={page} totalPages={data.pagination.totalPages} onPageChange={setPage} />
      )}
    </div>
  )
}
