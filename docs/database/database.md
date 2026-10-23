# Database Design

## Ethiopian AI-Powered Marketplace

**Database**: PostgreSQL 15+
**ORM**: Prisma

---

## Design Principles

- All primary keys are `UUID` (cuid2 via Prisma default) for scalability and non-enumerable IDs
- Every table has `createdAt`; mutable tables have `updatedAt`
- Foreign keys with explicit `ON DELETE` behavior
- Indexes only where query patterns justify them
- Soft deletes on user-visible content (listings, messages, users)
- Enums defined at the Prisma/DB level for type safety

---

## Enums

```prisma
enum UserRole {
  BUYER
  SELLER
  ADMIN
  SUPER_ADMIN
  MODERATOR
  SUPPORT
}

enum AccountStatus {
  ACTIVE
  SUSPENDED
  BANNED
  PENDING_VERIFICATION
  DEACTIVATED
}

enum VerificationType {
  EMAIL
  PHONE
  PASSWORD_RESET
}

enum ListingStatus {
  DRAFT
  PENDING_REVIEW
  ACTIVE
  SOLD
  EXPIRED
  REJECTED
  DELETED
}

enum ListingCondition {
  NEW
  LIKE_NEW
  GOOD
  FAIR
  FOR_PARTS
}

enum AttributeType {
  TEXT
  NUMBER
  BOOLEAN
  SELECT
  MULTI_SELECT
  DATE
}

enum OrderStatus {
  PENDING
  CONFIRMED
  PROCESSING
  SHIPPED
  DELIVERED
  COMPLETED
  CANCELLED
  REFUNDED
  DISPUTED
}

enum PaymentStatus {
  PENDING
  PROCESSING
  COMPLETED
  FAILED
  REFUNDED
  CANCELLED
}

enum PaymentProvider {
  CHAPA
  TELEBIRR
  STRIPE
  MANUAL
}

enum MessageStatus {
  SENT
  DELIVERED
  READ
  DELETED
}

enum NotificationType {
  MESSAGE_RECEIVED
  ORDER_CREATED
  ORDER_STATUS_CHANGED
  PAYMENT_RECEIVED
  LISTING_APPROVED
  LISTING_REJECTED
  LISTING_EXPIRED
  REVIEW_RECEIVED
  REPORT_ACTION_TAKEN
  PROMOTION_EXPIRING
  SYSTEM
}

enum ReportReason {
  PROHIBITED_ITEM
  SPAM
  DUPLICATE
  FRAUDULENT
  INAPPROPRIATE_CONTENT
  WRONG_CATEGORY
  OTHER
}

enum ReportStatus {
  PENDING
  UNDER_REVIEW
  RESOLVED_ACTION_TAKEN
  RESOLVED_NO_ACTION
  DISMISSED
}

enum ModerationActionType {
  LISTING_REMOVED
  LISTING_APPROVED
  LISTING_REJECTED
  USER_WARNED
  USER_SUSPENDED
  USER_BANNED
  REVIEW_REMOVED
  REPORT_RESOLVED
}

enum PromotionType {
  FEATURED
  TOP_LISTING
  SPONSORED
  URGENT
}

enum PromotionStatus {
  ACTIVE
  EXPIRED
  CANCELLED
}

enum SellerVerificationStatus {
  PENDING
  VERIFIED
  REJECTED
}

enum AIRequestType {
  LISTING_GENERATION
  BUYER_ASSIST
  MODERATION_CHECK
  RECOMMENDATION
  SEARCH_ASSIST
}

enum LocationLevel {
  REGION
  CITY
  SUB_CITY
  WOREDA
}

enum CurrencyCode {
  ETB
  USD
}
```

---

## Entity Definitions

---

### IDENTITY DOMAIN

---

#### User

Central identity record. A user can hold multiple roles simultaneously (buyer + seller, etc.).

```
Table: users
```

