// =============================================================
// Shared Zod Validation Schemas
// Reused by the API (server-side) and web/mobile (client-side).
// Import from '@ethiopian-marketplace/validation' in all apps.
// =============================================================

import { z } from 'zod'

// ── Primitives ────────────────────────────────────────────────

/**
 * Ethiopian phone number in E.164 format: +251XXXXXXXXX
 */
export const ethiopianPhoneSchema = z
  .string()
  .regex(/^\+251[79]\d{8}$/, 'Phone number must be a valid Ethiopian number (+251...)')

/**
 * Strong password: minimum 8 chars, at least one letter and one number
 */
export const passwordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .max(128, 'Password must be at most 128 characters')
  .regex(/[a-zA-Z]/, 'Password must contain at least one letter')
  .regex(/[0-9]/, 'Password must contain at least one number')

/**
 * Positive integer page number
 */
export const pageSchema = z.coerce
  .number()
  .int()
  .min(1)
  .default(1)

/**
 * Pagination limit — capped at 100
 */
export const limitSchema = z.coerce
  .number()
  .int()
  .min(1)
  .max(100)
  .default(20)

/**
 * cuid string (Prisma default primary key)
 */
export const cuidSchema = z.string().cuid()

// ── Auth schemas ──────────────────────────────────────────────

export const RegisterSchema = z
  .object({
    email: z.string().email('Invalid email address').toLowerCase().optional(),
    phone: ethiopianPhoneSchema.optional(),
    password: passwordSchema,
    firstName: z
      .string()
      .min(1, 'First name is required')
      .max(50, 'First name is too long')
      .trim(),
    lastName: z
      .string()
      .min(1, 'Last name is required')
      .max(50, 'Last name is too long')
      .trim(),
    preferredLanguage: z.enum(['en', 'am']).default('en'),
    role: z.enum(['BUYER', 'SELLER']).default('BUYER'),
    businessName: z.string().max(120, 'Store name is too long').trim().optional(),
  })
  .refine((data) => data.email || data.phone, {
    message: 'Either email or phone number is required',
    path: ['email'],
  })

export type RegisterInput = z.infer<typeof RegisterSchema>

export const LoginSchema = z.object({
  identifier: z
    .string()
    .min(1, 'Email or phone is required'),
  password: z.string().min(1, 'Password is required'),
})

export type LoginInput = z.infer<typeof LoginSchema>

export const RefreshTokenSchema = z.object({
  refreshToken: z.string().min(1, 'Refresh token is required'),
})

export const VerifyEmailSchema = z.object({
  code: z
    .string()
    .length(6, 'Verification code must be 6 digits')
    .regex(/^\d{6}$/, 'Verification code must be numeric'),
})

export const ForgotPasswordSchema = z.object({
  identifier: z.string().min(1, 'Email or phone is required'),
})

export const ResetPasswordSchema = z.object({
  token: z.string().min(1, 'Reset token is required'),
  password: passwordSchema,
  confirmPassword: z.string(),
}).refine((data) => data.password === data.confirmPassword, {
  message: 'Passwords do not match',
  path: ['confirmPassword'],
})

// ── User / Profile schemas ────────────────────────────────────

export const UpdateProfileSchema = z.object({
  firstName: z.string().min(1).max(50).trim().optional(),
  lastName: z.string().min(1).max(50).trim().optional(),
  avatarUrl: z.string().url().optional().nullable(),
  preferredLanguage: z.enum(['en', 'am']).optional(),
})

export type UpdateProfileInput = z.infer<typeof UpdateProfileSchema>

// ── Address schemas ───────────────────────────────────────────
// Two accepted formats:
//   1. Relational  (web)    — locationId + streetAddress
//   2. Flat        (mobile) — addressLine1 + city + region
// Both are accepted; the API stores whichever fields are provided.

const AddressBaseSchema = z.object({
  label:         z.string().min(1).max(50).trim(),
  recipientName: z.string().min(1).max(100).trim(),
  phone:         z.string().min(1).max(30).trim(),
  isDefault:     z.boolean().default(false),
})

const RelationalAddressSchema = AddressBaseSchema.extend({
  // Web / relational form
  locationId:    cuidSchema,
  streetAddress: z.string().min(1).max(500).trim(),
  latitude:      z.number().min(-90).max(90).optional(),
  longitude:     z.number().min(-180).max(180).optional(),
  // Flat fields optional when using relational form
  addressLine1:  z.string().max(300).trim().optional(),
  addressLine2:  z.string().max(300).trim().optional(),
  city:          z.string().max(100).trim().optional(),
  region:        z.string().max(100).trim().optional(),
  country:       z.string().max(100).trim().optional(),
})

