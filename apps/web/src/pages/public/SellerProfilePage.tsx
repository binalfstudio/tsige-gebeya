import { useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { ShieldCheck, Star, MapPin, Globe, MessageSquare, Package } from 'lucide-react'
import { useSellerProfile, useSellerListings } from '@/hooks/useSellers'
import { useMe } from '@/hooks/useAuth'
import { useStartConversation } from '@/hooks/useMessages'
import { ListingCard, ListingCardSkeleton } from '@/components/listing/ListingCard'
import { Pagination } from '@/components/ui/Pagination'
import { EmptyState } from '@/components/ui/EmptyState'
import { PageSpinner } from '@/components/ui/Spinner'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { formatDate, resolveMediaUrl } from '@/lib/utils'

export function SellerProfilePage() {
  const { id }      = useParams<{ id: string }>()
  const { i18n }    = useTranslation()
  const navigate    = useNavigate()
  const { data: me } = useMe()
  const startConv   = useStartConversation()
  const isAm        = i18n.language === 'am'
  const [page, setPage] = useState(1)

  const { data: seller, isLoading } = useSellerProfile(id ?? '')
  const { data: listingsData }      = useSellerListings(id ?? '', page)

  function handleMessageSeller() {
    if (!seller) return
    if (!me) {
      navigate('/auth/login', { state: { from: window.location.pathname } })
      return
    }
    if (me.id === seller.userId) {
      alert("You can't message yourself.")
      return
    }
    startConv.mutate(
      { recipientId: seller.userId, message: `Hi ${seller.businessName}, I'd like to ask about your store.` },
      { onSuccess: (res) => navigate(`/conversations/${res.conversation.id}`) },
    )
  }

  if (isLoading) return <PageSpinner />
  if (!seller) {
    return (
      <div className="container py-20">
        <EmptyState icon={Package} title="Seller not found" description="This seller profile does not exist." />
      </div>
    )
  }

  const name     = (isAm && seller.businessNameAm) ? seller.businessNameAm : seller.businessName
  const desc     = (isAm && seller.descriptionAm)  ? seller.descriptionAm  : seller.description
  const location = seller.location ? ((isAm && seller.location.nameAm) ? seller.location.nameAm : seller.location.name) : null

  return (
    <div className="bg-gray-50 min-h-screen pb-16">
      {/* ── Banner ────────────────────────────────────────── */}
      <div className="relative h-52 bg-brand-800 overflow-hidden">
        <img
          src={seller.bannerUrl ?? "https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?w=1600&h=400&fit=crop"}
          alt=""
          className="w-full h-full object-cover opacity-40"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-brand-900/80 to-brand-700/40" />
      </div>

      <div className="container -mt-16 relative z-10">
        {/* ── Profile card ──────────────────────────────────── */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-card-md p-6 mb-6">
          <div className="flex items-start gap-5 flex-wrap">
            {/* Avatar */}
            <div className="shrink-0 -mt-8 ring-4 ring-white rounded-2xl shadow-lg">
              {seller.logoUrl ? (
                <img src={resolveMediaUrl(seller.logoUrl)} alt={name} className="w-20 h-20 rounded-2xl object-cover" />
              ) : (
                <div className="w-20 h-20 rounded-2xl bg-accent-50 border border-accent-100 flex items-center justify-center text-accent-600 text-3xl font-extrabold">
                  {name[0]}
                </div>
              )}
            </div>

            {/* Info */}
            <div className="flex-1 min-w-0">
              <div className="flex items-start justify-between gap-4 flex-wrap">
                <div>
                  <div className="flex items-center gap-2">
                    <h1 className="text-xl font-extrabold text-gray-900">{name}</h1>
                    {seller.isVerified && (
                      <Badge variant="accent">
                        <ShieldCheck size={11} /> Verified
                      </Badge>
                    )}
                  </div>
                  <div className="flex items-center gap-3 mt-1.5 text-sm text-gray-500 flex-wrap">
                    <span className="flex items-center gap-1">
                      <Star size={13} className="text-amber-400 fill-amber-400" />
                      <strong className="text-gray-900">{Number(seller.rating).toFixed(1)}</strong>
                      <span>({seller.totalReviews} reviews)</span>
                    </span>
                    {location && (
                      <span className="flex items-center gap-1"><MapPin size={12} />{location}</span>
                    )}
                    <span>Member since {formatDate(seller.createdAt)}</span>
                  </div>
                </div>
                <Button
                  size="md"
                  onClick={handleMessageSeller}
                  loading={startConv.isPending}
                  className="bg-accent-500 hover:bg-accent-600 text-white shrink-0"
                >
                  <MessageSquare size={15} /> Message
                </Button>
              </div>
            </div>
          </div>

          {/* Stats row */}
          <div className="grid grid-cols-3 gap-4 mt-5 pt-5 border-t border-gray-100">
            {[
              { label: 'Active Listings', value: seller.totalListings },
              { label: 'Total Sales',     value: seller.totalSales },
              { label: 'Rating',          value: Number(seller.rating).toFixed(1) },
            ].map(({ label, value }) => (
              <div key={label} className="text-center">
                <p className="text-2xl font-extrabold text-gray-900">{value}</p>
                <p className="text-xs text-gray-400 mt-0.5">{label}</p>
              </div>
            ))}
          </div>

          {/* About + links */}
          {(desc || seller.websiteUrl || seller.socialLinks) && (
            <div className="mt-5 pt-5 border-t border-gray-100 flex flex-col sm:flex-row gap-4">
              {desc && (
                <p className="flex-1 text-sm text-gray-600 leading-relaxed">{desc}</p>
              )}
              <div className="flex gap-3 shrink-0">
                {seller.websiteUrl && (
                  <a href={seller.websiteUrl} target="_blank" rel="noopener noreferrer"
                    className="flex items-center gap-1.5 text-sm text-accent-600 hover:text-accent-700 font-medium">
                    <Globe size={14} /> Website
                  </a>
                )}
                {(seller.socialLinks as Record<string, string> | null)?.telegram && (
                  <a href={`https://t.me/${(seller.socialLinks as Record<string, string>).telegram}`}
                    target="_blank" rel="noopener noreferrer"
                    className="text-sm text-accent-600 hover:text-accent-700 font-medium">
                    📱 Telegram
                  </a>
                )}
              </div>
            </div>
          )}
        </div>

        {/* ── Listings ──────────────────────────────────────── */}
        <div>
          <h2 className="section-title mb-5">
            Listings
            <span className="ml-2 text-gray-400 font-normal text-base">({listingsData?.pagination.total ?? 0})</span>
          </h2>

          {!listingsData ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
              {Array.from({ length: 8 }).map((_, i) => <ListingCardSkeleton key={i} />)}
            </div>
          ) : listingsData.data.length === 0 ? (
            <EmptyState icon={Package} title="No listings" description="This seller hasn't posted anything yet." />
          ) : (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                {listingsData.data.map(l => <ListingCard key={l.id} listing={l} />)}
              </div>
              <div className="mt-8">
                <Pagination page={page} totalPages={listingsData.pagination.totalPages} onPageChange={setPage} />
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