| Field | Type | Constraints | Description |
|---|---|---|---|
| id | String (cuid) | PK | Unique user identifier |
| email | String? | UNIQUE, nullable | Email address (optional if phone used) |
| phone | String? | UNIQUE, nullable | Ethiopian phone (+251...) |
| passwordHash | String | NOT NULL | bcrypt hashed password |
| firstName | String | NOT NULL | Given name |
| lastName | String | NOT NULL | Family name |
| avatarUrl | String? | nullable | Profile picture URL (object storage) |
| preferredLanguage | String | DEFAULT 'en' | 'en' or 'am' |
| status | AccountStatus | DEFAULT PENDING_VERIFICATION | Account state |
| emailVerified | Boolean | DEFAULT false | |
| phoneVerified | Boolean | DEFAULT false | |
| lastLoginAt | DateTime? | nullable | |
| createdAt | DateTime | DEFAULT now() | |
| updatedAt | DateTime | auto-update | |

**Constraints**:
- At least one of `email` or `phone` must be non-null (enforced in application layer)
- `email` unique where not null
- `phone` unique where not null

**Indexes**:
- `email` (for login lookup)
- `phone` (for login lookup)
- `status` (for admin queries)
- `createdAt` (for admin sorting)

**Relationships**:
- `roles` → UserRole[] (one-to-many)
- `sellerProfile` → SellerProfile? (one-to-one)
- `addresses` → Address[] (one-to-many)
- `sessions` → Session[] (one-to-many)
- `verifications` → Verification[] (one-to-many)
- `listings` → Listing[] (as seller)
- `favorites` → Favorite[]
- `sentMessages` → Message[]
- `orders` → Order[] (as buyer)
- `reviews` → Review[]
- `notifications` → Notification[]
- `auditLogs` → AuditLog[] (admin actions by this user)

---

#### UserRole

Allows a user to hold multiple roles.

```
Table: user_roles
```

| Field | Type | Constraints | Description |
|---|---|---|---|
| id | String (cuid) | PK | |
| userId | String | FK → users.id ON DELETE CASCADE | |
| role | UserRole | NOT NULL | |
| assignedAt | DateTime | DEFAULT now() | |
| assignedBy | String? | FK → users.id, nullable | Admin who assigned |

**Unique constraint**: `(userId, role)` — a user cannot hold the same role twice.

**Indexes**:
- `userId`
- `role`

---

#### SellerProfile

Extended profile for users who are sellers. Created when a user activates seller mode.

```
Table: seller_profiles
```

| Field | Type | Constraints | Description |
|---|---|---|---|
| id | String (cuid) | PK | |
| userId | String | FK → users.id ON DELETE CASCADE, UNIQUE | |
| businessName | String | NOT NULL | Display name for the store |
| businessName_am | String? | nullable | Amharic business name |
| description | String? | nullable | About the seller |
| description_am | String? | nullable | Amharic description |
| logoUrl | String? | nullable | Store logo (object storage) |
| bannerUrl | String? | nullable | Store banner image |
| rating | Decimal | DEFAULT 0.0 | Computed average rating |
| totalReviews | Int | DEFAULT 0 | Denormalized count |
| totalListings | Int | DEFAULT 0 | Denormalized count |
| totalSales | Int | DEFAULT 0 | Denormalized count |
| isVerified | Boolean | DEFAULT false | Verified seller badge |
| verificationStatus | SellerVerificationStatus | DEFAULT PENDING | |
| locationId | String? | FK → locations.id, nullable | Primary operating location |
| websiteUrl | String? | nullable | |
| socialLinks | Json? | nullable | { telegram, instagram, ... } |
| createdAt | DateTime | DEFAULT now() | |
| updatedAt | DateTime | auto-update | |

**Indexes**:
- `userId` (unique, for fast lookup)
- `isVerified`
- `rating`
- `locationId`

---

#### Address

User shipping/contact addresses.

```
Table: addresses
```

| Field | Type | Constraints | Description |
|---|---|---|---|
| id | String (cuid) | PK | |
| userId | String | FK → users.id ON DELETE CASCADE | |
| label | String | NOT NULL | e.g. "Home", "Work" |
| recipientName | String | NOT NULL | |
| phone | String | NOT NULL | Contact phone |
| locationId | String | FK → locations.id | |
| streetAddress | String | NOT NULL | Specific street/house |
| latitude | Float? | nullable | |
| longitude | Float? | nullable | |
| isDefault | Boolean | DEFAULT false | |
| createdAt | DateTime | DEFAULT now() | |
| updatedAt | DateTime | auto-update | |

