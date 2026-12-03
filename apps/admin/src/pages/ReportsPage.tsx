import React, { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  fetchAdminReports,
  resolveAdminReport,
  type AdminReportItem,
} from '../api/admin.api'
import { Modal } from '../components/ui/Modal'
import {
  Flag,
  CheckCircle2,
  XCircle,
  Ban,
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Loader2,
  ShieldAlert,
} from 'lucide-react'

const STATUS_BADGES: Record<string, string> = {
  PENDING: 'bg-amber-100 text-amber-800',
  UNDER_REVIEW: 'bg-blue-100 text-blue-800',
  RESOLVED_ACTION_TAKEN: 'bg-emerald-100 text-emerald-800',
  RESOLVED_NO_ACTION: 'bg-slate-100 text-slate-700',
  DISMISSED: 'bg-slate-100 text-slate-500',
}

export const ReportsPage: React.FC = () => {
  const qc = useQueryClient()
  const [page, setPage] = useState(1)
  const [statusFilter, setStatusFilter] = useState('')
  const [selected, setSelected] = useState<AdminReportItem | null>(null)
  const [resolution, setResolution] = useState('')
  const [action, setAction] = useState<'NONE' | 'REMOVE_LISTING' | 'WARN_USER' | 'SUSPEND_USER'>('NONE')

  const { data, isLoading } = useQuery({
    queryKey: ['admin-reports', page, statusFilter],
    queryFn: () =>
      fetchAdminReports({
        page,
        limit: 15,
        status: statusFilter || undefined,
      }),
  })

  const resolveMut = useMutation({
    mutationFn: ({
      id,
      status,
    }: {
      id: string
      status: 'RESOLVED_ACTION_TAKEN' | 'RESOLVED_NO_ACTION' | 'DISMISSED'
    }) => resolveAdminReport(id, { status, resolution: resolution.trim() || undefined, action }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['admin-reports'] })
      void qc.invalidateQueries({ queryKey: ['admin-listings'] })
      void qc.invalidateQueries({ queryKey: ['admin-users'] })
      setSelected(null)
      setResolution('')
      setAction('NONE')
    },
  })

  const tabs = [
    { label: 'All Reports', value: '' },
    { label: 'Pending', value: 'PENDING' },
    { label: 'Action Taken', value: 'RESOLVED_ACTION_TAKEN' },
    { label: 'Dismissed', value: 'DISMISSED' },
  ]

  return (
    <div className="space-y-6">
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-1 overflow-x-auto">
          {tabs.map((tab) => (
            <button
              key={tab.value}
              onClick={() => { setStatusFilter(tab.value); setPage(1) }}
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
        <div className="flex items-center gap-2 text-xs font-semibold text-amber-700 bg-amber-50 px-3 py-1.5 rounded-xl border border-amber-200">
          <ShieldAlert size={14} />
          <span>{data?.pendingCount ?? 0} Pending Review</span>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        {isLoading ? (
          <div className="py-16 flex items-center justify-center text-slate-400">
            <Loader2 size={28} className="animate-spin text-emerald-600 mr-2" />
            <span>Loading reports…</span>
          </div>
        ) : !data || data.data.length === 0 ? (
          <div className="py-16 text-center text-slate-400">
            <Flag size={36} className="mx-auto mb-2 opacity-40" />
            <p className="text-sm font-medium text-slate-600">No reports found</p>
            <p className="text-xs mt-1">All marketplace reports will appear here for moderation.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="py-3.5 px-4">Target</th>
                  <th className="py-3.5 px-4">Reason</th>
                  <th className="py-3.5 px-4">Reporter</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4">Date</th>
                  <th className="py-3.5 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {data.data.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="py-3 px-4">
                      {r.listing ? (
                        <div>
                          <p className="font-semibold text-slate-800 line-clamp-1">{r.listing.title}</p>
                          <p className="text-xs text-slate-400">Listing · {r.listing.status}</p>
                        </div>
                      ) : r.reportedUser ? (
                        <div>
                          <p className="font-semibold text-slate-800">
                            {r.reportedUser.firstName} {r.reportedUser.lastName}
                          </p>
                          <p className="text-xs text-slate-400">User · {r.reportedUser.status}</p>
                        </div>
                      ) : (
                        <span className="text-slate-400 text-xs">Deleted target</span>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <span className="text-xs font-semibold text-slate-700">
                        {r.reason.replace(/_/g, ' ')}
                      </span>
                      {r.details && (
                        <p className="text-xs text-slate-400 line-clamp-1 mt-0.5">{r.details}</p>
                      )}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600">
                      {r.reporter.firstName} {r.reporter.lastName}
                    </td>
                    <td className="py-3 px-4">
                      <span className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold ${STATUS_BADGES[r.status] ?? 'bg-slate-100 text-slate-600'}`}>
                        {r.status.replace(/_/g, ' ')}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-500">
                      {new Date(r.createdAt).toLocaleDateString()}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        onClick={() => {
                          setSelected(r)
                          setResolution(r.resolution ?? '')
                          setAction('NONE')
                        }}
                        className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 hover:bg-emerald-50 hover:text-emerald-700 text-slate-700 transition-colors"
                      >
                        Review
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {data && data.pagination.totalPages > 1 && (
          <div className="px-4 py-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <span>Page {page} of {data.pagination.totalPages}</span>
            <div className="flex items-center gap-1">
              <button
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
                className="p-1.5 rounded-lg border border-slate-200 disabled:opacity-40"
              >
                <ChevronLeft size={14} />
              </button>
              <button
                disabled={page >= data.pagination.totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="p-1.5 rounded-lg border border-slate-200 disabled:opacity-40"
              >
                <ChevronRight size={14} />
              </button>
            </div>
          </div>
        )}
      </div>

      <Modal
        isOpen={!!selected}
        onClose={() => setSelected(null)}
        title="Review & Resolve Report"
      >
        {selected && (
          <div className="space-y-4">
            <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 text-sm space-y-1">
              <p className="font-semibold text-slate-800">
                Reason: {selected.reason.replace(/_/g, ' ')}
              </p>
              {selected.listing && (
                <p className="text-xs text-slate-600">Listing: {selected.listing.title}</p>
              )}
              {selected.reportedUser && (
                <p className="text-xs text-slate-600">
                  Account: {selected.reportedUser.firstName} {selected.reportedUser.lastName} ({selected.reportedUser.email})
                </p>
              )}
              {selected.details && (
                <p className="text-xs text-slate-600 mt-1">Details: “{selected.details}”</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Moderation Action
              </label>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { id: 'NONE', label: 'No Penalty', icon: CheckCircle2 },
                  { id: 'WARN_USER', label: 'Warn Seller/User', icon: AlertTriangle },
                  ...(selected.listing ? [{ id: 'REMOVE_LISTING', label: 'Remove Listing', icon: XCircle }] : []),
                  { id: 'SUSPEND_USER', label: 'Suspend User', icon: Ban },
                ].map((opt) => {
                  const Icon = opt.icon
                  const active = action === opt.id
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setAction(opt.id as typeof action)}
                      className={`flex items-center gap-2 px-3 py-2 rounded-xl border text-xs font-semibold transition-colors ${
                        active
                          ? 'border-emerald-600 bg-emerald-50 text-emerald-700'
                          : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      <Icon size={14} />
                      <span>{opt.label}</span>
                    </button>
                  )
                })}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Resolution Notes (optional)
              </label>
              <textarea
                rows={3}
                value={resolution}
                onChange={(e) => setResolution(e.target.value)}
                placeholder="Explain the decision or policy note..."
                className="w-full rounded-xl border border-slate-200 p-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={resolveMut.isPending}
                onClick={() => resolveMut.mutate({ id: selected.id, status: 'DISMISSED' })}
                className="px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200"
              >
                Dismiss
              </button>
              <button
                type="button"
                disabled={resolveMut.isPending}
                onClick={() =>
                  resolveMut.mutate({
                    id: selected.id,
                    status: action === 'NONE' ? 'RESOLVED_NO_ACTION' : 'RESOLVED_ACTION_TAKEN',
                  })
                }
                className="px-4 py-2 rounded-xl text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50"
              >
                {resolveMut.isPending ? 'Saving…' : 'Resolve Report'}
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}
