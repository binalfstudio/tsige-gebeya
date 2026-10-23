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
import { colors, spacing, radius, fontSize, fontWeight } from '@/components/ui/theme'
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

export function NotificationsScreen() {
  const nav = useNavigation<Nav>()
  const { t } = useTranslation()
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
    if (conversationId) nav.navigate('Chat', { conversationId })
  }, [markRead, nav])

  const handleLongPress = useCallback((n: AppNotification) => {
    Alert.alert(t('notifications.deleteTitle'), t('notifications.deleteMsg'), [
      { text: t('common.cancel'), style: 'cancel' },
      { text: t('notifications.delete'), style: 'destructive', onPress: () => remove.mutate(n.id) },
    ])
  }, [remove, t])

  if (!me) {
    return (
      <SafeAreaView style={styles.safe} edges={['bottom']}>
        <View style={styles.center}>
          <Ionicons name="notifications-outline" size={48} color={colors.gray300} />
          <Text style={styles.emptyTitle}>{t('notifications.loginRequired')}</Text>
        </View>
      </SafeAreaView>
    )
  }

  function renderItem({ item: n }: { item: AppNotification }) {
    return (
      <TouchableOpacity
        style={[styles.item, !n.isRead && styles.itemUnread]}
        onPress={() => handlePress(n)}
        onLongPress={() => handleLongPress(n)}
        activeOpacity={0.75}
      >
        <View style={[styles.iconWrap, !n.isRead && styles.iconWrapUnread]}>
          <Ionicons
            name={TYPE_ICONS[n.type] ?? 'notifications-outline'}
            size={18}
            color={n.isRead ? colors.gray500 : colors.brand}
          />
        </View>
        <View style={styles.content}>
          <Text style={[styles.title, !n.isRead && styles.titleUnread]} numberOfLines={2}>{n.title}</Text>
          <Text style={styles.body} numberOfLines={2}>{n.body}</Text>
          <Text style={styles.time}>{timeAgo(n.createdAt)}</Text>
        </View>
        {!n.isRead && <View style={styles.dot} />}
      </TouchableOpacity>
    )
  }

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      {unreadCount > 0 && (
        <View style={styles.toolbar}>
          <Text style={styles.toolbarText}>{t('notifications.unreadCount', { count: unreadCount })}</Text>
          <TouchableOpacity onPress={() => markAll.mutate()} disabled={markAll.isPending}>
            <Text style={styles.markAll}>{t('notifications.markAllRead')}</Text>
          </TouchableOpacity>
        </View>
      )}

      {isLoading ? (
        <ActivityIndicator size="large" color={colors.brand} style={styles.loader} />
      ) : isError ? (
        <View style={styles.center}>
          <Ionicons name="cloud-offline-outline" size={44} color={colors.gray300} />
          <Text style={styles.emptyTitle}>{t('notifications.loadFailed')}</Text>
          <TouchableOpacity onPress={() => void refetch()}>
            <Text style={styles.link}>{t('common.retry')}</Text>
          </TouchableOpacity>
        </View>
      ) : notifications.length === 0 ? (
        <View style={styles.center}>
          <Ionicons name="notifications-outline" size={48} color={colors.gray300} />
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
            <RefreshControl refreshing={isRefetching} onRefresh={() => void refetch()} tintColor={colors.brand} />
          }
          onEndReachedThreshold={0.4}
          onEndReached={() => {
            if (hasNextPage && !isFetchingNextPage) void fetchNextPage()
          }}
          ListFooterComponent={isFetchingNextPage
            ? <ActivityIndicator size="small" color={colors.brand} style={styles.footerLoader} />
            : null}
        />
      )}
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safe:           { flex: 1, backgroundColor: colors.gray50 },
  loader:         { marginTop: 60 },
  toolbar:        { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: spacing.lg, paddingVertical: spacing.md, backgroundColor: colors.white, borderBottomWidth: 1, borderBottomColor: colors.gray100 },
  toolbarText:    { fontSize: fontSize.sm, color: colors.gray500 },
  markAll:        { fontSize: fontSize.sm, color: colors.brand, fontWeight: fontWeight.semibold },
  center:         { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.md, padding: spacing['2xl'] },
  emptyTitle:     { fontSize: fontSize.lg, fontWeight: fontWeight.semibold, color: colors.gray500, textAlign: 'center' },
  emptyHint:      { fontSize: fontSize.sm, color: colors.gray400, textAlign: 'center' },
  link:           { fontSize: fontSize.base, color: colors.brand, fontWeight: fontWeight.semibold },
  list:           { paddingBottom: spacing['3xl'] },
  item:           { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md, padding: spacing.md, backgroundColor: colors.white, borderBottomWidth: 1, borderBottomColor: colors.gray100 },
  itemUnread:     { backgroundColor: '#f0fdf4' },
  iconWrap:       { width: 36, height: 36, borderRadius: radius.full, backgroundColor: colors.gray100, alignItems: 'center', justifyContent: 'center' },
  iconWrapUnread: { backgroundColor: colors.brandLight },
  content:        { flex: 1, gap: 2 },
  title:          { fontSize: fontSize.sm, color: colors.gray700 },
  titleUnread:    { fontWeight: fontWeight.bold, color: colors.gray900 },
  body:           { fontSize: fontSize.sm, color: colors.gray500 },
  time:           { fontSize: fontSize.xs, color: colors.gray400, marginTop: 2 },
  dot:            { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.brand, marginTop: spacing.sm },
  footerLoader:   { marginVertical: spacing.md },
})
