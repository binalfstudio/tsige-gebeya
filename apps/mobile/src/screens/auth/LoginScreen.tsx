import React, { useState } from 'react'
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  ScrollView, KeyboardAvoidingView, Platform, Alert,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'
import { useTranslation } from 'react-i18next'
import { useLogin } from '@/hooks/useAuth'
import { Button } from '@/components/ui/Button'
import { BrandLogo } from '@/components/ui/BrandLogo'
import { GoogleSignInButton } from '@/components/auth/GoogleSignInButton'
import { spacing, radius, fontSize, fontWeight, shadow, type ThemeColors } from '@/components/ui/theme'
import { useTheme, useThemedStyles } from '@/theme/ThemeContext'
import { getApiError } from '@/lib/api'
import type { AuthStackProps } from '@/navigation/types'

export function LoginScreen({ navigation }: AuthStackProps<'Login'>) {
  const { t }  = useTranslation()
  const { colors } = useTheme()
  const styles = useThemedStyles(makeStyles)
  const login  = useLogin()
  const [identifier, setIdentifier] = useState('')
  const [password,   setPassword]   = useState('')
  const [showPw,     setShowPw]     = useState(false)
  const [focused,    setFocused]    = useState<string | null>(null)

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
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled" bounces={false}>

        {/* ── Header ─────────────────────────────────── */}
        <View style={styles.header}>
          {/* Deco circles */}
          <View style={styles.deco1} />
          <View style={styles.deco2} />

          <SafeAreaView edges={['top']}>
            <TouchableOpacity style={styles.closeBtn} onPress={() => navigation.getParent()?.goBack()}>
              <Ionicons name="close" size={22} color="rgba(255,255,255,0.85)" />
            </TouchableOpacity>
          </SafeAreaView>

          <View style={styles.headerContent}>
            <BrandLogo height={52} variant="badge" style={styles.logoBadge} />
            <Text style={styles.headerTitle}>Welcome Back</Text>
            <Text style={styles.headerSub}>Sign in to Tsige Gebeya</Text>
          </View>
        </View>

        {/* ── Form card ──────────────────────────────── */}
        <View style={styles.card}>

          {/* Email / Phone */}
          <View style={styles.fieldWrap}>
            <Text style={styles.label}>{t('auth.emailOrPhone')}</Text>
            <View style={[styles.inputRow, focused === 'id' && styles.inputFocused]}>
              <Ionicons
                name="mail-outline"
                size={18}
                color={focused === 'id' ? colors.brand : colors.gray400}
                style={styles.inputIcon}
              />
              <TextInput
                style={styles.textInput}
                placeholder={t('auth.emailOrPhonePlaceholder')}
                placeholderTextColor={colors.gray300}
                value={identifier}
                onChangeText={setIdentifier}
                keyboardType="email-address"
                autoCapitalize="none"
                returnKeyType="next"
                onFocus={() => setFocused('id')}
                onBlur={() => setFocused(null)}
              />
            </View>
          </View>

          {/* Password */}
          <View style={styles.fieldWrap}>
            <Text style={styles.label}>{t('auth.password')}</Text>
            <View style={[styles.inputRow, focused === 'pw' && styles.inputFocused]}>
              <Ionicons
                name="lock-closed-outline"
                size={18}
                color={focused === 'pw' ? colors.brand : colors.gray400}
                style={styles.inputIcon}
              />
              <TextInput
                style={[styles.textInput, { flex: 1 }]}
                placeholder={t('auth.passwordPlaceholder')}
                placeholderTextColor={colors.gray300}
                value={password}
                onChangeText={setPassword}
                secureTextEntry={!showPw}
                returnKeyType="done"
                onSubmitEditing={handleLogin}
                onFocus={() => setFocused('pw')}
                onBlur={() => setFocused(null)}
              />
              <TouchableOpacity onPress={() => setShowPw(v => !v)} style={styles.eyeBtn}>
                <Ionicons name={showPw ? 'eye-off-outline' : 'eye-outline'} size={18} color={colors.gray400} />
              </TouchableOpacity>
            </View>
          </View>

          {/* Forgot */}
          <TouchableOpacity style={styles.forgotWrap} onPress={() => navigation.navigate('ForgotPassword')}>
            <Text style={styles.forgotLink}>{t('auth.forgotPassword')}</Text>
          </TouchableOpacity>

          {/* Submit */}
          <Button
            title={login.isPending ? t('auth.loggingIn') : t('common.logIn')}
            onPress={handleLogin}
            loading={login.isPending}
            fullWidth
            size="lg"
            style={styles.submitBtn}
          />

          {/* Divider */}
          <View style={styles.dividerRow}>
            <View style={styles.dividerLine} />
            <Text style={styles.dividerText}>or</Text>
            <View style={styles.dividerLine} />
          </View>

          {/* Optional Google Sign-In */}
          <View style={{ marginBottom: spacing.lg }}>
            <GoogleSignInButton />
          </View>

          {/* Sign up */}
          <TouchableOpacity style={styles.signUpRow} onPress={() => navigation.navigate('Register')}>
            <Text style={styles.signUpText}>{t('auth.noAccount')} </Text>
            <Text style={styles.signUpLink}>{t('auth.signUpLink')}</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  )
}

