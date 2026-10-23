import React from 'react'
import { View, Text, TextInput, StyleSheet, type TextInputProps, type ViewStyle } from 'react-native'
import { colors, radius, fontSize, fontWeight } from './theme'

interface InputProps extends TextInputProps {
  label?:      string
  error?:      string
  hint?:       string
  containerStyle?: ViewStyle
}

export function Input({ label, error, hint, containerStyle, ...props }: InputProps) {
  return (
    <View style={[styles.container, containerStyle]}>
      {label && <Text style={styles.label}>{label}</Text>}
      <TextInput
        style={[styles.input, error ? styles.inputError : null, props.editable === false && styles.disabled]}
        placeholderTextColor={colors.gray400}
        autoCapitalize="none"
        {...props}
      />
      {error && <Text style={styles.error}>{error}</Text>}
      {hint && !error && <Text style={styles.hint}>{hint}</Text>}
    </View>
  )
}

const styles = StyleSheet.create({
  container: { marginBottom: 0 },
  label:     { fontSize: fontSize.sm, fontWeight: fontWeight.medium, color: colors.gray700, marginBottom: 5 },
  input: {
    height: 46, borderWidth: 1, borderColor: colors.gray200,
    borderRadius: radius.md, paddingHorizontal: 12,
    fontSize: fontSize.base, color: colors.gray900,
    backgroundColor: colors.white,
  },
  inputError: { borderColor: colors.red500 },
  disabled:   { backgroundColor: colors.gray100, color: colors.gray400 },
  error:      { fontSize: fontSize.xs, color: colors.red500, marginTop: 3 },
  hint:       { fontSize: fontSize.xs, color: colors.gray400, marginTop: 3 },
})
