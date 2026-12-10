import React, { useState } from 'react'
import { View, Text, StyleSheet, ScrollView, Alert, KeyboardAvoidingView, Platform, TouchableOpacity } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'
import { useCreateSellerProfile } from '@/hooks/useSellers'
import { Button } from '@/components/ui/Button'
import { Input }  from '@/components/ui/Input'
import { spacing, radius, fontSize, fontWeight, type ThemeColors } from '@/components/ui/theme'
import { useTheme, useThemedStyles } from '@/theme/ThemeContext'
import { getApiError } from '@/lib/api'
import type { RootStackProps } from '@/navigation/types'

const BENEFITS = [
  { icon: 'people-outline',           color: '#2563EB', text: 'Reach millions of buyers across Ethiopia' },
  { icon: 'shield-checkmark-outline', color: '#3b82f6', text: 'Verified seller badge & buyer trust system' },
  { icon: 'sparkles-outline',         color: '#8b5cf6', text: 'AI-powered listing creation assistant' },
  { icon: 'analytics-outline',        color: '#f97316', text: 'Sales analytics & insights dashboard' },
  { icon: 'notifications-outline',    color: '#f59e0b', text: 'Instant alerts for messages & buyer offers' },
]

export function BecomeSellerScreen({ navigation }: RootStackProps<'BecomeSeller'>) {
  const { colors } = useTheme()
  const styles = useThemedStyles(makeStyles)
  const createMut = useCreateSellerProfile()
  const [businessName,   setBName]   = useState('')
  const [businessNameAm, setBNameAm] = useState('')
  const [description,    setDesc]    = useState('')
  const [step, setStep] = useState<'info' | 'form'>('info')

  function handleSubmit() {
    if (!businessName.trim()) {
      Alert.alert('Required', 'Please enter your store name.')
      return
    }
    createMut.mutate(
      {
        businessName:   businessName.trim(),
        businessNameAm: businessNameAm.trim() || undefined,
        description:    description.trim() || undefined,
      },
      {
        onSuccess: () => {
          Alert.alert(
            '✅ Seller Account Created!',
            'Your store is ready. You can now post listings.',
            [{ text: 'Post My First Ad', onPress: () => navigation.replace('CreateListing', {}) }],
          )
        },
        onError: (err) => Alert.alert('Error', getApiError(err).message),
      },
    )
  }

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled" bounces={false}>

          {/* ── Hero ─────────────────────────────────── */}
          <View style={styles.hero}>
            <View style={styles.heroDeco1} />
            <View style={styles.heroDeco2} />
            <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
              <Ionicons name="arrow-back" size={22} color="rgba(255,255,255,0.9)" />
            </TouchableOpacity>
            <View style={styles.heroIconWrap}>
              <Text style={styles.heroEmoji}>🏪</Text>
            </View>
            <Text style={styles.heroTitle}>Start Selling Today</Text>
            <Text style={styles.heroSub}>Join thousands of sellers across Ethiopia</Text>
          </View>

          {/* ── Body ─────────────────────────────────── */}
          <View style={styles.body}>

            {step === 'info' ? (
              <>
                <Text style={styles.sectionLabel}>Why sell on Tsige Gebeya?</Text>

                <View style={styles.benefitsCard}>
                  {BENEFITS.map((b, i) => (
                    <View key={i} style={styles.benefitRow}>
                      <View style={[styles.benefitIcon, { backgroundColor: b.color + '18' }]}>
                        <Ionicons name={b.icon as any} size={18} color={b.color} />
                      </View>
                      <Text style={styles.benefitText}>{b.text}</Text>
                    </View>
                  ))}
                </View>

                {/* Free badge */}
                <View style={styles.freeBadge}>
                  <Ionicons name="checkmark-circle" size={16} color={colors.brand} />
                  <Text style={styles.freeText}>Free to join · No listing fees for basic ads</Text>
                </View>

                <Button
                  title="Set Up My Store →"
                  onPress={() => setStep('form')}
                  fullWidth
                  size="lg"
                  style={styles.cta}
                />
              </>
            ) : (
              <>
                <Text style={styles.sectionLabel}>Store Details</Text>

                <View style={styles.formCard}>
                  <Input
                    label="Store Name (English) *"
                    placeholder="e.g. Abebe Electronics"
                    value={businessName}
                    onChangeText={setBName}
                  />
                  <View style={{ height: spacing.md }} />
                  <Input
                    label="Store Name (Amharic)"
                    placeholder="አበበ ኤሌክትሮኒክስ"
                    value={businessNameAm}
                    onChangeText={setBNameAm}
                  />
                  <View style={{ height: spacing.md }} />
                  <Input
                    label="Description (optional)"
                    placeholder="Tell buyers about your store…"
                    value={description}
                    onChangeText={setDesc}
                    multiline
                    numberOfLines={3}
                    style={{ height: 90, textAlignVertical: 'top', paddingTop: spacing.md }}
                  />
                </View>

                <Button
                  title={createMut.isPending ? 'Creating Store…' : 'Create My Store 🚀'}
                  onPress={handleSubmit}
                  loading={createMut.isPending}
                  fullWidth
                  size="lg"
                  style={styles.cta}
                />

                <TouchableOpacity onPress={() => setStep('info')} style={styles.backLink}>
                  <Ionicons name="arrow-back" size={14} color={colors.brand} />
                  <Text style={styles.backLinkText}>Back to benefits</Text>
                </TouchableOpacity>
              </>
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}

const makeStyles = (colors: ThemeColors, isDark: boolean) => StyleSheet.create({
  safe:   { flex: 1, backgroundColor: colors.surface },
  flex:   { flex: 1 },
  scroll: { flexGrow: 1 },

  hero:        { backgroundColor: colors.heroBg, paddingBottom: spacing['4xl'] + spacing.xl, alignItems: 'center', paddingHorizontal: spacing.lg, overflow: 'hidden', borderBottomWidth: isDark ? 1 : 0, borderBottomColor: colors.heroBorder },
  heroDeco1:   { position: 'absolute', width: 200, height: 200, borderRadius: 100, backgroundColor: colors.heroOverlay, top: -60, right: -60 },
  heroDeco2:   { position: 'absolute', width: 150, height: 150, borderRadius: 75, backgroundColor: colors.heroOverlay, bottom: -40, left: -40 },
  backBtn:     { alignSelf: 'flex-start', padding: spacing.sm, marginBottom: spacing.lg, backgroundColor: 'rgba(255,255,255,0.15)', borderRadius: radius.full, marginTop: spacing.xl },
  heroIconWrap:{ width: 80, height: 80, borderRadius: radius.full, backgroundColor: 'rgba(255,255,255,0.18)', alignItems: 'center', justifyContent: 'center', marginBottom: spacing.md, borderWidth: 2, borderColor: 'rgba(255,255,255,0.3)' },
  heroEmoji:   { fontSize: 40 },
  heroTitle:   { fontSize: fontSize['2xl'], fontWeight: fontWeight.extrabold, color: colors.white, marginBottom: spacing.sm },
  heroSub:     { fontSize: fontSize.base, color: 'rgba(255,255,255,0.80)', textAlign: 'center' },

  body:          { backgroundColor: colors.card, borderTopLeftRadius: radius['2xl'], borderTopRightRadius: radius['2xl'], marginTop: -spacing['2xl'], flex: 1, padding: spacing['2xl'], borderTopWidth: isDark ? 1 : 0, borderColor: colors.borderSubtle },
  sectionLabel:  { fontSize: fontSize.xl, fontWeight: fontWeight.bold, color: colors.gray900, marginBottom: spacing.lg },

  benefitsCard:  { backgroundColor: colors.brandLight, borderRadius: radius.xl, padding: spacing.lg, gap: spacing.md, marginBottom: spacing.lg, borderWidth: 1, borderColor: colors.brandMid },
  benefitRow:    { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  benefitIcon:   { width: 38, height: 38, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
  benefitText:   { flex: 1, fontSize: fontSize.base, color: colors.gray700, lineHeight: 20 },

  freeBadge:   { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, backgroundColor: colors.brandLight, padding: spacing.md, borderRadius: radius.lg, marginBottom: spacing.lg },
  freeText:    { fontSize: fontSize.sm, color: isDark ? colors.brand : colors.brandDeep, fontWeight: fontWeight.medium },

  cta:         { marginBottom: spacing.md },

  formCard:    { marginBottom: spacing.xl },

  backLink:     { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.xs, marginTop: spacing.sm, padding: spacing.md },
  backLinkText: { fontSize: fontSize.sm, color: colors.brand, fontWeight: fontWeight.medium },
})
