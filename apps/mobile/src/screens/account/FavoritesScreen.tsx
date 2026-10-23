import React from 'react'
import { View, Text, FlatList, StyleSheet, ActivityIndicator, TouchableOpacity } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useNavigation } from '@react-navigation/native'
import { Ionicons } from '@expo/vector-icons'
import { useFavorites, useToggleFavorite } from '@/hooks/useFavorites'
import { useMe } from '@/hooks/useAuth'
import { ListingCard } from '@/components/listing/ListingCard'
import { Button } from '@/components/ui/Button'
import { colors, spacing, fontSize, fontWeight } from '@/components/ui/theme'
import type { NativeStackNavigationProp } from '@react-navigation/native-stack'
import type { RootStackParamList } from '@/navigation/types'

type Nav = NativeStackNavigationProp<RootStackParamList>

export function FavoritesScreen() {
  const nav = useNavigation<Nav>()
  const { data: me } = useMe()
  const { data, isLoading, refetch, isRefetching } = useFavorites()
  const { remove } = useToggleFavorite()

  if (!me) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <View style={styles.authPrompt}>
          <Ionicons name="heart-outline" size={56} color={colors.gray300} />
          <Text style={styles.authTitle}>Save your favorites</Text>
          <Text style={styles.authHint}>Log in to save listings and access them anytime</Text>
          <Button title="Log In" onPress={() => nav.navigate('Auth')} style={styles.authBtn} />
          <TouchableOpacity onPress={() => nav.navigate('Auth')}>
            <Text style={styles.registerLink}>Don't have an account? Register</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    )
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Saved Listings</Text>
        {(data?.pagination.total ?? 0) > 0 && (
          <Text style={styles.headerCount}>{data?.pagination.total}</Text>
        )}
      </View>

      {isLoading ? (
        <ActivityIndicator size="large" color={colors.brand} style={styles.loader} />
      ) : !data || data.data.length === 0 ? (
        <View style={styles.empty}>
          <Ionicons name="heart-outline" size={48} color={colors.gray300} />
          <Text style={styles.emptyTitle}>No saved listings</Text>
          <Text style={styles.emptyHint}>Tap the heart icon on any listing to save it here</Text>
          <Button title="Browse Listings" onPress={() => nav.navigate('Main' as never)} variant="secondary" style={styles.browseBtn} />
        </View>
      ) : (
        <FlatList
          data={data.data}
          keyExtractor={(f) => f.id}
          numColumns={2}
          contentContainerStyle={styles.grid}
          columnWrapperStyle={styles.row}
          onRefresh={refetch}
          refreshing={isRefetching}
          renderItem={({ item }) => (
            <View style={styles.gridItem}>
              <ListingCard
                listing={item.listing}
                isFavorited
                onFavorite={() => remove.mutate(item.listing.id)}
              />
            </View>
          )}
        />
      )}
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safe:         { flex: 1, backgroundColor: colors.gray50 },
  header:       { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: spacing.lg, paddingBottom: spacing.md, backgroundColor: colors.white, borderBottomWidth: 1, borderBottomColor: colors.gray200 },
  headerTitle:  { fontSize: fontSize.xl, fontWeight: fontWeight.bold, color: colors.gray900 },
  headerCount:  { fontSize: fontSize.sm, color: colors.gray400, fontWeight: fontWeight.medium },
  loader:       { marginTop: 60 },
  empty:        { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.md, padding: spacing['2xl'] },
  emptyTitle:   { fontSize: fontSize.lg, fontWeight: fontWeight.semibold, color: colors.gray500 },
  emptyHint:    { fontSize: fontSize.sm, color: colors.gray400, textAlign: 'center', lineHeight: 20 },
  browseBtn:    { marginTop: spacing.sm },
  authPrompt:   { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.md, padding: spacing['2xl'] },
  authTitle:    { fontSize: fontSize.xl, fontWeight: fontWeight.bold, color: colors.gray900 },
  authHint:     { fontSize: fontSize.sm, color: colors.gray400, textAlign: 'center', lineHeight: 20 },
  authBtn:      { marginTop: spacing.sm, width: '100%' },
  registerLink: { fontSize: fontSize.sm, color: colors.brand, fontWeight: fontWeight.medium },
  grid:         { padding: spacing.md, paddingBottom: spacing['3xl'] },
  row:          { gap: spacing.sm },
  gridItem:     { flex: 1 },
})
