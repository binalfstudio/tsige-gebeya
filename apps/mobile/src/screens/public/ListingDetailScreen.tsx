import React, { useState } from 'react'
import {
  View, Text, Image, ScrollView, TouchableOpacity,
  StyleSheet, Dimensions, Share, ActivityIndicator, Alert,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'
import { useListing } from '@/hooks/useListings'
import { useFavoriteToggle } from '@/hooks/useFavorites'
import { useMe } from '@/hooks/useAuth'
import { useRelatedListings } from '@/hooks/useSearch'
import { useSellerProfile } from '@/hooks/useSellers'
import { useStartConversation } from '@/hooks/useConversations'
import { api, API_URL, getApiError } from '@/lib/api'
import { ConditionBadge } from '@/components/ui/Badge'
import { ListingCard } from '@/components/listing/ListingCard'
import { spacing, radius, fontSize, fontWeight, shadow, type ThemeColors } from '@/components/ui/theme'
import { useTheme, useThemedStyles } from '@/theme/ThemeContext'
import { formatPrice, timeAgo } from '@/lib/utils'
import type { RootStackProps } from '@/navigation/types'

const { width: SCREEN_WIDTH } = Dimensions.get('window')
const GALLERY_HEIGHT = SCREEN_WIDTH * 0.75
const BASE_URL = API_URL.replace('/api/v1', '')

function resolveImageUri(url: string): string {
  return url.startsWith('http') ? url : BASE_URL + url
}

// ─── Screen ──────────────────────────────────────────────────────────────────

export function ListingDetailScreen({ route, navigation }: RootStackProps<'ListingDetail'>) {
  const { slug }  = route.params
  const { colors } = useTheme()
  const styles = useThemedStyles(makeStyles)
  const { data: me } = useMe()
  const { data: listing, isLoading } = useListing(slug)
  const { data: related }            = useRelatedListings(listing?.id ?? '')
  const { isFavorited, toggleFavorite } = useFavoriteToggle()
  const { data: sellerData }         = useSellerProfile(listing?.sellerId ?? '')
  const startConv                    = useStartConversation()

  const [imgIndex, setImgIndex] = useState(0)

  // ── Loading / not-found states ────────────────────────────────
  if (isLoading) {
    return (
      <View style={styles.loadingWrap}>
        {/* Decorative circles */}
        <View style={styles.decorCircleLg} />
        <View style={styles.decorCircleSm} />
        <ActivityIndicator size="large" color={colors.brand} />
        <Text style={styles.loadingText}>Loading listing…</Text>
      </View>
    )
  }

  if (!listing) {
    return (
      <View style={styles.loadingWrap}>
        <View style={styles.decorCircleLg} />
        <View style={styles.decorCircleSm} />
        <Ionicons name="alert-circle-outline" size={52} color={colors.gray300} />
        <Text style={styles.notFoundText}>Listing not found</Text>
      </View>
    )
  }

  const images = listing.images.length > 0 ? listing.images : []
  const seller = listing.seller?.sellerProfile
  const isFav  = isFavorited(listing.id) || !!listing.isFavorited

  // ── Business logic (unchanged) ────────────────────────────────

  function handleFav() {
    if (!me) { navigation.navigate('Auth'); return }
    if (!listing) return
    toggleFavorite(listing.id)
  }

  async function handleContact() {
    if (!me) { navigation.navigate('Auth'); return }
    if (!listing) return
    const recipientId = sellerData?.userId
    if (!recipientId) {
      Alert.alert('Error', 'Could not find seller contact info. Please try again.')
      return
    }
    startConv.mutate(
      {
        recipientId,
        listingId: listing.id,
        message: `Hi! I'm interested in your listing: ${listing.title}`,
      },
      {
        onSuccess: (conv) => navigation.navigate('Chat', {
          conversationId: conv.id,
          recipientName:  seller?.businessName,
          listingTitle:   listing.title,
        }),
        onError: () => Alert.alert('Error', 'Could not start conversation. Please try again.'),
      },
    )
  }

  async function handleShare() {
    if (!listing) return
    await Share.share({ message: `Check out: ${listing.title} — ${formatPrice(listing.price)} | Tsige Gebeya` })
  }

  function handleBuyNow() {
    if (!me) { navigation.navigate('Auth'); return }
    if (!listing) return
    if (me.id === sellerData?.userId) {
      Alert.alert('Your Listing', 'You cannot purchase your own listing.')
      return
    }
    navigation.navigate('Checkout', {
      listing: {
        id: listing.id,
        title: listing.title,
        price: listing.price,
        currency: listing.currency,
        images: listing.images.map((img) => img.url),
      },
    })
  }

  function handleReport() {
    if (!me) { navigation.navigate('Auth'); return }
    Alert.alert(
      'Report Listing',
      'Why are you reporting this listing?',
      [
        { text: 'Prohibited Item',     onPress: () => submitReport('PROHIBITED_ITEM') },
        { text: 'Spam or Duplicate',   onPress: () => submitReport('SPAM') },
        { text: 'Fraudulent Listing',  onPress: () => submitReport('FRAUDULENT') },
        { text: 'Inappropriate',       onPress: () => submitReport('INAPPROPRIATE_CONTENT') },
        { text: 'Wrong Category',      onPress: () => submitReport('WRONG_CATEGORY') },
        { text: 'Cancel', style: 'cancel' },
      ],
    )
  }

  async function submitReport(reason: string) {
    try {
      await api.post('/reports', { listingId: listing!.id, reason })
      Alert.alert('✅ Reported', 'Thank you for your report. Our moderation team will review it shortly.')
    } catch (err) {
      Alert.alert('Report Failed', getApiError(err).message || 'Could not submit report. Please try again.')
    }
  }

  // ── Render ────────────────────────────────────────────────────

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <ScrollView showsVerticalScrollIndicator={false} bounces>

        {/* ── Image Gallery ───────────────────────────────────── */}
        <View style={styles.gallery}>
          {images.length > 0 ? (
            <>
              <ScrollView
                horizontal
                pagingEnabled
                showsHorizontalScrollIndicator={false}
                onMomentumScrollEnd={(e) => {
                  setImgIndex(Math.round(e.nativeEvent.contentOffset.x / SCREEN_WIDTH))
                }}
              >
                {images.map((img, i) => (
                  <Image
                    key={i}
                    source={{ uri: resolveImageUri(img.url) }}
                    style={styles.mainImage}
                    resizeMode="cover"
                  />
                ))}
              </ScrollView>

              {/* Page indicator dots */}
              {images.length > 1 && (
                <View style={styles.dotsRow}>
                  {images.map((_, i) => (
                    <View key={i} style={[styles.dot, i === imgIndex && styles.dotActive]} />
                  ))}
                </View>
              )}
            </>
          ) : (
            <View style={styles.noImageWrap}>
              {/* Dark placeholder with decorative circles */}
              <View style={styles.noImageCircleLg} />
              <View style={styles.noImageCircleSm} />
              <Ionicons name="image-outline" size={52} color={colors.gray500} />
              <Text style={styles.noImageText}>No Photos</Text>
            </View>
          )}

          {/* Back button — floating white pill top-left */}
          <TouchableOpacity
            style={styles.backBtn}
            onPress={() => navigation.goBack()}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Ionicons name="arrow-back" size={18} color={colors.gray900} />
          </TouchableOpacity>

          {/* Gallery action pills — top-right */}
          <View style={styles.galleryActions}>
            <TouchableOpacity style={styles.galBtn} onPress={() => void handleShare()}>
              <Ionicons name="share-outline" size={19} color={colors.gray700} />
            </TouchableOpacity>
            <TouchableOpacity style={styles.galBtn} onPress={handleFav}>
              <Ionicons
                name={isFav ? 'heart' : 'heart-outline'}
                size={19}
                color={isFav ? colors.red500 : colors.gray700}
              />
            </TouchableOpacity>
            <TouchableOpacity style={styles.galBtn} onPress={handleReport}>
              <Ionicons name="flag-outline" size={19} color={colors.gray700} />
            </TouchableOpacity>
          </View>
        </View>

        {/* ── Content Card (overlaps gallery) ─────────────────── */}
        <View style={styles.card}>

          {/* Price + Negotiable badge */}
          <View style={styles.priceRow}>
            <Text style={styles.price}>{formatPrice(listing.price, listing.currency)}</Text>
            {listing.isNegotiable && (
              <View style={styles.negBadge}>
                <Text style={styles.negText}>Negotiable</Text>
              </View>
            )}
          </View>

          {/* Title */}
          <Text style={styles.title}>{listing.title}</Text>
          {listing.titleAm && <Text style={styles.titleAm}>{listing.titleAm}</Text>}

          {/* Meta chips row */}
          <View style={styles.metaRow}>
            <ConditionBadge condition={listing.condition} />
            <View style={styles.metaChip}>
              <Ionicons name="location-outline" size={12} color={colors.gray500} />
              <Text style={styles.metaText}>{listing.location.name}</Text>
            </View>
            <View style={styles.metaChip}>
              <Ionicons name="eye-outline" size={12} color={colors.gray500} />
              <Text style={styles.metaText}>{listing.views} views</Text>
            </View>
            <View style={styles.metaChip}>
              <Ionicons name="time-outline" size={12} color={colors.gray500} />
              <Text style={styles.metaText}>
                {listing.publishedAt ? timeAgo(listing.publishedAt) : timeAgo(listing.createdAt)}
              </Text>
            </View>
          </View>

          {/* Green divider */}
          <View style={styles.divider} />

          {/* ── Description ──────────────────────────────────── */}
          <View style={styles.sectionHeader}>
            <View style={styles.sectionAccent} />
            <Text style={styles.sectionTitle}>Description</Text>
          </View>
          <Text style={styles.description}>{listing.description}</Text>
          {listing.descriptionAm && (
            <Text style={[styles.description, styles.amharic]}>{listing.descriptionAm}</Text>
          )}

          {/* ── Specifications grid ───────────────────────────── */}
          {listing.attributes.length > 0 && (
            <>
              <View style={styles.divider} />
              <View style={styles.sectionHeader}>
                <View style={styles.sectionAccent} />
                <Text style={styles.sectionTitle}>Specifications</Text>
              </View>
              <View style={styles.specsGrid}>
                {listing.attributes.map((a) => (
                  <View key={a.id} style={styles.specCard}>
                    <View style={styles.specCardAccent} />
                    <View style={styles.specCardBody}>
                      <Text style={styles.specKey}>{a.categoryAttribute.name}</Text>
                      <Text style={styles.specVal}>
                        {a.value}{a.categoryAttribute.unit ? ` ${a.categoryAttribute.unit}` : ''}
                      </Text>
                    </View>
                  </View>
                ))}
              </View>
            </>
          )}

          {/* ── Tags ─────────────────────────────────────────── */}
          {listing.tags.length > 0 && (
            <View style={styles.tagsRow}>
              {listing.tags.map((tag) => (
                <View key={tag} style={styles.tag}>
                  <Text style={styles.tagText}>#{tag}</Text>
                </View>
              ))}
            </View>
          )}

          {/* ── Seller card ───────────────────────────────────── */}
          {seller && (
            <>
              <View style={styles.divider} />
              <View style={styles.sectionHeader}>
                <View style={styles.sectionAccent} />
                <Text style={styles.sectionTitle}>Seller</Text>
              </View>
              <TouchableOpacity
                style={styles.sellerCard}
                onPress={() => navigation.navigate('SellerProfile', { id: seller.id })}
                activeOpacity={0.85}
              >
                {/* Avatar */}
                <View style={styles.sellerAvatar}>
                  {seller.logoUrl ? (
                    <Image source={{ uri: resolveImageUri(seller.logoUrl) }} style={styles.sellerAvatarImg} />
                  ) : (
                    <Text style={styles.sellerAvatarText}>{seller.businessName[0].toUpperCase()}</Text>
                  )}
                </View>

                {/* Info */}
                <View style={styles.sellerInfo}>
                  <View style={styles.sellerNameRow}>
                    <Text style={styles.sellerName}>{seller.businessName}</Text>
                    {seller.isVerified && (
                      <Ionicons name="checkmark-circle" size={15} color={colors.brand} style={{ marginLeft: 4 }} />
                    )}
                  </View>
                  <View style={styles.ratingRow}>
                    <Ionicons name="star" size={12} color={colors.accent} />
                    <Text style={styles.ratingText}>{Number(seller.rating).toFixed(1)} rating</Text>
                  </View>
                </View>

                {/* View Profile CTA */}
                <View style={styles.sellerCta}>
                  <Text style={styles.sellerCtaText}>View Profile</Text>
                  <Ionicons name="arrow-forward" size={13} color={colors.brand} />
                </View>
              </TouchableOpacity>
            </>
          )}

          {/* ── Similar Listings ──────────────────────────────── */}
          {(related?.length ?? 0) > 0 && (
            <>
              <View style={styles.divider} />
              <View style={styles.sectionHeader}>
                <Ionicons name="time-outline" size={15} color={colors.brand} style={{ marginRight: spacing.xs }} />
                <Text style={styles.sectionTitle}>Similar Listings</Text>
              </View>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.relatedScroll}
              >
                {related!.map((item) => (
                  <View key={item.id} style={styles.relatedItem}>
                    <ListingCard
                      listing={item}
                      isFavorited={isFavorited(item.id)}
                      onFavorite={toggleFavorite}
                      compact
                    />
                  </View>
                ))}
              </ScrollView>
            </>
          )}

        </View>
      </ScrollView>

      {/* ── Bottom action bar ──────────────────────────────────── */}
      <View style={styles.bottomBar}>
        <TouchableOpacity style={styles.favBarBtn} onPress={handleFav} activeOpacity={0.8}>
          <Ionicons
            name={isFav ? 'heart' : 'heart-outline'}
            size={22}
            color={isFav ? colors.red500 : colors.gray500}
          />
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.chatBarBtn}
          onPress={() => void handleContact()}
          disabled={startConv.isPending}
          activeOpacity={0.85}
        >
          {startConv.isPending
            ? <ActivityIndicator size="small" color={colors.brand} />
            : <Ionicons name="chatbubble-ellipses-outline" size={20} color={colors.brand} />
          }
          <Text style={styles.chatBarText}>Chat</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.buyBtn}
          onPress={handleBuyNow}
          activeOpacity={0.88}
        >
          <Ionicons name="bag-check-outline" size={20} color={colors.white} />
          <Text style={styles.buyBtnText}>Buy Now</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  )
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const makeStyles = (colors: ThemeColors, isDark: boolean) => StyleSheet.create({

  // ── Layout ────────────────────────────────────────────────────
  safe: {
    flex: 1,
    backgroundColor: colors.surface,
  },

  // ── Loading / not-found ───────────────────────────────────────
  loadingWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
    backgroundColor: colors.surface,
    overflow: 'hidden',
  },
  loadingText: {
    fontSize: fontSize.sm,
    color: colors.gray500,
    fontWeight: fontWeight.medium,
  },
  notFoundText: {
    fontSize: fontSize.base,
    color: colors.gray500,
    fontWeight: fontWeight.medium,
  },
  decorCircleLg: {
    position: 'absolute',
    width: 300,
    height: 300,
    borderRadius: radius.full,
    backgroundColor: colors.brandLight,
    opacity: 0.4,
    top: -80,
    right: -80,
  },
  decorCircleSm: {
    position: 'absolute',
    width: 160,
    height: 160,
    borderRadius: radius.full,
    backgroundColor: colors.brandMid,
    opacity: 0.25,
    bottom: -40,
    left: -40,
  },

  // ── Gallery ───────────────────────────────────────────────────
  gallery: {
    position: 'relative',
    backgroundColor: colors.black,
    height: GALLERY_HEIGHT,
  },
  mainImage: {
    width: SCREEN_WIDTH,
    height: GALLERY_HEIGHT,
  },
  noImageWrap: {
    width: SCREEN_WIDTH,
    height: GALLERY_HEIGHT,
    backgroundColor: '#111316',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    overflow: 'hidden',
  },
  noImageCircleLg: {
    position: 'absolute',
    width: 260,
    height: 260,
    borderRadius: radius.full,
    backgroundColor: colors.brand,
    opacity: 0.07,
    top: -60,
    right: -60,
  },
  noImageCircleSm: {
    position: 'absolute',
    width: 140,
    height: 140,
    borderRadius: radius.full,
    backgroundColor: colors.brand,
    opacity: 0.05,
    bottom: -30,
    left: -30,
  },
  noImageText: {
    fontSize: fontSize.sm,
    color: colors.gray500,
    fontWeight: fontWeight.medium,
    letterSpacing: 0.5,
  },

  // Dots
  dotsRow: {
    position: 'absolute',
    bottom: spacing.md,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: spacing.xs,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: radius.full,
    backgroundColor: 'rgba(255,255,255,0.45)',
  },
  dotActive: {
    width: 18,
    height: 6,
    borderRadius: radius.full,
    backgroundColor: colors.white,
  },

  // Back button
  backBtn: {
    position: 'absolute',
    top: spacing.md,
    left: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: isDark ? 'rgba(17, 19, 22, 0.85)' : 'rgba(255,255,255,0.92)',
    borderRadius: radius.full,
    paddingVertical: spacing.xs + 2,
    paddingHorizontal: spacing.sm + 2,
    ...shadow.sm,
  },

  // Gallery action pills (share / fav / flag)
  galleryActions: {
    position: 'absolute',
    top: spacing.md,
    right: spacing.md,
    flexDirection: 'row',
    gap: spacing.xs,
  },
  galBtn: {
    width: 38,
    height: 38,
    borderRadius: radius.full,
    backgroundColor: isDark ? 'rgba(17, 19, 22, 0.85)' : 'rgba(255,255,255,0.92)',
    alignItems: 'center',
    justifyContent: 'center',
    ...shadow.sm,
  },

  // ── Content card ──────────────────────────────────────────────
  card: {
    marginTop: -24,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    backgroundColor: colors.card,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing['2xl'],
    paddingBottom: spacing['3xl'],
    gap: spacing.sm,
    borderTopWidth: isDark ? 1 : 0,
    borderColor: colors.borderSubtle,
    ...shadow.lg,
  },

  // ── Price row ─────────────────────────────────────────────────
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    flexWrap: 'wrap',
  },
  price: {
    fontSize: fontSize['2xl'],
    fontWeight: fontWeight.extrabold,
    color: colors.text,
    letterSpacing: -0.5,
  },
  negBadge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    backgroundColor: colors.accentLight,
    borderRadius: radius.full,
  },
  negText: {
    fontSize: fontSize.xs,
    fontWeight: fontWeight.semibold,
    color: colors.accentDark,
  },

  // ── Titles ────────────────────────────────────────────────────
  title: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.bold,
    color: colors.gray900,
    lineHeight: 25,
  },
  titleAm: {
    fontSize: fontSize.base,
    color: colors.gray500,
    lineHeight: 22,
    marginTop: -spacing.xs,
  },

  // ── Meta chips ────────────────────────────────────────────────
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
    alignItems: 'center',
    marginTop: spacing.xs,
  },
  metaChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    backgroundColor: colors.gray100,
    borderRadius: radius.full,
  },
  metaText: {
    fontSize: fontSize.xs,
    color: colors.gray500,
    fontWeight: fontWeight.medium,
  },

  // ── Divider ───────────────────────────────────────────────────
  divider: {
    height: 1,
    backgroundColor: colors.gray100,
    marginVertical: spacing.sm,
  },

  // ── Section headers ───────────────────────────────────────────
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  sectionAccent: {
    width: 3,
    height: 16,
    borderRadius: radius.full,
    backgroundColor: colors.brand,
    marginRight: spacing.sm,
  },
  sectionTitle: {
    fontSize: fontSize.base,
    fontWeight: fontWeight.bold,
    color: colors.gray900,
  },

  // ── Description ───────────────────────────────────────────────
  description: {
    fontSize: fontSize.sm,
    color: colors.gray700,
    lineHeight: 22,
  },
  amharic: {
    marginTop: spacing.sm,
    color: colors.gray500,
  },

  // ── Specs grid ────────────────────────────────────────────────
  specsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  specCard: {
    width: '47%',
    flexDirection: 'row',
    backgroundColor: colors.gray50,
    borderRadius: radius.md,
    overflow: 'hidden',
    ...shadow.sm,
  },
  specCardAccent: {
    width: 3,
    backgroundColor: colors.brand,
  },
  specCardBody: {
    flex: 1,
    padding: spacing.sm,
  },
  specKey: {
    fontSize: fontSize.xs,
    color: colors.gray400,
    marginBottom: 2,
    textTransform: 'uppercase',
    letterSpacing: 0.3,
  },
  specVal: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.bold,
    color: colors.gray900,
  },

  // ── Tags ──────────────────────────────────────────────────────
  tagsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
    marginTop: spacing.xs,
  },
  tag: {
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 5,
    backgroundColor: colors.gray100,
    borderRadius: radius.full,
  },
  tagText: {
    fontSize: fontSize.xs,
    color: colors.textSecondary,
    fontWeight: fontWeight.semibold,
  },

  // ── Seller card ───────────────────────────────────────────────
  sellerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.cardElevated,
    borderRadius: radius.xl,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    ...shadow.md,
  },
  sellerAvatar: {
    width: 48,
    height: 48,
    borderRadius: radius.full,
    backgroundColor: colors.brand,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  sellerAvatarImg: {
    width: 48,
    height: 48,
  },
  sellerAvatarText: {
    fontSize: fontSize.xl,
    fontWeight: fontWeight.bold,
    color: colors.white,
  },
  sellerInfo: {
    flex: 1,
    gap: 4,
  },
  sellerNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  sellerName: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.bold,
    color: colors.gray900,
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  ratingText: {
    fontSize: fontSize.xs,
    color: colors.gray500,
    fontWeight: fontWeight.medium,
  },
  sellerCta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  sellerCtaText: {
    fontSize: fontSize.xs,
    color: colors.brand,
    fontWeight: fontWeight.semibold,
  },

  // ── Similar listings ──────────────────────────────────────────
  relatedScroll: {
    gap: spacing.sm,
    paddingRight: spacing.lg,
    paddingBottom: spacing.xs,
  },
  relatedItem: {
    width: 184,
  },

  // ── Bottom bar ────────────────────────────────────────────────
  bottomBar: {
    flexDirection: 'row',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.borderSubtle,
    backgroundColor: colors.card,
    ...shadow.sm,
  },
  chatBarBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: spacing.lg,
    height: 50,
    borderRadius: radius.full,
    borderWidth: 1.5,
    borderColor: colors.brand,
    backgroundColor: colors.brandLight,
  },
  chatBarText: {
    color: colors.brand,
    fontWeight: fontWeight.bold,
    fontSize: fontSize.sm,
  },
  buyBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    backgroundColor: colors.brand,
    borderRadius: radius.full,
    height: 50,
    ...shadow.md,
  },
  buyBtnText: {
    color: colors.white,
    fontWeight: fontWeight.bold,
    fontSize: fontSize.base,
    letterSpacing: 0.2,
  },
  favBarBtn: {
    width: 50,
    height: 50,
    borderRadius: radius.full,
    borderWidth: 1.5,
    borderColor: colors.gray200,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.card,
  },
})