const FlatAddressSchema = AddressBaseSchema.extend({
  // Mobile / flat form
  addressLine1:  z.string().min(1).max(300).trim(),
  addressLine2:  z.string().max(300).trim().optional(),
  city:          z.string().min(1).max(100).trim(),
  region:        z.string().min(1).max(100).trim(),
  country:       z.string().max(100).trim().optional(),
  // Relational fields optional when using flat form
  locationId:    cuidSchema.optional(),
  streetAddress: z.string().max(500).trim().optional(),
  latitude:      z.number().min(-90).max(90).optional(),
  longitude:     z.number().min(-180).max(180).optional(),
})

// Accept either format — union validated on the API side
export const CreateAddressSchema = z.union([
  RelationalAddressSchema,
  FlatAddressSchema,
])

export type CreateAddressInput = z.infer<typeof CreateAddressSchema>

// Partial version for PATCH — each field individually optional
export const UpdateAddressSchema = z.object({
  label:         z.string().min(1).max(50).trim().optional(),
  recipientName: z.string().min(1).max(100).trim().optional(),
  phone:         z.string().min(1).max(30).trim().optional(),
  isDefault:     z.boolean().optional(),
  // Relational (web)
  locationId:    cuidSchema.optional(),
  streetAddress: z.string().max(500).trim().optional(),
  latitude:      z.number().min(-90).max(90).optional(),
  longitude:     z.number().min(-180).max(180).optional(),
  // Flat (mobile)
  addressLine1:  z.string().max(300).trim().optional(),
  addressLine2:  z.string().max(300).trim().optional(),
  city:          z.string().max(100).trim().optional(),
  region:        z.string().max(100).trim().optional(),
  country:       z.string().max(100).trim().optional(),
})

export type UpdateAddressInput = z.infer<typeof UpdateAddressSchema>

// ── Seller schemas ────────────────────────────────────────────

export const CreateSellerProfileSchema = z.object({
  businessName: z
    .string()
    .min(2, 'Business name must be at least 2 characters')
    .max(100)
    .trim(),
  businessNameAm: z.string().max(100).trim().optional(),
  description: z.string().max(2000).trim().optional(),
  descriptionAm: z.string().max(2000).trim().optional(),
  locationId: cuidSchema.optional(),
  websiteUrl: z.string().url('Invalid website URL').optional().nullable(),
  socialLinks: z
    .object({
      telegram: z.string().optional(),
      instagram: z.string().optional(),
      facebook: z.string().optional(),
      tiktok: z.string().optional(),
    })
    .optional(),
})

export type CreateSellerProfileInput = z.infer<typeof CreateSellerProfileSchema>

export const UpdateSellerProfileSchema = CreateSellerProfileSchema.partial()
export type UpdateSellerProfileInput = z.infer<typeof UpdateSellerProfileSchema>

// ── Listing schemas ───────────────────────────────────────────

export const CreateListingSchema = z.object({
  categoryId: cuidSchema,
  locationId: cuidSchema,
  title: z
    .string()
    .min(5, 'Title must be at least 5 characters')
    .max(150, 'Title is too long')
    .trim(),
  titleAm: z.string().max(150).trim().optional(),
  description: z
    .string()
    .min(20, 'Description must be at least 20 characters')
    .max(5000, 'Description is too long')
    .trim(),
  descriptionAm: z.string().max(5000).trim().optional(),
  price: z
    .number()
    .positive('Price must be greater than 0')
    .max(100_000_000, 'Price is unrealistically high'),
  currency: z.enum(['ETB', 'USD']).default('ETB'),
  isNegotiable: z.boolean().default(false),
  condition: z.enum(['NEW', 'LIKE_NEW', 'GOOD', 'FAIR', 'FOR_PARTS']),
  tags: z.array(z.string().max(30)).max(10).default([]),
  latitude: z.number().min(-90).max(90).optional(),
  longitude: z.number().min(-180).max(180).optional(),
  // Category-specific attributes
  attributes: z
    .array(
      z.object({
        categoryAttributeId: cuidSchema,
        value: z.string().max(500),
      }),
    )
    .default([]),
})

export type CreateListingInput = z.infer<typeof CreateListingSchema>

