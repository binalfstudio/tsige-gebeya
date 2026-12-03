import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { ListPlus, Edit, Trash2, Eye, EyeOff, ShoppingBag, Rocket, Star } from 'lucide-react'
import { useMyListings, usePublishListing, useUnpublishListing, useDeleteListing } from '@/hooks/useListings'
import { api, getApiError } from '@/lib/api'
import { StatusBadge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Pagination } from '@/components/ui/Pagination'
import { EmptyState } from '@/components/ui/EmptyState'
import { PageSpinner } from '@/components/ui/Spinner'
import { formatPrice, timeAgo, getPrimaryImage } from '@/lib/utils'

interface PromoPackage {
  id: string
  name: string
  type: string
  durationDays: number
  price: number | string
  description: string | null
}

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
  const qc          = useQueryClient()
  const [status, setStatus] = useState('')
  const [page,   setPage]   = useState(1)
  const [confirm, setConfirm] = useState<string | null>(null)
  const [promoteTarget, setPromoteTarget] = useState<{ id: string; title: string } | null>(null)
  const [selectedPkgId, setSelectedPkgId] = useState('')
  const [promoMsg, setPromoMsg] = useState<string | null>(null)

  const { data, isLoading } = useMyListings({ page, status: status || undefined })
  const publishMut   = usePublishListing()
  const unpublishMut = useUnpublishListing()
  const deleteMut    = useDeleteListing()

  const { data: packages } = useQuery({
    queryKey: ['promotion-packages'],
    queryFn: async () => {
      const { data } = await api.get<{ data: PromoPackage[] }>('/promotions/packages')
      return data.data
    },
    enabled: !!promoteTarget,
  })

  const promoteMut = useMutation({
    mutationFn: async (input: { listingId: string; packageId: string }) => {
      const { data } = await api.post('/promotions', input)
      return data.data
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['listings'] })
      setPromoteTarget(null)
      setPromoMsg(null)
    },
    onError: (err) => setPromoMsg(getApiError(err).message),
  })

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
                  {listing.featuredUntil && new Date(listing.featuredUntil) > new Date() && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800">
                      <Star size={10} className="fill-amber-600" /> Featured
                    </span>
                  )}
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
                  <>
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => {
                        setPromoMsg(null)
                        setSelectedPkgId('')
                        setPromoteTarget({ id: listing.id, title: listing.title })
                      }}
                      title="Promote / Boost Listing"
                    >
                      <Rocket size={13} /> Boost
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      loading={unpublishMut.isPending}
                      onClick={() => unpublishMut.mutate(listing.id)}
                      title="Unpublish"
                    >
                      <EyeOff size={13} />
                    </Button>
                  </>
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

      {/* Promote Modal */}
      {promoteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl space-y-4">
            <div>
              <h3 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                <Rocket size={18} className="text-brand-600" /> Boost Listing
              </h3>
              <p className="text-xs text-gray-500 mt-1 truncate">{promoteTarget.title}</p>
            </div>

            <div className="space-y-2.5 max-h-72 overflow-y-auto">
              {(packages ?? []).map((pkg) => {
                const chosen = (selectedPkgId || packages?.[0]?.id) === pkg.id
                return (
                  <button
                    key={pkg.id}
                    type="button"
                    onClick={() => setSelectedPkgId(pkg.id)}
                    className={`w-full text-left p-3.5 rounded-xl border-2 transition-colors ${
                      chosen ? 'border-brand-600 bg-brand-50/40' : 'border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    <div className="flex justify-between items-center">
                      <span className="font-bold text-sm text-gray-900">{pkg.name}</span>
                      <span className="font-extrabold text-sm text-brand-700">{formatPrice(pkg.price)}</span>
                    </div>
                    {pkg.description && <p className="text-xs text-gray-500 mt-1">{pkg.description}</p>}
                  </button>
                )
              })}
            </div>

            {promoMsg && <p className="text-xs text-red-600 bg-red-50 px-3 py-2 rounded-lg">{promoMsg}</p>}

            <div className="flex justify-end gap-2 pt-2">
              <Button variant="ghost" onClick={() => setPromoteTarget(null)}>Cancel</Button>
              <Button
                loading={promoteMut.isPending}
                disabled={!packages?.length}
                onClick={() => {
                  const pkgId = selectedPkgId || packages?.[0]?.id
                  if (pkgId) promoteMut.mutate({ listingId: promoteTarget.id, packageId: pkgId })
                }}
              >
                Activate Boost
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
