import React from 'react'
import {
  View, Text, FlatList, TouchableOpacity,
  StyleSheet, ActivityIndicator,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useNavigation } from '@react-navigation/native'
import { Ionicons } from '@expo/vector-icons'
import { useTranslation } from 'react-i18next'
import { useConversations } from '@/hooks/useConversations'
import { spacing, radius, fontSize, fontWeight, type ThemeColors } from '@/components/ui/theme'
import { useTheme, useThemedStyles } from '@/theme/ThemeContext'
import { timeAgo } from '@/lib/utils'
import { useMe } from '@/hooks/useAuth'
import type { NativeStackNavigationProp } from '@react-navigation/native-stack'
import type { RootStackParamList } from '@/navigation/types'

type Nav = NativeStackNavigationProp<RootStackParamList>

export function ConversationsScreen() {
  const nav          = useNavigation<Nav>()
  const { colors }   = useTheme()
  const styles       = useThemedStyles(makeStyles)
  const { data: me } = useMe()
  const { t }        = useTranslation()

  const { data, isLoading } = useConversations()

  if (!me) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <View style={styles.greenHeader}>
          <View style={styles.heroDeco} />
          <Text style={styles.headerTitle}>{t('messages.title')}</Text>
        </View>
        <View style={styles.center}>
          <View style={styles.emptyIconWrap}>
            <Ionicons name="chatbubbles-outline" size={36} color={colors.gray400} />
          </View>
          <Text style={styles.emptyTitle}>{t('messages.loginRequired')}</Text>
          <TouchableOpacity style={styles.loginBtn} onPress={() => nav.navigate('Auth')}>
            <Text style={styles.loginBtnText}>{t('common.logIn')} →</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    )
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      {/* Green header */}
      <View style={styles.greenHeader}>
        <View style={styles.heroDeco} />
        <View style={styles.headerRow}>
          <Text style={styles.headerTitle}>{t('messages.title')}</Text>
          {data && data.length > 0 && (
            <View style={styles.countPill}>
              <Text style={styles.countPillText}>{data.length}</Text>
            </View>
          )}
        </View>
        <Text style={styles.headerSub}>Your conversations</Text>
      </View>

      {isLoading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.brand} />
        </View>
      ) : !data || data.length === 0 ? (
        <View style={styles.center}>
          <View style={styles.emptyIconWrap}>
            <Ionicons name="chatbubbles-outline" size={36} color={colors.gray400} />
          </View>
          <Text style={styles.emptyTitle}>{t('messages.empty')}</Text>
          <Text style={styles.emptyHint}>{t('messages.emptyHint')}</Text>
        </View>
      ) : (
        <FlatList
          data={data}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.list}
          ItemSeparatorComponent={() => <View style={styles.separator} />}
          renderItem={({ item: conv }) => {
            const other    = conv.participants.find((p) => p.userId !== me.id)
            const myPart   = conv.participants.find((p) => p.userId === me.id)
            const hasUnread = (myPart?.unreadCount ?? 0) > 0
            const lastMsg  = conv.lastMessage
            const initials = (other?.user.firstName[0] ?? '?').toUpperCase()

            return (
              <TouchableOpacity
                style={[styles.item, hasUnread && styles.itemUnread]}
                onPress={() => nav.navigate('Chat', {
                  conversationId: conv.id,
                  recipientName: other
                    ? `${other.user.firstName} ${other.user.lastName}`.trim()
                    : undefined,
                  listingTitle: conv.listing?.title,
                })}
                activeOpacity={0.8}
              >
                {/* Unread accent bar */}
                {hasUnread && <View style={styles.unreadBar} />}

                {/* Avatar */}
                <View style={styles.avatarWrap}>
                  <View style={styles.avatar}>
                    <Text style={styles.avatarText}>{initials}</Text>
                  </View>
                  {hasUnread && (
                    <View style={styles.badge}>
                      <Text style={styles.badgeText}>
                        {(myPart?.unreadCount ?? 0) > 9 ? '9+' : myPart?.unreadCount}
                      </Text>
                    </View>
                  )}
                </View>

                {/* Content */}
                <View style={styles.content}>
                  <View style={styles.topRow}>
                    <Text
                      style={[styles.name, hasUnread && styles.nameUnread]}
                      numberOfLines={1}
                    >
                      {other?.user.firstName} {other?.user.lastName}
                    </Text>
                    {lastMsg && (
                      <Text style={styles.time}>{timeAgo(lastMsg.createdAt)}</Text>
                    )}
                  </View>

                  {conv.listing && (
                    <View style={styles.listingRow}>
                      <Ionicons name="pricetag-outline" size={10} color={colors.brand} />
                      <Text style={styles.listingText} numberOfLines={1}>
                        {t('messages.re', { title: conv.listing.title })}
                      </Text>
                    </View>
                  )}

                  <Text
                    style={[styles.preview, hasUnread && styles.previewUnread]}
                    numberOfLines={1}
                  >
                    {lastMsg
                      ? (lastMsg.senderId === me.id ? `${t('messages.you')}: ` : '') + lastMsg.content
                      : t('messages.noMessages')}
                  </Text>
                </View>

                {/* Chevron */}
                <Ionicons name="chevron-forward" size={16} color={colors.gray300} />
              </TouchableOpacity>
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
    paddingTop: spacing.lg,
    paddingBottom: spacing.xl,
    overflow: 'hidden',
    borderBottomWidth: isDark ? 1 : 0,
    borderBottomColor: colors.heroBorder,
  },
  heroDeco: {
    position: 'absolute', width: 180, height: 180, borderRadius: 90,
    backgroundColor: colors.heroOverlay, top: -60, right: -50,
  },
  headerRow:  { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  headerTitle:{ fontSize: fontSize.xl, fontWeight: fontWeight.bold, color: colors.white },
  headerSub:  { fontSize: fontSize.sm, color: 'rgba(255,255,255,0.75)', marginTop: 3 },
  countPill: {
    backgroundColor: 'rgba(255,255,255,0.2)', paddingHorizontal: 10,
    paddingVertical: 3, borderRadius: radius.full,
  },
  countPillText: { fontSize: fontSize.xs, fontWeight: fontWeight.bold, color: colors.white },

  // States
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.md, padding: spacing['2xl'] },
  emptyIconWrap: {
    width: 72, height: 72, borderRadius: radius.full,
    backgroundColor: colors.gray100, alignItems: 'center', justifyContent: 'center',
  },
  emptyTitle: { fontSize: fontSize.lg, fontWeight: fontWeight.semibold, color: colors.gray700, textAlign: 'center' },
  emptyHint:  { fontSize: fontSize.sm, color: colors.gray500, textAlign: 'center', lineHeight: 20 },
  loginBtn: {
    backgroundColor: colors.brand, paddingHorizontal: spacing.xl,
    paddingVertical: spacing.sm, borderRadius: radius.full, marginTop: spacing.xs,
  },
  loginBtnText: { color: colors.white, fontWeight: fontWeight.bold, fontSize: fontSize.sm },

  // List
  list:      { paddingBottom: spacing['3xl'] },
  separator: { height: 1, backgroundColor: colors.gray100, marginLeft: 76 },

  // Item
  item: {
    flexDirection: 'row', alignItems: 'center',
    gap: spacing.md, padding: spacing.md,
    backgroundColor: colors.card,
  },
  itemUnread: { backgroundColor: colors.brandLight },
  unreadBar:  { position: 'absolute', left: 0, top: 0, bottom: 0, width: 3, backgroundColor: colors.brand, borderRadius: 2 },

  // Avatar
  avatarWrap: { position: 'relative' },
  avatar: {
    width: 50, height: 50, borderRadius: radius.full,
    backgroundColor: colors.brandLight, alignItems: 'center', justifyContent: 'center',
  },
  avatarText: { fontSize: fontSize.lg, fontWeight: fontWeight.bold, color: colors.brand },
  badge: {
    position: 'absolute', top: -3, right: -3,
    minWidth: 20, height: 20, borderRadius: 10,
    backgroundColor: colors.brand, alignItems: 'center', justifyContent: 'center',
    paddingHorizontal: 4, borderWidth: 2, borderColor: colors.card,
  },
  badgeText: { color: colors.white, fontSize: 9, fontWeight: fontWeight.bold },

  // Content
  content:       { flex: 1, gap: 3 },
  topRow:        { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  name:          { fontSize: fontSize.base, fontWeight: fontWeight.medium, color: colors.gray700, flex: 1 },
  nameUnread:    { fontWeight: fontWeight.bold, color: colors.gray900 },
  listingRow:    { flexDirection: 'row', alignItems: 'center', gap: 4 },
  listingText:   { fontSize: fontSize.xs, color: colors.brand, fontWeight: fontWeight.medium, flex: 1 },
  time:          { fontSize: fontSize.xs, color: colors.gray400 },
  preview:       { fontSize: fontSize.xs, color: colors.gray500, lineHeight: 16 },
  previewUnread: { color: colors.gray700, fontWeight: fontWeight.medium },
})
