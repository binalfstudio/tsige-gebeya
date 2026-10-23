# Payments Architecture

## Ethiopian AI-Powered Marketplace

---

## Design Principle

Payment logic is **provider-agnostic**. Adding a new Ethiopian payment provider (Chapa, Telebirr, CBE Birr) requires only implementing the `PaymentProvider` interface — no changes to order, listing, or frontend logic.

---

## Payment Provider Interface

```typescript
interface PaymentPayload {
  amount: number
  currency: 'ETB' | 'USD'
  orderId: string
  customerEmail?: string
  customerPhone?: string
  customerName?: string
  description: string
  callbackUrl: string
  returnUrl: string
  metadata?: Record<string, string>
}

interface PaymentSession {
  checkoutUrl: string
  transactionId: string
  providerReference: string
  expiresAt: Date
}

interface PaymentVerification {
  transactionId: string
  status: 'COMPLETED' | 'FAILED' | 'PENDING' | 'REFUNDED'
  amount: number
  currency: string
  paidAt?: Date
  rawResponse: unknown
}

interface WebhookEvent {
  transactionId: string
  event: 'payment.success' | 'payment.failed' | 'payment.refunded'
  amount: number
  currency: string
  metadata?: Record<string, string>
}

interface RefundResult {
  refundId: string
  status: 'SUCCESS' | 'PENDING' | 'FAILED'
  amount: number
}

interface PaymentProvider {
  initializePayment(payload: PaymentPayload): Promise<PaymentSession>
  verifyPayment(transactionId: string): Promise<PaymentVerification>
  handleWebhook(payload: unknown, signature: string): Promise<WebhookEvent>
  refundPayment(transactionId: string, amount?: number): Promise<RefundResult>
}
```

---

## Payment Flow

```
1. Buyer places order
   POST /api/v1/orders
   → Order created with status: PENDING

2. Buyer initiates payment
   POST /api/v1/payments/initialize
   { orderId, provider: "CHAPA" }
   → Backend creates Payment record (status: PENDING)
   → Backend calls provider.initializePayment(...)
   → Provider returns checkoutUrl
   ← Client receives { checkoutUrl, transactionRef }

3. Buyer completes payment on provider's page

4. Provider sends webhook
   POST /api/v1/payments/webhook/chapa
   → Backend validates webhook signature (HMAC)
   → Backend calls provider.verifyPayment(transactionId)
   → Verification confirms success
   → Payment status → COMPLETED
   → Order status → CONFIRMED
   → Notifications sent to buyer and seller

5. Dispute / fallback
   POST /api/v1/payments/:id/verify
   → Re-calls provider.verifyPayment()
   → Updates status if changed
```

---

## Security Rules

1. **Never trust client-reported payment success.** The backend always calls `verifyPayment()` with the provider API before marking any order as paid.

2. **Webhook signature validation.** Every webhook must be validated using HMAC before any business logic runs.

3. **Idempotency.** Duplicate webhook events for the same `transactionId` are ignored (check `providerTransactionId` unique constraint).

4. **Audit trail.** Every payment event (webhook receipt, verification attempt, status change) is logged in `PaymentTransaction` with full raw payload.

5. **Backend calculates price.** The `totalAmount` on an Order is always calculated from the database listing price — never from client input.

---

## Ethiopian Payment Providers

### Chapa (Priority 1)

Chapa is the leading Ethiopian payment gateway.

- API: `https://api.chapa.co/v1/`
- Supports: Telebirr, CBE Birr, Amole, credit/debit cards
- Webhook: HMAC-SHA256 signature validation

### Telebirr (Priority 2)

Telebirr is Ethio Telecom's mobile money service — widely used.

### CBE Birr (Priority 3)

Commercial Bank of Ethiopia mobile payment.

---

## Refunds

Refunds are initiated by admins only (not buyers directly — requires dispute resolution).

Refund flow:
1. Admin reviews dispute
2. Admin approves refund in admin dashboard
3. Backend calls `provider.refundPayment(transactionId, amount?)`
4. Partial or full refund
5. Order status → `REFUNDED`
6. AuditLog entry created

---

## Currency

All amounts stored in `ETB` (Ethiopian Birr) by default.

`Decimal` type used in Prisma/PostgreSQL to avoid floating-point rounding errors on money.

---

## Promotion Payments

Listing promotions (featured, top listing) use the same payment infrastructure:

```
POST /api/v1/promotions
{ listingId, packageId }
→ Creates Promotion record (status: PENDING)
→ Initializes payment
→ On webhook success: Promotion → ACTIVE, sets listing.featuredUntil
```

---

## Future: Subscription Payments

Seller subscription plans (monthly/annual) will use the same provider interface with recurring payment support (where available from Ethiopian providers).