export const UpdateListingSchema = CreateListingSchema.partial()
export type UpdateListingInput = z.infer<typeof UpdateListingSchema>

// ── Search / filter schemas ───────────────────────────────────

export const ListingQuerySchema = z.object({
  q: z.string().max(200).optional(),
  categoryId: cuidSchema.optional(),
  locationId: cuidSchema.optional(),
  minPrice: z.coerce.number().min(0).optional(),
  maxPrice: z.coerce.number().min(0).optional(),
  condition: z
    .enum(['NEW', 'LIKE_NEW', 'GOOD', 'FAIR', 'FOR_PARTS'])
    .optional(),
  sortBy: z
    .enum(['price', 'createdAt', 'publishedAt', 'views'])
    .default('publishedAt'),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
  page: pageSchema,
  limit: limitSchema,
})

export type ListingQueryInput = z.infer<typeof ListingQuerySchema>

// ── Order schemas ─────────────────────────────────────────────

export const CreateOrderSchema = z.object({
  listingId: cuidSchema,
  deliveryAddressId: cuidSchema.optional(),
  notes: z.string().max(500).trim().optional(),
})

export type CreateOrderInput = z.infer<typeof CreateOrderSchema>

// ── Review schemas ────────────────────────────────────────────

export const CreateReviewSchema = z.object({
  sellerId: cuidSchema,
  listingId: cuidSchema.optional(),
  orderId: cuidSchema.optional(),
  rating: z.number().int().min(1, 'Rating must be at least 1').max(5, 'Rating cannot exceed 5'),
  title: z.string().max(100).trim().optional(),
  content: z.string().max(2000).trim().optional(),
})

export type CreateReviewInput = z.infer<typeof CreateReviewSchema>

// ── Report schemas ────────────────────────────────────────────

export const CreateReportSchema = z.object({
  listingId: cuidSchema.optional(),
  reportedUserId: cuidSchema.optional(),
  reason: z.enum([
    'PROHIBITED_ITEM',
    'SPAM',
    'DUPLICATE',
    'FRAUDULENT',
    'INAPPROPRIATE_CONTENT',
    'WRONG_CATEGORY',
    'OTHER',
  ]),
  details: z.string().max(1000).trim().optional(),
}).refine((data) => data.listingId || data.reportedUserId, {
  message: 'Either a listing or a user must be reported',
  path: ['listingId'],
})

export type CreateReportInput = z.infer<typeof CreateReportSchema>

// ── Message schemas ───────────────────────────────────────────

export const StartConversationSchema = z.object({
  listingId: cuidSchema.optional(),
  recipientId: cuidSchema,
  message: z.string().min(1).max(2000).trim(),
})

export type StartConversationInput = z.infer<typeof StartConversationSchema>

export const SendMessageSchema = z.object({
  content: z.string().min(1, 'Message cannot be empty').max(2000).trim(),
})

export type SendMessageInput = z.infer<typeof SendMessageSchema>

// ── AI schemas ────────────────────────────────────────────────

export const ListingAssistSchema = z.object({
  rawText: z
    .string()
    .min(10, 'Please provide more details about your product')
    .max(2000, 'Input is too long'),
  language: z.enum(['en', 'am', 'mixed']).default('en'),
})

export type ListingAssistInput = z.infer<typeof ListingAssistSchema>

// ── Admin schemas ─────────────────────────────────────────────

export const UpdateUserStatusSchema = z.object({
  status: z.enum(['ACTIVE', 'SUSPENDED', 'BANNED', 'DEACTIVATED']),
  reason: z.string().max(500).optional(),
})

export const UpdateListingStatusSchema = z.object({
  status: z.enum(['ACTIVE', 'REJECTED', 'DELETED']),
  reason: z.string().max(500).optional(),
})

export const ResolveReportSchema = z.object({
  status: z.enum([
    'RESOLVED_ACTION_TAKEN',
    'RESOLVED_NO_ACTION',
    'DISMISSED',
  ]),
  resolution: z.string().max(1000).optional(),
})

// ── Pagination query ──────────────────────────────────────────

export const PaginationQuerySchema = z.object({
  page: pageSchema,
  limit: limitSchema,
})

export type PaginationQueryInput = z.infer<typeof PaginationQuerySchema>

// ── ID param ──────────────────────────────────────────────────

export const IdParamSchema = z.object({
  id: cuidSchema,
})

export type IdParamInput = z.infer<typeof IdParamSchema>
