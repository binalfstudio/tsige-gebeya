// =============================================================
// Shared TypeScript Types
// Used by web, mobile, admin, and API.
// Keep this file free of runtime dependencies —
// pure TypeScript interfaces and type aliases only.
// =============================================================

// ── Re-export Prisma enums for use in frontend clients ────────
// Clients import from here rather than depending on @prisma/client

export type UserRole =
  | 'BUYER'
  | 'SELLER'
  | 'ADMIN'
  | 'SUPER_ADMIN'
  | 'MODERATOR'
  | 'SUPPORT'

export type AccountStatus =
  | 'ACTIVE'
  | 'SUSPENDED'
  | 'BANNED'
  | 'PENDING_VERIFICATION'
  | 'DEACTIVATED'

export type ListingStatus =
  | 'DRAFT'
  | 'PENDING_REVIEW'
  | 'ACTIVE'
  | 'SOLD'
  | 'EXPIRED'
  | 'REJECTED'
  | 'DELETED'

export type ListingCondition = 'NEW' | 'LIKE_NEW' | 'GOOD' | 'FAIR' | 'FOR_PARTS'

export type OrderStatus =
  | 'PENDING'
  | 'CONFIRMED'
  | 'PROCESSING'
  | 'SHIPPED'
  | 'DELIVERED'
  | 'COMPLETED'
  | 'CANCELLED'
  | 'REFUNDED'
  | 'DISPUTED'

export type PaymentStatus =
  | 'PENDING'
  | 'PROCESSING'
  | 'COMPLETED'
  | 'FAILED'
  | 'REFUNDED'
  | 'CANCELLED'

export type PaymentProvider = 'CHAPA' | 'TELEBIRR' | 'STRIPE' | 'MANUAL'

export type NotificationType =
  | 'MESSAGE_RECEIVED'
  | 'ORDER_CREATED'
  | 'ORDER_STATUS_CHANGED'
  | 'PAYMENT_RECEIVED'
  | 'LISTING_APPROVED'
  | 'LISTING_REJECTED'
  | 'LISTING_EXPIRED'
  | 'REVIEW_RECEIVED'
  | 'REPORT_ACTION_TAKEN'
  | 'PROMOTION_EXPIRING'
  | 'SYSTEM'

export type ReportReason =
  | 'PROHIBITED_ITEM'
  | 'SPAM'
  | 'DUPLICATE'
  | 'FRAUDULENT'
  | 'INAPPROPRIATE_CONTENT'
  | 'WRONG_CATEGORY'
  | 'OTHER'

export type LocationLevel = 'REGION' | 'CITY' | 'SUB_CITY' | 'WOREDA'

export type AttributeType =
  | 'TEXT'
  | 'NUMBER'
  | 'BOOLEAN'
  | 'SELECT'
  | 'MULTI_SELECT'
  | 'DATE'

export type CurrencyCode = 'ETB' | 'USD'

export type Language = 'en' | 'am'

// ── API response envelope ─────────────────────────────────────

export interface ApiMeta {
  requestId: string
  timestamp: string
}

export interface ApiSuccess<T> {
  success: true
  data: T
  meta: ApiMeta
}

export interface ApiPaginated<T> {
  success: true
  data: T[]
  pagination: {
    page: number
    limit: number
    total: number
    totalPages: number
    hasNextPage: boolean
    hasPreviousPage: boolean
  }
  meta: ApiMeta
}

export interface ApiError {
  success: false
  error: {
    code: string
    message: string
    details?: unknown
  }
  meta: ApiMeta
}

export type ApiResponse<T> = ApiSuccess<T> | ApiError
export type ApiListResponse<T> = ApiPaginated<T> | ApiError

// ── User ──────────────────────────────────────────────────────

export interface UserProfile {
  id: string
  email: string | null
  phone: string | null
  firstName: string
  lastName: string
  avatarUrl: string | null
  preferredLanguage: Language
  status: AccountStatus
  emailVerified: boolean
  phoneVerified: boolean
  roles: UserRole[]
  createdAt: string
}

// ── Seller ────────────────────────────────────────────────────

export interface SellerProfile {
  id: string
  userId: string
  businessName: string
  businessNameAm: string | null
  description: string | null
  descriptionAm: string | null
  logoUrl: string | null
  bannerUrl: string | null
  rating: number
  totalReviews: number
  totalListings: number
  totalSales: number
  isVerified: boolean
  locationId: string | null
  websiteUrl: string | null
  socialLinks: Record<string, string> | null
  createdAt: string
}

// ── Location ──────────────────────────────────────────────────

export interface Location {
  id: string
  name: string
  nameAm: string | null
  level: LocationLevel
  parentId: string | null
  slug: string
  latitude: number | null
  longitude: number | null
  isActive: boolean
  children?: Location[]
}

// ── Category ──────────────────────────────────────────────────

