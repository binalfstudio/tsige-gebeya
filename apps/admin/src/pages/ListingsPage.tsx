import React, { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  fetchAdminListings,
  updateAdminListingStatus,
  AdminListing,
} from '../api/admin.api'
import { resolveMediaUrl } from '../api/client'
import { Badge } from '../components/ui/Badge'
import { Modal } from '../components/ui/Modal'
import {
  Search,
  CheckCircle2,
  XCircle,
  Eye,
  AlertOctagon,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Image as ImageIcon,
} from 'lucide-react'

export const ListingsPage: React.FC = () => {
  const queryClient = useQueryClient()
  const [page, setPage] = useState(1)
  const [statusFilter, setStatusFilter] = useState<string>('')
  const [search, setSearch] = useState('')
  const [selectedListing, setSelectedListing] = useState<AdminListing | null>(null)

  const { data, isLoading } = useQuery({
    queryKey: ['admin-listings', page, statusFilter, search],
    queryFn: () =>
      fetchAdminListings({
        page,
        limit: 15,
        status: statusFilter || undefined,
        search: search.trim() || undefined,
      }),
  })

  const updateMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      updateAdminListingStatus(id, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-listings'] })
      queryClient.invalidateQueries({ queryKey: ['admin-stats'] })
      if (selectedListing) setSelectedListing(null)
    },
  })

  const tabs = [
    { label: 'All Listings', value: '' },
    { label: 'Pending Review', value: 'PENDING_REVIEW' },
    { label: 'Active', value: 'ACTIVE' },
    { label: 'Suspended', value: 'SUSPENDED' },
    { label: 'Rejected', value: 'REJECTED' },
  ]

  const handleStatusChange = (id: string, newStatus: string) => {
    updateMutation.mutate({ id, status: newStatus })
  }

  return (
    <div className="space-y-6">
      {/* ── Top Bar: Search & Status Filters ─────────────────── */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-col md:flex-row gap-4 justify-between items-center">
        {/* Status Tabs */}
        <div className="flex items-center gap-1 overflow-x-auto w-full md:w-auto">
          {tabs.map((tab) => (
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
            placeholder="Search by title or seller…"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
              setPage(1)
            }}
            className="w-full pl-9 pr-4 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
          />
        </div>
      </div>

      {/* ── Listings Table ───────────────────────────────────── */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 uppercase tracking-wider font-semibold border-b border-slate-200">
              <tr>
                <th className="py-3 px-4">Item</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4">Price</th>
                <th className="py-3 px-4">Seller</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4 text-right">Moderation Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-400">
                    <Loader2 size={24} className="animate-spin text-emerald-600 mx-auto mb-2" />
                    <span>Loading listings…</span>
                  </td>
                </tr>
              ) : !data || data.data.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-400">
                    No listings found matching the criteria.
                  </td>
                </tr>
              ) : (
                data.data.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/70 transition-colors">
                    {/* Item with Thumbnail */}
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3">
                        <div className="w-11 h-11 rounded-lg bg-slate-100 border border-slate-200 overflow-hidden shrink-0 flex items-center justify-center">
                          {item.images?.[0]?.url ? (
                            <img
                              src={resolveMediaUrl(item.images[0].url)}
                              alt={item.title}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <ImageIcon size={18} className="text-slate-300" />
                          )}
                        </div>
                        <div className="min-w-0 max-w-[220px]">
                          <p className="font-semibold text-slate-900 truncate">{item.title}</p>
                          <p className="text-2xs text-slate-400 truncate">{item.location?.name}</p>
                        </div>
                      </div>
                    </td>

                    {/* Category */}
                    <td className="py-3 px-4 text-slate-700 font-medium">
                      {item.category?.name}
                    </td>

                    {/* Price */}
                    <td className="py-3 px-4 font-bold text-slate-900">
                      {Number(item.price).toLocaleString()} {item.currency}
                    </td>

                    {/* Seller */}
                    <td className="py-3 px-4">
                      <p className="font-medium text-slate-800">
                        {item.seller.firstName} {item.seller.lastName}
                      </p>
                      <p className="text-2xs text-slate-400">{item.seller.email}</p>
                    </td>

                    {/* Status */}
                    <td className="py-3 px-4">
                      <Badge status={item.status} />
                    </td>

                    {/* Date */}
                    <td className="py-3 px-4 text-slate-400 whitespace-nowrap">
                      {new Date(item.createdAt).toLocaleDateString()}
                    </td>

                    {/* Actions */}
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => setSelectedListing(item)}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100"
                          title="Preview details"
                        >
                          <Eye size={15} />
                        </button>

                        {item.status !== 'ACTIVE' && (
                          <button
                            onClick={() => handleStatusChange(item.id, 'ACTIVE')}
                            disabled={updateMutation.isPending}
                            className="p-1.5 rounded-lg text-emerald-600 hover:bg-emerald-50"
                            title="Approve / Activate"
                          >
                            <CheckCircle2 size={16} />
                          </button>
                        )}

                        {item.status === 'ACTIVE' && (
                          <button
                            onClick={() => handleStatusChange(item.id, 'SUSPENDED')}
                            disabled={updateMutation.isPending}
                            className="p-1.5 rounded-lg text-amber-600 hover:bg-amber-50"
                            title="Suspend"
                          >
                            <AlertOctagon size={16} />
                          </button>
                        )}

                        {item.status !== 'REJECTED' && (
                          <button
                            onClick={() => handleStatusChange(item.id, 'REJECTED')}
                            disabled={updateMutation.isPending}
                            className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50"
                            title="Reject listing"
                          >
                            <XCircle size={16} />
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
              Showing Page {data.pagination.page} of {data.pagination.totalPages} ({data.pagination.total} listings)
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

      {/* ── Listing Preview Modal ────────────────────────────── */}
      <Modal
        isOpen={Boolean(selectedListing)}
        onClose={() => setSelectedListing(null)}
        title="Listing Moderation Details"
      >
        {selectedListing && (
          <div className="space-y-4 text-xs">
            {/* Image banner */}
            {selectedListing.images?.[0]?.url && (
              <div className="w-full h-44 rounded-xl overflow-hidden bg-slate-100">
                <img
                  src={resolveMediaUrl(selectedListing.images[0].url)}
                  alt={selectedListing.title}
                  className="w-full h-full object-cover"
                />
              </div>
            )}

            <div>
              <div className="flex items-center justify-between">
                <h4 className="font-bold text-base text-slate-900">{selectedListing.title}</h4>
                <Badge status={selectedListing.status} />
              </div>
              <p className="text-sm font-black text-emerald-600 mt-1">
                {Number(selectedListing.price).toLocaleString()} {selectedListing.currency}
              </p>
              {selectedListing.description && (
                <p className="text-xs text-slate-600 mt-2 whitespace-pre-line line-clamp-4">
                  {selectedListing.description}
                </p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3 p-3 bg-slate-50 rounded-xl">
              <div>
                <p className="text-slate-400 font-medium">Category</p>
                <p className="font-semibold text-slate-800">{selectedListing.category?.name}</p>
              </div>
              <div>
                <p className="text-slate-400 font-medium">Location</p>
                <p className="font-semibold text-slate-800">{selectedListing.location?.name}</p>
              </div>
              <div>
                <p className="text-slate-400 font-medium">Seller</p>
                <p className="font-semibold text-slate-800">
                  {selectedListing.seller.firstName} {selectedListing.seller.lastName}
                </p>
              </div>
              <div>
                <p className="text-slate-400 font-medium">Seller Email</p>
                <p className="font-semibold text-slate-800">{selectedListing.seller.email}</p>
              </div>
            </div>

            {/* Action buttons inside modal */}
            <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
              <button
                onClick={() => handleStatusChange(selectedListing.id, 'REJECTED')}
                disabled={updateMutation.isPending}
                className="px-4 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 font-semibold"
              >
                Reject Listing
              </button>
              <button
                onClick={() => handleStatusChange(selectedListing.id, 'ACTIVE')}
                disabled={updateMutation.isPending}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold"
              >
                Approve & Publish
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}
