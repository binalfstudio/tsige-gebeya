import { type LucideIcon } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Button } from './Button'

interface EmptyStateProps {
  icon?:        LucideIcon
  emoji?:       string
  title:        string
  description?: string
  action?:      { label: string; onClick: () => void }
  className?:   string
}

export function EmptyState({ icon: Icon, emoji, title, description, action, className }: EmptyStateProps) {
  return (
    <div className={cn(
      'flex flex-col items-center justify-center py-16 px-6 text-center',
      className,
    )}>
      {emoji ? (
        <p className="text-5xl mb-4">{emoji}</p>
      ) : Icon ? (
        <div className="w-16 h-16 rounded-2xl bg-gray-100 flex items-center justify-center mb-4">
          <Icon size={26} className="text-gray-300" />
        </div>
      ) : null}
      <h3 className="text-base font-bold text-gray-700 mb-1.5">{title}</h3>
      {description && <p className="text-sm text-gray-400 max-w-sm leading-relaxed mb-5">{description}</p>}
      {action && (
        <Button size="sm" onClick={action.onClick}>{action.label}</Button>
      )}
    </div>
  )
}
