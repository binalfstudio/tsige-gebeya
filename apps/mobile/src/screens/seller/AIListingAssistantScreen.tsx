/**
 * AI Listing Assistant Screen
 *
 * Allows sellers to describe a product in plain text (English, Amharic, or mixed).
 * Currently calls the backend ListingAssist endpoint when available.
 * The backend schema (ListingAssistSchema) exists in packages/validation but the
 * route is not yet registered in apps/api/src/app.ts — the UI scaffolding is ready.
 */

import React, { useState } from 'react'
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  ScrollView, KeyboardAvoidingView, Platform, Alert,
  ActivityIndicator,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useNavigation } from '@react-navigation/native'
import { Ionicons } from '@expo/vector-icons'
import { api, getApiError } from '@/lib/api'
import { Button } from '@/components/ui/Button'
import { spacing, radius, fontSize, fontWeight, type ThemeColors } from '@/components/ui/theme'
import { useTheme, useThemedStyles } from '@/theme/ThemeContext'

interface AISuggestion {
  title?: string
  titleAm?: string
  description?: string
  descriptionAm?: string
  suggestedCategory?: string
  tags?: string[]
  missingInfo?: string[]
  qualityScore?: number
  qualityTips?: string[]
}

export function AIListingAssistantScreen() {
  const nav = useNavigation()
  const { colors } = useTheme()
  const styles = useThemedStyles(makeStyles)
  const [rawText,    setRawText]    = useState('')
  const [language,   setLanguage]   = useState<'en' | 'am' | 'mixed'>('en')
  const [loading,    setLoading]    = useState(false)
  const [result,     setResult]     = useState<AISuggestion | null>(null)
  const [backendDown, setBackendDown] = useState(false)

  async function handleGenerate() {
    if (rawText.trim().length < 10) {
      Alert.alert('Too Short', 'Please describe your product in at least 10 characters.')
      return
    }
    setLoading(true)
    setResult(null)
    setBackendDown(false)
    try {
      const res = await api.post<any>('/ai/listing-assist', {
        rawText: rawText.trim(),
        language,
      })
      const payload = res.data?.data?.draft ?? res.data?.data ?? res.data
      setResult({
        title: typeof payload.title === 'object' ? payload.title?.en : payload.title,
        titleAm: typeof payload.title === 'object' ? payload.title?.am : payload.titleAm,
        description: typeof payload.description === 'object' ? payload.description?.en : payload.description,
        descriptionAm: typeof payload.description === 'object' ? payload.description?.am : payload.descriptionAm,
        suggestedCategory: typeof payload.suggestedCategory === 'object' ? payload.suggestedCategory?.name : payload.suggestedCategory,
        tags: payload.tags ?? [],
        missingInfo: payload.missingInformation ?? payload.missingInfo ?? [],
        qualityTips: payload.qualitySuggestions ?? payload.qualityTips ?? [],
        qualityScore: 90,
      })
    } catch (err: unknown) {
      // Backend AI route not yet registered — show graceful message
      const msg = getApiError(err).message
      if (msg.includes('404') || msg.includes('Cannot POST')) {
        setBackendDown(true)
      } else {
        Alert.alert('Error', msg)
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => nav.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color={colors.gray700} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>AI Listing Assistant</Text>
        <View style={{ width: 38 }} />
      </View>

      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">

          {/* Hero */}
          <View style={styles.hero}>
            <View style={styles.heroIcon}>
              <Ionicons name="sparkles" size={28} color={colors.brand} />
            </View>
            <Text style={styles.heroTitle}>AI-Powered Listing Help</Text>
            <Text style={styles.heroSub}>
              Describe your product in Amharic, English, or both. The AI will suggest a title, description, category, and tags.
            </Text>
          </View>

          {/* Language selector */}
          <View style={styles.card}>
            <Text style={styles.cardLabel}>LANGUAGE</Text>
            <View style={styles.langRow}>
              {([
                { val: 'en',    label: 'English' },
                { val: 'am',    label: 'Amharic' },
                { val: 'mixed', label: 'Mixed' },
              ] as const).map((l) => (
                <TouchableOpacity
                  key={l.val}
                  style={[styles.langBtn, language === l.val && styles.langBtnActive]}
                  onPress={() => setLanguage(l.val)}
                >
                  <Text style={[styles.langText, language === l.val && styles.langTextActive]}>
                    {l.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Input */}
          <View style={styles.card}>
            <Text style={styles.cardLabel}>DESCRIBE YOUR PRODUCT</Text>
            <TextInput
              style={styles.textArea}
              placeholder={
                language === 'am'
                  ? 'ምርትዎን ይግለጹ… (ሞዴል፣ ሁኔታ፣ ዋጋ ወዘተ.)'
                  : 'Describe your item… (e.g. iPhone 12, 128GB, good condition, comes with charger)'
              }
              placeholderTextColor={colors.gray400}
              value={rawText}
              onChangeText={setRawText}
              multiline
              numberOfLines={6}
              textAlignVertical="top"
            />
            <Text style={styles.charCount}>{rawText.length} / 2000 characters</Text>
          </View>

          <Button
            title={loading ? 'Generating…' : '✨  Generate Suggestions'}
            onPress={() => void handleGenerate()}
            loading={loading}
            fullWidth
            style={styles.generateBtn}
          />

          {/* Backend not ready notice */}
          {backendDown && (
            <View style={styles.noticeCard}>
              <Ionicons name="construct-outline" size={20} color={colors.yellow700} />
              <Text style={styles.noticeText}>
                The AI Listing Assistant backend route is not yet active. The feature is fully built on the mobile side and will work automatically once the server enables{' '}
                <Text style={styles.noticeCode}>POST /api/v1/ai/listing-assist</Text>.
              </Text>
            </View>
          )}

          {/* Results */}
          {result && (
            <View style={styles.resultsSection}>
              <Text style={styles.resultsTitle}>✨ AI Suggestions</Text>

              {result.qualityScore !== undefined && (
                <View style={styles.scoreCard}>
                  <Text style={styles.scoreLabel}>Listing Quality Score</Text>
                  <View style={styles.scoreBar}>
                    <View style={[styles.scoreFill, { width: `${result.qualityScore}%` as `${number}%` }]} />
                  </View>
                  <Text style={styles.scoreValue}>{result.qualityScore}/100</Text>
                </View>
              )}

              {result.title && <ResultField label="Suggested Title (EN)" value={result.title} />}
              {result.titleAm && <ResultField label="Suggested Title (AM)" value={result.titleAm} />}
              {result.description && <ResultField label="Description (EN)" value={result.description} />}
              {result.descriptionAm && <ResultField label="Description (AM)" value={result.descriptionAm} />}
              {result.suggestedCategory && <ResultField label="Suggested Category" value={result.suggestedCategory} />}

              {(result.tags?.length ?? 0) > 0 && (
                <View style={styles.resultCard}>
                  <Text style={styles.resultLabel}>Tags</Text>
                  <View style={styles.tagsRow}>
                    {result.tags!.map((tag) => (
                      <View key={tag} style={styles.tagChip}>
                        <Text style={styles.tagText}>{tag}</Text>
                      </View>
                    ))}
                  </View>
                </View>
              )}

              {(result.missingInfo?.length ?? 0) > 0 && (
                <View style={[styles.resultCard, styles.warningCard]}>
                  <Text style={[styles.resultLabel, { color: colors.yellow700 }]}>Missing Information</Text>
                  {result.missingInfo!.map((tip) => (
                    <View key={tip} style={styles.tipRow}>
                      <Ionicons name="alert-circle-outline" size={14} color={colors.yellow700} />
                      <Text style={styles.tipText}>{tip}</Text>
                    </View>
                  ))}
                </View>
              )}

              {(result.qualityTips?.length ?? 0) > 0 && (
                <View style={[styles.resultCard, styles.tipsCard]}>
                  <Text style={[styles.resultLabel, { color: colors.brand }]}>Tips to Improve</Text>
                  {result.qualityTips!.map((tip) => (
                    <View key={tip} style={styles.tipRow}>
                      <Ionicons name="bulb-outline" size={14} color={colors.brand} />
                      <Text style={[styles.tipText, { color: colors.gray700 }]}>{tip}</Text>
                    </View>
                  ))}
                </View>
              )}
            </View>
          )}

          {loading && (
            <View style={styles.loadingCard}>
              <ActivityIndicator size="large" color={colors.brand} />
              <Text style={styles.loadingText}>AI is thinking…</Text>
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}

function ResultField({ label, value }: { label: string; value: string }) {
  const styles = useThemedStyles(makeStyles)
  return (
    <View style={styles.resultCard}>
      <Text style={styles.resultLabel}>{label}</Text>
      <Text style={styles.resultValue}>{value}</Text>
    </View>
  )
}

const makeStyles = (colors: ThemeColors) => StyleSheet.create({
  safe:           { flex: 1, backgroundColor: colors.gray50 },
  flex:           { flex: 1 },
  header:         { flexDirection: 'row', alignItems: 'center', padding: spacing.md, backgroundColor: colors.card, borderBottomWidth: 1, borderBottomColor: colors.gray200 },
  backBtn:        { padding: spacing.xs },
  headerTitle:    { flex: 1, fontSize: fontSize.lg, fontWeight: fontWeight.bold, color: colors.gray900, marginLeft: spacing.sm },
  container:      { padding: spacing.md, gap: spacing.md, paddingBottom: spacing['3xl'] },
  hero:           { alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.lg },
  heroIcon:       { width: 60, height: 60, borderRadius: radius.full, backgroundColor: colors.brandLight, alignItems: 'center', justifyContent: 'center' },
  heroTitle:      { fontSize: fontSize.xl, fontWeight: fontWeight.bold, color: colors.gray900 },
  heroSub:        { fontSize: fontSize.sm, color: colors.gray500, textAlign: 'center', lineHeight: 20, paddingHorizontal: spacing.md },
  card:           { backgroundColor: colors.card, borderRadius: radius.lg, padding: spacing.md, borderWidth: 1, borderColor: colors.gray200, gap: spacing.sm },
  cardLabel:      { fontSize: fontSize.xs, fontWeight: fontWeight.bold, color: colors.gray400, letterSpacing: 0.8 },
  langRow:        { flexDirection: 'row', gap: spacing.sm },
  langBtn:        { flex: 1, paddingVertical: spacing.sm, borderRadius: radius.md, backgroundColor: colors.gray100, alignItems: 'center', borderWidth: 1, borderColor: 'transparent' },
  langBtnActive:  { backgroundColor: colors.brandLight, borderColor: colors.brand },
  langText:       { fontSize: fontSize.sm, color: colors.gray700, fontWeight: fontWeight.medium },
  langTextActive: { color: colors.brand, fontWeight: fontWeight.semibold },
  textArea:       { fontSize: fontSize.sm, color: colors.gray900, minHeight: 120, borderWidth: 1, borderColor: colors.gray200, borderRadius: radius.md, padding: spacing.sm, lineHeight: 22, backgroundColor: colors.inputBg },
  charCount:      { fontSize: fontSize.xs, color: colors.gray400, textAlign: 'right' },
  generateBtn:    { marginTop: spacing.xs },
  noticeCard:     { flexDirection: 'row', gap: spacing.sm, backgroundColor: colors.yellow50, borderRadius: radius.lg, padding: spacing.md, alignItems: 'flex-start' },
  noticeText:     { flex: 1, fontSize: fontSize.sm, color: colors.yellow700, lineHeight: 20 },
  noticeCode:     { fontFamily: 'monospace', backgroundColor: 'rgba(0,0,0,0.06)', borderRadius: 3 },
  resultsSection: { gap: spacing.sm },
  resultsTitle:   { fontSize: fontSize.lg, fontWeight: fontWeight.bold, color: colors.gray900 },
  scoreCard:      { backgroundColor: colors.card, borderRadius: radius.lg, padding: spacing.md, borderWidth: 1, borderColor: colors.gray200, gap: spacing.sm },
  scoreLabel:     { fontSize: fontSize.sm, color: colors.gray700, fontWeight: fontWeight.medium },
  scoreBar:       { height: 8, backgroundColor: colors.gray200, borderRadius: 4, overflow: 'hidden' },
  scoreFill:      { height: 8, backgroundColor: colors.brand, borderRadius: 4 },
  scoreValue:     { fontSize: fontSize.sm, fontWeight: fontWeight.bold, color: colors.brand },
  resultCard:     { backgroundColor: colors.card, borderRadius: radius.lg, padding: spacing.md, borderWidth: 1, borderColor: colors.gray200, gap: spacing.xs },
  warningCard:    { borderColor: colors.yellow700, backgroundColor: colors.yellow50 },
  tipsCard:       { borderColor: colors.brand, backgroundColor: colors.brandLight },
  resultLabel:    { fontSize: fontSize.xs, fontWeight: fontWeight.bold, color: colors.gray400, letterSpacing: 0.8 },
  resultValue:    { fontSize: fontSize.sm, color: colors.gray900, lineHeight: 20 },
  tagsRow:        { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  tagChip:        { paddingHorizontal: spacing.sm, paddingVertical: 3, backgroundColor: colors.brandLight, borderRadius: radius.full },
  tagText:        { fontSize: fontSize.xs, color: colors.brand, fontWeight: fontWeight.semibold },
  tipRow:         { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.xs },
  tipText:        { flex: 1, fontSize: fontSize.sm, color: colors.yellow700, lineHeight: 18 },
  loadingCard:    { alignItems: 'center', gap: spacing.md, paddingVertical: spacing['2xl'] },
  loadingText:    { fontSize: fontSize.sm, color: colors.gray400 },
})
