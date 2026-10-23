import { ChevronLeft, ChevronRight } from 'lucide-react'
import { cn } from '@/lib/utils'

interface PaginationProps {
  page:         number
  totalPages:   number
  onPageChange: (page: number) => void
  className?:   string
}

export function Pagination({ page, totalPages, onPageChange, className }: PaginationProps) {
  if (totalPages <= 1) return null

  function getPages(): Array<number | '...'> {
    if (totalPages <= 7) return Array.from({ length: totalPages }, (_, i) => i + 1)
    const pages: Array<number | '...'> = [1]
    if (page > 3) pages.push('...')
    for (let p = Math.max(2, page - 1); p <= Math.min(totalPages - 1, page + 1); p++) pages.push(p)
    if (page < totalPages - 2) pages.push('...')
    pages.push(totalPages)
    return pages
  }

  return (
    <nav className={cn('flex items-center justify-center gap-1', className)} aria-label="Pagination">
      <NavBtn onClick={() => onPageChange(page - 1)} disabled={page === 1} aria-label="Previous">
        <ChevronLeft size={16} />
      </NavBtn>

      {getPages().map((p, i) =>
        p === '...' ? (
          <span key={`e${i}`} className="w-9 text-center text-gray-400 text-sm select-none">…</span>
        ) : (
          <button
            key={p}
            onClick={() => onPageChange(p)}
            aria-current={p === page ? 'page' : undefined}
            className={cn(
              'w-9 h-9 rounded-xl text-sm font-semibold transition-all duration-150',
              p === page
                ? 'bg-brand-600 text-white shadow-sm'
                : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900',
            )}
          >
            {p}
          </button>
        ),
      )}

      <NavBtn onClick={() => onPageChange(page + 1)} disabled={page === totalPages} aria-label="Next">
        <ChevronRight size={16} />
      </NavBtn>
    </nav>
  )
}

function NavBtn({ onClick, disabled, children, ...props }: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className="w-9 h-9 flex items-center justify-center rounded-xl border border-gray-200 bg-white text-gray-500 hover:bg-gray-50 hover:text-gray-900 disabled:opacity-40 disabled:pointer-events-none transition-colors shadow-sm"
      {...props}
    >
      {children}
    </button>
  )
}
