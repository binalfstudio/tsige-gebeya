import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { cn } from '@/lib/utils'
import type { Category } from '@/hooks/useCategories'

interface CategoryCardProps {
  category:   Category
  className?: string
}

// Curated per-category color map, cycling for extras
const CATEGORY_STYLES: Record<string, { bg: string; text: string; emoji: string }> = {
  'electronics':       { bg: 'bg-blue-50',   text: 'text-blue-700',   emoji: '📱' },
  'vehicles':          { bg: 'bg-orange-50',  text: 'text-orange-700', emoji: '🚗' },
  'property':          { bg: 'bg-green-50',   text: 'text-green-700',  emoji: '🏠' },
  'fashion':           { bg: 'bg-pink-50',    text: 'text-pink-700',   emoji: '👗' },
  'home-furniture':    { bg: 'bg-amber-50',   text: 'text-amber-700',  emoji: '🛋️' },
  'jobs':              { bg: 'bg-teal-50',    text: 'text-teal-700',   emoji: '💼' },
  'services':          { bg: 'bg-violet-50',  text: 'text-violet-700', emoji: '🔧' },
  'agriculture':       { bg: 'bg-lime-50',    text: 'text-lime-700',   emoji: '🌾' },
  'baby-kids':         { bg: 'bg-rose-50',    text: 'text-rose-700',   emoji: '👶' },
  'sports-fitness':    { bg: 'bg-cyan-50',    text: 'text-cyan-700',   emoji: '⚽' },
  'books-education':   { bg: 'bg-indigo-50',  text: 'text-indigo-700', emoji: '📚' },
  'beauty-personal-care':{ bg: 'bg-fuchsia-50', text: 'text-fuchsia-700', emoji: '✨' },
  'industrial-business':{ bg: 'bg-slate-50',  text: 'text-slate-700',  emoji: '🏭' },
  'food-beverages':    { bg: 'bg-yellow-50',  text: 'text-yellow-700', emoji: '🍎' },
  'other':             { bg: 'bg-gray-50',    text: 'text-gray-600',   emoji: '📦' },
}

const FALLBACK_STYLES = [
  { bg: 'bg-blue-50',    text: 'text-blue-700',    emoji: '📦' },
  { bg: 'bg-green-50',   text: 'text-green-700',   emoji: '📦' },
  { bg: 'bg-purple-50',  text: 'text-purple-700',  emoji: '📦' },
  { bg: 'bg-orange-50',  text: 'text-orange-700',  emoji: '📦' },
]

export function CategoryCard({ category, className }: CategoryCardProps) {
  const { i18n } = useTranslation()
  const isAm  = i18n.language === 'am'
  const name  = (isAm && category.nameAm) ? category.nameAm : category.name
  const count = category._count?.listings ?? 0

  const style = CATEGORY_STYLES[category.slug]
    ?? FALLBACK_STYLES[category.sortOrder % FALLBACK_STYLES.length]
    ?? FALLBACK_STYLES[0]

  return (
    <Link
      to={`/search?categoryId=${category.id}`}
      className={cn(
        'group flex flex-col items-center gap-2.5 p-4 rounded-2xl border border-transparent',
        'hover:border-current hover:shadow-card transition-all duration-200 text-center',
        style.bg, style.text,
        className,
      )}
    >
      {/* Icon / Emoji */}
      {category.iconUrl ? (
        <img src={category.iconUrl} alt="" className="w-9 h-9 object-contain" />
      ) : (
        <span className="text-2xl leading-none group-hover:scale-110 transition-transform duration-200">
          {style.emoji}
        </span>
      )}

      {/* Name */}
      <div>
        <p className="text-[13px] font-bold leading-tight">{name}</p>
        {count > 0 && (
          <p className="text-[11px] opacity-60 mt-0.5 tabular-nums">{count.toLocaleString()}</p>
        )}
      </div>
    </Link>
  )
}
