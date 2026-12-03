import React, { useState, useRef, useEffect, useCallback } from 'react'
import {
  View, Text, TextInput, FlatList, TouchableOpacity,
  StyleSheet, KeyboardAvoidingView, Platform,
  ActivityIndicator, Keyboard,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { api } from '@/lib/api'
import { getSocket } from '@/lib/socket'
import { conversationKeys } from '@/hooks/useConversations'
import { useMe } from '@/hooks/useAuth'
import { spacing, radius, fontSize, fontWeight, type ThemeColors } from '@/components/ui/theme'
import { useTheme, useThemedStyles } from '@/theme/ThemeContext'
import { timeAgo } from '@/lib/utils'
import type { RootStackProps } from '@/navigation/types'

interface MessageSender {
  id: string; firstName: string; lastName: string; avatarUrl: string | null
}

interface Message {
  id: string; conversationId: string; senderId: string
  content: string; status: string; isDeleted: boolean
  createdAt: string; sender: MessageSender
}

export function ChatScreen({ route }: RootStackProps<'Chat'>) {
  const { conversationId } = route.params
  const { t } = useTranslation()
  const { colors }  = useTheme()
  const styles      = useThemedStyles(makeStyles)
  const { data: me }  = useMe()
  const qc            = useQueryClient()
  const [text, setText] = useState('')
  const flatListRef   = useRef<FlatList>(null)

  const msgKey = conversationKeys.messages(conversationId)

  const { data: messages, isLoading } = useQuery({
    queryKey: msgKey,
    queryFn: async () => {
      const { data } = await api.get<{ data: Message[] }>(
        `/conversations/${conversationId}/messages?limit=50`
      )
      // Reverse: API sends newest-first, display oldest-first
      return [...data.data].reverse()
    },
    enabled: !!conversationId,
    // New messages arrive over Socket.IO (see useRealtimeSync) — no polling.
  })

  // Join this conversation's socket room while the screen is open so the
  // backend routes new messages here. Re-join after a reconnect.
  useEffect(() => {
    const socket = getSocket()
    if (!socket) return
    const join = () => socket.emit('conversation:join', { conversationId })
    join()
    socket.on('connect', join)
    return () => {
      socket.off('connect', join)
      socket.emit('conversation:leave', { conversationId })
    }
  }, [conversationId])

  // The backend already clears the unread counter when messages are
  // fetched; tell the other participant their message was read.
  useEffect(() => {
    if (!messages || messages.length === 0) return
    getSocket()?.emit('message:read', { conversationId })
  }, [conversationId, messages?.length])

  const sendMut = useMutation({
    mutationFn: async (content: string) => {
      const { data } = await api.post<{ data: Message }>(
        `/conversations/${conversationId}/messages`,
        { content },
      )
      return data.data
    },
    onSuccess: (msg) => {
      qc.setQueryData(msgKey, (old: Message[] | undefined) => {
        if (!old) return [msg]
        const exists = old.some((m) => m.id === msg.id)
        return exists ? old : [...old, msg]
      })
      void qc.invalidateQueries({ queryKey: conversationKeys.list })
      setTimeout(() => flatListRef.current?.scrollToEnd({ animated: true }), 100)
    },
  })

  function handleSend() {
    const trimmed = text.trim()
    if (!trimmed || sendMut.isPending) return
    setText('')
    Keyboard.dismiss()
    sendMut.mutate(trimmed)
  }

  useEffect(() => {
    if (messages && messages.length > 0) {
      setTimeout(() => flatListRef.current?.scrollToEnd({ animated: false }), 200)
    }
  }, [messages?.length])

  const renderMessage = useCallback(({ item: msg, index }: { item: Message; index: number }) => {
    const isMe = msg.senderId === me?.id
    const prev = messages?.[index - 1]
    const showTime = !prev ||
      new Date(msg.createdAt).getTime() - new Date(prev.createdAt).getTime() > 5 * 60_000

    return (
      <View>
        {showTime && (
          <View style={styles.timeSeparator}>
            <Text style={styles.timeText}>{timeAgo(msg.createdAt)}</Text>
          </View>
        )}
        <View style={[styles.msgRow, isMe && styles.msgRowMe]}>
          {!isMe && (
            <View style={styles.senderAvatar}>
              <Text style={styles.senderAvatarText}>{msg.sender.firstName[0]}</Text>
            </View>
          )}
          <View style={[styles.bubble, isMe ? styles.bubbleMe : styles.bubbleThem]}>
            <Text style={[styles.bubbleText, isMe && styles.bubbleTextMe]}>
              {msg.content}
            </Text>
            <View style={styles.msgMeta}>
              <Text style={[styles.msgTime, isMe && styles.msgTimeMe]}>
                {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </Text>
              {isMe && (
                <Ionicons
                  name="checkmark-done"
                  size={11}
                  color={msg.status === 'READ' ? 'rgba(255,255,255,0.7)' : 'rgba(255,255,255,0.4)'}
                />
              )}
            </View>
          </View>
        </View>
      </View>
    )
  }, [me?.id, messages, styles])

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 88 : 0}
      >
        {/* Messages list */}
        {isLoading ? (
          <ActivityIndicator size="large" color={colors.brand} style={styles.loader} />
        ) : (
          <FlatList
            ref={flatListRef}
            data={messages ?? []}
            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.listContent}
            renderItem={renderMessage}
            ListEmptyComponent={
              <View style={styles.emptyWrap}>
                <Text style={styles.emptyText}>{t('messages.chatEmpty')}</Text>
              </View>
            }
            onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: false })}
          />
        )}

        {/* Input bar */}
        <View style={styles.inputBar}>
          <TextInput
            style={styles.input}
            value={text}
            onChangeText={setText}
            placeholder={t('messages.placeholder')}
            placeholderTextColor={colors.gray400}
            multiline
            maxLength={2000}
            returnKeyType="default"
            blurOnSubmit={false}
          />
          <TouchableOpacity
            style={[styles.sendBtn, !text.trim() && styles.sendBtnDisabled]}
            onPress={handleSend}
            disabled={!text.trim() || sendMut.isPending}
            activeOpacity={0.75}
          >
            {sendMut.isPending
              ? <ActivityIndicator size="small" color={colors.white} />
              : <Ionicons name="send" size={18} color={colors.white} />
            }
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}

