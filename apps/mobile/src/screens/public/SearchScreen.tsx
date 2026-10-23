import React, { useEffect, useMemo, useState } from 'react'
import {
  View, Text, TextInput, TouchableOpacity, FlatList,
  StyleSheet, ActivityIndicator, ScrollView,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useRoute } from '@react-navigation/native'
import { Ionicons } from '@expo/vector-icons'
import { useTranslation } from 'react-i18next'
import { useSearch } from '@/hooks/useSearch'
import { useCategoryTree } from '@/hooks/useCategories'
import { useLocationTree } from '@/hooks/useLocations'
import { ListingCard } from '@/components/listing/ListingCard'
import { colors, spacing, radius, fontSize, fontWeight } from '@/components/ui/theme'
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
  const route = useRoute<RouteProp<TabParamList, 'SearchTab'>>()

  const [query,      setQuery]      = useState('')
  const [catId,      setCatId]      = useState('')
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

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      {/* Search bar */}
      <View style={styles.searchRow}>
        <View style={styles.inputWrap}>
          <Ionicons name="search" size={16} color={colors.gray400} style={styles.searchIcon} />
          <TextInput
            style={styles.searchInput}
            placeholder={t('search.placeholder')}
            placeholderTextColor={colors.gray400}
            value={query}
            onChangeText={setQuery}
            returnKeyType="search"
          />
          {query.length > 0 && (
            <TouchableOpacity onPress={() => setQuery('')} style={styles.clearBtn}>
              <Ionicons name="close-circle" size={15} color={colors.gray400} />
            </TouchableOpacity>
          )}
        </View>
        <TouchableOpacity style={styles.filterBtn} onPress={() => setShowFilters(v => !v)}>
          <Ionicons name="options-outline" size={20} color={showFilters ? colors.brand : colors.gray700} />
        </TouchableOpacity>
      </View>

      {/* Filters panel */}
      {showFilters && (
        <View style={styles.filtersPanel}>
          {/* Sort */}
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

          {/* Condition */}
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

          {/* Category */}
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

          {/* Location */}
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
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipsRow}>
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

          {/* Price range */}
          <View style={styles.priceRow}>
            <Text style={styles.priceLabel}>{t('search.priceRange')}</Text>
            <TextInput
              style={styles.priceInput}
              placeholder={t('search.minPrice')}
              placeholderTextColor={colors.gray400}
              keyboardType="numeric"
              value={minInput}
              onChangeText={setMinInput}
            />
            <Text style={styles.priceDash}>–</Text>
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
      )}

      {/* Results header */}
      {data && (
        <View style={styles.resultsHeader}>
          <Text style={styles.resultsCount}>
            {t('search.resultsCount', { count: total })}
            {debouncedQuery ? ` ${t('search.resultsFor', { query: debouncedQuery })}` : ''}
          </Text>
        </View>
      )}

      {/* Results grid */}
      {isError ? (
        <View style={styles.empty}>
          <Ionicons name="cloud-offline-outline" size={40} color={colors.gray300} />
          <Text style={styles.emptyText}>{t('search.loadFailed')}</Text>
          <TouchableOpacity onPress={() => void refetch()}>
            <Text style={styles.retry}>{t('common.retry')}</Text>
          </TouchableOpacity>
        </View>
      ) : isFetching && !data ? (
        <ActivityIndicator size="large" color={colors.brand} style={styles.loader} />
      ) : listings.length === 0 ? (
        <View style={styles.empty}>
          <Ionicons name="search-outline" size={40} color={colors.gray300} />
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
              <ListingCard listing={item} />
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

const styles = StyleSheet.create({
  safe:          { flex: 1, backgroundColor: colors.gray50 },
  searchRow:     { flexDirection: 'row', gap: spacing.sm, padding: spacing.md, backgroundColor: colors.white, borderBottomWidth: 1, borderBottomColor: colors.gray200 },
  inputWrap:     { flex: 1, flexDirection: 'row', alignItems: 'center', backgroundColor: colors.gray100, borderRadius: radius.lg, paddingHorizontal: spacing.sm },
  searchIcon:    { marginRight: 4 },
  searchInput:   { flex: 1, height: 40, fontSize: fontSize.sm, color: colors.gray900 },
  clearBtn:      { padding: 4 },
  filterBtn:     { width: 40, height: 40, borderRadius: radius.md, backgroundColor: colors.gray100, alignItems: 'center', justifyContent: 'center' },
  filtersPanel:  { backgroundColor: colors.white, borderBottomWidth: 1, borderBottomColor: colors.gray200, paddingVertical: spacing.sm, gap: spacing.xs },
  chipsRow:      { flexDirection: 'row', gap: spacing.sm, paddingHorizontal: spacing.md },
  chip:          { paddingHorizontal: spacing.md, paddingVertical: spacing.xs + 2, borderRadius: radius.full, backgroundColor: colors.gray100, borderWidth: 1, borderColor: 'transparent' },
  chipActive:    { backgroundColor: colors.brandLight, borderColor: colors.brand },
  chipText:      { fontSize: fontSize.xs, color: colors.gray700, fontWeight: fontWeight.medium },
  chipTextActive:{ color: colors.brand, fontWeight: fontWeight.semibold },
  priceRow:      { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingHorizontal: spacing.md, paddingTop: spacing.xs },
  priceLabel:    { fontSize: fontSize.xs, color: colors.gray500, fontWeight: fontWeight.medium },
  priceInput:    { flex: 1, height: 36, borderWidth: 1, borderColor: colors.gray200, borderRadius: radius.md, paddingHorizontal: spacing.sm, fontSize: fontSize.sm, color: colors.gray900 },
  priceDash:     { color: colors.gray400 },
  resultsHeader: { paddingHorizontal: spacing.lg, paddingVertical: spacing.sm },
  resultsCount:  { fontSize: fontSize.sm, color: colors.gray500 },
  loader:        { marginTop: 60 },
  empty:         { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.sm },
  emptyText:     { fontSize: fontSize.base, fontWeight: fontWeight.semibold, color: colors.gray500 },
  emptyHint:     { fontSize: fontSize.sm, color: colors.gray400, textAlign: 'center', paddingHorizontal: spacing['2xl'] },
  retry:         { fontSize: fontSize.sm, color: colors.brand, fontWeight: fontWeight.semibold },
  grid:          { padding: spacing.md, paddingBottom: spacing['3xl'], gap: spacing.sm },
  row:           { gap: spacing.sm },
  gridItem:      { flex: 1 },
})
