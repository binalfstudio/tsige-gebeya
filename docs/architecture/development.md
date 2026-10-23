# Development Standards

## Ethiopian AI-Powered Marketplace

---

## Development Philosophy

1. **Inspect before you change.** Read existing files before modifying.
2. **No duplication.** One implementation per feature.
3. **No unnecessary files.** Every file must have a clear purpose.
4. **No speculative abstractions.** Build what is needed today.
5. **Correctness over speed.** A build that fails is worse than a slow build.
6. **A feature is complete only when**: implemented + typed + tested + integrated + build succeeds.

---

## TypeScript Rules

- `strict: true` in all `tsconfig.json` files
- No `any` — use `unknown` + type guards, proper generics, or explicit types
- No `@ts-ignore` — fix the type issue properly
- No implicit returns on non-void functions
- All function parameters and return types explicitly typed on public interfaces
- Use `interface` for object shapes, `type` for unions/intersections

---

## Code Organization

### Backend Module Structure

Each backend module follows this layout:

```
modules/<name>/
├── <name>.controller.ts  ← HTTP layer only. Calls service. Returns responses.
├── <name>.service.ts     ← Business logic. Calls Prisma. Throws domain errors.
├── <name>.routes.ts      ← Express Router. Wires middleware + controller.
├── <name>.types.ts       ← Module-specific types and interfaces.
└── <name>.test.ts        ← Unit + integration tests.
```

**Controllers** must not contain business logic. They:
- Parse request
- Call service
- Return response

**Services** must not import from other module controllers. Cross-module communication is via service-to-service calls.

**Routes** must not contain logic — only middleware chaining and controller binding.

---

### Error Handling

Use a custom `AppError` class hierarchy:

```typescript
class AppError extends Error {
  constructor(
    public readonly code: string,
    public readonly message: string,
    public readonly statusCode: number,
    public readonly details?: unknown
  ) { super(message) }
}

class NotFoundError extends AppError { ... }       // 404
class ForbiddenError extends AppError { ... }      // 403
class UnauthorizedError extends AppError { ... }   // 401
class ValidationError extends AppError { ... }     // 400
class ConflictError extends AppError { ... }       // 409
class BusinessError extends AppError { ... }       // 422
```

The global error middleware catches all errors and formats them into the standard error response envelope.

---

### Validation

All incoming request data (body, params, query) is validated with **Zod** schemas before reaching the controller.

```typescript
// Validation middleware pattern
const validate = (schema: ZodSchema) => (req, res, next) => {
  const result = schema.safeParse(req.body)
  if (!result.success) {
    throw new ValidationError('VALIDATION_ERROR', 'Invalid input', result.error.issues)
  }
  req.body = result.data
  next()
}
```

Zod schemas for shared types are defined in `packages/validation/` and reused between web, mobile, and API.

---

### Logging

Use **structured logging** (JSON format) with `pino`.

```typescript
logger.info({ requestId, userId, action: 'listing.created', listingId }, 'Listing created')
logger.error({ requestId, error: err.message, code: err.code }, 'Payment verification failed')
```

Rules:
- Never log passwords, tokens, or API keys
- Never log full request bodies containing sensitive fields
- Always include `requestId` in every log line
- Use appropriate log levels: `debug` (dev only), `info`, `warn`, `error`
- `error` level for all unexpected exceptions

---

### Database Query Patterns

**Avoid N+1 queries:**

```typescript
// Wrong — N+1
const listings = await prisma.listing.findMany()
for (const l of listings) {
  const images = await prisma.listingImage.findMany({ where: { listingId: l.id } })
}

// Correct — single query with include
const listings = await prisma.listing.findMany({
  include: { images: true, category: true }
})
```

**Pagination — always:**

```typescript
const listings = await prisma.listing.findMany({
  where: { status: 'ACTIVE' },
  skip: (page - 1) * limit,
  take: limit,
  orderBy: { publishedAt: 'desc' }
})
```

**Never return all records without a limit.**

---

## Git Conventions

### Branch Strategy

```
main          ← production-ready code only
develop       ← integration branch
feature/*     ← new features
fix/*         ← bug fixes
chore/*       ← tooling, deps, docs
```

### Commit Messages

Follow [Conventional Commits](https://www.conventionalcommits.org/):

```
feat(auth): add refresh token rotation
feat(listings): implement listing creation API
feat(ai): add AI listing assistant
fix(search): correct price range filter
fix(auth): handle expired token edge case
chore(deps): upgrade prisma to 5.x
docs(api): update listing endpoint docs
test(auth): add login integration tests
```

Format: `type(scope): description`

Types: `feat`, `fix`, `docs`, `test`, `chore`, `refactor`, `perf`, `ci`

### What Never Goes in Git

```
.env
*.env.*
*.key
*.pem
*.cert
secrets/
```

`.gitignore` covers all of these from day one.

---

## Testing Strategy

### Backend

- **Unit tests**: Pure service logic (mocked Prisma)
- **Integration tests**: Full API call through real DB (test database)
- **Framework**: Vitest (same config as web)

### Web/Admin

- **Component tests**: Vitest + React Testing Library
- **Focus**: forms, auth flows, listing creation, search

### Mobile

- **Component tests**: Jest + React Native Testing Library
- **Focus**: auth, listing browse, image upload flow

### End-to-End (Phase 4+)

- **Framework**: Playwright (web)
- **Critical flows**: register → sell → buy → review

---

## Environment Variables

All configuration comes from environment variables. Never hardcode.

```typescript
// apps/api/src/config/index.ts
import { z } from 'zod'

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'staging', 'production']),
  PORT: z.coerce.number().default(4000),
  DATABASE_URL: z.string().url(),
  JWT_SECRET: z.string().min(32),
  JWT_REFRESH_SECRET: z.string().min(32),
  AI_PROVIDER: z.enum(['gemini', 'openai']).default('gemini'),
  AI_API_KEY: z.string(),
  STORAGE_PROVIDER: z.enum(['r2', 's3', 'cloudinary']).default('r2'),
  // ...
})

export const config = envSchema.parse(process.env)
```

If a required env var is missing, the app fails at startup with a clear error — not at runtime.

---

## Performance Checklist

Before merging any PR touching data-fetching:

- [ ] Does this query use pagination?
- [ ] Does this query have an N+1 risk? (use `include`)
- [ ] Does this query filter on an indexed column?
- [ ] Does this query return only the fields the client needs? (use `select`)
- [ ] If the result is expensive, should it be cached?

---

## Dependency Management

Before adding a new package:

1. Is it actively maintained? (recent releases, open issues addressed)
2. Is it production-proven?
3. Can we avoid it with a standard library?
4. What is the bundle size impact? (for frontend packages)
5. Does it have TypeScript types?

Use **exact versions** in dependencies (not `^` or `~`):

```json
"express": "4.19.2"   ✓
"express": "^4.19.2"  ✗ (in production apps)
```

---

## Code Review Checklist

- [ ] Types are explicit (no `any`)
- [ ] All inputs validated
- [ ] Errors handled explicitly
- [ ] No business logic in controllers
- [ ] No hardcoded secrets or config
- [ ] Pagination used for list endpoints
- [ ] No obvious N+1 queries
- [ ] Tests written for new functionality
- [ ] Build passes: `pnpm typecheck && pnpm test && pnpm build`
