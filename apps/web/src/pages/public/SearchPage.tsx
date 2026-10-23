import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { SlidersHorizontal, X, ChevronDown, ChevronUp, Search } from 'lucide-react'
import { useSearch } from '@/hooks/useSearch'
import { useCategoryTree } from '@/hooks/useCategories'
import { useLocationTree } from '@/hooks/useLocations'
import { ListingCard, ListingCardSkeleton } from '@/components/listing/ListingCard'
import { Pagination } from '@/components/ui/Pagination'
import { Button } from '@/components/ui/Button'
import { Input, Select } from '@/components/ui/Input'
import { SearchBar } from '@/components/search/SearchBar'
import { cn } from '@/lib/utils'

const CONDITIONS = [
  { value: 'NEW', label: 'New' }, { value: 'LIKE_NEW', label: 'Like New' },
  { value: 'GOOD', label: 'Good' }, { value: 'FAIR', label: 'Fair' }, { value: 'FOR_PARTS', label: 'For Parts' },
]
const SORT_OPTIONS = [
  { value: 'publishedAt_desc', label: 'Newest First' },
  { value: 'price_asc',        label: 'Price: Low → High' },
  { value: 'price_desc',       label: 'Price: High → Low' },
  { value: 'views_desc',       label: 'Most Viewed' },
]

