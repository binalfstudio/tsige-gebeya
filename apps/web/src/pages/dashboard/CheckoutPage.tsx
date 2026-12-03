import { useState, useEffect } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import {
  ArrowLeft, ShoppingBag, CreditCard, FileText, ShieldCheck,
  MapPin, Plus, CheckCircle2,
} from 'lucide-react'
import { useListing } from '@/hooks/useListings'
import { usePlaceOrder, useInitiatePayment } from '@/hooks/useOrders'
import { useAddresses, useCreateAddress } from '@/hooks/useAddresses'
import { Button } from '@/components/ui/Button'
import { PageSpinner } from '@/components/ui/Spinner'
import { formatPrice, getPrimaryImage } from '@/lib/utils'
import { getApiError } from '@/lib/api'
import { cn } from '@/lib/utils'

const PAYMENT_METHODS = [
  {
    id: 'manual',
    label: 'Telebirr / CBE Bank Transfer (Screenshot Proof)',
    subtitle: 'Place order now, transfer via Telebirr/CBE, and upload your receipt screenshot for seller verification',
    icon: '📸',
  },
  {
    id: 'chapa',
    label: 'Chapa Online Checkout',
    subtitle: 'Pay immediately online via Chapa gateway',
    icon: '💳',
  },
  {
    id: 'cash',
    label: 'Cash on Delivery',
    subtitle: 'Pay in person when you receive the item',
    icon: '💵',
  },
] as const

type PayMethod = (typeof PAYMENT_METHODS)[number]['id']

