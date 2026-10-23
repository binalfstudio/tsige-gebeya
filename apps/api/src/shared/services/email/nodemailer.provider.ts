// =============================================================
// Nodemailer SMTP Email Provider
// =============================================================

import nodemailer, { Transporter, SentMessageInfo } from 'nodemailer'
import SMTPTransport from 'nodemailer/lib/smtp-transport'
import { config } from '@/config'
import { EmailProvider, SendEmailOptions } from './email.interface'
import { logger } from '@/shared/utils/logger'
import { FROM } from './templates'

export class NodemailerProvider implements EmailProvider {
  private readonly transporter: Transporter<SentMessageInfo>

  constructor() {
    const transportOptions: SMTPTransport.Options = {
      host: config.EMAIL_SMTP_HOST,
      port: config.EMAIL_SMTP_PORT,
      secure: config.EMAIL_SMTP_SECURE,
      auth:
        config.EMAIL_SMTP_USER && config.EMAIL_SMTP_PASS
          ? { user: config.EMAIL_SMTP_USER, pass: config.EMAIL_SMTP_PASS }
          : undefined,
    }
    this.transporter = nodemailer.createTransport(transportOptions)
  }

  async send(options: SendEmailOptions): Promise<void> {
    const { to, subject, text, html } = options

    try {
      // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
      const info: SentMessageInfo = await this.transporter.sendMail({
        from: FROM,
        to: Array.isArray(to) ? to.join(', ') : to,
        subject,
        text,
        html,
      })

      const messageId = (info as { messageId?: string }).messageId
      logger.info({ messageId, to, subject }, 'Email sent')
    } catch (err) {
      logger.error({ err, to, subject }, 'Email send failed')
      throw err
    }
  }

  /** Verify SMTP connection — useful for startup health checks */
  async verify(): Promise<boolean> {
    try {
      await this.transporter.verify()
      return true
    } catch (err) {
      logger.warn({ err }, 'SMTP connection verification failed')
      return false
    }
  }
}
