import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ShoppingBag, Clock, CheckCircle2, XCircle, Truck, Package, AlertCircle,
} from 'lucide-react'
import { useOrders, type OrderStatus } from '@/hooks/useOrders'
import { Badge } from '@/components/ui/Badge'
import { EmptyState } from '@/components/ui/EmptyState'
import { PageSpinner } from '@/components/ui/Spinner'
import { Pagination } from '@/components/ui/Pagination'
import { formatPrice, timeAgo, getPrimaryImage } from '@/lib/utils'
import { cn } from '@/lib/utils'

// ── Status helpers ────────────────────────────────────────────

const ORDER_STATUS_CONFIG: Record<OrderStatus, {
  label: string; icon: React.ElementType; color: string; badgeVariant: string
}> = {
  PENDING:    { label: 'Pending',    icon: Clock,         color: 'text-amber-500',  badgeVariant: 'yellow' },
  CONFIRMED:  { label: 'Confirmed',  icon: CheckCircle2,  color: 'text-blue-500',   badgeVariant: 'blue'   },
  PROCESSING: { label: 'Processing', icon: Package,       color: 'text-purple-500', badgeVariant: 'purple' },
  SHIPPED:    { label: 'Shipped',    icon: Truck,         color: 'text-indigo-500', badgeVariant: 'blue'   },
  DELIVERED:  { label: 'Delivered',  icon: CheckCircle2,  color: 'text-emerald-500',badgeVariant: 'green'  },
  COMPLETED:  { label: 'Completed',  icon: CheckCircle2,  color: 'text-emerald-600',badgeVariant: 'green'  },
  CANCELLED:  { label: 'Cancelled',  icon: XCircle,       color: 'text-red-500',    badgeVariant: 'red'    },
  REFUNDED:   { label: 'Refunded',   icon: XCircle,       color: 'text-gray-500',   badgeVariant: 'gray'   },
  DISPUTED:   { label: 'Disputed',   icon: AlertCircle,   color: 'text-orange-500', badgeVariant: 'orange' },
}

const TABS: Array<{ label: string; value: '' | OrderStatus }> = [
  { label: 'All',       value: '' },
  { label: 'Pending',   value: 'PENDING' },
  { label: 'Active',    value: 'CONFIRMED' },
  { label: 'Completed', value: 'COMPLETED' },
  { label: 'Cancelled', value: 'CANCELLED' },
]

type TabRole = 'buyer' | 'seller'

export function OrdersPage() {
  const [role, setRole]     = useState<TabRole>('buyer')
  const [status, setStatus] = useState<'' | OrderStatus>('')
  const [page, setPage]     = useState(1)

  const { data, isLoading } = useOrders({
    role,
    status: status || undefined,
    page,
  })

  if (isLoading) return <PageSpinner />

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <h1 className="text-xl font-bold text-gray-900 flex items-center gap-2">
          <ShoppingBag size={20} className="text-accent-500" /> Orders
        </h1>
        {/* Buyer / Seller toggle */}
        <div className="flex items-center bg-gray-100 rounded-xl p-1 gap-1">
          {(['buyer', 'seller'] as TabRole[]).map((r) => (
            <button
              key={r}
              onClick={() => { setRole(r); setPage(1) }}
              className={cn(
                'px-4 py-1.5 text-sm font-medium rounded-lg capitalize transition-colors',
                role === r ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-900',
              )}
            >
              {r === 'buyer' ? 'My Purchases' : 'My Sales'}
            </button>
          ))}
        </div>
      </div>

      {/* Status tabs */}
      <div className="flex gap-1 bg-gray-100 rounded-xl p-1 w-fit overflow-x-auto">
        {TABS.map(({ label, value }) => (
          <button
            key={value}
            onClick={() => { setStatus(value); setPage(1) }}
            className={cn(
              'px-3 py-1.5 text-sm font-medium rounded-lg whitespace-nowrap transition-colors',
              status === value
                ? 'bg-white text-gray-900 shadow-sm'
                : 'text-gray-500 hover:text-gray-900',
            )}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Orders list */}
      {!data || data.data.length === 0 ? (
        <EmptyState
          icon={ShoppingBag}
          title="No orders found"
          description={role === 'buyer' ? 'Browse listings to make your first purchase.' : 'Orders will appear here when buyers purchase your listings.'}
          action={role === 'buyer' ? { label: 'Browse Listings', onClick: () => window.location.href = '/search' } : undefined}
        />
      ) : (
        <div className="space-y-3">
          {data.data.map((order) => {
            const cfg = ORDER_STATUS_CONFIG[order.status]
            const StatusIcon = cfg.icon
            const listingImg = getPrimaryImage(order.listing.images as Array<{ url: string; thumbnailUrl?: string | null }>)
            const other = role === 'buyer' ? order.seller : order.buyer

            return (
              <Link
                key={order.id}
                to={`/dashboard/orders/${order.id}`}
                className="block bg-white rounded-2xl border border-gray-100 shadow-sm hover:shadow-md hover:-translate-y-px transition-all p-4"
              >
                <div className="flex gap-4 items-center">
                  {/* Listing image */}
                  <img
                    src={listingImg}
                    alt={order.listing.title}
                    className="w-20 h-20 rounded-xl object-cover bg-gray-100 shrink-0"
                  />

                  {/* Info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2 flex-wrap">
                      <div>
                        <p className="font-semibold text-gray-900 text-sm leading-snug line-clamp-1">
                          {order.listing.title}
                        </p>
                        <p className="text-xs text-gray-400 mt-0.5">
                          {role === 'buyer' ? 'Seller' : 'Buyer'}: {other.firstName} {other.lastName}
                        </p>
                      </div>
                      {/* Status badge */}
                      <Badge variant={cfg.badgeVariant as never} className="shrink-0 flex items-center gap-1">
                        <StatusIcon size={10} />
                        {cfg.label}
                      </Badge>
                    </div>

                    <div className="flex items-center justify-between mt-2 flex-wrap gap-2">
                      <p className="text-lg font-extrabold text-gray-900 tabular-nums">
                        {formatPrice(order.totalAmount, order.currency)}
                      </p>
                      <p className="text-xs text-gray-400">{timeAgo(order.createdAt)}</p>
                    </div>

                    {/* Payment indicator */}
                    {order.payment && (
                      <div className="mt-2 flex items-center gap-1.5">
                        <span className={cn(
                          'inline-block w-2 h-2 rounded-full',
                          order.payment.status === 'COMPLETED' ? 'bg-emerald-400' :
                          order.payment.status === 'FAILED'    ? 'bg-red-400' :
                          'bg-amber-400',
                        )} />
                        <span className="text-xs text-gray-500">
                          Payment: {order.payment.status.charAt(0) + order.payment.status.slice(1).toLowerCase()}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              </Link>
            )
          })}

          <Pagination
            page={page}
            totalPages={data.pagination.totalPages}
            onPageChange={setPage}
          />
        </div>
      )}
    </div>
  )
}
