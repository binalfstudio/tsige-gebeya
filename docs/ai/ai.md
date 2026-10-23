# AI Architecture

## Ethiopian AI-Powered Marketplace

---

## Guiding Principle

AI is an **intelligence layer**, not the source of truth.

The marketplace database (PostgreSQL) is always the system of record.

AI enhances user experience — it never bypasses business rules, security, or data validation.

---

## Core AI Safety Rule

**AI must never invent product facts.**

If the AI does not know a value, it must return:

```json
{
  "value": null,
  "confidence": "unknown"
}
```

Or list the unknown information in:

```json
"missingInformation": ["battery health", "warranty status"]
```

The AI must never fabricate:
- Warranties
- Battery health percentages
- Authenticity / originality claims
- Ownership history
- Condition assessments (unless based on seller input)
- Specifications not mentioned by the seller
- Prices
- Location (unless explicitly stated)

The seller reviews ALL AI-generated content before publishing. The system makes this mandatory at the UI level.

---

## AI Access Architecture

AI is **only accessible through the backend**. No AI provider API key is ever sent to or called from:
- React (web)
- React Native (mobile)
- Admin frontend

```
Client
  │
  ▼
Backend API (/api/v1/ai/...)
  │
  ▼
AI Service Layer
  │
  ▼
AI Provider (Gemini / OpenAI / Claude)
  │
  ▼
Structured JSON response
  │
  ▼
Zod validation
  │
  ▼
Backend stores / returns to client
```

---

## AI Service Abstraction

The AI module exposes a provider-agnostic interface:

```typescript
interface AIProvider {
  generateStructuredOutput<T>(options: {
    systemPrompt: string
    userPrompt: string
    schema: ZodSchema<T>
    images?: Buffer[]
    temperature?: number
    maxTokens?: number
  }): Promise<AIProviderResult<T>>
}

interface AIProviderResult<T> {
  data: T
  promptTokens: number
  completionTokens: number
  totalTokens: number
  durationMs: number
}
```

Switching from Gemini to OpenAI to Claude requires only a new provider implementation — no changes to any business module.

### AI Service Assistants

```
AIService
  │
  ├── ListingAssistant
  │     └── generateListing(input): ListingDraft
  │
  ├── BuyerAssistant
  │     └── findListings(query, searchResults): RecommendationResult
  │
  ├── ModerationAssistant
  │     └── analyzeListing(listing): ModerationSignal
  │
  ├── RecommendationAssistant (future)
  │     └── recommendForUser(userId, context): Listing[]
  │
  └── MarketingAssistant (future)
        └── generatePromotionCopy(listing): MarketingCopy
```

---

## AI Listing Assistant (Milestone 9 — Phase 1)

This is the first AI feature to implement.

### Purpose

Help sellers create high-quality listings from natural-language descriptions — in English, Amharic, or a mix of both.

### Input

```typescript
interface ListingAssistInput {
  rawText: string         // Seller's natural-language description
  images?: Buffer[]       // Optional product photos
  language: 'en' | 'am' | 'mixed'
}
```

### Example Input

```
"Samsung S24 256GB ጥቁር ነው።
6 ወር ተጠቅሜበታል።
በጣም ጥሩ ሁኔታ።
45000 ብር"
```

### Output Schema (Zod-validated)

```typescript
const ListingDraftSchema = z.object({
  suggestedCategory: z.object({
    name: z.string(),
    confidence: z.enum(['high', 'medium', 'low', 'unknown'])
  }),
  title: z.object({
    en: z.string(),
    am: z.string().nullable()
  }),
  description: z.object({
    en: z.string(),
    am: z.string().nullable()
  }),
  price: z.object({
    value: z.number().nullable(),
    currency: z.literal('ETB'),
    confidence: z.enum(['high', 'medium', 'low', 'unknown'])
  }),
  condition: z.object({
    value: z.enum(['NEW', 'LIKE_NEW', 'GOOD', 'FAIR', 'FOR_PARTS']).nullable(),
    confidence: z.enum(['high', 'medium', 'low', 'unknown'])
  }),
  attributes: z.array(z.object({
    key: z.string(),
    label: z.string(),
    value: z.union([z.string(), z.number(), z.boolean()]).nullable(),
    confidence: z.enum(['high', 'medium', 'low', 'unknown'])
  })),
  tags: z.array(z.string()),
  missingInformation: z.array(z.string()),
  qualitySuggestions: z.array(z.string())
})
```

### Example Output

