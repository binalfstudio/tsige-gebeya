import React, { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  fetchAdminOrders,
  updateAdminOrderStatus,
  AdminOrderItem,
} from '../api/admin.api'
import { resolveMediaUrl } from '../api/client'
import { Badge } from '../components/ui/Badge'
import {
  Search,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Package,
  CreditCard,
} from 'lucide-react'

export const OrdersPage: React.FC = () => {
  const queryClient = useQueryClient()
  const [page, setPage] = useState(1)
  const [statusFilter, setStatusFilter] = useState('')
  const [search, setSearch] = useState('')

  const { data, isLoading } = useQuery({
    queryKey: ['admin-orders', page, statusFilter, search],
    queryFn: () =>
      fetchAdminOrders({
        page,
        limit: 15,
        status: statusFilter || undefined,
        search: search.trim() || undefined,
      }),
  })

  const updateMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      updateAdminOrderStatus(id, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-orders'] })
      queryClient.invalidateQueries({ queryKey: ['admin-stats'] })
    },
  })

  const orderStatuses = [
    { label: 'All Orders', value: '' },
    { label: 'Pending', value: 'PENDING' },
    { label: 'Confirmed', value: 'CONFIRMED' },
    { label: 'Shipped', value: 'SHIPPED' },
    { label: 'Delivered', value: 'DELIVERED' },
    { label: 'Completed', value: 'COMPLETED' },
    { label: 'Cancelled', value: 'CANCELLED' },
  ]

  return (
    <div className="space-y-6">
      {/* ── Top Bar: Search & Status Filters ─────────────────── */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-col md:flex-row gap-4 justify-between items-center">
        {/* Status Tabs */}
        <div className="flex items-center gap-1 overflow-x-auto w-full md:w-auto">
          {orderStatuses.map((tab) => (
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
            placeholder="Search order ID or listing…"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
              setPage(1)
            }}
            className="w-full pl-9 pr-4 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
          />
        </div>
      </div>

      {/* ── Orders Table ─────────────────────────────────────── */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 uppercase tracking-wider font-semibold border-b border-slate-200">
              <tr>
                <th className="py-3 px-4">Order / Item</th>
                <th className="py-3 px-4">Buyer</th>
                <th className="py-3 px-4">Seller</th>
                <th className="py-3 px-4">Amount</th>
                <th className="py-3 px-4">Payment</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Update Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-400">
                    <Loader2 size={24} className="animate-spin text-emerald-600 mx-auto mb-2" />
                    <span>Loading platform orders…</span>
                  </td>
                </tr>
              ) : !data || data.data.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-400">
                    No orders found matching criteria.
                  </td>
                </tr>
              ) : (
                data.data.map((order: AdminOrderItem) => (
                  <tr key={order.id} className="hover:bg-slate-50/70 transition-colors">
                    {/* Order / Item */}
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-lg bg-slate-100 border border-slate-200 overflow-hidden shrink-0 flex items-center justify-center">
                          {order.listing.images?.[0]?.url ? (
                            <img
                              src={resolveMediaUrl(order.listing.images[0].url)}
                              alt={order.listing.title}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <Package size={18} className="text-slate-400" />
                          )}
                        </div>
                        <div>
                          <p className="font-mono text-2xs text-slate-400">#{order.id.slice(-6)}</p>
                          <p className="font-semibold text-slate-900 max-w-[200px] truncate">
                            {order.listing.title}
                          </p>
                          <p className="text-2xs text-slate-400">
                            {new Date(order.createdAt).toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                    </td>

                    {/* Buyer */}
                    <td className="py-3 px-4">
                      <p className="font-medium text-slate-900">
                        {order.buyer.firstName} {order.buyer.lastName}
                      </p>
                      <p className="text-2xs text-slate-400">{order.buyer.email}</p>
                    </td>

                    {/* Seller */}
                    <td className="py-3 px-4">
                      <p className="font-medium text-slate-900">
                        {order.seller.firstName} {order.seller.lastName}
                      </p>
                      <p className="text-2xs text-slate-400">{order.seller.email}</p>
                    </td>

                    {/* Amount */}
                    <td className="py-3 px-4 font-bold text-slate-900 whitespace-nowrap">
                      {Number(order.totalAmount).toLocaleString()} {order.currency}
                    </td>

                    {/* Payment */}
                    <td className="py-3 px-4">
                      {order.payment ? (
                        <div className="flex items-center gap-1.5">
                          <CreditCard size={13} className="text-slate-400" />
                          <span className="font-medium text-slate-700 capitalize">
                            {order.payment.provider.toLowerCase()}
                          </span>
                          <span className="text-2xs text-emerald-600 font-bold uppercase">
                            ({order.payment.status})
                          </span>
                        </div>
                      ) : (
                        <span className="text-slate-400 italic">Unpaid</span>
                      )}
                    </td>

                    {/* Status */}
                    <td className="py-3 px-4">
                      <Badge status={order.status} />
                    </td>

                    {/* Update Status Dropdown */}
                    <td className="py-3 px-4 text-right">
                      <select
                        value={order.status}
                        onChange={(e) =>
                          updateMutation.mutate({ id: order.id, status: e.target.value })
                        }
                        disabled={updateMutation.isPending}
                        className="px-2 py-1 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 bg-white hover:border-slate-300 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                      >
                        <option value="PENDING">PENDING</option>
                        <option value="CONFIRMED">CONFIRMED</option>
                        <option value="SHIPPED">SHIPPED</option>
                        <option value="DELIVERED">DELIVERED</option>
                        <option value="COMPLETED">COMPLETED</option>
                        <option value="CANCELLED">CANCELLED</option>
                      </select>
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
              Showing Page {data.pagination.page} of {data.pagination.totalPages} ({data.pagination.total} orders)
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
