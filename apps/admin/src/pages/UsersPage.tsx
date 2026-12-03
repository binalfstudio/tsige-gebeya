import React, { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  fetchAdminUsers,
  updateAdminUserStatus,
  verifyAdminSeller,
  AdminUserItem,
} from '../api/admin.api'
import { Badge } from '../components/ui/Badge'
import {
  Search,
  CheckCircle,
  Ban,
  ShieldCheck,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Store,
} from 'lucide-react'

export const UsersPage: React.FC = () => {
  const queryClient = useQueryClient()
  const [page, setPage] = useState(1)
  const [statusFilter, setStatusFilter] = useState('')
  const [search, setSearch] = useState('')

  const { data, isLoading } = useQuery({
    queryKey: ['admin-users', page, statusFilter, search],
    queryFn: () =>
      fetchAdminUsers({
        page,
        limit: 15,
        status: statusFilter || undefined,
        search: search.trim() || undefined,
      }),
  })

  const statusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      updateAdminUserStatus(id, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-users'] })
      queryClient.invalidateQueries({ queryKey: ['admin-stats'] })
    },
  })

  const verifyMutation = useMutation({
    mutationFn: ({ id, isVerified }: { id: string; isVerified: boolean }) =>
      verifyAdminSeller(id, isVerified),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-users'] })
    },
  })

  const statusTabs = [
    { label: 'All Users', value: '' },
    { label: 'Active', value: 'ACTIVE' },
    { label: 'Suspended', value: 'SUSPENDED' },
    { label: 'Banned', value: 'BANNED' },
  ]

  return (
    <div className="space-y-6">
      {/* ── Top Bar: Search & Status Filters ─────────────────── */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-col md:flex-row gap-4 justify-between items-center">
        {/* Status Tabs */}
        <div className="flex items-center gap-1 overflow-x-auto w-full md:w-auto">
          {statusTabs.map((tab) => (
            <button
              key={tab.value}
              onClick={() => {
                setStatusFilter(tab.value)
                setPage(1)
              }}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors ${
                statusFilter === tab.value
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Search Input */}
        <div className="relative w-full md:w-72">
          <Search size={16} className="absolute left-3 top-2.5 text-slate-400" />
          <input
            type="text"
            placeholder="Search by name or email…"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
              setPage(1)
            }}
            className="w-full pl-9 pr-4 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
          />
        </div>
      </div>

      {/* ── Users Table ─────────────────────────────────────── */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 uppercase tracking-wider font-semibold border-b border-slate-200">
              <tr>
                <th className="py-3 px-4">User</th>
                <th className="py-3 px-4">Contact</th>
                <th className="py-3 px-4">Roles</th>
                <th className="py-3 px-4">Seller Store</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Registered</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-400">
                    <Loader2 size={24} className="animate-spin text-emerald-600 mx-auto mb-2" />
                    <span>Loading users…</span>
                  </td>
                </tr>
              ) : !data || data.data.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-400">
                    No users found matching criteria.
                  </td>
                </tr>
              ) : (
                data.data.map((user: AdminUserItem) => (
                  <tr key={user.id} className="hover:bg-slate-50/70 transition-colors">
                    {/* User */}
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-emerald-100 text-emerald-800 font-bold flex items-center justify-center shrink-0 uppercase">
                          {user.firstName[0]}
                        </div>
                        <div>
                          <p className="font-semibold text-slate-900">
                            {user.firstName} {user.lastName}
                          </p>
                          <p className="text-2xs text-slate-400 font-mono">#{user.id.slice(-6)}</p>
                        </div>
                      </div>
                    </td>

                    {/* Contact */}
                    <td className="py-3 px-4">
                      <p className="text-slate-800">{user.email}</p>
                      <p className="text-2xs text-slate-400">{user.phone || 'No phone'}</p>
                    </td>

                    {/* Roles */}
                    <td className="py-3 px-4">
                      <div className="flex flex-wrap gap-1">
                        {user.roles.map((r, i) => (
                          <span
                            key={i}
                            className={`px-1.5 py-0.5 rounded text-2xs font-semibold ${
                              r.role === 'ADMIN' || r.role === 'SUPER_ADMIN'
                                ? 'bg-purple-100 text-purple-700'
                                : r.role === 'SELLER'
                                ? 'bg-blue-100 text-blue-700'
                                : 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            {r.role}
                          </span>
                        ))}
                      </div>
                    </td>

                    {/* Seller Store */}
                    <td className="py-3 px-4">
                      {user.sellerProfile ? (
                        <div className="space-y-1">
                          <div className="flex items-center gap-1.5">
                            <Store size={13} className="text-slate-400" />
                            <span className="font-medium text-slate-800">
                              {user.sellerProfile.businessName}
                            </span>
                          </div>
                          <button
                            onClick={() =>
                              verifyMutation.mutate({
                                id: user.sellerProfile!.id,
                                isVerified: !user.sellerProfile!.isVerified,
                              })
                            }
                            disabled={verifyMutation.isPending}
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-2xs font-bold transition-colors ${
                              user.sellerProfile.isVerified
                                ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                                : 'bg-slate-100 text-slate-600 hover:bg-emerald-50 hover:text-emerald-700'
                            }`}
                          >
                            <ShieldCheck size={12} />
                            <span>
                              {user.sellerProfile.isVerified ? 'Verified' : 'Click to Verify'}
                            </span>
                          </button>
                        </div>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </td>

                    {/* Status */}
                    <td className="py-3 px-4">
                      <Badge status={user.status} />
                    </td>

                    {/* Registered Date */}
                    <td className="py-3 px-4 text-slate-400 whitespace-nowrap">
                      {new Date(user.createdAt).toLocaleDateString()}
                    </td>

                    {/* Actions */}
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        {user.status !== 'ACTIVE' && (
                          <button
                            onClick={() =>
                              statusMutation.mutate({ id: user.id, status: 'ACTIVE' })
                            }
                            disabled={statusMutation.isPending}
                            className="p-1.5 rounded-lg text-emerald-600 hover:bg-emerald-50"
                            title="Activate Account"
                          >
                            <CheckCircle size={16} />
                          </button>
                        )}

                        {user.status === 'ACTIVE' && (
                          <button
                            onClick={() =>
                              statusMutation.mutate({ id: user.id, status: 'SUSPENDED' })
                            }
                            disabled={statusMutation.isPending}
                            className="p-1.5 rounded-lg text-amber-600 hover:bg-amber-50"
                            title="Suspend Account"
                          >
                            <Ban size={16} />
                          </button>
                        )}

                        {user.status !== 'BANNED' && (
                          <button
                            onClick={() =>
                              statusMutation.mutate({ id: user.id, status: 'BANNED' })
                            }
                            disabled={statusMutation.isPending}
                            className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50"
                            title="Ban Account"
                          >
                            <Ban size={16} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* ── Pagination ───────────────────────────────────────── */}
        {data && data.pagination.totalPages > 1 && (
          <div className="px-6 py-3 border-t border-slate-200 flex items-center justify-between text-xs text-slate-500">
            <span>
              Showing Page {data.pagination.page} of {data.pagination.totalPages} ({data.pagination.total} users)
            </span>
            <div className="flex items-center gap-2">
              <button
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-40"
              >
                <ChevronLeft size={16} />
              </button>
              <button
                disabled={page >= data.pagination.totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-40"
              >
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