export function SearchPage() {
  const [sp, setSp] = useSearchParams()
  const [filtersOpen, setFiltersOpen] = useState(false)

  const query      = sp.get('q')          ?? ''
  const categoryId = sp.get('categoryId') ?? ''
  const locationId = sp.get('locationId') ?? ''
  const minPrice   = sp.get('minPrice')   ? Number(sp.get('minPrice')) : undefined
  const maxPrice   = sp.get('maxPrice')   ? Number(sp.get('maxPrice')) : undefined
  const condition  = sp.get('condition')  ?? ''
  const sortRaw    = sp.get('sort')       ?? 'publishedAt_desc'
  const page       = Number(sp.get('page') ?? 1)
  const [sortBy, sortOrder] = sortRaw.split('_') as [string, string]

  const [localMin,  setLocalMin]  = useState(sp.get('minPrice') ?? '')
  const [localMax,  setLocalMax]  = useState(sp.get('maxPrice') ?? '')
  const [localCond, setLocalCond] = useState(condition)

  const { data: categories } = useCategoryTree()
  const { data: locations }  = useLocationTree()
  const { data, isFetching } = useSearch({ q: query || undefined, categoryId: categoryId || undefined, locationId: locationId || undefined, minPrice, maxPrice, condition: condition || undefined, sortBy, sortOrder, page, limit: 20 })

  function setParam(key: string, value: string | undefined) {
    setSp(prev => { const n = new URLSearchParams(prev); if (value) n.set(key, value); else n.delete(key); n.set('page', '1'); return n })
  }
  function applyFilters() {
    setSp(prev => { const n = new URLSearchParams(prev); if (localMin) n.set('minPrice', localMin); else n.delete('minPrice'); if (localMax) n.set('maxPrice', localMax); else n.delete('maxPrice'); if (localCond) n.set('condition', localCond); else n.delete('condition'); n.set('page', '1'); return n }); setFiltersOpen(false)
  }
  function clearFilters() {
    setLocalMin(''); setLocalMax(''); setLocalCond('')
    setSp(prev => { const n = new URLSearchParams(); if (prev.get('q')) n.set('q', prev.get('q')!); return n })
  }

  const hasFilters = !!(categoryId || locationId || minPrice || maxPrice || condition)
  const allCats = categories?.flatMap(c => [{ value: c.id, label: c.name }, ...(c.children?.map(ch => ({ value: ch.id, label: `  └ ${ch.name}` })) ?? [])]) ?? []
  const allLocs = locations?.flatMap(r => [{ value: r.id, label: r.name }, ...(r.children?.map(c => ({ value: c.id, label: `  └ ${c.name}` })) ?? [])]) ?? []

  return (
    <div className="bg-gray-50 min-h-screen">
      {/* Search header */}
      <div className="bg-brand-800 shadow-nav">
        <div className="container py-4">
          <SearchBar initialValue={query} size="sm" />
        </div>
      </div>

      <div className="container py-6">
        {/* Controls */}
        <div className="flex items-center justify-between mb-5 flex-wrap gap-3">
          <div>
            <h1 className="text-xl font-bold text-gray-900">
              {query ? <>Results for "<span className="text-accent-600">{query}</span>"</> : 'All Listings'}
            </h1>
            {data && <p className="text-sm text-gray-400 mt-0.5">{data.pagination.total.toLocaleString()} listings found</p>}
          </div>
          <div className="flex items-center gap-2">
            <select
              value={sortRaw}
              onChange={e => setParam('sort', e.target.value)}
              className="text-sm border border-gray-200 rounded-xl px-3 py-2 bg-white shadow-sm focus:ring-2 focus:ring-accent-400 focus:outline-none text-gray-700"
            >
              {SORT_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
            <Button
              variant={filtersOpen ? 'dark' : 'secondary'}
              size="sm"
              onClick={() => setFiltersOpen(v => !v)}
            >
              <SlidersHorizontal size={14} />
              Filters
              {hasFilters && <span className="w-2 h-2 rounded-full bg-accent-500 ml-0.5" />}
              {filtersOpen ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
            </Button>
            {hasFilters && (
              <Button variant="ghost" size="sm" onClick={clearFilters}>
                <X size={13} /> Clear
              </Button>
            )}
          </div>
        </div>

        {/* Filter panel */}
        {filtersOpen && (
          <div className="bg-white rounded-2xl border border-gray-100 shadow-card p-5 mb-6 animate-in">
            <div className="grid sm:grid-cols-2 md:grid-cols-4 gap-4">
              <Select label="Category" value={categoryId} onChange={e => setParam('categoryId', e.target.value || undefined)} options={allCats} placeholder="All Categories" />
              <Select label="Location"  value={locationId} onChange={e => setParam('locationId', e.target.value || undefined)} options={allLocs} placeholder="All Locations" />
              <div className="flex gap-2">
                <Input label="Min Price" type="number" value={localMin} onChange={e => setLocalMin(e.target.value)} placeholder="0" />
                <Input label="Max Price" type="number" value={localMax} onChange={e => setLocalMax(e.target.value)} placeholder="Any" />
              </div>
              <Select label="Condition" value={localCond} onChange={e => setLocalCond(e.target.value)} options={CONDITIONS} placeholder="All Conditions" />
            </div>
            <div className="flex gap-2 mt-4 pt-4 border-t border-gray-100">
              <Button size="sm" onClick={applyFilters}>Apply Filters</Button>
              <Button variant="ghost" size="sm" onClick={clearFilters}>Clear All</Button>
            </div>
          </div>
        )}

        {/* Active chips */}
        {hasFilters && (
          <div className="flex flex-wrap gap-2 mb-5">
            {condition && <Chip label={condition.replace('_',' ')} onRemove={() => setParam('condition', undefined)} />}
            {(minPrice !== undefined || maxPrice !== undefined) && (
              <Chip label={`ETB ${minPrice ?? 0}–${maxPrice ?? '∞'}`} onRemove={() => { setParam('minPrice', undefined); setParam('maxPrice', undefined) }} />
            )}
          </div>
        )}

        {/* Results */}
        {isFetching && !data ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
            {Array.from({ length: 12 }).map((_, i) => <ListingCardSkeleton key={i} />)}
          </div>
        ) : !data || data.data.length === 0 ? (
          <div className="py-20 bg-white rounded-3xl border border-dashed border-gray-200 text-center">
            <Search size={42} className="mx-auto text-gray-200 mb-4" />
            <h3 className="text-lg font-bold text-gray-600 mb-2">No listings found</h3>
            <p className="text-sm text-gray-400 mb-5">Try different keywords or remove some filters</p>
            {hasFilters && <Button variant="secondary" size="sm" onClick={clearFilters}>Clear filters</Button>}
          </div>
        ) : (
          <>
            <div className={cn('grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4', isFetching && 'opacity-60 transition-opacity')}>
              {data.data.map(l => <ListingCard key={l.id} listing={l} />)}
            </div>
            <div className="mt-10">
              <Pagination page={page} totalPages={data.pagination.totalPages} onPageChange={p => setParam('page', String(p))} />
            </div>
          </>
        )}
      </div>
    </div>
  )
}

function Chip({ label, onRemove }: { label: string; onRemove: () => void }) {
  return (
    <span className="inline-flex items-center gap-1.5 bg-accent-50 text-accent-700 border border-accent-200 rounded-full px-3 py-1 text-xs font-semibold">
      {label}
      <button onClick={onRemove} className="hover:text-accent-900"><X size={10} /></button>
    </span>
  )
}
