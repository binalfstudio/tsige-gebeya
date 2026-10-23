// =============================================================
// Email Templates
// Produces typed SendEmailOptions for every transactional email.
// Supports English and Amharic.
// Keep templates simple and scannable — no heavy frameworks.
// =============================================================

import { config } from '@/config'
import { EmailTemplates, SendEmailOptions } from './email.interface'

const FROM = `${config.EMAIL_FROM_NAME} <${config.EMAIL_FROM_ADDRESS}>`

function wrap(title: string, body: string): string {
  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${title}</title>
  <style>
    body { font-family: Arial, sans-serif; background: #f4f4f4; margin: 0; padding: 0; }
    .container { max-width: 560px; margin: 40px auto; background: #fff; border-radius: 8px; padding: 32px; }
    .header { font-size: 20px; font-weight: bold; color: #1a1a1a; margin-bottom: 16px; }
    .body { font-size: 15px; color: #333; line-height: 1.6; }
    .otp { font-size: 32px; font-weight: bold; letter-spacing: 8px; color: #2563eb;
           background: #eff6ff; padding: 16px 24px; border-radius: 6px;
           text-align: center; margin: 24px 0; }
    .btn { display: inline-block; background: #2563eb; color: #fff; text-decoration: none;
           padding: 12px 24px; border-radius: 6px; font-size: 15px; margin: 20px 0; }
    .footer { font-size: 12px; color: #888; margin-top: 32px; text-align: center; }
  </style>
</head>
<body>
  <div class="container">
    ${body}
    <div class="footer">
      Ethiopian Marketplace &bull; ${config.WEB_URL}
    </div>
  </div>
</body>
</html>`
}

export const emailTemplates: EmailTemplates = {
  // ── Verify Email ─────────────────────────────────────────────
  verifyEmail({ to, firstName, otp, expiresInMinutes, language = 'en' }): SendEmailOptions {
    const isAm = language === 'am'
    const subject = isAm
      ? 'የኢሜይልዎን ያረጋግጡ — ኢትዮጵያ ማርኬትፕሌስ'
      : 'Verify your email — Ethiopian Marketplace'

    const html = wrap(
      subject,
      isAm
        ? `
        <div class="header">ሰላም ${firstName}!</div>
        <div class="body">
          <p>የሚከተለውን ኮድ ይጠቀሙ ኢሜይልዎን ለማረጋገጥ።</p>
          <div class="otp">${otp}</div>
          <p>ይህ ኮድ ከ <strong>${expiresInMinutes} ደቂቃ</strong> በኋላ ያልቃል።</p>
          <p>ይህን ጥያቄ ካልጠየቁ፣ ይህን ኢሜይል ይሰርዙ።</p>
        </div>`
        : `
        <div class="header">Hi ${firstName}!</div>
        <div class="body">
          <p>Use the code below to verify your email address.</p>
          <div class="otp">${otp}</div>
          <p>This code expires in <strong>${expiresInMinutes} minutes</strong>.</p>
          <p>If you did not request this, you can safely ignore this email.</p>
        </div>`,
    )

    return {
      to,
      subject,
      text: `Your verification code is: ${otp}. It expires in ${expiresInMinutes} minutes.`,
      html,
    }
  },

  // ── Password Reset ────────────────────────────────────────────
  resetPassword({ to, firstName, resetUrl, expiresInMinutes, language = 'en' }): SendEmailOptions {
    const isAm = language === 'am'
    const subject = isAm
      ? 'የይለፍ ቃልዎን ዳግም ያስጀምሩ'
      : 'Reset your password — Ethiopian Marketplace'

    const html = wrap(
      subject,
      isAm
        ? `
        <div class="header">ሰላም ${firstName}!</div>
        <div class="body">
          <p>የይለፍ ቃልዎን ዳግም ለማስጀምር ከዚህ በታች ያለውን አዝራር ይጫኑ።</p>
          <a class="btn" href="${resetUrl}">የይለፍ ቃልን ዳግም አስጀምር</a>
          <p>ይህ አዝራር ከ <strong>${expiresInMinutes} ደቂቃ</strong> በኋላ ያልቃል።</p>
        </div>`
        : `
        <div class="header">Hi ${firstName}!</div>
        <div class="body">
          <p>Click the button below to reset your password.</p>
          <a class="btn" href="${resetUrl}">Reset Password</a>
          <p>This link expires in <strong>${expiresInMinutes} minutes</strong>.</p>
          <p>If you did not request a password reset, no action is required.</p>
        </div>`,
    )

    return {
      to,
      subject,
      text: `Reset your password: ${resetUrl}  (expires in ${expiresInMinutes} minutes)`,
      html,
    }
  },

  // ── Welcome Seller ────────────────────────────────────────────
  welcomeSeller({ to, firstName, businessName, language = 'en' }): SendEmailOptions {
    const isAm = language === 'am'
    const subject = isAm
      ? `${businessName} — ሻጭ ሆኖ ተፈጥረዋል!`
      : `Welcome to Ethiopian Marketplace, ${businessName}!`

    const html = wrap(
      subject,
      isAm
        ? `
        <div class="header">ሰላም ${firstName}!</div>
        <div class="body">
          <p>የሻጭ መለያዎ <strong>${businessName}</strong> ተፈጥሯል።</p>
          <p>አሁን ዝርዝሮቻቸውን ፈጥረው መሸጥ ይችላሉ።</p>
          <a class="btn" href="${config.WEB_URL}/seller/dashboard">ወደ ዳሽቦርድ ሂዱ</a>
        </div>`
        : `
        <div class="header">Welcome, ${firstName}!</div>
        <div class="body">
          <p>Your seller store <strong>${businessName}</strong> is now live.</p>
          <p>You can start creating listings and selling immediately.</p>
          <a class="btn" href="${config.WEB_URL}/seller/dashboard">Go to Dashboard</a>
        </div>`,
    )

    return { to, subject, html }
  },

  // ── Order Confirmed ───────────────────────────────────────────
  orderConfirmed({ to, firstName, orderId, listingTitle, amount, language = 'en' }): SendEmailOptions {
    const isAm = language === 'am'
    const subject = isAm ? `ትዕዛዝ ተረጋግጧል — ${orderId}` : `Order confirmed — ${orderId}`

    const html = wrap(
      subject,
      isAm
        ? `
        <div class="header">ሰላም ${firstName}! ትዕዛዝዎ ተረጋግጧል።</div>
        <div class="body">
          <p><strong>ምርት:</strong> ${listingTitle}</p>
          <p><strong>ዋጋ:</strong> ${amount} ብር</p>
          <p><strong>የትዕዛዝ ቁጥር:</strong> ${orderId}</p>
          <a class="btn" href="${config.WEB_URL}/orders/${orderId}">ትዕዛዝ ይመልከቱ</a>
        </div>`
        : `
        <div class="header">Hi ${firstName}! Your order is confirmed.</div>
        <div class="body">
          <p><strong>Item:</strong> ${listingTitle}</p>
          <p><strong>Amount:</strong> ${amount} ETB</p>
          <p><strong>Order ID:</strong> ${orderId}</p>
          <a class="btn" href="${config.WEB_URL}/orders/${orderId}">View Order</a>
        </div>`,
    )

    return { to, subject, html }
  },

  // ── Listing Approved ──────────────────────────────────────────
  listingApproved({ to, firstName, listingTitle, listingUrl, language = 'en' }): SendEmailOptions {
    const isAm = language === 'am'
    const subject = isAm ? 'ዝርዝርዎ ፀድቋል!' : 'Your listing is approved!'

    const html = wrap(
      subject,
      isAm
        ? `
        <div class="header">ሰላም ${firstName}!</div>
        <div class="body">
          <p>ዝርዝርዎ <strong>${listingTitle}</strong> ፀድቆ ለሚሸጡ ሰዎች ታይቷል።</p>
          <a class="btn" href="${listingUrl}">ዝርዝር ይመልከቱ</a>
        </div>`
        : `
        <div class="header">Hi ${firstName}!</div>
        <div class="body">
          <p>Your listing <strong>${listingTitle}</strong> has been approved and is now visible to buyers.</p>
          <a class="btn" href="${listingUrl}">View Listing</a>
        </div>`,
    )

    return { to, subject, html }
  },

  // ── Listing Rejected ──────────────────────────────────────────
  listingRejected({ to, firstName, listingTitle, reason, language = 'en' }): SendEmailOptions {
    const isAm = language === 'am'
    const subject = isAm ? 'ዝርዝርዎ ተቀባይነት አላገኘም' : 'Your listing was not approved'

    const html = wrap(
      subject,
      isAm
        ? `
        <div class="header">ሰላም ${firstName}</div>
        <div class="body">
          <p>ዝርዝርዎ <strong>${listingTitle}</strong> ተቀባይነት አላገኘም።</p>
          <p><strong>ምክንያት:</strong> ${reason}</p>
          <p>ዝርዝሩን ካስተካከሉ በኋላ እንደገና ማቅረብ ይችላሉ።</p>
        </div>`
        : `
        <div class="header">Hi ${firstName}</div>
        <div class="body">
          <p>Your listing <strong>${listingTitle}</strong> was not approved.</p>
          <p><strong>Reason:</strong> ${reason}</p>
          <p>You can edit and resubmit your listing after addressing the issue.</p>
        </div>`,
    )

    return { to, subject, html }
  },
}

// Re-export FROM for use in the provider
export { FROM }
