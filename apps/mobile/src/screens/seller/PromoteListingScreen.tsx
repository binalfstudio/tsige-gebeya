import React, { useState } from 'react'
import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet,
  ActivityIndicator, Alert,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'
import {
  usePromotionPackages,
  useMyPromotions,
  usePromoteListing,
  useCancelPromotion,
  type PromotionPackage,
} from '@/hooks/usePromotions'
import { Button } from '@/components/ui/Button'
import { spacing, radius, fontSize, fontWeight, shadow, type ThemeColors } from '@/components/ui/theme'
import { useTheme, useThemedStyles } from '@/theme/ThemeContext'
import { formatPrice, formatDate } from '@/lib/utils'
import { getApiError } from '@/lib/api'
import type { RootStackProps } from '@/navigation/types'

function getTypeBadges(colors: ThemeColors): Record<string, { label: string; color: string; bg: string; icon: keyof typeof Ionicons.glyphMap }> {
  return {
    FEATURED:    { label: 'Featured',    color: colors.accentDark, bg: colors.accentLight, icon: 'star' },
    TOP_LISTING: { label: 'Top Listing', color: colors.brand,      bg: colors.brandLight,  icon: 'rocket' },
    URGENT:      { label: 'Urgent',      color: colors.red500,     bg: colors.red50,       icon: 'flash' },
    SPONSORED:   { label: 'Sponsored',   color: colors.blue700,    bg: colors.blue50,      icon: 'megaphone' },
  }
}

