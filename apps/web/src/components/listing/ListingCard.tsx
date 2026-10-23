import { Link } from 'react-router-dom'
import { Heart, MapPin, Eye, Zap } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { cn, formatPrice, timeAgo, getPrimaryImage } from '@/lib/utils'
import { ConditionBadge } from '@/components/ui/Badge'
import type { ListingCard as ListingCardType } from '@/hooks/useListings'

interface Props {
  listing:      ListingCardType
  isFavorited?: boolean
  onFavorite?:  (id: string) => void
  className?:   string
}

export function ListingCard({ listing, isFavorited, onFavorite, className }: Props) {
  const { i18n } = useTranslation()
  const isAm = i18n.language === 'am'

  const title    = (isAm && listing.titleAm) ? listing.titleAm : listing.title
  const location = (isAm && listing.location.nameAm) ? listing.location.nameAm : listing.location.name
  const image    = getPrimaryImage(listing.images)
  const isFeatured = listing.featuredUntil && new Date(listing.featuredUntil) > new Date()

  return (
    <article className={cn('listing-card group', isFeatured && 'ring-2 ring-accent-400/50', className)}>
      {/* Image */}
      <Link to={`/listings/${listing.slug}`} className="block relative overflow-hidden bg-gray-100">
        <img
          src={image}
          alt={title}
          loading="lazy"
          className="w-full h-48 object-cover group-hover:scale-105 transition-transform duration-300"
          onError={(e) => {
            ;(e.target as HTMLImageElement).src =
              "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='400' height='300'%3E%3Crect width='400' height='300' fill='%23f1f5f9'/%3E%3Ctext x='50%25' y='50%25' dominant-baseline='middle' text-anchor='middle' fill='%2394a3b8' font-size='13' font-family='system-ui'%3ENo Photo%3C/text%3E%3C/svg%3E"
          }}
        />
        {isFeatured && (
          <div className="absolute top-2 left-2 flex items-center gap-1 bg-accent-500 text-white text-[10px] font-bold px-2 py-0.5 rounded-full shadow-sm">
            <Zap size={9} fill="currentColor" /> Featured
          </div>
        )}
        {onFavorite && (
          <button
            onClick={(e) => { e.preventDefault(); e.stopPropagation(); onFavorite(listing.id) }}
            aria-label={isFavorited ? 'Remove from saved' : 'Save listing'}
            className={cn(
              'absolute top-2 right-2 w-8 h-8 rounded-full flex items-center justify-center shadow-md transition-all duration-150 hover:scale-110',
              isFavorited ? 'bg-red-500 text-white' : 'bg-white/95 text-gray-400 hover:text-red-500',
            )}
          >
            <Heart size={14} fill={isFavorited ? 'currentColor' : 'none'} />
          </button>
        )}
        {/* Condition badge overlay */}
        <div className="absolute bottom-2 left-2">
          <ConditionBadge condition={listing.condition} />
        </div>
      </Link>

      {/* Body */}
      <Link to={`/listings/${listing.slug}`} className="block p-3.5">
        <p className="text-base font-extrabold text-gray-900 tabular-nums mb-1 leading-none">
          {formatPrice(listing.price, listing.currency)}
          {listing.isNegotiable && (
            <span className="ml-1.5 text-[10px] font-medium text-gray-400 bg-gray-100 px-1.5 py-0.5 rounded-full align-middle">
              Negotiable
            </span>
          )}
        </p>

        <h3 className="text-sm font-semibold text-gray-800 line-clamp-2 leading-snug mb-2.5 group-hover:text-accent-600 transition-colors">
          {title}
        </h3>

        <div className="flex items-center justify-between pt-2 border-t border-gray-100">
          <div className="flex items-center gap-1 text-xs text-gray-400 min-w-0">
            <MapPin size={10} className="shrink-0 text-gray-300" />
            <span className="truncate">{location}</span>
          </div>
          <div className="flex items-center gap-2 text-[11px] text-gray-300 shrink-0 ml-2">
            <span className="flex items-center gap-1"><Eye size={10} />{listing.views}</span>
            <span>{timeAgo(listing.createdAt)}</span>
          </div>
        </div>
      </Link>
    </article>
  )
}

export function ListingCardSkeleton() {
  return (
    <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden shadow-card">
      <div className="h-48 skeleton rounded-none" />
      <div className="p-3.5 space-y-2.5">
        <div className="skeleton h-4 w-2/5 rounded-lg" />
        <div className="skeleton h-3.5 w-full rounded-lg" />
        <div className="skeleton h-3.5 w-3/4 rounded-lg" />
        <div className="flex justify-between pt-2">
          <div className="skeleton h-3 w-1/3 rounded" />
          <div className="skeleton h-3 w-1/5 rounded" />
        </div>
      </div>
    </div>
  )
}
