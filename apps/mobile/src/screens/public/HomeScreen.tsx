import React, { useState, useCallback, useMemo } from 'react'
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, FlatList, ActivityIndicator, StatusBar,
  RefreshControl, ScrollView, Dimensions,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useNavigation } from '@react-navigation/native'
import { Ionicons } from '@expo/vector-icons'
import { useTranslation } from 'react-i18next'
import type { CompositeNavigationProp } from '@react-navigation/native'
import type { NativeStackNavigationProp } from '@react-navigation/native-stack'
import type { BottomTabNavigationProp }   from '@react-navigation/bottom-tabs'
import type { RootStackParamList, TabParamList } from '@/navigation/types'
import { useCategoryTree } from '@/hooks/useCategories'
import { useBrowseListings } from '@/hooks/useListings'
import { useUnreadNotificationCount } from '@/hooks/useNotifications'
import { useFavoriteToggle } from '@/hooks/useFavorites'
import { ListingCard } from '@/components/listing/ListingCard'
import { BrandLogo } from '@/components/ui/BrandLogo'
import { colors as defaultColors, spacing, radius, fontSize, fontWeight, shadow, type ThemeColors } from '@/components/ui/theme'
import { useTheme, useThemedStyles } from '@/theme/ThemeContext'
import { localizedName } from '@/lib/utils'
import type { ListingCard as ListingCardType } from '@/hooks/useListings'

// Memoized row renderer — prevents full list re-render on every state change
const PairedRow = React.memo(function PairedRow({
  left,
  right,
  colWidth,
  isFavorited,
  onFavorite,
}: {
  left: ListingCardType
  right: ListingCardType | null
  colWidth: number
  isFavorited: (id: string) => boolean
  onFavorite: (id: string) => void
}) {
  return (
    <View style={{ flexDirection: 'row', paddingHorizontal: spacing.md, gap: spacing.md, marginTop: spacing.md }}>
      <View style={{ width: colWidth }}>
        <ListingCard
          listing={left}
          isFavorited={isFavorited(left.id)}
          onFavorite={onFavorite}
        />
      </View>
      <View style={{ width: colWidth }}>
        {right ? (
          <ListingCard
            listing={right}
            isFavorited={isFavorited(right.id)}
            onFavorite={onFavorite}
          />
        ) : <View />}
      </View>
    </View>
  )
})

type HomeNav = CompositeNavigationProp<
  BottomTabNavigationProp<TabParamList, 'HomeTab'>,
  NativeStackNavigationProp<RootStackParamList>
>

const { width: SCREEN_W } = Dimensions.get('window')
const GRID_PAD = spacing.md
const COL_W = (SCREEN_W - GRID_PAD * 3) / 2

// Category colors + icons
const CAT_PALETTES = [
  { bg: '#008C55', icon: 'phone-portrait-outline' },
  { bg: '#3b82f6', icon: 'car-outline' },
  { bg: '#f97316', icon: 'shirt-outline' },
  { bg: '#8b5cf6', icon: 'home-outline' },
  { bg: '#ec4899', icon: 'restaurant-outline' },
  { bg: '#06b6d4', icon: 'construct-outline' },
  { bg: '#f59e0b', icon: 'paw-outline' },
  { bg: '#10b981', icon: 'leaf-outline' },
  { bg: '#ef4444', icon: 'bicycle-outline' },
  { bg: '#6366f1', icon: 'grid-outline' },
]

function getCatStyle(index: number) {
  return CAT_PALETTES[index % CAT_PALETTES.length]!
}

