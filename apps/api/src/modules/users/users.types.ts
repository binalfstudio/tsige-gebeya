// =============================================================
// Users Module Types
// =============================================================

export interface UpdateProfileInput {
  firstName?: string
  lastName?: string
  avatarUrl?: string | null
  preferredLanguage?: 'en' | 'am'
}

export interface ChangePasswordInput {
  currentPassword: string
  newPassword: string
}

/**
 * Unified address input — accepts EITHER the relational form (web)
 * OR the flat form (mobile).  All fields are optional at the type
 * level; validation in the Zod schema enforces the "at least one
 * of the two groups" rule.
 */
export interface CreateAddressInput {
  label:         string
  recipientName: string
  phone:         string
  isDefault?:    boolean
  // Relational (web)
  locationId?:    string
  streetAddress?: string
  latitude?:      number
  longitude?:     number
  // Flat (mobile)
  addressLine1?: string
  addressLine2?: string
  city?:         string
  region?:       string
  country?:      string
}
