import { cn } from '@/lib/utils'
import { Loader2 } from 'lucide-react'

interface SpinnerProps { size?: 'sm' | 'md' | 'lg'; className?: string }
const sizes = { sm: 16, md: 24, lg: 40 }

export function Spinner({ size = 'md', className }: SpinnerProps) {
  return (
    <Loader2
      className={cn('animate-spin text-brand-600', className)}
      size={sizes[size]}
      aria-label="Loading"
    />
  )
}

export function PageSpinner() {
  return (
    <div className="flex items-center justify-center min-h-[50vh]">
      <Spinner size="lg" />
    </div>
  )
}

export function InlineSpinner({ text }: { text?: string }) {
  return (
    <div className="flex items-center gap-2 text-sm text-gray-400 py-6 justify-center">
      <Spinner size="sm" />
      {text && <span>{text}</span>}
    </div>
  )
}

// ── Skeleton ──────────────────────────────────────────────────

export function Skeleton({ className }: { className?: string }) {
  return (
    <div className={cn(
      'animate-pulse bg-gradient-to-r from-gray-100 via-gray-200 to-gray-100 rounded-xl',
      'bg-[length:200%_100%]',
      className,
    )} />
  )
}

export function ListingCardSkeleton() {
  return (
    <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden shadow-card">
      <div className="h-48 skeleton" />
      <div className="p-3.5 space-y-2">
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
