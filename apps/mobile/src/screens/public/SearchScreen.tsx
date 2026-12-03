import React, { useEffect, useMemo, useState } from 'react'
import {
  View, Text, TextInput, TouchableOpacity, FlatList,
  StyleSheet, ActivityIndicator, ScrollView,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useRoute } from '@react-navigation/native'
import { Ionicons } from '@expo/vector-icons'
import { useTranslation } from 'react-i18next'
import { useSearch, useSearchSuggestions } from '@/hooks/useSearch'
import { useCategoryTree } from '@/hooks/useCategories'
import { useLocationTree } from '@/hooks/useLocations'
import { useFavoriteToggle } from '@/hooks/useFavorites'
import { ListingCard } from '@/components/listing/ListingCard'
import { spacing, radius, fontSize, fontWeight, shadow, type ThemeColors } from '@/components/ui/theme'
import { useTheme, useThemedStyles } from '@/theme/ThemeContext'
import { localizedName } from '@/lib/utils'
import type { RouteProp } from '@react-navigation/native'
import type { TabParamList } from '@/navigation/types'

const CONDITIONS = ['NEW', 'LIKE_NEW', 'GOOD', 'FAIR', 'FOR_PARTS'] as const
const CONDITION_KEY: Record<string, string> = {
  NEW: 'conditionNew', LIKE_NEW: 'conditionLikeNew', GOOD: 'conditionGood',
  FAIR: 'conditionFair', FOR_PARTS: 'conditionForParts',
}
const SORTS = [
  { value: 'publishedAt_desc', key: 'sortNewest' },
  { value: 'price_asc',        key: 'sortPriceAsc' },
  { value: 'price_desc',       key: 'sortPriceDesc' },
  { value: 'views_desc',       key: 'sortPopular' },
] as const

/** Debounce a rapidly-changing value (typing) before it hits the API. */
function useDebounced<T>(value: T, delay = 400): T {
  const [v, setV] = useState(value)
  useEffect(() => {
    const id = setTimeout(() => setV(value), delay)
    return () => clearTimeout(id)
  }, [value, delay])
  return v
}

/** Parse a numeric filter input into a number, or undefined when blank/invalid. */
function toPrice(input: string): number | undefined {
  const trimmed = input.trim()
  if (trimmed === '') return undefined
  const n = Number(trimmed)
  return Number.isNaN(n) ? undefined : n
}

