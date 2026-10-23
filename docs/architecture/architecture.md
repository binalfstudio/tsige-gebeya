# System Architecture

## Ethiopian AI-Powered Marketplace

---

## 1. Architectural Philosophy

The system follows a **modular monolith** pattern. The entire backend is a single deployable Node.js application, but it is internally structured as independent modules with clear boundaries. This allows:

- Fast initial development
- Simple deployment
- Easy reasoning about the whole system
- Clear migration path to microservices if scale demands it later

**We do not build microservices prematurely.**

---

## 2. High-Level Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                        CLIENTS                                   │
│                                                                   │
│   ┌──────────────┐   ┌──────────────┐   ┌──────────────────┐   │
│   │  Web App     │   │ Android App  │   │  Admin Dashboard │   │
│   │  (React)     │   │ (RN + Expo)  │   │  (React)         │   │
│   └──────┬───────┘   └──────┬───────┘   └────────┬─────────┘   │
└──────────┼────────────────── ┼────────────────────┼─────────────┘
           │                   │                    │
           └───────────────────┼────────────────────┘
                               │ HTTPS / REST API
                               ▼
┌──────────────────────────────────────────────────────────────────┐
│                      BACKEND API (apps/api)                       │
│                                                                    │
│   ┌──────────┐  ┌──────────┐  ┌───────────┐  ┌──────────────┐  │
│   │  Auth    │  │  Users   │  │  Listings │  │  Categories  │  │
│   │  Module  │  │  Module  │  │  Module   │  │  Module      │  │
│   └──────────┘  └──────────┘  └───────────┘  └──────────────┘  │
│                                                                    │
│   ┌──────────┐  ┌──────────┐  ┌───────────┐  ┌──────────────┐  │
│   │  Orders  │  │ Payments │  │ Messaging │  │  Promotions  │  │
│   │  Module  │  │  Module  │  │  Module   │  │  Module      │  │
│   └──────────┘  └──────────┘  └───────────┘  └──────────────┘  │
│                                                                    │
│   ┌──────────┐  ┌──────────┐  ┌───────────┐  ┌──────────────┐  │
│   │   AI     │  │  Admin   │  │  Search   │  │ Notifications│  │
│   │  Module  │  │  Module  │  │  Module   │  │  Module      │  │
│   └──────────┘  └──────────┘  └───────────┘  └──────────────┘  │
│                                                                    │
│   ┌─────────────────────────────────────────────────────────┐   │
│   │              Shared Infrastructure                       │   │
│   │  Middleware · Validation · Logging · Error Handling      │   │
│   │  Rate Limiting · Auth Guard · File Upload · Audit Log    │   │
│   └─────────────────────────────────────────────────────────┘   │
└────────────────────────┬────────────────────────────────────────┘
                         │
          ┌──────────────┼─────────────────────────┐
          ▼              ▼                          ▼
┌──────────────┐  ┌────────────────┐   ┌──────────────────────┐
│  PostgreSQL  │  │  Object Store  │   │    AI Provider       │
│  (Primary DB)│  │  (R2 / S3)     │   │  (Gemini / OpenAI)   │
└──────────────┘  └────────────────┘   └──────────────────────┘
        │
        ▼ (future)
