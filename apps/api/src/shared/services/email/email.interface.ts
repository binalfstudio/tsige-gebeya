// =============================================================
// Email Service Interface
// All email sending goes through this abstraction.
// Currently implemented with Nodemailer/SMTP.
// Swap the provider by changing the factory — no module changes.
// =============================================================

// ── Core interface ────────────────────────────────────────────

export interface SendEmailOptions {
  to: string | string[]
  subject: string
  /** Plain text fallback */
  text?: string
  /** HTML body (preferred) */
  html?: string
}

export interface EmailProvider {
  send(options: SendEmailOptions): Promise<void>
}

// ── Typed email templates ─────────────────────────────────────
// Each transactional email has a typed helper so callers never
// construct raw subjects/bodies inline throughout the codebase.

export interface EmailTemplates {
  verifyEmail(opts: {
    to: string
    firstName: string
    otp: string
    expiresInMinutes: number
    language?: 'en' | 'am'
  }): SendEmailOptions

  resetPassword(opts: {
    to: string
    firstName: string
    resetUrl: string
    expiresInMinutes: number
    language?: 'en' | 'am'
  }): SendEmailOptions

  welcomeSeller(opts: {
    to: string
    firstName: string
    businessName: string
    language?: 'en' | 'am'
  }): SendEmailOptions

  orderConfirmed(opts: {
    to: string
    firstName: string
    orderId: string
    listingTitle: string
    amount: string
    language?: 'en' | 'am'
  }): SendEmailOptions

  listingApproved(opts: {
    to: string
    firstName: string
    listingTitle: string
    listingUrl: string
    language?: 'en' | 'am'
  }): SendEmailOptions

  listingRejected(opts: {
    to: string
    firstName: string
    listingTitle: string
    reason: string
    language?: 'en' | 'am'
  }): SendEmailOptions
}
