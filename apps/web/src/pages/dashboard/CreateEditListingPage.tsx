/**
 * Create / Edit Listing Page
 *
 * Flow:
 *   1. Fill the form  →  "Save Draft"
 *   2. Upload photos from device (or paste URL)
 *   3. "Publish Listing"
 *
 * Key fixes vs old version:
 *   - Drafts fetched via GET /listings/:id/draft (seller-auth)
 *     so DRAFT status is not filtered out — photos appear immediately
 *   - Real file upload (multipart) — same as mobile app
 *   - URL paste still available as fallback
 *   - canPublish is now always correct because the draft query works
 */
import { useEffect, useRef, useState } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import {
  ArrowLeft, ImagePlus, AlertCircle, CheckCircle2,
  Upload, Eye, Store, X, Link2,
} from 'lucide-react'
import {
  useCreateListing, useUpdateListing, usePublishListing,
  useAddListingImage, useUploadListingImage, useMyListing,
  useDeleteListingImage,
} from '@/hooks/useListings'
import { useCategoryTree, useCategoryAttributes } from '@/hooks/useCategories'
import { useLocationTree } from '@/hooks/useLocations'
import { useMe } from '@/hooks/useAuth'
import { useMySellerProfile } from '@/hooks/useSellers'
import { getApiError } from '@/lib/api'
import { Button } from '@/components/ui/Button'
import { PageSpinner } from '@/components/ui/Spinner'
import { ListingAssistant } from '@/components/ai/ListingAssistant'
import { cn, resolveMediaUrl } from '@/lib/utils'

// ── Validation schema ─────────────────────────────────────────

const schema = z.object({
  categoryId:    z.string().min(1, 'Please select a category'),
  locationId:    z.string().min(1, 'Please select a location'),
  title:         z.string().min(5,  'Title must be at least 5 characters').max(150),
  titleAm:       z.string().max(150).optional(),
  description:   z.string().min(20, 'Description must be at least 20 characters').max(5000),
  descriptionAm: z.string().max(5000).optional(),
  price:         z.coerce.number().positive('Enter a valid price greater than 0'),
  isNegotiable:  z.boolean().default(false),
  condition:     z.enum(['NEW', 'LIKE_NEW', 'GOOD', 'FAIR', 'FOR_PARTS'], {
    required_error: 'Please select a condition',
  }),
  tags: z.string().optional(),
})
type FormData = z.infer<typeof schema>

function ic(err?: string) {
  return cn(
    'w-full rounded-xl border bg-white px-4 py-3 text-sm text-gray-900',
    'placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-[#087A50]/30',
    'focus:border-[#087A50] hover:border-gray-300 transition-all duration-150',
    err ? 'border-red-400 bg-red-50/20' : 'border-gray-200',
  )
}

// ── Main component ────────────────────────────────────────────

