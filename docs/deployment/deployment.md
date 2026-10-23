# Deployment Guide

## Ethiopian AI-Powered Marketplace

---

## Environments

| Environment | Purpose | Domain |
|---|---|---|
| `development` | Local developer machines | `localhost` |
| `staging` | Pre-production testing | `staging.ethiopian-market.com` |
| `production` | Live platform | `ethiopian-market.com` |

---

## Infrastructure Overview (Production)

```
Internet
   │
   ▼
CDN (Cloudflare)
   │
   ├──► Static Web App (React, served from CDN/Vercel/Netlify)
   │
   └──► API (api.ethiopian-market.com)
           │
           ├──► Node.js (multiple instances behind load balancer)
           │
           ├──► PostgreSQL (managed: Railway / Supabase / RDS)
           │
           ├──► Object Storage (Cloudflare R2 / S3)
           │
           └──► Redis (managed: Upstash / Redis Cloud) [future]
```

---

## Cloud Provider Options

### Recommended Initial Stack (Cost-effective for Ethiopian startup)

| Service | Provider | Reason |
|---|---|---|
| API Hosting | Railway | Simple deployment, PostgreSQL included, affordable |
| Database | Railway PostgreSQL / Supabase | Managed, automatic backups |
| Object Storage | Cloudflare R2 | Zero egress fees, S3-compatible |
| Web/Admin | Vercel / Netlify | Free tier, global CDN |
| DNS & CDN | Cloudflare | Free tier, DDoS protection |
| Redis (future) | Upstash | Serverless, pay-per-request |

---

## Environment Variables

See `.env.example` for all required variables.

Critical secrets to manage:

```
DATABASE_URL          ← PostgreSQL connection string
JWT_SECRET            ← Minimum 32 chars random string
JWT_REFRESH_SECRET    ← Separate minimum 32 chars random string
AI_API_KEY            ← Gemini or OpenAI key
R2_ACCOUNT_ID         ← Cloudflare R2 account
R2_ACCESS_KEY_ID      ← R2 credentials
R2_SECRET_ACCESS_KEY  ← R2 credentials
R2_BUCKET_NAME        ← R2 bucket name
R2_PUBLIC_URL         ← CDN URL for public assets
CHAPA_SECRET_KEY      ← Payment provider
CHAPA_WEBHOOK_SECRET  ← Webhook signature verification
EMAIL_SMTP_HOST       ← SMTP server
EMAIL_SMTP_USER       ← SMTP credentials
EMAIL_SMTP_PASS       ← SMTP credentials
```

---

## Database Migrations

### Development

```bash
cd apps/api
pnpm prisma migrate dev --name <migration-name>
```

### Staging

```bash
# Review migration first
pnpm prisma migrate deploy
```

### Production

```
1. Create database backup
2. Review migration SQL: prisma migrate diff
3. Deploy migration: prisma migrate deploy
4. Verify: prisma db pull (check schema matches)
5. Monitor error logs for 15 minutes after migration
```

**Never run `prisma migrate reset` on staging or production.**

---

## CI/CD Pipeline (GitHub Actions)

```yaml
# .github/workflows/deploy.yml

on:
  push:
    branches: [main]

jobs:
  test:
    - pnpm typecheck
    - pnpm test

  build:
    - pnpm build

  deploy-api:
    - Railway deploy

  deploy-web:
    - Vercel deploy

  deploy-admin:
    - Vercel deploy
```

Deployment to production is gated on passing tests.

---

## Android Release

### Build

```bash
cd apps/mobile
eas build --platform android --profile production
```

### Release

1. Build signed APK/AAB using EAS Build
2. Test on physical devices (Tecno, Infinix, Samsung — common in Ethiopia)
3. Upload to Google Play Console
4. Submit for review

### Minimum Android Version

Target: Android 8.0 (API 26) and above — covers the majority of Ethiopian Android devices.

---

## Security Hardening for Production

- [ ] HTTPS enforced everywhere (no HTTP)
- [ ] JWT_SECRET and JWT_REFRESH_SECRET are strong random strings (min 64 chars)
- [ ] CORS origin list restricted to actual domains
- [ ] Rate limiting enabled
- [ ] Helmet.js security headers active
- [ ] Database connection uses SSL
- [ ] R2/S3 bucket not publicly writable
- [ ] Environment variables in secrets manager (not .env files on server)
- [ ] Logs redacted of sensitive fields
- [ ] Error responses don't expose stack traces

---

## Backups

- PostgreSQL: Daily automated backups (managed provider)
- Object Storage: Cross-region replication for critical media
- Retention: 30 days minimum

---

## Monitoring

| Area | Tool |
|---|---|
| Error tracking | Sentry |
| API performance | Grafana / Datadog |
| Database | Provider monitoring dashboard |
| Uptime | Better Uptime / UptimeRobot |
| Logs | Papertrail / Logtail |

---

## Rollback Plan

If a deployment breaks production:

1. Rollback to previous deployment (Railway/Vercel one-click rollback)
2. If database migration was involved: restore from backup
3. Communicate status to users via status page
4. Post-mortem within 24 hours
