import React from 'react'
import {
  View, Text, StyleSheet, TouchableOpacity,
  ScrollView, Alert, ActivityIndicator, Image,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useNavigation } from '@react-navigation/native'
import { Ionicons } from '@expo/vector-icons'
import { useTranslation } from 'react-i18next'
import { useMe, useLogout, useIsSeller } from '@/hooks/useAuth'
import { useMySellerProfile } from '@/hooks/useSellers'
import { useUnreadNotificationCount } from '@/hooks/useNotifications'
import { Button } from '@/components/ui/Button'
import { BrandLogo } from '@/components/ui/BrandLogo'
import { spacing, radius, fontSize, fontWeight, shadow, type ThemeColors } from '@/components/ui/theme'
import { useTheme, useThemedStyles, type ThemePreference } from '@/theme/ThemeContext'
import { API_URL } from '@/lib/api'
import type { NativeStackNavigationProp } from '@react-navigation/native-stack'
import type { RootStackParamList } from '@/navigation/types'

type Nav = NativeStackNavigationProp<RootStackParamList>

const BASE_URL = API_URL.replace('/api/v1', '')

/** Resolve relative avatar URLs (stored as /uploads/avatars/...) to full URLs */
function resolveAvatar(url: string | null | undefined): string | null {
  if (!url) return null
  return url.startsWith('http') ? url : `${BASE_URL}${url}`
}

