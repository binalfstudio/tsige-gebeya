import React, { useState, useEffect } from 'react'
import {
  View, Text, TouchableOpacity, StyleSheet,
  ScrollView, KeyboardAvoidingView, Platform, Alert, ActivityIndicator,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useNavigation } from '@react-navigation/native'
import { Ionicons } from '@expo/vector-icons'
import { useMySellerProfile, useUpdateSellerProfile } from '@/hooks/useSellers'
import { Button } from '@/components/ui/Button'
import { Input }  from '@/components/ui/Input'
import { spacing, radius, fontSize, fontWeight, shadow, type ThemeColors } from '@/components/ui/theme'
import { useTheme, useThemedStyles } from '@/theme/ThemeContext'
import { getApiError } from '@/lib/api'

export function StoreSettingsScreen() {
  const nav = useNavigation()
  const { colors } = useTheme()
  const styles = useThemedStyles(makeStyles)
  const { data: seller, isLoading } = useMySellerProfile()
  const updateMut = useUpdateSellerProfile()

  const [businessName,   setBName]   = useState('')
  const [businessNameAm, setBNameAm] = useState('')
  const [description,    setDesc]    = useState('')
  const [descriptionAm,  setDescAm]  = useState('')

  useEffect(() => {
    if (seller) {
      setBName(seller.businessName ?? '')
      setBNameAm(seller.businessNameAm ?? '')
      setDesc(seller.description ?? '')
      setDescAm(seller.descriptionAm ?? '')
    }
  }, [seller])

  function handleSave() {
    if (!businessName.trim()) {
      Alert.alert('Required', 'Store name in English is required.')
      return
    }
    updateMut.mutate(
      {
        businessName:   businessName.trim(),
        businessNameAm: businessNameAm.trim() || undefined,
        description:    description.trim()    || undefined,
        descriptionAm:  descriptionAm.trim()  || undefined,
      },
      {
        onSuccess: () => Alert.alert('✅ Saved', 'Store profile updated.', [
          { text: 'OK', onPress: () => nav.goBack() },
        ]),
        onError: (err) => Alert.alert('Error', getApiError(err).message),
      },
    )
  }

  if (isLoading) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <View style={styles.greenHeader}>
          <View style={styles.heroDeco} />
          <TouchableOpacity style={styles.backBtn} onPress={() => nav.goBack()}>
            <Ionicons name="arrow-back" size={22} color={colors.white} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Store Settings</Text>
          <View style={{ width: 38 }} />
        </View>
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.brand} />
        </View>
      </SafeAreaView>
    )
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      {/* Green header */}
      <View style={styles.greenHeader}>
        <View style={styles.heroDeco} />
        <View style={styles.headerRow}>
          <TouchableOpacity style={styles.backBtn} onPress={() => nav.goBack()}>
            <Ionicons name="arrow-back" size={22} color={colors.white} />
          </TouchableOpacity>
          <View style={styles.headerCenter}>
            <Text style={styles.headerTitle}>Store Settings</Text>
            <Text style={styles.headerSub}>Manage your seller profile</Text>
          </View>
          <View style={{ width: 38 }} />
        </View>
      </View>

      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          contentContainerStyle={styles.container}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Store branding banner */}
          <View style={styles.brandBanner}>
            <View style={styles.storeIconWrap}>
              <Ionicons name="storefront-outline" size={32} color={colors.brand} />
            </View>
            <View style={styles.brandInfo}>
              <Text style={styles.brandName} numberOfLines={1}>
                {businessName || 'Your Store Name'}
              </Text>
              <Text style={styles.brandHint}>
                {seller?.isVerified ? '✅ Verified Seller' : 'Complete your profile to build trust'}
              </Text>
            </View>
          </View>

          {/* Store Name card */}
          <View style={styles.card}>
            <View style={styles.sectionHeader}>
              <View style={styles.sectionIconWrap}>
                <Ionicons name="business-outline" size={16} color={colors.brand} />
              </View>
              <Text style={styles.sectionLabel}>Store Name</Text>
            </View>
            <Input
              label="English Name"
              placeholder="e.g. Abebe Electronics"
              value={businessName}
              onChangeText={setBName}
            />
            <Input
              label="Amharic Name (ስም)"
              placeholder="አበበ ኤሌክትሮኒክስ"
              value={businessNameAm}
              onChangeText={setBNameAm}
            />
          </View>

          {/* Description card */}
          <View style={styles.card}>
            <View style={styles.sectionHeader}>
              <View style={styles.sectionIconWrap}>
                <Ionicons name="document-text-outline" size={16} color={colors.brand} />
              </View>
              <Text style={styles.sectionLabel}>Description</Text>
            </View>
            <Input
              label="Description (English)"
              placeholder="Tell buyers about your store…"
              value={description}
              onChangeText={setDesc}
              multiline
              numberOfLines={4}
              style={styles.multiline}
            />
            <Input
              label="Description (Amharic — መግለጫ)"
              placeholder="ስለ መደብርዎ ይንገሩ…"
              value={descriptionAm}
              onChangeText={setDescAm}
              multiline
              numberOfLines={4}
              style={styles.multiline}
            />
          </View>

          {/* Tips card */}
          <View style={styles.tipsCard}>
            <View style={styles.tipHeader}>
              <Ionicons name="bulb-outline" size={16} color={colors.accent} />
              <Text style={styles.tipTitle}>Tips for a great store profile</Text>
            </View>
            <Text style={styles.tipText}>• Use a clear, professional store name</Text>
            <Text style={styles.tipText}>• Write a detailed description to build buyer trust</Text>
            <Text style={styles.tipText}>• Adding Amharic content reaches more local buyers</Text>
          </View>

          <Button
            title={updateMut.isPending ? 'Saving…' : 'Save Store Settings'}
            onPress={handleSave}
            loading={updateMut.isPending}
            fullWidth
            style={styles.saveBtn}
          />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}

