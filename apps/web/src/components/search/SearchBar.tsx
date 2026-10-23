import { useState, useRef, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Search, X, Loader2, TrendingUp } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useSearchSuggestions } from '@/hooks/useSearch'
import { cn } from '@/lib/utils'

interface SearchBarProps {
  initialValue?: string
  className?:    string
  size?:         'sm' | 'lg'
  onSearch?:     (q: string) => void
}

export function SearchBar({ initialValue = '', className, size = 'lg', onSearch }: SearchBarProps) {
  const { t }    = useTranslation()
  const navigate = useNavigate()
  const [query,   setQuery]   = useState(initialValue)
  const [focused, setFocused] = useState(false)
  const inputRef   = useRef<HTMLInputElement>(null)
  const wrapperRef = useRef<HTMLDivElement>(null)

  const { data: suggestions, isFetching } = useSearchSuggestions(query)
  const showDropdown = focused && query.length >= 2 && (suggestions?.length ?? 0) > 0

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!query.trim()) return
    navigate(`/search?q=${encodeURIComponent(query.trim())}`)
    setFocused(false)
    onSearch?.(query.trim())
  }

  function pickSuggestion(title: string) {
    setQuery(title)
    navigate(`/search?q=${encodeURIComponent(title)}`)
    setFocused(false)
  }

  useEffect(() => {
    function h(e: MouseEvent) {
      if (!wrapperRef.current?.contains(e.target as Node)) setFocused(false)
    }
    document.addEventListener('mousedown', h)
    return () => document.removeEventListener('mousedown', h)
  }, [])

  const isLg = size === 'lg'

  return (
    <div ref={wrapperRef} className={cn('relative w-full', className)}>
      <form onSubmit={handleSubmit}>
        <div className={cn(
          'flex items-center bg-white border-2 rounded-2xl overflow-hidden transition-all duration-200',
          focused ? 'border-accent-500 shadow-glow' : 'border-transparent',
          isLg ? 'h-14' : 'h-10',
        )}>
          <Search
            className={cn('ml-3.5 shrink-0 transition-colors duration-150',
              focused ? 'text-accent-500' : 'text-gray-300',
              isLg ? 'w-5 h-5' : 'w-4 h-4',
            )}
          />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={e => setQuery(e.target.value)}
            onFocus={() => setFocused(true)}
            placeholder={t('home.hero.searchPlaceholder')}
            className={cn(
              'flex-1 px-3 bg-transparent outline-none text-gray-900 placeholder:text-gray-400',
              isLg ? 'text-base' : 'text-sm',
            )}
          />
          {query && (
            <button
              type="button"
              onClick={() => { setQuery(''); inputRef.current?.focus() }}
              className="px-2 text-gray-300 hover:text-gray-500 transition-colors"
            >
              {isFetching ? <Loader2 size={13} className="animate-spin" /> : <X size={13} />}
            </button>
          )}
          <button
            type="submit"
            className={cn(
              'shrink-0 bg-accent-500 text-white font-bold hover:bg-accent-600 transition-colors h-full',
              isLg ? 'px-6 text-sm' : 'px-4 text-xs',
            )}
          >
            {t('home.hero.searchButton')}
          </button>
        </div>
      </form>

      {showDropdown && (
        <div className="absolute top-full left-0 right-0 z-50 mt-1.5 bg-white rounded-2xl border border-gray-100 shadow-card-lg overflow-hidden animate-in">
          <p className="px-4 pt-3 pb-1 text-[11px] font-bold text-gray-400 uppercase tracking-wider">Suggestions</p>
          {suggestions!.map((s, i) => (
            <button
              key={i}
              onMouseDown={() => pickSuggestion(s.title)}
              className="w-full flex items-center gap-3 px-4 py-2.5 text-left hover:bg-gray-50 transition-colors"
            >
              <TrendingUp size={12} className="text-gray-300 shrink-0" />
              <div className="min-w-0">
                <p className="text-sm font-medium text-gray-900 truncate">{s.title}</p>
                <p className="text-xs text-gray-400">{s.category.name}</p>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