**Indexes**:
- `userId`

---

#### Session

Refresh token storage. Enables token rotation and active session management.

```
Table: sessions
```

| Field | Type | Constraints | Description |
|---|---|---|---|
| id | String (cuid) | PK | |
| userId | String | FK → users.id ON DELETE CASCADE | |
| refreshTokenHash | String | NOT NULL | hashed refresh token |
| userAgent | String? | nullable | Browser/device info |
| ipAddress | String? | nullable | Encrypted/hashed for privacy |
| isActive | Boolean | DEFAULT true | |
| expiresAt | DateTime | NOT NULL | |
| createdAt | DateTime | DEFAULT now() | |
| lastUsedAt | DateTime? | nullable | |

**Indexes**:
- `userId`
- `isActive`
- `expiresAt` (for cleanup jobs)

---

#### Verification

Email/phone/password-reset verification codes.

```
Table: verifications
```

| Field | Type | Constraints | Description |
|---|---|---|---|
| id | String (cuid) | PK | |
| userId | String | FK → users.id ON DELETE CASCADE | |
| type | VerificationType | NOT NULL | |
| tokenHash | String | NOT NULL | hashed OTP / link token |
| expiresAt | DateTime | NOT NULL | |
| usedAt | DateTime? | nullable | null = not yet used |
| createdAt | DateTime | DEFAULT now() | |

**Indexes**:
- `userId`
- `type`
- `expiresAt` (cleanup)

---

### LOCATION DOMAIN

---

#### Location

Hierarchical Ethiopian location system. Self-referencing for Region → City → SubCity → Woreda.

```
Table: locations
```

| Field | Type | Constraints | Description |
|---|---|---|---|
| id | String (cuid) | PK | |
| name | String | NOT NULL | English name |
| name_am | String? | nullable | Amharic name |
| level | LocationLevel | NOT NULL | REGION, CITY, SUB_CITY, WOREDA |
| parentId | String? | FK → locations.id, nullable | null for regions |
| slug | String | UNIQUE | URL-friendly identifier |
| latitude | Float? | nullable | Center coordinates |
| longitude | Float? | nullable | Center coordinates |
| isActive | Boolean | DEFAULT true | |
| sortOrder | Int | DEFAULT 0 | Display ordering |

**Indexes**:
- `parentId`
- `level`
- `slug`
- `isActive`

---

### MARKETPLACE DOMAIN

---

#### Category

Database-driven category tree. Self-referencing for parent/child hierarchy.

```
Table: categories
```

| Field | Type | Constraints | Description |
|---|---|---|---|
| id | String (cuid) | PK | |
| name | String | NOT NULL | English name |
| name_am | String? | nullable | Amharic name |
| description | String? | nullable | |
| description_am | String? | nullable | |
| slug | String | UNIQUE | URL-friendly |
| parentId | String? | FK → categories.id, nullable | null = root category |
| iconUrl | String? | nullable | Category icon |
| imageUrl | String? | nullable | Category banner |
| sortOrder | Int | DEFAULT 0 | Display order |
| isActive | Boolean | DEFAULT true | |
| createdAt | DateTime | DEFAULT now() | |
| updatedAt | DateTime | auto-update | |

**Indexes**:
- `parentId`
- `slug`
- `isActive`

---

#### CategoryAttribute

Defines what attributes listings in a given category should have.

```
Table: category_attributes
```

| Field | Type | Constraints | Description |
|---|---|---|---|
| id | String (cuid) | PK | |
| categoryId | String | FK → categories.id ON DELETE CASCADE | |
| name | String | NOT NULL | English label e.g. "RAM" |
| name_am | String? | nullable | Amharic label |
| key | String | NOT NULL | Machine key e.g. "ram_gb" |
| type | AttributeType | NOT NULL | TEXT, NUMBER, SELECT, etc. |
| options | Json? | nullable | For SELECT/MULTI_SELECT: ["8GB","16GB","32GB"] |
| unit | String? | nullable | e.g. "GB", "km", "m²" |
| isRequired | Boolean | DEFAULT false | |
| isFilterable | Boolean | DEFAULT true | Show in search filters |
| sortOrder | Int | DEFAULT 0 | |
| isActive | Boolean | DEFAULT true | |

