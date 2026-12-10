import React, { useCallback } from 'react'
import {
  View, Text, FlatList, TouchableOpacity, StyleSheet,
  ActivityIndicator, RefreshControl, Alert,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useNavigation } from '@react-navigation/native'
import { Ionicons } from '@expo/vector-icons'
import { useTranslation } from 'react-i18next'
import {
  useNotifications,
  useUnreadNotificationCount,
  useMarkNotificationRead,
  useMarkAllNotificationsRead,
  useDeleteNotification,
  type AppNotification,
} from '@/hooks/useNotifications'
import { useMe } from '@/hooks/useAuth'
import { spacing, radius, fontSize, fontWeight, type ThemeColors } from '@/components/ui/theme'
import { useTheme, useThemedStyles } from '@/theme/ThemeContext'
import { timeAgo } from '@/lib/utils'
import type { NativeStackNavigationProp } from '@react-navigation/native-stack'
import type { RootStackParamList } from '@/navigation/types'

type Nav = NativeStackNavigationProp<RootStackParamList>

const TYPE_ICONS: Record<string, keyof typeof Ionicons.glyphMap> = {
  MESSAGE_RECEIVED:     'chatbubble-ellipses-outline',
  ORDER_CREATED:        'bag-check-outline',
  ORDER_STATUS_CHANGED: 'swap-horizontal-outline',
  PAYMENT_RECEIVED:     'card-outline',
  LISTING_APPROVED:     'checkmark-circle-outline',
  LISTING_REJECTED:     'close-circle-outline',
  LISTING_EXPIRED:      'time-outline',
  REVIEW_RECEIVED:      'star-outline',
  REPORT_ACTION_TAKEN:  'shield-outline',
  PROMOTION_EXPIRING:   'megaphone-outline',
  SYSTEM:               'information-circle-outline',
}

const TYPE_COLORS: Record<string, string> = {
  MESSAGE_RECEIVED:     '#3b82f6',
  PAYMENT_RECEIVED:     '#10b981',
  LISTING_APPROVED:     '#008C55',
  LISTING_REJECTED:     '#ef4444',
  LISTING_EXPIRED:      '#f97316',
  REVIEW_RECEIVED:      '#f59e0b',
  SYSTEM:               '#6366f1',
}

function getTypeColor(type: string, fallback: string): string {
  return TYPE_COLORS[type] ?? fallback
}

