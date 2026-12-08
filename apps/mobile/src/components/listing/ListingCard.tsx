import React from 'react'
import { View, Text, Image, TouchableOpacity, StyleSheet } from 'react-native'
import { useNavigation } from '@react-navigation/native'
import type { NativeStackNavigationProp } from '@react-navigation/native-stack'
import type { RootStackParamList } from '@/navigation/types'
import { Ionicons } from '@expo/vector-icons'
import { spacing, radius, fontSize, fontWeight, shadow, type ThemeColors } from '@/components/ui/theme'
import { useTheme, useThemedStyles } from '@/theme/ThemeContext'
import { formatPrice, timeAgo, getPrimaryImage } from '@/lib/utils'
import type { ListingCard as ListingCardType } from '@/hooks/useListings'
import { API_URL } from '@/lib/api'

/** Resolve relative image paths (/uploads/...) to full backend URLs. */
const BASE_URL = API_URL.replace('/api/v1', '')
function resolveImageUri(raw: string | null): string | null {
  if (!raw) return null
  if (raw.startsWith('http://') || raw.startsWith('https://')) return raw
  return `${BASE_URL}${raw}`
}

const CONDITION_LABELS: Record<string, string> = {
  NEW:       'New',
  LIKE_NEW:  'Like New',
  GOOD:      'Good',
  FAIR:      'Fair',
  FOR_PARTS: 'For Parts',
}

interface Props {
  listing:      ListingCardType
  isFavorited?: boolean
  onFavorite?:  (id: string) => void
  compact?:     boolean
}

type Nav = NativeStackNavigationProp<RootStackParamList>

export function ListingCard({ listing, isFavorited, onFavorite, compact }: Props) {
  const nav        = useNavigation<Nav>()
  const { colors, isDark } = useTheme()
  const styles     = useThemedStyles(makeStyles)
  const rawImage   = getPrimaryImage(listing.images)
  const imageUri   = resolveImageUri(rawImage)
  const isFeatured = listing.featuredUntil && new Date(listing.featuredUntil) > new Date()
  const condLabel  = CONDITION_LABELS[listing.condition]

  return (
    <TouchableOpacity
      onPress={() => nav.navigate('ListingDetail', { slug: listing.slug })}
      activeOpacity={0.88}
      style={[styles.card, compact && styles.compact, shadow.sm]}
    >
      {/* Image area — kept clean without overlaid price tags */}
      <View style={styles.imgWrap}>
        {imageUri ? (
          <Image source={{ uri: imageUri }} style={[styles.img, compact && styles.imgCompact]} resizeMode="cover" />
        ) : (
          <View style={[styles.img, compact && styles.imgCompact, styles.imgPlaceholder]}>
            <View style={styles.noImgIcon}>
              <Ionicons name="image-outline" size={24} color={colors.gray400} />
            </View>
            <Text style={styles.noImgText}>No Photo</Text>
          </View>
        )}

        {/* Top-left badge: Featured or Condition */}
        {isFeatured ? (
          <View style={styles.featuredBadge}>
            <Ionicons name="star" size={9} color={isDark ? colors.gold : '#92400E'} />
            <Text style={styles.featuredText}>FEATURED</Text>
          </View>
        ) : condLabel ? (
          <View style={styles.condBadge}>
            <Ionicons
              name={listing.condition === 'NEW' ? 'sparkles' : 'checkmark-circle'}
              size={9}
              color={colors.brand}
            />
            <Text style={styles.condText}>{condLabel}</Text>
          </View>
        ) : null}

        {/* Top-right Favourite button */}
        <TouchableOpacity
          onPress={() => onFavorite?.(listing.id)}
          style={[styles.favBtn, isFavorited && styles.favBtnActive]}
          hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
          activeOpacity={0.7}
        >
          <Ionicons
            name={isFavorited ? 'heart' : 'heart-outline'}
            size={15}
            color={isFavorited ? colors.white : (isDark ? colors.text : colors.gray700)}
          />
        </TouchableOpacity>
      </View>

      {/* Structured Card Body */}
      <View style={styles.body}>
        {/* Price + Negotiable row */}
        <View style={styles.priceRow}>
          <Text style={styles.priceText} numberOfLines={1}>
            {formatPrice(listing.price, listing.currency)}
          </Text>
          {listing.isNegotiable && (
            <View style={styles.negPill}>
              <Text style={styles.negText}>Neg.</Text>
            </View>
          )}
        </View>

        {/* Title */}
        <Text style={styles.title} numberOfLines={2}>{listing.title}</Text>

        {/* Footer metadata */}
        <View style={styles.metaRow}>
          <View style={styles.locationRow}>
            <Ionicons name="location-sharp" size={11} color={colors.brand} />
            <Text style={styles.locationText} numberOfLines={1}>
              {listing.location?.name ?? 'Ethiopia'}
            </Text>
          </View>
          <Text style={styles.timeText}>
            {timeAgo(listing.createdAt ?? (listing as any)?.publishedAt)}
          </Text>
        </View>
      </View>
    </TouchableOpacity>
  )
}