**Unique constraint**: `(categoryId, key)`

**Indexes**:
- `categoryId`
- `isFilterable`

---

#### Listing

Core marketplace listing.

```
Table: listings
```

| Field | Type | Constraints | Description |
|---|---|---|---|
| id | String (cuid) | PK | |
| sellerId | String | FK → users.id ON DELETE RESTRICT | |
| categoryId | String | FK → categories.id ON DELETE RESTRICT | |
| locationId | String | FK → locations.id ON DELETE RESTRICT | |
| title | String | NOT NULL | |
| title_am | String? | nullable | Amharic title |
| description | String | NOT NULL | |
| description_am | String? | nullable | Amharic description |
| price | Decimal | NOT NULL | |
| currency | CurrencyCode | DEFAULT ETB | |
| isNegotiable | Boolean | DEFAULT false | |
| condition | ListingCondition | NOT NULL | |
| status | ListingStatus | DEFAULT DRAFT | |
| slug | String | UNIQUE | SEO-friendly URL slug |
| tags | String[] | DEFAULT [] | Searchable tags |
| views | Int | DEFAULT 0 | Denormalized view count |
| favoritesCount | Int | DEFAULT 0 | Denormalized |
| latitude | Float? | nullable | Specific coordinates |
| longitude | Float? | nullable | |
| publishedAt | DateTime? | nullable | When activated |
| expiresAt | DateTime? | nullable | Auto-expiry date |
| featuredUntil | DateTime? | nullable | If promoted as featured |
| aiGenerated | Boolean | DEFAULT false | Was draft AI-assisted |
| createdAt | DateTime | DEFAULT now() | |
| updatedAt | DateTime | auto-update | |

**Indexes**:
- `sellerId`
- `categoryId`
- `locationId`
- `status`
- `price`
- `condition`
- `publishedAt`
- `expiresAt`
- `featuredUntil`
- `createdAt`
- GIN index on `tags` (for tag search)
- GIN index on `search_vector` (full-text search, generated column)

**Unique constraint**: `slug`

---

#### ListingAttribute

Stores the actual attribute values for a listing (EAV pattern for category-specific specs).

```
Table: listing_attributes
```

| Field | Type | Constraints | Description |
|---|---|---|---|
| id | String (cuid) | PK | |
| listingId | String | FK → listings.id ON DELETE CASCADE | |
| categoryAttributeId | String | FK → category_attributes.id ON DELETE CASCADE | |
| value | String | NOT NULL | Stored as string; parsed by type |
| createdAt | DateTime | DEFAULT now() | |

**Unique constraint**: `(listingId, categoryAttributeId)`

**Indexes**:
- `listingId`
- `categoryAttributeId`

---

#### ListingImage

Images for a listing, stored in object storage.

```
Table: listing_images
```

| Field | Type | Constraints | Description |
|---|---|---|---|
| id | String (cuid) | PK | |
| listingId | String | FK → listings.id ON DELETE CASCADE | |
| url | String | NOT NULL | Full URL in object storage |
| thumbnailUrl | String? | nullable | Resized thumbnail URL |
| width | Int? | nullable | |
| height | Int? | nullable | |
| sizeBytes | Int? | nullable | |
| isPrimary | Boolean | DEFAULT false | Main display image |
| sortOrder | Int | DEFAULT 0 | |
| createdAt | DateTime | DEFAULT now() | |

**Indexes**:
- `listingId`
- `isPrimary`

---

#### Favorite

Buyer bookmarks a listing.

```
Table: favorites
```

| Field | Type | Constraints | Description |
|---|---|---|---|
| id | String (cuid) | PK | |
| userId | String | FK → users.id ON DELETE CASCADE | |
| listingId | String | FK → listings.id ON DELETE CASCADE | |
| createdAt | DateTime | DEFAULT now() | |

**Unique constraint**: `(userId, listingId)` — cannot favorite the same listing twice.

**Indexes**:
- `userId`
- `listingId`

---

### COMMUNICATION DOMAIN

---

#### Conversation

A thread between buyer and seller, optionally about a specific listing.

```
Table: conversations
```

