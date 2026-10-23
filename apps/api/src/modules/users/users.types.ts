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

export interface CreateAddressInput {
  label: string
  recipientName: string
  phone: string
  locationId: string
  streetAddress: string
  latitude?: number
  longitude?: number
  isDefault?: boolean
}