const makeStyles = (colors: ThemeColors, isDark: boolean) => StyleSheet.create({
  flex:   { flex: 1, backgroundColor: colors.surface },
  scroll: { flexGrow: 1 },

  header:        { backgroundColor: colors.heroBg, paddingBottom: spacing['4xl'] + spacing.xl, overflow: 'hidden', borderBottomWidth: isDark ? 1 : 0, borderBottomColor: colors.heroBorder },
  deco1:         { position: 'absolute', width: 220, height: 220, borderRadius: 110, backgroundColor: colors.heroOverlay, top: -80, right: -60 },
  deco2:         { position: 'absolute', width: 160, height: 160, borderRadius: 80, backgroundColor: colors.heroOverlay, bottom: -50, left: -50 },
  closeBtn:      { alignSelf: 'flex-end', margin: spacing.lg, padding: spacing.sm, backgroundColor: 'rgba(255,255,255,0.15)', borderRadius: radius.full },
  headerContent: { alignItems: 'center', paddingHorizontal: spacing['2xl'], paddingBottom: spacing.xl },
  logoCircle:    { width: 76, height: 76, borderRadius: radius.full, backgroundColor: 'rgba(255,255,255,0.18)', alignItems: 'center', justifyContent: 'center', marginBottom: spacing.md, borderWidth: 2, borderColor: 'rgba(255,255,255,0.3)' },
  logoEmoji:     { fontSize: 38 },
  logoBadge:     { marginBottom: spacing.md },
  headerTitle:   { fontSize: fontSize['2xl'], fontWeight: fontWeight.extrabold, color: colors.white, marginBottom: 6 },
  headerSub:     { fontSize: fontSize.base, color: 'rgba(255,255,255,0.80)', textAlign: 'center' },

  card:        { backgroundColor: colors.card, borderTopLeftRadius: radius['2xl'], borderTopRightRadius: radius['2xl'], marginTop: -spacing['2xl'], flex: 1, padding: spacing['2xl'], paddingTop: spacing['3xl'], borderTopWidth: isDark ? 1 : 0, borderColor: colors.borderSubtle },

  fieldWrap:   { marginBottom: spacing.lg },
  label:       { fontSize: fontSize.sm, fontWeight: fontWeight.semibold, color: colors.gray700, marginBottom: spacing.sm },
  inputRow:    { flexDirection: 'row', alignItems: 'center', borderWidth: 1.5, borderColor: colors.gray200, borderRadius: radius.md, backgroundColor: colors.gray50, paddingHorizontal: spacing.md, minHeight: 52 },
  inputFocused:{ borderColor: colors.brand, backgroundColor: colors.inputBg, ...shadow.sm },
  inputIcon:   { marginRight: spacing.sm },
  textInput:   { flex: 1, fontSize: fontSize.base, color: colors.gray900, padding: 0 },
  eyeBtn:      { padding: spacing.sm },

  forgotWrap:  { alignSelf: 'flex-end', marginBottom: spacing.xl },
  forgotLink:  { fontSize: fontSize.sm, color: colors.brand, fontWeight: fontWeight.semibold },

  submitBtn:   { marginBottom: spacing.lg },

  dividerRow:  { flexDirection: 'row', alignItems: 'center', marginBottom: spacing.lg, gap: spacing.md },
  dividerLine: { flex: 1, height: 1, backgroundColor: colors.gray200 },
  dividerText: { fontSize: fontSize.sm, color: colors.gray400, fontWeight: fontWeight.medium },

  signUpRow:   { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', paddingBottom: spacing.lg },
  signUpText:  { fontSize: fontSize.base, color: colors.gray500 },
  signUpLink:  { fontSize: fontSize.base, color: colors.brand, fontWeight: fontWeight.bold },
})
