import { OrderStatus } from '@prisma/client'

export interface CreateOrderInput {
  listingId: string
  deliveryAddressId?: string
  notes?: string
}

export interface UpdateOrderStatusInput {
  status: OrderStatus
  reason?: string
}

export interface OrderQueryParams {
  page?: number
  limit?: number
  status?: OrderStatus
  role?: 'buyer' | 'seller'
}

// Valid status transitions
export const ORDER_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  PENDING:    ['CONFIRMED', 'CANCELLED'],
  CONFIRMED:  ['PROCESSING', 'CANCELLED'],
  PROCESSING: ['SHIPPED', 'CANCELLED'],
  SHIPPED:    ['DELIVERED'],
  DELIVERED:  ['COMPLETED', 'DISPUTED'],
  COMPLETED:  ['DISPUTED'],
  CANCELLED:  [],
  REFUNDED:   [],
  DISPUTED:   ['COMPLETED', 'REFUNDED', 'CANCELLED'],
}
