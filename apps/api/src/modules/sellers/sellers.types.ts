// =============================================================
// Sellers Module Types
// =============================================================

export interface CreateSellerProfileInput {
  businessName: string
  businessNameAm?: string
  description?: string
  descriptionAm?: string
  locationId?: string
  websiteUrl?: string | null
  socialLinks?: {
    telegram?: string
    instagram?: string
    facebook?: string
    tiktok?: string
  }
}

export type UpdateSellerProfileInput = Partial<CreateSellerProfileInput>

export interface SubmitVerificationInput {
  documentType: string
  documentUrl: string
}
