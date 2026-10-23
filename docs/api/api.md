# API Conventions

## Ethiopian AI-Powered Marketplace

---

## Base URL

```
Development:  http://localhost:4000/api/v1
Staging:      https://api-staging.ethiopian-market.com/api/v1
Production:   https://api.ethiopian-market.com/api/v1
```

---

## Versioning

All routes are versioned under `/api/v1/`.

When a breaking change is required, a new version prefix is introduced. Old versions are deprecated with a `Sunset` response header and an announced migration timeline.

---

## Authentication

All protected endpoints require a Bearer token in the `Authorization` header:

```
Authorization: Bearer <accessToken>
```

**Access tokens** expire after 15 minutes.

**Refresh tokens** expire after 7 days and are rotated on every use.

```
POST /api/v1/auth/refresh
Body: { "refreshToken": "..." }
```

---

## Standard Response Envelope

Every response from the API must follow this envelope:

### Success

```json
{
  "success": true,
  "data": { ... },
  "meta": {
    "requestId": "req_01abc...",
    "timestamp": "2026-09-24T12:00:00Z"
  }
}
```

### Paginated Success

```json
{
  "success": true,
  "data": [ ... ],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 342,
    "totalPages": 18,
    "hasNextPage": true,
    "hasPreviousPage": false
  },
  "meta": {
    "requestId": "req_01abc...",
    "timestamp": "2026-09-24T12:00:00Z"
  }
}
```

### Error

```json
{
  "success": false,
  "error": {
    "code": "LISTING_NOT_FOUND",
    "message": "The requested listing does not exist.",
    "details": [ ... ]
  },
  "meta": {
    "requestId": "req_01abc...",
    "timestamp": "2026-09-24T12:00:00Z"
  }
}
```

`details` is only present for validation errors and contains field-level messages.

**Never expose stack traces or internal database errors in production.**

---

## HTTP Status Codes

| Code | Meaning |
|---|---|
| 200 | OK — successful read or update |
| 201 | Created — new resource created |
| 204 | No Content — success with no body (e.g. DELETE) |
| 400 | Bad Request — invalid input / validation failed |
| 401 | Unauthorized — missing or invalid authentication |
| 403 | Forbidden — authenticated but not permitted |
| 404 | Not Found — resource does not exist |
| 409 | Conflict — duplicate / state conflict |
| 422 | Unprocessable Entity — business logic rejection |
| 429 | Too Many Requests — rate limit exceeded |
| 500 | Internal Server Error — unexpected server error |
| 503 | Service Unavailable — maintenance / AI provider down |

---

## Error Codes

All error codes are uppercase snake_case strings.

### Auth

| Code | Meaning |
|---|---|
| INVALID_CREDENTIALS | Wrong email/password |
| ACCOUNT_NOT_FOUND | User not found |
| ACCOUNT_SUSPENDED | Account is suspended |
| ACCOUNT_BANNED | Account is banned |
| ACCOUNT_PENDING_VERIFICATION | Email/phone not verified yet |
| TOKEN_EXPIRED | JWT or refresh token expired |
| TOKEN_INVALID | JWT or refresh token invalid |
| TOKEN_REUSE_DETECTED | Refresh token reuse (possible theft) — all sessions revoked |
| UNAUTHORIZED | Missing auth token |
| FORBIDDEN | Insufficient role/permission |

### Validation

| Code | Meaning |
|---|---|
| VALIDATION_ERROR | Request body/params failed Zod validation |
| INVALID_PHONE | Phone number format invalid |
| INVALID_EMAIL | Email format invalid |

### Users / Sellers

| Code | Meaning |
|---|---|
| USER_NOT_FOUND | |
| EMAIL_ALREADY_EXISTS | |
| PHONE_ALREADY_EXISTS | |
| SELLER_PROFILE_EXISTS | User already has a seller profile |
| SELLER_PROFILE_NOT_FOUND | |

### Listings

