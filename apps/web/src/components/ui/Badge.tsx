import { cn } from '@/lib/utils'

type V = 'green' | 'blue' | 'yellow' | 'red' | 'gray' | 'accent' | 'dark' | 'orange' | 'purple'

const variants: Record<V, string> = {
  green:  'bg-emerald-100 text-emerald-700 border border-emerald-200',
  blue:   'bg-blue-100   text-blue-700   border border-blue-200',
  yellow: 'bg-amber-100  text-amber-700  border border-amber-200',
  red:    'bg-red-100    text-red-700    border border-red-200',
  gray:   'bg-gray-100   text-gray-600   border border-gray-200',
  accent: 'bg-accent-100 text-accent-700 border border-accent-200',
  dark:   'bg-brand-700  text-white',
  orange: 'bg-orange-100 text-orange-700 border border-orange-200',
  purple: 'bg-purple-100 text-purple-700 border border-purple-200',
}

export function Badge({ children, variant = 'gray', className, dot }: {
  children: React.ReactNode; variant?: V; className?: string; dot?: boolean
}) {
  return (
    <span className={cn('inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold tracking-wide', variants[variant], className)}>
      {dot && <span className="w-1.5 h-1.5 rounded-full bg-current opacity-70" />}
      {children}
    </span>
  )
}

const conditionMap: Record<string, V> = {
  NEW: 'green', LIKE_NEW: 'blue', GOOD: 'accent', FAIR: 'yellow', FOR_PARTS: 'red',
}
const conditionLabels: Record<string, string> = {
  NEW: 'New', LIKE_NEW: 'Like New', GOOD: 'Good', FAIR: 'Fair', FOR_PARTS: 'For Parts',
}

export function ConditionBadge({ condition }: { condition: string }) {
  return <Badge variant={conditionMap[condition] ?? 'gray'}>{conditionLabels[condition] ?? condition}</Badge>
}

const statusMap: Record<string, V> = {
  ACTIVE: 'green', DRAFT: 'gray', PENDING_REVIEW: 'yellow',
  SOLD: 'blue', EXPIRED: 'orange', REJECTED: 'red', DELETED: 'red',
}

export function StatusBadge({ status }: { status: string }) {
  const label = status.charAt(0) + status.slice(1).toLowerCase().replace(/_/g, ' ')
  return <Badge variant={statusMap[status] ?? 'gray'} dot>{label}</Badge>
}