const makeStyles = (colors: ThemeColors, isDark: boolean) => StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    borderRadius: 18,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: isDark ? colors.border : colors.borderSubtle,
  },
  compact: {
    width: 186,
  },

  imgWrap: {
    position: 'relative',
    backgroundColor: colors.gray100,
  },
  img: {
    width: '100%',
    height: 156,
    backgroundColor: colors.gray100,
  },
  imgCompact: {
    height: 142,
  },
  imgPlaceholder: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  noImgIcon: {
    width: 44,
    height: 44,
    borderRadius: radius.full,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  noImgText: {
    fontSize: 11,
    color: colors.gray400,
    fontWeight: fontWeight.medium,
  },

  featuredBadge: {
    position: 'absolute',
    top: spacing.sm,
    left: spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: isDark ? colors.goldLight : '#FEF3C7',
    borderWidth: 1,
    borderColor: isDark ? colors.goldDark : '#FDE68A',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radius.full,
  },
  featuredText: {
    fontSize: 9,
    fontWeight: fontWeight.extrabold,
    color: isDark ? colors.gold : '#92400E',
    letterSpacing: 0.4,
  },
  condBadge: {
    position: 'absolute',
    top: spacing.sm,
    left: spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: isDark ? 'rgba(9, 11, 14, 0.85)' : 'rgba(255, 255, 255, 0.94)',
    borderWidth: 1,
    borderColor: isDark ? colors.border : 'rgba(0,0,0,0.06)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radius.full,
  },
  condText: {
    fontSize: 9.5,
    fontWeight: fontWeight.bold,
    color: isDark ? colors.text : colors.gray900,
  },

  favBtn: {
    position: 'absolute',
    top: spacing.sm,
    right: spacing.sm,
    width: 32,
    height: 32,
    borderRadius: radius.full,
    backgroundColor: isDark ? 'rgba(17, 19, 22, 0.88)' : 'rgba(255,255,255,0.95)',
    borderWidth: 1,
    borderColor: isDark ? colors.border : 'rgba(0,0,0,0.05)',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
    ...shadow.sm,
  },
  favBtnActive: {
    backgroundColor: colors.red500,
  },

  body: {
    padding: spacing.md,
    gap: 5,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  priceText: {
    fontSize: fontSize.base,
    fontWeight: fontWeight.extrabold,
    color: colors.brand,
    flexShrink: 1,
  },
  negPill: {
    backgroundColor: colors.brandLight,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: radius.xs,
  },
  negText: {
    fontSize: 9,
    fontWeight: fontWeight.bold,
    color: isDark ? colors.brand : colors.brandDark,
  },
  title: {
    fontSize: 13,
    fontWeight: fontWeight.semibold,
    color: colors.gray900,
    lineHeight: 18,
    minHeight: 36,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 6,
    marginTop: 2,
    borderTopWidth: 1,
    borderTopColor: colors.gray100,
    gap: 6,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    flex: 1,
  },
  locationText: {
    fontSize: 11,
    color: colors.gray500,
    flex: 1,
  },
  timeText: {
    fontSize: 10,
    color: colors.gray400,
    fontWeight: fontWeight.medium,
  },
})
