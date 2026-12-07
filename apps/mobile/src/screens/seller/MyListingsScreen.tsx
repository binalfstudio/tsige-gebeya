import React from 'react'
import {
  View, Text, FlatList, TouchableOpacity,
  StyleSheet, ActivityIndicator, Alert, Image,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useNavigation } from '@react-navigation/native'
import { Ionicons } from '@expo/vector-icons'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api, getApiError, API_URL } from '@/lib/api'
import { spacing, radius, fontSize, fontWeight, shadow, type ThemeColors } from '@/components/ui/theme'
import { useTheme, useThemedStyles } from '@/theme/ThemeContext'
import { formatPrice } from '@/lib/utils'
import type { NativeStackNavigationProp } from '@react-navigation/native-stack'
import type { RootStackParamList } from '@/navigation/types'
import { useMarkListingSold } from '@/hooks/useListings'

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
  featuredUntil?: string | null
  images: Array<{ url: string; thumbnailUrl: string | null }>
  createdAt: string
  publishedAt: string | null
}

const BASE_URL = API_URL.replace('/api/v1', '')

function resolveImageUri(url: string): string {
  return url.startsWith('http') ? url : `${BASE_URL}${url}`
}

function getStatusConfig(colors: ThemeColors): Record<string, { color: string; bg: string; label: string; icon: keyof typeof Ionicons.glyphMap }> {
  return {
    DRAFT:          { color: colors.gray500,    bg: colors.gray100,     label: 'Draft',          icon: 'document-outline' },
    PENDING_REVIEW: { color: colors.accentDark, bg: colors.accentLight, label: 'Pending Review', icon: 'time-outline' },
    ACTIVE:         { color: colors.brand,      bg: colors.brandLight,  label: 'Live',      icon: 'checkmark-circle-outline' },
    PUBLISHED:      { color: colors.brand,      bg: colors.brandLight,  label: 'Live',      icon: 'checkmark-circle-outline' },
    SOLD:           { color: colors.blue700,    bg: colors.blue50,      label: 'Sold',      icon: 'bag-check-outline' },
    REJECTED:       { color: colors.red500,     bg: colors.red50,       label: 'Rejected',  icon: 'close-circle-outline' },
    SUSPENDED:      { color: colors.red500,     bg: colors.red50,       label: 'Suspended', icon: 'ban-outline' },
    ARCHIVED:       { color: colors.gray500,    bg: colors.gray100,     label: 'Archived',  icon: 'archive-outline' },
  }
}

