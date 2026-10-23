# Authentication & Authorization

## Ethiopian AI-Powered Marketplace

---

## Overview

Authentication is implemented using **JWT (JSON Web Tokens)** with a **refresh token rotation** strategy. All authentication state is validated server-side.

---

## Authentication Flow

### Registration

```
POST /api/v1/auth/register
{
  "email": "user@example.com",       // or phone
  "phone": "+251911234567",          // Ethiopian format
  "password": "...",
  "firstName": "Abebe",
  "lastName": "Bekele"
}
```

1. Validate input (Zod schema)
2. Check email/phone not already registered
3. Hash password with bcrypt (cost factor 12)
4. Create `User` record with status `PENDING_VERIFICATION`
5. Assign `BUYER` role (default)
6. Generate and send verification OTP (email or SMS)
7. Return `{ success: true, message: "Verification sent" }`

No tokens are issued until verification is complete.

### Email/Phone Verification

```
POST /api/v1/auth/verify-email
{ "code": "123456" }
```

1. Validate OTP against hashed value in `Verification` table
2. Check OTP not expired
3. Mark user `emailVerified = true`, status → `ACTIVE`
4. Delete used verification record
5. Issue access + refresh tokens

### Login

```
POST /api/v1/auth/login
{ "email": "user@example.com", "password": "..." }
```

1. Find user by email or phone
2. Compare password with bcrypt
3. Check account status (reject if SUSPENDED, BANNED, DEACTIVATED)
4. If not verified, return `ACCOUNT_PENDING_VERIFICATION` error
5. Create `Session` record with hashed refresh token
6. Return `{ accessToken, refreshToken, user }`

### Access Token Validation (every protected request)

```
Authorization: Bearer <accessToken>
```

Middleware (`auth.middleware.ts`):

1. Extract token from `Authorization` header
2. Verify JWT signature and expiry
3. Extract `{ userId, roles }` from payload
4. Optionally check user status in DB (for critical endpoints)
5. Attach `req.user` = `{ id, roles }`

### Token Refresh

```
POST /api/v1/auth/refresh
{ "refreshToken": "..." }
```

1. Find session by hashed refresh token
2. Check session is active and not expired
3. **Detect reuse**: if token was already used (rotation), revoke ALL sessions for this user
4. Issue new access token + new refresh token
5. Update session with new hashed refresh token

### Logout

```
POST /api/v1/auth/logout
{ "refreshToken": "..." }
```

1. Find and delete the session record
2. Access token expires naturally (15 min)

---

## Token Design

### Access Token (JWT)

```json
{
  "sub": "user_id",
  "roles": ["BUYER", "SELLER"],
  "iat": 1727177400,
  "exp": 1727178300
}
```

- Signed with `HS256` using `JWT_SECRET`
- Expires in **15 minutes**
- Never stored in the database

### Refresh Token

- Cryptographically random 256-bit string (UUID v4 or `crypto.randomBytes(32).toString('hex')`)
- Stored in `sessions` table as **bcrypt hash** (not plaintext)
- Expires in **7 days**
- Rotated on every use (old token is invalidated, new one issued)
- Reuse detection: if a refresh token is used after rotation, all sessions are revoked (prevents token theft)

---

## Password Security

- Algorithm: **bcrypt** with cost factor **12**
- Minimum password length: 8 characters
- Password reset via time-limited one-use token (stored as hash in `Verification` table)
- Old password confirmed before change on settings page

---

## Role-Based Access Control (RBAC)

### Roles

| Role | Description |
|---|---|
| `BUYER` | Default role. Can browse, buy, favorite, message, review. |
| `SELLER` | Can also create listings, manage orders, access seller dashboard. |
| `ADMIN` | Manage users, listings, categories, reports. |
| `SUPER_ADMIN` | Full system access including system settings and all admin actions. |
| `MODERATOR` | Review reports, moderate listings and users. |
| `SUPPORT` | View user and order data. Cannot make destructive changes. |

A user can hold **multiple roles** simultaneously (e.g., a BUYER who is also a SELLER).

### Role Guards

Express middleware checks roles after authentication:

```typescript
// Only sellers can access this
router.post('/listings', authenticate, requireRole('SELLER'), createListing)

// Admins and moderators can access this
router.get('/admin/reports', authenticate, requireRole('ADMIN', 'MODERATOR', 'SUPER_ADMIN'), getReports)
```

### Ownership Guards

For resources owned by a user (listings, orders, etc.), the controller verifies that the authenticated user's ID matches the resource's owner:

```typescript
if (listing.sellerId !== req.user.id) {
  throw new ForbiddenError('LISTING_FORBIDDEN')
}
```

Admins bypass ownership checks for moderation purposes.

---

## Security Invariants

These rules must NEVER be violated:

1. Passwords are never stored in plain text
2. Passwords are never logged
3. Access tokens are never stored in the database
4. Refresh tokens are stored only as hashes
5. JWT secret is only in environment variables — never in code
6. Role checks are enforced server-side — frontend role display is cosmetic only
7. User status is checked before issuing tokens and on sensitive operations
8. Token reuse triggers full session revocation
9. Password reset tokens are single-use and time-limited
10. All authentication errors return generic messages (no user enumeration)

---

## Ethiopian Phone Number Support

Ethiopian phone numbers follow the format: `+251XXXXXXXXX` (9 digits after country code).

Examples: `+251911234567`, `+251920456789`

Validation regex:
```
/^\+251[79]\d{8}$/
```

Phone numbers are stored in E.164 format (`+251...`).

---

## Account States

```
PENDING_VERIFICATION  → ACTIVE          (after email/phone verified)
ACTIVE                → SUSPENDED       (admin action)
ACTIVE                → BANNED          (admin action)
SUSPENDED             → ACTIVE          (admin lifts suspension)
ACTIVE                → DEACTIVATED     (user self-deactivates)
```

Users in SUSPENDED, BANNED, or DEACTIVATED state cannot log in or use the API.

---

## Session Management

- Users can view their active sessions (device, last used, IP)
- Users can revoke individual sessions (logout from a device)
- Users can revoke all sessions (logout from all devices)
- Admins can terminate all sessions for a user (account suspension)

---

## Future Enhancements

- OAuth2 / Social login (Google) — addable without breaking existing auth
- 2FA (TOTP) — `totpSecret` field added to User when enabled
- Biometric authentication on mobile (Expo LocalAuthentication)
