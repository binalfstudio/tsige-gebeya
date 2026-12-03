import React, { useState, useEffect } from 'react'
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity,
  ActivityIndicator, RefreshControl, Image,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'
import { useOrders, type Order, type OrderStatus } from '@/hooks/useOrders'
import { spacing, radius, fontSize, fontWeight, shadow, type ThemeColors } from '@/components/ui/theme'
import { useTheme, useThemedStyles } from '@/theme/ThemeContext'
import { formatPrice, formatDate } from '@/lib/utils'
import { API_URL } from '@/lib/api'
import type { RootStackProps } from '@/navigation/types'

const BASE_URL = API_URL.replace('/api/v1', '')

function resolveImageUri(url?: string): string | null {
  if (!url) return null
  return url.startsWith('http') ? url : `${BASE_URL}${url}`
}

function getStatusConfig(colors: ThemeColors): Record<
  OrderStatus,
  { label: string; color: string; bg: string; icon: keyof typeof Ionicons.glyphMap }
> {
  return {
    PENDING:    { label: 'Pending',    color: colors.accentDark, bg: colors.accentLight, icon: 'time-outline' },
    CONFIRMED:  { label: 'Confirmed',  color: colors.blue700,    bg: colors.blue50,      icon: 'checkmark-circle-outline' },
    PROCESSING: { label: 'Processing', color: '#8b5cf6',         bg: colors.gray100,     icon: 'cube-outline' },
    SHIPPED:    { label: 'Shipped',    color: colors.blue500,    bg: colors.blue50,      icon: 'airplane-outline' },
    DELIVERED:  { label: 'Delivered',  color: colors.brand,      bg: colors.brandLight,  icon: 'checkbox-outline' },
    COMPLETED:  { label: 'Completed',  color: colors.brand,      bg: colors.brandLight,  icon: 'ribbon-outline' },
    CANCELLED:  { label: 'Cancelled',  color: colors.red500,     bg: colors.red50,       icon: 'close-circle-outline' },
    REFUNDED:   { label: 'Refunded',   color: colors.gray500,    bg: colors.gray100,     icon: 'refresh-outline' },
    DISPUTED:   { label: 'Disputed',   color: colors.red500,     bg: colors.red50,       icon: 'alert-circle-outline' },
  }
}

const STATUS_FILTERS: Array<{ label: string; value?: OrderStatus }> = [
  { label: 'All' },
  { label: 'Pending',   value: 'PENDING' },
  { label: 'Confirmed', value: 'CONFIRMED' },
  { label: 'Shipped',   value: 'SHIPPED' },
  { label: 'Delivered', value: 'DELIVERED' },
  { label: 'Cancelled', value: 'CANCELLED' },
]