| Code | Meaning |
|---|---|
| LISTING_NOT_FOUND | |
| LISTING_FORBIDDEN | Not the owner |
| LISTING_ALREADY_DELETED | |
| LISTING_NOT_ACTIVE | Trying to purchase an inactive listing |
| CATEGORY_NOT_FOUND | |
| LOCATION_NOT_FOUND | |

### Orders & Payments

| Code | Meaning |
|---|---|
| ORDER_NOT_FOUND | |
| ORDER_ALREADY_CANCELLED | |
| ORDER_CANNOT_CANCEL | Status transition not allowed |
| PAYMENT_NOT_FOUND | |
| PAYMENT_ALREADY_COMPLETED | |
| PAYMENT_VERIFICATION_FAILED | Provider verification returned failure |
| INVALID_WEBHOOK_SIGNATURE | |

### AI

| Code | Meaning |
|---|---|
| AI_SERVICE_UNAVAILABLE | Provider is down or timed out |
| AI_RATE_LIMIT | AI usage quota exceeded |
| AI_INVALID_RESPONSE | Provider returned non-parseable output |

### General

| Code | Meaning |
|---|---|
| RATE_LIMIT_EXCEEDED | Too many requests |
| INTERNAL_ERROR | Unexpected server error |
| NOT_FOUND | Generic not found |
| SERVICE_UNAVAILABLE | Maintenance mode |

---

## Pagination

Default: `page=1`, `limit=20`. Max limit: `100`.

```
GET /api/v1/listings?page=2&limit=20
```

Response always includes a `pagination` object (see response envelope above).

---

## Filtering and Sorting

Query parameters follow a consistent pattern:

```
GET /api/v1/listings
  ?q=samsung phone         ← keyword search
  &categoryId=cat_123      ← filter by category
  &locationId=loc_456      ← filter by location
  &minPrice=5000           ← price range
  &maxPrice=50000
  &condition=LIKE_NEW      ← condition filter
  &status=ACTIVE           ← status filter
  &sortBy=price            ← sort field: price, createdAt, views, publishedAt
  &sortOrder=asc           ← asc | desc
  &page=1
  &limit=20
```

---

## Request IDs

Every request is assigned a unique `requestId` by the backend. This appears in:
- The response `meta.requestId` field
- The `X-Request-ID` response header
- All server logs for this request

This makes debugging and tracing specific requests straightforward.

---

## Rate Limiting

Rate limits are enforced per IP (unauthenticated) and per user (authenticated).

| Endpoint Group | Limit |
|---|---|
| Auth (login/register) | 10 requests / 15 min per IP |
| Password reset | 5 requests / 1 hour per IP |
| General API | 200 requests / 1 min per user |
| AI endpoints | 20 requests / 1 hour per user |
| File uploads | 50 requests / 1 hour per user |

On rate limit, the response is `429` with headers:

```
X-RateLimit-Limit: 200
X-RateLimit-Remaining: 0
X-RateLimit-Reset: 1727177400
Retry-After: 60
```

---

## File Upload

Images are uploaded using `multipart/form-data`.

```
POST /api/v1/listings/:id/images
Content-Type: multipart/form-data

Fields:
  images: File[]   ← Up to 10 files per listing
```

Constraints enforced by backend:
- Max file size: 10MB per file
- Allowed MIME types: `image/jpeg`, `image/png`, `image/webp`
- Max 10 images per listing
- EXIF data stripped server-side
- Images resized to max 1920×1920
- Thumbnail generated at 400×400

---

## Language / Localization

Clients send preferred language in the `Accept-Language` header:

```
Accept-Language: am    ← Amharic
Accept-Language: en    ← English (default)
```

The backend uses this for:
- Error messages
- Notification content
- AI prompt language hints

---

## API Module Reference

### Authentication