| Field | Type | Constraints | Description |
|---|---|---|---|
| id | String (cuid) | PK | |
| listingId | String? | FK → listings.id ON DELETE SET NULL, nullable | Context listing |
| lastMessageAt | DateTime? | nullable | For sorting |
| createdAt | DateTime | DEFAULT now() | |

**Indexes**:
- `listingId`
- `lastMessageAt`

---

#### ConversationParticipant

Which users are in a conversation.

```
Table: conversation_participants
```

| Field | Type | Constraints | Description |
|---|---|---|---|
| id | String (cuid) | PK | |
| conversationId | String | FK → conversations.id ON DELETE CASCADE | |
| userId | String | FK → users.id ON DELETE CASCADE | |
| unreadCount | Int | DEFAULT 0 | |
| isBlocked | Boolean | DEFAULT false | |
| lastReadAt | DateTime? | nullable | |
| joinedAt | DateTime | DEFAULT now() | |

**Unique constraint**: `(conversationId, userId)`

**Indexes**:
- `conversationId`
- `userId`

---

#### Message

Individual message in a conversation.

```
Table: messages
```

| Field | Type | Constraints | Description |
|---|---|---|---|
| id | String (cuid) | PK | |
| conversationId | String | FK → conversations.id ON DELETE CASCADE | |
| senderId | String | FK → users.id ON DELETE RESTRICT | |
| content | String | NOT NULL | Text content |
| status | MessageStatus | DEFAULT SENT | |
| isDeleted | Boolean | DEFAULT false | Soft delete |
| createdAt | DateTime | DEFAULT now() | |
| updatedAt | DateTime | auto-update | |

**Indexes**:
- `conversationId`
- `senderId`
- `createdAt`

---

#### Notification

In-app notifications.

```
Table: notifications
```

| Field | Type | Constraints | Description |
|---|---|---|---|
| id | String (cuid) | PK | |
| userId | String | FK → users.id ON DELETE CASCADE | |
| type | NotificationType | NOT NULL | |
| title | String | NOT NULL | |
| body | String | NOT NULL | |
| data | Json? | nullable | e.g. { listingId, orderId } |
| isRead | Boolean | DEFAULT false | |
| createdAt | DateTime | DEFAULT now() | |

**Indexes**:
- `userId`
- `isRead`
- `createdAt`

---

### COMMERCE DOMAIN

---

#### Order

A buyer placing an order for a listing.

```
Table: orders
```

| Field | Type | Constraints | Description |
|---|---|---|---|
| id | String (cuid) | PK | |
| buyerId | String | FK → users.id ON DELETE RESTRICT | |
| sellerId | String | FK → users.id ON DELETE RESTRICT | |
| listingId | String | FK → listings.id ON DELETE RESTRICT | |
| status | OrderStatus | DEFAULT PENDING | |
| totalAmount | Decimal | NOT NULL | Backend-calculated |
| currency | CurrencyCode | DEFAULT ETB | |
| deliveryAddressId | String? | FK → addresses.id, nullable | |
| notes | String? | nullable | Buyer note |
| completedAt | DateTime? | nullable | |
| cancelledAt | DateTime? | nullable | |
| cancellationReason | String? | nullable | |
| createdAt | DateTime | DEFAULT now() | |
| updatedAt | DateTime | auto-update | |

**Indexes**:
- `buyerId`
- `sellerId`
- `listingId`
- `status`
- `createdAt`

---

#### Payment

A payment record linked to an order.

```
Table: payments
```

| Field | Type | Constraints | Description |
|---|---|---|---|
| id | String (cuid) | PK | |
| orderId | String | FK → orders.id ON DELETE RESTRICT, UNIQUE | |
| provider | PaymentProvider | NOT NULL | |
| status | PaymentStatus | DEFAULT PENDING | |
| amount | Decimal | NOT NULL | |
| currency | CurrencyCode | DEFAULT ETB | |
| providerTransactionId | String? | nullable | Provider's reference ID |
| providerReference | String? | nullable | Provider's order reference |
| checkoutUrl | String? | nullable | Payment page URL |
| webhookData | Json? | nullable | Raw webhook payload (for audit) |
| verifiedAt | DateTime? | nullable | When backend verified |
| failureReason | String? | nullable | |
| createdAt | DateTime | DEFAULT now() | |
| updatedAt | DateTime | auto-update | |

