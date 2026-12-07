import React, { useState } from 'react'
import {
  View, Text, FlatList, TouchableOpacity, StyleSheet,
  ActivityIndicator, Alert, Image,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useNavigation } from '@react-navigation/native'
import { Ionicons } from '@expo/vector-icons'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api, getApiError, API_URL } from '@/lib/api'
import { spacing, radius, fontSize, fontWeight, type ThemeColors } from '@/components/ui/theme'
import { useTheme, useThemedStyles } from '@/theme/ThemeContext'
import { formatPrice } from '@/lib/utils'

interface AdminListingItem {
  id: string
  title: string
  description?: string
  status: string
  price: string | number
  currency: string
  createdAt: string
  category: { name: string }
  location: { name: string }
  seller: { id: string; firstName: string; lastName: string; email: string | null }
  images: Array<{ url: string; isPrimary: boolean }>
}

const BASE_URL = API_URL.replace('/api/v1', '')

function resolveImageUri(url?: string | null): string | null {
  if (!url) return null
  return url.startsWith('http') ? url : `${BASE_URL}${url}`
}

const TABS = [
  { key: 'PENDING_REVIEW', label: 'Pending' },
  { key: 'ACTIVE', label: 'Approved' },
  { key: 'REJECTED', label: 'Rejected' },
] as const

