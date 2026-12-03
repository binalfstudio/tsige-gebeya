// =============================================================
// useAI — AI feature hooks for web
// All AI calls go through the backend — no keys in the browser.
// =============================================================

import { useMutation } from '@tanstack/react-query'
import { api } from '@/lib/api'

// ── Types ─────────────────────────────────────────────────────

export type AIConfidence = 'high' | 'medium' | 'low' | 'unknown'

export interface ListingDraftAttribute {
  key:        string
  label:      string
  value:      string | number | boolean | null
  confidence: AIConfidence
}

export interface ListingDraft {
  suggestedCategory: { name: string; confidence: AIConfidence }
  title:       { en: string; am: string | null }
  description: { en: string; am: string | null }
  price:       { value: number | null; currency: 'ETB'; confidence: AIConfidence }
  condition:   { value: 'NEW' | 'LIKE_NEW' | 'GOOD' | 'FAIR' | 'FOR_PARTS' | null; confidence: AIConfidence }
  attributes:  ListingDraftAttribute[]
  tags:        string[]
  missingInformation: string[]
  qualitySuggestions: string[]
}

export interface BuyerAssistListing {
  id:             string
  title:          string
  titleAm:        string | null
  price:          number
  currency:       string
  condition:      string
  slug:           string
  images:         Array<{ url: string; thumbnailUrl: string | null }>
  location:       { name: string; nameAm: string | null }
  relevanceScore: number
  explanation:    string
}

export interface BuyerAssistResult {
  listings:            BuyerAssistListing[]
  summary:             string
  followUpSuggestions: string[]
  parsedQuery: {
    keywords:     string[]
    categoryName: string | null
    minPrice:     number | null
    maxPrice:     number | null
    searchQuery:  string
  }
}

// ── Listing Assistant ─────────────────────────────────────────

export function useListingAssist() {
  return useMutation({
    mutationFn: async (input: { rawText: string; language?: 'en' | 'am' | 'mixed' }) => {
      const { data } = await api.post<{ data: { draft: ListingDraft; aiRequestId: string } }>(
        '/ai/listing-assist',
        input,
      )
      return data.data
    },
  })
}

// ── Buyer Assistant ───────────────────────────────────────────

export function useBuyerAssist() {
  return useMutation({
    mutationFn: async (query: string) => {
      const { data } = await api.post<{ data: BuyerAssistResult }>('/ai/buyer-assist', { query })
      return data.data
    },
  })
}

// ── Moderation ────────────────────────────────────────────────

export function useListingModerate() {
  return useMutation({
    mutationFn: async (input: {
      title: string; description: string; categoryName: string; price: number
    }) => {
      const { data } = await api.post<{
        isProblematic: boolean
        riskLevel: 'none' | 'low' | 'medium' | 'high'
        flags: Array<{ type: string; explanation: string; confidence: AIConfidence }>
        summary: string
      }>('/ai/moderate', input)
      return data
    },
  })
}
