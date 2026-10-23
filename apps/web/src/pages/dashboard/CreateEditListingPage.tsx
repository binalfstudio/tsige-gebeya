import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { ArrowLeft, ImagePlus, AlertCircle, CheckCircle2, Upload, Eye } from 'lucide-react'
import {
  useCreateListing, useUpdateListing, useListing,
  usePublishListing, useAddListingImage,
} from '@/hooks/useListings'
import { useCategoryTree, useCategoryAttributes } from '@/hooks/useCategories'
import { useLocationTree } from '@/hooks/useLocations'
import { getApiError } from '@/lib/api'
import { PageSpinner } from '@/components/ui/Spinner'
import { cn } from '@/lib/utils'
import { useQueryClient } from '@tanstack/react-query'
import { listingKeys } from '@/hooks/useListings'

// ── Schema ────────────────────────────────────────────────────
const schema = z.object({
  categoryId:   z.string().min(1, 'Please select a category'),
  locationId:   z.string().min(1, 'Please select a location'),
  title:        z.string().min(5, 'Title must be at least 5 characters').max(150),
  titleAm:      z.string().max(150).optional(),
  description:  z.string().min(20, 'Description must be at least 20 characters').max(5000),
  descriptionAm:z.string().max(5000).optional(),
  price:        z.coerce.number().positive('Enter a valid price'),
  isNegotiable: z.boolean().default(false),
  condition:    z.enum(['NEW','LIKE_NEW','GOOD','FAIR','FOR_PARTS'], { required_error: 'Select a condition' }),
  tags:         z.string().optional(),
})
type FormData = z.infer<typeof schema>

// ── Shared input styles ───────────────────────────────────────
const inputCls = (err?: string) => cn(
  'w-full rounded-xl border bg-white px-4 py-3 text-sm text-gray-900 placeholder:text-gray-400',
  'focus:outline-none focus:ring-2 focus:ring-orange-400/40 focus:border-orange-500 transition-all',
  err ? 'border-red-400 bg-red-50/30' : 'border-gray-200 hover:border-gray-300',
)

function ErrMsg({ msg }: { msg?: string }) {
  if (!msg) return null
  return (
    <p className="mt-1.5 text-xs text-red-600 flex items-center gap-1">
      <AlertCircle size={11} /> {msg}
    </p>
  )
}