```
POST   /api/v1/auth/register              ← Create account
POST   /api/v1/auth/login                 ← Login, get tokens
POST   /api/v1/auth/logout                ← Revoke refresh token
POST   /api/v1/auth/refresh               ← Get new access token
POST   /api/v1/auth/forgot-password       ← Request reset link
POST   /api/v1/auth/reset-password        ← Reset with token
POST   /api/v1/auth/verify-email          ← Verify email OTP
POST   /api/v1/auth/verify-phone          ← Verify phone OTP
GET    /api/v1/auth/me                    ← Current user info
```

### Users

```
GET    /api/v1/users/me                   ← Get own profile
PATCH  /api/v1/users/me                   ← Update own profile
DELETE /api/v1/users/me                   ← Deactivate own account
GET    /api/v1/users/me/addresses         ← List addresses
POST   /api/v1/users/me/addresses         ← Add address
PATCH  /api/v1/users/me/addresses/:id     ← Update address
DELETE /api/v1/users/me/addresses/:id     ← Delete address
```

### Sellers

```
POST   /api/v1/sellers                    ← Create seller profile (authenticated user)
GET    /api/v1/sellers/:id                ← Public seller profile
PATCH  /api/v1/sellers/me                 ← Update own seller profile
GET    /api/v1/sellers/me                 ← Own seller profile + stats
POST   /api/v1/sellers/me/verify          ← Submit verification documents
GET    /api/v1/sellers/:id/listings       ← Public listings by seller
GET    /api/v1/sellers/:id/reviews        ← Reviews for seller
```

### Categories

```
GET    /api/v1/categories                 ← All root categories
GET    /api/v1/categories/:id             ← Category detail
GET    /api/v1/categories/:id/children    ← Subcategories
GET    /api/v1/categories/:id/attributes  ← Attributes for this category
GET    /api/v1/categories/tree            ← Full category tree
```

### Locations

```
GET    /api/v1/locations                  ← All regions
GET    /api/v1/locations/:id              ← Location detail
GET    /api/v1/locations/:id/children     ← Sub-locations
GET    /api/v1/locations/search?q=...     ← Search locations
```

### Listings

```
GET    /api/v1/listings                   ← Browse listings (public)
POST   /api/v1/listings                   ← Create listing (seller)
GET    /api/v1/listings/:id               ← Get listing detail (public)
PATCH  /api/v1/listings/:id               ← Update listing (owner)
DELETE /api/v1/listings/:id               ← Delete listing (owner)
POST   /api/v1/listings/:id/publish       ← Publish draft (owner)
POST   /api/v1/listings/:id/unpublish     ← Unpublish (owner)
POST   /api/v1/listings/:id/images        ← Upload images (owner)
DELETE /api/v1/listings/:id/images/:imgId ← Remove image (owner)
POST   /api/v1/listings/:id/view          ← Increment view count
GET    /api/v1/listings/me                ← Own listings (seller)
```

### Search

```
GET    /api/v1/search?q=...               ← Full search with all filters
GET    /api/v1/search/suggestions?q=...   ← Autocomplete suggestions
```

### Favorites

```
GET    /api/v1/favorites                  ← My favorites (buyer)
POST   /api/v1/favorites/:listingId       ← Add to favorites
DELETE /api/v1/favorites/:listingId       ← Remove from favorites
```

### Messages

```
GET    /api/v1/conversations              ← My conversations
POST   /api/v1/conversations              ← Start conversation (with listingId)
GET    /api/v1/conversations/:id          ← Get conversation + messages
POST   /api/v1/conversations/:id/messages ← Send message
PATCH  /api/v1/conversations/:id/read     ← Mark as read
```

### Notifications

```
GET    /api/v1/notifications              ← My notifications (paginated)
PATCH  /api/v1/notifications/:id/read    ← Mark one as read
PATCH  /api/v1/notifications/read-all    ← Mark all as read
DELETE /api/v1/notifications/:id         ← Delete notification
```

### Orders

