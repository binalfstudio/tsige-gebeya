import React from 'react'
import {
  View, Text, StyleSheet, TouchableOpacity,
  ScrollView, Alert, ActivityIndicator,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useNavigation } from '@react-navigation/native'
import { Ionicons } from '@expo/vector-icons'
import { useTranslation } from 'react-i18next'
import { useMe, useLogout, useIsSeller } from '@/hooks/useAuth'
import { useMySellerProfile } from '@/hooks/useSellers'
import { useUnreadNotificationCount } from '@/hooks/useNotifications'
import { Button } from '@/components/ui/Button'
import { colors, spacing, radius, fontSize, fontWeight } from '@/components/ui/theme'
import type { NativeStackNavigationProp } from '@react-navigation/native-stack'
import type { RootStackParamList } from '@/navigation/types'

type Nav = NativeStackNavigationProp<RootStackParamList>

export function ProfileScreen() {
  const { t }                    = useTranslation()
  const nav                    = useNavigation<Nav>()
  const { data: user, isLoading } = useMe()
  const { data: seller }       = useMySellerProfile()
  const logout                 = useLogout()
  const isSeller               = useIsSeller(user)
  const { data: unreadCount = 0 } = useUnreadNotificationCount()

  function handleLogout() {
    Alert.alert(t('profile.logoutConfirmTitle'), t('profile.logoutConfirmMsg'), [
      { text: t('common.cancel'), style: 'cancel' },
      { text: t('common.logOut'), style: 'destructive', onPress: () => logout.mutate() },
    ])
  }

  if (isLoading) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <ActivityIndicator size="large" color={colors.brand} style={styles.loader} />
      </SafeAreaView>
    )
  }

  // Not logged in
  if (!user) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <View style={styles.guestWrap}>
          <View style={styles.guestIcon}>
            <Ionicons name="person-outline" size={40} color={colors.gray300} />
          </View>
          <Text style={styles.guestTitle}>{t('profile.joinTitle')}</Text>
          <Text style={styles.guestSub}>{t('profile.joinSubtitle')}</Text>
          <Button title={t('common.logIn')} onPress={() => nav.navigate('Auth')} fullWidth style={styles.btn} />
          <Button title={t('common.signUp')} onPress={() => nav.navigate('Auth')} variant="secondary" fullWidth />
        </View>
      </SafeAreaView>
    )
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Avatar + name */}
        <View style={styles.profileHeader}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{user.firstName[0]?.toUpperCase()}</Text>
          </View>
          <View style={styles.profileInfo}>
            <Text style={styles.name}>{user.firstName} {user.lastName}</Text>
            <Text style={styles.email} numberOfLines={1}>{user.email ?? user.phone}</Text>
            <View style={styles.rolesRow}>
              {user.roles.map((role) => (
                <View key={role} style={styles.roleBadge}>
                  <Text style={styles.roleText}>{role}</Text>
                </View>
              ))}
            </View>
          </View>
        </View>

        {/* Seller stats (if seller) */}
        {isSeller && seller && (
          <View style={styles.sellerCard}>
            <Text style={styles.sellerName}>{seller.businessName}</Text>
            <View style={styles.sellerStats}>
              <View style={styles.sellerStat}>
                <Text style={styles.sellerStatVal}>{seller.totalListings}</Text>
                <Text style={styles.sellerStatLabel}>{t('profile.listings')}</Text>
              </View>
              <View style={styles.sellerStatDivider} />
              <View style={styles.sellerStat}>
                <Text style={styles.sellerStatVal}>{seller.totalSales}</Text>
                <Text style={styles.sellerStatLabel}>{t('profile.sales')}</Text>
              </View>
              <View style={styles.sellerStatDivider} />
              <View style={styles.sellerStat}>
                <Text style={styles.sellerStatVal}>{Number(seller.rating).toFixed(1)}</Text>
                <Text style={styles.sellerStatLabel}>{t('profile.rating')}</Text>
              </View>
            </View>
          </View>
        )}

        {/* Menu items */}
        <View style={styles.menuSection}>
          {isSeller ? (
            <>
              <MenuItem icon="bag-handle-outline" label={t('profile.myListings')} onPress={() => nav.navigate('MyListings')} />
              <MenuItem icon="add-circle-outline" label={t('profile.postNewAd')} onPress={() => nav.navigate('CreateListing', {})} />
            </>
          ) : (
            <MenuItem icon="storefront-outline" label={t('profile.startSelling')} onPress={() => nav.navigate('BecomeSeller')} highlight />
          )}
          <MenuItem icon="heart-outline"   label={t('profile.savedListings')}  onPress={() => nav.navigate('Main', { screen: 'FavoritesTab' })} />
          <MenuItem icon="chatbubbles-outline" label={t('profile.messages')}    onPress={() => nav.navigate('Conversations')} />
          <MenuItem icon="notifications-outline" label={t('profile.notifications')} badge={unreadCount} onPress={() => nav.navigate('Notifications')} />
        </View>

        <View style={styles.menuSection}>
          <MenuItem icon="settings-outline"   label={t('profile.accountSettings')} onPress={() => {}} />
          <MenuItem icon="help-circle-outline" label={t('profile.helpSupport')}   onPress={() => {}} />
          <MenuItem icon="shield-outline"      label={t('profile.privacyPolicy')}   onPress={() => {}} />
        </View>

        {/* Language toggle */}
        <View style={styles.menuSection}>
          <MenuItem icon="language-outline" label={t('profile.language')} onPress={() => nav.navigate('Language')} />
        </View>

        {/* Logout */}
        <View style={[styles.menuSection, styles.lastSection]}>
          <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
            <Ionicons name="log-out-outline" size={20} color={colors.red500} />
            <Text style={styles.logoutText}>{t('common.logOut')}</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  )
}

