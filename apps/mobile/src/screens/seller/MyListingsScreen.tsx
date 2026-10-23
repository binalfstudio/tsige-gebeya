import React from 'react'
import {
  View, Text, FlatList, TouchableOpacity,
  StyleSheet, ActivityIndicator, Alert,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useNavigation } from '@react-navigation/native'
import { Ionicons } from '@expo/vector-icons'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api, getApiError } from '@/lib/api'
import { colors, spacing, radius, fontSize, fontWeight } from '@/components/ui/theme'
import { formatPrice } from '@/lib/utils'
import type { NativeStackNavigationProp } from '@react-navigation/native-stack'
import type { RootStackParamList } from '@/navigation/types'

type Nav = NativeStackNavigationProp<RootStackParamList>

interface MyListing {
  id: string
  slug: string
  title: string
  price: number
  currency: string
  status: string
  condition: string
  views: number
  images: Array<{ url: string; thumbnailUrl: string | null }>
  createdAt: string
  publishedAt: string | null
}

const STATUS_COLOR: Record<string, string> = {
  DRAFT:     '#9ca3af',
  PUBLISHED: '#16a34a',
  SOLD:      '#2563eb',
  SUSPENDED: '#dc2626',
  ARCHIVED:  '#6b7280',
}

export function MyListingsScreen() {
  const nav = useNavigation<Nav>()
  const qc  = useQueryClient()

  const { data, isLoading, refetch, isRefetching } = useQuery({
    queryKey: ['listings', 'mine'],
    queryFn: async () => {
      const { data } = await api.get<{ data: MyListing[] }>('/listings/me')
      return data.data
    },
  })

  const publishMut = useMutation({
    mutationFn: async (id: string) => { await api.post(`/listings/${id}/publish`) },
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['listings', 'mine'] }),
    onError:   (err) => Alert.alert('Error', getApiError(err).message),
  })

  const unpublishMut = useMutation({
    mutationFn: async (id: string) => { await api.post(`/listings/${id}/unpublish`) },
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['listings', 'mine'] }),
    onError:   (err) => Alert.alert('Error', getApiError(err).message),
  })

  const deleteMut = useMutation({
    mutationFn: async (id: string) => { await api.delete(`/listings/${id}`) },
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['listings', 'mine'] }),
    onError:   (err) => Alert.alert('Error', getApiError(err).message),
  })

  function confirmDelete(id: string, title: string) {
    Alert.alert(
      'Delete Listing',
      `Are you sure you want to delete "${title}"? This cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: () => deleteMut.mutate(id) },
      ],
    )
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => nav.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color={colors.gray700} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>My Listings</Text>
        <TouchableOpacity
          style={styles.newBtn}
          onPress={() => nav.navigate('CreateListing', {})}
        >
          <Ionicons name="add" size={22} color={colors.white} />
        </TouchableOpacity>
      </View>

      {isLoading ? (
        <ActivityIndicator size="large" color={colors.brand} style={styles.loader} />
      ) : !data || data.length === 0 ? (
        <View style={styles.empty}>
          <Ionicons name="bag-handle-outline" size={48} color={colors.gray300} />
          <Text style={styles.emptyTitle}>No listings yet</Text>
          <Text style={styles.emptyHint}>Tap + to create your first listing</Text>
          <TouchableOpacity
            style={styles.createBtn}
            onPress={() => nav.navigate('CreateListing', {})}
          >
            <Text style={styles.createBtnText}>Create Listing</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={data}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.list}
          onRefresh={refetch}
          refreshing={isRefetching}
          renderItem={({ item }) => (
            <View style={styles.card}>
              {/* Title + status */}
              <View style={styles.cardTop}>
                <View style={styles.cardMain}>
                  <Text style={styles.cardTitle} numberOfLines={2}>{item.title}</Text>
                  <Text style={styles.cardPrice}>{formatPrice(item.price, item.currency)}</Text>
                  <View style={styles.cardMeta}>
                    <View style={[
                      styles.statusBadge,
                      { backgroundColor: (STATUS_COLOR[item.status] ?? '#9ca3af') + '22' },
                    ]}>
                      <Text style={[
                        styles.statusText,
                        { color: STATUS_COLOR[item.status] ?? '#9ca3af' },
                      ]}>
                        {item.status}
                      </Text>
                    </View>
                    <Text style={styles.viewsText}>
                      {'  '}{item.views} views
                    </Text>
                  </View>
                </View>
              </View>

              {/* Actions */}
              <View style={styles.cardActions}>
                <TouchableOpacity
                  style={styles.actionBtn}
                  onPress={() => nav.navigate('ListingDetail', { slug: item.slug })}
                >
                  <Ionicons name="eye-outline" size={15} color={colors.gray500} />
                  <Text style={styles.actionText}>View</Text>
                </TouchableOpacity>

                {item.status === 'DRAFT' && (
                  <TouchableOpacity
                    style={[styles.actionBtn, styles.actionPrimary]}
                    onPress={() => publishMut.mutate(item.id)}
                    disabled={publishMut.isPending}
                  >
                    <Ionicons name="checkmark-circle-outline" size={15} color={colors.brand} />
                    <Text style={[styles.actionText, { color: colors.brand }]}>Publish</Text>
                  </TouchableOpacity>
                )}

                {item.status === 'PUBLISHED' && (
                  <TouchableOpacity
                    style={styles.actionBtn}
                    onPress={() => unpublishMut.mutate(item.id)}
                    disabled={unpublishMut.isPending}
                  >
                    <Ionicons name="eye-off-outline" size={15} color={colors.gray500} />
                    <Text style={styles.actionText}>Unpublish</Text>
                  </TouchableOpacity>
                )}

                <TouchableOpacity
                  style={[styles.actionBtn, styles.actionDanger]}
                  onPress={() => confirmDelete(item.id, item.title)}
                  disabled={deleteMut.isPending}
                >
                  <Ionicons name="trash-outline" size={15} color="#ef4444" />
                  <Text style={[styles.actionText, { color: '#ef4444' }]}>Delete</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
        />
      )}
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safe:          { flex: 1, backgroundColor: colors.gray50 },
  header:        {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    backgroundColor: colors.white,
    borderBottomWidth: 1,
    borderBottomColor: colors.gray200,
  },
  backBtn:       { padding: spacing.xs },
  headerTitle:   {
    flex: 1,
    fontSize: fontSize.lg,
    fontWeight: fontWeight.bold,
    color: colors.gray900,
    marginLeft: spacing.sm,
  },
  newBtn:        {
    width: 36,
    height: 36,
    borderRadius: radius.md,
    backgroundColor: colors.brand,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loader:        { marginTop: 60 },
  empty:         {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
    padding: spacing['2xl'],
  },
  emptyTitle:    { fontSize: fontSize.lg, fontWeight: fontWeight.semibold, color: colors.gray500 },
  emptyHint:     { fontSize: fontSize.sm, color: colors.gray400 },
  createBtn:     {
    backgroundColor: colors.brand,
    borderRadius: radius.lg,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
    marginTop: spacing.sm,
  },
  createBtnText: { color: colors.white, fontWeight: fontWeight.bold },
  list:          { padding: spacing.md, gap: spacing.sm, paddingBottom: spacing['3xl'] },
  card:          {
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.gray200,
  },
  cardTop:       { flexDirection: 'row', gap: spacing.md },
  cardMain:      { flex: 1, gap: 4 },
  cardTitle:     {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.semibold,
    color: colors.gray900,
    lineHeight: 18,
  },
  cardPrice:     { fontSize: fontSize.base, fontWeight: fontWeight.bold, color: colors.brand },
  cardMeta:      { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginTop: 2 },
  statusBadge:   { paddingHorizontal: 7, paddingVertical: 2, borderRadius: radius.full },
  statusText:    { fontSize: 10, fontWeight: fontWeight.bold },
  viewsText:     { fontSize: fontSize.xs, color: colors.gray400 },
  cardActions:   {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.md,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.gray100,
    flexWrap: 'wrap',
  },
  actionBtn:     {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radius.md,
    backgroundColor: colors.gray100,
  },
  actionPrimary: { backgroundColor: colors.brandLight },
  actionDanger:  { backgroundColor: '#fef2f2' },
  actionText:    { fontSize: fontSize.xs, color: colors.gray500, fontWeight: fontWeight.medium },
})
