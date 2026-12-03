import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { ArrowRight, Shield, Zap, Star, TrendingUp, Users, Package } from 'lucide-react'
import { SearchBar } from '@/components/search/SearchBar'
import { ListingCard, ListingCardSkeleton } from '@/components/listing/ListingCard'
import { useCategoryTree } from '@/hooks/useCategories'
import { useBrowseListings } from '@/hooks/useListings'
import { Button } from '@/components/ui/Button'
import { BrandLogo } from '@/components/brand/BrandLogo'

// Curated Unsplash category images (free, no attribution required in UI)
const CATEGORY_IMAGES: Record<string, string> = {
  'electronics':        'https://images.unsplash.com/photo-1491933382434-500287f9b54b?w=300&h=200&fit=crop',
  'phones-tablets':     'https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?w=300&h=200&fit=crop',
  'vehicles':           'https://images.unsplash.com/photo-1494976388531-d1058494cdd8?w=300&h=200&fit=crop',
  'property':           'https://images.unsplash.com/photo-1560518883-ce09059eeffa?w=300&h=200&fit=crop',
  'fashion':            'https://images.unsplash.com/photo-1483985988355-763728e1935b?w=300&h=200&fit=crop',
  'home-furniture':     'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?w=300&h=200&fit=crop',
  'jobs':               'https://images.unsplash.com/photo-1521737604893-d14cc237f11d?w=300&h=200&fit=crop',
  'services':           'https://images.unsplash.com/photo-1581578731548-c64695cc6952?w=300&h=200&fit=crop',
  'agriculture':        'https://images.unsplash.com/photo-1500937386664-56d1dfef3854?w=300&h=200&fit=crop',
  'baby-kids':          'https://images.unsplash.com/photo-1515488042361-ee00e0ddd4e4?w=300&h=200&fit=crop',
  'sports-fitness':     'https://images.unsplash.com/photo-1517836357463-d25dfeac3438?w=300&h=200&fit=crop',
  'beauty-personal-care':'https://images.unsplash.com/photo-1596462502278-27bfdc403348?w=300&h=200&fit=crop',
}

const HOW_IT_WORKS = [
  {
    step: '01',
    icon: Package,
    title: 'Post Your Ad',
    titleAm: 'ማስታወቂያ ይለጥፉ',
    desc: 'Describe your item, set your price, upload photos. Takes 2 minutes.',
    image: 'https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?w=600&h=400&fit=crop',
  },
  {
    step: '02',
    icon: Users,
    title: 'Connect with Buyers',
    titleAm: 'ከገዥዎች ጋር ይገናኙ',
    desc: 'Receive messages directly from interested buyers across Ethiopia.',
    image: 'https://images.unsplash.com/photo-1577563908411-5077b6dc7624?w=600&h=400&fit=crop',
  },
  {
    step: '03',
    icon: TrendingUp,
    title: 'Close the Deal',
    titleAm: 'ስምምነቱን ይደምዱ',
    desc: 'Meet safely, complete the transaction, leave a review.',
    image: 'https://images.unsplash.com/photo-1554224155-6726b3ff858f?w=600&h=400&fit=crop',
  },
]