┌──────────────┐  ┌──────────────────┐
│    Redis     │  │  Search Engine   │
│  (Cache/Queue│  │  (Meilisearch)   │
└──────────────┘  └──────────────────┘
```

---

## 3. Responsibility Layers

| Layer | Responsibility |
|---|---|
| **PostgreSQL** | System of record. All persistent data. |
| **Backend API** | Business logic, security enforcement, data access, AI orchestration |
| **Web / Mobile / Admin** | UI clients only. They trust the backend, never self-authorize. |
| **AI Provider** | Intelligence. Returns structured output. Backend validates everything before storing. |
| **Object Storage** | Media files (images). Backend stores only URLs in PostgreSQL. |
| **Redis (future)** | Session cache, rate limiting, queues, leaderboard counters |
| **Search Engine (future)** | Fast full-text + faceted search. Synced from PostgreSQL. |
| **Payment Providers** | External integrations. Backend verifies all payment states. |

---

## 4. Backend Module Structure

```
apps/api/src/
│
├── modules/
│   ├── auth/
│   │   ├── auth.controller.ts
│   │   ├── auth.service.ts
│   │   ├── auth.routes.ts
│   │   └── auth.types.ts
│   │
│   ├── users/
│   │   ├── users.controller.ts
│   │   ├── users.service.ts
│   │   ├── users.routes.ts
│   │   └── users.types.ts
│   │
│   ├── sellers/
│   ├── categories/
│   ├── listings/
│   ├── search/
│   ├── favorites/
│   ├── orders/
│   ├── payments/
│   ├── messages/
│   ├── notifications/
│   ├── reviews/
│   ├── reports/
│   ├── promotions/
│   ├── ai/
│   ├── admin/
│   └── locations/
│
├── shared/
│   ├── middleware/
│   │   ├── auth.middleware.ts
│   │   ├── error.middleware.ts
│   │   ├── validate.middleware.ts
│   │   ├── rateLimit.middleware.ts
│   │   └── requestId.middleware.ts
│   │
│   ├── services/
│   │   ├── storage/
│   │   │   ├── storage.interface.ts
│   │   │   ├── r2.provider.ts
│   │   │   └── s3.provider.ts
│   │   ├── email/
│   │   │   ├── email.interface.ts
│   │   │   └── nodemailer.provider.ts
│   │   └── ai/
│   │       ├── ai.interface.ts
│   │       ├── gemini.provider.ts
│   │       └── openai.provider.ts
│   │
│   ├── utils/
│   │   ├── logger.ts
│   │   ├── errors.ts
│   │   ├── pagination.ts
│   │   ├── crypto.ts
│   │   └── response.ts
│   │
│   └── types/
│       └── express.d.ts    ← augments Request with user/requestId
│
├── prisma/                 ← Prisma client (generated)
├── config/
│   └── index.ts            ← validated env config
├── app.ts                  ← Express app setup
└── server.ts               ← HTTP server entry point
```

---

## 5. API Versioning

All routes are prefixed `/api/v1/`.

When breaking changes are needed, a new version prefix `/api/v2/` is introduced alongside the existing one. Old versions are deprecated with a sunset date communicated to clients.

---

## 6. Authentication Architecture

```
Client → POST /api/v1/auth/login
       ← { accessToken (15min), refreshToken (7d) }

Client → Authorization: Bearer <accessToken>
       → Middleware validates JWT
       → Attaches req.user = { id, roles }
       → Controller enforces role permissions

Client → POST /api/v1/auth/refresh
       ← New accessToken
```

- Passwords hashed with **bcrypt** (cost factor 12)
- Access tokens: JWT, short-lived (15 min)
- Refresh tokens: stored in DB (`Session` table), rotated on use
- Token rotation: each refresh issues a new refresh token and invalidates the old
- Account status checked on every authenticated request

---

## 7. File Upload Architecture

```
Client → POST /api/v1/listings/:id/images
       → Backend: validate MIME type, file size, extension
       → Backend: strip EXIF data (sharp)
       → Backend: resize to max dimensions
       → Backend: generate safe UUID filename
       → Backend: upload to Object Storage (R2/S3)
       → Backend: store URL in DB (ListingImage)
       ← { url, thumbnailUrl }
```

The storage layer is an abstracted interface:

```typescript
interface StorageProvider {
  upload(file: Buffer, key: string, mimeType: string): Promise<string>
  delete(key: string): Promise<void>
  getSignedUrl(key: string, expiresIn: number): Promise<string>
}
```

Switching from R2 to S3 to Cloudinary requires only swapping the provider implementation.

---

## 8. AI Architecture

```
Client → POST /api/v1/ai/listing-assist
       → Backend: extract & validate input
       → AIService.listingAssistant.generate(input)
       → Provider: send structured prompt + image (if any)
       → Provider: returns JSON response
       → Backend: validate structure with Zod
       → Backend: set null for unconfirmed fields
       ← Structured listing draft (for seller review)
```

The AI layer is an abstracted interface:

```typescript
interface AIProvider {
  generateStructuredOutput<T>(
    systemPrompt: string,
    userPrompt: string,
    schema: ZodSchema<T>,
    images?: Buffer[]
  ): Promise<T>
}
```

This means the AI provider (Gemini, OpenAI, Claude) can be replaced without changing any module business logic.

**AI Safety Invariant**: AI output is always validated against a Zod schema before any database write. Fields not explicitly provided by the seller or verifiable by the system are set to `null` with `confidence: "unknown"`.

---

## 9. Payment Architecture

```
Client → POST /api/v1/payments/initialize
       → Backend: create Order in PENDING state
       → PaymentService.initialize(orderId, provider)
       → Provider: Chapa / Telebirr / Stripe
       ← { checkoutUrl, transactionRef }

User completes payment on provider's page

Provider → POST /api/v1/payments/webhook/:provider
         → Backend: verify webhook signature
         → Backend: verify transaction with provider API
         → Backend: update Order status
         → Backend: trigger fulfillment
```

The payment layer uses the same interface pattern:

```typescript
interface PaymentProvider {
  initializePayment(payload: PaymentPayload): Promise<PaymentSession>
  verifyPayment(transactionId: string): Promise<PaymentVerification>
  handleWebhook(payload: unknown, signature: string): Promise<WebhookEvent>
  refundPayment(transactionId: string, amount?: number): Promise<RefundResult>
}
```

**Security invariant**: The backend NEVER trusts client-reported payment success. It always calls the provider's verification API before marking an order as paid.

---

## 10. Search Architecture

**Phase 1 (MVP)**: PostgreSQL full-text search using `tsvector`/`tsquery` with indexes.

```sql
-- Listings table has a generated tsvector column
ALTER TABLE listings ADD COLUMN search_vector tsvector
  GENERATED ALWAYS AS (
    to_tsvector('english', coalesce(title, '') || ' ' || coalesce(description, ''))
  ) STORED;

CREATE INDEX listings_search_idx ON listings USING GIN(search_vector);
```

**Phase 2 (Scale)**: When PostgreSQL search becomes a bottleneck, a dedicated search engine (Meilisearch / Typesense) is added. The API search module switches providers — all existing controllers remain unchanged.

---

## 11. Real-Time Messaging Architecture

```
Client → WebSocket connect (Socket.IO)
       → Authenticate: send JWT in handshake
       → Join room: conversation_<id>

Client → emit('message:send', { conversationId, content })
       → Backend: validate, persist to DB
       → Backend: emit('message:new', message) to room
       ← Other participant receives message in real-time
```

Socket events are handled in the messages module and share the same authentication middleware as REST routes.

---

## 12. Notification Architecture

Notifications are stored in the `Notification` table with status (`UNREAD`/`READ`).

Delivery channels (phased):

| Phase | Channel |
|---|---|
| MVP | In-app (REST polling / WebSocket push) |
| Phase 2 | Push notifications (FCM for Android) |
| Phase 3 | Email notifications |
| Phase 4 | SMS (for Ethiopian phone numbers) |

---

## 13. Localization Architecture

All user-facing strings are managed through an i18n system:

- Web/Admin: `react-i18next` with JSON translation files
- Mobile: `i18n-js` with same translation format
- Backend: error messages and notifications use translation keys

Translation files:
```
apps/web/src/i18n/
├── en.json
└── am.json   ← Amharic
```

The API returns keys or pre-translated strings based on an `Accept-Language` header for dynamic content.

---

## 14. Location Architecture

Ethiopian administrative hierarchy stored in the database:

```
Region → City → SubCity → Woreda
```

Listings store:
- `locationId` FK → `Location` table
- `latitude` / `longitude` for future map integration

The locations table is seeded from authoritative Ethiopian geographic data.

---

## 15. Architectural Risks and Mitigations

| Risk | Mitigation |
|---|---|
| AI generates false product facts | Zod validation + null-for-unknown pattern enforced in backend |
| Single DB becomes bottleneck at scale | Indexes, connection pooling (PgBouncer), read replicas, caching (Redis) |
| File uploads consume server memory | Streaming uploads directly to object storage (multipart) |
| Payment fraud via client manipulation | Backend always verifies with provider API; never trusts client |
| Monolith becomes unmanageable | Strict module boundaries; each module has no direct imports from other modules (only via service interfaces) |
| Amharic text search quality | Phase 1: PostgreSQL trigram + unaccent; Phase 2: Meilisearch with language-agnostic tokenizer |
| Refresh token theft | Refresh token rotation + family invalidation (detect reuse = revoke all sessions) |
| N+1 queries | Prisma `include` for eager loading; reviewed query patterns per endpoint |
| Image storage cost | Compression + thumbnail generation; CDN in front of object storage |

---

## 16. Environment Strategy

| Environment | Purpose | Database |
|---|---|---|
| `development` | Local development | Local PostgreSQL |
| `staging` | Pre-production testing | Staging PostgreSQL (cloud) |
| `production` | Live platform | Production PostgreSQL (cloud, HA) |

Secrets managed via environment variables only. Never in code. Never in git.
