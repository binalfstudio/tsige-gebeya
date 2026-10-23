import React, { useState } from 'react'
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  ScrollView, KeyboardAvoidingView, Platform, Alert,
} from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { useTranslation } from 'react-i18next'
import { useLogin } from '@/hooks/useAuth'
import { Button } from '@/components/ui/Button'
import { Input }  from '@/components/ui/Input'
import { colors, spacing, radius, fontSize, fontWeight } from '@/components/ui/theme'
import { getApiError } from '@/lib/api'
import type { AuthStackProps } from '@/navigation/types'

export function LoginScreen({ navigation }: AuthStackProps<'Login'>) {
  const { t } = useTranslation()
  const login = useLogin()
  const [identifier, setIdentifier] = useState('')
  const [password,   setPassword]   = useState('')
  const [showPw,     setShowPw]     = useState(false)

  async function handleLogin() {
    if (!identifier.trim() || !password.trim()) {
      Alert.alert(t('auth.missingFieldsTitle'), t('auth.missingFieldsMsg'))
      return
    }
    login.mutate({ identifier: identifier.trim(), password }, {
      onSuccess: () => navigation.getParent()?.goBack(),
      onError:   (err) => Alert.alert(t('auth.loginFailed'), getApiError(err).message),
    })
  }

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">

        {/* Close button */}
        <TouchableOpacity style={styles.closeBtn} onPress={() => navigation.getParent()?.goBack()}>
          <Ionicons name="close" size={24} color={colors.gray500} />
        </TouchableOpacity>

        {/* Header */}
        <View style={styles.header}>
          <View style={styles.logo}>
            <Ionicons name="bag-handle" size={28} color={colors.white} />
          </View>
          <Text style={styles.title}>{t('auth.welcomeBack')}</Text>
          <Text style={styles.subtitle}>{t('auth.loginSubtitle')}</Text>
        </View>

        {/* Form */}
        <View style={styles.form}>
          <Input
            label={t('auth.emailOrPhone')}
            placeholder={t('auth.emailOrPhonePlaceholder')}
            value={identifier}
            onChangeText={setIdentifier}
            keyboardType="email-address"
            returnKeyType="next"
            containerStyle={styles.fieldGap}
          />

          <View style={styles.fieldGap}>
            <Text style={styles.label}>{t('auth.password')}</Text>
            <View style={styles.pwWrap}>
              <TextInput
                style={styles.pwInput}
                placeholder={t('auth.passwordPlaceholder')}
                placeholderTextColor={colors.gray400}
                value={password}
                onChangeText={setPassword}
                secureTextEntry={!showPw}
                returnKeyType="done"
                onSubmitEditing={handleLogin}
              />
              <TouchableOpacity onPress={() => setShowPw(v => !v)} style={styles.pwToggle}>
                <Ionicons name={showPw ? 'eye-off-outline' : 'eye-outline'} size={18} color={colors.gray400} />
              </TouchableOpacity>
            </View>
          </View>

          <Button
            title={login.isPending ? t('auth.loggingIn') : t('common.logIn')}
            onPress={handleLogin}
            loading={login.isPending}
            fullWidth
            style={styles.submitBtn}
          />

          <TouchableOpacity style={styles.center} onPress={() => navigation.navigate('ForgotPassword')}>
            <Text style={styles.link}>{t('auth.forgotPassword')}</Text>
          </TouchableOpacity>
        </View>

        {/* Footer */}
        <View style={styles.footer}>
          <Text style={styles.footerText}>{t('auth.noAccount')} </Text>
          <TouchableOpacity onPress={() => navigation.navigate('Register')}>
            <Text style={[styles.footerText, styles.link]}>{t('auth.signUpLink')}</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  )
}

const styles = StyleSheet.create({
  flex:       { flex: 1, backgroundColor: colors.white },
  container:  { flexGrow: 1, padding: spacing['2xl'], paddingTop: spacing['3xl'] },
  closeBtn:   { position: 'absolute', top: spacing.lg, right: spacing.lg, zIndex: 10, padding: spacing.sm },
  header:     { alignItems: 'center', marginBottom: spacing['3xl'] },
  logo:       { width: 60, height: 60, borderRadius: radius.xl, backgroundColor: colors.brand, alignItems: 'center', justifyContent: 'center', marginBottom: spacing.lg },
  title:      { fontSize: fontSize['2xl'], fontWeight: fontWeight.bold, color: colors.gray900 },
  subtitle:   { fontSize: fontSize.base, color: colors.gray500, marginTop: 4 },
  form:       { gap: spacing.md },
  fieldGap:   { marginBottom: 0 },
  label:      { fontSize: fontSize.sm, fontWeight: fontWeight.medium, color: colors.gray700, marginBottom: 5 },
  pwWrap:     { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: colors.gray200, borderRadius: radius.md, backgroundColor: colors.white },
  pwInput:    { flex: 1, height: 46, paddingHorizontal: 12, fontSize: fontSize.base, color: colors.gray900 },
  pwToggle:   { paddingHorizontal: 12 },
  submitBtn:  { marginTop: spacing.sm },
  center:     { alignItems: 'center', marginTop: spacing.sm },
  link:       { color: colors.brand, fontWeight: fontWeight.semibold },
  footer:     { flexDirection: 'row', justifyContent: 'center', marginTop: spacing['3xl'] },
  footerText: { fontSize: fontSize.sm, color: colors.gray500 },
})
