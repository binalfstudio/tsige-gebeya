import React from 'react'
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'
import { useTranslation } from 'react-i18next'
import { useLanguage } from '@/localization/useLanguage'
import { useMe, useUpdateProfile } from '@/hooks/useAuth'
import { spacing, radius, fontSize, fontWeight, type ThemeColors } from '@/components/ui/theme'
import { useTheme, useThemedStyles } from '@/theme/ThemeContext'
import type { AppLanguage } from '@/localization'

export function LanguageScreen() {
  const { t } = useTranslation()
  const { colors } = useTheme()
  const styles = useThemedStyles(makeStyles)
  const { language, setLanguage } = useLanguage()
  const { data: me } = useMe()
  const update = useUpdateProfile()

  async function choose(lang: AppLanguage) {
    if (lang === language) return
    await setLanguage(lang)
    // Keep the account preference in sync when the user is signed in.
    if (me) update.mutate({ preferredLanguage: lang })
  }

  const options: Array<{ value: AppLanguage; label: string }> = [
    { value: 'en', label: t('language.english') },
    { value: 'am', label: t('language.amharic') },
  ]

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <View style={styles.section}>
        {options.map((opt, i) => (
          <TouchableOpacity
            key={opt.value}
            style={[styles.row, i === options.length - 1 && styles.rowLast]}
            onPress={() => void choose(opt.value)}
            activeOpacity={0.7}
          >
            <Text style={styles.label}>{opt.label}</Text>
            {language === opt.value && (
              <Ionicons name="checkmark-circle" size={22} color={colors.brand} />
            )}
          </TouchableOpacity>
        ))}
      </View>
    </SafeAreaView>
  )
}

const makeStyles = (colors: ThemeColors) => StyleSheet.create({
  safe:    { flex: 1, backgroundColor: colors.gray50 },
  section: { backgroundColor: colors.card, borderRadius: radius.lg, margin: spacing.md, overflow: 'hidden', borderWidth: 1, borderColor: colors.borderSubtle },
  row:     { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: spacing.lg, borderBottomWidth: 1, borderBottomColor: colors.gray100 },
  rowLast: { borderBottomWidth: 0 },
  label:   { fontSize: fontSize.base, color: colors.gray900, fontWeight: fontWeight.medium },
})
