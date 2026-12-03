import { useState } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import {
  MapPin, Eye, Heart, Share2, Flag, ChevronLeft, ChevronRight,
  MessageSquare, ShieldCheck, Star, Calendar, Tag, AlertCircle, ShoppingBag,
} from 'lucide-react'
import { useListing } from '@/hooks/useListings'
import { useToggleFavorite } from '@/hooks/useFavorites'
import { useRelatedListings } from '@/hooks/useSearch'
import { useMe } from '@/hooks/useAuth'
import { useStartConversation } from '@/hooks/useMessages'
import { PageSpinner } from '@/components/ui/Spinner'
import { ConditionBadge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { ListingCard } from '@/components/listing/ListingCard'
import { api, getApiError } from '@/lib/api'
import { formatPrice, timeAgo, resolveMediaUrl } from '@/lib/utils'
import { cn } from '@/lib/utils'

export function ListingDetailPage() {
  const { slug }     = useParams<{ slug: string }>()
  const { t, i18n } = useTranslation()
  const navigate     = useNavigate()
  const { data: me } = useMe()
  const isAm = i18n.language === 'am'

  const { data: listing, isLoading, isError } = useListing(slug ?? '')
  const { data: related } = useRelatedListings(listing?.id ?? '')
  const { addMutation, removeMutation } = useToggleFavorite()
  const startConv = useStartConversation()
  const [imgIndex, setImgIndex] = useState(0)
  const [contactLoading, setContactLoading] = useState(false)
  const [showReportModal, setShowReportModal] = useState(false)
  const [reportReason, setReportReason] = useState('PROHIBITED_ITEM')
  const [reportDetails, setReportDetails] = useState('')
  const [reportSubmitting, setReportSubmitting] = useState(false)
  const [reportFeedback, setReportFeedback] = useState<{ ok: boolean; msg: string } | null>(null)

  if (isLoading) return <PageSpinner />
  if (isError || !listing) {
    return (
      <div className="container py-24 text-center">
        <AlertCircle size={48} className="mx-auto text-gray-200 mb-4" />
        <h1 className="text-xl font-bold text-gray-700 mb-2">Listing not found</h1>
        <p className="text-gray-400 text-sm mb-6">This ad may have been removed or expired.</p>
        <Button onClick={() => navigate('/search')}>Browse listings</Button>
      </div>
    )
  }

  const title       = (isAm && listing.titleAm)       ? listing.titleAm       : listing.title
  const description = (isAm && listing.descriptionAm) ? listing.descriptionAm : listing.description
  const location    = (isAm && listing.location.nameAm) ? listing.location.nameAm : listing.location.name
  const category    = (isAm && listing.category.nameAm) ? listing.category.nameAm : listing.category.name
  const seller      = listing.seller?.sellerProfile
  const images      = listing.images

  function toggleFav() {
    if (!listing) return
    if (!me) { navigate('/auth/login'); return }
    if (listing.isFavorited) removeMutation.mutate(listing.id)
    else addMutation.mutate(listing.id)
  }

  function handleContact() {
    if (!listing) return
    if (!me) { navigate('/auth/login', { state: { from: window.location.pathname } }); return }
    // Prevent messaging yourself
    if (me.id === listing.sellerId) {
      alert("This is your own listing — you can't message yourself.")
      return
    }
    setContactLoading(true)
    startConv.mutate(
      {
        recipientId: listing.sellerId,
        listingId:   listing.id,
        message:     `Hi, I'm interested in your listing: ${listing.title}`,
      },
      {
        onSuccess: (data) => navigate(`/conversations/${data.conversation.id}`),
        onError: (err) => {
          console.error('Failed to start conversation:', err)
          alert('Could not start conversation. Please try again.')
        },
        onSettled: () => setContactLoading(false),
      },
    )
  }

  function handleShare() {
    if (!listing) return
    void navigator.share?.({ title: listing.title, url: window.location.href })
      .catch(() => void navigator.clipboard?.writeText(window.location.href))
  }

  function openReportModal() {
    if (!me) { navigate('/auth/login', { state: { from: window.location.pathname } }); return }
    setReportFeedback(null)
    setShowReportModal(true)
  }

  async function handleSubmitReport(e: React.FormEvent) {
    e.preventDefault()
    if (!listing) return
    setReportSubmitting(true)
    setReportFeedback(null)
    try {
      await api.post('/reports', {
        listingId: listing.id,
        reason: reportReason,
        details: reportDetails.trim() || undefined,
      })
      setReportFeedback({ ok: true, msg: 'Thank you. Your report has been submitted for review.' })
      setReportDetails('')
    } catch (err) {
      setReportFeedback({ ok: false, msg: getApiError(err).message })
    } finally {
      setReportSubmitting(false)
    }
  }

  return (
    <div className="bg-gray-50 min-h-screen pb-16">
      <div className="container pt-5">

        {/* Breadcrumb */}
        <nav className="flex items-center gap-2 text-sm text-gray-400 mb-5">
          <Link to="/" className="hover:text-accent-600 transition-colors">Home</Link>
          <span>/</span>
          <Link to={`/search?categoryId=${listing.categoryId}`} className="hover:text-accent-600 transition-colors">{category}</Link>
          <span>/</span>
          <span className="text-gray-600 font-medium truncate max-w-xs">{listing.title}</span>
        </nav>

        <div className="grid lg:grid-cols-[1fr_380px] gap-7">

          {/* ── Left ─────────────────────────────────────── */}
          <div className="space-y-5">

            {/* Image gallery */}
            <div className="bg-white rounded-2xl border border-gray-100 shadow-card overflow-hidden">
              <div className="relative bg-gray-100 aspect-[4/3]">
                {images.length > 0 ? (
                  <img src={resolveMediaUrl(images[imgIndex]?.url)} alt={title} className="w-full h-full object-contain" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <span className="text-6xl opacity-30">📷</span>
                  </div>
                )}
                {images.length > 1 && (
                  <>
                    <button onClick={() => setImgIndex(i => (i - 1 + images.length) % images.length)}
                      className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 bg-white/95 rounded-full shadow-md flex items-center justify-center hover:bg-white">
                      <ChevronLeft size={20} />
                    </button>
                    <button onClick={() => setImgIndex(i => (i + 1) % images.length)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 bg-white/95 rounded-full shadow-md flex items-center justify-center hover:bg-white">
                      <ChevronRight size={20} />
                    </button>
                    <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-1.5">
                      {images.map((_, i) => (
                        <button key={i} onClick={() => setImgIndex(i)}
                          className={cn('rounded-full transition-all', i === imgIndex ? 'w-5 h-2 bg-accent-500' : 'w-2 h-2 bg-white/60')} />
                      ))}
                    </div>
                    <div className="absolute top-3 right-3 bg-brand-900/60 text-white text-xs font-semibold px-2 py-1 rounded-full backdrop-blur-sm">
                      {imgIndex + 1}/{images.length}
                    </div>
                  </>
                )}
              </div>
              {images.length > 1 && (
                <div className="flex gap-2 p-3 overflow-x-auto scrollbar-thin border-t border-gray-100">
                  {images.map((img, i) => (
                    <button key={i} onClick={() => setImgIndex(i)}
                      className={cn('shrink-0 w-16 h-16 rounded-xl overflow-hidden border-2 transition-all',
                        i === imgIndex ? 'border-accent-500 shadow-md' : 'border-transparent opacity-60 hover:opacity-100')}>
                      <img src={resolveMediaUrl(img.thumbnailUrl ?? img.url)} alt="" className="w-full h-full object-cover" />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Description */}
            <div className="bg-white rounded-2xl border border-gray-100 shadow-card p-6">
              <h2 className="font-bold text-gray-900 mb-3 flex items-center gap-2">
                <span className="w-1 h-5 bg-accent-500 rounded-full" /> Description
              </h2>
              <p className="text-sm text-gray-700 whitespace-pre-line leading-relaxed">{description}</p>
            </div>

            {/* Specs */}
            {listing.attributes.length > 0 && (
              <div className="bg-white rounded-2xl border border-gray-100 shadow-card p-6">
                <h2 className="font-bold text-gray-900 mb-4 flex items-center gap-2">
                  <span className="w-1 h-5 bg-accent-500 rounded-full" /> Specifications
                </h2>
                <dl className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {listing.attributes.map((a) => (
                    <div key={a.id} className="bg-gray-50 rounded-xl p-3">
                      <dt className="text-xs text-gray-400 font-medium mb-1">
                        {(isAm && a.categoryAttribute.nameAm) ? a.categoryAttribute.nameAm : a.categoryAttribute.name}
                        {a.categoryAttribute.unit && ` (${a.categoryAttribute.unit})`}
                      </dt>
                      <dd className="text-sm font-bold text-gray-900">{a.value}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            )}

            {/* Tags */}
            {listing.tags.length > 0 && (
              <div className="flex flex-wrap gap-2 items-center">
                <Tag size={13} className="text-gray-300" />
                {listing.tags.map(tag => (
                  <Link key={tag} to={`/search?q=${encodeURIComponent(tag)}`}
                    className="text-xs bg-white border border-gray-200 text-gray-500 hover:border-accent-300 hover:text-accent-600 px-2.5 py-1 rounded-full transition-colors">
                    #{tag}
                  </Link>
                ))}
              </div>
            )}

            {/* Meta */}
            <div className="bg-white rounded-2xl border border-gray-100 shadow-card p-5">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm">
                {[
                  { icon: Calendar, label: 'Posted',   value: listing.publishedAt ? timeAgo(listing.publishedAt) : '—' },
                  { icon: Eye,      label: 'Views',    value: listing.views.toLocaleString() },
                  { icon: MapPin,   label: 'Location', value: location },
                  { icon: Heart,    label: 'Saves',    value: String(listing.favoritesCount) },
                ].map(({ icon: Icon, label, value }) => (
                  <div key={label} className="flex items-center gap-2">
                    <Icon size={14} className="text-gray-300 shrink-0" />
                    <div>
                      <p className="text-xs text-gray-400">{label}</p>
                      <p className="font-semibold text-gray-700 text-xs mt-0.5">{value}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* ── Right ────────────────────────────────────── */}
          <div className="space-y-4">

            {/* Price card */}
            <div className="bg-white rounded-2xl border border-gray-100 shadow-card p-5 sticky top-20">
              <p className="text-3xl font-extrabold text-gray-900 tabular-nums mb-0.5">
                {formatPrice(listing.price, listing.currency)}
              </p>
              {listing.isNegotiable && (
                <p className="text-xs text-gray-400 font-medium mb-3">Price is negotiable</p>
              )}
              <h1 className="text-base font-bold text-gray-900 leading-snug mb-3">{title}</h1>
              <div className="flex flex-wrap gap-2 mb-5">
                <ConditionBadge condition={listing.condition} />
                <span className="badge badge-gray flex items-center gap-1"><MapPin size={10} />{location}</span>
              </div>

              <div className="space-y-2.5">
                <Button size="lg" className="w-full bg-accent-500 hover:bg-accent-600 text-white"
                  loading={contactLoading} onClick={handleContact}>
                  <MessageSquare size={16} /> {t('listing.contact')}
                </Button>
                {me && me.id !== listing.sellerId && (
                  <Link to={`/checkout/${listing.id}`} className="block">
                    <Button size="lg" variant="dark" className="w-full">
                      <ShoppingBag size={16} /> Buy Now
                    </Button>
                  </Link>
                )}
                <div className="grid grid-cols-3 gap-2">
                  <Button
                    variant={listing.isFavorited ? 'dark' : 'secondary'}
                    size="md"
                    onClick={toggleFav}
                    className="flex-col gap-1 h-14"
                  >
                    <Heart size={15} fill={listing.isFavorited ? 'currentColor' : 'none'} />
                    <span className="text-[10px]">{listing.isFavorited ? 'Saved' : 'Save'}</span>
                  </Button>
                  <Button variant="secondary" size="md" onClick={handleShare} className="flex-col gap-1 h-14">
                    <Share2 size={15} />
                    <span className="text-[10px]">Share</span>
                  </Button>
                  <Button
                    variant="ghost"
                    size="md"
                    onClick={openReportModal}
                    className="flex-col gap-1 h-14 text-red-400 hover:text-red-600 hover:bg-red-50"
                  >
                    <Flag size={15} />
                    <span className="text-[10px]">Report</span>
                  </Button>
                </div>
              </div>
            </div>

            {/* Seller card */}
            <div className="bg-white rounded-2xl border border-gray-100 shadow-card p-5">
              {seller ? (
                <>
                  <Link to={`/sellers/${seller.id}`} className="flex items-center gap-3 mb-4 hover:opacity-90 transition-opacity group">
                    {seller.logoUrl ? (
                      <img src={resolveMediaUrl(seller.logoUrl)} alt="" className="w-12 h-12 rounded-xl object-cover border border-gray-100" />
                    ) : (
                      <div className="w-12 h-12 rounded-xl bg-accent-50 flex items-center justify-center text-accent-600 font-extrabold text-xl border border-accent-100">
                        {seller.businessName[0]}
                      </div>
                    )}
                    <div>
                      <div className="flex items-center gap-1.5">
                        <p className="font-bold text-gray-900 text-sm group-hover:text-accent-600 transition-colors">{seller.businessName}</p>
                        {seller.isVerified && <ShieldCheck size={13} className="text-accent-500" />}
                      </div>
                      <div className="flex items-center gap-1 mt-0.5">
                        <Star size={11} className="text-amber-400 fill-amber-400" />
                        <span className="text-xs text-gray-500">{Number(seller.rating).toFixed(1)}</span>
                      </div>
                    </div>
                  </Link>
                  <div className="flex gap-2">
                    <Link to={`/sellers/${seller.id}`} className="flex-1">
                      <Button variant="secondary" size="sm" className="w-full">View Store</Button>
                    </Link>
                    {me && me.id !== listing.sellerId && (
                      <Button
                        size="sm"
                        className="flex-1 bg-accent-500 hover:bg-accent-600 text-white"
                        loading={contactLoading}
                        onClick={handleContact}
                      >
                        <MessageSquare size={13} /> Message
                      </Button>
                    )}
                  </div>
                </>
              ) : (
                <div className="text-center py-2">
                  <p className="text-sm text-gray-400 mb-3">Seller profile not available</p>
                  {me && me.id !== listing.sellerId && (
                    <Button
                      size="sm"
                      className="w-full bg-accent-500 hover:bg-accent-600 text-white"
                      loading={contactLoading}
                      onClick={handleContact}
                    >
                      <MessageSquare size={13} /> Contact Seller
                    </Button>
                  )}
                </div>
              )}
            </div>

            {/* Safety tip */}
            <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4">
              <p className="text-xs font-bold text-amber-800 mb-2 flex items-center gap-1.5">
                <ShieldCheck size={13} /> Safety Tips
              </p>
              <ul className="text-xs text-amber-700 space-y-1 list-disc list-inside leading-relaxed">
                <li>Meet in a safe, public place</li>
                <li>Never pay in advance</li>
                <li>Inspect item before paying</li>
              </ul>
            </div>
          </div>
        </div>

        {/* Related */}
        {(related?.length ?? 0) > 0 && (
          <section className="mt-12">
            <h2 className="section-title mb-5 flex items-center gap-2">
              <span className="w-1 h-5 bg-accent-500 rounded-full" /> Similar Listings
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
              {related!.map(l => <ListingCard key={l.id} listing={l as never} />)}
            </div>
          </section>
        )}
      </div>

      {/* Report Modal */}
      {showReportModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl">
            <h3 className="text-lg font-bold text-gray-900 mb-1">Report Listing</h3>
            <p className="text-xs text-gray-500 mb-4">Help us keep Tsige Gebeya safe and trustworthy.</p>
            <form onSubmit={(e) => void handleSubmitReport(e)} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Reason</label>
                <select
                  value={reportReason}
                  onChange={(e) => setReportReason(e.target.value)}
                  className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm"
                >
                  <option value="PROHIBITED_ITEM">Prohibited Item</option>
                  <option value="SPAM">Spam</option>
                  <option value="DUPLICATE">Duplicate Listing</option>
                  <option value="FRAUDULENT">Fraudulent / Scam</option>
                  <option value="INAPPROPRIATE_CONTENT">Inappropriate Content</option>
                  <option value="WRONG_CATEGORY">Wrong Category</option>
                  <option value="OTHER">Other</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Additional Details (optional)</label>
                <textarea
                  rows={3}
                  value={reportDetails}
                  onChange={(e) => setReportDetails(e.target.value)}
                  placeholder="Share any context that helps our moderators…"
                  className="w-full rounded-xl border border-gray-200 p-2.5 text-sm"
                />
              </div>
              {reportFeedback && (
                <p className={`text-xs font-medium px-3 py-2 rounded-lg ${reportFeedback.ok ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-600'}`}>
                  {reportFeedback.msg}
                </p>
              )}
              <div className="flex justify-end gap-2">
                <Button type="button" variant="ghost" onClick={() => setShowReportModal(false)}>Close</Button>
                {!reportFeedback?.ok && (
                  <Button type="submit" loading={reportSubmitting}>Submit Report</Button>
                )}
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