export function MyListingsScreen() {
  const nav = useNavigation<Nav>()
  const { colors } = useTheme()
  const styles = useThemedStyles(makeStyles)
  const qc  = useQueryClient()
  const soldMut = useMarkListingSold()

  const { data, isLoading, refetch, isRefetching } = useQuery({
    queryKey: ['listings', 'mine'],
    queryFn: async () => {
      const { data } = await api.get<{ data: MyListing[] }>('/listings/me')
      return data.data
    },
  })

  const publishMut = useMutation({
    mutationFn: async (id: string) => { await api.post(`/listings/${id}/publish`) },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['listings', 'mine'] })
      Alert.alert('Submitted for Review', 'Your product has been sent to the admin for verification.')
    },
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
      {/* Green header */}
      <View style={styles.greenHeader}>
        <View style={styles.heroDeco} />
        <View style={styles.headerRow}>
          <TouchableOpacity style={styles.backBtn} onPress={() => nav.goBack()}>
            <Ionicons name="arrow-back" size={22} color={colors.white} />
          </TouchableOpacity>
          <View style={styles.headerCenter}>
            <Text style={styles.headerTitle}>My Listings</Text>
            {data && data.length > 0 && (
              <Text style={styles.headerSub}>{data.length} listing{data.length !== 1 ? 's' : ''}</Text>
            )}
          </View>
          <TouchableOpacity
            style={styles.newBtn}
            onPress={() => nav.navigate('CreateListing', {})}
          >
            <Ionicons name="add" size={22} color={colors.brand} />
          </TouchableOpacity>
        </View>
      </View>

      {isLoading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.brand} />
          <Text style={styles.loadingText}>Loading your listings…</Text>
        </View>
      ) : !data || data.length === 0 ? (
        <View style={styles.center}>
          <View style={styles.emptyIconWrap}>
            <Ionicons name="bag-handle-outline" size={40} color={colors.gray400} />
          </View>
          <Text style={styles.emptyTitle}>No listings yet</Text>
          <Text style={styles.emptyHint}>Create your first listing to start selling</Text>
          <TouchableOpacity
            style={styles.createBtn}
            onPress={() => nav.navigate('CreateListing', {})}
          >
            <Ionicons name="add-circle-outline" size={18} color={colors.white} />
            <Text style={styles.createBtnText}>Create First Listing</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={data}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.list}
          onRefresh={refetch}
          refreshing={isRefetching}
          ItemSeparatorComponent={() => <View style={{ height: spacing.sm }} />}
          renderItem={({ item }) => {
            const statusMap = getStatusConfig(colors)
            const statusCfg = statusMap[item.status] ?? statusMap['DRAFT']!
            const rawImg = item.images[0]
            const thumbUri = rawImg
              ? resolveImageUri(rawImg.thumbnailUrl ?? rawImg.url)
              : null

            return (
              <View style={styles.card}>
                {/* Card body */}
                <View style={styles.cardBody}>
                  {/* Thumbnail */}
                  <View style={styles.thumb}>
                    {thumbUri ? (
                      <Image source={{ uri: thumbUri }} style={styles.thumbImg} resizeMode="cover" />
                    ) : (
                      <View style={styles.thumbPlaceholder}>
                        <Ionicons name="camera-outline" size={22} color={colors.gray300} />
                      </View>
                    )}
                    {/* Status badge over thumb */}
                    <View style={[styles.statusBadge, { backgroundColor: statusCfg.bg }]}>
                      <Ionicons name={statusCfg.icon} size={8} color={statusCfg.color} />
                      <Text style={[styles.statusText, { color: statusCfg.color }]}>
                        {statusCfg.label}
                      </Text>
                    </View>
                  </View>

                  {/* Info */}
                  <View style={styles.cardInfo}>
                    <Text style={styles.cardTitle} numberOfLines={2}>{item.title}</Text>
                    <Text style={styles.cardPrice}>{formatPrice(item.price, item.currency)}</Text>
                    <View style={styles.metaRow}>
                      <Ionicons name="eye-outline" size={12} color={colors.gray400} />
                      <Text style={styles.metaText}>{item.views} views</Text>
                      {item.featuredUntil && new Date(item.featuredUntil) > new Date() && (
                        <View style={styles.featuredTag}>
                          <Ionicons name="star" size={10} color="#b45309" />
                          <Text style={styles.featuredTagText}>Featured</Text>
                        </View>
                      )}
                    </View>
                  </View>
                </View>

                {/* Actions */}
                <View style={styles.cardActions}>
                  <TouchableOpacity
                    style={styles.actionChip}
                    onPress={() => nav.navigate('ListingDetail', { slug: item.slug })}
                  >
                    <Ionicons name="eye-outline" size={13} color={colors.gray500} />
                    <Text style={styles.actionChipText}>View</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.actionChip}
                    onPress={() => nav.navigate('EditListing', { id: item.id })}
                  >
                    <Ionicons name="pencil-outline" size={13} color={colors.gray500} />
                    <Text style={styles.actionChipText}>Edit</Text>
                  </TouchableOpacity>

                  {(item.status === 'DRAFT' || item.status === 'REJECTED') && (
                    <TouchableOpacity
                      style={[styles.actionChip, styles.chipGreen]}
                      onPress={() => publishMut.mutate(item.id)}
                      disabled={publishMut.isPending}
                    >
                      <Ionicons name="checkmark-circle-outline" size={13} color={colors.brand} />
                      <Text style={[styles.actionChipText, { color: colors.brand }]}>
                        {item.status === 'REJECTED' ? 'Resubmit' : 'Submit'}
                      </Text>
                    </TouchableOpacity>
                  )}

                  {(item.status === 'ACTIVE' || item.status === 'PUBLISHED') && (
                    <>
                      <TouchableOpacity
                        style={[styles.actionChip, styles.chipGold]}
                        onPress={() => nav.navigate('PromoteListing', { listingId: item.id, listingTitle: item.title })}
                      >
                        <Ionicons name="rocket-outline" size={13} color="#b45309" />
                        <Text style={[styles.actionChipText, { color: '#b45309' }]}>
                          {item.featuredUntil && new Date(item.featuredUntil) > new Date() ? 'Promoted' : 'Boost'}
                        </Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        style={styles.actionChip}
                        onPress={() => unpublishMut.mutate(item.id)}
                        disabled={unpublishMut.isPending}
                      >
                        <Ionicons name="eye-off-outline" size={13} color={colors.gray500} />
                        <Text style={styles.actionChipText}>Unpublish</Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        style={[styles.actionChip, styles.chipBlue]}
                        onPress={() => soldMut.mutate(item.id)}
                        disabled={soldMut.isPending}
                      >
                        <Ionicons name="checkmark-done-outline" size={13} color="#2563eb" />
                        <Text style={[styles.actionChipText, { color: '#2563eb' }]}>Sold</Text>
                      </TouchableOpacity>
                    </>
                  )}

                  <TouchableOpacity
                    style={[styles.actionChip, styles.chipRed]}
                    onPress={() => confirmDelete(item.id, item.title)}
                    disabled={deleteMut.isPending}
                  >
                    <Ionicons name="trash-outline" size={13} color="#dc2626" />
                    <Text style={[styles.actionChipText, { color: '#dc2626' }]}>Delete</Text>
                  </TouchableOpacity>
                </View>
              </View>
            )
          }}
        />
      )}
    </SafeAreaView>
  )
}