**Indexes**:
- `orderId`
- `provider`
- `status`
- `providerTransactionId`

---

#### PaymentTransaction

Detailed log of every payment event (webhook calls, verification attempts).

```
Table: payment_transactions
```

| Field | Type | Constraints | Description |
|---|---|---|---|
| id | String (cuid) | PK | |
| paymentId | String | FK → payments.id ON DELETE CASCADE | |
| event | String | NOT NULL | e.g. "webhook.received", "verification.success" |
| payload | Json | NOT NULL | Full raw data |
| createdAt | DateTime | DEFAULT now() | |

**Indexes**:
- `paymentId`
- `createdAt`

---

### TRUST DOMAIN

---

#### Review

Buyer reviews a seller after completing an order.

```
Table: reviews
```

| Field | Type | Constraints | Description |
|---|---|---|---|
| id | String (cuid) | PK | |
| reviewerId | String | FK → users.id ON DELETE CASCADE | |
| sellerId | String | FK → seller_profiles.id ON DELETE CASCADE | |
| listingId | String? | FK → listings.id ON DELETE SET NULL, nullable | |
| orderId | String? | FK → orders.id ON DELETE SET NULL, nullable | |
| rating | Int | NOT NULL | 1–5 |
| title | String? | nullable | |
| content | String? | nullable | |
| isVerifiedPurchase | Boolean | DEFAULT false | |
| isDeleted | Boolean | DEFAULT false | Soft delete |
| createdAt | DateTime | DEFAULT now() | |
| updatedAt | DateTime | auto-update | |

**Unique constraint**: `(reviewerId, orderId)` — one review per order.

**Indexes**:
- `reviewerId`
- `sellerId`
- `listingId`
- `rating`
- `createdAt`

---

#### Report

User reports a listing or seller.

```
Table: reports
```

| Field | Type | Constraints | Description |
|---|---|---|---|
| id | String (cuid) | PK | |
| reporterId | String | FK → users.id ON DELETE CASCADE | |
| listingId | String? | FK → listings.id ON DELETE SET NULL, nullable | |
| reportedUserId | String? | FK → users.id ON DELETE SET NULL, nullable | |
| reason | ReportReason | NOT NULL | |
| details | String? | nullable | User description |
| status | ReportStatus | DEFAULT PENDING | |
| resolvedBy | String? | FK → users.id, nullable | Admin/Moderator |
| resolvedAt | DateTime? | nullable | |
| resolution | String? | nullable | Notes from moderator |
| createdAt | DateTime | DEFAULT now() | |
| updatedAt | DateTime | auto-update | |

**Indexes**:
- `reporterId`
- `listingId`
- `reportedUserId`
- `status`
- `createdAt`

---

#### SellerVerification

Seller identity/business verification documents.

```
Table: seller_verifications
```

| Field | Type | Constraints | Description |
|---|---|---|---|
| id | String (cuid) | PK | |
| sellerId | String | FK → seller_profiles.id ON DELETE CASCADE, UNIQUE | |
| status | SellerVerificationStatus | DEFAULT PENDING | |
| documentType | String | NOT NULL | e.g. "NATIONAL_ID", "TRADE_LICENSE" |
| documentUrl | String | NOT NULL | Object storage URL |
| reviewedBy | String? | FK → users.id, nullable | |
| reviewedAt | DateTime? | nullable | |
| rejectionReason | String? | nullable | |
| createdAt | DateTime | DEFAULT now() | |
| updatedAt | DateTime | auto-update | |

---

#### ModerationAction

Audit trail of every moderation decision.

```
Table: moderation_actions
```

| Field | Type | Constraints | Description |
|---|---|---|---|
| id | String (cuid) | PK | |
| moderatorId | String | FK → users.id ON DELETE RESTRICT | |
| actionType | ModerationActionType | NOT NULL | |
| targetListingId | String? | FK → listings.id ON DELETE SET NULL, nullable | |
| targetUserId | String? | FK → users.id ON DELETE SET NULL, nullable | |
| targetReportId | String? | FK → reports.id ON DELETE SET NULL, nullable | |
| reason | String | NOT NULL | |
| notes | String? | nullable | |
| createdAt | DateTime | DEFAULT now() | |

