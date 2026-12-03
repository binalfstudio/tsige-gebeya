import { useState } from 'react'
import { X, Star } from 'lucide-react'
import { useCreateReview } from '@/hooks/useOrders'
import { Button } from '@/components/ui/Button'
import { cn } from '@/lib/utils'

interface Props {
  orderId: string
  listing: { id: string; title: string; slug: string }
  sellerId: string
  onClose: () => void
}

export function ReviewModal({ orderId, listing, sellerId, onClose }: Props) {
  const [rating,  setRating]  = useState(0)
  const [hover,   setHover]   = useState(0)
  const [title,   setTitle]   = useState('')
  const [content, setContent] = useState('')

  const createReview = useCreateReview()

  function handleSubmit() {
    if (rating === 0) return
    createReview.mutate(
      { orderId, sellerId, listingId: listing.id, rating, title: title || undefined, content: content || undefined },
      { onSuccess: onClose },
    )
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />

      {/* Modal */}
      <div className="relative bg-white rounded-3xl shadow-2xl w-full max-w-md p-6 animate-in fade-in zoom-in-95 duration-200">
        {/* Close */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 w-8 h-8 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center transition-colors"
        >
          <X size={14} />
        </button>

        <h2 className="text-lg font-extrabold text-gray-900 mb-1">Leave a Review</h2>
        <p className="text-sm text-gray-500 mb-5 truncate">For: {listing.title}</p>

        {/* Star picker */}
        <div className="mb-5">
          <p className="text-sm font-semibold text-gray-700 mb-2">Your Rating <span className="text-red-500">*</span></p>
          <div className="flex items-center gap-2">
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                key={star}
                type="button"
                onClick={() => setRating(star)}
                onMouseEnter={() => setHover(star)}
                onMouseLeave={() => setHover(0)}
                className="transition-transform hover:scale-110"
                aria-label={`${star} star`}
              >
                <Star
                  size={32}
                  className={cn(
                    'transition-colors',
                    star <= (hover || rating)
                      ? 'text-amber-400 fill-amber-400'
                      : 'text-gray-200',
                  )}
                />
              </button>
            ))}
            {rating > 0 && (
              <span className="text-sm font-semibold text-gray-500 ml-1">
                {['', 'Poor', 'Fair', 'Good', 'Great', 'Excellent'][rating]}
              </span>
            )}
          </div>
        </div>

        {/* Title */}
        <div className="mb-3">
          <label className="block text-sm font-semibold text-gray-700 mb-1.5">Title (optional)</label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Summarise your experience"
            maxLength={120}
            className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-accent-400 focus:border-transparent"
          />
        </div>

        {/* Content */}
        <div className="mb-5">
          <label className="block text-sm font-semibold text-gray-700 mb-1.5">Review (optional)</label>
          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Describe the item condition, seller communication, etc."
            rows={4}
            maxLength={2000}
            className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-accent-400 focus:border-transparent resize-none"
          />
          <p className="text-xs text-gray-400 text-right mt-1">{content.length}/2000</p>
        </div>

        {/* Actions */}
        <div className="flex gap-2">
          <Button variant="secondary" className="flex-1" onClick={onClose}>Cancel</Button>
          <Button
            className="flex-1"
            disabled={rating === 0}
            loading={createReview.isPending}
            onClick={handleSubmit}
          >
            Submit Review
          </Button>
        </div>

        {createReview.isError && (
          <p className="mt-2 text-xs text-red-500 text-center">
            Failed to submit. Please try again.
          </p>
        )}
      </div>
    </div>
  )
}