const makeStyles = (colors: ThemeColors, isDark: boolean) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.surface },

  // Header
  greenHeader: {
    backgroundColor: colors.heroBg,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.xl,
    overflow: 'hidden',
    borderBottomWidth: isDark ? 1 : 0,
    borderBottomColor: colors.heroBorder,
  },
  heroDeco: {
    position: 'absolute', width: 200, height: 200, borderRadius: 100,
    backgroundColor: colors.heroOverlay, top: -80, right: -60,
  },
  headerRow:   { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  backBtn:     { width: 38, height: 38, alignItems: 'center', justifyContent: 'center' },
  headerCenter:{ flex: 1 },
  headerTitle: { fontSize: fontSize.lg, fontWeight: fontWeight.bold, color: colors.white },
  headerSub:   { fontSize: fontSize.xs, color: 'rgba(255,255,255,0.75)', marginTop: 1 },
  newBtn: {
    width: 38, height: 38, borderRadius: radius.full,
    backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center',
    borderWidth: isDark ? 1 : 0, borderColor: colors.border,
    ...shadow.sm,
  },

  // States
  center: {
    flex: 1, alignItems: 'center', justifyContent: 'center',
    gap: spacing.md, padding: spacing['2xl'],
  },
  loadingText:  { fontSize: fontSize.sm, color: colors.gray500 },
  emptyIconWrap:{
    width: 80, height: 80, borderRadius: radius.full,
    backgroundColor: colors.gray100, alignItems: 'center', justifyContent: 'center',
  },
  emptyTitle:   { fontSize: fontSize.lg, fontWeight: fontWeight.bold, color: colors.gray700 },
  emptyHint:    { fontSize: fontSize.sm, color: colors.gray500, textAlign: 'center' },
  createBtn: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.sm,
    backgroundColor: colors.brand, borderRadius: radius.full,
    paddingHorizontal: spacing.xl, paddingVertical: spacing.md, marginTop: spacing.sm,
  },
  createBtnText: { color: colors.white, fontWeight: fontWeight.bold, fontSize: fontSize.sm },

  // List
  list: { padding: spacing.md, paddingBottom: spacing['4xl'] },

  // Card
  card: {
    backgroundColor: colors.card, borderRadius: radius.xl,
    borderWidth: isDark ? 1 : 0, borderColor: colors.borderSubtle,
    overflow: 'hidden', ...shadow.sm,
  },
  cardBody: { flexDirection: 'row', gap: spacing.md, padding: spacing.md },

  // Thumbnail
  thumb: { position: 'relative', width: 80, height: 80 },
  thumbImg: {
    width: 80, height: 80, borderRadius: radius.lg,
    backgroundColor: colors.gray100,
  },
  thumbPlaceholder: {
    width: 80, height: 80, borderRadius: radius.lg,
    backgroundColor: colors.gray100, alignItems: 'center', justifyContent: 'center',
  },
  statusBadge: {
    position: 'absolute', bottom: 4, left: 0, right: 0,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 3, paddingVertical: 2, borderRadius: radius.sm, marginHorizontal: 4,
  },
  statusText: { fontSize: 9, fontWeight: fontWeight.bold },

  // Card info
  cardInfo:  { flex: 1, gap: 4, justifyContent: 'center' },
  cardTitle: { fontSize: fontSize.sm, fontWeight: fontWeight.semibold, color: colors.gray900, lineHeight: 18 },
  cardPrice: { fontSize: fontSize.base, fontWeight: fontWeight.bold, color: colors.brand },
  metaRow:   { flexDirection: 'row', alignItems: 'center', gap: 4 },
  metaText:  { fontSize: fontSize.xs, color: colors.gray400 },

  // Action chips
  cardActions: {
    flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs,
    paddingHorizontal: spacing.md, paddingBottom: spacing.md,
    borderTopWidth: 1, borderTopColor: colors.gray100, paddingTop: spacing.sm,
  },
  actionChip: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    paddingHorizontal: spacing.sm, paddingVertical: 5,
    borderRadius: radius.full, backgroundColor: colors.gray100,
  },
  actionChipText: { fontSize: fontSize.xs, color: colors.gray500, fontWeight: fontWeight.medium },
  chipGreen:  { backgroundColor: colors.brandLight },
  chipBlue:   { backgroundColor: colors.blue50 },
  chipGold:   { backgroundColor: colors.accentLight },
  chipRed:    { backgroundColor: colors.red50 },
  featuredTag: {
    flexDirection: 'row', alignItems: 'center', gap: 3,
    backgroundColor: colors.accentLight, paddingHorizontal: 6, paddingVertical: 1,
    borderRadius: radius.full, marginLeft: 6,
  },
  featuredTagText: { fontSize: 10, fontWeight: fontWeight.bold, color: colors.accentDark },
})
