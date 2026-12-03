import { useState, useEffect } from 'react'
import { useParams, Link, useSearchParams, useNavigate } from 'react-router-dom'
import {
  ArrowLeft, MapPin, Package, CreditCard, CheckCircle2,
  XCircle, Truck, Clock, AlertCircle, Star, MessageSquare,
  Upload, Eye, ShieldCheck,
} from 'lucide-react'
import {
  useOrder, useUpdateOrderStatus, useCancelOrder,
  useInitiatePayment, useVerifyPayment, useOrderReview,
  useUploadReceipt, useVerifyReceipt, useRejectReceipt,
  type OrderStatus,
} from '@/hooks/useOrders'
import { useMe } from '@/hooks/useAuth'
import { api, getApiError } from '@/lib/api'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { ReviewModal } from '@/components/orders/ReviewModal'
import { PageSpinner } from '@/components/ui/Spinner'
import { formatPrice, formatDate, getPrimaryImage, resolveMediaUrl } from '@/lib/utils'
import { cn } from '@/lib/utils'

const STATUS_CONFIG: Record<OrderStatus, { label: string; icon: React.ElementType; badgeVariant: string }> = {
  PENDING:    { label: 'Pending',    icon: Clock,        badgeVariant: 'yellow' },
  CONFIRMED:  { label: 'Confirmed',  icon: CheckCircle2, badgeVariant: 'blue'   },
  PROCESSING: { label: 'Processing', icon: Package,      badgeVariant: 'purple' },
  SHIPPED:    { label: 'Shipped',    icon: Truck,        badgeVariant: 'blue'   },
  DELIVERED:  { label: 'Delivered',  icon: CheckCircle2, badgeVariant: 'green'  },
  COMPLETED:  { label: 'Completed',  icon: CheckCircle2, badgeVariant: 'green'  },
  CANCELLED:  { label: 'Cancelled',  icon: XCircle,      badgeVariant: 'red'    },
  REFUNDED:   { label: 'Refunded',   icon: XCircle,      badgeVariant: 'gray'   },
  DISPUTED:   { label: 'Disputed',   icon: AlertCircle,  badgeVariant: 'orange' },
}

