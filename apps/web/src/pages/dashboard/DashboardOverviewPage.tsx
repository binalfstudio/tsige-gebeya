import { Link } from 'react-router-dom'
import { ShoppingBag, Eye, Star, ListPlus, ArrowRight, TrendingUp, MessageSquare, Heart, Package } from 'lucide-react'
import { useMySellerProfile } from '@/hooks/useSellers'
import { useMyListings } from '@/hooks/useListings'
import { useMe } from '@/hooks/useAuth'
import { ListingCard, ListingCardSkeleton } from '@/components/listing/ListingCard'
import { Button } from '@/components/ui/Button'
import { cn } from '@/lib/utils'

export function DashboardOverviewPage() {
  const { data: user }         = useMe()
  const { data: seller }       = useMySellerProfile()
  const { data: listingsData } = useMyListings({ limit: 4 } as never)
  const totalViews = listingsData?.data.reduce((s, l) => s + l.views, 0) ?? 0

  const stats = [
    { label: 'Active Listings', value: seller?.totalListings ?? 0,  icon: ShoppingBag, bg: 'bg-blue-50',   text: 'text-blue-600',   border: 'border-blue-100' },
    { label: 'Total Views',     value: totalViews,                   icon: Eye,          bg: 'bg-amber-50',  text: 'text-amber-600',  border: 'border-amber-100' },
    { label: 'Total Sales',     value: seller?.totalSales ?? 0,     icon: TrendingUp,   bg: 'bg-emerald-50',text: 'text-emerald-600',border: 'border-emerald-100' },
    { label: 'Rating',          value: Number(seller?.rating ?? 0).toFixed(1), icon: Star, bg: 'bg-purple-50', text: 'text-purple-600', border: 'border-purple-100' },
  ]

  return (
    <div className="space-y-7">
      {/* Welcome banner with image */}
      <div className="relative overflow-hidden rounded-2xl bg-brand-800 text-white">
        <img
          src="https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=1200&h=400&fit=crop"
          alt=""
          className="absolute inset-0 w-full h-full object-cover opacity-20"
        />
        <div className="relative p-7 flex items-center justify-between flex-wrap gap-4">
          <div>
            <p className="text-gray-400 text-sm font-medium mb-1">Welcome back, {user?.firstName} 👋</p>
            <h1 className="text-2xl font-extrabold tracking-tight">
              {seller ? 'Seller Dashboard' : 'Your Account'}
            </h1>
            <p className="text-gray-400 text-sm mt-1.5">
              {seller
                ? `${seller.businessName} · ${seller.totalListings} active listings`
                : 'Start selling on Tsige Gebeya today'}
            </p>
          </div>
          {!seller ? (
            <Link to="/dashboard/become-seller">
              <Button size="lg" className="bg-accent-500 hover:bg-accent-600 text-white">
                Start Selling <ArrowRight size={15} />
              </Button>
            </Link>
          ) : (
            <Link to="/dashboard/listings/new">
              <Button size="lg" className="bg-accent-500 hover:bg-accent-600 text-white">
                <ListPlus size={15} /> New Listing
              </Button>
            </Link>
          )}
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {stats.map(({ label, value, icon: Icon, bg, text, border }) => (
          <div key={label} className={cn('bg-white rounded-2xl border shadow-card p-4', border)}>
            <div className={cn('w-10 h-10 rounded-xl flex items-center justify-center mb-3', bg, text)}>
              <Icon size={18} />
            </div>
            <p className="text-2xl font-extrabold text-gray-900 tabular-nums">{value}</p>
            <p className="text-xs text-gray-400 font-medium mt-0.5">{label}</p>
          </div>
        ))}
      </div>

      {/* Quick actions */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: 'New Listing',  icon: ListPlus,     to: '/dashboard/listings/new', accent: true },
          { label: 'My Listings',  icon: Package,      to: '/dashboard/listings',     accent: false },
          { label: 'Messages',     icon: MessageSquare,to: '/conversations',           accent: false },
          { label: 'Saved',        icon: Heart,        to: '/favorites',              accent: false },
        ].map(({ label, icon: Icon, to, accent }) => (
          <Link
            key={label}
            to={to}
            className={cn(
              'flex flex-col items-center gap-2.5 p-4 rounded-2xl border text-center',
              'transition-all duration-150 hover:shadow-card hover:-translate-y-px',
              accent
                ? 'bg-accent-500 border-accent-600 text-white hover:bg-accent-600'
                : 'bg-white border-gray-100 text-gray-700 hover:border-gray-200',
            )}
          >
            <Icon size={20} />
            <span className="text-xs font-semibold">{label}</span>
          </Link>
        ))}
      </div>

      {/* Recent listings */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="section-title">My Listings</h2>
          <Link to="/dashboard/listings" className="text-sm font-semibold text-accent-600 hover:text-accent-700 flex items-center gap-1 group">
            View all <ArrowRight size={13} className="group-hover:translate-x-0.5 transition-transform" />
          </Link>
        </div>
        {!listingsData ? (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {Array.from({ length: 4 }).map((_, i) => <ListingCardSkeleton key={i} />)}
          </div>
        ) : listingsData.data.length === 0 ? (
          <div className="bg-white rounded-2xl border border-dashed border-gray-200 p-12 text-center">
            <Package size={36} className="mx-auto text-gray-200 mb-3" />
            <p className="text-sm font-semibold text-gray-500 mb-1">No listings yet</p>
            <p className="text-xs text-gray-400 mb-5">Post your first ad to start selling</p>
            <Link to="/dashboard/listings/new">
              <Button size="sm" className="bg-accent-500 hover:bg-accent-600 text-white">
                <ListPlus size={14} /> Post New Ad
              </Button>
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {listingsData.data.map((l) => (
              <div key={l.id} className="group relative">
                <ListingCard listing={l} />
                <Link
                  to={`/dashboard/listings/${l.id}/edit`}
                  className="absolute bottom-3 right-3 opacity-0 group-hover:opacity-100 transition-opacity"
                >
                  <Button size="sm" variant="secondary">Edit</Button>
                </Link>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