const makeStyles = (colors: ThemeColors, isDark: boolean) => StyleSheet.create({
  safe:   { flex: 1, backgroundColor: colors.surface },
  flex:   { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },

  // Header
  greenHeader: {
    backgroundColor: colors.heroBg,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.xl,
    overflow: 'hidden',
    borderBottomWidth: isDark ? 1 : 0,
    borderBottomColor: colors.heroBorder,
  },
  heroDeco: {
    position: 'absolute', width: 200, height: 200, borderRadius: 100,
    backgroundColor: colors.heroOverlay, top: -80, right: -60,
  },
  headerRow:   { flexDirection: 'row', alignItems: 'center' },
  backBtn:     { width: 38, height: 38, alignItems: 'center', justifyContent: 'center' },
  headerCenter:{ flex: 1, alignItems: 'center' },
  headerTitle: { fontSize: fontSize.lg, fontWeight: fontWeight.bold, color: colors.white },
  headerSub:   { fontSize: fontSize.xs, color: 'rgba(255,255,255,0.75)', marginTop: 2 },

  // Container
  container: { padding: spacing.md, gap: spacing.md, paddingBottom: spacing['4xl'] },

  // Brand banner
  brandBanner: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.md,
    backgroundColor: colors.card, borderRadius: radius.xl,
    padding: spacing.md, marginTop: -spacing.lg,
    borderWidth: isDark ? 1 : 0, borderColor: colors.borderSubtle, ...shadow.md,
  },
  storeIconWrap: {
    width: 56, height: 56, borderRadius: radius.lg,
    backgroundColor: colors.brandLight, alignItems: 'center', justifyContent: 'center',
  },
  brandInfo:  { flex: 1 },
  brandName:  { fontSize: fontSize.base, fontWeight: fontWeight.bold, color: colors.gray900 },
  brandHint:  { fontSize: fontSize.xs, color: colors.gray500, marginTop: 3 },

  // Card
  card: {
    backgroundColor: colors.card, borderRadius: radius.xl,
    padding: spacing.md, gap: spacing.md,
    borderWidth: isDark ? 1 : 0, borderColor: colors.borderSubtle, ...shadow.sm,
  },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.xs },
  sectionIconWrap: {
    width: 28, height: 28, borderRadius: radius.md,
    backgroundColor: colors.brandLight, alignItems: 'center', justifyContent: 'center',
  },
  sectionLabel: { fontSize: fontSize.sm, fontWeight: fontWeight.bold, color: colors.gray900 },
  multiline:    { height: 90, textAlignVertical: 'top', paddingTop: spacing.sm },

  // Tips card
  tipsCard: {
    backgroundColor: colors.accentLight, borderRadius: radius.xl,
    padding: spacing.md, borderWidth: 1, borderColor: isDark ? colors.goldDark : '#fde68a', gap: spacing.xs,
  },
  tipHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.xs },
  tipTitle:  { fontSize: fontSize.sm, fontWeight: fontWeight.bold, color: isDark ? colors.gold : '#92400e' },
  tipText:   { fontSize: fontSize.xs, color: isDark ? colors.gray700 : '#78350f', lineHeight: 18 },

  saveBtn: { marginTop: spacing.sm },
})