export function OrdersScreen({ navigation, route }: RootStackProps<'Orders'>) {
  const { colors } = useTheme()
  const styles = useThemedStyles(makeStyles)
  const [role, setRole] = useState<'buyer' | 'seller'>(route?.params?.initialTab ?? 'buyer')
  const [statusFilter, setStatusFilter] = useState<OrderStatus | undefined>(undefined)

  // Keep role in sync if screen is navigated to with new initialTab
  useEffect(() => {
    if (route?.params?.initialTab) {
      setRole(route.params.initialTab)
    }
  }, [route?.params?.initialTab])

  const { data: orders, isLoading, refetch, isRefetching } = useOrders({
    role,
    status: statusFilter,
  })

  const orderList: Order[] = Array.isArray(orders) ? orders : []

  function renderOrderItem({ item }: { item: Order }) {
    const statusMap = getStatusConfig(colors)
    const cfg = statusMap[item.status] ?? statusMap.PENDING
    const imageUri = resolveImageUri(item.listing?.images?.[0]?.url)
    const otherUser = role === 'buyer' ? item.seller : item.buyer

    return (
      <TouchableOpacity
        style={[styles.orderCard, shadow.sm]}
        onPress={() => navigation.navigate('OrderDetail', { orderId: item.id })}
        activeOpacity={0.8}
      >
        {/* Top order header */}
        <View style={styles.cardHeader}>
          <View>
            <Text style={styles.orderId}>Order #{item.id.slice(-6).toUpperCase()}</Text>
            <Text style={styles.orderDate}>{formatDate(item.createdAt)}</Text>
          </View>
          <View style={[styles.statusBadge, { backgroundColor: cfg.bg }]}>
            <Ionicons name={cfg.icon} size={13} color={cfg.color} />
            <Text style={[styles.statusText, { color: cfg.color }]}>{cfg.label}</Text>
          </View>
        </View>

        <View style={styles.cardDivider} />

        {/* Item preview */}
        <View style={styles.cardBody}>
          {imageUri ? (
            <Image source={{ uri: imageUri }} style={styles.thumbnail} />
          ) : (
            <View style={styles.thumbnailPlaceholder}>
              <Ionicons name="cube-outline" size={24} color={colors.gray400} />
            </View>
          )}

          <View style={styles.itemInfo}>
            <Text style={styles.itemTitle} numberOfLines={2}>
              {item.listing?.title ?? 'Listing Item'}
            </Text>
            <Text style={styles.itemPrice}>
              {formatPrice(item.totalAmount, item.currency)}
            </Text>
            <Text style={styles.counterparty}>
              {role === 'buyer' ? 'Seller: ' : 'Buyer: '}
              <Text style={{ fontWeight: fontWeight.bold, color: colors.gray900 }}>
                {otherUser?.firstName} {otherUser?.lastName}
              </Text>
            </Text>
          </View>
        </View>

        {/* Card Footer action link */}
        <View style={styles.cardFooter}>
          <Text style={styles.viewDetailsText}>View Details & Status</Text>
          <Ionicons name="chevron-forward" size={16} color={colors.brand} />
        </View>
      </TouchableOpacity>
    )
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      {/* ── Screen Header ────────────────────────────────────── */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={22} color={colors.white} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Orders & Sales</Text>
        <View style={{ width: 36 }} />
      </View>

      {/* ── Role Tab (Purchases vs Sales) ────────────────────── */}
      <View style={styles.roleTabs}>
        <TouchableOpacity
          style={[styles.roleTab, role === 'buyer' && styles.roleTabActive]}
          onPress={() => setRole('buyer')}
        >
          <Ionicons
            name="bag-outline"
            size={18}
            color={role === 'buyer' ? colors.brand : colors.gray500}
          />
          <Text style={[styles.roleTabText, role === 'buyer' && styles.roleTabTextActive]}>
            My Purchases
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.roleTab, role === 'seller' && styles.roleTabActive]}
          onPress={() => setRole('seller')}
        >
          <Ionicons
            name="storefront-outline"
            size={18}
            color={role === 'seller' ? colors.brand : colors.gray500}
          />
          <Text style={[styles.roleTabText, role === 'seller' && styles.roleTabTextActive]}>
            Customer Orders (Sales)
          </Text>
        </TouchableOpacity>
      </View>

      {/* ── Status Filter Pills ──────────────────────────────── */}
      <View style={styles.filterBar}>
        <FlatList
          horizontal
          showsHorizontalScrollIndicator={false}
          data={STATUS_FILTERS}
          keyExtractor={(item) => item.label}
          contentContainerStyle={styles.filterList}
          renderItem={({ item }) => {
            const isSelected = statusFilter === item.value
            return (
              <TouchableOpacity
                style={[styles.filterPill, isSelected && styles.filterPillActive]}
                onPress={() => setStatusFilter(item.value)}
              >
                <Text style={[styles.filterText, isSelected && styles.filterTextActive]}>
                  {item.label}
                </Text>
              </TouchableOpacity>
            )
          }}
        />
      </View>

      {/* ── Orders List ──────────────────────────────────────── */}
      {isLoading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.brand} />
          <Text style={styles.loadingText}>Loading orders…</Text>
        </View>
      ) : orderList.length === 0 ? (
        <View style={styles.empty}>
          <View style={styles.emptyIconWrap}>
            <Ionicons name="receipt-outline" size={44} color={colors.gray400} />
          </View>
          <Text style={styles.emptyTitle}>No orders found</Text>
          <Text style={styles.emptySub}>
            {role === 'buyer'
              ? 'You haven’t placed any orders matching this filter yet.'
              : 'You haven’t received any orders matching this filter yet.'}
          </Text>
          <View style={{ flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md, flexWrap: 'wrap', justifyContent: 'center' }}>
            <TouchableOpacity
              style={styles.browseBtn}
              onPress={() => setRole(role === 'buyer' ? 'seller' : 'buyer')}
            >
              <Text style={styles.browseBtnText}>
                {role === 'buyer' ? 'View Customer Orders (Sales)' : 'View My Purchases'}
              </Text>
            </TouchableOpacity>

            {role === 'buyer' && (
              <TouchableOpacity
                style={[styles.browseBtn, { backgroundColor: colors.gray100 }]}
                onPress={() => navigation.navigate('Main', { screen: 'HomeTab' })}
              >
                <Text style={[styles.browseBtnText, { color: colors.gray700 }]}>Explore Marketplace</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      ) : (
        <FlatList
          data={orderList}
          keyExtractor={(item) => item.id}
          renderItem={renderOrderItem}
          contentContainerStyle={styles.list}
          refreshControl={
            <RefreshControl
              refreshing={isRefetching}
              onRefresh={() => void refetch()}
              tintColor={colors.brand}
            />
          }
        />
      )}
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
    width: 36, height: 36, borderRadius: radius.full,
    backgroundColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center', justifyContent: 'center',
  },
  headerTitle: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.bold,
    color: colors.white,
  },
  roleTabs: {
    flexDirection: 'row',
    backgroundColor: colors.card,
    borderBottomWidth: 1,
    borderBottomColor: colors.gray200,
  },
  roleTab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.md,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  roleTabActive: {
    borderBottomColor: colors.brand,
  },
  roleTabText: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.semibold,
    color: colors.gray500,
  },
  roleTabTextActive: {
    color: colors.brand,
    fontWeight: fontWeight.bold,
  },
  filterBar: {
    backgroundColor: colors.card,
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.gray100,
  },
  filterList: {
    paddingHorizontal: spacing.md,
    gap: spacing.xs,
  },
  filterPill: {
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radius.full,
    backgroundColor: colors.gray100,
  },
  filterPillActive: {
    backgroundColor: colors.brand,
  },
  filterText: {
    fontSize: fontSize.xs,
    fontWeight: fontWeight.semibold,
    color: colors.gray500,
  },
  filterTextActive: {
    color: colors.white,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
  },
  loadingText: {
    fontSize: fontSize.sm,
    color: colors.gray500,
  },
  empty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing['2xl'],
    gap: spacing.sm,
  },
  emptyIconWrap: {
    width: 80, height: 80, borderRadius: radius.full,
    backgroundColor: colors.gray100,
    alignItems: 'center', justifyContent: 'center',
    marginBottom: spacing.xs,
  },
  emptyTitle: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.bold,
    color: colors.gray900,
  },
  emptySub: {
    fontSize: fontSize.sm,
    color: colors.gray500,
    textAlign: 'center',
  },
  browseBtn: {
    marginTop: spacing.md,
    backgroundColor: colors.brand,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.sm + 2,
    borderRadius: radius.full,
  },
  browseBtnText: {
    color: colors.white,
    fontWeight: fontWeight.bold,
    fontSize: fontSize.sm,
  },
  list: {
    padding: spacing.md,
    gap: spacing.md,
    paddingBottom: spacing['4xl'],
  },
  orderCard: {
    backgroundColor: colors.card,
    borderRadius: radius.xl,
    padding: spacing.md,
    borderWidth: isDark ? 1 : 0,
    borderColor: colors.borderSubtle,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  orderId: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.bold,
    color: colors.gray900,
  },
  orderDate: {
    fontSize: fontSize.xs,
    color: colors.gray400,
    marginTop: 1,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: radius.full,
  },
  statusText: {
    fontSize: 11,
    fontWeight: fontWeight.bold,
  },
  cardDivider: {
    height: 1,
    backgroundColor: colors.gray100,
    marginVertical: spacing.sm,
  },
  cardBody: {
    flexDirection: 'row',
    gap: spacing.md,
    alignItems: 'center',
  },
  thumbnail: {
    width: 64, height: 64, borderRadius: radius.md,
    backgroundColor: colors.gray100,
  },
  thumbnailPlaceholder: {
    width: 64, height: 64, borderRadius: radius.md,
    backgroundColor: colors.gray100,
    alignItems: 'center', justifyContent: 'center',
  },
  itemInfo: {
    flex: 1,
    gap: 2,
  },
  itemTitle: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.semibold,
    color: colors.gray900,
    lineHeight: 18,
  },
  itemPrice: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.bold,
    color: colors.brand,
  },
  counterparty: {
    fontSize: fontSize.xs,
    color: colors.gray500,
  },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.sm,
    paddingTop: spacing.xs,
    borderTopWidth: 1,
    borderTopColor: colors.gray50,
  },
  viewDetailsText: {
    fontSize: fontSize.xs,
    fontWeight: fontWeight.bold,
    color: colors.brand,
  },
})
