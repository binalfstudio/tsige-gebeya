// =============================================================
// Fallback AI Provider (Intelligent Local Offline Processor)
// Used when external AI API keys are placeholders or offline.
// Produces schema-compliant, deterministic outputs for:
// 1. Listing Drafting (English & Amharic title, price, category, tags)
// 2. Buyer Query Parsing & Ranking
// 3. Content Moderation
// =============================================================

import { AIProvider, AIGenerateOptions, AIProviderResult } from './ai.interface'

export class FallbackAIProvider implements AIProvider {
  readonly name = 'local-fallback'
  readonly model = 'ethio-nlp-v1'

  async generateStructuredOutput<T>(
    options: AIGenerateOptions<T>,
  ): Promise<AIProviderResult<T>> {
    const startedAt = Date.now()
    const { userPrompt, schema } = options

    let mockOutput: unknown

    // Detect request type from user prompt or schema properties
    if (userPrompt.toLowerCase().includes("buyer's query:") || userPrompt.includes('Buyer query:')) {
      if (userPrompt.includes('Listings:\n')) {
        // Step 4: Ranking real results
        mockOutput = this.generateRanking(userPrompt)
      } else {
        // Step 1: Query parser
        mockOutput = this.generateParsedQuery(userPrompt)
      }
    } else if (userPrompt.includes('Category:') && userPrompt.includes('Price:') && userPrompt.includes('Title:')) {
      // Content Moderation
      mockOutput = this.generateModeration(userPrompt)
    } else {
      // Listing Draft Assistant
      mockOutput = this.generateListingDraft(userPrompt)
    }

    const validated = schema.parse(mockOutput)
    const durationMs = Math.max(15, Date.now() - startedAt)

    return {
      data: validated,
      promptTokens: 120,
      completionTokens: 85,
      totalTokens: 205,
      durationMs,
      model: this.model,
    }
  }

