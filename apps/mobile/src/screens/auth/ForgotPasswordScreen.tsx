import React, { useState } from 'react'
import {
  View, Text, TouchableOpacity, StyleSheet,
  ScrollView, KeyboardAvoidingView, Platform, Alert,
} from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { useMutation } from '@tanstack/react-query'
import { api, getApiError } from '@/lib/api'
import { Button } from '@/components/ui/Button'
import { Input }  from '@/components/ui/Input'
import { colors, spacing, radius, fontSize, fontWeight } from '@/components/ui/theme'
import type { AuthStackProps } from '@/navigation/types'

export function ForgotPasswordScreen({ navigation }: AuthStackProps<'ForgotPassword'>) {
  const [identifier, setIdentifier] = useState('')

  const forgot = useMutation({
    mutationFn: async (email: string) => {
      await api.post('/auth/forgot-password', { identifier: email })
    },
    onSuccess: () => {
      Alert.alert(
        'Check Your Email',
        'If an account with that email exists, we sent a password reset link.',
        [{ text: 'OK', onPress: () => navigation.goBack() }],
      )
    },
    onError: (err) => Alert.alert('Error', getApiError(err).message),
  })

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.container}
        keyboardShouldPersistTaps="handled"
      >
        <TouchableOpacity style={styles.closeBtn} onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={24} color={colors.gray700} />
        </TouchableOpacity>

        <View style={styles.header}>
          <View style={styles.logoCircle}>
            <Ionicons name="lock-open-outline" size={28} color={colors.white} />
          </View>
          <Text style={styles.title}>Forgot Password?</Text>
          <Text style={styles.subtitle}>
            Enter your email address and we'll send you a link to reset your password.
          </Text>
        </View>

        <View style={styles.form}>
          <Input
            label="Email Address"
            placeholder="you@example.com"
            value={identifier}
            onChangeText={setIdentifier}
            keyboardType="email-address"
            autoCapitalize="none"
          />
          <Button
            title={forgot.isPending ? 'Sending…' : 'Send Reset Link'}
            onPress={() => {
              if (!identifier.trim()) {
                Alert.alert('Required', 'Please enter your email address.')
                return
              }
              forgot.mutate(identifier.trim())
            }}
            loading={forgot.isPending}
            fullWidth
            style={styles.submitBtn}
          />
        </View>

        <View style={styles.footer}>
          <Text style={styles.footerText}>Remember your password? </Text>
          <TouchableOpacity onPress={() => navigation.navigate('Login')}>
            <Text style={[styles.footerText, styles.link]}>Log In</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  )
}

const styles = StyleSheet.create({
  flex:       { flex: 1, backgroundColor: colors.white },
  container:  { flexGrow: 1, padding: spacing['2xl'], paddingTop: spacing['3xl'] },
  closeBtn:   { marginBottom: spacing.lg },
  header:     { alignItems: 'center', marginBottom: spacing['3xl'] },
  logoCircle: {
    width: 64,
    height: 64,
    borderRadius: radius.xl,
    backgroundColor: colors.brand,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.lg,
  },
  title:      { fontSize: fontSize['2xl'], fontWeight: fontWeight.bold, color: colors.gray900 },
  subtitle:   {
    fontSize: fontSize.sm,
    color: colors.gray500,
    marginTop: 6,
    textAlign: 'center',
    lineHeight: 20,
  },
  form:       { gap: spacing.md },
  submitBtn:  { marginTop: spacing.sm },
  footer:     { flexDirection: 'row', justifyContent: 'center', marginTop: spacing['3xl'] },
  footerText: { fontSize: fontSize.sm, color: colors.gray500 },
  link:       { color: colors.brand, fontWeight: fontWeight.semibold },
})
