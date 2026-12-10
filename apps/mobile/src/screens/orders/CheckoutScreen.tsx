import React, { useState, useEffect } from 'react'
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Alert, ActivityIndicator, Image, KeyboardAvoidingView, Platform,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'
import { useAddresses } from '@/hooks/useAddresses'
import { usePlaceOrder } from '@/hooks/useOrders'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { spacing, radius, fontSize, fontWeight, shadow, type ThemeColors } from '@/components/ui/theme'
import { useTheme, useThemedStyles } from '@/theme/ThemeContext'
import { formatPrice } from '@/lib/utils'
import { getApiError, API_URL } from '@/lib/api'
import type { RootStackProps } from '@/navigation/types'

const BASE_URL = API_URL.replace('/api/v1', '')

function resolveImageUri(url?: string): string | null {
  if (!url) return null
  return url.startsWith('http') ? url : `${BASE_URL}${url}`
}

export function CheckoutScreen({ navigation, route }: RootStackProps<'Checkout'>) {
  const { listing } = route.params
  const { colors } = useTheme()
  const styles = useThemedStyles(makeStyles)
  const { data: addresses, isLoading: loadingAddresses } = useAddresses()
  const placeOrderMut = usePlaceOrder()

  const [selectedAddressId, setSelectedAddressId] = useState<string | null>(null)
  const [notes, setNotes] = useState('')

  useEffect(() => {
    if (addresses && addresses.length > 0 && !selectedAddressId) {
      const def = addresses.find((a) => a.isDefault) ?? addresses[0]
      setSelectedAddressId(def.id)
    }
  }, [addresses, selectedAddressId])

  const selectedAddress = addresses?.find((a) => a.id === selectedAddressId)
  const imageUri = resolveImageUri(listing.images?.[0])

  async function handlePlaceOrder() {
    if (!selectedAddressId && addresses && addresses.length > 0) {
      Alert.alert('Address required', 'Please select a delivery address for your order.')
      return
    }

    try {
      const order = await placeOrderMut.mutateAsync({
        listingId: listing.id,
        deliveryAddressId: selectedAddressId ?? undefined,
        notes: notes.trim() || undefined,
      })

      Alert.alert(
        'Order Placed! 🎉',
        'Your order has been submitted successfully. The seller has been notified.',
        [
          {
            text: 'View Order',
            onPress: () => navigation.replace('OrderDetail', { orderId: order.id }),
          },
        ],
      )
    } catch (err) {
      Alert.alert('Checkout Failed', getApiError(err).message)
    }
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      {/* ── Top Header ────────────────────────────────────────── */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={22} color={colors.white} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Review & Checkout</Text>
        <View style={{ width: 36 }} />
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
        >
          {/* ── Item summary card ─────────────────────────────── */}
          <View style={[styles.card, shadow.sm]}>
            <Text style={styles.sectionTitle}>Item Summary</Text>
            <View style={styles.itemRow}>
              {imageUri ? (
                <Image source={{ uri: imageUri }} style={styles.itemImage} />
              ) : (
                <View style={styles.itemPlaceholder}>
                  <Ionicons name="cube-outline" size={28} color={colors.gray400} />
                </View>
              )}
              <View style={styles.itemDetails}>
                <Text style={styles.itemTitle} numberOfLines={2}>
                  {listing.title}
                </Text>
                <Text style={styles.itemPrice}>
                  {formatPrice(listing.price, listing.currency)}
                </Text>
                <View style={styles.inStockBadge}>
                  <Ionicons name="checkmark-circle" size={12} color={colors.brand} />
                  <Text style={styles.inStockText}>Available for order</Text>
                </View>
              </View>
            </View>
          </View>

          {/* ── Delivery address card ─────────────────────────── */}
          <View style={[styles.card, shadow.sm]}>
            <View style={styles.cardHeaderRow}>
              <View style={styles.cardHeaderLeft}>
                <Ionicons name="location-outline" size={20} color={colors.brand} />
                <Text style={styles.sectionTitle}>Delivery Address</Text>
              </View>
              <TouchableOpacity
                onPress={() => navigation.navigate('Addresses')}
                style={styles.manageAddressBtn}
              >
                <Text style={styles.manageAddressText}>
                  {addresses && addresses.length > 0 ? 'Manage' : '+ Add'}
                </Text>
              </TouchableOpacity>
            </View>

            {loadingAddresses ? (
              <ActivityIndicator color={colors.brand} style={{ marginVertical: spacing.md }} />
            ) : !addresses || addresses.length === 0 ? (
              <TouchableOpacity
                style={styles.noAddressBox}
                onPress={() => navigation.navigate('Addresses')}
              >
                <Ionicons name="add-circle-outline" size={28} color={colors.brand} />
                <Text style={styles.noAddressTitle}>Add a delivery address</Text>
                <Text style={styles.noAddressSub}>
                  So the seller knows where to deliver your item
                </Text>
              </TouchableOpacity>
            ) : (
              <View style={styles.addressList}>
                {addresses.map((addr) => {
                  const isSelected = addr.id === selectedAddressId
                  return (
                    <TouchableOpacity
                      key={addr.id}
                      style={[
                        styles.addressOption,
                        isSelected && styles.addressOptionSelected,
                      ]}
                      onPress={() => setSelectedAddressId(addr.id)}
                      activeOpacity={0.7}
                    >
                      <Ionicons
                        name={isSelected ? 'radio-button-on' : 'radio-button-off'}
                        size={20}
                        color={isSelected ? colors.brand : colors.gray400}
                        style={{ marginTop: 2 }}
                      />
                      <View style={{ flex: 1 }}>
                        <View style={styles.addrLabelRow}>
                          <Text style={styles.addrLabel}>{addr.label}</Text>
                          {addr.isDefault && (
                            <View style={styles.defaultPill}>
                              <Text style={styles.defaultPillText}>Default</Text>
                            </View>
                          )}
                        </View>
                        <Text style={styles.addrRecipient}>
                          {addr.recipientName} • {addr.phone}
                        </Text>
                        <Text style={styles.addrDetails}>
                          {addr.addressLine1}
                          {addr.addressLine2 ? `, ${addr.addressLine2}` : ''}
                          {addr.city ? `, ${addr.city}` : ''}
                        </Text>
                      </View>
                    </TouchableOpacity>
                  )
                })}
              </View>
            )}
          </View>

          {/* ── Order Notes ───────────────────────────────────── */}
          <View style={[styles.card, shadow.sm]}>
            <View style={styles.cardHeaderLeft}>
              <Ionicons name="chatbox-ellipses-outline" size={20} color={colors.brand} />
              <Text style={styles.sectionTitle}>Order Notes (Optional)</Text>
            </View>
            <Input
              placeholder="e.g. Please deliver after 5 PM, or specific directions..."
              value={notes}
              onChangeText={setNotes}
              multiline
              numberOfLines={3}
              containerStyle={{ marginTop: spacing.sm }}
            />
          </View>

          {/* ── Price Summary ─────────────────────────────────── */}
          <View style={[styles.card, shadow.sm]}>
            <Text style={styles.sectionTitle}>Payment Summary</Text>
            <View style={styles.priceRow}>
              <Text style={styles.priceLabel}>Item Subtotal</Text>
              <Text style={styles.priceVal}>
                {formatPrice(listing.price, listing.currency)}
              </Text>
            </View>
            <View style={styles.priceRow}>
              <Text style={styles.priceLabel}>Estimated Delivery</Text>
              <Text style={[styles.priceVal, { color: colors.brand }]}>Free / Included</Text>
            </View>
            <View style={styles.divider} />
            <View style={styles.priceRowTotal}>
              <Text style={styles.totalLabel}>Total</Text>
              <Text style={styles.totalVal}>
                {formatPrice(listing.price, listing.currency)}
              </Text>
            </View>

            <View style={styles.guaranteeBox}>
              <Ionicons name="shield-checkmark" size={16} color={colors.brand} />
              <Text style={styles.guaranteeText}>
                Tsige Gebeya Buyer Protection: Pay when your order is delivered or arranged.
              </Text>
            </View>
          </View>

          <View style={{ height: spacing['4xl'] }} />
        </ScrollView>
      </KeyboardAvoidingView>

      {/* ── Bottom Fixed Bar ──────────────────────────────────── */}
      <View style={[styles.bottomBar, shadow.lg]}>
        <View style={styles.bottomTotal}>
          <Text style={styles.bottomTotalLabel}>Total Amount</Text>
          <Text style={styles.bottomTotalVal}>
            {formatPrice(listing.price, listing.currency)}
          </Text>
        </View>
        <View style={{ flex: 1 }}>
          <Button
            title={placeOrderMut.isPending ? 'Placing Order…' : 'Place Order'}
            onPress={handlePlaceOrder}
            loading={placeOrderMut.isPending}
            disabled={!selectedAddress && (addresses?.length ?? 0) > 0}
            fullWidth
          />
        </View>
      </View>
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
  headerTitle: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.bold,
    color: colors.white,
  },
  scroll: {
    padding: spacing.md,
    gap: spacing.md,
  },
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.xl,
    padding: spacing.lg,
    borderWidth: isDark ? 1 : 0,
    borderColor: colors.borderSubtle,
  },
  sectionTitle: {
    fontSize: fontSize.base,
    fontWeight: fontWeight.bold,
    color: colors.gray900,
  },
  itemRow: {
    flexDirection: 'row',
    gap: spacing.md,
    marginTop: spacing.md,
    alignItems: 'center',
  },
  itemImage: {
    width: 72, height: 72, borderRadius: radius.lg,
    backgroundColor: colors.gray100,
  },
  itemPlaceholder: {
    width: 72, height: 72, borderRadius: radius.lg,
    backgroundColor: colors.gray100,
    alignItems: 'center', justifyContent: 'center',
  },
  itemDetails: { flex: 1, gap: 4 },
  itemTitle: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.semibold,
    color: colors.gray900,
    lineHeight: 18,
  },
  itemPrice: {
    fontSize: fontSize.base,
    fontWeight: fontWeight.bold,
    color: colors.brand,
  },
  inStockBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 2,
  },
  inStockText: {
    fontSize: fontSize.xs,
    color: colors.brand,
    fontWeight: fontWeight.medium,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.xs,
  },
  cardHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  manageAddressBtn: {
    paddingVertical: 4,
    paddingHorizontal: spacing.sm,
  },
  manageAddressText: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.bold,
    color: colors.brand,
  },
  noAddressBox: {
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: colors.gray300,
    borderRadius: radius.lg,
    padding: spacing.xl,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    marginTop: spacing.sm,
  },
  noAddressTitle: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.bold,
    color: colors.brand,
  },
  noAddressSub: {
    fontSize: fontSize.xs,
    color: colors.gray500,
    textAlign: 'center',
  },
  addressList: {
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
  addressOption: {
    flexDirection: 'row',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1.5,
    borderColor: colors.gray200,
    backgroundColor: colors.card,
  },
  addressOptionSelected: {
    borderColor: colors.brand,
    backgroundColor: colors.brandLight,
  },
  addrLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  addrLabel: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.bold,
    color: colors.gray900,
  },
  defaultPill: {
    backgroundColor: colors.gray200,
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: radius.full,
  },
  defaultPillText: {
    fontSize: 10,
    fontWeight: fontWeight.bold,
    color: colors.gray700,
  },
  addrRecipient: {
    fontSize: fontSize.xs,
    color: colors.gray700,
    marginTop: 2,
  },
  addrDetails: {
    fontSize: fontSize.xs,
    color: colors.gray500,
    marginTop: 1,
  },
  priceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: spacing.sm,
  },
  priceLabel: {
    fontSize: fontSize.sm,
    color: colors.gray500,
  },
  priceVal: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.semibold,
    color: colors.gray900,
  },
  divider: {
    height: 1,
    backgroundColor: colors.gray200,
    marginVertical: spacing.md,
  },
  priceRowTotal: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  totalLabel: {
    fontSize: fontSize.base,
    fontWeight: fontWeight.bold,
    color: colors.gray900,
  },
  totalVal: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.bold,
    color: colors.brand,
  },
  guaranteeBox: {
    flexDirection: 'row',
    gap: spacing.sm,
    backgroundColor: colors.brandLight,
    padding: spacing.md,
    borderRadius: radius.md,
    marginTop: spacing.lg,
    alignItems: 'center',
  },
  guaranteeText: {
    flex: 1,
    fontSize: fontSize.xs,
    color: isDark ? colors.brand : colors.brandDark,
    lineHeight: 16,
  },
  bottomBar: {
    backgroundColor: colors.card,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.gray200,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.lg,
  },
  bottomTotal: {
    justifyContent: 'center',
  },
  bottomTotalLabel: {
    fontSize: fontSize.xs,
    color: colors.gray500,
  },
  bottomTotalVal: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.bold,
    color: colors.brand,
  },
})
