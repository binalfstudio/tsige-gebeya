import React from 'react'
import { View, Text, FlatList, StyleSheet, ActivityIndicator, TouchableOpacity, Dimensions } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useNavigation } from '@react-navigation/native'
import { Ionicons } from '@expo/vector-icons'
import { useFavorites, useToggleFavorite } from '@/hooks/useFavorites'
import { useMe } from '@/hooks/useAuth'
import { ListingCard } from '@/components/listing/ListingCard'
import { Button } from '@/components/ui/Button'
import { spacing, radius, fontSize, fontWeight, type ThemeColors } from '@/components/ui/theme'
import { useTheme, useThemedStyles } from '@/theme/ThemeContext'
import type { NativeStackNavigationProp } from '@react-navigation/native-stack'
import type { RootStackParamList } from '@/navigation/types'

type Nav = NativeStackNavigationProp<RootStackParamList>
const { width: SCREEN_W } = Dimensions.get('window')
const COL_W = (SCREEN_W - spacing.md * 3) / 2

export function FavoritesScreen() {
  const nav = useNavigation<Nav>()
  const { colors } = useTheme()
  const styles = useThemedStyles(makeStyles)
  const { data: me } = useMe()
  const { data, isLoading, refetch, isRefetching } = useFavorites()
  const { remove } = useToggleFavorite()

  const renderHeader = (count?: number) => (
    <View style={styles.headerBar}>
      <View style={styles.headerLeft}>
        <View style={styles.headerIconBadge}>
          <Ionicons name="heart" size={18} color={colors.rose} />
        </View>
        <Text style={styles.headerTitle}>Saved</Text>
      </View>
      {count !== undefined && (
        <View style={styles.countPill}>
          <Text style={styles.countText}>{count}</Text>
        </View>
      )}
    </View>
  )

  // ── Guest ─────────────────────────────────────────────────────
  if (!me) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        {renderHeader()}
        <View style={styles.stateBox}>
          <View style={styles.stateIconWrap}>
            <Ionicons name="heart-outline" size={36} color={colors.rose} />
          </View>
          <Text style={styles.stateTitle}>Save your favourites</Text>
          <Text style={styles.stateHint}>Log in to save listings and access them anytime.</Text>
          <Button title="Log In" onPress={() => nav.navigate('Auth')} size="lg" style={styles.stateBtn} />
          <TouchableOpacity onPress={() => nav.navigate('Auth')}>
            <Text style={styles.registerLink}>Don't have an account? Register →</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    )
  }

  // ── Loading ───────────────────────────────────────────────────
  if (isLoading) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        {renderHeader()}
        <ActivityIndicator size="large" color={colors.brand} style={styles.loader} />
      </SafeAreaView>
    )
  }

  // ── Empty ─────────────────────────────────────────────────────
  const favoritesList = data?.data ?? []
  const totalCount    = data?.pagination?.total ?? favoritesList.length

  if (!data || favoritesList.length === 0) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        {renderHeader()}
        <View style={styles.stateBox}>
          <View style={styles.stateIconWrap}>
            <Ionicons name="heart-outline" size={36} color={colors.gray400} />
          </View>
          <Text style={styles.stateTitle}>No saved listings yet</Text>
          <Text style={styles.stateHint}>Tap the heart icon on any listing to save it here.</Text>
          <Button title="Browse Listings" onPress={() => nav.navigate('Main' as never)} variant="secondary" size="lg" style={styles.stateBtn} />
        </View>
      </SafeAreaView>
    )
  }

  // ── Grid ──────────────────────────────────────────────────────
  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      {renderHeader(totalCount)}
      <FlatList
        data={favoritesList}
        keyExtractor={(f) => f.id}
        numColumns={2}
        contentContainerStyle={styles.grid}
        columnWrapperStyle={styles.row}
        onRefresh={refetch}
        refreshing={isRefetching}
        renderItem={({ item }) => (
          <View style={styles.col}>
            <ListingCard
              listing={item.listing}
              isFavorited
              onFavorite={() => remove.mutate(item.listing.id)}
            />
          </View>
        )}
      />
    </SafeAreaView>
  )
}

const makeStyles = (colors: ThemeColors) => StyleSheet.create({
  safe:        { flex: 1, backgroundColor: colors.surface },
  headerBar:   { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: spacing.lg, paddingVertical: spacing.md, backgroundColor: colors.card, borderBottomWidth: 1, borderBottomColor: colors.borderSubtle },
  headerLeft:  { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  headerIconBadge: { width: 34, height: 34, borderRadius: radius.md, backgroundColor: colors.roseLight, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontSize: fontSize.xl, fontWeight: fontWeight.extrabold, color: colors.gray900 },
  countPill:   { backgroundColor: colors.brandLight, paddingHorizontal: spacing.md, paddingVertical: 4, borderRadius: radius.full, borderWidth: 1, borderColor: colors.brandMid },
  countText:   { fontSize: fontSize.xs, fontWeight: fontWeight.bold, color: colors.brand },
  loader:      { marginTop: 60 },
  stateBox:    { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing['3xl'], gap: spacing.md },
  stateIconWrap: { width: 76, height: 76, borderRadius: 26, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.borderSubtle, alignItems: 'center', justifyContent: 'center' },
  stateTitle:  { fontSize: fontSize.lg, fontWeight: fontWeight.bold, color: colors.gray900 },
  stateHint:   { fontSize: fontSize.sm, color: colors.gray500, textAlign: 'center', lineHeight: 20 },
  stateBtn:    { width: '100%', marginTop: spacing.sm },
  registerLink:{ fontSize: fontSize.sm, color: colors.brand, fontWeight: fontWeight.semibold },
  grid:        { padding: spacing.md, paddingBottom: spacing['4xl'] },
  row:         { gap: spacing.md },
  col:         { width: COL_W },
})
