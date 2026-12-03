import React from 'react'
import { View, Text, TextInput, StyleSheet, type TextInputProps, type ViewStyle } from 'react-native'
import { radius, fontSize, fontWeight, type ThemeColors } from './theme'
import { useTheme, useThemedStyles } from '@/theme/ThemeContext'

interface InputProps extends TextInputProps {
  label?:         string
  error?:         string
  hint?:          string
  containerStyle?: ViewStyle
}

export function Input({ label, error, hint, containerStyle, ...props }: InputProps) {
  const { colors } = useTheme()
  const styles = useThemedStyles(makeStyles)

  return (
    <View style={[styles.container, containerStyle]}>
      {label && <Text style={styles.label}>{label}</Text>}
      <TextInput
        style={[
          styles.input,
          error       ? styles.inputError   : null,
          props.editable === false && styles.disabled,
          props.multiline && styles.multiline,
        ]}
        placeholderTextColor={colors.gray400}
        autoCapitalize="none"
        {...props}
      />
      {error      && <Text style={styles.error}>{error}</Text>}
      {hint && !error && <Text style={styles.hint}>{hint}</Text>}
    </View>
  )
}

const makeStyles = (colors: ThemeColors) => StyleSheet.create({
  container:   { marginBottom: 0 },
  label:       { fontSize: fontSize.sm, fontWeight: fontWeight.semibold, color: colors.gray700, marginBottom: 6 },
  input: {
    minHeight: 50,
    borderWidth: 1.5,
    borderColor: colors.gray200,
    borderRadius: radius.md,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: fontSize.base,
    color: colors.gray900,
    backgroundColor: colors.inputBg,
  },
  multiline:  { height: undefined, textAlignVertical: 'top' },
  inputError: { borderColor: colors.red500, backgroundColor: colors.red50 },
  disabled:   { backgroundColor: colors.gray100, color: colors.gray500 },
  error:      { fontSize: fontSize.xs, color: colors.red500, marginTop: 4 },
  hint:       { fontSize: fontSize.xs, color: colors.gray400, marginTop: 4 },
})