function MenuItem({
  icon, label, onPress, highlight, badge,
}: {
  icon: keyof typeof Ionicons.glyphMap
  label: string
  onPress: () => void
  highlight?: boolean
  badge?: number
}) {
  return (
    <TouchableOpacity style={styles.menuItem} onPress={onPress} activeOpacity={0.7}>
      <View style={[styles.menuIconWrap, highlight && styles.menuIconWrapHighlight]}>
        <Ionicons name={icon} size={18} color={highlight ? colors.brand : colors.gray500} />
      </View>
      <Text style={[styles.menuLabel, highlight && styles.menuLabelHighlight]}>{label}</Text>
      {badge !== undefined && badge > 0 && (
        <View style={styles.menuBadge}>
          <Text style={styles.menuBadgeText}>{badge > 9 ? '9+' : badge}</Text>
        </View>
      )}
      <Ionicons name="chevron-forward" size={16} color={colors.gray300} />
    </TouchableOpacity>
  )
}

const styles = StyleSheet.create({
  safe:              { flex: 1, backgroundColor: colors.gray50 },
  loader:            { marginTop: 60 },
  guestWrap:         { flex: 1, padding: spacing['2xl'], alignItems: 'center', justifyContent: 'center', gap: spacing.md },
  guestIcon:         { width: 80, height: 80, borderRadius: radius.full, backgroundColor: colors.gray100, alignItems: 'center', justifyContent: 'center', marginBottom: spacing.sm },
  guestTitle:        { fontSize: fontSize.xl, fontWeight: fontWeight.bold, color: colors.gray900 },
  guestSub:          { fontSize: fontSize.sm, color: colors.gray400, marginBottom: spacing.sm },
  btn:               {},
  profileHeader:     { flexDirection: 'row', gap: spacing.md, padding: spacing.lg, backgroundColor: colors.white, borderBottomWidth: 1, borderBottomColor: colors.gray100 },
  avatar:            { width: 60, height: 60, borderRadius: radius.full, backgroundColor: colors.brand, alignItems: 'center', justifyContent: 'center' },
  avatarText:        { fontSize: fontSize['2xl'], fontWeight: fontWeight.bold, color: colors.white },
  profileInfo:       { flex: 1, gap: 3 },
  name:              { fontSize: fontSize.lg, fontWeight: fontWeight.bold, color: colors.gray900 },
  email:             { fontSize: fontSize.sm, color: colors.gray500 },
  rolesRow:          { flexDirection: 'row', gap: spacing.xs, marginTop: 3 },
  roleBadge:         { paddingHorizontal: 7, paddingVertical: 2, backgroundColor: colors.brandLight, borderRadius: radius.full },
  roleText:          { fontSize: 10, color: colors.brand, fontWeight: fontWeight.semibold },
  sellerCard:        { margin: spacing.md, backgroundColor: colors.white, borderRadius: radius.lg, padding: spacing.md, borderWidth: 1, borderColor: colors.gray200 },
  sellerName:        { fontSize: fontSize.base, fontWeight: fontWeight.semibold, color: colors.gray900, marginBottom: spacing.sm },
  sellerStats:       { flexDirection: 'row', alignItems: 'center' },
  sellerStat:        { flex: 1, alignItems: 'center' },
  sellerStatDivider: { width: 1, height: 28, backgroundColor: colors.gray200 },
  sellerStatVal:     { fontSize: fontSize.lg, fontWeight: fontWeight.bold, color: colors.gray900 },
  sellerStatLabel:   { fontSize: fontSize.xs, color: colors.gray400 },
  menuSection:       { backgroundColor: colors.white, borderRadius: radius.lg, margin: spacing.md, marginBottom: 0, overflow: 'hidden' },
  lastSection:       { marginBottom: spacing['2xl'] },
  menuItem:          { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.md, borderBottomWidth: 1, borderBottomColor: colors.gray50 },
  menuIconWrap:      { width: 34, height: 34, borderRadius: radius.md, backgroundColor: colors.gray100, alignItems: 'center', justifyContent: 'center' },
  menuIconWrapHighlight: { backgroundColor: colors.brandLight },
  menuLabel:         { flex: 1, fontSize: fontSize.base, color: colors.gray700 },
  menuLabelHighlight:{ color: colors.brand, fontWeight: fontWeight.semibold },
  menuBadge:         { minWidth: 20, height: 20, borderRadius: 10, backgroundColor: colors.brand, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 5 },
  menuBadgeText:     { color: colors.white, fontSize: 10, fontWeight: fontWeight.bold },
  logoutBtn:         { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.md },
  logoutText:        { fontSize: fontSize.base, color: colors.red500, fontWeight: fontWeight.medium },
})
