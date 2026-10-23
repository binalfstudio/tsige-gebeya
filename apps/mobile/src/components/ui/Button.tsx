import React from 'react'
import { TouchableOpacity, Text, ActivityIndicator, StyleSheet, type ViewStyle, type TextStyle } from 'react-native'
import { colors, radius, fontSize, fontWeight } from './theme'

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

const variantStyles: Record<Variant, { container: ViewStyle; text: TextStyle }> = {
  primary:   { container: { backgroundColor: colors.brand },       text: { color: colors.white } },
  secondary: { container: { backgroundColor: colors.white, borderWidth: 1, borderColor: colors.gray200 }, text: { color: colors.gray900 } },
  ghost:     { container: { backgroundColor: 'transparent' },      text: { color: colors.brand } },
  danger:    { container: { backgroundColor: colors.red500 },      text: { color: colors.white } },
}

const sizeStyles: Record<Size, { container: ViewStyle; text: TextStyle }> = {
  sm: { container: { paddingHorizontal: 12, paddingVertical: 7,  borderRadius: radius.md }, text: { fontSize: fontSize.xs, fontWeight: fontWeight.semibold } },
  md: { container: { paddingHorizontal: 16, paddingVertical: 10, borderRadius: radius.md }, text: { fontSize: fontSize.sm, fontWeight: fontWeight.semibold } },
  lg: { container: { paddingHorizontal: 20, paddingVertical: 13, borderRadius: radius.lg }, text: { fontSize: fontSize.base, fontWeight: fontWeight.bold } },
}

export function Button({ onPress, title, variant = 'primary', size = 'md', loading, disabled, fullWidth, style }: ButtonProps) {
  const v = variantStyles[variant]
  const s = sizeStyles[size]
  const isDisabled = disabled || loading

  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={isDisabled}
      activeOpacity={0.75}
      style={[
        styles.base,
        v.container,
        s.container,
        fullWidth && styles.fullWidth,
        isDisabled && styles.disabled,
        style,
      ]}
    >
      {loading
        ? <ActivityIndicator size="small" color={variant === 'primary' || variant === 'danger' ? colors.white : colors.brand} />
        : <Text style={[styles.baseText, v.text, s.text]}>{title}</Text>
      }
    </TouchableOpacity>
  )
}

const styles = StyleSheet.create({
  base:      { flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  fullWidth: { width: '100%' },
  disabled:  { opacity: 0.5 },
  baseText:  { textAlign: 'center' },
})