**Indexes**:
- `moderatorId`
- `actionType`
- `targetListingId`
- `targetUserId`
- `createdAt`

---

### BUSINESS DOMAIN

---

#### PromotionPackage

System-defined promotion products (admin configures these).

```
Table: promotion_packages
```

| Field | Type | Constraints | Description |
|---|---|---|---|
| id | String (cuid) | PK | |
| name | String | NOT NULL | e.g. "Featured 7 Days" |
| name_am | String? | nullable | |
| type | PromotionType | NOT NULL | |
| durationDays | Int | NOT NULL | |
| price | Decimal | NOT NULL | ETB |
| description | String? | nullable | |
| isActive | Boolean | DEFAULT true | |
| sortOrder | Int | DEFAULT 0 | |
| createdAt | DateTime | DEFAULT now() | |
| updatedAt | DateTime | auto-update | |

---

#### Promotion

An active promotion on a specific listing.

```
Table: promotions
```

| Field | Type | Constraints | Description |
|---|---|---|---|
| id | String (cuid) | PK | |
| listingId | String | FK → listings.id ON DELETE CASCADE | |
| sellerId | String | FK → users.id ON DELETE CASCADE | |
| packageId | String | FK → promotion_packages.id ON DELETE RESTRICT | |
| type | PromotionType | NOT NULL | |
| status | PromotionStatus | DEFAULT ACTIVE | |
| startedAt | DateTime | NOT NULL | |
| expiresAt | DateTime | NOT NULL | |
| amountPaid | Decimal | NOT NULL | |
| paymentId | String? | FK → payments.id, nullable | |
| createdAt | DateTime | DEFAULT now() | |

**Indexes**:
- `listingId`
- `sellerId`
- `status`
- `expiresAt`
- `type`

---

#### SellerSubscription

Future subscription plans for sellers.

```
Table: seller_subscriptions
```

| Field | Type | Constraints | Description |
|---|---|---|---|
| id | String (cuid) | PK | |
| sellerId | String | FK → users.id ON DELETE CASCADE | |
| plan | String | NOT NULL | e.g. "FREE", "BASIC", "PRO" |
| status | String | NOT NULL | ACTIVE, CANCELLED, EXPIRED |
| startedAt | DateTime | NOT NULL | |
| expiresAt | DateTime? | nullable | |
| paymentId | String? | FK → payments.id, nullable | |
| createdAt | DateTime | DEFAULT now() | |
| updatedAt | DateTime | auto-update | |

**Indexes**:
- `sellerId`
- `status`
- `expiresAt`

---

### AI DOMAIN

---

#### AIRequest

Every AI call from the backend is logged here.

```
Table: ai_requests
```

| Field | Type | Constraints | Description |
|---|---|---|---|
| id | String (cuid) | PK | |
| userId | String | FK → users.id ON DELETE SET NULL | |
| type | AIRequestType | NOT NULL | |
| provider | String | NOT NULL | e.g. "gemini-1.5-pro" |
| promptTokens | Int? | nullable | |
| completionTokens | Int? | nullable | |
| totalTokens | Int? | nullable | |
| durationMs | Int? | nullable | |
| success | Boolean | NOT NULL | |
| errorMessage | String? | nullable | |
| createdAt | DateTime | DEFAULT now() | |

**Indexes**:
- `userId`
- `type`
- `createdAt`
- `success`

---

#### AIListingGeneration

The specific output of an AI listing assistant run.

```
Table: ai_listing_generations
```

| Field | Type | Constraints | Description |
|---|---|---|---|
| id | String (cuid) | PK | |
| aiRequestId | String | FK → ai_requests.id ON DELETE CASCADE, UNIQUE | |
| sellerId | String | FK → users.id ON DELETE CASCADE | |
| rawInput | String | NOT NULL | Original seller input |
| generatedOutput | Json | NOT NULL | Full structured AI response |
| acceptedFields | Json? | nullable | Fields seller actually used |
| listingId | String? | FK → listings.id ON DELETE SET NULL, nullable | Resulting listing |
| createdAt | DateTime | DEFAULT now() | |