export function NotificationsScreen() {
  const nav = useNavigation<Nav>()
  const { t } = useTranslation()
  const { colors } = useTheme()
  const styles = useThemedStyles(makeStyles)
  const { data: me } = useMe()

  const {
    data, isLoading, isError, refetch, isRefetching, fetchNextPage, hasNextPage, isFetchingNextPage,
  } = useNotifications()
  const { data: unreadCount = 0 } = useUnreadNotificationCount()
  const markRead = useMarkNotificationRead()
  const markAll  = useMarkAllNotificationsRead()
  const remove   = useDeleteNotification()

  const notifications = data?.pages.flatMap((p) => p.data) ?? []

  const handlePress = useCallback((n: AppNotification) => {
    if (!n.isRead) markRead.mutate(n.id)
    const conversationId = n.data?.['conversationId']
    const orderId = n.data?.['orderId']
    if (conversationId) {
      nav.navigate('Chat', { conversationId })
    } else if (orderId) {
      nav.navigate('OrderDetail', { orderId })
    }
  }, [markRead, nav])

  const handleLongPress = useCallback((n: AppNotification) => {
    Alert.alert(t('notifications.deleteTitle'), t('notifications.deleteMsg'), [
      { text: t('common.cancel'), style: 'cancel' },
      { text: t('notifications.delete'), style: 'destructive', onPress: () => remove.mutate(n.id) },
    ])
  }, [remove, t])

  if (!me) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <View style={styles.greenHeader}>
          <View style={styles.heroDeco1} />
          <Text style={styles.headerTitle}>Notifications</Text>
        </View>
        <View style={styles.center}>
          <View style={styles.emptyIconWrap}>
            <Ionicons name="notifications-outline" size={36} color={colors.gray400} />
          </View>
          <Text style={styles.emptyTitle}>{t('notifications.loginRequired')}</Text>
        </View>
      </SafeAreaView>
    )
  }

  function renderItem({ item: n }: { item: AppNotification }) {
    const typeColor = getTypeColor(n.type, colors.brand)
    return (
      <TouchableOpacity
        style={[styles.item, !n.isRead && styles.itemUnread]}
        onPress={() => handlePress(n)}
        onLongPress={() => handleLongPress(n)}
        activeOpacity={0.8}
      >
        {/* Left accent bar for unread */}
        {!n.isRead && <View style={styles.unreadBar} />}

        {/* Icon */}
        <View style={[styles.iconWrap, { backgroundColor: typeColor + '18' }]}>
          <Ionicons
            name={TYPE_ICONS[n.type] ?? 'notifications-outline'}
            size={20}
            color={n.isRead ? colors.gray500 : typeColor}
          />
        </View>

        {/* Content */}
        <View style={styles.content}>
          <Text style={[styles.title, !n.isRead && styles.titleUnread]} numberOfLines={2}>
            {n.title}
          </Text>
          <Text style={styles.body} numberOfLines={2}>{n.body}</Text>
          <Text style={styles.time}>{timeAgo(n.createdAt)}</Text>
        </View>

        {/* Unread dot */}
        {!n.isRead && <View style={[styles.dot, { backgroundColor: typeColor }]} />}
      </TouchableOpacity>
    )
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      {/* Green header */}
      <View style={styles.greenHeader}>
        <View style={styles.heroDeco1} />
        <View style={styles.headerRow}>
          <Text style={styles.headerTitle}>Notifications</Text>
          {unreadCount > 0 && (
            <View style={styles.countPill}>
              <Text style={styles.countPillText}>{unreadCount} new</Text>
            </View>
          )}
        </View>
        {/* Mark all read toolbar */}
        {unreadCount > 0 && (
          <TouchableOpacity
            style={styles.markAllBtn}
            onPress={() => markAll.mutate()}
            disabled={markAll.isPending}
          >
            <Ionicons name="checkmark-done-outline" size={14} color="rgba(255,255,255,0.9)" />
            <Text style={styles.markAllText}>{t('notifications.markAllRead')}</Text>
          </TouchableOpacity>
        )}
      </View>

      {isLoading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.brand} />
        </View>
      ) : isError ? (
        <View style={styles.center}>
          <View style={styles.emptyIconWrap}>
            <Ionicons name="cloud-offline-outline" size={36} color={colors.gray400} />
          </View>
          <Text style={styles.emptyTitle}>{t('notifications.loadFailed')}</Text>
          <TouchableOpacity style={styles.retryBtn} onPress={() => void refetch()}>
            <Ionicons name="refresh-outline" size={14} color={colors.white} />
            <Text style={styles.retryText}>{t('common.retry')}</Text>
          </TouchableOpacity>
        </View>
      ) : notifications.length === 0 ? (
        <View style={styles.center}>
          <View style={styles.emptyIconWrap}>
            <Ionicons name="notifications-outline" size={36} color={colors.gray400} />
          </View>
          <Text style={styles.emptyTitle}>{t('notifications.empty')}</Text>
          <Text style={styles.emptyHint}>{t('notifications.emptyHint')}</Text>
        </View>
      ) : (
        <FlatList
          data={notifications}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          contentContainerStyle={styles.list}
          refreshControl={
            <RefreshControl
              refreshing={isRefetching}
              onRefresh={() => void refetch()}
              tintColor={colors.brand}
              colors={[colors.brand]}
            />
          }
          onEndReachedThreshold={0.4}
          onEndReached={() => {
            if (hasNextPage && !isFetchingNextPage) void fetchNextPage()
          }}
          ListFooterComponent={isFetchingNextPage
            ? <ActivityIndicator size="small" color={colors.brand} style={styles.footerLoader} />
            : null}
          ItemSeparatorComponent={() => <View style={styles.separator} />}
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
    paddingTop: spacing.lg,
    paddingBottom: spacing.xl,
    overflow: 'hidden',
    borderBottomWidth: isDark ? 1 : 0,
    borderBottomColor: colors.heroBorder,
  },
  heroDeco1: {
    position: 'absolute', width: 160, height: 160, borderRadius: 80,
    backgroundColor: colors.heroOverlay, top: -60, right: -40,
  },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  headerTitle: { fontSize: fontSize.xl, fontWeight: fontWeight.bold, color: colors.white },
  countPill: {
    backgroundColor: 'rgba(255,255,255,0.2)', paddingHorizontal: spacing.sm,
    paddingVertical: 3, borderRadius: radius.full,
  },
  countPillText: { fontSize: fontSize.xs, fontWeight: fontWeight.bold, color: colors.white },
  markAllBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    marginTop: spacing.sm, alignSelf: 'flex-start',
    backgroundColor: 'rgba(255,255,255,0.15)',
    paddingHorizontal: spacing.md, paddingVertical: 6, borderRadius: radius.full,
  },
  markAllText: { fontSize: fontSize.xs, color: 'rgba(255,255,255,0.9)', fontWeight: fontWeight.medium },

  // States
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.md, padding: spacing['2xl'] },
  emptyIconWrap: {
    width: 72, height: 72, borderRadius: radius.full,
    backgroundColor: colors.gray100, alignItems: 'center', justifyContent: 'center',
  },
  emptyTitle: { fontSize: fontSize.lg, fontWeight: fontWeight.semibold, color: colors.gray700, textAlign: 'center' },
  emptyHint:  { fontSize: fontSize.sm, color: colors.gray500, textAlign: 'center', lineHeight: 20 },
  retryBtn: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.xs,
    backgroundColor: colors.brand, paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm, borderRadius: radius.full,
  },
  retryText: { fontSize: fontSize.sm, color: colors.white, fontWeight: fontWeight.semibold },

  // List
  list:          { paddingVertical: spacing.xs, paddingBottom: spacing['3xl'] },
  separator:     { height: 1, backgroundColor: colors.gray100, marginLeft: 72 },
  footerLoader:  { marginVertical: spacing.md },

  // Item
  item: {
    flexDirection: 'row', alignItems: 'flex-start',
    gap: spacing.md, padding: spacing.md,
    backgroundColor: colors.card,
  },
  itemUnread:    { backgroundColor: colors.brandLight },
  unreadBar:     { position: 'absolute', left: 0, top: 0, bottom: 0, width: 3, backgroundColor: colors.brand, borderRadius: 2 },
  iconWrap:      {
    width: 44, height: 44, borderRadius: radius.xl,
    alignItems: 'center', justifyContent: 'center',
    marginLeft: spacing.xs,
  },
  content:       { flex: 1, gap: 3 },
  title:         { fontSize: fontSize.sm, color: colors.gray700, lineHeight: 20 },
  titleUnread:   { fontWeight: fontWeight.bold, color: colors.gray900 },
  body:          { fontSize: fontSize.sm, color: colors.gray500, lineHeight: 18 },
  time:          { fontSize: fontSize.xs, color: colors.gray400, marginTop: 2 },
  dot:           { width: 9, height: 9, borderRadius: 5, marginTop: spacing.sm },
})