export function AdminPendingListingsScreen() {
  const nav = useNavigation()
  const { colors } = useTheme()
  const styles = useThemedStyles(makeStyles)
  const qc = useQueryClient()
  const [statusFilter, setStatusFilter] = useState<'PENDING_REVIEW' | 'ACTIVE' | 'REJECTED'>('PENDING_REVIEW')

  const { data, isLoading, refetch, isRefetching } = useQuery({
    queryKey: ['admin', 'listings', statusFilter],
    queryFn: async () => {
      const res = await api.get<{ data: { data: AdminListingItem[] } }>(
        `/admin/listings?status=${statusFilter}&limit=50`,
      )
      return res.data.data.data
    },
  })

  const moderateMut = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: 'ACTIVE' | 'REJECTED' }) => {
      await api.patch(`/admin/listings/${id}`, { status })
    },
    onSuccess: (_data, vars) => {
      void qc.invalidateQueries({ queryKey: ['admin', 'listings'] })
      void qc.invalidateQueries({ queryKey: ['listings'] })
      Alert.alert(
        vars.status === 'ACTIVE' ? 'Approved!' : 'Rejected',
        vars.status === 'ACTIVE'
          ? 'This product is now live in the marketplace.'
          : 'This product was rejected and will not be published.',
      )
    },
    onError: (err) => Alert.alert('Action Failed', getApiError(err).message),
  })

  function confirmAction(item: AdminListingItem, status: 'ACTIVE' | 'REJECTED') {
    const isApprove = status === 'ACTIVE'
    Alert.alert(
      isApprove ? 'Approve & Publish Product' : 'Reject Product',
      isApprove
        ? `Approve "${item.title}" so it appears immediately in the app?`
        : `Reject "${item.title}"? The seller will be notified.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: isApprove ? 'Approve' : 'Reject',
          style: isApprove ? 'default' : 'destructive',
          onPress: () => moderateMut.mutate({ id: item.id, status }),
        },
      ],
    )
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => nav.goBack()}>
          <Ionicons name="arrow-back" size={22} color={colors.white} />
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <Text style={styles.headerTitle}>Admin Verification</Text>
          <Text style={styles.headerSub}>Review & approve uploaded products</Text>
        </View>
        <View style={{ width: 38 }} />
      </View>

      <View style={styles.tabsRow}>
        {TABS.map((t) => {
          const active = statusFilter === t.key
          return (
            <TouchableOpacity
              key={t.key}
              style={[styles.tabPill, active && styles.tabPillActive]}
              onPress={() => setStatusFilter(t.key)}
            >
              <Text style={[styles.tabText, active && styles.tabTextActive]}>{t.label}</Text>
            </TouchableOpacity>
          )
        })}
      </View>

      {isLoading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.brand} />
          <Text style={styles.hintText}>Loading products…</Text>
        </View>
      ) : !data || data.length === 0 ? (
        <View style={styles.center}>
          <Ionicons name="checkmark-done-circle-outline" size={44} color={colors.gray400} />
          <Text style={styles.emptyTitle}>No {statusFilter === 'PENDING_REVIEW' ? 'pending' : statusFilter.toLowerCase()} products</Text>
          <Text style={styles.hintText}>New seller submissions will appear here for approval.</Text>
        </View>
      ) : (
        <FlatList
          data={data}
          keyExtractor={(item) => item.id}
          onRefresh={refetch}
          refreshing={isRefetching}
          contentContainerStyle={styles.list}
          ItemSeparatorComponent={() => <View style={{ height: spacing.sm }} />}
          renderItem={({ item }) => {
            const imgUri = resolveImageUri(item.images?.[0]?.url)
            return (
              <View style={styles.card}>
                <View style={styles.cardTop}>
                  {imgUri ? (
                    <Image source={{ uri: imgUri }} style={styles.thumb} resizeMode="cover" />
                  ) : (
                    <View style={[styles.thumb, styles.thumbPlaceholder]}>
                      <Ionicons name="image-outline" size={24} color={colors.gray400} />
                    </View>
                  )}
                  <View style={styles.cardInfo}>
                    <Text style={styles.title} numberOfLines={2}>{item.title}</Text>
                    <Text style={styles.price}>{formatPrice(item.price, item.currency)}</Text>
                    <Text style={styles.meta} numberOfLines={1}>
                      {item.category?.name} · {item.location?.name}
                    </Text>
                    <Text style={styles.meta} numberOfLines={1}>
                      Seller: {item.seller?.firstName} {item.seller?.lastName}
                    </Text>
                  </View>
                </View>

                {item.description ? (
                  <Text style={styles.desc} numberOfLines={3}>{item.description}</Text>
                ) : null}

                <View style={styles.actions}>
                  {item.status !== 'ACTIVE' && (
                    <TouchableOpacity
                      style={[styles.actionBtn, styles.approveBtn]}
                      disabled={moderateMut.isPending}
                      onPress={() => confirmAction(item, 'ACTIVE')}
                    >
                      <Ionicons name="checkmark-circle" size={16} color={colors.white} />
                      <Text style={styles.approveText}>Verify & Upload</Text>
                    </TouchableOpacity>
                  )}
                  {item.status !== 'REJECTED' && (
                    <TouchableOpacity
                      style={[styles.actionBtn, styles.rejectBtn]}
                      disabled={moderateMut.isPending}
                      onPress={() => confirmAction(item, 'REJECTED')}
                    >
                      <Ionicons name="close-circle-outline" size={16} color={colors.red500} />
                      <Text style={styles.rejectText}>Reject</Text>
                    </TouchableOpacity>
                  )}
                </View>
              </View>
            )
          }}
        />
      )}
    </SafeAreaView>
  )
}

const makeStyles = (colors: ThemeColors) => StyleSheet.create({
  safe:             { flex: 1, backgroundColor: colors.surface },
  header:           { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: colors.heroBg, paddingHorizontal: spacing.lg, paddingVertical: spacing.md },
  backBtn:          { width: 38, height: 38, borderRadius: 19, backgroundColor: 'rgba(255,255,255,0.16)', alignItems: 'center', justifyContent: 'center' },
  headerCenter:     { flex: 1, alignItems: 'center' },
  headerTitle:      { fontSize: fontSize.base, fontWeight: fontWeight.bold, color: colors.white },
  headerSub:        { fontSize: 11, color: 'rgba(255,255,255,0.8)', marginTop: 1 },
  tabsRow:          { flexDirection: 'row', gap: spacing.xs, paddingHorizontal: spacing.lg, paddingVertical: spacing.sm, backgroundColor: colors.card, borderBottomWidth: 1, borderBottomColor: colors.border },
  tabPill:          { flex: 1, paddingVertical: 8, borderRadius: radius.full, backgroundColor: colors.cardMuted, alignItems: 'center' },
  tabPillActive:    { backgroundColor: colors.brand },
  tabText:          { fontSize: fontSize.xs, fontWeight: fontWeight.semibold, color: colors.gray500 },
  tabTextActive:    { color: colors.white },
  center:           { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing['2xl'], gap: spacing.sm },
  emptyTitle:       { fontSize: fontSize.base, fontWeight: fontWeight.bold, color: colors.text },
  hintText:         { fontSize: fontSize.sm, color: colors.textMuted, textAlign: 'center' },
  list:             { padding: spacing.lg, paddingBottom: spacing['3xl'] },
  card:             { backgroundColor: colors.card, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, padding: spacing.md, gap: spacing.sm },
  cardTop:          { flexDirection: 'row', gap: spacing.md },
  thumb:            { width: 80, height: 80, borderRadius: radius.md, backgroundColor: colors.gray100 },
  thumbPlaceholder: { alignItems: 'center', justifyContent: 'center' },
  cardInfo:         { flex: 1, gap: 2 },
  title:            { fontSize: fontSize.sm, fontWeight: fontWeight.bold, color: colors.text },
  price:            { fontSize: fontSize.sm, fontWeight: fontWeight.bold, color: colors.brand },
  meta:             { fontSize: 11, color: colors.textMuted },
  desc:             { fontSize: fontSize.xs, color: colors.textSecondary, lineHeight: 17 },
  actions:          { flexDirection: 'row', gap: spacing.sm, paddingTop: spacing.xs },
  actionBtn:        { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 9, borderRadius: radius.md },
  approveBtn:       { backgroundColor: colors.brand },
  approveText:      { fontSize: fontSize.xs, fontWeight: fontWeight.bold, color: colors.white },
  rejectBtn:        { backgroundColor: colors.red50, borderWidth: 1, borderColor: colors.red500 },
  rejectText:       { fontSize: fontSize.xs, fontWeight: fontWeight.bold, color: colors.red500 },
})