export function PromoteListingScreen({ navigation, route }: RootStackProps<'PromoteListing'>) {
  const { listingId, listingTitle } = route.params
  const { colors } = useTheme()
  const styles = useThemedStyles(makeStyles)
  const { data: packages, isLoading: loadingPkgs } = usePromotionPackages()
  const { data: myPromotions } = useMyPromotions()
  const promoteMut = usePromoteListing()
  const cancelMut  = useCancelPromotion()

  const [selectedPkgId, setSelectedPkgId] = useState<string | null>(null)

  const activePromosForListing = (myPromotions ?? []).filter(
    (p) => p.listingId === listingId && p.status === 'ACTIVE',
  )

  const selectedPkg: PromotionPackage | undefined =
    packages?.find((p) => p.id === selectedPkgId) ?? packages?.[0]

  async function handleBoost() {
    if (!selectedPkg) return
    Alert.alert(
      'Activate Promotion',
      `Boost "${listingTitle}" with ${selectedPkg.name} for ${formatPrice(selectedPkg.price)}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Activate Now',
          onPress: async () => {
            try {
              const promo = await promoteMut.mutateAsync({
                listingId,
                packageId: selectedPkg.id,
              })
              Alert.alert(
                'Listing Boosted! 🚀',
                `Your listing is now promoted until ${formatDate(promo.expiresAt)}.`,
                [{ text: 'Done', onPress: () => navigation.goBack() }],
              )
            } catch (err) {
              Alert.alert('Promotion Failed', getApiError(err).message)
            }
          },
        },
      ],
    )
  }

  function confirmCancelPromo(promoId: string) {
    Alert.alert(
      'Cancel Promotion',
      'Are you sure you want to stop this active promotion?',
      [
        { text: 'Keep Active', style: 'cancel' },
        {
          text: 'Stop Promotion',
          style: 'destructive',
          onPress: async () => {
            try {
              await cancelMut.mutateAsync(promoId)
              Alert.alert('Cancelled', 'Promotion stopped.')
            } catch (err) {
              Alert.alert('Error', getApiError(err).message)
            }
          },
        },
      ],
    )
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={22} color={colors.white} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Promote Listing</Text>
        <View style={{ width: 36 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* Target listing banner */}
        <View style={[styles.targetCard, shadow.sm]}>
          <View style={styles.targetIconWrap}>
            <Ionicons name="rocket-outline" size={22} color={colors.brand} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.targetLabel}>Boosting Listing</Text>
            <Text style={styles.targetTitle} numberOfLines={2}>{listingTitle}</Text>
          </View>
        </View>

        {/* Active promotions on this listing */}
        {activePromosForListing.length > 0 && (
          <View style={[styles.activeBox, shadow.sm]}>
            <View style={styles.activeHeader}>
              <Ionicons name="sparkles" size={16} color="#b45309" />
              <Text style={styles.activeTitle}>Currently Promoted</Text>
            </View>
            {activePromosForListing.map((promo) => (
              <View key={promo.id} style={styles.activeRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.activePkgName}>{promo.package.name}</Text>
                  <Text style={styles.activeExpires}>Active until {formatDate(promo.expiresAt)}</Text>
                </View>
                <TouchableOpacity
                  style={styles.cancelPromoBtn}
                  onPress={() => confirmCancelPromo(promo.id)}
                  disabled={cancelMut.isPending}
                >
                  <Text style={styles.cancelPromoText}>Stop</Text>
                </TouchableOpacity>
              </View>
            ))}
          </View>
        )}

        {/* Package picker */}
        <Text style={styles.sectionTitle}>Choose a Boost Package</Text>
        <Text style={styles.sectionSub}>
          Featured ads appear at the top of Home & Search feeds and get up to 5× more views.
        </Text>

        {loadingPkgs ? (
          <ActivityIndicator size="large" color={colors.brand} style={{ marginTop: spacing.xl }} />
        ) : (
          <View style={styles.pkgList}>
            {(packages ?? []).map((pkg) => {
              const isSelected = selectedPkg?.id === pkg.id
              const badgeMap = getTypeBadges(colors)
              const badge = badgeMap[pkg.type] ?? badgeMap.FEATURED
              return (
                <TouchableOpacity
                  key={pkg.id}
                  style={[styles.pkgCard, shadow.sm, isSelected && styles.pkgCardSelected]}
                  onPress={() => setSelectedPkgId(pkg.id)}
                  activeOpacity={0.85}
                >
                  <View style={styles.pkgTopRow}>
                    <View style={[styles.typeBadge, { backgroundColor: badge.bg }]}>
                      <Ionicons name={badge.icon} size={12} color={badge.color} />
                      <Text style={[styles.typeBadgeText, { color: badge.color }]}>
                        {badge.label}
                      </Text>
                    </View>
                    <Text style={styles.pkgPrice}>{formatPrice(pkg.price)}</Text>
                  </View>

                  <Text style={styles.pkgName}>{pkg.name}</Text>
                  {pkg.description && (
                    <Text style={styles.pkgDesc}>{pkg.description}</Text>
                  )}

                  <View style={styles.pkgFooter}>
                    <View style={styles.durationChip}>
                      <Ionicons name="time-outline" size={13} color={colors.gray500} />
                      <Text style={styles.durationText}>{pkg.durationDays} days duration</Text>
                    </View>
                    <View style={[styles.radioOuter, isSelected && styles.radioOuterActive]}>
                      {isSelected && <View style={styles.radioInner} />}
                    </View>
                  </View>
                </TouchableOpacity>
              )
            })}
          </View>
        )}

        <View style={{ marginTop: spacing.xl }}>
          <Button
            title={selectedPkg ? `Boost for ${formatPrice(selectedPkg.price)}` : 'Activate Boost'}
            onPress={() => void handleBoost()}
            loading={promoteMut.isPending}
            disabled={!selectedPkg}
            size="lg"
            fullWidth
          />
        </View>

        <View style={{ height: spacing['4xl'] }} />
      </ScrollView>
    </SafeAreaView>
  )
}

const makeStyles = (colors: ThemeColors, isDark: boolean) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.surface },
  header: {
    backgroundColor: colors.heroBg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    borderBottomWidth: isDark ? 1 : 0,
    borderBottomColor: colors.heroBorder,
  },
  backBtn: {
    width: 36, height: 36, borderRadius: radius.full,
    backgroundColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center', justifyContent: 'center',
  },
  headerTitle: { fontSize: fontSize.lg, fontWeight: fontWeight.bold, color: colors.white },
  scroll: { padding: spacing.md },

  targetCard: {
    backgroundColor: colors.card,
    borderRadius: radius.xl,
    padding: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginBottom: spacing.md,
    borderWidth: isDark ? 1 : 0,
    borderColor: colors.borderSubtle,
  },
  targetIconWrap: {
    width: 44, height: 44, borderRadius: radius.lg,
    backgroundColor: colors.brandLight,
    alignItems: 'center', justifyContent: 'center',
  },
  targetLabel: { fontSize: fontSize.xs, color: colors.gray500, textTransform: 'uppercase', fontWeight: fontWeight.bold },
  targetTitle: { fontSize: fontSize.base, fontWeight: fontWeight.bold, color: colors.gray900, marginTop: 2 },

  activeBox: {
    backgroundColor: colors.accentLight,
    borderColor: isDark ? colors.goldDark : '#FDE68A',
    borderWidth: 1,
    borderRadius: radius.xl,
    padding: spacing.md,
    marginBottom: spacing.lg,
  },
  activeHeader: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: spacing.sm },
  activeTitle: { fontSize: fontSize.sm, fontWeight: fontWeight.bold, color: isDark ? colors.gold : '#92400E' },
  activeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: spacing.xs,
  },
  activePkgName: { fontSize: fontSize.sm, fontWeight: fontWeight.semibold, color: colors.gray900 },
  activeExpires: { fontSize: fontSize.xs, color: colors.gray500, marginTop: 2 },
  cancelPromoBtn: {
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radius.full,
    backgroundColor: colors.red50,
  },
  cancelPromoText: { fontSize: fontSize.xs, fontWeight: fontWeight.bold, color: colors.red500 },

  sectionTitle: { fontSize: fontSize.lg, fontWeight: fontWeight.bold, color: colors.gray900 },
  sectionSub: { fontSize: fontSize.xs, color: colors.gray500, marginTop: 4, marginBottom: spacing.md, lineHeight: 18 },

  pkgList: { gap: spacing.md },
  pkgCard: {
    backgroundColor: colors.card,
    borderRadius: radius.xl,
    padding: spacing.md,
    borderWidth: 2,
    borderColor: isDark ? colors.borderSubtle : 'transparent',
  },
  pkgCardSelected: {
    borderColor: colors.brand,
    backgroundColor: colors.brandLight,
  },
  pkgTopRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.xs },
  typeBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    paddingHorizontal: spacing.sm, paddingVertical: 3, borderRadius: radius.full,
  },
  typeBadgeText: { fontSize: 11, fontWeight: fontWeight.bold },
  pkgPrice: { fontSize: fontSize.lg, fontWeight: fontWeight.extrabold, color: colors.brand },
  pkgName: { fontSize: fontSize.base, fontWeight: fontWeight.bold, color: colors.gray900, marginTop: 2 },
  pkgDesc: { fontSize: fontSize.xs, color: colors.gray500, marginTop: 4, lineHeight: 17 },
  pkgFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: spacing.md },
  durationChip: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  durationText: { fontSize: fontSize.xs, color: colors.gray500, fontWeight: fontWeight.medium },
  radioOuter: {
    width: 20, height: 20, borderRadius: 10,
    borderWidth: 2, borderColor: colors.gray300,
    alignItems: 'center', justifyContent: 'center',
  },
  radioOuterActive: { borderColor: colors.brand },
  radioInner: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.brand },
})