const STEPS: OrderStatus[] = ['PENDING', 'CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'COMPLETED']

function stepIndex(status: OrderStatus) {
  const i = STEPS.indexOf(status)
  return i === -1 ? -1 : i
}

export function OrderDetailPage() {
  const { id }       = useParams<{ id: string }>()
  const [sp]         = useSearchParams()
  const navigate     = useNavigate()
  const { data: me } = useMe()

  const [showReview, setShowReview]         = useState(false)
  const [txRefInput, setTxRefInput]         = useState('')
  const [receiptFile, setReceiptFile]       = useState<File | null>(null)
  const [previewOpen, setPreviewOpen]       = useState(false)
  const [rejectOpen, setRejectOpen]         = useState(false)
  const [rejectReason, setRejectReason]     = useState('')
  const [openingChat, setOpeningChat]       = useState(false)
  const [actionMsg, setActionMsg]           = useState<{ ok: boolean; text: string } | null>(null)

  const { data: order, isLoading } = useOrder(id ?? '')
  const { data: review }           = useOrderReview(id ?? '')
  const updateStatus    = useUpdateOrderStatus(id ?? '')
  const cancelOrder     = useCancelOrder(id ?? '')
  const initiatePayment = useInitiatePayment()
  const verifyPayment   = useVerifyPayment()
  const uploadReceipt   = useUploadReceipt(id ?? '')
  const verifyReceipt   = useVerifyReceipt(id ?? '')
  const rejectReceipt   = useRejectReceipt(id ?? '')

  // Handle Chapa return callback
  useEffect(() => {
    const isCallback = sp.get('payment') === 'callback'
    const txRef      = sp.get('trx_ref') ?? sp.get('tx_ref')
    if (isCallback && txRef) {
      verifyPayment.mutate(txRef)
    }
    if (sp.get('payment') === 'mock' && txRef) {
      verifyPayment.mutate(txRef)
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  if (isLoading || !order) return <PageSpinner />

  const isBuyer     = me?.id === order.buyer.id
  const isSeller    = me?.id === order.seller.id
  const otherUser   = isBuyer ? order.seller : order.buyer
  const cfg         = STATUS_CONFIG[order.status] ?? STATUS_CONFIG.PENDING
  const Icon        = cfg.icon
  const curStep     = stepIndex(order.status)
  const isCancelled = ['CANCELLED', 'REFUNDED', 'DISPUTED'].includes(order.status)
  const listingImg  = getPrimaryImage(order.listing.images as Array<{ url: string; thumbnailUrl?: string | null }>)

  const payment = order.payment
  const rawReceiptUrl = payment?.providerReference || payment?.checkoutUrl || null
  const receiptUrl = resolveMediaUrl(rawReceiptUrl) || null
  const hasReceipt = !!rawReceiptUrl && (
    rawReceiptUrl.startsWith('/uploads/') ||
    (rawReceiptUrl.startsWith('http') && payment?.provider === 'MANUAL')
  )
  const isPaid     = payment?.status === 'COMPLETED'
  const isRejected = payment?.status === 'FAILED'

  function handlePay() {
    initiatePayment.mutate(order!.id, {
      onSuccess: (data) => {
        if (data.checkoutUrl) window.location.href = data.checkoutUrl
      },
      onError: (err) => setActionMsg({ ok: false, text: getApiError(err).message }),
    })
  }

  async function handleUploadReceipt(e: React.FormEvent) {
    e.preventDefault()
    if (!receiptFile) return
    setActionMsg(null)
    try {
      await uploadReceipt.mutateAsync({
        file: receiptFile,
        transactionRef: txRefInput.trim() || undefined,
      })
      setReceiptFile(null)
      setTxRefInput('')
      setActionMsg({ ok: true, text: 'Payment screenshot uploaded and sent to the seller for verification.' })
    } catch (err) {
      setActionMsg({ ok: false, text: getApiError(err).message })
    }
  }

  async function handleVerifyReceipt() {
    setActionMsg(null)
    try {
      await verifyReceipt.mutateAsync()
      setActionMsg({ ok: true, text: 'Payment verified and order confirmed.' })
    } catch (err) {
      setActionMsg({ ok: false, text: getApiError(err).message })
    }
  }

  async function handleRejectReceipt(e: React.FormEvent) {
    e.preventDefault()
    setActionMsg(null)
    try {
      await rejectReceipt.mutateAsync(rejectReason.trim() || undefined)
      setRejectOpen(false)
      setRejectReason('')
      setActionMsg({ ok: true, text: 'Receipt rejected. Buyer has been notified to re-upload.' })
    } catch (err) {
      setActionMsg({ ok: false, text: getApiError(err).message })
    }
  }

  async function handleOpenChat() {
    if (openingChat || !order) return
    setOpeningChat(true)
    try {
      let convId = order.conversationId
      if (!convId) {
        const { data } = await api.post<{ data: { id: string } }>('/conversations', {
          recipientId: otherUser.id,
          listingId: order.listing.id,
          message: `Order #${order.id.slice(-6).toUpperCase()} discussion`,
        })
        convId = data.data.id
      }
      navigate(`/conversations/${convId}`)
    } catch (err) {
      setActionMsg({ ok: false, text: getApiError(err).message })
    } finally {
      setOpeningChat(false)
    }
  }

  const canReview = isBuyer && (order.status === 'DELIVERED' || order.status === 'COMPLETED') && !review

  return (
    <div className="space-y-5 max-w-3xl">
      {/* Back */}
      <Link to="/dashboard/orders" className="inline-flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-900 transition-colors">
        <ArrowLeft size={14} /> Back to Orders
      </Link>

      {/* Feedback banner */}
      {actionMsg && (
        <div className={cn(
          'rounded-xl px-4 py-3 text-sm font-medium border',
          actionMsg.ok ? 'bg-emerald-50 border-emerald-200 text-emerald-700' : 'bg-red-50 border-red-200 text-red-700',
        )}>
          {actionMsg.text}
        </div>
      )}

      {/* Header */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-card p-5">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <p className="text-xs text-gray-400 font-medium mb-1">Order #{order.id.slice(-6).toUpperCase()}</p>
            <h1 className="text-lg font-bold text-gray-900 leading-snug">{order.listing.title}</h1>
            <p className="text-xs text-gray-400 mt-1">
              {formatDate(order.createdAt)} · {isBuyer ? 'Seller' : 'Buyer'}: {otherUser.firstName} {otherUser.lastName}
            </p>
          </div>
          <Badge variant={cfg.badgeVariant as never} className="flex items-center gap-1 text-sm px-3 py-1">
            <Icon size={12} /> {cfg.label}
          </Badge>
        </div>

        {/* Progress timeline (not for cancelled/disputed) */}
        {!isCancelled && (
          <div className="mt-6">
            <div className="flex items-center justify-between relative">
              <div className="absolute top-3 left-0 right-0 h-0.5 bg-gray-200 z-0" />
              <div
                className="absolute top-3 left-0 h-0.5 bg-accent-500 z-0 transition-all duration-500"
                style={{ width: `${(Math.max(0, curStep) / (STEPS.length - 1)) * 100}%` }}
              />
              {STEPS.map((step, i) => {
                const done   = i < curStep
                const active = i === curStep
                return (
                  <div key={step} className="flex flex-col items-center gap-1.5 z-10">
                    <div className={cn(
                      'w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all',
                      done   ? 'bg-accent-500 border-accent-500' :
                      active ? 'bg-white border-accent-500 shadow-md' :
                               'bg-white border-gray-300',
                    )}>
                      {done && <CheckCircle2 size={12} className="text-white" />}
                      {active && <span className="w-2 h-2 rounded-full bg-accent-500" />}
                    </div>
                    <span className={cn(
                      'text-[10px] font-semibold whitespace-nowrap',
                      active ? 'text-accent-600' : done ? 'text-gray-500' : 'text-gray-300',
                    )}>
                      {STATUS_CONFIG[step].label}
                    </span>
                  </div>
                )
              })}
            </div>
          </div>
        )}
      </div>

      <div className="grid md:grid-cols-2 gap-5">
        {/* Listing info */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-card p-5">
          <h2 className="font-bold text-gray-900 text-sm mb-3 flex items-center gap-2">
            <Package size={14} className="text-accent-500" /> Item
          </h2>
          <Link to={`/listings/${order.listing.slug}`} className="flex items-center gap-3 hover:opacity-80 transition-opacity">
            <img src={listingImg} alt={order.listing.title}
              className="w-16 h-16 rounded-xl object-cover bg-gray-100 shrink-0" />
            <div>
              <p className="text-sm font-semibold text-gray-900 line-clamp-2">{order.listing.title}</p>
              <p className="text-lg font-extrabold text-gray-900 tabular-nums mt-1">
                {formatPrice(order.totalAmount, order.currency)}
              </p>
            </div>
          </Link>
          {order.notes && (
            <p className="mt-3 text-xs text-gray-500 bg-gray-50 rounded-xl p-3 border border-gray-100">
              <span className="font-semibold">Note: </span>{order.notes}
            </p>
          )}
        </div>

        {/* Payment & Screenshot Receipt Verification */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-card p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-gray-900 text-sm flex items-center gap-2">
              <CreditCard size={14} className="text-accent-500" /> Payment & Receipt
            </h2>
            <Badge variant={isPaid ? 'green' : isRejected ? 'red' : hasReceipt ? 'yellow' : 'gray'}>
              {isPaid ? 'Paid' : isRejected ? 'Rejected' : hasReceipt ? 'Under Review' : (payment?.status ?? 'Unpaid')}
            </Badge>
          </div>

          <div className="border-t border-b border-gray-100 py-2.5 flex justify-between items-center">
            <span className="text-sm text-gray-500">Total Amount</span>
            <span className="font-extrabold text-gray-900 tabular-nums">
              {formatPrice(order.totalAmount, order.currency)}
            </span>
          </div>

          {isPaid && (
            <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 flex items-center gap-2.5">
              <ShieldCheck size={18} className="text-emerald-600 shrink-0" />
              <div className="text-xs">
                <p className="font-bold text-emerald-800">Payment Verified & Confirmed</p>
                {payment?.verifiedAt && (
                  <p className="text-emerald-600">Verified on {formatDate(payment.verifiedAt)}</p>
                )}
              </div>
            </div>
          )}

          {hasReceipt && receiptUrl && (
            <div className="space-y-2">
              <p className="text-xs font-semibold text-gray-600 uppercase tracking-wide">
                Uploaded Payment Proof
              </p>
              <button
                type="button"
                onClick={() => setPreviewOpen(true)}
                className="relative group w-full h-40 rounded-xl overflow-hidden border border-gray-200 bg-gray-50"
              >
                <img src={receiptUrl} alt="Payment receipt" className="w-full h-full object-cover" />
                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white text-xs font-semibold gap-1.5">
                  <Eye size={14} /> View Full Screenshot
                </div>
              </button>
              {payment?.providerTransactionId && (
                <p className="text-xs text-gray-500">
                  Tx Ref: <strong className="text-gray-800">{payment.providerTransactionId}</strong>
                </p>
              )}
            </div>
          )}

          {isRejected && (
            <div className="bg-red-50 border border-red-200 rounded-xl p-3 text-xs text-red-700">
              <p className="font-bold">Receipt Could Not Be Verified</p>
              <p className="mt-0.5">{payment?.failureReason ?? 'Please upload a clearer payment screenshot.'}</p>
            </div>
          )}

          {/* Seller verification controls */}
          {isSeller && hasReceipt && !isPaid && (
            <div className="bg-gray-50 border border-gray-200 rounded-xl p-3 space-y-2.5">
              <p className="text-xs text-gray-600">
                Verify the receipt against your Telebirr / CBE account balance, then approve or reject:
              </p>
              <div className="flex gap-2">
                <Button
                  size="sm"
                  className="flex-1"
                  loading={verifyReceipt.isPending}
                  onClick={() => void handleVerifyReceipt()}
                >
                  <CheckCircle2 size={14} /> Verify & Confirm
                </Button>
                <Button
                  size="sm"
                  variant="danger"
                  onClick={() => setRejectOpen(true)}
                >
                  Reject
                </Button>
              </div>
            </div>
          )}

          {/* Buyer screenshot upload + Chapa payment */}
          {isBuyer && !isPaid && !isCancelled && (
            <div className="space-y-3">
              <form onSubmit={(e) => void handleUploadReceipt(e)} className="space-y-2.5 bg-gray-50 rounded-xl p-3 border border-gray-200">
                <p className="text-xs font-semibold text-gray-700">
                  Telebirr / CBE Bank Transfer Proof
                </p>
                {!hasReceipt && (
                  <p className="text-[11px] text-gray-500 leading-relaxed">
                    1. Transfer <strong>{formatPrice(order.totalAmount, order.currency)}</strong> via Telebirr or CBE Birr to seller ({order.seller.firstName}{order.seller.phone ? ` • ${order.seller.phone}` : ''}).<br />
                    2. Take a screenshot of your completed payment receipt.<br />
                    3. Upload the screenshot below so the seller can verify your order.
                  </p>
                )}
                <input
                  type="text"
                  value={txRefInput}
                  onChange={(e) => setTxRefInput(e.target.value)}
                  placeholder="Optional: Transaction ID / Ref #"
                  className="w-full rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs"
                />
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => setReceiptFile(e.target.files?.[0] ?? null)}
                  className="block w-full text-xs text-gray-600 file:mr-2 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-brand-50 file:text-brand-700 hover:file:bg-brand-100"
                />
                <Button
                  type="submit"
                  size="sm"
                  className="w-full"
                  disabled={!receiptFile}
                  loading={uploadReceipt.isPending}
                >
                  <Upload size={13} /> {hasReceipt ? 'Re-upload Payment Screenshot' : 'Upload Payment Screenshot'}
                </Button>
              </form>

              {['PENDING', 'CONFIRMED'].includes(order.status) && !hasReceipt && (
                <Button onClick={handlePay} loading={initiatePayment.isPending} variant="secondary" className="w-full" size="sm">
                  <CreditCard size={14} /> Or Pay Online via Chapa
                </Button>
              )}
            </div>
          )}

          {order.payment?.status === 'PENDING' && order.payment.checkoutUrl && order.payment.provider === 'CHAPA' && (
            <Button
              onClick={() => window.location.href = order.payment!.checkoutUrl!}
              className="w-full"
              size="sm"
            >
              Continue to Chapa →
            </Button>
          )}

          {verifyPayment.isPending && (
            <p className="text-xs text-center text-gray-400 animate-pulse">Verifying Chapa payment…</p>
          )}
        </div>
      </div>

      {/* Delivery address */}
      {order.deliveryAddress && (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-card p-5">
          <h2 className="font-bold text-gray-900 text-sm mb-3 flex items-center gap-2">
            <MapPin size={14} className="text-accent-500" /> Delivery Address
          </h2>
          <p className="text-sm text-gray-700 font-semibold">{order.deliveryAddress.recipientName}</p>
          <p className="text-sm text-gray-500">{order.deliveryAddress.phone}</p>
          <p className="text-sm text-gray-500">
            {order.deliveryAddress.addressLine1 || order.deliveryAddress.streetAddress || ''}
            {order.deliveryAddress.city ? `, ${order.deliveryAddress.city}` : ''}
            {order.deliveryAddress.location?.name ? ` (${order.deliveryAddress.location.name})` : ''}
          </p>
        </div>
      )}

      {/* Actions */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-card p-5">
        <h2 className="font-bold text-gray-900 text-sm mb-3">Actions</h2>
        <div className="flex flex-wrap gap-2">
          {/* Seller lifecycle actions */}
          {isSeller && order.status === 'PENDING' && (
            <Button
              onClick={() => updateStatus.mutate({ status: 'CONFIRMED' })}
              loading={updateStatus.isPending}
            >
              <CheckCircle2 size={14} /> Confirm Order
            </Button>
          )}
          {isSeller && (order.status === 'CONFIRMED' || order.status === 'PROCESSING') && (
            <Button
              onClick={() => updateStatus.mutate({ status: 'SHIPPED' })}
              loading={updateStatus.isPending}
            >
              <Truck size={14} /> Mark as Shipped
            </Button>
          )}
          {isSeller && order.status === 'SHIPPED' && (
            <Button
              onClick={() => updateStatus.mutate({ status: 'DELIVERED' })}
              loading={updateStatus.isPending}
            >
              <CheckCircle2 size={14} /> Mark as Delivered
            </Button>
          )}

          {/* Buyer: mark completed after delivery */}
          {isBuyer && order.status === 'DELIVERED' && (
            <Button
              onClick={() => updateStatus.mutate({ status: 'COMPLETED' })}
              loading={updateStatus.isPending}
            >
              <CheckCircle2 size={14} /> Mark Received
            </Button>
          )}

          {/* Cancel if pending */}
          {order.status === 'PENDING' && (
            <Button
              variant="danger"
              onClick={() => cancelOrder.mutate(isSeller ? 'Declined by seller' : 'Cancelled by buyer')}
              loading={cancelOrder.isPending}
            >
              <XCircle size={14} /> {isSeller ? 'Decline Order' : 'Cancel Order'}
            </Button>
          )}

          {/* Direct Chat with Seller / Buyer */}
          <Button variant="secondary" onClick={() => void handleOpenChat()} loading={openingChat}>
            <MessageSquare size={14} /> Chat with {isBuyer ? 'Seller' : 'Buyer'} ({otherUser.firstName})
          </Button>

          {/* Leave review */}
          {canReview && (
            <Button variant="secondary" onClick={() => setShowReview(true)}>
              <Star size={14} /> Leave a Review
            </Button>
          )}

          {review && (
            <div className="flex items-center gap-2 text-sm text-emerald-600 font-semibold bg-emerald-50 rounded-xl px-3 py-2 border border-emerald-100">
              <CheckCircle2 size={14} />
              Review submitted · {review.rating}/5 stars
            </div>
          )}

          {order.status === 'CANCELLED' && order.cancellationReason && (
            <p className="text-xs text-red-500 bg-red-50 rounded-xl px-3 py-2 border border-red-100 w-full">
              Reason: {order.cancellationReason}
            </p>
          )}
        </div>
      </div>

      {/* Review modal */}
      {showReview && order.listing && (
        <ReviewModal
          orderId={order.id}
          listing={order.listing}
          sellerId={order.seller.id}
          onClose={() => setShowReview(false)}
        />
      )}

      {/* Fullscreen Receipt Preview */}
      {previewOpen && receiptUrl && (
        <div
          className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4"
          onClick={() => setPreviewOpen(false)}
        >
          <div className="max-w-2xl w-full relative" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              onClick={() => setPreviewOpen(false)}
              className="absolute -top-10 right-0 text-white text-sm font-semibold hover:underline"
            >
              Close ✕
            </button>
            <img src={receiptUrl} alt="Full payment receipt" className="w-full max-h-[80vh] object-contain rounded-xl bg-white" />
          </div>
        </div>
      )}

      {/* Reject Receipt Modal */}
      {rejectOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form onSubmit={(e) => void handleRejectReceipt(e)} className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl space-y-4">
            <h3 className="text-base font-bold text-gray-900">Reject Payment Receipt</h3>
            <p className="text-xs text-gray-500">Tell the buyer why the screenshot could not be verified:</p>
            <textarea
              rows={3}
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="e.g. Wrong amount or blurry transaction ID…"
              className="w-full rounded-xl border border-gray-200 p-2.5 text-sm"
            />
            <div className="flex justify-end gap-2">
              <Button type="button" variant="ghost" onClick={() => setRejectOpen(false)}>Cancel</Button>
              <Button type="submit" variant="danger" loading={rejectReceipt.isPending}>Reject Receipt</Button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}
