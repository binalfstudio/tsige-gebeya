/**
 * AI Listing Assistant
 *
 * Seller types a natural-language description of their item.
 * AI returns a structured draft. Seller reviews each field,
 * accepts what they want, then the form is pre-filled.
 *
 * SAFETY: the seller must review and confirm every field.
 * AI cannot publish directly — it only pre-fills a draft.
 */
import { useState } from 'react'
import { Sparkles, ChevronDown, ChevronUp, Check, AlertTriangle, X } from 'lucide-react'
import { useListingAssist, type ListingDraft, type AIConfidence } from '@/hooks/useAI'
import { Button } from '@/components/ui/Button'
import { cn } from '@/lib/utils'
import { getApiError } from '@/lib/api'

// ── Confidence badge ──────────────────────────────────────────

function ConfBadge({ c }: { c: AIConfidence }) {
  const cfg = {
    high:    { text: 'High confidence',    cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
    medium:  { text: 'Medium confidence',  cls: 'bg-amber-50  text-amber-700  border-amber-200'  },
    low:     { text: 'Low confidence',     cls: 'bg-red-50    text-red-600    border-red-200'    },
    unknown: { text: 'Unknown',            cls: 'bg-gray-100  text-gray-500   border-gray-200'   },
  }[c]
  return (
    <span className={cn('text-[10px] font-semibold px-1.5 py-0.5 rounded-full border', cfg.cls)}>
      {cfg.text}
    </span>
  )
}

// ── Field row ─────────────────────────────────────────────────

function FieldRow({
  label, value, confidence, accepted, onAccept,
}: {
  label:      string
  value:      string | null
  confidence: AIConfidence
  accepted:   boolean
  onAccept:   () => void
}) {
  if (!value) return null
  return (
    <div className={cn(
      'flex items-start gap-3 p-3 rounded-xl border transition-all',
      accepted ? 'bg-emerald-50 border-emerald-200' : 'bg-white border-gray-100',
    )}>
      <div className="flex-1 min-w-0">
        <p className="text-xs font-semibold text-gray-500 mb-0.5">{label}</p>
        <p className="text-sm text-gray-900 font-medium leading-snug">{value}</p>
        <div className="mt-1"><ConfBadge c={confidence} /></div>
      </div>
      <button
        type="button"
        onClick={onAccept}
        title={accepted ? 'Accepted' : 'Accept this suggestion'}
        className={cn(
          'shrink-0 w-8 h-8 rounded-xl border-2 flex items-center justify-center transition-all',
          accepted
            ? 'bg-emerald-500 border-emerald-500 text-white'
            : 'border-gray-200 text-gray-300 hover:border-accent-400 hover:text-accent-500',
        )}
      >
        <Check size={14} />
      </button>
    </div>
  )
}

// ── Props ─────────────────────────────────────────────────────

interface Props {
  onApply: (fields: {
    title?:       string
    titleAm?:     string
    description?: string
    descriptionAm?: string
    price?:       number
    condition?:   string
    tags?:        string
  }) => void
  onClose: () => void
}

// ── Component ─────────────────────────────────────────────────

export function ListingAssistant({ onApply, onClose }: Props) {
  const assist  = useListingAssist()
  const [text,  setText]    = useState('')
  const [lang,  setLang]    = useState<'en' | 'am' | 'mixed'>('en')
  const [draft, setDraft]   = useState<ListingDraft | null>(null)
  const [error, setError]   = useState('')
  const [open,  setOpen]    = useState(true)

  // Which fields the seller has accepted
  const [accepted, setAccepted] = useState<Set<string>>(new Set())

  function toggle(key: string) {
    setAccepted(prev => {
      const next = new Set(prev)
      next.has(key) ? next.delete(key) : next.add(key)
      return next
    })
  }

  async function handleGenerate() {
    if (!text.trim()) return
    setError('')
    try {
      const result = await assist.mutateAsync({ rawText: text, language: lang })
      setDraft(result.draft)
      setAccepted(new Set()) // reset accepted on new draft
    } catch (err) {
      setError(getApiError(err).message)
    }
  }

  function handleApply() {
    if (!draft) return
    const fields: Parameters<typeof onApply>[0] = {}
    if (accepted.has('title_en')  && draft.title.en)         fields.title         = draft.title.en
    if (accepted.has('title_am')  && draft.title.am)         fields.titleAm       = draft.title.am ?? undefined
    if (accepted.has('desc_en')   && draft.description.en)   fields.description   = draft.description.en
    if (accepted.has('desc_am')   && draft.description.am)   fields.descriptionAm = draft.description.am ?? undefined
    if (accepted.has('price')     && draft.price.value)      fields.price         = draft.price.value
    if (accepted.has('condition') && draft.condition.value)  fields.condition     = draft.condition.value
    if (accepted.has('tags')      && draft.tags.length > 0)  fields.tags          = draft.tags.join(', ')
    onApply(fields)
    onClose()
  }

  const conditionLabel: Record<string, string> = {
    NEW: 'New', LIKE_NEW: 'Like New', GOOD: 'Good', FAIR: 'Fair', FOR_PARTS: 'For Parts',
  }

  return (
    <div className="bg-white border-2 border-accent-200 rounded-2xl shadow-lg overflow-hidden">
      {/* Header */}
      <div
        className="flex items-center justify-between px-5 py-3.5 cursor-pointer"
        style={{ background: 'linear-gradient(135deg, #087A50 0%, #0a9460 100%)' }}
        onClick={() => setOpen(v => !v)}
      >
        <div className="flex items-center gap-2.5 text-white">
          <Sparkles size={18} />
          <div>
            <p className="font-bold text-sm">AI Listing Assistant</p>
            <p className="text-[11px] text-white/70">Describe your item in plain language</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-[10px] text-white/60 font-semibold bg-white/15 px-2 py-0.5 rounded-full">BETA</span>
          {open ? <ChevronUp size={16} className="text-white/70" /> : <ChevronDown size={16} className="text-white/70" />}
          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); onClose() }}
            className="ml-1 text-white/60 hover:text-white transition-colors"
          >
            <X size={16} />
          </button>
        </div>
      </div>

      {open && (
        <div className="p-5 space-y-4">
          {/* Text area */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-sm font-semibold text-gray-700">
                Describe your item
              </label>
              <div className="flex items-center gap-1 bg-gray-100 rounded-lg p-0.5">
                {(['en', 'am', 'mixed'] as const).map(l => (
                  <button
                    key={l}
                    type="button"
                    onClick={() => setLang(l)}
                    className={cn(
                      'px-2.5 py-1 text-xs font-semibold rounded-md transition-all',
                      lang === l ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500',
                    )}
                  >
                    {l === 'en' ? 'English' : l === 'am' ? 'አማርኛ' : 'Mixed'}
                  </button>
                ))}
              </div>
            </div>
            <textarea
              value={text}
              onChange={e => setText(e.target.value)}
              rows={4}
              placeholder={lang === 'am'
                ? 'ምርትዎን ይግለጹ... ለምሳሌ: Samsung S24 ጥቁር 256GB፣ 6 ወር ጥቅም ላይ ዋሏል፣ 45000 ብር'
                : 'e.g. Samsung S24 256GB black, used 6 months, excellent condition, 45000 birr'}
              className="w-full rounded-xl border border-gray-200 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#087A50]/30 focus:border-[#087A50] resize-none"
              maxLength={2000}
            />
            <div className="flex items-center justify-between mt-1">
              <p className="text-xs text-gray-400">{text.length}/2000</p>
              <p className="text-xs text-gray-400">AI won't invent facts — it only extracts what you write</p>
            </div>
          </div>

          {error && (
            <div className="bg-red-50 border border-red-200 rounded-xl p-3 text-sm text-red-600 flex items-center gap-2">
              <AlertTriangle size={14} className="shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <Button
            type="button"
            onClick={handleGenerate}
            loading={assist.isPending}
            disabled={!text.trim() || assist.isPending}
            className="w-full bg-[#087A50] hover:bg-[#075C3D] text-white"
          >
            <Sparkles size={15} />
            {assist.isPending ? 'Generating draft…' : 'Generate Listing Draft'}
          </Button>

          {/* Draft result */}
          {draft && (
            <div className="space-y-3 pt-1">
              <div className="flex items-center justify-between">
                <p className="text-sm font-bold text-gray-900">AI Draft — Review &amp; Accept</p>
                <p className="text-xs text-gray-400">{accepted.size} field{accepted.size !== 1 ? 's' : ''} accepted</p>
              </div>

              <FieldRow label="Title (English)"   value={draft.title.en}              confidence={draft.price.confidence}     accepted={accepted.has('title_en')}  onAccept={() => toggle('title_en')} />
              <FieldRow label="Title (አማርኛ)"     value={draft.title.am}              confidence="medium"                       accepted={accepted.has('title_am')}  onAccept={() => toggle('title_am')} />
              <FieldRow label="Description (EN)"  value={draft.description.en.slice(0, 120) + (draft.description.en.length > 120 ? '…' : '')} confidence={draft.price.confidence} accepted={accepted.has('desc_en')} onAccept={() => toggle('desc_en')} />
              <FieldRow label="Description (አማ)"  value={draft.description.am ? draft.description.am.slice(0, 120) + (draft.description.am.length > 120 ? '…' : '') : null} confidence="medium" accepted={accepted.has('desc_am')} onAccept={() => toggle('desc_am')} />
              <FieldRow label="Price (ETB)"        value={draft.price.value ? draft.price.value.toLocaleString() + ' ETB' : null} confidence={draft.price.confidence}     accepted={accepted.has('price')}      onAccept={() => toggle('price')} />
              <FieldRow label="Condition"          value={draft.condition.value ? conditionLabel[draft.condition.value] : null}  confidence={draft.condition.confidence} accepted={accepted.has('condition')}   onAccept={() => toggle('condition')} />
              <FieldRow label="Tags"               value={draft.tags.length > 0 ? draft.tags.join(', ') : null}                  confidence="high"                       accepted={accepted.has('tags')}        onAccept={() => toggle('tags')} />

              {/* Category suggestion */}
              {draft.suggestedCategory.name && (
                <div className="bg-blue-50 border border-blue-100 rounded-xl p-3 text-sm">
                  <p className="font-semibold text-blue-800 mb-0.5">Suggested Category</p>
                  <p className="text-blue-700">{draft.suggestedCategory.name}
                    <span className="ml-2"><ConfBadge c={draft.suggestedCategory.confidence} /></span>
                  </p>
                  <p className="text-xs text-blue-500 mt-1">Select this category from the dropdown above</p>
                </div>
              )}

              {/* Missing info */}
              {draft.missingInformation.length > 0 && (
                <div className="bg-amber-50 border border-amber-100 rounded-xl p-3">
                  <p className="text-xs font-bold text-amber-800 mb-1.5 flex items-center gap-1.5">
                    <AlertTriangle size={11} /> Add these to improve your listing:
                  </p>
                  <ul className="text-xs text-amber-700 space-y-0.5 list-disc list-inside">
                    {draft.missingInformation.map((m, i) => <li key={i}>{m}</li>)}
                  </ul>
                </div>
              )}

              {/* Quality suggestions */}
              {draft.qualitySuggestions.length > 0 && (
                <div className="bg-gray-50 border border-gray-100 rounded-xl p-3">
                  <p className="text-xs font-bold text-gray-600 mb-1.5">💡 Tips:</p>
                  <ul className="text-xs text-gray-500 space-y-0.5 list-disc list-inside">
                    {draft.qualitySuggestions.map((s, i) => <li key={i}>{s}</li>)}
                  </ul>
                </div>
              )}

              {/* Apply button */}
              <Button
                type="button"
                onClick={handleApply}
                disabled={accepted.size === 0}
                className="w-full bg-accent-500 hover:bg-accent-600 text-white"
              >
                <Check size={15} />
                Apply {accepted.size} accepted field{accepted.size !== 1 ? 's' : ''} to form
              </Button>

              <p className="text-xs text-center text-gray-400">
                You are responsible for the accuracy of your listing. Always review AI suggestions.
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