```
POST   /api/v1/orders                     ← Create order (buyer)
GET    /api/v1/orders                     ← My orders as buyer
GET    /api/v1/orders/selling             ← My orders as seller
GET    /api/v1/orders/:id                 ← Order detail
PATCH  /api/v1/orders/:id/status          ← Update order status (seller/admin)
POST   /api/v1/orders/:id/cancel          ← Cancel order
```

### Payments

```
POST   /api/v1/payments/initialize        ← Start payment for order
GET    /api/v1/payments/:id               ← Payment detail
POST   /api/v1/payments/webhook/:provider ← Provider webhook (public, verified)
POST   /api/v1/payments/:id/verify        ← Manually verify payment status
```

### Reviews

```
POST   /api/v1/reviews                    ← Submit review
GET    /api/v1/reviews/seller/:sellerId   ← Reviews for a seller
GET    /api/v1/reviews/listing/:listingId ← Reviews for a listing
DELETE /api/v1/reviews/:id                ← Delete own review
```

### Reports

```
POST   /api/v1/reports                    ← Submit report
GET    /api/v1/reports/me                 ← My submitted reports
```

### Promotions

```
GET    /api/v1/promotions/packages        ← Available promotion packages
POST   /api/v1/promotions                 ← Purchase promotion for listing
GET    /api/v1/promotions/me              ← My active promotions
```

### AI

```
POST   /api/v1/ai/listing-assist          ← AI listing generation
POST   /api/v1/ai/buyer-assist            ← AI buyer assistant
```

### Admin (ADMIN / MODERATOR / SUPER_ADMIN only)

```
GET    /api/v1/admin/dashboard/stats      ← KPI metrics
GET    /api/v1/admin/users                ← All users
GET    /api/v1/admin/users/:id            ← User detail
PATCH  /api/v1/admin/users/:id/status     ← Change account status
GET    /api/v1/admin/sellers              ← All sellers
PATCH  /api/v1/admin/sellers/:id/verify   ← Approve/reject verification
GET    /api/v1/admin/listings             ← All listings (with filters)
PATCH  /api/v1/admin/listings/:id/status  ← Approve/reject listing
GET    /api/v1/admin/reports              ← All reports
PATCH  /api/v1/admin/reports/:id          ← Resolve report
GET    /api/v1/admin/orders               ← All orders
GET    /api/v1/admin/payments             ← All payments
GET    /api/v1/admin/categories           ← Manage categories
POST   /api/v1/admin/categories           ← Create category
PATCH  /api/v1/admin/categories/:id       ← Update category
DELETE /api/v1/admin/categories/:id       ← Delete category
GET    /api/v1/admin/audit-logs           ← Audit log
GET    /api/v1/admin/ai-usage             ← AI usage statistics
GET    /api/v1/admin/settings             ← System settings
PATCH  /api/v1/admin/settings/:key        ← Update system setting
```

---

## Security Headers

Every response includes:

```
X-Content-Type-Options: nosniff
X-Frame-Options: DENY
X-XSS-Protection: 1; mode=block
Strict-Transport-Security: max-age=31536000; includeSubDomains
Content-Security-Policy: default-src 'self'
Referrer-Policy: strict-origin-when-cross-origin
X-Request-ID: req_01abc...
```

---

## CORS Policy

```
Allowed Origins (development):  http://localhost:5173, http://localhost:5174
Allowed Origins (production):   https://ethiopian-market.com, https://admin.ethiopian-market.com
Allowed Methods:                GET, POST, PATCH, DELETE, OPTIONS
Allowed Headers:                Content-Type, Authorization, Accept-Language, X-Request-ID
Expose Headers:                 X-Request-ID, X-RateLimit-Remaining
Credentials:                    true (for cookie-based sessions if applicable)
```

---

## Webhook Security

Payment provider webhooks must:

1. Arrive at `/api/v1/payments/webhook/:provider`
2. Include provider-specific signature header (e.g., `X-Chapa-Signature`)
3. Be validated using HMAC before any business logic executes
4. Idempotency: the same webhook event must be handled only once (check `providerTransactionId` in DB)
