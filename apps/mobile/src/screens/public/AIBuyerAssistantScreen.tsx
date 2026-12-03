import React, { useState, useRef, useEffect } from 'react'
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  FlatList, Image, KeyboardAvoidingView, Platform,
  ActivityIndicator,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useNavigation } from '@react-navigation/native'
import { Ionicons } from '@expo/vector-icons'
import { api, getApiError, API_URL } from '@/lib/api'
import { spacing, radius, fontSize, fontWeight, shadow, type ThemeColors } from '@/components/ui/theme'
import { useTheme, useThemedStyles } from '@/theme/ThemeContext'
import { formatPrice } from '@/lib/utils'
import type { NativeStackNavigationProp } from '@react-navigation/native-stack'
import type { RootStackParamList } from '@/navigation/types'

type Nav = NativeStackNavigationProp<RootStackParamList>

const BASE_URL = API_URL.replace('/api/v1', '')

function resolveImageUri(url?: string): string | null {
  if (!url) return null
  return url.startsWith('http') ? url : `${BASE_URL}${url}`
}

export interface BuyerAssistListing {
  id: string
  title: string
  slug: string
  price: number
  currency: string
  condition?: string
  location?: { name: string }
  images?: Array<{ url: string; isPrimary?: boolean }>
  relevanceScore?: number
  explanation?: string
}

export interface BuyerAssistResult {
  listings: BuyerAssistListing[]
  summary: string
  followUpSuggestions: string[]
  parsedQuery: {
    keywords: string[]
    categoryName: string | null
    minPrice: number | null
    maxPrice: number | null
    searchQuery: string
  }
}

type Message =
  | { id: string; role: 'user'; text: string }
  | { id: string; role: 'assist'; result: BuyerAssistResult }
  | { id: string; role: 'error'; text: string }
  | { id: string; role: 'loading' }

const QUICK_PROMPTS = [
  '📱 Affordable smartphones under 15,000 ETB',
  '🏠 2-bedroom apartment for rent in Bole',
  '💻 Laptop for work/programming under 40,000 ETB',
  '🚗 Toyota car in good condition in Addis',
]

