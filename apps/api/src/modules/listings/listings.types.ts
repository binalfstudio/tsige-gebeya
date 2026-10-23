// =============================================================
// Listings Module Types
// =============================================================

import { ListingCondition, ListingStatus, CurrencyCode } from '@prisma/client'

export interface CreateListingInput {
  categoryId: string
  locationId: string
  title: string
  titleAm?: string
  description: string
  descriptionAm?: string
  price: number
  currency?: CurrencyCode
  isNegotiable?: boolean
  condition: ListingCondition
  tags?: string[]
  latitude?: number
  longitude?: number
  attributes?: Array<{ categoryAttributeId: string; value: string }>
}

export type UpdateListingInput = Partial<CreateListingInput>

export interface ListingQueryParams {
  page?: number
  limit?: number
  sortBy?: 'price' | 'createdAt' | 'publishedAt' | 'views'
  sortOrder?: 'asc' | 'desc'
  categoryId?: string
  locationId?: string
  minPrice?: number
  maxPrice?: number
  condition?: ListingCondition
  status?: ListingStatus
  sellerId?: string
  featured?: boolean
}