export function CheckoutPage() {
  const { listingId } = useParams<{ listingId: string }>()
  const navigate      = useNavigate()

  const { data: listing, isLoading } = useListing(listingId ?? '')
  const { data: addresses, isLoading: loadingAddresses } = useAddresses()
  const createAddress   = useCreateAddress()
  const placeOrder      = usePlaceOrder()
  const initiatePayment = useInitiatePayment()

  const [payMethod, setPayMethod]             = useState<PayMethod>('manual')
  const [selectedAddressId, setSelectedAddressId] = useState<string>('')
  const [showAddAddress, setShowAddAddress]   = useState(false)
  const [addrLabel, setAddrLabel]             = useState('Home')
  const [addrName, setAddrName]               = useState('')
  const [addrPhone, setAddrPhone]             = useState('')
  const [addrLine1, setAddrLine1]             = useState('')
  const [addrCity, setAddrCity]               = useState('Addis Ababa')
  const [addrRegion, setAddrRegion]           = useState('Addis Ababa')
  const [addrError, setAddrError]             = useState('')
  const [notes, setNotes]                     = useState('')
  const [step, setStep]                       = useState<'review' | 'paying'>('review')

  useEffect(() => {
    if (addresses && addresses.length > 0 && !selectedAddressId) {
      const def = addresses.find((a) => a.isDefault) ?? addresses[0]
      if (def) setSelectedAddressId(def.id)
    }
  }, [addresses, selectedAddressId])

  if (isLoading) return <PageSpinner />
  if (!listing) {
    return (
      <div className="container py-20 text-center">
        <p className="text-gray-500">Listing not found.</p>
        <Link to="/search" className="text-accent-600 hover:underline text-sm mt-2 block">
          Browse listings
        </Link>
      </div>
    )
  }

  const listingImg = getPrimaryImage(listing.images)
  const seller = listing.seller?.sellerProfile

  async function handleSaveAddress(e: React.FormEvent) {
    e.preventDefault()
    setAddrError('')
    if (!addrName.trim() || !addrPhone.trim() || !addrLine1.trim() || !addrCity.trim()) {
      setAddrError('Please fill in recipient name, phone, street address, and city.')
      return
    }
    try {
      const created = await createAddress.mutateAsync({
        label: addrLabel.trim() || 'Home',
        recipientName: addrName.trim(),
        phone: addrPhone.trim(),
        addressLine1: addrLine1.trim(),
        city: addrCity.trim(),
        region: addrRegion.trim() || addrCity.trim(),
        country: 'Ethiopia',
        isDefault: !addresses || addresses.length === 0,
      })
      setSelectedAddressId(created.id)
      setShowAddAddress(false)
      setAddrName('')
      setAddrPhone('')
      setAddrLine1('')
    } catch (err) {
      setAddrError(getApiError(err).message)
    }
  }

  function handlePlaceOrder() {
    if (addresses && addresses.length > 0 && !selectedAddressId) {
      alert('Please select a delivery address.')
      return
    }

    setStep('paying')
    placeOrder.mutate(
      {
        listingId: listing!.id,
        deliveryAddressId: selectedAddressId || undefined,
        notes: notes.trim() || undefined,
      },
      {
        onSuccess: (order) => {
          if (payMethod !== 'chapa') {
            navigate(`/dashboard/orders/${order.id}`)
            return
          }
          initiatePayment.mutate(order.id, {
            onSuccess: (payment) => {
              if (payment.checkoutUrl) {
                window.location.href = payment.checkoutUrl
              } else {
                navigate(`/dashboard/orders/${order.id}`)
              }
            },
            onError: () => {
              navigate(`/dashboard/orders/${order.id}`)
            },
          })
        },
        onError: () => setStep('review'),
      },
    )
  }

  const isBusy = placeOrder.isPending || initiatePayment.isPending

  return (
    <div className="max-w-2xl space-y-5">
      <Link
        to={`/listings/${listing.slug}`}
        className="inline-flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-900 transition-colors"
      >
        <ArrowLeft size={14} /> Back to Listing
      </Link>

      <h1 className="text-xl font-extrabold text-gray-900 flex items-center gap-2">
        <ShoppingBag size={20} className="text-accent-500" /> Review & Checkout
      </h1>

      {/* Item summary */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-card p-5">
        <h2 className="font-bold text-gray-900 text-sm mb-4 flex items-center gap-2">
          <ShoppingBag size={14} className="text-accent-500" /> Item Summary
        </h2>
        <div className="flex gap-4 items-center">
          <img
            src={listingImg}
            alt={listing.title}
            className="w-20 h-20 rounded-xl object-cover bg-gray-100 shrink-0"
          />
          <div className="flex-1 min-w-0">
            <p className="font-semibold text-gray-900 leading-snug line-clamp-2">{listing.title}</p>
            {seller && (
              <p className="text-xs text-gray-400 mt-1">Seller: {seller.businessName}</p>
            )}
            <p className="text-2xl font-extrabold text-gray-900 tabular-nums mt-2">
              {formatPrice(listing.price, listing.currency)}
            </p>
            {listing.isNegotiable && (
              <p className="text-xs text-gray-400">Price is negotiable</p>
            )}
          </div>
        </div>
      </div>

      {/* Delivery Address (matches Android CheckoutScreen) */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-card p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-bold text-gray-900 text-sm flex items-center gap-2">
            <MapPin size={14} className="text-accent-500" /> Delivery Address
          </h2>
          <button
            type="button"
            onClick={() => setShowAddAddress((v) => !v)}
            className="text-xs font-semibold text-accent-600 hover:text-accent-700 inline-flex items-center gap-1"
          >
            <Plus size={13} /> {showAddAddress ? 'Cancel' : 'Add Address'}
          </button>
        </div>

        {loadingAddresses ? (
          <p className="text-xs text-gray-400 py-2">Loading saved addresses…</p>
        ) : addresses && addresses.length > 0 ? (
          <div className="space-y-2">
            {addresses.map((addr) => {
              const selected = addr.id === selectedAddressId
              return (
                <button
                  key={addr.id}
                  type="button"
                  onClick={() => setSelectedAddressId(addr.id)}
                  className={cn(
                    'w-full text-left p-3.5 rounded-xl border-2 transition-all flex items-start gap-3',
                    selected ? 'border-accent-400 bg-accent-50/50' : 'border-gray-200 hover:border-gray-300',
                  )}
                >
                  <CheckCircle2
                    size={16}
                    className={cn('mt-0.5 shrink-0', selected ? 'text-accent-600' : 'text-gray-300')}
                  />
                  <div className="text-xs space-y-0.5 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-gray-900">{addr.label}</span>
                      {addr.isDefault && (
                        <span className="px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-700 text-[10px] font-bold">
                          Default
                        </span>
                      )}
                    </div>
                    <p className="text-gray-700 font-medium">
                      {addr.recipientName} • {addr.phone}
                    </p>
                    <p className="text-gray-500">
                      {addr.addressLine1 || addr.streetAddress || ''}
                      {addr.city ? `, ${addr.city}` : ''}
                      {addr.region ? `, ${addr.region}` : ''}
                    </p>
                  </div>
                </button>
              )
            })}
          </div>
        ) : (
          !showAddAddress && (
            <button
              type="button"
              onClick={() => setShowAddAddress(true)}
              className="w-full py-4 border-2 border-dashed border-gray-200 rounded-xl text-xs text-gray-500 hover:border-accent-400 hover:text-accent-600 transition-colors"
            >
              + Add a delivery address (optional for pickup)
            </button>
          )
        )}

        {showAddAddress && (
          <form onSubmit={(e) => void handleSaveAddress(e)} className="bg-gray-50 rounded-xl p-4 border border-gray-200 space-y-3">
            <div className="grid grid-cols-2 gap-2.5">
              <input
                type="text"
                value={addrLabel}
                onChange={(e) => setAddrLabel(e.target.value)}
                placeholder="Label (Home / Office)"
                className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs"
              />
              <input
                type="text"
                value={addrName}
                onChange={(e) => setAddrName(e.target.value)}
                placeholder="Recipient Name *"
                className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs"
              />
              <input
                type="text"
                value={addrPhone}
                onChange={(e) => setAddrPhone(e.target.value)}
                placeholder="Phone (+2519...) *"
                className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs"
              />
              <input
                type="text"
                value={addrCity}
                onChange={(e) => setAddrCity(e.target.value)}
                placeholder="City *"
                className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs"
              />
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <input
                type="text"
                value={addrLine1}
                onChange={(e) => setAddrLine1(e.target.value)}
                placeholder="Street / Sub-city / Landmark *"
                className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs"
              />
              <input
                type="text"
                value={addrRegion}
                onChange={(e) => setAddrRegion(e.target.value)}
                placeholder="Region"
                className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs"
              />
            </div>
            {addrError && <p className="text-xs text-red-600">{addrError}</p>}
            <Button type="submit" size="sm" loading={createAddress.isPending}>
              Save Address
            </Button>
          </form>
        )}
      </div>

      {/* Notes */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-card p-5">
        <h2 className="font-bold text-gray-900 text-sm mb-3 flex items-center gap-2">
          <FileText size={14} className="text-accent-500" /> Notes to Seller (optional)
        </h2>
        <textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Any special instructions, questions, or delivery preferences…"
          rows={3}
          maxLength={500}
          className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-accent-400 focus:border-transparent resize-none"
        />
        <p className="text-xs text-gray-400 text-right mt-1">{notes.length}/500</p>
      </div>

      {/* Payment method */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-card p-5">
        <h2 className="font-bold text-gray-900 text-sm mb-4 flex items-center gap-2">
          <CreditCard size={14} className="text-accent-500" /> Payment Method
        </h2>
        <div className="space-y-2.5">
          {PAYMENT_METHODS.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setPayMethod(m.id)}
              className={cn(
                'w-full flex items-center gap-4 p-4 rounded-xl border-2 transition-all text-left',
                payMethod === m.id
                  ? 'border-accent-400 bg-accent-50'
                  : 'border-gray-200 hover:border-gray-300',
              )}
            >
              <span className="text-2xl">{m.icon}</span>
              <div className="flex-1">
                <p className={cn('font-semibold text-sm', payMethod === m.id ? 'text-accent-700' : 'text-gray-900')}>
                  {m.label}
                </p>
                <p className="text-xs text-gray-500 mt-0.5">{m.subtitle}</p>
              </div>
              <div className={cn(
                'ml-auto w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0',
                payMethod === m.id ? 'border-accent-500 bg-accent-500' : 'border-gray-300',
              )}>
                {payMethod === m.id && <span className="w-2 h-2 rounded-full bg-white" />}
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Order summary */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-card p-5">
        <h2 className="font-bold text-gray-900 text-sm mb-4">Order Summary</h2>
        <div className="space-y-2 text-sm">
          <div className="flex justify-between">
            <span className="text-gray-500">Item price</span>
            <span className="font-semibold">{formatPrice(listing.price, listing.currency)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-500">Platform fee</span>
            <span className="text-emerald-600 font-semibold">Free</span>
          </div>
          <div className="border-t border-gray-100 pt-2 flex justify-between">
            <span className="font-bold text-gray-900">Total</span>
            <span className="font-extrabold text-gray-900 tabular-nums text-base">
              {formatPrice(listing.price, listing.currency)}
            </span>
          </div>
        </div>
      </div>

      {/* Safety tip */}
      <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4">
        <p className="text-xs font-bold text-amber-800 mb-1 flex items-center gap-1.5">
          <ShieldCheck size={13} /> Safety Tips
        </p>
        <ul className="text-xs text-amber-700 list-disc list-inside space-y-0.5">
          <li>Transfer via Telebirr / CBE and upload your screenshot proof on the order page</li>
          <li>Chat directly with the seller inside the order to confirm delivery details</li>
          <li>Inspect the item before marking the order as received</li>
        </ul>
      </div>

      {placeOrder.isError && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-3">
          <p className="text-sm text-red-600 font-semibold">
            {getApiError(placeOrder.error).message || 'Could not place order. Please try again.'}
          </p>
        </div>
      )}

      <Button
        size="xl"
        className="w-full bg-accent-500 hover:bg-accent-600 text-white"
        loading={isBusy}
        disabled={step === 'paying'}
        onClick={handlePlaceOrder}
      >
        {payMethod === 'chapa'
          ? '→ Place Order & Pay via Chapa'
          : payMethod === 'manual'
            ? '✓ Place Order & Upload Receipt'
            : '✓ Place Order (Cash on Delivery)'}
      </Button>

      <p className="text-xs text-center text-gray-400 pb-4">
        By placing this order you agree to Tsige Gebeya's Terms of Service.
      </p>
    </div>
  )
}