export function HomeScreen() {
  const { t } = useTranslation()
  const nav   = useNavigation<HomeNav>()
  const { colors, isDark, toggleTheme } = useTheme()
  const styles = useThemedStyles(makeStyles)
  const [query, setQuery] = useState('')
  const { data: unreadCount = 0 } = useUnreadNotificationCount()
  const { isFavorited, toggleFavorite } = useFavoriteToggle()

  const { data: categories, refetch: refetchCats } = useCategoryTree()
  const { data: featured, refetch: refetchFeatured } =
    useBrowseListings({ featured: 'true' as unknown as boolean, limit: 6 })
  const {
    data: latest, isLoading: latestLoading, isError: latestError,
    refetch: refetchLatest,
  } = useBrowseListings({ limit: 20, sortBy: 'publishedAt', sortOrder: 'desc' })

  const [isRefreshing, setIsRefreshing] = useState(false)

  const handleRefresh = useCallback(async () => {
    setIsRefreshing(true)
    await Promise.all([refetchCats(), refetchFeatured(), refetchLatest()])
    setIsRefreshing(false)
  }, [refetchCats, refetchFeatured, refetchLatest])

  function handleSearch() {
    if (query.trim()) nav.navigate('SearchTab', { q: query.trim() })
  }

  const rootCats      = categories ?? []
  const latestItems   = latest?.data ?? []
  const featuredItems = featured?.data ?? []

  const pairedItems = useMemo(() => {
    const pairs: Array<[ListingCardType, ListingCardType | null]> = []
    for (let i = 0; i < latestItems.length; i += 2) {
      pairs.push([latestItems[i]!, latestItems[i + 1] ?? null])
    }
    return pairs
  }, [latestItems])

  // ── List header — clean, modern mobile marketplace layout ────
  const renderListHeader = useCallback(() => (
    <View>
      {/* ── Top App Bar + Unified Search (clean surface) ── */}
      <View style={[styles.topHeader, shadow.sm]}>
        <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} backgroundColor={colors.card} />

        <View style={styles.headerRow}>
          <BrandLogo height={44} variant="plain" />

          <View style={styles.headerActions}>
            <TouchableOpacity
              style={styles.themeToggleBtn}
              onPress={toggleTheme}
              activeOpacity={0.8}
              accessibilityRole="button"
              accessibilityLabel={isDark ? 'Switch to light theme' : 'Switch to black theme'}
            >
              <Ionicons
                name={isDark ? 'sunny-outline' : 'moon-outline'}
                size={18}
                color={isDark ? colors.gold : colors.gray700}
              />
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.aiHeaderBtn}
              onPress={() => nav.navigate('AIBuyerAssistant')}
              activeOpacity={0.8}
              accessibilityRole="button"
              accessibilityLabel="AI Shopping Assistant"
            >
              <Ionicons name="sparkles" size={18} color={colors.brand} />
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.notifBtn}
              onPress={() => nav.navigate('Notifications')}
              activeOpacity={0.75}
              accessibilityRole="button"
              accessibilityLabel="Notifications"
            >
              <Ionicons name="notifications-outline" size={20} color={colors.gray900} />
              {unreadCount > 0 && (
                <View style={styles.notifBadge}>
                  <Text style={styles.notifBadgeText}>
                    {unreadCount > 99 ? '99+' : unreadCount}
                  </Text>
                </View>
              )}
            </TouchableOpacity>
          </View>
        </View>

        {/* Unified search field */}
        <View style={styles.searchBar}>
          <Ionicons name="search-outline" size={18} color={colors.gray400} />
          <TextInput
            style={styles.searchInput}
            placeholder={t('home.searchPlaceholder')}
            placeholderTextColor={colors.gray400}
            value={query}
            onChangeText={setQuery}
            onSubmitEditing={handleSearch}
            returnKeyType="search"
          />
          {query.length > 0 ? (
            <TouchableOpacity onPress={() => setQuery('')} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
              <Ionicons name="close-circle" size={18} color={colors.gray400} />
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              style={styles.filterIconBtn}
              onPress={() => nav.navigate('SearchTab')}
              hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
            >
              <Ionicons name="options-outline" size={17} color={colors.gray500} />
            </TouchableOpacity>
          )}
          {query.trim().length > 0 && (
            <TouchableOpacity style={styles.searchGoBtn} onPress={handleSearch}>
              <Ionicons name="arrow-forward" size={15} color={colors.white} />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* ── Categories (Horizontal Scroll — All Categories) ───── */}
      {rootCats.length > 0 && (
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionTitleRow}>
              <View style={styles.sectionAccent} />
              <Text style={styles.sectionTitle}>Browse Categories</Text>
            </View>
            <TouchableOpacity
              style={styles.seeAllPill}
              onPress={() => nav.navigate('SearchTab')}
              activeOpacity={0.75}
            >
              <Text style={styles.seeAll}>{t('common.seeAll')}</Text>
              <Ionicons name="chevron-forward" size={12} color={colors.brand} />
            </TouchableOpacity>
          </View>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.catScroll}
          >
            {rootCats.map((cat, i) => {
              const pal = getCatStyle(i)
              return (
                <TouchableOpacity
                  key={cat.id}
                  style={styles.catChip}
                  onPress={() => nav.navigate('SearchTab', { categoryId: cat.id })}
                  activeOpacity={0.78}
                >
                  <View
                    style={[
                      styles.catIconBox,
                      { backgroundColor: `${pal.bg}14`, borderColor: `${pal.bg}28` },
                    ]}
                  >
                    <Ionicons name={pal.icon as any} size={23} color={pal.bg} />
                  </View>
                  <Text style={styles.catName} numberOfLines={2}>
                    {localizedName(cat)}
                  </Text>
                </TouchableOpacity>
              )
            })}
          </ScrollView>
        </View>
      )}

      {/* ── Featured ─────────────────────────────────── */}
      {featuredItems.length > 0 && (
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionTitleRow}>
              <View style={styles.featuredIconBadge}>
                <Ionicons name="star" size={13} color={colors.accent} />
              </View>
              <Text style={styles.sectionTitle}>Featured Picks</Text>
            </View>
            <TouchableOpacity
              style={styles.seeAllPill}
              onPress={() => nav.navigate('SearchTab')}
              activeOpacity={0.75}
            >
              <Text style={styles.seeAll}>{t('common.seeAll')}</Text>
              <Ionicons name="chevron-forward" size={12} color={colors.brand} />
            </TouchableOpacity>
          </View>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.hScroll}
          >
            {featuredItems.map((item, idx) => (
              <View key={item.id} style={{ width: 184, marginRight: idx < featuredItems.length - 1 ? spacing.md : 0 }}>
                <ListingCard
                  listing={item}
                  isFavorited={isFavorited(item.id)}
                  onFavorite={toggleFavorite}
                  compact
                />
              </View>
            ))}
          </ScrollView>
        </View>
      )}

      {/* ── Latest header ────────────────────────────── */}
      <View style={[styles.section, { paddingBottom: 2 }]}>
        <View style={[styles.sectionHeader, { marginBottom: 2 }]}>
          <View style={styles.sectionTitleRow}>
            <View style={styles.sectionAccent} />
            <Text style={styles.sectionTitle}>{t('home.latest')}</Text>
          </View>
          <TouchableOpacity
            style={styles.seeAllPill}
            onPress={() => nav.navigate('SearchTab')}
            activeOpacity={0.75}
          >
            <Text style={styles.seeAll}>Explore</Text>
            <Ionicons name="chevron-forward" size={12} color={colors.brand} />
          </TouchableOpacity>
        </View>
      </View>
    </View>
  ), [t, nav, query, unreadCount, rootCats, featuredItems, handleSearch, isFavorited, toggleFavorite, colors, isDark, toggleTheme, styles])

  // ── renderItem — stable function ref ─────────────────────────
  const renderItem = useCallback(({ item }: { item: [ListingCardType, ListingCardType | null] }) => (
    <PairedRow
      left={item[0]}
      right={item[1]}
      colWidth={COL_W}
      isFavorited={isFavorited}
      onFavorite={toggleFavorite}
    />
  ), [isFavorited, toggleFavorite])

  // ── Empty / Loading / Error State within List ───────────────
  const renderEmptyComponent = () => {
    if (latestLoading) {
      return (
        <View style={styles.loadingBox}>
          <ActivityIndicator size="large" color={colors.brand} />
          <Text style={styles.loadingText}>Loading listings…</Text>
        </View>
      )
    }

    if (latestError) {
      return (
        <View style={styles.stateBox}>
          <View style={styles.stateIconWrap}>
            <Ionicons name="cloud-offline-outline" size={40} color={colors.gray400} />
          </View>
          <Text style={styles.stateTitle}>Could not load listings</Text>
          <Text style={styles.stateHint}>
            Make sure PostgreSQL is running and backend is started (`pnpm dev:api`).
          </Text>
          <TouchableOpacity style={styles.retryBtn} onPress={() => void handleRefresh()}>
            <Ionicons name="refresh-outline" size={16} color={colors.white} />
            <Text style={styles.retryText}>Retry</Text>
          </TouchableOpacity>
        </View>
      )
    }

    return (
      <View style={styles.stateBox}>
        <View style={styles.stateIconWrap}>
          <Ionicons name="bag-handle-outline" size={40} color={colors.gray400} />
        </View>
        <Text style={styles.stateTitle}>{t('home.noListings')}</Text>
        <Text style={styles.stateHint}>{t('home.noListingsHint')}</Text>
      </View>
    )
  }

  // ── Grid ──────────────────────────────────────────────────────
  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <FlatList
        data={pairedItems}
        keyExtractor={(_, i) => String(i)}
        ListHeaderComponent={renderListHeader}
        ListEmptyComponent={renderEmptyComponent}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={handleRefresh}
            colors={[colors.brand]}
            tintColor={colors.brand}
          />
        }
        contentContainerStyle={styles.grid}
        style={{ backgroundColor: colors.surface }}
        showsVerticalScrollIndicator={false}
        renderItem={renderItem}
        removeClippedSubviews
        windowSize={5}
        maxToRenderPerBatch={4}
        initialNumToRender={4}
      />
    </SafeAreaView>
  )
}

