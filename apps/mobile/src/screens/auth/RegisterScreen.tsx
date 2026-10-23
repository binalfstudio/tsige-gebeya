import React, { useState } from 'react'
import {
  View, Text, TouchableOpacity, StyleSheet,
  ScrollView, KeyboardAvoidingView, Platform, Alert,
} from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { useTranslation } from 'react-i18next'
import { useRegister, useVerifyEmail } from '@/hooks/useAuth'
import { Button } from '@/components/ui/Button'
import { Input }  from '@/components/ui/Input'
import { colors, spacing, radius, fontSize, fontWeight } from '@/components/ui/theme'
import { getApiError } from '@/lib/api'
import type { AuthStackProps } from '@/navigation/types'

export function RegisterScreen({ navigation }: AuthStackProps<'Register'>) {
  const { t } = useTranslation()
  const registerMut = useRegister()
  const verifyMut   = useVerifyEmail()

  const [step] = useState<'register' | 'verify'>('register')
  const [userId,    setUserId]    = useState('')
  const [firstName, setFirstName] = useState('')
  const [lastName,  setLastName]  = useState('')
  const [email,     setEmail]     = useState('')
  const [password,  setPassword]  = useState('')
  const [code,      setCode]      = useState('')

  function handleRegister() {
    if (!firstName.trim() || !lastName.trim() || !email.trim() || !password.trim()) {
      Alert.alert(t('auth.missingFieldsTitle'), t('auth.fillAllFields'))
      return
    }
    if (password.length < 8) {
      Alert.alert(t('auth.weakPasswordTitle'), t('auth.weakPasswordMsg'))
      return
    }
    registerMut.mutate(
      { firstName: firstName.trim(), lastName: lastName.trim(), email: email.trim(), password },
      {
        onSuccess: ({ userId: uid }) => {
          setUserId(uid)
          // Dev mode: auto-activated, skip OTP
          navigation.getParent()?.goBack()
        },
        onError: (err) => Alert.alert(t('auth.registrationFailed'), getApiError(err).message),
      },
    )
  }

  function handleVerify() {
    if (code.length !== 6) {
      Alert.alert(t('auth.invalidCodeTitle'), t('auth.invalidCodeMsg'))
      return
    }
    verifyMut.mutate({ userId, code }, {
      onSuccess: () => navigation.getParent()?.goBack(),
      onError:   (err) => Alert.alert(t('auth.verificationFailed'), getApiError(err).message),
    })
  }

  return (
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">

        <TouchableOpacity style={styles.closeBtn} onPress={() => navigation.getParent()?.goBack()}>
          <Ionicons name="close" size={24} color={colors.gray500} />
        </TouchableOpacity>

        <View style={styles.header}>
          <View style={styles.logo}>
            <Ionicons name="bag-handle" size={28} color={colors.white} />
          </View>
          <Text style={styles.title}>
            {step === 'register' ? t('auth.createAccount') : t('auth.verifyEmail')}
          </Text>
          <Text style={styles.subtitle}>
            {step === 'register' ? t('auth.createAccountSubtitle') : t('auth.verifySubtitle', { email })}
          </Text>
        </View>

        {step === 'register' ? (
          <View style={styles.form}>
            <View style={styles.row}>
              <View style={styles.half}>
                <Input label={t('auth.firstName')} placeholder={t('auth.firstNamePlaceholder')} value={firstName} onChangeText={setFirstName} />
              </View>
              <View style={styles.half}>
                <Input label={t('auth.lastName')}  placeholder={t('auth.lastNamePlaceholder')} value={lastName} onChangeText={setLastName} />
              </View>
            </View>
            <Input label={t('auth.email')} placeholder={t('auth.emailPlaceholder')} value={email} onChangeText={setEmail} keyboardType="email-address" />
            <Input label={t('auth.password')} placeholder={t('auth.passwordMinPlaceholder')} value={password} onChangeText={setPassword} secureTextEntry hint={t('auth.passwordHint')} />
            <Button title={registerMut.isPending ? t('auth.creating') : t('auth.createAccount')} onPress={handleRegister} loading={registerMut.isPending} fullWidth style={styles.submitBtn} />
          </View>
        ) : (
          <View style={styles.form}>
            <Input
              label={t('auth.verificationCode')}
              placeholder="123456"
              value={code}
              onChangeText={(v) => setCode(v.replace(/\D/g, '').slice(0, 6))}
              keyboardType="number-pad"
              maxLength={6}
              containerStyle={{ marginBottom: 0 }}
            />
            <Button title={verifyMut.isPending ? t('auth.verifying') : t('auth.verifyEmail')} onPress={handleVerify} loading={verifyMut.isPending} fullWidth style={styles.submitBtn} />
          </View>
        )}

        <View style={styles.footer}>
          <Text style={styles.footerText}>{t('auth.haveAccount')} </Text>
          <TouchableOpacity onPress={() => navigation.navigate('Login')}>
            <Text style={[styles.footerText, styles.link]}>{t('auth.loginLink')}</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  )
}

const styles = StyleSheet.create({
  flex:      { flex: 1, backgroundColor: colors.white },
  container: { flexGrow: 1, padding: spacing['2xl'], paddingTop: spacing['3xl'] },
  closeBtn:  { position: 'absolute', top: spacing.lg, right: spacing.lg, zIndex: 10, padding: spacing.sm },
  header:    { alignItems: 'center', marginBottom: spacing['3xl'] },
  logo:      { width: 60, height: 60, borderRadius: radius.xl, backgroundColor: colors.brand, alignItems: 'center', justifyContent: 'center', marginBottom: spacing.lg },
  title:     { fontSize: fontSize['2xl'], fontWeight: fontWeight.bold, color: colors.gray900 },
  subtitle:  { fontSize: fontSize.sm, color: colors.gray500, marginTop: 4, textAlign: 'center' },
  form:      { gap: spacing.md },
  row:       { flexDirection: 'row', gap: spacing.sm },
  half:      { flex: 1 },
  submitBtn: { marginTop: spacing.sm },
  footer:    { flexDirection: 'row', justifyContent: 'center', marginTop: spacing['3xl'] },
  footerText:{ fontSize: fontSize.sm, color: colors.gray500 },
  link:      { color: colors.brand, fontWeight: fontWeight.semibold },
})
