import React, { useState, useCallback } from 'react'
import {
  View, Text, ScrollView, TextInput, TouchableOpacity,
  StyleSheet, FlatList, ActivityIndicator, StatusBar, RefreshControl,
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
import { ListingCard } from '@/components/listing/ListingCard'
import { colors, spacing, radius, fontSize, fontWeight } from '@/components/ui/theme'
import { localizedName } from '@/lib/utils'

// Composite type so we can navigate to both the root stack and the tab screens
type HomeNav = CompositeNavigationProp<
  BottomTabNavigationProp<TabParamList, 'HomeTab'>,
  NativeStackNavigationProp<RootStackParamList>
>

export function HomeScreen() {
  const { t } = useTranslation()
  const nav = useNavigation<HomeNav>()
  const [query, setQuery] = useState('')

  const { data: categories, refetch: refetchCats } = useCategoryTree()
  const { data: featured, refetch: refetchFeatured } = useBrowseListings({ featured: 'true' as unknown as boolean, limit: 6 })
  const { data: latest, refetch: refetchLatest }     = useBrowseListings({ limit: 10, sortBy: 'publishedAt', sortOrder: 'desc' })
  const [isRefreshing, setIsRefreshing] = useState(false)

  const handleRefresh = useCallback(async () => {
    setIsRefreshing(true)
    await Promise.all([refetchCats(), refetchFeatured(), refetchLatest()])
    setIsRefreshing(false)
  }, [refetchCats, refetchFeatured, refetchLatest])

  function handleSearch() {
    if (query.trim()) nav.navigate('SearchTab', { q: query.trim() })
  }

  const rootCats = categories?.slice(0, 10) ?? []

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <StatusBar barStyle="light-content" backgroundColor={colors.brand} />
      <ScrollView
          showsVerticalScrollIndicator={false}
          stickyHeaderIndices={[0]}
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={() => void handleRefresh()}
              tintColor={colors.brand}
              colors={[colors.brand]}
            />
          }
        >

        {/* ── Sticky hero + search ── */}
        <View style={styles.heroWrap}>
          <View style={styles.hero}>
            <Text style={styles.heroTitle}>🇪🇹 EthioMarket</Text>
            <Text style={styles.heroSub}>{t('home.tagline')}</Text>
            <View style={styles.searchBar}>
              <Ionicons name="search" size={18} color={colors.gray400} style={styles.searchIcon} />
              <TextInput
                style={styles.searchInput}
                placeholder={t('home.searchPlaceholder')}
                placeholderTextColor={colors.gray400}
                value={query}
                onChangeText={setQuery}
                returnKeyType="search"
                onSubmitEditing={handleSearch}
              />
              {query.length > 0 && (
                <TouchableOpacity onPress={() => setQuery('')} style={styles.clearBtn}>
                  <Ionicons name="close-circle" size={16} color={colors.gray400} />
                </TouchableOpacity>
              )}
              <TouchableOpacity onPress={handleSearch} style={styles.searchBtn}>
                <Text style={styles.searchBtnText}>{t('common.search')}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>

        {/* ── Categories ── */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{t('home.browseCategories')}</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.catsScroll}>
            {rootCats.map((cat, i) => {
              const bgs   = ['#eff6ff','#f0fdf4','#fdf4ff','#fff7ed','#fef2f2','#f0fdfa','#fffbeb','#f5f3ff']
              const texts = ['#1d4ed8','#15803d','#7e22ce','#c2410c','#dc2626','#0f766e','#b45309','#6d28d9']
              const bg    = bgs[i % bgs.length]   ?? '#f3f4f6'
              const text  = texts[i % texts.length] ?? '#374151'
              return (
                <TouchableOpacity
                  key={cat.id}
                  style={[styles.catChip, { backgroundColor: bg }]}
                  onPress={() => nav.navigate('SearchTab', { categoryId: cat.id })}
                >
                  <Text style={[styles.catText, { color: text }]}>{localizedName(cat)}</Text>
                  {(cat._count?.listings ?? 0) > 0 && (
                    <Text style={[styles.catCount, { color: text }]}>{cat._count?.listings}</Text>
                  )}
                </TouchableOpacity>
              )
            })}
          </ScrollView>
        </View>

        {/* ── Featured ── */}
        {(featured?.data?.length ?? 0) > 0 && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>⭐ {t('home.featured')}</Text>
              <TouchableOpacity onPress={() => nav.navigate('SearchTab')}>
                <Text style={styles.seeAll}>{t('common.seeAll')}</Text>
              </TouchableOpacity>
            </View>
            <FlatList
              data={featured!.data}
              keyExtractor={(item) => item.id}
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.listScroll}
              renderItem={({ item }) => (
                <View style={styles.cardWrap}>
                  <ListingCard listing={item} compact />
                </View>
              )}
            />
          </View>
        )}

        {/* ── Latest ── */}
        <View style={[styles.section, styles.sectionLast]}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>{t('home.latest')}</Text>
            <TouchableOpacity onPress={() => nav.navigate('SearchTab')}>
              <Text style={styles.seeAll}>{t('common.seeAll')}</Text>
            </TouchableOpacity>
          </View>

          {!latest ? (
            <ActivityIndicator size="large" color={colors.brand} style={{ marginTop: 40 }} />
          ) : latest.data.length === 0 ? (
            <View style={styles.empty}>
              <Ionicons name="bag-handle-outline" size={40} color={colors.gray300} />
              <Text style={styles.emptyText}>{t('home.noListings')}</Text>
              <Text style={styles.emptyHint}>{t('home.noListingsHint')}</Text>
            </View>
          ) : (
            <View style={styles.grid}>
              {latest.data.map((item) => (
                <View key={item.id} style={styles.gridItem}>
                  <ListingCard listing={item} />
                </View>
              ))}
            </View>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safe:          { flex: 1, backgroundColor: colors.gray50 },
  heroWrap:      { backgroundColor: colors.brand },
  hero:          { padding: spacing.lg, paddingBottom: spacing['2xl'] },
  heroTitle:     { fontSize: fontSize.xl, fontWeight: fontWeight.bold, color: colors.white, marginBottom: 2 },
  heroSub:       { fontSize: fontSize.sm, color: 'rgba(255,255,255,0.85)', marginBottom: spacing.md },
  searchBar:     { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.white, borderRadius: radius.lg, paddingLeft: spacing.sm, overflow: 'hidden' },
  searchIcon:    { marginRight: 4 },
  searchInput:   { flex: 1, height: 44, fontSize: fontSize.sm, color: colors.gray900 },
  clearBtn:      { padding: spacing.sm },
  searchBtn:     { backgroundColor: colors.brandDark, paddingHorizontal: spacing.lg, height: 44, alignItems: 'center', justifyContent: 'center' },
  searchBtnText: { color: colors.white, fontWeight: fontWeight.semibold, fontSize: fontSize.sm },
  section:       { marginTop: spacing.lg, paddingHorizontal: spacing.lg },
  sectionLast:   { paddingBottom: spacing['3xl'] },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.sm },
  sectionTitle:  { fontSize: fontSize.base, fontWeight: fontWeight.bold, color: colors.gray900 },
  seeAll:        { fontSize: fontSize.sm, color: colors.brand, fontWeight: fontWeight.semibold },
  catsScroll:    { gap: spacing.sm, paddingVertical: spacing.xs, paddingRight: spacing.lg },
  catChip:       { paddingHorizontal: spacing.md, paddingVertical: spacing.sm, borderRadius: radius.full },
  catText:       { fontSize: fontSize.sm, fontWeight: fontWeight.semibold },
  catCount:      { fontSize: 10, opacity: 0.7, marginTop: 1 },
  listScroll:    { gap: spacing.sm, paddingRight: spacing.lg },
  cardWrap:      { width: 170 },
  grid:          { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  gridItem:      { width: '48.5%' },
  empty:         { alignItems: 'center', paddingVertical: 40, gap: spacing.sm },
  emptyText:     { fontSize: fontSize.base, fontWeight: fontWeight.semibold, color: colors.gray500 },
  emptyHint:     { fontSize: fontSize.sm, color: colors.gray400 },
})