export function CreateEditListingPage() {
  const { id }   = useParams<{ id?: string }>()
  const isEdit   = !!id
  const navigate = useNavigate()
  const fileRef  = useRef<HTMLInputElement>(null)

  const { data: me }     = useMe()
  const { data: seller } = useMySellerProfile()
  const isSeller = me?.roles.includes('SELLER') && !!seller

  const [apiError,   setApiError]   = useState('')
  const [successMsg, setSuccessMsg] = useState('')
  const [imgUrl,     setImgUrl]     = useState('')
  const [showUrlInput, setShowUrlInput] = useState(false)
  const [attrValues, setAttrValues] = useState<Record<string, string>>({})
  const [createdId,  setCreatedId]  = useState<string | null>(null)
  const [showAI,     setShowAI]     = useState(false)

  const activeId = createdId ?? id ?? null

  // ── Fetch draft/listing via seller-auth endpoint ──────────────
  // This uses GET /listings/:id/draft which returns ANY status
  // (including DRAFT) — fixing the main bug where photos added to
  // a draft never appeared because the public endpoint filtered them out.
  const { data: existingListing, isLoading } = useMyListing(activeId)

  const createMut  = useCreateListing()
  const updateMut  = useUpdateListing(id ?? '')
  const publishMut = usePublishListing()
  const addImgUrl  = useAddListingImage()
  const uploadImg  = useUploadListingImage()
  const deleteImg  = useDeleteListingImage(activeId ?? '')

  const { data: catTree } = useCategoryTree()
  const { data: locTree } = useLocationTree()

  const {
    register, handleSubmit, watch, reset,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { isNegotiable: false, condition: 'GOOD' },
  })

  const selectedCategoryId = watch('categoryId')
  const { data: attrs } = useCategoryAttributes(selectedCategoryId ?? '')

  // Pre-fill when editing
  useEffect(() => {
    if (existingListing && (isEdit || createdId)) {
      reset({
        categoryId:    existingListing.categoryId,
        locationId:    existingListing.locationId,
        title:         existingListing.title,
        titleAm:       existingListing.titleAm ?? '',
        description:   existingListing.description,
        descriptionAm: existingListing.descriptionAm ?? '',
        price:         existingListing.price,
        isNegotiable:  existingListing.isNegotiable,
        condition:     existingListing.condition as FormData['condition'],
        tags:          existingListing.tags.join(', '),
      })
      const av: Record<string, string> = {}
      existingListing.attributes.forEach(a => { av[a.categoryAttribute.id] = a.value })
      setAttrValues(av)
    }
  }, [existingListing, isEdit, createdId, reset])

  // Option lists
  const catOptions = catTree?.flatMap(c => [
    { value: c.id, label: c.name },
    ...(c.children?.map(ch => ({ value: ch.id, label: `\u00a0\u00a0└ ${ch.name}` })) ?? []),
  ]) ?? []

  const locOptions = locTree?.flatMap(r => [
    { value: r.id, label: r.name },
    ...(r.children?.map(c => ({ value: c.id, label: `\u00a0\u00a0└ ${c.name}` })) ?? []),
  ]) ?? []

  // ── AI apply callback ─────────────────────────────────────────
  // Called when the seller accepts fields from the AI draft.
  // We use setValue to patch only the accepted fields.

  function handleAIApply(fields: {
    title?: string; titleAm?: string; description?: string
    descriptionAm?: string; price?: number; condition?: string; tags?: string
  }) {
    if (fields.title)         reset(prev => ({ ...prev, title:         fields.title! }))
    if (fields.titleAm)       reset(prev => ({ ...prev, titleAm:       fields.titleAm! }))
    if (fields.description)   reset(prev => ({ ...prev, description:   fields.description! }))
    if (fields.descriptionAm) reset(prev => ({ ...prev, descriptionAm: fields.descriptionAm! }))
    if (fields.price)         reset(prev => ({ ...prev, price:         fields.price! }))
    if (fields.condition)     reset(prev => ({ ...prev, condition:     fields.condition as FormData['condition'] }))
    if (fields.tags)          reset(prev => ({ ...prev, tags:          fields.tags! }))
    setSuccessMsg('✓ AI fields applied — review and save your draft.')
  }

  // ── Submit ────────────────────────────────────────────────────

  async function onSubmit(data: FormData) {
    setApiError(''); setSuccessMsg('')
    const payload = {
      categoryId:    data.categoryId,
      locationId:    data.locationId,
      title:         data.title,
      titleAm:       data.titleAm || undefined,
      description:   data.description,
      descriptionAm: data.descriptionAm || undefined,
      price:         data.price,
      isNegotiable:  data.isNegotiable,
      condition:     data.condition,
      tags:          data.tags ? data.tags.split(',').map(t => t.trim()).filter(Boolean) : [],
      attributes:    Object.entries(attrValues)
        .filter(([, v]) => v.trim())
        .map(([categoryAttributeId, value]) => ({ categoryAttributeId, value })),
    }

    if (isEdit) {
      updateMut.mutate(payload as Parameters<typeof updateMut.mutate>[0], {
        onSuccess: () => setSuccessMsg('✓ Changes saved!'),
        onError:   err => setApiError(getApiError(err).message),
      })
    } else {
      createMut.mutate(payload, {
        onSuccess: listing => {
          setCreatedId(listing.id)
          setSuccessMsg('✓ Draft saved! Now add photos below, then publish.')
          setTimeout(() => {
            document.getElementById('photo-section')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
          }, 300)
        },
        onError: err => setApiError(getApiError(err).message),
      })
    }
  }

  // ── File upload ───────────────────────────────────────────────

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file || !activeId) return
    setApiError('')
    uploadImg.mutate({ listingId: activeId, file }, {
      onSuccess: () => {
        setSuccessMsg('✓ Photo uploaded!')
        if (fileRef.current) fileRef.current.value = ''
      },
      onError: err => setApiError(getApiError(err).message),
    })
  }

  // ── URL add ───────────────────────────────────────────────────

  function handleAddUrl() {
    if (!imgUrl.trim() || !activeId) return
    setApiError('')
    addImgUrl.mutate({ listingId: activeId, url: imgUrl.trim() }, {
      onSuccess: () => {
        setImgUrl('')
        setShowUrlInput(false)
        setSuccessMsg('✓ Photo added!')
      },
      onError: err => setApiError(getApiError(err).message),
    })
  }

  // ── Publish ───────────────────────────────────────────────────

  function handlePublish() {
    if (!activeId) return
    setApiError('')
    publishMut.mutate(activeId, {
      onSuccess: () => navigate('/dashboard/listings'),
      onError:   err => setApiError(getApiError(err).message),
    })
  }

  // ── Derived ───────────────────────────────────────────────────

  const images      = existingListing?.images ?? []
  const canPublish  = !!activeId && images.length > 0
  const isPublished = existingListing?.status === 'ACTIVE'
  const busy        = createMut.isPending || updateMut.isPending || isSubmitting
  const imgBusy     = uploadImg.isPending || addImgUrl.isPending

  // step: 1=fill form, 2=add photos, 3=ready to publish
  const step = !activeId ? 1 : images.length === 0 ? 2 : 3

  if (isEdit && isLoading) return <PageSpinner />

  // Seller guard
  if (me !== undefined && !isSeller) {
    return (
      <div className="max-w-md mx-auto py-12 text-center">
        <div className="w-16 h-16 bg-accent-50 rounded-2xl flex items-center justify-center mx-auto mb-4 border border-accent-100">
          <Store size={28} className="text-accent-600" />
        </div>
        <h2 className="text-xl font-extrabold text-gray-900 mb-2">Set Up Your Store First</h2>
        <p className="text-sm text-gray-500 mb-6 leading-relaxed">
          You need a seller profile before you can post listings.
        </p>
        <Link to="/dashboard/become-seller">
          <Button size="lg" className="bg-accent-500 hover:bg-accent-600 text-white">
            <Store size={16} /> Create My Store
          </Button>
        </Link>
      </div>
    )
  }

  return (
    <div className="max-w-2xl pb-24">

      {/* Header */}
      <div className="flex items-center gap-3 mb-8">
        <button type="button" onClick={() => navigate(-1)}
          className="w-9 h-9 rounded-xl border border-gray-200 flex items-center justify-center text-gray-500 hover:bg-gray-50 transition-colors">
          <ArrowLeft size={18} />
        </button>
        <div>
          <h1 className="text-2xl font-extrabold text-gray-900">{isEdit ? 'Edit Listing' : 'Post New Ad'}</h1>
          <p className="text-sm text-gray-400 mt-0.5">{isEdit ? 'Update your listing' : 'Fill form → Add photos → Publish'}</p>
        </div>
      </div>

      {/* Step bar */}
      {!isEdit && (
        <div className="flex items-center gap-1 mb-7 p-3 bg-white rounded-2xl border border-gray-100 shadow-sm">
          {['1. Details', '2. Photos', '3. Publish'].map((label, i) => {
            const n = i + 1
            return (
              <div key={label} className={cn(
                'flex-1 text-center py-2 rounded-xl text-xs font-bold transition-all',
                step === n ? 'bg-[#087A50] text-white shadow-sm' :
                step > n   ? 'bg-[#E9F6EF] text-[#075C3D]' :
                             'bg-gray-100 text-gray-400',
              )}>
                {step > n ? '✓ ' : ''}{label}
              </div>
            )
          })}
        </div>
      )}

      {/* Alerts */}
      {apiError && (
        <div className="flex items-start gap-3 bg-red-50 border border-red-200 rounded-2xl p-4 mb-5 text-sm text-red-700">
          <AlertCircle size={16} className="shrink-0 mt-0.5" />
          <div><p className="font-bold">Error</p><p className="mt-0.5">{apiError}</p></div>
        </div>
      )}
      {successMsg && (
        <div className="flex items-center gap-3 bg-[#E9F6EF] border border-[#087A50]/30 rounded-2xl p-4 mb-5 text-sm text-[#075C3D]">
          <CheckCircle2 size={16} className="shrink-0 text-[#087A50]" />
          <p className="font-bold">{successMsg}</p>
        </div>
      )}

      {/* Validation errors */}
      {Object.keys(errors).length > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 mb-5">
          <p className="text-sm font-bold text-amber-800 mb-2 flex items-center gap-2">
            <AlertCircle size={14} /> Please fix:
          </p>
          <ul className="text-xs text-amber-700 space-y-1 list-disc list-inside">
            {Object.entries(errors).map(([k, e]) => (
              <li key={k}>{e?.message as string}</li>
            ))}
          </ul>
        </div>
      )}

      {/* ── AI Assistant toggle (new listings only) ── */}
      {!isEdit && (
        <div className="mb-5">
          {showAI ? (
            <ListingAssistant
              onApply={handleAIApply}
              onClose={() => setShowAI(false)}
            />
          ) : (
            <button
              type="button"
              onClick={() => setShowAI(true)}
              className="w-full flex items-center gap-3 p-4 rounded-2xl border-2 border-dashed border-[#087A50]/30 hover:border-[#087A50]/60 hover:bg-[#F7FBF9] transition-all group"
            >
              <div className="text-left">
                <p className="text-sm font-bold text-gray-900">Use AI to fill this form faster</p>
                <p className="text-xs text-gray-400 mt-0.5">Describe your item in plain language — AI extracts title, price, condition &amp; more</p>
              </div>
            </button>
          )}
        </div>
      )}

      {/* ── FORM ── */}
      <form onSubmit={(e) => void handleSubmit(onSubmit)(e)} noValidate className="space-y-5">

        {/* 1. Category + Location */}
        <section className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
          <h2 className="font-bold text-gray-900 mb-4 flex items-center gap-2">
            <span className="w-6 h-6 rounded-full bg-[#087A50] text-white text-xs font-bold flex items-center justify-center">1</span>
            Category &amp; Location
          </h2>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                Category <span className="text-red-500">*</span>
              </label>
              <select {...register('categoryId')} className={ic(errors.categoryId?.message)}>
                <option value="">— Select category —</option>
                {catOptions.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
              {errors.categoryId && <p className="text-xs text-red-600 mt-1">{errors.categoryId.message}</p>}
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                Location <span className="text-red-500">*</span>
              </label>
              <select {...register('locationId')} className={ic(errors.locationId?.message)}>
                <option value="">— Select location —</option>
                {locOptions.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
              {errors.locationId && <p className="text-xs text-red-600 mt-1">{errors.locationId.message}</p>}
            </div>
          </div>
        </section>

        {/* 2. Details */}
        <section className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 space-y-4">
          <h2 className="font-bold text-gray-900 flex items-center gap-2">
            <span className="w-6 h-6 rounded-full bg-[#087A50] text-white text-xs font-bold flex items-center justify-center">2</span>
            Listing Details
          </h2>
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1.5">Title <span className="text-red-500">*</span></label>
            <input {...register('title')} className={ic(errors.title?.message)} placeholder="e.g. Samsung Galaxy S24 256GB Black" />
            {errors.title && <p className="text-xs text-red-600 mt-1">{errors.title.message}</p>}
          </div>
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1.5">Title in Amharic <span className="text-gray-400 font-normal">(optional)</span></label>
            <input {...register('titleAm')} className={ic()} placeholder="ሳምሱንግ ጋላክሲ..." />
          </div>
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1.5">Description <span className="text-red-500">*</span></label>
            <textarea {...register('description')} rows={5} className={ic(errors.description?.message)} placeholder="Describe condition, age, what's included, reason for selling..." />
            {errors.description && <p className="text-xs text-red-600 mt-1">{errors.description.message}</p>}
          </div>
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1.5">Description in Amharic <span className="text-gray-400 font-normal">(optional)</span></label>
            <textarea {...register('descriptionAm')} rows={3} className={ic()} placeholder="ዝርዝሩን በአማርኛ ይግለጹ..." />
          </div>
        </section>

        {/* 3. Price + Condition */}
        <section className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 space-y-4">
          <h2 className="font-bold text-gray-900 flex items-center gap-2">
            <span className="w-6 h-6 rounded-full bg-[#087A50] text-white text-xs font-bold flex items-center justify-center">3</span>
            Price &amp; Condition
          </h2>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">Price (ETB) <span className="text-red-500">*</span></label>
              <input {...register('price', { valueAsNumber: true })} type="number" min={0} className={ic(errors.price?.message)} placeholder="e.g. 45000" />
              {errors.price && <p className="text-xs text-red-600 mt-1">{errors.price.message}</p>}
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">Condition <span className="text-red-500">*</span></label>
              <select {...register('condition')} className={ic(errors.condition?.message)}>
                <option value="NEW">New</option>
                <option value="LIKE_NEW">Like New</option>
                <option value="GOOD">Good</option>
                <option value="FAIR">Fair</option>
                <option value="FOR_PARTS">For Parts</option>
              </select>
            </div>
          </div>
          <label className="flex items-center gap-3 cursor-pointer p-3 bg-[#F7F9F8] rounded-xl hover:bg-[#E9F6EF] transition-colors select-none">
            <input type="checkbox" {...register('isNegotiable')} className="w-4 h-4 rounded" style={{ accentColor: '#087A50' }} />
            <div>
              <p className="text-sm font-semibold text-gray-700">Price is negotiable</p>
              <p className="text-xs text-gray-400">Buyers will see "Negotiable" on your listing</p>
            </div>
          </label>
        </section>

        {/* 4. Specifications (dynamic) */}
        {attrs && attrs.length > 0 && (
          <section className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 space-y-4">
            <h2 className="font-bold text-gray-900 flex items-center gap-2">
              <span className="w-6 h-6 rounded-full bg-[#087A50] text-white text-xs font-bold flex items-center justify-center">4</span>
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
                      <select value={attrValues[attr.id] ?? ''} onChange={e => setAttrValues(p => ({ ...p, [attr.id]: e.target.value }))} className={ic()}>
                        <option value="">— Select —</option>
                        {opts.map(o => <option key={o} value={o}>{o}</option>)}
                      </select>
                    ) : (
                      <input value={attrValues[attr.id] ?? ''} onChange={e => setAttrValues(p => ({ ...p, [attr.id]: e.target.value }))} className={ic()} placeholder={attr.unit ?? ''} />
                    )}
                  </div>
                )
              })}
            </div>
          </section>
        )}

        {/* Tags */}
        <section className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
          <label className="block text-sm font-semibold text-gray-700 mb-1.5">
            Tags <span className="text-gray-400 font-normal">(optional · comma-separated)</span>
          </label>
          <input {...register('tags')} className={ic()} placeholder="e.g. samsung, galaxy, android" />
        </section>

        {/* Save Draft button */}
        <button
          type="submit"
          disabled={busy}
          className="w-full h-14 rounded-2xl font-bold text-base transition-all shadow hover:shadow-md disabled:opacity-60 flex items-center justify-center gap-3 text-white"
          style={{ backgroundColor: busy ? '#718078' : '#087A50' }}
        >
          {busy ? (
            <><svg className="w-5 h-5 animate-spin" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/></svg>Saving…</>
          ) : isEdit ? 'Save Changes' : activeId ? 'Update Details' : 'Save Draft & Add Photos →'}
        </button>
      </form>

      {/* ── PHOTO SECTION ── */}
      {!!activeId && (
        <div
          id="photo-section"
          className={cn(
            'mt-6 bg-white rounded-2xl border-2 shadow-sm p-6',
            images.length > 0 ? 'border-[#087A50]/40' : 'border-dashed border-[#087A50]/20',
          )}
        >
          {/* Header */}
          <div className="flex items-center gap-3 mb-5">
            <div className="w-7 h-7 rounded-full text-white text-xs font-bold flex items-center justify-center"
              style={{ backgroundColor: images.length > 0 ? '#087A50' : '#F4A340' }}>
              {images.length > 0 ? '✓' : <Upload size={13} />}
            </div>
            <div>
              <h2 className="font-bold text-gray-900">Add Photos</h2>
              <p className="text-xs text-gray-400">
                {images.length > 0 ? `${images.length} photo(s) added` : 'At least 1 photo required to publish'}
              </p>
            </div>
            {images.length > 0 && (
              <span className="ml-auto text-xs font-bold px-2.5 py-1 rounded-full" style={{ backgroundColor: '#E9F6EF', color: '#075C3D' }}>
                ✓ Ready
              </span>
            )}
          </div>

          {/* Thumbnails */}
          {images.length > 0 && (
            <div className="flex flex-wrap gap-3 mb-5">
              {images.map(img => (
                <div key={img.id} className="relative w-24 h-24 rounded-xl overflow-hidden border-2 border-gray-100 group">
                  <img src={resolveMediaUrl(img.thumbnailUrl ?? img.url)} alt="" className="w-full h-full object-cover" />
                  {img.isPrimary && (
                    <span className="absolute bottom-0 left-0 right-0 text-white text-[9px] text-center py-0.5 font-bold" style={{ backgroundColor: '#087A50' }}>
                      MAIN
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => deleteImg.mutate(img.id)}
                    className="absolute top-1 right-1 w-5 h-5 rounded-full bg-red-500 text-white items-center justify-center hidden group-hover:flex"
                    title="Remove photo"
                  >
                    <X size={10} />
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* Upload from device — primary method */}
          <div
            className="border-2 border-dashed border-gray-200 rounded-2xl p-6 text-center cursor-pointer hover:border-[#087A50]/40 hover:bg-[#F7FBF9] transition-all"
            onClick={() => fileRef.current?.click()}
            onDragOver={e => e.preventDefault()}
            onDrop={e => {
              e.preventDefault()
              const file = e.dataTransfer.files[0]
              if (file && activeId) {
                setApiError('')
                uploadImg.mutate({ listingId: activeId, file }, {
                  onSuccess: () => setSuccessMsg('✓ Photo uploaded!'),
                  onError: err => setApiError(getApiError(err).message),
                })
              }
            }}
          >
            <input
              ref={fileRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={handleFileChange}
            />
            {imgBusy ? (
              <div className="flex flex-col items-center gap-2">
                <svg className="w-8 h-8 animate-spin text-[#087A50]" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
                </svg>
                <p className="text-sm text-gray-500 font-medium">Uploading…</p>
              </div>
            ) : (
              <>
                <div className="w-12 h-12 rounded-2xl bg-[#E9F6EF] flex items-center justify-center mx-auto mb-3">
                  <ImagePlus size={22} className="text-[#087A50]" />
                </div>
                <p className="text-sm font-semibold text-gray-700 mb-1">Click to upload or drag & drop</p>
                <p className="text-xs text-gray-400">JPEG, PNG or WebP · max 10MB per photo</p>
              </>
            )}
          </div>

          {/* URL fallback */}
          <div className="mt-3">
            {!showUrlInput ? (
              <button
                type="button"
                onClick={() => setShowUrlInput(true)}
                className="text-xs text-gray-400 hover:text-[#087A50] flex items-center gap-1.5 transition-colors"
              >
                <Link2 size={12} /> Add by URL instead
              </button>
            ) : (
              <div className="flex gap-2 mt-2">
                <input
                  type="url"
                  placeholder="https://... paste a direct image URL"
                  value={imgUrl}
                  onChange={e => setImgUrl(e.target.value)}
                  onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); handleAddUrl() } }}
                  className="flex-1 h-10 rounded-xl border border-gray-200 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#087A50]/30 focus:border-[#087A50]"
                />
                <button
                  type="button"
                  onClick={handleAddUrl}
                  disabled={!imgUrl.trim() || imgBusy}
                  className="h-10 px-4 rounded-xl text-white text-sm font-bold disabled:opacity-50"
                  style={{ backgroundColor: '#087A50' }}
                >
                  Add
                </button>
                <button type="button" onClick={() => setShowUrlInput(false)} className="h-10 px-3 rounded-xl text-gray-400 hover:bg-gray-100">
                  <X size={14} />
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── PUBLISH ── */}
      {!!activeId && (
        <div className="mt-5">
          {canPublish && !isPublished && existingListing?.status !== 'PENDING_REVIEW' ? (
            <div className="rounded-2xl p-6 flex items-center justify-between flex-wrap gap-4" style={{ backgroundColor: '#17231D' }}>
              <div>
                <p className="text-white font-extrabold text-lg">🚀 Ready for verification!</p>
                <p className="text-sm mt-0.5" style={{ color: '#9DB6A8' }}>
                  {images.length} photo{images.length !== 1 ? 's' : ''} · Submit to admin for approval before going live
                </p>
              </div>
              <button
                type="button"
                onClick={handlePublish}
                disabled={publishMut.isPending}
                className="h-12 px-8 rounded-xl text-white font-bold text-sm disabled:opacity-60 flex items-center gap-2 transition-colors"
                style={{ backgroundColor: '#F4A340' }}
              >
                {publishMut.isPending ? (
                  <><svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/></svg>Submitting…</>
                ) : (
                  <><Eye size={16} /> Submit for Review</>
                )}
              </button>
            </div>
          ) : existingListing?.status === 'PENDING_REVIEW' ? (
            <div className="rounded-2xl p-4 bg-amber-50 border border-amber-200 text-center">
              <p className="text-sm font-bold text-amber-800">⏳ Pending admin verification — will go live once approved</p>
            </div>
          ) : !canPublish ? (
            <div className="rounded-2xl p-5 text-center" style={{ backgroundColor: '#FFF8ED', border: '1px solid #F4A340/30' }}>
              <p className="text-sm font-bold" style={{ color: '#B8711A' }}>📸 Add at least 1 photo above to publish</p>
              <p className="text-xs mt-1" style={{ color: '#C49040' }}>Listings with photos receive 5× more interest from buyers</p>
            </div>
          ) : (
            <div className="rounded-2xl p-4 bg-[#E9F6EF] border border-[#087A50]/20 text-center">
              <p className="text-sm font-bold text-[#075C3D]">✓ Listing is live</p>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