// ── Main component ────────────────────────────────────────────
export function CreateEditListingPage() {
  const { id }   = useParams<{ id?: string }>()
  const isEdit   = !!id
  const navigate = useNavigate()

  const [apiError,   setApiError]   = useState('')
  const [successMsg, setSuccessMsg] = useState('')
  const [imgUrl,     setImgUrl]     = useState('')
  const [attrValues, setAttrValues] = useState<Record<string, string>>({})
  const [createdId,  setCreatedId]  = useState<string | null>(null)
  const [localImageCount, setLocalImageCount] = useState(0)  // tracks added images locally

  const activeId = createdId ?? id

  const createMut  = useCreateListing()
  const updateMut  = useUpdateListing(id ?? '')
  const publishMut = usePublishListing()
  const addImg     = useAddListingImage()
  const qc         = useQueryClient()

  const { data: existing, isLoading } = useListing(activeId ?? '')
  const { data: catTree }  = useCategoryTree()
  const { data: locTree }  = useLocationTree()

  const {
    register,
    handleSubmit,
    watch,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { isNegotiable: false, condition: 'GOOD' },
  })

  const selectedCategoryId = watch('categoryId')
  const { data: attrs } = useCategoryAttributes(selectedCategoryId ?? '')

  // Pre-fill when editing
  useEffect(() => {
    if (existing && (isEdit || createdId)) {
      reset({
        categoryId:   existing.categoryId,
        locationId:   existing.locationId,
        title:        existing.title,
        titleAm:      existing.titleAm ?? '',
        description:  existing.description,
        descriptionAm:existing.descriptionAm ?? '',
        price:        existing.price,
        isNegotiable: existing.isNegotiable,
        condition:    existing.condition as FormData['condition'],
        tags:         existing.tags.join(', '),
      })
      const av: Record<string, string> = {}
      existing.attributes.forEach(a => { av[a.categoryAttribute.id] = a.value })
      setAttrValues(av)
    }
  }, [existing, isEdit, createdId, reset])

  // Flat lists for selects
  const catOptions = catTree?.flatMap(c => [
    { value: c.id, label: c.name },
    ...(c.children?.map(ch => ({ value: ch.id, label: `\u00a0\u00a0└ ${ch.name}` })) ?? []),
  ]) ?? []

  const locOptions = locTree?.flatMap(r => [
    { value: r.id, label: r.name },
    ...(r.children?.map(c => ({ value: c.id, label: `\u00a0\u00a0└ ${c.name}` })) ?? []),
  ]) ?? []

  // ── Submit ────────────────────────────────────────────────────
  async function onSubmit(data: FormData) {
    setApiError(''); setSuccessMsg('')

    const payload = {
      categoryId:   data.categoryId,
      locationId:   data.locationId,
      title:        data.title,
      titleAm:      data.titleAm || undefined,
      description:  data.description,
      descriptionAm:data.descriptionAm || undefined,
      price:        data.price,
      isNegotiable: data.isNegotiable,
      condition:    data.condition,
      tags:         data.tags ? data.tags.split(',').map(t => t.trim()).filter(Boolean) : [],
      attributes:   Object.entries(attrValues)
        .filter(([, v]) => v.trim())
        .map(([categoryAttributeId, value]) => ({ categoryAttributeId, value })),
    }

    if (isEdit) {
      updateMut.mutate(payload as Parameters<typeof updateMut.mutate>[0], {
        onSuccess: () => setSuccessMsg('Changes saved!'),
        onError:   err => setApiError(getApiError(err).message),
      })
    } else {
      createMut.mutate(payload, {
        onSuccess: listing => {
          setCreatedId(listing.id)
          setSuccessMsg('Draft saved! Now add at least 1 photo below, then publish.')
          setTimeout(() => document.getElementById('photo-section')?.scrollIntoView({ behavior: 'smooth' }), 300)
        },
        onError: err => setApiError(getApiError(err).message),
      })
    }
  }

  function handleAddImage() {
    if (!imgUrl.trim() || !activeId) return
    addImg.mutate({ listingId: activeId, url: imgUrl.trim() }, {
      onSuccess: () => {
        setImgUrl('')
        setSuccessMsg('Photo added! ✓')
        setLocalImageCount(c => c + 1)  // force publish button to appear
        // Force refresh the listing so thumbnails show immediately
        void qc.invalidateQueries({ queryKey: listingKeys.detail(activeId) })
      },
      onError: err => setApiError(getApiError(err).message),
    })
  }

  function handlePublish() {
    if (!activeId) return
    setApiError('')
    publishMut.mutate(activeId, {
      onSuccess: () => navigate('/dashboard/listings'),
      onError:   err => setApiError(getApiError(err).message),
    })
  }

  const images      = existing?.images ?? []
  const canPublish  = !!activeId && (images.length > 0 || localImageCount > 0)
  const isPublished = existing?.status === 'ACTIVE'

  if (isEdit && isLoading) return <PageSpinner />

  const busy = createMut.isPending || updateMut.isPending || isSubmitting

  return (
    <div className="max-w-2xl pb-20">

      {/* ── Header ─────────────────────────────────────────── */}
      <div className="flex items-center gap-3 mb-8">
        <button type="button" onClick={() => navigate(-1)}
          className="w-9 h-9 rounded-xl border border-gray-200 flex items-center justify-center text-gray-500 hover:bg-gray-50 transition-colors">
          <ArrowLeft size={18} />
        </button>
        <div>
          <h1 className="text-2xl font-extrabold text-gray-900">{isEdit ? 'Edit Listing' : 'Post New Ad'}</h1>
          <p className="text-sm text-gray-400 mt-0.5">{isEdit ? 'Update your listing' : 'Fill the form → Add photos → Publish'}</p>
        </div>
      </div>

      {/* ── Step bar ───────────────────────────────────────── */}
      {!isEdit && (
        <div className="flex items-center gap-1 mb-7 p-3 bg-white rounded-2xl border border-gray-100 shadow-card">
          {['1. Details', '2. Photos', '3. Publish'].map((label, i) => {
            const stepNum = i + 1
            const curStep = !createdId ? 1 : images.length === 0 ? 2 : 3
            const active  = curStep === stepNum
            const done    = curStep > stepNum
            return (
              <div key={label} className={cn(
                'flex-1 text-center py-2 rounded-xl text-xs font-semibold transition-all',
                active ? 'bg-orange-500 text-white shadow-sm' :
                done   ? 'bg-emerald-100 text-emerald-700' :
                         'bg-gray-100 text-gray-400',
              )}>
                {done ? '✓ ' : ''}{label}
              </div>
            )
          })}
        </div>
      )}

      {/* ── Alerts ─────────────────────────────────────────── */}
      {apiError && (
        <div className="flex items-start gap-3 bg-red-50 border border-red-200 rounded-2xl p-4 mb-5 text-sm text-red-700">
          <AlertCircle size={16} className="shrink-0 mt-0.5" />
          <div><p className="font-bold">Error</p><p className="mt-0.5">{apiError}</p></div>
        </div>
      )}
      {successMsg && (
        <div className="flex items-center gap-3 bg-emerald-50 border border-emerald-200 rounded-2xl p-4 mb-5 text-sm text-emerald-700">
          <CheckCircle2 size={16} className="shrink-0" />
          <p className="font-bold">{successMsg}</p>
        </div>
      )}

      {/* ── Validation summary (if user clicks submit with errors) ── */}
      {Object.keys(errors).length > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 mb-5">
          <p className="text-sm font-bold text-amber-800 mb-2 flex items-center gap-2">
            <AlertCircle size={14} /> Please fix these fields:
          </p>
          <ul className="text-xs text-amber-700 space-y-1 list-disc list-inside">
            {Object.entries(errors).map(([key, err]) => (
              <li key={key}><strong>{key}</strong>: {err?.message as string}</li>
            ))}
          </ul>
        </div>
      )}

      {/* ── FORM ───────────────────────────────────────────── */}
      <form onSubmit={(e) => void handleSubmit(onSubmit)(e)} noValidate>

        {/* Category + Location */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-card p-6 mb-5">
          <h2 className="font-bold text-gray-900 mb-4 flex items-center gap-2">
            <span className="w-6 h-6 rounded-full bg-orange-500 text-white text-xs font-bold flex items-center justify-center">1</span>
            Category &amp; Location
          </h2>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">Category <span className="text-red-500">*</span></label>
              <select {...register('categoryId')} className={inputCls(errors.categoryId?.message)}>
                <option value="">— Select a category —</option>
                {catOptions.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
              <ErrMsg msg={errors.categoryId?.message} />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">Location <span className="text-red-500">*</span></label>
              <select {...register('locationId')} className={inputCls(errors.locationId?.message)}>
                <option value="">— Select a location —</option>
                {locOptions.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
              <ErrMsg msg={errors.locationId?.message} />
            </div>
          </div>
        </div>

        {/* Title + Description */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-card p-6 mb-5">
          <h2 className="font-bold text-gray-900 mb-4 flex items-center gap-2">
            <span className="w-6 h-6 rounded-full bg-orange-500 text-white text-xs font-bold flex items-center justify-center">2</span>
            Listing Details
          </h2>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">Title <span className="text-red-500">*</span> <span className="text-gray-400 font-normal">(min 5 characters)</span></label>
              <input {...register('title')} className={inputCls(errors.title?.message)} placeholder="e.g. Samsung Galaxy S24 256GB Black" />
              <ErrMsg msg={errors.title?.message} />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">Title in Amharic <span className="text-gray-400 font-normal">(optional)</span></label>
              <input {...register('titleAm')} className={inputCls()} placeholder="ሳምሱንግ ጋላክሲ ኤስ24..." />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">Description <span className="text-red-500">*</span> <span className="text-gray-400 font-normal">(min 20 characters)</span></label>
              <textarea
                {...register('description')}
                rows={5}
                className={inputCls(errors.description?.message)}
                placeholder="Describe your item: condition, age, what's included, reason for selling..."
              />
              <ErrMsg msg={errors.description?.message} />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">Description in Amharic <span className="text-gray-400 font-normal">(optional)</span></label>
              <textarea {...register('descriptionAm')} rows={3} className={inputCls()} placeholder="ዝርዝሩን በአማርኛ ይግለጹ..." />
            </div>
          </div>
        </div>

        {/* Price + Condition */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-card p-6 mb-5">
          <h2 className="font-bold text-gray-900 mb-4 flex items-center gap-2">
            <span className="w-6 h-6 rounded-full bg-orange-500 text-white text-xs font-bold flex items-center justify-center">3</span>
            Price &amp; Condition
          </h2>
          <div className="grid sm:grid-cols-2 gap-4 mb-4">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">Price (ETB) <span className="text-red-500">*</span></label>
              <input
                {...register('price', { valueAsNumber: true })}
                type="number"
                min={0}
                className={inputCls(errors.price?.message)}
                placeholder="e.g. 45000"
              />
              <ErrMsg msg={errors.price?.message} />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">Condition <span className="text-red-500">*</span></label>
              <select {...register('condition')} className={inputCls(errors.condition?.message)}>
                <option value="NEW">New</option>
                <option value="LIKE_NEW">Like New</option>
                <option value="GOOD">Good</option>
                <option value="FAIR">Fair</option>
                <option value="FOR_PARTS">For Parts</option>
              </select>
              <ErrMsg msg={errors.condition?.message} />
            </div>
          </div>
          <label className="flex items-center gap-3 cursor-pointer p-3 bg-gray-50 rounded-xl hover:bg-gray-100 transition-colors select-none">
            <input type="checkbox" {...register('isNegotiable')} className="w-4 h-4 rounded accent-orange-500" />
            <div>
              <p className="text-sm font-semibold text-gray-700">Price is negotiable</p>
              <p className="text-xs text-gray-400">Buyers will see "Negotiable" on your listing</p>
            </div>
          </label>
        </div>

        {/* Dynamic specs */}
        {attrs && attrs.length > 0 && (
          <div className="bg-white rounded-2xl border border-gray-100 shadow-card p-6 mb-5">
            <h2 className="font-bold text-gray-900 mb-4 flex items-center gap-2">
              <span className="w-6 h-6 rounded-full bg-orange-500 text-white text-xs font-bold flex items-center justify-center">4</span>
              Specifications <span className="text-gray-400 font-normal text-sm">(optional)</span>
            </h2>
            <div className="grid sm:grid-cols-2 gap-4">
              {attrs.map(attr => {
                const opts = attr.options ? (JSON.parse(attr.options) as string[]) : []
                return (
                  <div key={attr.id}>
                    <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                      {attr.name}{attr.unit ? ` (${attr.unit})` : ''}
                    </label>
                    {opts.length > 0 ? (
                      <select
                        value={attrValues[attr.id] ?? ''}
                        onChange={e => setAttrValues(p => ({ ...p, [attr.id]: e.target.value }))}
                        className={inputCls()}
                      >
                        <option value="">— Select —</option>
                        {opts.map(o => <option key={o} value={o}>{o}</option>)}
                      </select>
                    ) : (
                      <input
                        value={attrValues[attr.id] ?? ''}
                        onChange={e => setAttrValues(p => ({ ...p, [attr.id]: e.target.value }))}
                        className={inputCls()}
                        placeholder={attr.unit ?? ''}
                      />
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        )}

        {/* Tags */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-card p-6 mb-5">
          <label className="block text-sm font-semibold text-gray-700 mb-1.5">
            Tags <span className="text-gray-400 font-normal">(optional · comma-separated)</span>
          </label>
          <input {...register('tags')} className={inputCls()} placeholder="e.g. samsung, galaxy, android, new" />
          <p className="text-xs text-gray-400 mt-1.5">Help buyers find your listing in search</p>
        </div>

        {/* Submit button */}
        <button
          type="submit"
          disabled={busy}
          className="w-full h-14 rounded-2xl bg-orange-500 hover:bg-orange-600 text-white font-bold text-base transition-all shadow hover:shadow-md disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-3"
        >
          {busy ? (
            <>
              <svg className="w-5 h-5 animate-spin" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
              Saving…
            </>
          ) : isEdit ? (
            'Save Changes'
          ) : createdId ? (
            'Update Details'
          ) : (
            <>
              Save Draft &amp; Add Photos
              <span className="text-xl">→</span>
            </>
          )}
        </button>
      </form>

      {/* ── PHOTOS ─────────────────────────────────────────── */}
      {!!activeId && (
        <div id="photo-section" className={cn(
          'mt-6 bg-white rounded-2xl border-2 p-6 shadow-card',
          images.length > 0 ? 'border-emerald-300' : 'border-dashed border-orange-200',
        )}>
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className={cn('w-7 h-7 rounded-full text-white text-xs font-bold flex items-center justify-center', (images.length > 0 || localImageCount > 0) ? 'bg-emerald-500' : 'bg-orange-500')}>
                {(images.length > 0 || localImageCount > 0) ? '✓' : <Upload size={13} />}
              </div>
              <div>
                <h2 className="font-bold text-gray-900">Add Photos</h2>
                <p className="text-xs text-gray-400">
                  {(images.length + localImageCount) > 0
                    ? `${images.length + localImageCount} photo(s) added`
                    : 'Required — at least 1 photo to publish'}
                </p>
              </div>
            </div>
          </div>

          {/* Thumbnails */}
          {images.length > 0 && (
            <div className="flex flex-wrap gap-3 mb-4">
              {images.map((img) => (
                <div key={img.id} className="relative w-20 h-20 rounded-xl overflow-hidden border-2 border-gray-100">
                  <img src={img.thumbnailUrl ?? img.url} alt="" className="w-full h-full object-cover" />
                  {img.isPrimary && (
                    <span className="absolute bottom-0 left-0 right-0 bg-orange-500 text-white text-[9px] text-center py-0.5 font-bold">MAIN</span>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* URL input */}
          <p className="text-xs font-semibold text-gray-500 mb-2">Paste a direct image URL:</p>
          <div className="flex gap-2">
            <input
              type="url"
              placeholder="https://images.unsplash.com/photo-... or any public image URL"
              value={imgUrl}
              onChange={e => setImgUrl(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); handleAddImage() } }}
              className="flex-1 h-11 rounded-xl border border-gray-200 px-4 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-orange-400/40 focus:border-orange-500 hover:border-gray-300"
            />
            <button
              type="button"
              onClick={handleAddImage}
              disabled={!imgUrl.trim() || addImg.isPending}
              className="h-11 px-5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-bold text-sm transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
            >
              {addImg.isPending ? (
                <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
              ) : <ImagePlus size={15} />}
              {addImg.isPending ? 'Adding…' : 'Add'}
            </button>
          </div>
          <p className="text-xs text-gray-400 mt-2">
            💡 Find free photos at <a href="https://unsplash.com" target="_blank" rel="noopener noreferrer" className="text-orange-500 hover:underline">unsplash.com</a> → right-click any photo → "Copy image address"
          </p>
        </div>
      )}

      {/* ── PUBLISH ────────────────────────────────────────── */}
      {!!activeId && (
        <div className="mt-5">
          {canPublish && !isPublished && (
            <div className="bg-gray-900 rounded-2xl p-6 flex items-center justify-between flex-wrap gap-4">
              <div>
                <p className="text-white font-bold text-lg">🚀 Ready to publish!</p>
                <p className="text-gray-400 text-sm mt-0.5">{images.length + localImageCount} photo{(images.length + localImageCount) > 1 ? 's' : ''} ready · Click to go live</p>
              </div>
              <button
                type="button"
                onClick={handlePublish}
                disabled={publishMut.isPending}
                className="h-12 px-8 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-bold text-sm transition-all shadow hover:shadow-md disabled:opacity-60 flex items-center gap-2"
              >
                {publishMut.isPending ? (
                  <svg className="w-5 h-5 animate-spin" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                ) : null}
                {publishMut.isPending ? 'Publishing…' : 'Publish Listing'}
              </button>
            </div>
          )}

          {!canPublish && !isPublished && (
            <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 text-center">
              <p className="text-sm font-bold text-amber-800">📸 Add at least 1 photo above to publish</p>
              <p className="text-xs text-amber-600 mt-1">Listings with photos get 5× more buyer attention</p>
            </div>
          )}

          {isPublished && (
            <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-5 text-center">
              <p className="text-emerald-700 font-extrabold text-lg mb-1">✅ Your listing is live!</p>
              <p className="text-emerald-600 text-sm mb-4">Buyers across Ethiopia can now find your listing.</p>
              <div className="flex justify-center gap-3 flex-wrap">
                <button type="button" onClick={() => navigate(`/listings/${existing?.slug}`)}
                  className="h-9 px-5 rounded-xl bg-emerald-500 text-white font-semibold text-sm hover:bg-emerald-600 transition-colors flex items-center gap-2">
                  <Eye size={14} /> View Listing
                </button>
                <button type="button" onClick={() => navigate('/dashboard/listings')}
                  className="h-9 px-5 rounded-xl border border-gray-200 text-gray-600 font-semibold text-sm hover:bg-gray-50 transition-colors">
                  My Listings
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