export function SearchScreen() {
  const { t } = useTranslation()
  const { colors } = useTheme()
  const styles = useThemedStyles(makeStyles)
  const route = useRoute<RouteProp<TabParamList, 'SearchTab'>>()
  const { isFavorited, toggleFavorite } = useFavoriteToggle()

  const [query,       setQuery]       = useState('')
  const [showSuggestions, setShowSuggestions] = useState(false)
  const [catId,       setCatId]       = useState('')
  const [regionId,   setRegionId]   = useState('')
  const [locationId, setLocationId] = useState('')
  const [minInput,   setMinInput]   = useState('')
  const [maxInput,   setMaxInput]   = useState('')
  const [condition,  setCondition]  = useState('')
  const [sort,       setSort]       = useState<string>('publishedAt_desc')
  const [showFilters, setShowFilters] = useState(false)

  // Deep-links from Home: a category chip or a keyword typed in the hero bar.
  useEffect(() => {
    if (route.params?.categoryId) setCatId(route.params.categoryId)
  }, [route.params?.categoryId])
  useEffect(() => {
    if (route.params?.q) setQuery(route.params.q)
  }, [route.params?.q])

  const debouncedQuery = useDebounced(query, 350)
  const debouncedMin   = useDebounced(minInput, 500)
  const debouncedMax   = useDebounced(maxInput, 500)

  const { data: catTree } = useCategoryTree()
  const { data: locTree } = useLocationTree()
  const { data: suggestions } = useSearchSuggestions(debouncedQuery)

  const [sortBy, sortOrder] = sort.split('_') as [string, string]

  const {
    data, isFetching, isFetchingNextPage, hasNextPage,
    fetchNextPage, isError, refetch,
  } = useSearch({
    q:          debouncedQuery || undefined,
    categoryId: catId || undefined,
    locationId: locationId || undefined,
    minPrice:   toPrice(debouncedMin),
    maxPrice:   toPrice(debouncedMax),
    condition:  condition || undefined,
    sortBy, sortOrder, limit: 20,
  })

  const listings = useMemo(() => data?.pages.flatMap((p) => p.data) ?? [], [data])
  const total    = data?.pages[0]?.pagination.total ?? 0

  const allCats = useMemo(
    () => catTree?.flatMap((c) => [c, ...(c.children ?? [])]) ?? [],
    [catTree],
  )
  const regions = locTree ?? []
  const cities  = regions.find((r) => r.id === regionId)?.children ?? []

  function pickRegion(id: string) {
    setRegionId(id)
    setLocationId(id)
  }

  // Determine if any non-default filters are active
  const hasActiveFilters = catId !== '' || regionId !== '' || minInput !== '' || maxInput !== '' || condition !== ''

  // Build active filter pills
  const activeFilterPills: { label: string; onRemove: () => void }[] = []
  if (catId) {
    const cat = allCats.find((c) => c.id === catId)
    if (cat) activeFilterPills.push({ label: localizedName(cat), onRemove: () => setCatId('') })
  }
  if (regionId) {
    const reg = regions.find((r) => r.id === regionId)
    if (reg) activeFilterPills.push({ label: localizedName(reg), onRemove: () => { setRegionId(''); setLocationId('') } })
  }
  if (condition) {
    activeFilterPills.push({ label: t(`search.${CONDITION_KEY[condition]}`), onRemove: () => setCondition('') })
  }
  if (minInput || maxInput) {
    const label = minInput && maxInput ? `${minInput}–${maxInput}` : minInput ? `≥${minInput}` : `≤${maxInput}`
    activeFilterPills.push({ label, onRemove: () => { setMinInput(''); setMaxInput('') } })
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      {/* ── Green header ── */}
      <View style={styles.header}>
        {/* Decorative circles */}
        <View style={styles.headerCircle1} />
        <View style={styles.headerCircle2} />

        <Text style={styles.headerTitle}>{t('search.title') || 'Search'}</Text>
      </View>

      {/* ── Search bar card (overlaps header) ── */}
      <View style={styles.searchBarCard}>
        <View style={styles.searchRow}>
          <View style={styles.inputWrap}>
            <Ionicons name="search" size={18} color={colors.brand} style={styles.searchIcon} />
            <TextInput
              style={styles.searchInput}
              placeholder={t('search.placeholder')}
              placeholderTextColor={colors.gray400}
              value={query}
              onChangeText={(v) => { setQuery(v); setShowSuggestions(true) }}
              onFocus={() => setShowSuggestions(true)}
              onBlur={() => setTimeout(() => setShowSuggestions(false), 150)}
              returnKeyType="search"
              onSubmitEditing={() => setShowSuggestions(false)}
            />
            {query.length > 0 && (
              <TouchableOpacity onPress={() => { setQuery(''); setShowSuggestions(false) }} style={styles.clearBtn}>
                <Ionicons name="close-circle" size={18} color={colors.gray400} />
              </TouchableOpacity>
            )}
          </View>

          {/* Filter pill button */}
          <TouchableOpacity
            style={[styles.filterBtn, showFilters && styles.filterBtnActive]}
            onPress={() => setShowFilters(v => !v)}
          >
            <Ionicons
              name="options-outline"
              size={16}
              color={showFilters ? colors.white : colors.brand}
            />
            <Text style={[styles.filterBtnText, showFilters && styles.filterBtnTextActive]}>
              {t('search.filters') || 'Filters'}
            </Text>
            {hasActiveFilters && !showFilters && <View style={styles.filterDot} />}
          </TouchableOpacity>
        </View>

        {/* Active filter pills */}
        {activeFilterPills.length > 0 && (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.activePillsRow}
          >
            {activeFilterPills.map((pill, idx) => (
              <TouchableOpacity key={idx} style={styles.activePill} onPress={pill.onRemove}>
                <Text style={styles.activePillText}>{pill.label}</Text>
                <Ionicons name="close" size={12} color={colors.brand} />
              </TouchableOpacity>
            ))}
          </ScrollView>
        )}
      </View>

      {/* ── Suggestions dropdown ── */}
      {showSuggestions && (suggestions?.length ?? 0) > 0 && (
        <View style={styles.suggestionsBox}>
          {suggestions!.map((s) => (
            <TouchableOpacity
              key={s}
              style={styles.suggestionRow}
              onPress={() => { setQuery(s); setShowSuggestions(false) }}
            >
              <Ionicons name="search-outline" size={14} color={colors.gray400} />
              <Text style={styles.suggestionText}>{s}</Text>
            </TouchableOpacity>
          ))}
        </View>
      )}

      {/* ── Filter panel ── */}
      {showFilters && (
        <View style={styles.filtersPanel}>
          <ScrollView showsVerticalScrollIndicator={false}>
            {/* Sort section */}
            <View style={styles.filterSection}>
              <Text style={styles.filterSectionLabel}>{t('search.sortBy') || 'Sort By'}</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipsRow}>
                {SORTS.map((s) => (
                  <TouchableOpacity
                    key={s.value}
                    style={[styles.chip, sort === s.value && styles.chipActive]}
                    onPress={() => setSort(s.value)}
                  >
                    <Text style={[styles.chipText, sort === s.value && styles.chipTextActive]}>
                      {t(`search.${s.key}`)}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>

            {/* Condition section */}
            <View style={styles.filterSection}>
              <Text style={styles.filterSectionLabel}>{t('search.condition') || 'Condition'}</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipsRow}>
                <TouchableOpacity
                  style={[styles.chip, condition === '' && styles.chipActive]}
                  onPress={() => setCondition('')}
                >
                  <Text style={[styles.chipText, condition === '' && styles.chipTextActive]}>
                    {t('search.all')}
                  </Text>
                </TouchableOpacity>
                {CONDITIONS.map((c) => (
                  <TouchableOpacity
                    key={c}
                    style={[styles.chip, condition === c && styles.chipActive]}
                    onPress={() => setCondition(c)}
                  >
                    <Text style={[styles.chipText, condition === c && styles.chipTextActive]}>
                      {t(`search.${CONDITION_KEY[c]}`)}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>

            {/* Category section */}
            <View style={styles.filterSection}>
              <Text style={styles.filterSectionLabel}>{t('search.category') || 'Category'}</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipsRow}>
                <TouchableOpacity
                  style={[styles.chip, catId === '' && styles.chipActive]}
                  onPress={() => setCatId('')}
                >
                  <Text style={[styles.chipText, catId === '' && styles.chipTextActive]}>
                    {t('search.allCategories')}
                  </Text>
                </TouchableOpacity>
                {allCats.map((c) => (
                  <TouchableOpacity
                    key={c.id}
                    style={[styles.chip, catId === c.id && styles.chipActive]}
                    onPress={() => setCatId(c.id)}
                  >
                    <Text style={[styles.chipText, catId === c.id && styles.chipTextActive]}>
                      {c.parentId ? `  ${localizedName(c)}` : localizedName(c)}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>

            {/* Location section */}
            <View style={styles.filterSection}>
              <Text style={styles.filterSectionLabel}>{t('search.location') || 'Location'}</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipsRow}>
                <TouchableOpacity
                  style={[styles.chip, regionId === '' && styles.chipActive]}
                  onPress={() => pickRegion('')}
                >
                  <Text style={[styles.chipText, regionId === '' && styles.chipTextActive]}>
                    {t('search.allLocations')}
                  </Text>
                </TouchableOpacity>
                {regions.map((r) => (
                  <TouchableOpacity
                    key={r.id}
                    style={[styles.chip, regionId === r.id && styles.chipActive]}
                    onPress={() => pickRegion(r.id)}
                  >
                    <Text style={[styles.chipText, regionId === r.id && styles.chipTextActive]}>
                      {localizedName(r)}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>

              {/* Cities of the selected region */}
              {cities.length > 0 && (
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={[styles.chipsRow, { marginTop: spacing.xs }]}>
                  {cities.map((c) => (
                    <TouchableOpacity
                      key={c.id}
                      style={[styles.chip, locationId === c.id && styles.chipActive]}
                      onPress={() => setLocationId(c.id)}
                    >
                      <Text style={[styles.chipText, locationId === c.id && styles.chipTextActive]}>
                        {localizedName(c)}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              )}
            </View>

            {/* Price range section */}
            <View style={styles.filterSection}>
              <Text style={styles.filterSectionLabel}>{t('search.priceRange')}</Text>
              <View style={styles.priceRow}>
                <TextInput
                  style={styles.priceInput}
                  placeholder={t('search.minPrice')}
                  placeholderTextColor={colors.gray400}
                  keyboardType="numeric"
                  value={minInput}
                  onChangeText={setMinInput}
                />
                <View style={styles.priceDashWrap}>
                  <Text style={styles.priceDash}>–</Text>
                </View>
                <TextInput
                  style={styles.priceInput}
                  placeholder={t('search.maxPrice')}
                  placeholderTextColor={colors.gray400}
                  keyboardType="numeric"
                  value={maxInput}
                  onChangeText={setMaxInput}
                />
              </View>
            </View>

            {/* Filter actions */}
            <View style={styles.filterActions}>
              <TouchableOpacity
                style={styles.resetBtn}
                onPress={() => {
                  setCatId(''); setRegionId(''); setLocationId('')
                  setMinInput(''); setMaxInput(''); setCondition('')
                  setSort('publishedAt_desc')
                }}
              >
                <Text style={styles.resetBtnText}>{t('search.reset') || 'Reset'}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.applyBtn}
                onPress={() => setShowFilters(false)}
              >
                <Text style={styles.applyBtnText}>{t('search.apply') || 'Apply'}</Text>
              </TouchableOpacity>
            </View>
          </ScrollView>
        </View>
      )}

      {/* ── Results header ── */}
      {data && !showFilters && (
        <View style={styles.resultsHeader}>
          <View style={styles.resultsCountPill}>
            <Ionicons name="list-outline" size={12} color={colors.brand} />
            <Text style={styles.resultsCount}>
              {t('search.resultsCount', { count: total })}
              {debouncedQuery ? ` ${t('search.resultsFor', { query: debouncedQuery })}` : ''}
            </Text>
          </View>
        </View>
      )}

      {/* ── Results grid ── */}
      {isError ? (
        <View style={styles.empty}>
          <View style={styles.emptyIconWrap}>
            <Ionicons name="cloud-offline-outline" size={36} color={colors.gray400} />
          </View>
          <Text style={styles.emptyText}>{t('search.loadFailed')}</Text>
          <TouchableOpacity style={styles.retryBtn} onPress={() => void refetch()}>
            <Text style={styles.retryBtnText}>{t('common.retry')}</Text>
          </TouchableOpacity>
        </View>
      ) : isFetching && !data ? (
        <View style={styles.loaderWrap}>
          <ActivityIndicator size="large" color={colors.brand} />
        </View>
      ) : listings.length === 0 ? (
        <View style={styles.empty}>
          <View style={styles.emptyIconWrap}>
            <Ionicons name="search-outline" size={36} color={colors.gray400} />
          </View>
          <Text style={styles.emptyText}>{t('search.noResults')}</Text>
          <Text style={styles.emptyHint}>{t('search.noResultsHint')}</Text>
        </View>
      ) : (
        <FlatList
          data={listings}
          keyExtractor={(i) => i.id}
          numColumns={2}
          contentContainerStyle={styles.grid}
          columnWrapperStyle={styles.row}
          keyboardShouldPersistTaps="handled"
          renderItem={({ item }) => (
            <View style={styles.gridItem}>
              <ListingCard
                listing={item}
                isFavorited={isFavorited(item.id)}
                onFavorite={toggleFavorite}
              />
            </View>
          )}
          onEndReached={() => {
            if (hasNextPage && !isFetchingNextPage) void fetchNextPage()
          }}
          onEndReachedThreshold={0.3}
          ListFooterComponent={
            isFetchingNextPage ? (
              <ActivityIndicator size="small" color={colors.brand} style={{ marginVertical: spacing.lg }} />
            ) : null
          }
        />
      )}
    </SafeAreaView>
  )
}

const makeStyles = (colors: ThemeColors, isDark: boolean) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.gray50 },

  // ── Header ──
  header: {
    backgroundColor: colors.heroBg,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing['2xl'],
    overflow: 'hidden',
    borderBottomWidth: isDark ? 1 : 0,
    borderBottomColor: colors.heroBorder,
  },
  headerCircle1: {
    position: 'absolute',
    width: 160,
    height: 160,
    borderRadius: 80,
    backgroundColor: colors.heroOverlay,
    top: -60,
    right: -40,
  },
  headerCircle2: {
    position: 'absolute',
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: colors.heroOverlay,
    bottom: -30,
    left: 20,
  },
  headerTitle: {
    fontSize: fontSize['2xl'],
    fontWeight: fontWeight.bold,
    color: colors.white,
  },

  // ── Search bar card ──
  searchBarCard: {
    backgroundColor: colors.card,
    marginHorizontal: spacing.md,
    marginTop: -spacing.lg,
    borderRadius: radius.xl,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
    borderWidth: isDark ? 1 : 0,
    borderColor: colors.borderSubtle,
    ...shadow.md,
    zIndex: 10,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  inputWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.gray50,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.gray200,
    paddingHorizontal: spacing.sm,
    height: 44,
  },
  searchIcon:  { marginRight: spacing.xs },
  searchInput: { flex: 1, fontSize: fontSize.sm, color: colors.gray900 },
  clearBtn:    { padding: 4 },

  // ── Filter pill button ──
  filterBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radius.full,
    borderWidth: 1.5,
    borderColor: colors.brand,
    backgroundColor: colors.card,
    position: 'relative',
  },
  filterBtnActive: {
    backgroundColor: colors.brand,
    borderColor: colors.brand,
  },
  filterBtnText: {
    fontSize: fontSize.xs,
    fontWeight: fontWeight.semibold,
    color: colors.brand,
  },
  filterBtnTextActive: { color: colors.white },
  filterDot: {
    position: 'absolute',
    top: -3,
    right: -3,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.red500,
    borderWidth: 1.5,
    borderColor: colors.card,
  },

  // ── Active filter pills ──
  activePillsRow: {
    flexDirection: 'row',
    gap: spacing.xs,
    paddingTop: spacing.sm,
    paddingBottom: spacing.xs,
  },
  activePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: radius.full,
    backgroundColor: colors.brandLight,
    borderWidth: 1,
    borderColor: colors.brand,
  },
  activePillText: {
    fontSize: fontSize.xs,
    color: colors.brand,
    fontWeight: fontWeight.medium,
  },

  // ── Suggestions dropdown ──
  suggestionsBox: {
    marginHorizontal: spacing.md,
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: isDark ? 1 : 0,
    borderColor: colors.borderSubtle,
    ...shadow.md,
    zIndex: 99,
    overflow: 'hidden',
  },
  suggestionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.gray100,
  },
  suggestionText: { fontSize: fontSize.sm, color: colors.gray900 },

  // ── Filter panel ──
  filtersPanel: {
    backgroundColor: colors.card,
    marginHorizontal: spacing.md,
    marginTop: spacing.sm,
    borderRadius: radius.xl,
    maxHeight: 420,
    borderWidth: isDark ? 1 : 0,
    borderColor: colors.borderSubtle,
    ...shadow.md,
    overflow: 'hidden',
  },
  filterSection: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.md,
    paddingBottom: spacing.xs,
    borderBottomWidth: 1,
    borderBottomColor: colors.gray100,
  },
  filterSectionLabel: {
    fontSize: fontSize.xs,
    fontWeight: fontWeight.semibold,
    color: colors.gray500,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginBottom: spacing.sm,
  },
  chipsRow: {
    flexDirection: 'row',
    gap: spacing.xs,
  },
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radius.full,
    backgroundColor: colors.gray100,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  chipActive:    { backgroundColor: colors.brandLight, borderColor: colors.brand },
  chipText:      { fontSize: fontSize.xs, color: colors.gray700, fontWeight: fontWeight.medium },
  chipTextActive:{ color: colors.brand, fontWeight: fontWeight.semibold },

  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  priceInput: {
    flex: 1,
    height: 40,
    borderWidth: 1,
    borderColor: colors.gray200,
    borderRadius: radius.md,
    paddingHorizontal: spacing.sm,
    fontSize: fontSize.sm,
    color: colors.gray900,
    backgroundColor: colors.gray50,
  },
  priceDashWrap: { alignItems: 'center', justifyContent: 'center' },
  priceDash:     { color: colors.gray400, fontSize: fontSize.base },

  filterActions: {
    flexDirection: 'row',
    gap: spacing.sm,
    padding: spacing.md,
  },
  resetBtn: {
    flex: 1,
    paddingVertical: spacing.sm,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.gray300,
    alignItems: 'center',
  },
  resetBtnText: {
    fontSize: fontSize.sm,
    color: colors.gray500,
    fontWeight: fontWeight.semibold,
  },
  applyBtn: {
    flex: 2,
    paddingVertical: spacing.sm,
    borderRadius: radius.full,
    backgroundColor: colors.brand,
    alignItems: 'center',
  },
  applyBtnText: {
    fontSize: fontSize.sm,
    color: colors.white,
    fontWeight: fontWeight.bold,
  },

  // ── Results header ──
  resultsHeader: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
  },
  resultsCountPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    alignSelf: 'flex-start',
    backgroundColor: colors.brandLight,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: radius.full,
  },
  resultsCount: {
    fontSize: fontSize.xs,
    color: colors.brand,
    fontWeight: fontWeight.semibold,
  },

  // ── Empty / loader ──
  loaderWrap: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  empty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    padding: spacing['2xl'],
  },
  emptyIconWrap: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: colors.gray100,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xs,
  },
  emptyText:  { fontSize: fontSize.base, fontWeight: fontWeight.semibold, color: colors.gray500 },
  emptyHint:  { fontSize: fontSize.sm, color: colors.gray400, textAlign: 'center' },
  retryBtn: {
    marginTop: spacing.xs,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: radius.full,
    backgroundColor: colors.brandLight,
  },
  retryBtnText: { fontSize: fontSize.sm, color: colors.brand, fontWeight: fontWeight.semibold },

  // ── Grid ──
  grid:    { padding: spacing.md, paddingBottom: spacing['3xl'], gap: spacing.sm },
  row:     { gap: spacing.sm },
  gridItem:{ flex: 1 },
})
