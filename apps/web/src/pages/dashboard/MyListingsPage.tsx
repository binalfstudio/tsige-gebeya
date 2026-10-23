import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { ListPlus, Edit, Trash2, Eye, EyeOff, ShoppingBag } from 'lucide-react'
import { useMyListings, usePublishListing, useUnpublishListing, useDeleteListing } from '@/hooks/useListings'
import { StatusBadge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Pagination } from '@/components/ui/Pagination'
import { EmptyState } from '@/components/ui/EmptyState'
import { PageSpinner } from '@/components/ui/Spinner'
import { formatPrice, timeAgo, getPrimaryImage } from '@/lib/utils'

const STATUS_TABS = [
  { label: 'All',     value: '' },
  { label: 'Active',  value: 'ACTIVE' },
  { label: 'Draft',   value: 'DRAFT' },
  { label: 'Expired', value: 'EXPIRED' },
  { label: 'Sold',    value: 'SOLD' },
]

export function MyListingsPage() {
  const { t }       = useTranslation()
  const navigate    = useNavigate()
  const [status, setStatus] = useState('')
  const [page,   setPage]   = useState(1)
  const [confirm, setConfirm] = useState<string | null>(null)

  const { data, isLoading } = useMyListings({ page, status: status || undefined })
  const publishMut   = usePublishListing()
  const unpublishMut = useUnpublishListing()
  const deleteMut    = useDeleteListing()

  if (isLoading) return <PageSpinner />

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-gray-900">{t('dashboard.myListings')}</h1>
        <Link to="/dashboard/listings/new">
          <Button size="sm"><ListPlus size={14} /> {t('dashboard.createListing')}</Button>
        </Link>
      </div>

      {/* Status tabs */}
      <div className="flex gap-1 bg-gray-100 rounded-xl p-1 w-fit">
        {STATUS_TABS.map(({ label, value }) => (
          <button
            key={value}
            onClick={() => { setStatus(value); setPage(1) }}
            className={`px-3 py-1.5 text-sm font-medium rounded-lg transition-colors ${
              status === value
                ? 'bg-white text-gray-900 shadow-sm'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* List */}
      {!data || data.data.length === 0 ? (
        <EmptyState
          icon={ShoppingBag}
          title="No listings found"
          description="Post your first ad to start selling"
          action={{ label: 'Post New Ad', onClick: () => navigate('/dashboard/listings/new') }}
        />
      ) : (
        <div className="space-y-3">
          {data.data.map((listing) => (
            <div key={listing.id} className="bg-white rounded-xl border border-gray-200 p-4 flex gap-4 items-center">
              {/* Image */}
              <img
                src={getPrimaryImage(listing.images)}
                alt={listing.title}
                className="w-20 h-20 rounded-lg object-cover bg-gray-100 shrink-0"
              />

              {/* Info */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <Link to={`/listings/${listing.slug}`} className="font-semibold text-gray-900 text-sm hover:text-brand-600 truncate max-w-xs">
                    {listing.title}
                  </Link>
                  <StatusBadge status={listing.status} />
                </div>
                <p className="text-brand-700 font-bold text-sm mt-0.5">{formatPrice(listing.price, listing.currency)}</p>
                <div className="flex items-center gap-3 text-xs text-gray-400 mt-1">
                  <span>{timeAgo(listing.createdAt)}</span>
                  <span>· {listing.views} views</span>
                  <span>· {listing.favoritesCount} saves</span>
                </div>
              </div>

              {/* Actions */}
              <div className="flex items-center gap-1 shrink-0">
                {listing.status === 'DRAFT' || listing.status === 'EXPIRED' ? (
                  <Button
                    size="sm"
                    variant="secondary"
                    loading={publishMut.isPending}
                    onClick={() => publishMut.mutate(listing.id)}
                    title="Publish"
                  >
                    <Eye size={13} /> Publish
                  </Button>
                ) : listing.status === 'ACTIVE' ? (
                  <Button
                    size="sm"
                    variant="ghost"
                    loading={unpublishMut.isPending}
                    onClick={() => unpublishMut.mutate(listing.id)}
                    title="Unpublish"
                  >
                    <EyeOff size={13} />
                  </Button>
                ) : null}

                <Link to={`/dashboard/listings/${listing.id}/edit`}>
                  <Button size="sm" variant="ghost" title="Edit">
                    <Edit size={13} />
                  </Button>
                </Link>

                {confirm === listing.id ? (
                  <div className="flex gap-1">
                    <Button
                      size="sm"
                      variant="danger"
                      loading={deleteMut.isPending}
                      onClick={() => deleteMut.mutate(listing.id, { onSettled: () => setConfirm(null) })}
                    >
                      Confirm
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => setConfirm(null)}>Cancel</Button>
                  </div>
                ) : (
                  <Button size="sm" variant="ghost" className="text-red-500 hover:text-red-600 hover:bg-red-50"
                    onClick={() => setConfirm(listing.id)} title="Delete">
                    <Trash2 size={13} />
                  </Button>
                )}
              </div>
            </div>
          ))}

          <Pagination page={page} totalPages={data.pagination.totalPages} onPageChange={setPage} />
        </div>
      )}
    </div>
  )
}