export function ProfileScreen() {
  const { t }                       = useTranslation()
  const nav                         = useNavigation<Nav>()
  const { colors, isDark, preference, setPreference } = useTheme()
  const styles                      = useThemedStyles(makeStyles)
  const { data: user, isLoading }   = useMe()
  const { data: seller }            = useMySellerProfile()
  const logout                      = useLogout()
  const isSeller                    = useIsSeller(user)
  const isAdmin                     = (user?.roles.includes('ADMIN') || user?.roles.includes('SUPER_ADMIN')) ?? false
  const { data: unreadCount = 0 }   = useUnreadNotificationCount()

  function handleLogout() {
    Alert.alert(t('profile.logoutConfirmTitle'), t('profile.logoutConfirmMsg'), [
      { text: t('common.cancel'), style: 'cancel' },
      { text: t('common.logOut'), style: 'destructive', onPress: () => logout.mutate() },
    ])
  }

  const themeSelector = (
    <View style={[styles.themeCard, shadow.sm]}>
      <View style={styles.themeHeader}>
        <View style={[styles.menuIconBox, { backgroundColor: isDark ? '#2B2107' : '#EEF2FF' }]}>
          <Ionicons
            name={isDark ? 'moon' : 'sunny'}
            size={18}
            color={isDark ? colors.gold : '#6366F1'}
          />
        </View>
        <View style={styles.menuTextBox}>
          <Text style={styles.menuLabel}>{t('profile.appearance') || 'Theme'}</Text>
          <Text style={styles.menuSub}>
            {preference === 'black' ? 'Black OLED theme active' : preference === 'light' ? 'Light theme active' : 'Matches phone setting'}
          </Text>
        </View>
      </View>
      <View style={styles.themePills}>
        {([
          { id: 'light',  label: t('profile.themeLight') || 'Light',  icon: 'sunny-outline' },
          { id: 'black',  label: t('profile.themeBlack') || 'Black',  icon: 'moon' },
          { id: 'system', label: t('profile.themeSystem') || 'Auto',  icon: 'phone-portrait-outline' },
        ] as Array<{ id: ThemePreference; label: string; icon: keyof typeof Ionicons.glyphMap }>).map((opt) => {
          const active = preference === opt.id
          return (
            <TouchableOpacity
              key={opt.id}
              style={[styles.themePill, active && styles.themePillActive]}
              onPress={() => setPreference(opt.id)}
              activeOpacity={0.8}
            >
              <Ionicons
                name={opt.icon}
                size={14}
                color={active ? colors.white : colors.gray500}
              />
              <Text style={[styles.themePillText, active && styles.themePillTextActive]}>
                {opt.label}
              </Text>
            </TouchableOpacity>
          )
        })}
      </View>
    </View>
  )

  if (isLoading) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <ActivityIndicator size="large" color={colors.brand} style={styles.loader} />
      </SafeAreaView>
    )
  }

  // ── Guest view ────────────────────────────────────────────────
  if (!user) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ flexGrow: 1 }}>
          <View style={styles.guestHero}>
            <View style={styles.heroDeco1} />
            <View style={styles.heroDeco2} />
            <BrandLogo height={48} variant="badge" style={{ marginBottom: spacing.sm }} />
            <Text style={styles.guestHeroSub}>Buy & sell anything across Ethiopia</Text>
          </View>
          <View style={styles.guestCard}>
            <View style={styles.guestIconWrap}>
              <Ionicons name="person-outline" size={36} color={colors.gray400} />
            </View>
            <Text style={styles.guestTitle}>{t('profile.joinTitle')}</Text>
            <Text style={styles.guestSub}>{t('profile.joinSubtitle')}</Text>
            <Button title={t('common.logIn')} onPress={() => nav.navigate('Auth')} fullWidth size="lg" style={styles.guestBtn} />
            <Button title={t('common.signUp')} onPress={() => nav.navigate('Auth')} variant="secondary" fullWidth size="lg" />
            <View style={{ width: '100%', marginTop: spacing.xl }}>
              {themeSelector}
            </View>
          </View>
        </ScrollView>
      </SafeAreaView>
    )
  }

  const initials = `${user.firstName[0] ?? ''}${user.lastName[0] ?? ''}`.toUpperCase()

  // ── Logged-in view ────────────────────────────────────────────
  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView showsVerticalScrollIndicator={false} bounces>

        {/* ── Hero header ───────────────────────── */}
        <View style={styles.header}>
          <View style={styles.heroDeco1} />
          <View style={styles.heroDeco2} />

          <View style={styles.avatarWrap}>
            <View style={styles.avatar}>
              {resolveAvatar(user.avatarUrl) ? (
                <Image
                  source={{ uri: resolveAvatar(user.avatarUrl)! }}
                  style={styles.avatarImage}
                  resizeMode="cover"
                />
              ) : (
                <Text style={styles.avatarText}>{initials}</Text>
              )}
            </View>
            {isSeller && (
              <View style={styles.verifiedBadge}>
                <Ionicons name="checkmark" size={10} color={colors.white} />
              </View>
            )}
          </View>

          <Text style={styles.name}>{user.firstName} {user.lastName}</Text>
          <Text style={styles.email} numberOfLines={1}>{user.email ?? user.phone}</Text>

          <View style={styles.rolesRow}>
            {user.roles.map((role) => (
              <View key={role} style={[styles.rolePill, role === 'SELLER' && styles.rolePillSeller]}>
                <Text style={styles.rolePillText}>{role}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* ── Seller stats card ─────────────────────── */}
        {isSeller && seller && (
          <View style={[styles.statsCard, shadow.md]}>
            <View style={styles.storeHeader}>
              <View style={styles.storeIconWrap}>
                <Ionicons name="storefront" size={16} color={colors.brand} />
              </View>
              <Text style={styles.storeName} numberOfLines={1}>{seller.businessName}</Text>
            </View>
            <View style={styles.statsRow}>
              <View style={styles.statItem}>
                <View style={styles.statValueRow}>
                  <Ionicons name="layers-outline" size={15} color={colors.brand} />
                  <Text style={styles.statNum}>{seller.totalListings}</Text>
                </View>
                <Text style={styles.statLabel}>{t('profile.listings')}</Text>
              </View>
              <View style={styles.statDivider} />
              <View style={styles.statItem}>
                <View style={styles.statValueRow}>
                  <Ionicons name="bag-check-outline" size={15} color={colors.brand} />
                  <Text style={styles.statNum}>{seller.totalSales}</Text>
                </View>
                <Text style={styles.statLabel}>{t('profile.sales')}</Text>
              </View>
              <View style={styles.statDivider} />
              <View style={styles.statItem}>
                <View style={styles.statValueRow}>
                  <Ionicons name="star" size={15} color={colors.gold} />
                  <Text style={styles.statNum}>{Number(seller.rating).toFixed(1)}</Text>
                </View>
                <Text style={styles.statLabel}>{t('profile.rating')}</Text>
              </View>
            </View>
          </View>
        )}

        {/* ── Theme selector (Black / Light / Auto) ─── */}
        <View style={styles.themeWrap}>
          {themeSelector}
        </View>

        {/* ── Menu: Seller actions ──────────────────── */}
        <View style={[styles.menuCard, shadow.sm]}>
          {isSeller ? (
            <>
              <MenuItem
                icon="receipt"
                color={colors.brand}
                label="Customer Orders (Sales)"
                sub="Manage orders from buyers"
                onPress={() => nav.navigate('Orders', { initialTab: 'seller' })}
                highlight
              />
              <MenuDivider />
              <MenuItem icon="bag-handle" color={colors.brand} label={t('profile.myListings')} onPress={() => nav.navigate('MyListings')} />
              <MenuDivider />
              <MenuItem icon="add-circle" color={colors.brandDark} label={t('profile.postNewAd')} onPress={() => nav.navigate('CreateListing', {})} highlight />
            </>
          ) : (
            <MenuItem
              icon="storefront"
              color={colors.brand}
              label="Become a Seller"
              sub="Start selling on Tsige Gebeya"
              onPress={() => {
                Alert.alert(
                  'Seller Account Required',
                  'To post listings you need a Seller account.\n\nWould you like to set one up?',
                  [
                    { text: 'Not Now', style: 'cancel' },
                    { text: 'Become a Seller', onPress: () => nav.navigate('BecomeSeller') },
                  ],
                )
              }}
              highlight
            />
          )}
        </View>

        {/* ── Menu: Activity ────────────────────────── */}
        <View style={[styles.menuCard, shadow.sm]}>
          <MenuItem
            icon="receipt"
            color={colors.brand}
            label={isSeller ? 'My Purchases (Orders)' : (t('profile.myOrders') || 'My Orders')}
            sub={isSeller ? 'Items you bought' : undefined}
            onPress={() => nav.navigate('Orders', { initialTab: 'buyer' })}
            highlight
          />
          <MenuDivider />
          <MenuItem icon="heart" color={colors.red500} label={t('profile.savedListings')} onPress={() => nav.navigate('Main', { screen: 'FavoritesTab' })} />
          <MenuDivider />
          <MenuItem icon="chatbubbles" color={colors.blue500} label={t('profile.messages')} onPress={() => nav.navigate('Conversations')} />
          <MenuDivider />
          <MenuItem icon="notifications" color={colors.orange} label={t('profile.notifications')} badge={unreadCount} onPress={() => nav.navigate('Notifications')} />
          <MenuDivider />
          <MenuItem
            icon="sparkles"
            color={colors.brand}
            label="AI Shopping Assistant"
            sub="Find & order products with AI help"
            onPress={() => nav.navigate('AIBuyerAssistant')}
            highlight
          />
        </View>

        {/* ── Menu: Settings ───────────────────────── */}
        <View style={[styles.menuCard, shadow.sm]}>
          <MenuItem icon="settings" color={colors.gray500} label={t('profile.accountSettings')} onPress={() => nav.navigate('AccountSettings')} />
          <MenuDivider />
          <MenuItem icon="location" color="#8b5cf6" label={t('profile.myAddresses')} onPress={() => nav.navigate('Addresses')} />
          <MenuDivider />
          <MenuItem icon="key" color={colors.accent} label="Change Password" onPress={() => nav.navigate('ChangePassword')} />
          {isSeller && (
            <>
              <MenuDivider />
              <MenuItem icon="storefront" color={colors.brandDark} label="Store Settings" onPress={() => nav.navigate('StoreSettings')} />
            </>
          )}
          {isSeller && (
            <>
              <MenuDivider />
              <MenuItem icon="sparkles" color="#06b6d4" label="AI Listing Assistant" onPress={() => nav.navigate('AIAssistant')} highlight />
            </>
          )}
          {isAdmin && (
            <>
              <MenuDivider />
              <MenuItem
                icon="shield-checkmark"
                color={colors.brand}
                label="Verify Pending Products"
                sub="Approve or reject seller uploads"
                onPress={() => nav.navigate('AdminPendingListings')}
                highlight
              />
            </>
          )}
        </View>

        {/* ── Menu: Support ─────────────────────────── */}
        <View style={[styles.menuCard, shadow.sm]}>
          <MenuItem icon="language" color="#6366f1" label={t('profile.language')} onPress={() => nav.navigate('Language')} />
          <MenuDivider />
          <MenuItem icon="help-circle" color={colors.gray400} label={t('profile.helpSupport')} onPress={() => {}} />
          <MenuDivider />
          <MenuItem icon="shield-checkmark" color="#10b981" label={t('profile.privacyPolicy')} onPress={() => {}} />
        </View>

        {/* ── Logout ───────────────────────────────── */}
        <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout} activeOpacity={0.8}>
          <Ionicons name="log-out-outline" size={20} color={colors.red500} />
          <Text style={styles.logoutText}>{t('common.logOut')}</Text>
        </TouchableOpacity>

        <View style={{ height: spacing['4xl'] }} />
      </ScrollView>
    </SafeAreaView>
  )
}

