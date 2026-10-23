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
import { colors, spacing, radius, fontSize, fontWeight } from '@/components/ui/theme'
import { timeAgo } from '@/lib/utils'
import { useMe } from '@/hooks/useAuth'
import type { NativeStackNavigationProp } from '@react-navigation/native-stack'
import type { RootStackParamList } from '@/navigation/types'

type Nav = NativeStackNavigationProp<RootStackParamList>

export function ConversationsScreen() {
  const nav              = useNavigation<Nav>()
  const { data: me }     = useMe()
  const { t }            = useTranslation()

  const { data, isLoading } = useConversations()

  if (!me) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <View style={styles.center}>
          <Ionicons name="chatbubbles-outline" size={48} color={colors.gray300} />
          <Text style={styles.emptyTitle}>{t('messages.loginRequired')}</Text>
          <TouchableOpacity onPress={() => nav.navigate('Auth')}>
            <Text style={styles.link}>{t('common.logIn')} →</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    )
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>{t('messages.title')}</Text>
      </View>

      {isLoading ? (
        <ActivityIndicator size="large" color={colors.brand} style={styles.loader} />
      ) : !data || data.length === 0 ? (
        <View style={styles.center}>
          <Ionicons name="chatbubbles-outline" size={48} color={colors.gray300} />
          <Text style={styles.emptyTitle}>{t('messages.empty')}</Text>
          <Text style={styles.emptyHint}>{t('messages.emptyHint')}</Text>
        </View>
      ) : (
        <FlatList
          data={data}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.list}
          renderItem={({ item: conv }) => {
            const other    = conv.participants.find((p) => p.userId !== me.id)
            const myPart   = conv.participants.find((p) => p.userId === me.id)
            const hasUnread = (myPart?.unreadCount ?? 0) > 0
            const lastMsg  = conv.lastMessage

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
                activeOpacity={0.75}
              >
                {/* Avatar */}
                <View style={styles.avatarWrap}>
                  <View style={styles.avatar}>
                    <Text style={styles.avatarText}>
                      {other?.user.firstName[0]?.toUpperCase() ?? '?'}
                    </Text>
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
                    <Text style={[styles.name, hasUnread && styles.nameUnread]} numberOfLines={1}>
                      {other?.user.firstName} {other?.user.lastName}
                    </Text>
                    {lastMsg && (
                      <Text style={styles.time}>{timeAgo(lastMsg.createdAt)}</Text>
                    )}
                  </View>
                  {conv.listing && (
                    <Text style={styles.listing} numberOfLines={1}>{t('messages.re', { title: conv.listing.title })}</Text>
                  )}
                  <Text style={[styles.preview, hasUnread && styles.previewUnread]} numberOfLines={1}>
                    {lastMsg
                      ? (lastMsg.senderId === me.id ? t('messages.you') : '') + lastMsg.content
                      : t('messages.noMessages')}
                  </Text>
                </View>
              </TouchableOpacity>
            )
          }}
        />
      )}
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safe:         { flex: 1, backgroundColor: colors.gray50 },
  header:       { flexDirection: 'row', alignItems: 'center', padding: spacing.lg, backgroundColor: colors.white, borderBottomWidth: 1, borderBottomColor: colors.gray200 },
  headerTitle:  { fontSize: fontSize.xl, fontWeight: fontWeight.bold, color: colors.gray900 },
  loader:       { marginTop: 60 },
  center:       { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.md, padding: spacing['2xl'] },
  emptyTitle:   { fontSize: fontSize.lg, fontWeight: fontWeight.semibold, color: colors.gray500 },
  emptyHint:    { fontSize: fontSize.sm, color: colors.gray400, textAlign: 'center', lineHeight: 20 },
  link:         { fontSize: fontSize.base, color: colors.brand, fontWeight: fontWeight.semibold },
  list:         { paddingBottom: spacing['3xl'] },
  item:         { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.md, backgroundColor: colors.white, borderBottomWidth: 1, borderBottomColor: colors.gray100 },
  itemUnread:   { backgroundColor: '#f0fdf4' },
  avatarWrap:   { position: 'relative' },
  avatar:       { width: 48, height: 48, borderRadius: radius.full, backgroundColor: colors.brandLight, alignItems: 'center', justifyContent: 'center' },
  avatarText:   { fontSize: fontSize.lg, fontWeight: fontWeight.bold, color: colors.brand },
  badge:        { position: 'absolute', top: -2, right: -2, minWidth: 18, height: 18, borderRadius: 9, backgroundColor: colors.brand, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 3 },
  badgeText:    { color: colors.white, fontSize: 9, fontWeight: fontWeight.bold },
  content:      { flex: 1, gap: 2 },
  topRow:       { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  name:         { fontSize: fontSize.sm, fontWeight: fontWeight.medium, color: colors.gray700, flex: 1 },
  nameUnread:   { fontWeight: fontWeight.bold, color: colors.gray900 },
  listing:      { fontSize: fontSize.xs, color: colors.brand },
  time:         { fontSize: fontSize.xs, color: colors.gray400 },
  preview:      { fontSize: fontSize.xs, color: colors.gray400 },
  previewUnread:{ color: colors.gray700, fontWeight: fontWeight.medium },
})
