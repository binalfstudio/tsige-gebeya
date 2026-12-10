import React, { useState } from 'react'
import {
  View, Text, TouchableOpacity, StyleSheet,
  ScrollView, KeyboardAvoidingView, Platform, Alert,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'
import { useTranslation } from 'react-i18next'
import { useRegister, useLogin } from '@/hooks/useAuth'
import { Button } from '@/components/ui/Button'
import { Input }  from '@/components/ui/Input'
import { BrandLogo } from '@/components/ui/BrandLogo'
import { GoogleSignInButton } from '@/components/auth/GoogleSignInButton'
import { spacing, radius, fontSize, fontWeight, type ThemeColors } from '@/components/ui/theme'
import { useTheme, useThemedStyles } from '@/theme/ThemeContext'
import { getApiError } from '@/lib/api'
import type { AuthStackProps } from '@/navigation/types'

type Role = 'BUYER' | 'SELLER'

export function RegisterScreen({ navigation }: AuthStackProps<'Register'>) {
  const { t }       = useTranslation()
  const { colors }  = useTheme()
  const styles      = useThemedStyles(makeStyles)
  const registerMut = useRegister()
  const loginMut    = useLogin()

  const [role,         setRole]        = useState<Role>('BUYER')
  const [firstName,    setFirstName]   = useState('')
  const [lastName,     setLastName]    = useState('')
  const [email,        setEmail]       = useState('')
  const [password,     setPassword]    = useState('')
  const [businessName, setBusinessName]= useState('')
  const [showPw,       setShowPw]      = useState(false)

  function handleRegister() {
    if (!firstName.trim() || !lastName.trim() || !email.trim() || !password.trim()) {
      Alert.alert(t('auth.missingFieldsTitle'), t('auth.fillAllFields'))
      return
    }
    if (password.length < 8) { Alert.alert(t('auth.weakPasswordTitle'), t('auth.weakPasswordMsg')); return }
    if (!/[a-zA-Z]/.test(password)) { Alert.alert(t('auth.weakPasswordTitle'), t('auth.passwordNeedsLetter')); return }
    if (!/[0-9]/.test(password))    { Alert.alert(t('auth.weakPasswordTitle'), t('auth.passwordNeedsNumber')); return }
    if (role === 'SELLER' && !businessName.trim()) {
      Alert.alert('Store name required', 'Please enter your store / business name.')
      return
    }

    registerMut.mutate(
      {
        firstName: firstName.trim(), lastName: lastName.trim(),
        email: email.trim(), password, role,
        businessName: role === 'SELLER' ? businessName.trim() : undefined,
      },
      {
        onSuccess: () => {
          loginMut.mutate(
            { identifier: email.trim(), password },
            {
              onSuccess: () => navigation.getParent()?.goBack(),
              onError:   () => {
                Alert.alert('✅ Account Created!', 'Your account was created. Please log in.',
                  [{ text: 'OK', onPress: () => navigation.navigate('Login') }])
              },
            },
          )
        },
        onError: (err) => Alert.alert(t('auth.registrationFailed'), getApiError(err).message),
      },
    )
  }

  const isPending = registerMut.isPending || loginMut.isPending

  return (
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled" bounces={false}>

        {/* ── Header ─────────────────────────────────── */}
        <View style={styles.header}>
          <View style={styles.heroDeco1} />
          <View style={styles.heroDeco2} />
          <SafeAreaView edges={['top']}>
            <TouchableOpacity style={styles.closeBtn} onPress={() => navigation.getParent()?.goBack()}>
              <Ionicons name="close" size={22} color="rgba(255,255,255,0.85)" />
            </TouchableOpacity>
          </SafeAreaView>
          <View style={styles.headerContent}>
            <BrandLogo height={52} variant="badge" style={styles.logoBadge} />
            <Text style={styles.headerTitle}>{t('auth.createAccount')}</Text>
            <Text style={styles.headerSub}>{t('auth.createAccountSubtitle')}</Text>
          </View>
        </View>

        {/* ── Form card ──────────────────────────────── */}
        <View style={styles.card}>

          {/* Role picker */}
          <Text style={styles.sectionLabel}>I want to…</Text>
          <View style={styles.roleRow}>
            {(['BUYER', 'SELLER'] as Role[]).map((r) => {
              const active = role === r
              return (
                <TouchableOpacity
                  key={r}
                  style={[styles.roleCard, active && styles.roleCardActive]}
                  onPress={() => setRole(r)}
                  activeOpacity={0.8}
                >
                  {active && (
                    <View style={styles.roleCheck}>
                      <Ionicons name="checkmark-circle" size={18} color={colors.brand} />
                    </View>
                  )}
                  <View style={[styles.roleIconWrap, active && styles.roleIconWrapActive]}>
                    <Ionicons
                      name={r === 'BUYER' ? 'cart-outline' : 'storefront-outline'}
                      size={24}
                      color={active ? colors.white : colors.gray500}
                    />
                  </View>
                  <Text style={[styles.roleTitle, active && styles.roleTitleActive]}>
                    {r === 'BUYER' ? 'Buy' : 'Sell'}
                  </Text>
                  <Text style={styles.roleHint}>
                    {r === 'BUYER' ? 'Browse & purchase' : 'Post & manage ads'}
                  </Text>
                </TouchableOpacity>
              )
            })}
          </View>
          <Text style={styles.roleNote}>You can switch roles at any time</Text>

          {/* Name row */}
          <View style={styles.nameRow}>
            <View style={styles.half}>
              <Input label={t('auth.firstName')} placeholder={t('auth.firstNamePlaceholder')} value={firstName} onChangeText={setFirstName} />
            </View>
            <View style={styles.half}>
              <Input label={t('auth.lastName')} placeholder={t('auth.lastNamePlaceholder')} value={lastName} onChangeText={setLastName} />
            </View>
          </View>

          <View style={styles.fieldGap}>
            <Input
              label={t('auth.email')}
              placeholder={t('auth.emailPlaceholder')}
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
            />
          </View>

          <View style={styles.fieldGap}>
            <View style={{ position: 'relative' }}>
              <Input
                label={t('auth.password')}
                placeholder={t('auth.passwordMinPlaceholder')}
                value={password}
                onChangeText={setPassword}
                secureTextEntry={!showPw}
                hint={t('auth.passwordHint')}
              />
              <TouchableOpacity
                onPress={() => setShowPw(v => !v)}
                style={{ position: 'absolute', right: 14, top: 38 }}
              >
                <Ionicons name={showPw ? 'eye-off-outline' : 'eye-outline'} size={18} color={colors.gray400} />
              </TouchableOpacity>
            </View>
          </View>

          {/* Store name for SELLER */}
          {role === 'SELLER' && (
            <View style={[styles.fieldGap, styles.sellerBox]}>
              <View style={styles.sellerBoxHeader}>
                <Ionicons name="storefront-outline" size={16} color={colors.brand} />
                <Text style={styles.sellerBoxTitle}>Store Details</Text>
              </View>
              <Input
                label="Store / Business Name *"
                placeholder="e.g. Abebe Electronics"
                value={businessName}
                onChangeText={setBusinessName}
              />
            </View>
          )}

          {/* Submit */}
          <Button
            title={isPending ? t('auth.creating') : t('auth.createAccount')}
            onPress={handleRegister}
            loading={isPending}
            fullWidth
            size="lg"
            style={styles.submitBtn}
          />

          <View style={styles.dividerRow}>
            <View style={styles.dividerLine} />
            <Text style={styles.dividerText}>or</Text>
            <View style={styles.dividerLine} />
          </View>

          <View style={styles.socialWrap}>
            <GoogleSignInButton label="Sign up with Google" />
          </View>

          {/* Footer */}
          <TouchableOpacity style={styles.footerRow} onPress={() => navigation.navigate('Login')}>
            <Text style={styles.footerText}>{t('auth.haveAccount')} </Text>
            <Text style={styles.footerLink}>{t('auth.loginLink')}</Text>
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
  heroDeco1:     { position: 'absolute', width: 220, height: 220, borderRadius: 110, backgroundColor: colors.heroOverlay, top: -80, right: -60 },
  heroDeco2:     { position: 'absolute', width: 160, height: 160, borderRadius: 80, backgroundColor: colors.heroOverlay, bottom: -50, left: -50 },
  closeBtn:      { alignSelf: 'flex-end', margin: spacing.lg, padding: spacing.sm, backgroundColor: 'rgba(255,255,255,0.15)', borderRadius: radius.full },
  headerContent: { alignItems: 'center', paddingHorizontal: spacing['2xl'], paddingBottom: spacing.xl },
  logoCircle:    { width: 76, height: 76, borderRadius: radius.full, backgroundColor: 'rgba(255,255,255,0.18)', alignItems: 'center', justifyContent: 'center', marginBottom: spacing.md, borderWidth: 2, borderColor: 'rgba(255,255,255,0.3)' },
  logoEmoji:     { fontSize: 38 },
  logoBadge:     { marginBottom: spacing.md },
  headerTitle:   { fontSize: fontSize['2xl'], fontWeight: fontWeight.extrabold, color: colors.white, marginBottom: 6 },
  headerSub:     { fontSize: fontSize.base, color: 'rgba(255,255,255,0.80)', textAlign: 'center' },

  card:          { backgroundColor: colors.card, borderTopLeftRadius: radius['2xl'], borderTopRightRadius: radius['2xl'], marginTop: -spacing['2xl'], flex: 1, padding: spacing['2xl'], paddingTop: spacing['3xl'], borderTopWidth: isDark ? 1 : 0, borderColor: colors.borderSubtle },

  sectionLabel:  { fontSize: fontSize.base, fontWeight: fontWeight.semibold, color: colors.gray700, marginBottom: spacing.md },

  // Role
  roleRow:          { flexDirection: 'row', gap: spacing.md, marginBottom: spacing.sm },
  roleCard:         { flex: 1, alignItems: 'center', padding: spacing.md, borderRadius: radius.xl, borderWidth: 2, borderColor: colors.gray200, backgroundColor: colors.gray50, gap: spacing.xs, position: 'relative', minHeight: 110 },
  roleCardActive:   { borderColor: colors.brand, backgroundColor: colors.brandLight },
  roleCheck:        { position: 'absolute', top: spacing.sm, right: spacing.sm },
  roleIconWrap:     { width: 48, height: 48, borderRadius: radius.full, backgroundColor: colors.gray200, alignItems: 'center', justifyContent: 'center' },
  roleIconWrapActive: { backgroundColor: colors.brand },
  roleTitle:        { fontSize: fontSize.base, fontWeight: fontWeight.bold, color: colors.gray700 },
  roleTitleActive:  { color: isDark ? colors.brand : colors.brandDeep },
  roleHint:         { fontSize: 11, color: colors.gray400, textAlign: 'center' },
  roleNote:         { fontSize: fontSize.xs, color: colors.gray400, textAlign: 'center', marginBottom: spacing.xl },

  // Form
  nameRow:   { flexDirection: 'row', gap: spacing.md, marginBottom: spacing.md },
  half:      { flex: 1 },
  fieldGap:  { marginBottom: spacing.md },

  sellerBox:       { backgroundColor: colors.brandLight, borderRadius: radius.xl, padding: spacing.md, borderWidth: 1, borderColor: colors.brandMid },
  sellerBoxHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, marginBottom: spacing.md },
  sellerBoxTitle:  { fontSize: fontSize.sm, fontWeight: fontWeight.semibold, color: colors.brand },

  submitBtn:  { marginTop: spacing.sm, marginBottom: spacing.md },
  dividerRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginBottom: spacing.md },
  dividerLine:{ flex: 1, height: 1, backgroundColor: colors.gray200 },
  dividerText:{ fontSize: fontSize.xs, color: colors.gray400, fontWeight: fontWeight.medium },
  socialWrap: { marginBottom: spacing.lg },

  footerRow:  { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', paddingBottom: spacing.lg },
  footerText: { fontSize: fontSize.base, color: colors.gray500 },
  footerLink: { fontSize: fontSize.base, color: colors.brand, fontWeight: fontWeight.bold },
})