// ── Sub-components ────────────────────────────────────────────────

function MenuDivider() {
  const { colors } = useTheme()
  return <View style={{ height: 1, backgroundColor: colors.gray100, marginLeft: 60 }} />
}

function MenuItem({
  icon, color, label, sub, onPress, highlight, badge,
}: {
  icon: string; color: string; label: string; sub?: string
  onPress: () => void; highlight?: boolean; badge?: number
}) {
  const { colors } = useTheme()
  const styles = useThemedStyles(makeStyles)
  return (
    <TouchableOpacity style={styles.menuItem} onPress={onPress} activeOpacity={0.7}>
      <View style={[styles.menuIconBox, { backgroundColor: color + '18' }]}>
        <Ionicons name={icon as any} size={18} color={color} />
      </View>
      <View style={styles.menuTextBox}>
        <Text style={[styles.menuLabel, highlight && styles.menuLabelHighlight]}>{label}</Text>
        {sub ? <Text style={styles.menuSub}>{sub}</Text> : null}
      </View>
      {badge && badge > 0 ? (
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{badge > 99 ? '99+' : badge}</Text>
        </View>
      ) : (
        <Ionicons name="chevron-forward" size={16} color={colors.gray300} />
      )}
    </TouchableOpacity>
  )
}

const makeStyles = (colors: ThemeColors, isDark: boolean) => StyleSheet.create({
  safe:   { flex: 1, backgroundColor: colors.surface },
  loader: { flex: 1 },

  // Theme switcher card
  themeWrap: {
    marginHorizontal: spacing.lg,
    marginTop: spacing.md,
  },
  themeCard: {
    backgroundColor: colors.card,
    borderRadius: radius.xl,
    padding: spacing.lg,
    borderWidth: isDark ? 1 : 0,
    borderColor: colors.borderSubtle,
    gap: spacing.md,
  },
  themeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  themePills: {
    flexDirection: 'row',
    backgroundColor: colors.gray100,
    borderRadius: radius.lg,
    padding: 4,
    gap: 4,
  },
  themePill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 8,
    borderRadius: radius.md,
  },
  themePillActive: {
    backgroundColor: colors.brand,
  },
  themePillText: {
    fontSize: fontSize.xs,
    fontWeight: fontWeight.bold,
    color: colors.gray500,
  },
  themePillTextActive: {
    color: colors.white,
  },

  // Guest
  guestHero:      { backgroundColor: colors.heroBg, paddingVertical: spacing['4xl'], alignItems: 'center', overflow: 'hidden', borderBottomWidth: isDark ? 1 : 0, borderBottomColor: colors.heroBorder },
  guestHeroSub:   { fontSize: fontSize.sm, color: 'rgba(255,255,255,0.80)', marginTop: 4 },
  guestCard:      { backgroundColor: colors.card, borderTopLeftRadius: radius['2xl'], borderTopRightRadius: radius['2xl'], marginTop: -spacing['2xl'], flex: 1, padding: spacing['2xl'], alignItems: 'center', borderTopWidth: isDark ? 1 : 0, borderColor: colors.borderSubtle },
  guestIconWrap:  { width: 72, height: 72, borderRadius: radius.full, backgroundColor: colors.gray100, alignItems: 'center', justifyContent: 'center', marginBottom: spacing.md },
  guestTitle:     { fontSize: fontSize.xl, fontWeight: fontWeight.bold, color: colors.gray900, marginBottom: spacing.sm },
  guestSub:       { fontSize: fontSize.base, color: colors.gray500, textAlign: 'center', marginBottom: spacing['2xl'] },
  guestBtn:       { marginBottom: spacing.md },

  // Header
  header:        { backgroundColor: colors.heroBg, paddingBottom: spacing['4xl'], paddingTop: spacing.lg, alignItems: 'center', paddingHorizontal: spacing.lg, overflow: 'hidden', borderBottomWidth: isDark ? 1 : 0, borderBottomColor: colors.heroBorder },
  heroDeco1:     { position: 'absolute', width: 200, height: 200, borderRadius: 100, backgroundColor: colors.heroOverlay, top: -60, right: -60 },
  heroDeco2:     { position: 'absolute', width: 150, height: 150, borderRadius: 75, backgroundColor: colors.heroOverlay, bottom: -40, left: -40 },
  avatarWrap:    { position: 'relative', marginBottom: spacing.md },
  avatar:        { width: 84, height: 84, borderRadius: radius.full, backgroundColor: 'rgba(255,255,255,0.22)', alignItems: 'center', justifyContent: 'center', borderWidth: 3, borderColor: 'rgba(255,255,255,0.4)', overflow: 'hidden' },
  avatarImage:   { width: 84, height: 84, borderRadius: radius.full },
  avatarText:    { fontSize: fontSize['2xl'], fontWeight: fontWeight.extrabold, color: colors.white },
  verifiedBadge: { position: 'absolute', bottom: 2, right: 2, width: 22, height: 22, borderRadius: radius.full, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: colors.white },
  name:          { fontSize: fontSize.xl, fontWeight: fontWeight.bold, color: colors.white, marginBottom: 4 },
  email:         { fontSize: fontSize.sm, color: 'rgba(255,255,255,0.75)', marginBottom: spacing.sm },
  rolesRow:      { flexDirection: 'row', gap: spacing.sm },
  rolePill:      { backgroundColor: 'rgba(255,255,255,0.18)', paddingHorizontal: spacing.md, paddingVertical: 4, borderRadius: radius.full },
  rolePillSeller:{ backgroundColor: colors.accent },
  rolePillText:  { fontSize: fontSize.xs, fontWeight: fontWeight.bold, color: colors.white, letterSpacing: 0.5 },

  // Stats
  statsCard:    { backgroundColor: colors.card, marginHorizontal: spacing.lg, marginTop: -spacing.xl, borderRadius: radius.xl, padding: spacing.lg, borderWidth: 1, borderColor: colors.borderSubtle },
  storeHeader:  { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.xs, marginBottom: spacing.md },
  storeIconWrap:{ width: 28, height: 28, borderRadius: radius.md, backgroundColor: colors.brandLight, alignItems: 'center', justifyContent: 'center' },
  storeName:    { fontSize: fontSize.base, fontWeight: fontWeight.bold, color: colors.gray900, flexShrink: 1 },
  statsRow:     { flexDirection: 'row', alignItems: 'center' },
  statItem:     { flex: 1, alignItems: 'center' },
  statValueRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  statNum:      { fontSize: fontSize.lg, fontWeight: fontWeight.extrabold, color: colors.gray900 },
  statLabel:    { fontSize: fontSize.xs, color: colors.gray500, marginTop: 2 },
  statDivider:  { width: 1, height: 32, backgroundColor: colors.gray200 },

  // Menu
  menuCard:      { backgroundColor: colors.card, marginHorizontal: spacing.lg, marginTop: spacing.md, borderRadius: radius.xl, overflow: 'hidden', borderWidth: 1, borderColor: colors.borderSubtle },
  menuItem:      { flexDirection: 'row', alignItems: 'center', paddingHorizontal: spacing.lg, paddingVertical: spacing.md + 2, minHeight: 58 },
  menuIconBox:   { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center', marginRight: spacing.md },
  menuTextBox:   { flex: 1 },
  menuLabel:     { fontSize: fontSize.base, color: colors.gray900, fontWeight: fontWeight.medium },
  menuLabelHighlight: { color: colors.brand, fontWeight: fontWeight.semibold },
  menuSub:       { fontSize: fontSize.xs, color: colors.gray500, marginTop: 2 },
  badge:         { backgroundColor: colors.red500, minWidth: 20, height: 20, borderRadius: radius.full, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 5 },
  badgeText:     { fontSize: 10, fontWeight: fontWeight.bold, color: colors.white },

  // Logout
  logoutBtn:   { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.sm, margin: spacing.lg, marginTop: spacing.md, padding: spacing.lg, backgroundColor: colors.red50, borderRadius: radius.xl },
  logoutText:  { fontSize: fontSize.base, fontWeight: fontWeight.semibold, color: colors.red500 },
})
