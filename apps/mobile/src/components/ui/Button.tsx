import React from 'react'
import { TouchableOpacity, Text, ActivityIndicator, StyleSheet, type ViewStyle } from 'react-native'
import { radius, fontSize, fontWeight, shadow, type ThemeColors } from './theme'
import { useTheme, useThemedStyles } from '@/theme/ThemeContext'

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger'
type Size    = 'sm' | 'md' | 'lg'

interface ButtonProps {
  onPress:    () => void
  title:      string
  variant?:   Variant
  size?:      Size
  loading?:   boolean
  disabled?:  boolean
  fullWidth?: boolean
  style?:     ViewStyle
}

export function Button({ onPress, title, variant = 'primary', size = 'md', loading, disabled, fullWidth, style }: ButtonProps) {
  const { colors } = useTheme()
  const styles = useThemedStyles(makeStyles)
  const isDisabled = disabled || loading

  const containerStyle = [
    styles.base,
    styles[`variant_${variant}`],
    styles[`size_${size}`],
    fullWidth && styles.fullWidth,
    isDisabled && styles.disabled,
    style,
  ]

  const textStyle = [
    styles.baseText,
    styles[`text_${variant}`],
    styles[`textSize_${size}`],
  ]

  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={isDisabled}
      activeOpacity={0.82}
      style={containerStyle}
    >
      {loading
        ? <ActivityIndicator size="small" color={variant === 'primary' || variant === 'danger' ? colors.white : colors.brand} />
        : <Text style={textStyle}>{title}</Text>
      }
    </TouchableOpacity>
  )
}

const makeStyles = (colors: ThemeColors) => StyleSheet.create({
  base:      { flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  fullWidth: { width: '100%' },
  disabled:  { opacity: 0.5 },
  baseText:  { textAlign: 'center' },

  // Variants
  variant_primary:   { backgroundColor: colors.brand, ...shadow.sm },
  variant_secondary: { backgroundColor: colors.card, borderWidth: 1.5, borderColor: colors.brand },
  variant_ghost:     { backgroundColor: 'transparent' },
  variant_danger:    { backgroundColor: colors.red500, ...shadow.sm },

  text_primary:   { color: colors.white },
  text_secondary: { color: colors.brand },
  text_ghost:     { color: colors.brand },
  text_danger:    { color: colors.white },

  // Sizes
  size_sm: { paddingHorizontal: 14, paddingVertical: 8,  borderRadius: radius.full },
  size_md: { paddingHorizontal: 20, paddingVertical: 12, borderRadius: radius.full },
  size_lg: { paddingHorizontal: 24, paddingVertical: 15, borderRadius: radius.full },

  textSize_sm: { fontSize: fontSize.xs,   fontWeight: fontWeight.semibold, letterSpacing: 0.3 },
  textSize_md: { fontSize: fontSize.sm,   fontWeight: fontWeight.semibold, letterSpacing: 0.3 },
  textSize_lg: { fontSize: fontSize.base, fontWeight: fontWeight.bold,     letterSpacing: 0.3 },
} as Record<string, any>)