**Indexes**:
- `sellerId`
- `listingId`

---

### ADMINISTRATION DOMAIN

---

#### AuditLog

Immutable log of all important system actions. Never deleted.

```
Table: audit_logs
```

| Field | Type | Constraints | Description |
|---|---|---|---|
| id | String (cuid) | PK | |
| actorId | String? | FK → users.id ON DELETE SET NULL, nullable | Who did it |
| actorRole | String? | nullable | Role at time of action |
| action | String | NOT NULL | e.g. "LISTING_DELETED", "USER_BANNED" |
| entityType | String? | nullable | e.g. "Listing", "User" |
| entityId | String? | nullable | The affected entity ID |
| metadata | Json? | nullable | Additional context |
| ipAddress | String? | nullable | |
| userAgent | String? | nullable | |
| createdAt | DateTime | DEFAULT now() | |

**Indexes**:
- `actorId`
- `action`
- `entityType`
- `entityId`
- `createdAt`

---

#### SystemSetting

Key-value store for runtime configuration managed by admins.

```
Table: system_settings
```

| Field | Type | Constraints | Description |
|---|---|---|---|
| id | String (cuid) | PK | |
| key | String | UNIQUE, NOT NULL | Setting key |
| value | String | NOT NULL | Setting value (JSON-encoded) |
| description | String? | nullable | |
| updatedBy | String? | FK → users.id, nullable | Last admin to change |
| updatedAt | DateTime | auto-update | |

---

## Entity Relationship Summary

```
User
 ├── UserRole (1:N)
 ├── SellerProfile (1:1)
 │    ├── SellerVerification (1:1)
 │    └── Location (N:1)
 ├── Address (1:N)
 │    └── Location (N:1)
 ├── Session (1:N)
 ├── Verification (1:N)
 ├── Listing (1:N as seller)
 │    ├── Category (N:1)
 │    │    └── CategoryAttribute (1:N)
 │    ├── ListingAttribute (1:N) → CategoryAttribute
 │    ├── ListingImage (1:N)
 │    ├── Favorite (1:N)
 │    └── Location (N:1)
 ├── Favorite (1:N as buyer)
 ├── ConversationParticipant (1:N)
 │    └── Conversation (N:1)
 │         └── Message (1:N)
 ├── Notification (1:N)
 ├── Order (1:N as buyer)
 │    └── Payment (1:1)
 │         └── PaymentTransaction (1:N)
 └── Review (1:N)

Category
 └── Category (self: parent/child)

Location
 └── Location (self: parent/child — Region/City/SubCity/Woreda)

PromotionPackage
 └── Promotion (1:N)
      └── Listing (N:1)

AIRequest
 └── AIListingGeneration (1:1)

ModerationAction
 └── Report (N:1)

AuditLog (append-only)
```

---

## Index Strategy Summary

| Table | Indexed Columns | Reason |
|---|---|---|
| users | email, phone, status, createdAt | Login lookup, admin queries |
| listings | sellerId, categoryId, locationId, status, price, publishedAt, expiresAt, featuredUntil, search_vector (GIN), tags (GIN) | Core marketplace queries |
| listing_attributes | listingId, categoryAttributeId | Attribute joins |
| favorites | userId, listingId | Favorite lookups |
| messages | conversationId, senderId, createdAt | Chat queries |
| notifications | userId, isRead, createdAt | Notification feed |
| orders | buyerId, sellerId, status, createdAt | Order management |
| payments | orderId, status, providerTransactionId | Payment lookup |
| promotions | listingId, status, expiresAt, type | Featured listing queries |
| audit_logs | actorId, action, entityType, createdAt | Admin audit queries |
| ai_requests | userId, type, createdAt | AI usage monitoring |

---

## Notes on Normalization

- Listing `favoritesCount` and `views` are **denormalized** counters updated by the application layer. This avoids expensive COUNT queries on every listing load. A periodic background job can reconcile them with actual counts if needed.
- SellerProfile `rating`, `totalReviews`, `totalListings`, `totalSales` are denormalized for the same reason — recalculated when reviews/listings are added/removed.
- All denormalized fields should be treated as **read-only by clients** — never trust client-supplied values for these fields.
