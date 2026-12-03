// =============================================================
// NetworkError — Reusable offline / network error state
// =============================================================

import React from 'react'
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { spacing, radius, fontSize, fontWeight, type ThemeColors } from '@/components/ui/theme'
import { useTheme, useThemedStyles } from '@/theme/ThemeContext'

interface Props {
  onRetry: () => void
  message?: string
}

export function NetworkError({ onRetry, message }: Props) {
  const { colors } = useTheme()
  const styles = useThemedStyles(makeStyles)

  return (
    <View style={styles.wrap}>
      <Ionicons name="cloud-offline-outline" size={52} color={colors.gray300} />
      <Text style={styles.title}>No Connection</Text>
      <Text style={styles.hint}>
        {message ?? 'Check your internet connection and try again.'}
      </Text>
      <TouchableOpacity style={styles.btn} onPress={onRetry} activeOpacity={0.8}>
        <Ionicons name="refresh-outline" size={16} color={colors.white} />
        <Text style={styles.btnText}>Retry</Text>
      </TouchableOpacity>
    </View>
  )
}

const makeStyles = (colors: ThemeColors) => StyleSheet.create({
  wrap:    { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing['2xl'], gap: spacing.md },
  title:   { fontSize: fontSize.lg, fontWeight: fontWeight.bold, color: colors.gray700, marginTop: spacing.sm },
  hint:    { fontSize: fontSize.sm, color: colors.gray500, textAlign: 'center', lineHeight: 20 },
  btn:     { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, marginTop: spacing.sm, backgroundColor: colors.brand, paddingHorizontal: spacing.xl, paddingVertical: spacing.sm + 2, borderRadius: radius.full },
  btnText: { fontSize: fontSize.sm, color: colors.white, fontWeight: fontWeight.semibold },
})