const makeStyles = (colors: ThemeColors, isDark: boolean) => StyleSheet.create({
  safe:    { flex: 1, backgroundColor: colors.card },

  // Header + Unified Search
  topHeader: {
    backgroundColor: colors.card,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderSubtle,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  themeToggleBtn: {
    width: 38,
    height: 38,
    borderRadius: radius.full,
    backgroundColor: isDark ? colors.cardElevated : colors.gray100,
    borderWidth: isDark ? 1 : 0,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  aiHeaderBtn: {
    width: 38,
    height: 38,
    borderRadius: radius.full,
    backgroundColor: colors.brandLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  notifBtn: {
    width: 38,
    height: 38,
    borderRadius: radius.full,
    backgroundColor: colors.gray100,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  notifBadge: {
    position: 'absolute',
    top: -2,
    right: -2,
    backgroundColor: colors.red500,
    minWidth: 17,
    height: 17,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
    borderWidth: 1.5,
    borderColor: colors.card,
  },
  notifBadgeText: {
    color: colors.white,
    fontSize: 9,
    fontWeight: fontWeight.bold,
  },

  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.inputSearchBg,
    borderRadius: radius.xl,
    paddingHorizontal: spacing.md,
    height: 44,
    gap: spacing.sm,
    borderWidth: isDark ? 1 : 0,
    borderColor: colors.border,
  },
  searchInput: {
    flex: 1,
    fontSize: fontSize.sm,
    color: colors.gray900,
    padding: 0,
  },
  filterIconBtn: {
    padding: 4,
  },
  searchGoBtn: {
    width: 28,
    height: 28,
    borderRadius: radius.full,
    backgroundColor: colors.brand,
    alignItems: 'center',
    justifyContent: 'center',
  },

  // Sections
  section: { paddingHorizontal: spacing.lg, paddingTop: spacing.xl },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  sectionTitleRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  sectionAccent: {
    width: 4,
    height: 16,
    borderRadius: radius.full,
    backgroundColor: colors.brand,
  },
  featuredIconBadge: {
    width: 24,
    height: 24,
    borderRadius: radius.full,
    backgroundColor: colors.accentLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionTitle: {
    fontSize: fontSize.base,
    fontWeight: fontWeight.extrabold,
    color: colors.gray900,
    letterSpacing: -0.2,
  },
  seeAllPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    backgroundColor: colors.brandLight,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.full,
  },
  seeAll: {
    fontSize: fontSize.xs,
    color: isDark ? colors.brand : colors.brandDark,
    fontWeight: fontWeight.bold,
  },

  // Categories horizontal scroll
  catScroll: {
    paddingRight: spacing.lg,
    gap: spacing.md,
  },
  catChip: {
    width: 74,
    alignItems: 'center',
  },
  catIconBox: {
    width: 56,
    height: 56,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  catName: {
    fontSize: 11.5,
    lineHeight: 15,
    color: colors.gray700,
    fontWeight: fontWeight.semibold,
    textAlign: 'center',
  },

  hScroll: { paddingRight: spacing.lg, paddingVertical: 2 },

  // Grid
  grid:   { paddingBottom: spacing['4xl'] },
  row:    { flexDirection: 'row', paddingHorizontal: GRID_PAD, gap: GRID_PAD, marginTop: GRID_PAD },
  col:    { width: COL_W },

  // States
  loadingBox:    { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.md },
  loadingText:   { fontSize: fontSize.base, color: colors.gray500 },
  stateBox:      { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing['3xl'], gap: spacing.md },
  stateIconWrap: { width: 72, height: 72, borderRadius: radius.full, backgroundColor: colors.gray100, alignItems: 'center', justifyContent: 'center' },
  stateTitle:    { fontSize: fontSize.lg, fontWeight: fontWeight.bold, color: colors.gray900 },
  stateHint:     { fontSize: fontSize.sm, color: colors.gray500, textAlign: 'center', lineHeight: 20 },
  retryBtn:      { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, backgroundColor: colors.brand, paddingHorizontal: spacing.xl, paddingVertical: spacing.md, borderRadius: radius.full, marginTop: spacing.sm },
  retryText:     { fontSize: fontSize.sm, fontWeight: fontWeight.bold, color: defaultColors.white },
})