export function AIBuyerAssistantScreen() {
  const nav = useNavigation<Nav>()
  const { colors } = useTheme()
  const styles = useThemedStyles(makeStyles)
  const [input, setInput] = useState('')
  const [messages, setMessages] = useState<Message[]>([])
  const [loading, setLoading] = useState(false)
  const listRef = useRef<FlatList>(null)

  useEffect(() => {
    if (messages.length > 0) {
      setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 150)
    }
  }, [messages])

  async function handleSendQuery(queryToSend?: string) {
    const q = (queryToSend ?? input).trim()
    if (!q || loading) return

    setInput('')
    const userMsgId = Date.now().toString()
    setMessages((prev) => [
      ...prev,
      { id: userMsgId, role: 'user', text: q },
      { id: 'loading', role: 'loading' },
    ])
    setLoading(true)

    try {
      const res = await api.post<{ data: BuyerAssistResult }>('/ai/buyer-assist', {
        query: q,
      })
      const result = res.data.data
      setMessages((prev) => {
        const without = prev.filter((m) => m.role !== 'loading')
        return [
          ...without,
          { id: (Date.now() + 1).toString(), role: 'assist', result },
        ]
      })
    } catch (err: unknown) {
      const msg = getApiError(err).message
      setMessages((prev) => {
        const without = prev.filter((m) => m.role !== 'loading')
        return [
          ...without,
          {
            id: (Date.now() + 1).toString(),
            role: 'error',
            text: msg.includes('401')
              ? 'Please log in to your account to use the AI Shopping Assistant.'
              : msg,
          },
        ]
      })
    } finally {
      setLoading(false)
    }
  }

  function renderListingItem(l: BuyerAssistListing) {
    const imgUri = resolveImageUri(l.images?.[0]?.url)
    const score = Math.round((l.relevanceScore ?? 0.8) * 100)

    return (
      <TouchableOpacity
        key={l.id}
        style={[styles.listingCard, shadow.sm]}
        onPress={() => nav.navigate('ListingDetail', { slug: l.slug })}
        activeOpacity={0.8}
      >
        {imgUri ? (
          <Image source={{ uri: imgUri }} style={styles.listingImg} />
        ) : (
          <View style={styles.listingImgPlaceholder}>
            <Ionicons name="cube-outline" size={24} color={colors.gray400} />
          </View>
        )}

        <View style={styles.listingInfo}>
          <View style={styles.listingHeaderRow}>
            <Text style={styles.listingTitle} numberOfLines={1}>
              {l.title}
            </Text>
            <View
              style={[
                styles.matchBadge,
                { backgroundColor: score >= 80 ? '#E6F5EE' : '#FEF3C7' },
              ]}
            >
              <Text
                style={[
                  styles.matchBadgeText,
                  { color: score >= 80 ? colors.brand : '#B45309' },
                ]}
              >
                {score}% match
              </Text>
            </View>
          </View>

          {l.explanation ? (
            <Text style={styles.listingExplanation} numberOfLines={2}>
              {l.explanation}
            </Text>
          ) : null}

          <View style={styles.listingBottomRow}>
            <Text style={styles.listingPrice}>
              {formatPrice(l.price, l.currency ?? 'ETB')}
            </Text>
            <TouchableOpacity
              style={styles.orderNowBtn}
              onPress={() => nav.navigate('ListingDetail', { slug: l.slug })}
            >
              <Text style={styles.orderNowBtnText}>View & Order</Text>
              <Ionicons name="arrow-forward" size={12} color={colors.white} />
            </TouchableOpacity>
          </View>
        </View>
      </TouchableOpacity>
    )
  }

  function renderMessageItem({ item }: { item: Message }) {
    if (item.role === 'user') {
      return (
        <View style={styles.userBubbleContainer}>
          <View style={styles.userBubble}>
            <Text style={styles.userBubbleText}>{item.text}</Text>
          </View>
        </View>
      )
    }

    if (item.role === 'loading') {
      return (
        <View style={styles.aiLoadingContainer}>
          <View style={styles.aiAvatar}>
            <Ionicons name="sparkles" size={16} color={colors.white} />
          </View>
          <View style={styles.aiLoadingBubble}>
            <ActivityIndicator size="small" color={colors.brand} />
            <Text style={styles.aiLoadingText}>Searching marketplace & ranking items…</Text>
          </View>
        </View>
      )
    }

    if (item.role === 'error') {
      return (
        <View style={styles.errorBubbleContainer}>
          <Ionicons name="alert-circle" size={18} color={colors.red500} />
          <Text style={styles.errorText}>{item.text}</Text>
        </View>
      )
    }

    if (item.role === 'assist') {
      const r = item.result
      return (
        <View style={styles.assistContainer}>
          {/* AI Message Header */}
          <View style={styles.aiBubbleRow}>
            <View style={styles.aiAvatar}>
              <Ionicons name="sparkles" size={16} color={colors.white} />
            </View>
            <View style={styles.aiSummaryBubble}>
              <Text style={styles.aiSummaryText}>{r.summary}</Text>
            </View>
          </View>

          {/* Real Listings Found */}
          {r.listings && r.listings.length > 0 ? (
            <View style={styles.listingsContainer}>
              <Text style={styles.sectionHeading}>
                Found {r.listings.length} matching products:
              </Text>
              {r.listings.map((l) => renderListingItem(l))}
            </View>
          ) : (
            <View style={styles.noResultsBox}>
              <Ionicons name="search-outline" size={32} color={colors.gray400} />
              <Text style={styles.noResultsTitle}>No active listings found</Text>
              <Text style={styles.noResultsSub}>
                Try asking with different keywords or a wider budget.
              </Text>
            </View>
          )}

          {/* Follow-up refinement suggestion pills */}
          {r.followUpSuggestions && r.followUpSuggestions.length > 0 && (
            <View style={styles.followUpWrap}>
              <Text style={styles.followUpTitle}>Refine search:</Text>
              <View style={styles.pillsRow}>
                {r.followUpSuggestions.map((s, idx) => (
                  <TouchableOpacity
                    key={idx}
                    style={styles.suggestionPill}
                    onPress={() => handleSendQuery(s)}
                  >
                    <Ionicons name="bulb-outline" size={12} color={colors.brand} />
                    <Text style={styles.suggestionPillText}>{s}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          )}
        </View>
      )
    }

    return null
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      {/* ── Screen Header ─────────────────────────────────────────── */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => nav.goBack()}>
          <Ionicons name="arrow-back" size={22} color={colors.white} />
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <View style={styles.headerTitleRow}>
            <Ionicons name="sparkles" size={18} color="#FFD700" />
            <Text style={styles.headerTitle}>AI Shopping Assistant</Text>
          </View>
          <Text style={styles.headerSubtitle}>Find & order anything in Ethiopia</Text>
        </View>
        <View style={{ width: 36 }} />
      </View>

      <KeyboardAvoidingView
        style={styles.keyboardWrap}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <FlatList
          ref={listRef}
          data={messages}
          keyExtractor={(item) => item.id}
          renderItem={renderMessageItem}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          ListHeaderComponent={
            messages.length === 0 ? (
              <View style={styles.emptyWelcome}>
                <View style={styles.welcomeIconCircle}>
                  <Ionicons name="sparkles" size={36} color={colors.brand} />
                </View>
                <Text style={styles.welcomeTitle}>What are you looking for?</Text>
                <Text style={styles.welcomeSub}>
                  Tell me in plain English or Amharic (e.g., budget, location, brand), and I will search real marketplace listings for you to order!
                </Text>

                <View style={styles.quickPromptsSection}>
                  <Text style={styles.quickPromptsLabel}>Try asking:</Text>
                  {QUICK_PROMPTS.map((p, idx) => (
                    <TouchableOpacity
                      key={idx}
                      style={styles.quickPromptBtn}
                      onPress={() => handleSendQuery(p.slice(2).trim())}
                    >
                      <Text style={styles.quickPromptText}>{p}</Text>
                      <Ionicons name="arrow-forward" size={14} color={colors.gray400} />
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            ) : null
          }
        />

        {/* ── Chat Input Bar ──────────────────────────────────────── */}
        <View style={styles.inputBar}>
          <TextInput
            style={styles.textInput}
            value={input}
            onChangeText={setInput}
            placeholder="E.g. Laptop under 25,000 ETB in Addis..."
            placeholderTextColor={colors.gray400}
            onSubmitEditing={() => handleSendQuery()}
            returnKeyType="send"
            multiline={false}
          />
          <TouchableOpacity
            style={[
              styles.sendBtn,
              { backgroundColor: input.trim() && !loading ? colors.brand : colors.gray200 },
            ]}
            disabled={!input.trim() || loading}
            onPress={() => handleSendQuery()}
          >
            {loading ? (
              <ActivityIndicator size="small" color={colors.white} />
            ) : (
              <Ionicons name="send" size={16} color={colors.white} />
            )}
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}

const makeStyles = (colors: ThemeColors, isDark: boolean) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.surface },
  header: {
    backgroundColor: colors.heroBg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    borderBottomWidth: isDark ? 1 : 0,
    borderBottomColor: colors.heroBorder,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: radius.full,
    backgroundColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerCenter: { alignItems: 'center' },
  headerTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  headerTitle: {
    fontSize: fontSize.base,
    fontWeight: fontWeight.bold,
    color: colors.white,
  },
  headerSubtitle: {
    fontSize: fontSize.xs,
    color: 'rgba(255,255,255,0.8)',
    marginTop: 1,
  },
  keyboardWrap: { flex: 1 },
  listContent: {
    padding: spacing.md,
    paddingBottom: spacing['2xl'],
    gap: spacing.md,
  },
  emptyWelcome: {
    alignItems: 'center',
    paddingVertical: spacing.xl,
    paddingHorizontal: spacing.md,
  },
  welcomeIconCircle: {
    width: 72,
    height: 72,
    borderRadius: radius.full,
    backgroundColor: colors.brandLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  welcomeTitle: {
    fontSize: fontSize.xl,
    fontWeight: fontWeight.bold,
    color: colors.gray900,
    marginBottom: spacing.xs,
  },
  welcomeSub: {
    fontSize: fontSize.sm,
    color: colors.gray500,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: spacing.xl,
  },
  quickPromptsSection: { width: '100%', gap: spacing.sm },
  quickPromptsLabel: {
    fontSize: fontSize.xs,
    fontWeight: fontWeight.bold,
    color: colors.gray500,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 2,
  },
  quickPromptBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.card,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.gray200,
  },
  quickPromptText: {
    fontSize: fontSize.sm,
    color: colors.gray700,
    fontWeight: fontWeight.medium,
    flex: 1,
  },
  userBubbleContainer: {
    alignItems: 'flex-end',
    marginVertical: 4,
  },
  userBubble: {
    backgroundColor: colors.brand,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
    borderRadius: radius.xl,
    borderBottomRightRadius: 4,
    maxWidth: '82%',
  },
  userBubbleText: {
    color: colors.white,
    fontSize: fontSize.sm,
    lineHeight: 20,
  },
  aiLoadingContainer: {
    flexDirection: 'row',
    gap: spacing.sm,
    alignItems: 'center',
    marginVertical: spacing.sm,
  },
  aiAvatar: {
    width: 32,
    height: 32,
    borderRadius: radius.full,
    backgroundColor: colors.brand,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  aiLoadingBubble: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.card,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
    borderRadius: radius.xl,
    borderTopLeftRadius: 4,
    borderWidth: 1,
    borderColor: colors.gray200,
  },
  aiLoadingText: {
    fontSize: fontSize.xs,
    color: colors.gray500,
  },
  errorBubbleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.red50,
    padding: spacing.md,
    borderRadius: radius.lg,
  },
  errorText: {
    fontSize: fontSize.xs,
    color: colors.red500,
    flex: 1,
  },
  assistContainer: {
    gap: spacing.md,
    marginVertical: 4,
  },
  aiBubbleRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  aiSummaryBubble: {
    flex: 1,
    backgroundColor: colors.card,
    padding: spacing.md,
    borderRadius: radius.xl,
    borderTopLeftRadius: 4,
    borderWidth: 1,
    borderColor: colors.gray200,
  },
  aiSummaryText: {
    fontSize: fontSize.sm,
    color: colors.gray700,
    lineHeight: 20,
  },
  listingsContainer: {
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  sectionHeading: {
    fontSize: fontSize.xs,
    fontWeight: fontWeight.bold,
    color: colors.gray500,
    textTransform: 'uppercase',
  },
  listingCard: {
    flexDirection: 'row',
    gap: spacing.md,
    backgroundColor: colors.card,
    borderRadius: radius.xl,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.gray100,
  },
  listingImg: {
    width: 68,
    height: 68,
    borderRadius: radius.lg,
    backgroundColor: colors.gray100,
  },
  listingImgPlaceholder: {
    width: 68,
    height: 68,
    borderRadius: radius.lg,
    backgroundColor: colors.gray100,
    alignItems: 'center',
    justifyContent: 'center',
  },
  listingInfo: { flex: 1, gap: 2 },
  listingHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.xs,
  },
  listingTitle: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.bold,
    color: colors.gray900,
    flex: 1,
  },
  matchBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: radius.full,
  },
  matchBadgeText: {
    fontSize: 10,
    fontWeight: fontWeight.bold,
  },
  listingExplanation: {
    fontSize: fontSize.xs,
    color: colors.gray500,
    lineHeight: 16,
    marginVertical: 2,
  },
  listingBottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  listingPrice: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.bold,
    color: colors.brand,
  },
  orderNowBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.brand,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 4,
    borderRadius: radius.full,
  },
  orderNowBtnText: {
    fontSize: 11,
    fontWeight: fontWeight.bold,
    color: colors.white,
  },
  noResultsBox: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
    backgroundColor: colors.card,
    borderRadius: radius.xl,
    gap: spacing.xs,
    borderWidth: 1,
    borderColor: colors.gray200,
  },
  noResultsTitle: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.bold,
    color: colors.gray900,
  },
  noResultsSub: {
    fontSize: fontSize.xs,
    color: colors.gray500,
    textAlign: 'center',
  },
  followUpWrap: {
    gap: spacing.xs,
    marginTop: spacing.xs,
  },
  followUpTitle: {
    fontSize: fontSize.xs,
    fontWeight: fontWeight.bold,
    color: colors.gray400,
  },
  pillsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  suggestionPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.card,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 6,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.brandMid,
  },
  suggestionPillText: {
    fontSize: fontSize.xs,
    color: isDark ? colors.brand : colors.brandDark,
    fontWeight: fontWeight.medium,
  },
  inputBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    backgroundColor: colors.card,
    borderTopWidth: 1,
    borderTopColor: colors.gray200,
  },
  textInput: {
    flex: 1,
    backgroundColor: colors.gray100,
    borderRadius: radius.full,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    fontSize: fontSize.sm,
    color: colors.gray900,
    maxHeight: 40,
  },
  sendBtn: {
    width: 40,
    height: 40,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
})