```json
{
  "suggestedCategory": {
    "name": "Phones",
    "confidence": "high"
  },
  "title": {
    "en": "Samsung Galaxy S24 256GB - Black",
    "am": "ሳምሱንግ ጋላክሲ ኤስ24 256GB - ጥቁር"
  },
  "description": {
    "en": "Samsung Galaxy S24 in black. Used for 6 months. In very good condition.",
    "am": "ሳምሱንግ ጋላክሲ ኤስ24 ጥቁር ቀለም። 6 ወር ጥቅም ላይ ውሏል። በጣም ጥሩ ሁኔታ ውስጥ ነው።"
  },
  "price": {
    "value": 45000,
    "currency": "ETB",
    "confidence": "high"
  },
  "condition": {
    "value": "LIKE_NEW",
    "confidence": "medium"
  },
  "attributes": [
    { "key": "brand", "label": "Brand", "value": "Samsung", "confidence": "high" },
    { "key": "model", "label": "Model", "value": "Galaxy S24", "confidence": "high" },
    { "key": "storage_gb", "label": "Storage", "value": 256, "confidence": "high" },
    { "key": "color", "label": "Color", "value": "Black", "confidence": "high" },
    { "key": "battery_health", "label": "Battery Health", "value": null, "confidence": "unknown" },
    { "key": "ram_gb", "label": "RAM", "value": null, "confidence": "unknown" }
  ],
  "tags": ["samsung", "galaxy", "s24", "smartphone", "android"],
  "missingInformation": [
    "Battery health percentage",
    "RAM specification",
    "Box and accessories included",
    "Reason for selling"
  ],
  "qualitySuggestions": [
    "Add battery health percentage to attract more buyers",
    "Mention if original box and charger are included",
    "Upload at least 3 photos from different angles"
  ]
}
```

### Seller Review Requirement

The UI **must** present this output as a draft for seller review. The seller:
- Confirms or edits each field
- Sees which fields were AI-suggested vs. user-provided
- Acknowledges that listing information is accurate before publishing
- Cannot publish without this review step

---

## AI Buyer Assistant (Milestone 9 — Phase 2)

### Purpose

Help buyers find relevant listings using natural language.

### Key Constraint

The AI uses the **marketplace database as its source of truth**. It does NOT answer from its training data.

### Flow

```
Buyer: "I need a laptop for programming under 40,000 birr"
  │
  ▼
BuyerAssistant.parseQuery(input)
→ {
    category: "Computers",
    maxPrice: 40000,
    currency: "ETB",
    requirements: ["programming", "development"],
    minRAM: 8,      // inferred
    keywords: ["laptop", "computer"]
  }
  │
  ▼
SearchService.search(parsedQuery)
→ [Real listings from DB]
  │
  ▼
BuyerAssistant.rankAndExplain(listings, requirements)
→ [
    {
      listing: { ... },
      relevanceScore: 0.92,
      explanation: "16GB RAM makes this suitable for running development tools..."
    }
  ]
  │
  ▼
Return to client
```

### Important

The AI cannot recommend listings that don't exist in the database. It can only explain and rank real results.

---

## AI Moderation Assistant (Milestone 9 — Phase 3)

### Purpose

Pre-screen listings before or after publishing to detect issues.

### Signals Detected

| Signal | Action |
|---|---|
| Prohibited items | Flag for human review |
| Spam / duplicate description | Flag for review |
| Suspicious pricing (too low/high for category) | Flag for review |
| Inappropriate content in description | Flag for review |
| Misleading category | Suggest correct category |

### Important

AI moderation **flags** — it does NOT automatically remove listings or ban users.

Every moderation action is reviewed by a human moderator.

All AI moderation decisions are logged in `ModerationAction` with `source: "AI"`.

---

## AI Usage Tracking

Every AI call is logged in the `ai_requests` table:

```typescript
await prisma.aIRequest.create({
  data: {
    userId: req.user.id,
    type: 'LISTING_GENERATION',
    provider: 'gemini-1.5-pro',
    promptTokens: result.promptTokens,
    completionTokens: result.completionTokens,
    totalTokens: result.totalTokens,
    durationMs: result.durationMs,
    success: true
  }
})
```

This enables:
- Cost monitoring
- Per-user rate limiting
- AI performance analysis
- Provider comparison

---

## AI Rate Limits

| Feature | Limit |
|---|---|
| Listing Assistant | 20 uses per seller per day |
| Buyer Assistant | 50 queries per user per day |
| Moderation | Automated (not user-triggered) |

---

## Prompt Engineering Principles

1. System prompt defines persona and output format
2. User input is sanitized before embedding in prompt
3. Output format is always JSON with a defined schema
4. Temperature is set low (0.2–0.4) for structured generation tasks
5. Prompts include explicit instructions not to invent facts
6. For Amharic/mixed input: the prompt instructs the model to understand both languages and generate output in both

### Example System Prompt (Listing Assistant)

```
You are an expert marketplace listing assistant for an Ethiopian marketplace.

Your job is to help sellers create accurate product listings from their natural-language descriptions.

Rules:
1. Extract only information explicitly mentioned in the seller's input.
2. If a field is not mentioned, set value to null and confidence to "unknown".
3. NEVER invent specifications, battery health, warranty, condition, or price.
4. Generate both English and Amharic versions of title and description.
5. Return ONLY valid JSON matching the provided schema. No extra text.

Output JSON schema: [schema here]
```

---

## Provider Configuration

```typescript
// apps/api/src/shared/services/ai/ai.config.ts

export const aiConfig = {
  provider: process.env.AI_PROVIDER as 'gemini' | 'openai',
  model: process.env.AI_MODEL ?? 'gemini-1.5-pro',
  maxTokens: 4096,
  temperature: 0.3,
  timeout: 30000, // 30s
}
```

Provider selection is environment-driven — no code change needed to switch.