export interface Category {
  id: string
  name: string
  nameAm: string | null
  description: string | null
  descriptionAm: string | null
  slug: string
  parentId: string | null
  iconUrl: string | null
  imageUrl: string | null
  sortOrder: number
  isActive: boolean
  children?: Category[]
  attributes?: CategoryAttribute[]
}

export interface CategoryAttribute {
  id: string
  categoryId: string
  name: string
  nameAm: string | null
  key: string
  type: AttributeType
  options: string[] | null
  unit: string | null
  isRequired: boolean
  isFilterable: boolean
  sortOrder: number
}

// ── Listing ───────────────────────────────────────────────────

export interface ListingImage {
  id: string
  url: string
  thumbnailUrl: string | null
  width: number | null
  height: number | null
  isPrimary: boolean
  sortOrder: number
}

export interface ListingAttribute {
  id: string
  key: string
  label: string
  value: string
  unit: string | null
}

export interface Listing {
  id: string
  sellerId: string
  categoryId: string
  locationId: string
  title: string
  titleAm: string | null
  description: string
  descriptionAm: string | null
  price: number
  currency: CurrencyCode
  isNegotiable: boolean
  condition: ListingCondition
  status: ListingStatus
  slug: string
  tags: string[]
  views: number
  favoritesCount: number
  latitude: number | null
  longitude: number | null
  publishedAt: string | null
  expiresAt: string | null
  featuredUntil: string | null
  aiGenerated: boolean
  createdAt: string
  updatedAt: string
  // Populated relations (optional — depends on endpoint)
  images?: ListingImage[]
  attributes?: ListingAttribute[]
  category?: Pick<Category, 'id' | 'name' | 'nameAm' | 'slug'>
  location?: Pick<Location, 'id' | 'name' | 'nameAm' | 'slug'>
  seller?: Pick<SellerProfile, 'id' | 'businessName' | 'logoUrl' | 'isVerified' | 'rating'>
  isFavorited?: boolean
}

// ── Order ─────────────────────────────────────────────────────

export interface Order {
  id: string
  buyerId: string
  sellerId: string
  listingId: string
  status: OrderStatus
  totalAmount: number
  currency: CurrencyCode
  deliveryAddressId: string | null
  notes: string | null
  completedAt: string | null
  cancelledAt: string | null
  cancellationReason: string | null
  createdAt: string
  updatedAt: string
  listing?: Pick<Listing, 'id' | 'title' | 'images'>
}

// ── Conversation & Message ────────────────────────────────────

export interface ConversationParticipant {
  userId: string
  firstName: string
  lastName: string
  avatarUrl: string | null
  unreadCount: number
}

export interface Conversation {
  id: string
  listingId: string | null
  lastMessageAt: string | null
  createdAt: string
  participants: ConversationParticipant[]
  lastMessage?: Pick<Message, 'content' | 'createdAt' | 'senderId'>
  listing?: Pick<Listing, 'id' | 'title' | 'images'>
}

export interface Message {
  id: string
  conversationId: string
  senderId: string
  content: string
  status: 'SENT' | 'DELIVERED' | 'READ' | 'DELETED'
  isDeleted: boolean
  createdAt: string
}

// ── Notification ──────────────────────────────────────────────

export interface Notification {
  id: string
  userId: string
  type: NotificationType
  title: string
  body: string
  data: Record<string, string> | null
  isRead: boolean
  createdAt: string
}

// ── Review ────────────────────────────────────────────────────

export interface Review {
  id: string
  reviewerId: string
  sellerId: string
  listingId: string | null
  orderId: string | null
  rating: number
  title: string | null
  content: string | null
  isVerifiedPurchase: boolean
  createdAt: string
  reviewer?: Pick<UserProfile, 'id' | 'firstName' | 'lastName' | 'avatarUrl'>
}

// ── Search params ─────────────────────────────────────────────

export interface ListingSearchParams {
  q?: string
  categoryId?: string
  locationId?: string
  minPrice?: number
  maxPrice?: number
  condition?: ListingCondition
  sortBy?: 'price' | 'createdAt' | 'publishedAt' | 'views'
  sortOrder?: 'asc' | 'desc'
  page?: number
  limit?: number
}

// ── Auth ──────────────────────────────────────────────────────

export interface AuthTokens {
  accessToken: string
  refreshToken: string
}

export interface AuthResponse {
  tokens: AuthTokens
  user: UserProfile
}

// ── Address ───────────────────────────────────────────────────

export interface Address {
  id: string
  userId: string
  label: string
  recipientName: string
  phone: string
  locationId: string
  streetAddress: string
  latitude: number | null
  longitude: number | null
  isDefault: boolean
  location?: Pick<Location, 'id' | 'name' | 'nameAm'>
}

// ── Promotion ─────────────────────────────────────────────────

export interface PromotionPackage {
  id: string
  name: string
  nameAm: string | null
  type: 'FEATURED' | 'TOP_LISTING' | 'SPONSORED' | 'URGENT'
  durationDays: number
  price: number
  description: string | null
}
