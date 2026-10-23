// =============================================================
// Email Service — public API for sending transactional emails
// Wraps the provider + templates into a single clean interface.
// All modules import this file, never the provider directly.
// =============================================================

import { NodemailerProvider } from './nodemailer.provider'
import { emailTemplates } from './templates'
import { EmailProvider } from './email.interface'
import { logger } from '@/shared/utils/logger'

class EmailService {
  private readonly provider: EmailProvider

  constructor() {
    this.provider = new NodemailerProvider()
  }

  // ── Transactional email methods ─────────────────────────────

  async sendVerificationEmail(opts: {
    to: string
    firstName: string
    otp: string
    expiresInMinutes?: number
    language?: 'en' | 'am'
  }): Promise<void> {
    const emailOpts = emailTemplates.verifyEmail({
      ...opts,
      expiresInMinutes: opts.expiresInMinutes ?? 15,
    })
    await this.safeSend(emailOpts)
  }

  async sendPasswordResetEmail(opts: {
    to: string
    firstName: string
    resetToken: string
    expiresInMinutes?: number
    language?: 'en' | 'am'
  }): Promise<void> {
    const resetUrl = `${process.env['WEB_URL'] ?? 'http://localhost:5173'}/auth/reset-password?token=${opts.resetToken}`
    const emailOpts = emailTemplates.resetPassword({
      to: opts.to,
      firstName: opts.firstName,
      resetUrl,
      expiresInMinutes: opts.expiresInMinutes ?? 60,
      language: opts.language,
    })
    await this.safeSend(emailOpts)
  }

  async sendWelcomeSellerEmail(opts: {
    to: string
    firstName: string
    businessName: string
    language?: 'en' | 'am'
  }): Promise<void> {
    await this.safeSend(emailTemplates.welcomeSeller(opts))
  }

  async sendOrderConfirmedEmail(opts: {
    to: string
    firstName: string
    orderId: string
    listingTitle: string
    amount: string
    language?: 'en' | 'am'
  }): Promise<void> {
    await this.safeSend(emailTemplates.orderConfirmed(opts))
  }

  async sendListingApprovedEmail(opts: {
    to: string
    firstName: string
    listingTitle: string
    listingId: string
    language?: 'en' | 'am'
  }): Promise<void> {
    const listingUrl = `${process.env['WEB_URL'] ?? 'http://localhost:5173'}/listings/${opts.listingId}`
    await this.safeSend(
      emailTemplates.listingApproved({ ...opts, listingUrl }),
    )
  }

  async sendListingRejectedEmail(opts: {
    to: string
    firstName: string
    listingTitle: string
    reason: string
    language?: 'en' | 'am'
  }): Promise<void> {
    await this.safeSend(emailTemplates.listingRejected(opts))
  }

  // ── Internal ─────────────────────────────────────────────────

  /**
   * Send with error isolation — a failed email never crashes the parent request.
   * Errors are logged for monitoring/alerting.
   */
  private async safeSend(options: Parameters<EmailProvider['send']>[0]): Promise<void> {
    try {
      await this.provider.send(options)
    } catch (err) {
      logger.error({ err, subject: options.subject }, 'Email delivery failed — continuing')
    }
  }
}

// Singleton instance — shared across the entire application
export const emailService = new EmailService()