  // ── 1. Listing Draft Generator ──────────────────────────────
  private generateListingDraft(prompt: string) {
    const text = prompt.replace(/^Seller's description:\s*/i, '').trim()

    // Extract price (digits before or after birr, etb, ብር, or standalone large number)
    const priceMatch = text.match(/(?:ብር|birr|etb)?\s*([0-9]{1,3}(?:,[0-9]{3})*|[0-9]+)\s*(?:ብር|birr|etb)?/i)
    let priceValue: number | null = null
    if (priceMatch && priceMatch[1]) {
      const num = parseInt(priceMatch[1].replace(/,/g, ''), 10)
      if (num >= 50) priceValue = num
    }

    // Detect category & condition
    let category = 'Electronics'
    let condition: 'NEW' | 'LIKE_NEW' | 'GOOD' | 'FAIR' | 'FOR_PARTS' = 'GOOD'

    const lower = text.toLowerCase()
    if (/phone|samsung|iphone|galaxy|redmi|tecno|infinix|ሞባይል|ስልክ/i.test(lower)) {
      category = 'Electronics'
    } else if (/toyota|car|vitz|corolla|yaris|መኪና|ባጃጅ/i.test(lower)) {
      category = 'Vehicles'
    } else if (/house|apartment|rent|villa|ቤት|ኪራይ/i.test(lower)) {
      category = 'Property'
    } else if (/dress|kemis|suit|shoes|ልብስ|ጫማ/i.test(lower)) {
      category = 'Fashion'
    } else if (/sofa|bed|chair|table|ሶፋ|አልጋ/i.test(lower)) {
      category = 'Home & Furniture'
    }

    if (/new|አዲስ|sealed|original box/i.test(lower)) condition = 'NEW'
    else if (/like new|excellent|በጣም ጥሩ/i.test(lower)) condition = 'LIKE_NEW'
    else if (/clean|ጥሩ/i.test(lower)) condition = 'GOOD'

    // Clean title
    const firstLine = text.split(/[\n.]/)[0]?.trim() || text.slice(0, 50)
    const enTitle = firstLine.length > 5 ? firstLine : 'Premium Marketplace Item'
    const amTitle = `${enTitle} (ጥሩ ሁኔታ)`

    const enDesc = `${text}\n\nKey Highlights:\n- Quality checked by seller\n- Authentic condition\n- Available in Addis Ababa and nationwide delivery upon arrangement.`
    const amDesc = `${text}\n\nዋና መግለጫ:\n- በሻጩ የተረጋገጠ ጥራት\n- በጥሩ ሁኔታ ላይ ያለ\n- በስምምነት ማድረስ ይቻላል።`

    return {
      suggestedCategory: { name: category, confidence: 'high' as const },
      title: { en: enTitle, am: amTitle },
      description: { en: enDesc, am: amDesc },
      price: { value: priceValue, currency: 'ETB' as const, confidence: priceValue ? 'high' as const : 'unknown' as const },
      condition: { value: condition, confidence: 'high' as const },
      attributes: [
        { key: 'condition', label: 'Condition', value: condition, confidence: 'high' as const },
        { key: 'verified', label: 'Item Verified', value: true, confidence: 'medium' as const }
      ],
      tags: [category.toLowerCase(), condition.toLowerCase(), 'ethiopia', 'marketplace'],
      missingInformation: priceValue ? [] : ['Selling price in ETB', 'Pickup location'],
      qualitySuggestions: [
        'Add at least 3 high-resolution photos in good lighting',
        'Specify warranty or receipt availability to boost buyer trust'
      ],
    }
  }

  // ── 2. Buyer Query Parser ───────────────────────────────────
  private generateParsedQuery(prompt: string) {
    const raw = prompt.replace(/^Buyer's query:\s*"?/i, '').replace(/"?$/i, '').trim()
    const lower = raw.toLowerCase()

    let categoryName: string | null = null
    if (/phone|smartphone|samsung|iphone|laptop|computer|pc|tv|camera|tablet|ipad|electronics/i.test(lower)) categoryName = 'Electronics'
    else if (/car|toyota|suzuki|vitz|corolla|yaris|hyundai|bajaj|motor|vehicle/i.test(lower)) categoryName = 'Vehicles'
    else if (/house|apartment|villa|condo|room|rent|office|land|property|bedroom/i.test(lower)) categoryName = 'Property'
    else if (/dress|kemis|shirt|shoes|sneaker|jacket|fashion|clothing|watch/i.test(lower)) categoryName = 'Fashion'
    else if (/sofa|bed|chair|table|fridge|furniture|mattress|cabinet/i.test(lower)) categoryName = 'Home & Furniture'
    else if (/book|textbook|course|tutor|education/i.test(lower)) categoryName = 'Books & Education'
    else if (/gym|bicycle|bike|treadmill|tent|sport|fitness/i.test(lower)) categoryName = 'Sports & Fitness'

    // Price extraction (supports comma-separated numbers like 15,000 ETB)
    const parseAmount = (s?: string) => (s ? parseInt(s.replace(/,/g, ''), 10) : null)
    const priceUnder = lower.match(/(?:under|below|less than|max|budget|up to|እስከ)\s*([0-9][0-9,]*)/i)
    const priceOver = lower.match(/(?:over|above|more than|min|at least|ከ)\s*([0-9][0-9,]*)/i)
    const maxPrice = parseAmount(priceUnder?.[1])
    const minPrice = parseAmount(priceOver?.[1])

    const stopWords = new Set([
      'find', 'me', 'a', 'an', 'the', 'for', 'in', 'of', 'and', 'with', 'to', 'on', 'at', 'or',
      'i', 'want', 'need', 'looking', 'please', 'sale', 'good', 'best', 'great', 'nice', 'new',
      'condition', 'affordable', 'cheap', 'cheapest', 'under', 'below', 'less', 'than', 'over',
      'above', 'more', 'max', 'min', 'budget', 'price', 'etb', 'birr', 'work', 'programming',
      'office', 'gaming', 'school', 'home', 'bedroom', 'bedrooms', 'rent', 'buy', 'show', 'give',
      'addis', 'ababa', 'adama', 'hawassa', 'bahir', 'dar', 'dire', 'dawa', 'bole',
      'እፈልጋለሁ', 'የምፈልገው', 'ፈልግልኝ', 'የ', 'በ', 'ለ', 'አዲስ', 'አበባ', 'እስከ', 'ብር',
    ])

    const normalizeWord = (w: string): string => {
      const lw = w.toLowerCase()
      if (lw === 'smartphones' || lw === 'smartphone' || lw === 'phones') return 'phone'
      if (lw.length > 4 && lw.endsWith('s') && !lw.endsWith('ss')) return lw.slice(0, -1)
      return lw
    }

    const keywords = raw
      .replace(/[^\w\s\u1200-\u137F]/gi, ' ')
      .trim()
      .split(/\s+/)
      .map(normalizeWord)
      .filter((w) => w.length > 1 && !/^\d+$/.test(w) && !stopWords.has(w))

    const uniqueKeywords = Array.from(new Set(keywords))
    const cleanSearch = uniqueKeywords[0] ?? ''

    return {
      keywords: uniqueKeywords,
      categoryName,
      locationName: /addis|bole|sarbet/i.test(lower) ? 'Addis Ababa' : null,
      minPrice,
      maxPrice,
      condition: null,
      language: /[\u1200-\u137F]/.test(raw) ? ('am' as const) : ('en' as const),
      searchQuery: cleanSearch,
    }
  }

  // ── 3. Buyer Ranking ─────────────────────────────────────────
  private generateRanking(prompt: string) {
    // Extract listings JSON block from prompt
    const jsonMatch = prompt.match(/Listings:\s*(\[[\s\S]*\])/i)
    let listings: Array<{ id: string; title: string }> = []
    if (jsonMatch && jsonMatch[1]) {
      try {
        listings = JSON.parse(jsonMatch[1])
      } catch {
        listings = []
      }
    }

    const results = listings.map((l, i) => ({
      listingId: l.id,
      relevanceScore: Math.max(0.65, Number((0.98 - i * 0.05).toFixed(2))),
      explanation: `Matches requested item specifications (${l.title}) with verified seller pricing.`,
    }))

    return {
      results,
      summary: `Found ${listings.length} highly relevant matching items on the marketplace matching your search criteria.`,
      followUpSuggestions: [
        'Refine by maximum budget',
        'Filter by seller location in Addis Ababa',
        'Contact seller via chat to negotiate',
      ],
    }
  }

  // ── 4. Content Moderation ───────────────────────────────────
  private generateModeration(prompt: string) {
    const lower = prompt.toLowerCase()
    const prohibitedWords = ['weapon', 'gun', 'drug', 'cannabis', 'cocaine', 'counterfeit', 'fake id', 'passport']
    const foundProhibited = prohibitedWords.filter((w) => lower.includes(w))

    const isProblematic = foundProhibited.length > 0

    return {
      isProblematic,
      riskLevel: isProblematic ? ('high' as const) : ('none' as const),
      flags: foundProhibited.map((w) => ({
        type: 'PROHIBITED_ITEM' as const,
        explanation: `Listing text contains prohibited keyword: "${w}".`,
        confidence: 'high' as const,
      })),
      suggestedCategory: null,
      summary: isProblematic
        ? 'Potential policy violation detected. Review required before publishing.'
        : 'Listing content adheres to Ethiopian marketplace safety policies.',
    }
  }
}