export function HomePage() {
  const { i18n } = useTranslation()
  const isAm = i18n.language === 'am'

  const { data: categories, isLoading: catsLoading } = useCategoryTree()
  const { data: featured } = useBrowseListings({ featured: 'true' as unknown as boolean, limit: 4 })
  const { data: latest }   = useBrowseListings({ limit: 8, sortBy: 'publishedAt', sortOrder: 'desc' })

  const rootCats = categories?.slice(0, 12) ?? []

  return (
    <div className="bg-gray-50">

      {/* ── HERO ─────────────────────────────────────────────── */}
      <section className="relative overflow-hidden bg-brand-800 min-h-[560px] flex items-center">
        {/* Background image with dark overlay */}
        <div className="absolute inset-0">
          <img
            src="https://images.unsplash.com/photo-1567401893414-76b7b1e5a7a5?w=1800&h=900&fit=crop"
            alt=""
            className="w-full h-full object-cover opacity-20"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-brand-900/95 via-brand-800/80 to-brand-700/60" />
        </div>

        <div className="relative container py-20 md:py-28">
          <div className="max-w-xl">
            {/* Hero: logo + badge */}
            <div className="flex flex-col items-center sm:items-start gap-4 mb-6">
              <BrandLogo size="xl" variant="badge" linked={false} />
              <div className="inline-flex items-center gap-2 bg-white/15 backdrop-blur-sm text-white/90 border border-white/20 text-xs font-bold px-4 py-1.5 rounded-full">
                🇪🇹 Ethiopia's Trusted Marketplace
              </div>
            </div>

            <h1 className="text-4xl md:text-5xl lg:text-6xl font-extrabold text-white mb-5 tracking-tight leading-[1.1]">
              Buy & Sell<br />
              <span className="text-accent-400">Anything</span><br />
              in Ethiopia
            </h1>

            {isAm && (
              <p className="text-gray-300 text-lg mb-3 font-amharic">
                በኢትዮጵያ ሽያጭ እና ግዢ
              </p>
            )}

            <p className="text-gray-300 text-base md:text-lg mb-8 leading-relaxed">
              Millions of listings. Verified sellers. Safe & simple.
            </p>

            <SearchBar size="lg" />

            {/* Quick category links */}
            <div className="mt-5 flex flex-wrap gap-2">
              <span className="text-gray-500 text-xs self-center">Popular:</span>
              {['Phones', 'Cars', 'Property', 'Laptops', 'Fashion'].map((t) => (
                <Link
                  key={t}
                  to={`/search?q=${encodeURIComponent(t)}`}
                  className="text-xs text-gray-300 hover:text-white bg-white/10 hover:bg-white/20 px-3 py-1 rounded-full border border-white/10 transition-colors"
                >
                  {t}
                </Link>
              ))}
            </div>
          </div>
        </div>

        {/* Stats floating card — desktop */}
        <div className="absolute right-8 top-1/2 -translate-y-1/2 hidden xl:flex flex-col gap-3 w-64">
          {[
            { label: 'Active Listings',  value: '10,000+', icon: '📦' },
            { label: 'Ethiopian Cities', value: '50+',     icon: '📍' },
            { label: 'Happy Sellers',    value: '5,000+',  icon: '⭐' },
          ].map((stat) => (
            <div key={stat.label} className="glass rounded-2xl p-4 flex items-center gap-3">
              <span className="text-2xl">{stat.icon}</span>
              <div>
                <p className="text-xl font-extrabold text-gray-900">{stat.value}</p>
                <p className="text-xs text-gray-500">{stat.label}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ── TRUST BAR ────────────────────────────────────────── */}
      <div className="bg-white border-b border-gray-100">
        <div className="container py-4">
          <div className="flex items-center justify-center gap-8 md:gap-16 flex-wrap">
            {[
              { icon: Shield,   label: 'Verified Sellers' },
              { icon: Zap,      label: 'Post in 2 Minutes' },
              { icon: Star,     label: '4.8 / 5 Rating' },
              { icon: Users,    label: '100,000+ Users' },
            ].map(({ icon: Icon, label }) => (
              <div key={label} className="flex items-center gap-2 text-gray-500">
                <Icon size={15} className="text-accent-500 shrink-0" />
                <span className="text-sm font-medium">{label}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── CATEGORIES WITH IMAGES ───────────────────────────── */}
      <section className="container pt-14 pb-10">
        <div className="flex items-end justify-between mb-8">
          <div>
            <h2 className="text-3xl font-extrabold text-gray-900 tracking-tight">Browse Categories</h2>
            <p className="text-gray-400 text-sm mt-1">{rootCats.length} categories · Find exactly what you need</p>
          </div>
          <Link to="/search" className="text-sm font-semibold text-accent-600 hover:text-accent-700 flex items-center gap-1 group">
            View all <ArrowRight size={14} className="group-hover:translate-x-0.5 transition-transform" />
          </Link>
        </div>

        {catsLoading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
            {Array.from({ length: 12 }).map((_, i) => (
              <div key={i} className="h-36 rounded-2xl skeleton" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
            {rootCats.map((cat) => {
              const img = CATEGORY_IMAGES[cat.slug] ?? `https://images.unsplash.com/photo-1472851294608-062f824d29cc?w=300&h=200&fit=crop`
              const name = (isAm && cat.nameAm) ? cat.nameAm : cat.name
              return (
                <Link
                  key={cat.id}
                  to={`/search?categoryId=${cat.id}`}
                  className="group relative rounded-2xl overflow-hidden aspect-[4/3] cursor-pointer"
                >
                  <img
                    src={img}
                    alt={name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
                  <div className="absolute bottom-0 left-0 right-0 p-3">
                    <p className="text-white text-sm font-bold leading-tight truncate">{name}</p>
                    {(cat._count?.listings ?? 0) > 0 && (
                      <p className="text-white/70 text-[11px] mt-0.5">{cat._count?.listings?.toLocaleString()} ads</p>
                    )}
                  </div>
                </Link>
              )
            })}
          </div>
        )}
      </section>

      {/* ── HOW IT WORKS ─────────────────────────────────────── */}
      <section className="bg-brand-800 py-20">
        <div className="container">
          <div className="text-center mb-14">
            <p className="text-accent-400 text-sm font-bold uppercase tracking-widest mb-2">Simple Process</p>
            <h2 className="text-3xl md:text-4xl font-extrabold text-white tracking-tight">
              How Tsige Gebeya Works
            </h2>
            <p className="text-gray-400 mt-3 text-base max-w-lg mx-auto">
              Buying and selling on Tsige Gebeya is fast, safe, and free.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            {HOW_IT_WORKS.map((step) => (
              <div key={step.step} className="group">
                <div className="relative overflow-hidden rounded-2xl aspect-video mb-5 shadow-card-lg">
                  <img
                    src={step.image}
                    alt={step.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-brand-900/80 to-transparent" />
                  <div className="absolute top-4 left-4 w-10 h-10 bg-accent-500 rounded-xl flex items-center justify-center">
                    <step.icon size={18} className="text-white" />
                  </div>
                  <div className="absolute bottom-4 left-4">
                    <span className="text-4xl font-black text-white/20">{step.step}</span>
                  </div>
                </div>
                <h3 className="text-lg font-bold text-white mb-2">{step.title}</h3>
                {isAm && <p className="text-gray-400 text-sm font-amharic mb-1">{step.titleAm}</p>}
                <p className="text-gray-400 text-sm leading-relaxed">{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── FEATURED LISTINGS ────────────────────────────────── */}
      {(featured?.data?.length ?? 0) > 0 && (
        <section className="container py-14">
          <div className="flex items-end justify-between mb-8">
            <div>
              <p className="text-accent-600 text-xs font-bold uppercase tracking-widest mb-1">Promoted</p>
              <h2 className="text-3xl font-extrabold text-gray-900 tracking-tight">Featured Listings</h2>
            </div>
            <Link to="/search?featured=true" className="text-sm font-semibold text-accent-600 hover:text-accent-700 flex items-center gap-1 group">
              See all <ArrowRight size={14} className="group-hover:translate-x-0.5 transition-transform" />
            </Link>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {featured!.data.map((l) => <ListingCard key={l.id} listing={l} />)}
          </div>
        </section>
      )}

      {/* ── LATEST LISTINGS ──────────────────────────────────── */}
      <section className="container pb-20">
        <div className="flex items-end justify-between mb-8">
          <div>
            <p className="text-accent-600 text-xs font-bold uppercase tracking-widest mb-1">Just Added</p>
            <h2 className="text-3xl font-extrabold text-gray-900 tracking-tight">Latest Listings</h2>
          </div>
          <Link to="/search" className="text-sm font-semibold text-accent-600 hover:text-accent-700 flex items-center gap-1 group">
            View all <ArrowRight size={14} className="group-hover:translate-x-0.5 transition-transform" />
          </Link>
        </div>

        {!latest ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
            {Array.from({ length: 8 }).map((_, i) => <ListingCardSkeleton key={i} />)}
          </div>
        ) : latest.data.length === 0 ? (
          <div className="text-center py-20 bg-white rounded-3xl border border-dashed border-gray-200">
            <p className="text-5xl mb-4">🛍️</p>
            <p className="text-xl font-bold text-gray-700 mb-2">No listings yet</p>
            <p className="text-gray-400 text-sm mb-6">Be the first to post!</p>
            <Link to="/dashboard/listings/new"><Button size="lg">Post a Free Ad</Button></Link>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
              {latest.data.map((l) => <ListingCard key={l.id} listing={l} />)}
            </div>
            {(latest.pagination?.total ?? 0) > 8 && (
              <div className="text-center mt-10">
                <Link to="/search">
                  <Button variant="secondary" size="xl">
                    Browse all {latest.pagination.total.toLocaleString()} listings
                    <ArrowRight size={16} />
                  </Button>
                </Link>
              </div>
            )}
          </>
        )}
      </section>

      {/* ── SELL CTA ─────────────────────────────────────────── */}
      <section className="relative overflow-hidden py-24">
        <img
          src="https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?w=1800&h=600&fit=crop"
          alt=""
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-brand-900/85" />
        <div className="relative container text-center max-w-xl mx-auto">
          <p className="text-accent-400 text-sm font-bold uppercase tracking-widest mb-4">Start Selling Today</p>
          <h2 className="text-4xl font-extrabold text-white mb-4 tracking-tight">
            Your buyers are waiting
          </h2>
          <p className="text-gray-300 text-base mb-2 leading-relaxed">
            Post your first ad for free and reach millions of buyers across all of Ethiopia.
          </p>
          <p className="text-gray-500 text-sm mb-8 font-amharic">
            ማስታወቂያዎን በነጻ ይለጥፉ — ሚሊዮኖች ገዥዎች ይጠብቁዎታል
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Link to="/auth/register">
              <Button size="xl" className="bg-accent-500 hover:bg-accent-600 text-white w-full sm:w-auto">
                Start Selling — Free
              </Button>
            </Link>
            <Link to="/search">
              <Button size="xl" variant="secondary" className="w-full sm:w-auto">
                Browse Listings
              </Button>
            </Link>
          </div>
        </div>
      </section>
    </div>
  )
}