const makeStyles = (colors: ThemeColors) => StyleSheet.create({
  safe:           { flex: 1, backgroundColor: colors.surface },
  flex:           { flex: 1 },
  loader:         { flex: 1, justifyContent: 'center' },
  listContent:    { padding: spacing.md, paddingBottom: spacing.sm, gap: spacing.xs },
  timeSeparator:  { alignItems: 'center', marginVertical: spacing.sm },
  timeText:       { fontSize: fontSize.xs, color: colors.gray400, backgroundColor: colors.gray100, paddingHorizontal: spacing.md, paddingVertical: 3, borderRadius: radius.full },
  msgRow:         { flexDirection: 'row', alignItems: 'flex-end', gap: spacing.xs, marginBottom: spacing.xs },
  msgRowMe:       { justifyContent: 'flex-end' },
  senderAvatar:   { width: 26, height: 26, borderRadius: 13, backgroundColor: colors.brandLight, alignItems: 'center', justifyContent: 'center', marginBottom: 2 },
  senderAvatarText:{ fontSize: fontSize.xs, fontWeight: fontWeight.bold, color: colors.brand },
  bubble:         { maxWidth: '75%', borderRadius: 18, paddingHorizontal: spacing.md, paddingVertical: spacing.sm, shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 2, elevation: 1 },
  bubbleMe:       { backgroundColor: colors.brand, borderBottomRightRadius: 4 },
  bubbleThem:     { backgroundColor: colors.card, borderBottomLeftRadius: 4, borderWidth: 1, borderColor: colors.gray200 },
  bubbleText:     { fontSize: fontSize.sm, color: colors.gray900, lineHeight: 20 },
  bubbleTextMe:   { color: colors.white },
  msgMeta:        { flexDirection: 'row', alignItems: 'center', gap: 3, marginTop: 3 },
  msgTime:        { fontSize: 10, color: colors.gray400 },
  msgTimeMe:      { color: 'rgba(255,255,255,0.65)' },
  emptyWrap:      { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 60 },
  emptyText:      { fontSize: fontSize.sm, color: colors.gray400 },
  inputBar:       { flexDirection: 'row', alignItems: 'flex-end', gap: spacing.sm, padding: spacing.md, borderTopWidth: 1, borderTopColor: colors.gray200, backgroundColor: colors.card },
  input:          { flex: 1, borderWidth: 1, borderColor: colors.gray200, borderRadius: radius.xl, paddingHorizontal: spacing.md, paddingVertical: spacing.sm + 2, fontSize: fontSize.sm, color: colors.gray900, maxHeight: 120, backgroundColor: colors.gray50 },
  sendBtn:        { width: 42, height: 42, borderRadius: 21, backgroundColor: colors.brand, alignItems: 'center', justifyContent: 'center' },
  sendBtnDisabled:{ backgroundColor: colors.gray300 },
})
