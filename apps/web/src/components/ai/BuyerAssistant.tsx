/**
 * AI Buyer Assistant — floating chat widget
 * Buyer types what they need in plain language (English or Amharic).
 * AI parses the query, runs a real DB search, ranks results, explains them.
 *
 * SAFETY: AI only surfaces REAL listings from the database.
 * It never invents or halluccinates products.
 */
import { useState, useRef, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { Sparkles, Send, X, ChevronDown } from 'lucide-react'
import { useBuyerAssist, type BuyerAssistResult } from '@/hooks/useAI'
import { formatPrice, getPrimaryImage } from '@/lib/utils'
import { cn } from '@/lib/utils'
import { getApiError } from '@/lib/api'

// ── Listing card in assistant results ─────────────────────────

function AssistListing({ listing }: { listing: BuyerAssistResult['listings'][0] }) {
  const img = getPrimaryImage(listing.images)
  const score = Math.round(listing.relevanceScore * 100)
  return (
    <Link
      to={`/listings/${listing.slug}`}
      className="flex gap-3 p-3 rounded-xl border border-gray-100 hover:border-accent-200 hover:bg-accent-50/30 transition-all group"
    >
      <img src={img} alt={listing.title} className="w-16 h-16 rounded-xl object-cover bg-gray-100 shrink-0" />
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold text-gray-900 line-clamp-1 group-hover:text-accent-700 transition-colors">
          {listing.title}
        </p>
        <p className="text-xs text-gray-400 mt-0.5 line-clamp-2">{listing.explanation}</p>
        <div className="flex items-center justify-between mt-1.5">
          <p className="text-sm font-bold text-gray-900 tabular-nums">
            {formatPrice(listing.price, listing.currency)}
          </p>
          <span className={cn(
            'text-[10px] font-bold px-1.5 py-0.5 rounded-full',
            score >= 80 ? 'bg-emerald-100 text-emerald-700' :
            score >= 50 ? 'bg-amber-100  text-amber-700'  :
                          'bg-gray-100   text-gray-500',
          )}>
            {score}% match
          </span>
        </div>
      </div>
    </Link>
  )
}

// ── Message types ─────────────────────────────────────────────

type Message =
  | { role: 'user';   text: string }
  | { role: 'assist'; result: BuyerAssistResult }
  | { role: 'error';  text: string }
  | { role: 'loading' }

// ── Main component ────────────────────────────────────────────

export function BuyerAssistant() {
  const [open,     setOpen]    = useState(false)
  const [input,    setInput]   = useState('')
  const [messages, setMessages] = useState<Message[]>([])
  const assist  = useBuyerAssist()
  const bottomRef = useRef<HTMLDivElement>(null)
  const inputRef  = useRef<HTMLInputElement>(null)

  // Scroll to bottom when messages change
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  // Focus input when opened
  useEffect(() => {
    if (open) setTimeout(() => inputRef.current?.focus(), 100)
  }, [open])

  async function handleSend() {
    const q = input.trim()
    if (!q || assist.isPending) return
    setInput('')
    setMessages(prev => [...prev, { role: 'user', text: q }, { role: 'loading' }])

    try {
      const result = await assist.mutateAsync(q)
      setMessages(prev => {
        const without = prev.filter(m => m.role !== 'loading')
        return [...without, { role: 'assist', result }]
      })
    } catch (err) {
      const msg = getApiError(err).message
      setMessages(prev => {
        const without = prev.filter(m => m.role !== 'loading')
        return [...without, {
          role: 'error',
          text: msg || 'AI search failed. Please try again.',
        }]
      })
    }
  }

  function handleKey(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Enter') handleSend()
  }

  const suggestions = [
    'Laptop for programming under 40,000 birr',
    'iPhone in good condition, Addis Ababa',
    'ሳምሱንግ ስልክ 15,000 ብር',
    'Sofa for living room',
  ]

  return (
    <>
      {/* Floating button */}
      <button
        type="button"
        onClick={() => setOpen(v => !v)}
        className={cn(
          'fixed bottom-6 right-6 z-50 w-14 h-14 rounded-2xl shadow-xl',
          'flex items-center justify-center transition-all duration-200',
          'text-white',
          open ? 'bg-gray-700 scale-95' : 'bg-[#087A50] hover:bg-[#075C3D] hover:scale-105',
        )}
        title="AI Search Assistant"
      >
        {open ? <X size={20} /> : <Sparkles size={22} />}
      </button>

      {/* Panel */}
      {open && (
        <div className="fixed bottom-24 right-6 z-50 w-[380px] max-w-[calc(100vw-24px)] bg-white rounded-3xl shadow-2xl border border-gray-100 flex flex-col overflow-hidden"
          style={{ maxHeight: 'calc(100vh - 120px)' }}>

          {/* Header */}
          <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between"
            style={{ background: 'linear-gradient(135deg, #087A50 0%, #0a9460 100%)' }}>
            <div className="flex items-center gap-2.5 text-white">
              <Sparkles size={18} />
              <div>
                <p className="font-bold text-sm">AI Search Assistant</p>
                <p className="text-[11px] text-white/70">Find anything in plain language</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] text-white/60 font-semibold bg-white/15 px-2 py-0.5 rounded-full">BETA</span>
              <button type="button" onClick={() => setOpen(false)} className="text-white/60 hover:text-white">
                <ChevronDown size={18} />
              </button>
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4 min-h-0">
            {messages.length === 0 ? (
              <div className="space-y-3">
                <p className="text-sm text-gray-500 text-center py-2">
                  Tell me what you're looking for — in English or Amharic
                </p>
                <div className="space-y-2">
                  {suggestions.map(s => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => { setInput(s); inputRef.current?.focus() }}
                      className="w-full text-left text-sm px-3 py-2 rounded-xl bg-gray-50 hover:bg-accent-50 border border-gray-100 hover:border-accent-200 text-gray-600 transition-all"
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((msg, i) => {
                if (msg.role === 'loading') {
                  return (
                    <div key={i} className="flex items-center gap-2 text-gray-400 text-sm">
                      <div className="w-8 h-8 rounded-xl bg-[#087A50] flex items-center justify-center">
                        <Sparkles size={14} className="text-white animate-pulse" />
                      </div>
                      <div className="flex gap-1">
                        {[0,1,2].map(d => (
                          <div key={d} className="w-2 h-2 rounded-full bg-gray-300 animate-bounce"
                            style={{ animationDelay: `${d * 150}ms` }} />
                        ))}
                      </div>
                    </div>
                  )
                }

                if (msg.role === 'user') {
                  return (
                    <div key={i} className="flex justify-end">
                      <div className="max-w-[80%] bg-[#087A50] text-white rounded-2xl rounded-br-sm px-4 py-2.5 text-sm">
                        {msg.text}
                      </div>
                    </div>
                  )
                }

                if (msg.role === 'error') {
                  return (
                    <div key={i} className="bg-red-50 border border-red-100 rounded-2xl p-3 text-sm text-red-600">
                      {msg.text}
                    </div>
                  )
                }

                if (msg.role === 'assist') {
                  const r = msg.result
                  return (
                    <div key={i} className="space-y-3">
                      {/* AI summary */}
                      <div className="flex gap-2">
                        <div className="w-8 h-8 rounded-xl bg-[#087A50] flex items-center justify-center shrink-0 mt-0.5">
                          <Sparkles size={14} className="text-white" />
                        </div>
                        <div className="bg-gray-50 border border-gray-100 rounded-2xl rounded-tl-sm px-4 py-3 text-sm text-gray-700 flex-1">
                          {r.summary}
                        </div>
                      </div>

                      {/* Results */}
                      {r.listings.length > 0 ? (
                        <div className="space-y-2">
                          {r.listings.slice(0, 5).map((l, j) => (
                            <AssistListing key={j} listing={l} />
                          ))}
                          {r.listings.length > 5 && (
                            <Link
                              to={`/search?q=${encodeURIComponent(r.parsedQuery.searchQuery)}`}
                              className="block text-center text-sm text-accent-600 hover:text-accent-700 font-semibold py-2"
                              onClick={() => setOpen(false)}
                            >
                              View all {r.listings.length} results →
                            </Link>
                          )}
                        </div>
                      ) : (
                        <div className="text-center py-4 text-sm text-gray-400">
                          No listings found. Try different keywords.
                        </div>
                      )}

                      {/* Follow-up suggestions */}
                      {r.followUpSuggestions.length > 0 && (
                        <div className="space-y-1.5">
                          <p className="text-xs text-gray-400 font-semibold">Refine your search:</p>
                          {r.followUpSuggestions.map((s, j) => (
                            <button
                              key={j}
                              type="button"
                              onClick={() => { setInput(s); inputRef.current?.focus() }}
                              className="block w-full text-left text-xs px-3 py-1.5 rounded-lg bg-gray-50 hover:bg-accent-50 border border-gray-100 hover:border-accent-200 text-gray-500 transition-all"
                            >
                              {s}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )
                }
                return null
              })
            )}
            <div ref={bottomRef} />
          </div>

          {/* Input */}
          <div className="border-t border-gray-100 px-4 py-3">
            <div className="flex gap-2">
              <input
                ref={inputRef}
                type="text"
                value={input}
                onChange={e => setInput(e.target.value)}
                onKeyDown={handleKey}
                placeholder="What are you looking for?"
                className="flex-1 text-sm rounded-xl border border-gray-200 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-[#087A50]/30 focus:border-[#087A50]"
              />
              <button
                type="button"
                onClick={handleSend}
                disabled={!input.trim() || assist.isPending}
                className="w-10 h-10 rounded-xl bg-[#087A50] text-white flex items-center justify-center hover:bg-[#075C3D] disabled:opacity-40 transition-colors"
              >
                <Send size={16} />
              </button>
            </div>
            <p className="text-[10px] text-gray-400 text-center mt-1.5">
              AI searches real listings · Results may vary · <Link to="/search" className="hover:underline" onClick={() => setOpen(false)}>Browse all</Link>
            </p>
          </div>
        </div>
      )}
    </>
  )
}
