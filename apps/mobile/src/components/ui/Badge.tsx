import React from 'react'
import { View, Text, StyleSheet } from 'react-native'
import { radius, fontSize, fontWeight, type ThemeColors } from './theme'
import { useTheme, useThemedStyles } from '@/theme/ThemeContext'

type Variant = 'green' | 'blue' | 'yellow' | 'red' | 'gray' | 'brand'

function getVariants(colors: ThemeColors): Record<Variant, { bg: string; text: string }> {
  return {
    green:  { bg: colors.green50,    text: colors.green700  },
    blue:   { bg: colors.blue50,     text: colors.blue700   },
    yellow: { bg: colors.yellow50,   text: colors.yellow700 },
    red:    { bg: colors.red50,      text: colors.red500    },
    gray:   { bg: colors.gray100,    text: colors.gray500   },
    brand:  { bg: colors.brandLight, text: colors.brand     },
  }
}

const conditionMap: Record<string, Variant> = {
  NEW: 'green', LIKE_NEW: 'blue', GOOD: 'brand', FAIR: 'yellow', FOR_PARTS: 'red',
}
const conditionLabels: Record<string, string> = {
  NEW: 'New', LIKE_NEW: 'Like New', GOOD: 'Good', FAIR: 'Fair', FOR_PARTS: 'For Parts',
}

export function Badge({ label, variant = 'gray' }: { label: string; variant?: Variant }) {
  const { colors } = useTheme()
  const styles = useThemedStyles(makeStyles)
  const v = getVariants(colors)[variant]
  return (
    <View style={[styles.badge, { backgroundColor: v.bg }]}>
      <Text style={[styles.text, { color: v.text }]}>{label}</Text>
    </View>
  )
}

export function ConditionBadge({ condition }: { condition: string }) {
  return <Badge label={conditionLabels[condition] ?? condition} variant={conditionMap[condition] ?? 'gray'} />
}

const makeStyles = () => StyleSheet.create({
  badge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: radius.full, alignSelf: 'flex-start' },
  text:  { fontSize: fontSize.xs, fontWeight: fontWeight.semibold },
})
