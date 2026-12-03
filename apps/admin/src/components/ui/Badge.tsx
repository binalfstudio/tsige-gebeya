import React from 'react'

interface BadgeProps {
  status: string
  className?: string
}

export const Badge: React.FC<BadgeProps> = ({ status, className = '' }) => {
  const norm = status.toUpperCase().replace(/\s+/g, '_')

  let colorClasses = 'bg-slate-100 text-slate-700 border-slate-200'

  switch (norm) {
    case 'ACTIVE':
    case 'COMPLETED':
    case 'VERIFIED':
    case 'DELIVERED':
      colorClasses = 'bg-emerald-50 text-emerald-700 border-emerald-200'
      break

    case 'PENDING':
    case 'PENDING_REVIEW':
    case 'PROCESSING':
    case 'SHIPPED':
      colorClasses = 'bg-amber-50 text-amber-700 border-amber-200'
      break

    case 'SUSPENDED':
    case 'DRAFT':
    case 'CANCELLED':
      colorClasses = 'bg-slate-100 text-slate-700 border-slate-300'
      break

    case 'REJECTED':
    case 'BANNED':
    case 'FAILED':
    case 'DELETED':
    case 'DISPUTED':
      colorClasses = 'bg-rose-50 text-rose-700 border-rose-200'
      break

    default:
      colorClasses = 'bg-blue-50 text-blue-700 border-blue-200'
  }

  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold border ${colorClasses} ${className}`}
    >
      <span className="w-1.5 h-1.5 rounded-full bg-current mr-1.5 opacity-70" />
      {status.replace(/_/g, ' ')}
    </span>
  )
}
