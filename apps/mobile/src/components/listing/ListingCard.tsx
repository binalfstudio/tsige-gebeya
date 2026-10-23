import React from 'react'
import { View, Text, Image, TouchableOpacity, StyleSheet } from 'react-native'
import { useNavigation } from '@react-navigation/native'
import type { NativeStackNavigationProp } from '@react-navigation/native-stack'
import type { RootStackParamList } from '@/navigation/types'
import { Ionicons } from '@expo/vector-icons'
import { colors, spacing, radius, fontSize, fontWeight } from '@/components/ui/theme'
import { ConditionBadge } from '@/components/ui/Badge'
import { formatPrice, timeAgo, getPrimaryImage } from '@/lib/utils'
import type { ListingCard as ListingCardType } from '@/hooks/useListings'

interface Props {
  listing:     ListingCardType
  isFavorited?: boolean
  onFavorite?:  (id: string) => void
  compact?:     boolean
}

type Nav = NativeStackNavigationProp<RootStackParamList>

export function ListingCard({ listing, isFavorited, onFavorite, compact }: Props) {
  const nav   = useNavigation<Nav>()
  const image = getPrimaryImage(listing.images)
  const isFeatured = listing.featuredUntil && new Date(listing.featuredUntil) > new Date()

  return (
    <TouchableOpacity
      onPress={() => nav.navigate('ListingDetail', { slug: listing.slug })}
      activeOpacity={0.85}
      style={[styles.card, compact && styles.compact]}
    >
      {/* Image */}
      <View style={styles.imgWrap}>
        {image ? (
          <Image source={{ uri: image }} style={styles.img} resizeMode="cover" />
        ) : (
          <View style={[styles.img, styles.imgPlaceholder]}>
            <Ionicons name="image-outline" size={26} color={colors.gray300} />
          </View>
        )}
        {isFeatured && (
          <View style={styles.featuredBadge}>
            <Text style={styles.featuredText}>Featured</Text>
          </View>
        )}
        {onFavorite && (
          <TouchableOpacity
            onPress={() => onFavorite(listing.id)}
            style={[styles.favBtn, isFavorited && styles.favBtnActive]}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Ionicons
              name={isFavorited ? 'heart' : 'heart-outline'}
              size={16}
              color={isFavorited ? colors.white : colors.gray500}
            />
          </TouchableOpacity>
        )}
      </View>

      {/* Body */}
      <View style={styles.body}>
        <Text style={styles.price}>
          {formatPrice(listing.price, listing.currency)}
          {listing.isNegotiable && <Text style={styles.negotiable}> · Neg.</Text>}
        </Text>
        <Text style={styles.title} numberOfLines={2}>{listing.title}</Text>
        <View style={styles.meta}>
          <View style={styles.location}>
            <Ionicons name="location-outline" size={10} color={colors.gray400} />
            <Text style={styles.locationText} numberOfLines={1}>{listing.location.name}</Text>
          </View>
          <ConditionBadge condition={listing.condition} />
        </View>
        <View style={styles.footer}>
          <Text style={styles.time}>{timeAgo(listing.createdAt)}</Text>
          <View style={styles.views}>
            <Ionicons name="eye-outline" size={10} color={colors.gray400} />
            <Text style={styles.viewsText}>{listing.views}</Text>
          </View>
        </View>
      </View>
    </TouchableOpacity>
  )
}

const styles = StyleSheet.create({
  card:        { backgroundColor: colors.white, borderRadius: radius.lg, overflow: 'hidden', borderWidth: 1, borderColor: colors.gray200 },
  compact:     { width: 160 },
  imgWrap:     { position: 'relative' },
  img:         { width: '100%', height: 140, backgroundColor: colors.gray100 },
  imgPlaceholder: { alignItems: 'center', justifyContent: 'center' },
  featuredBadge: { position: 'absolute', top: 6, left: 6, backgroundColor: colors.accent, paddingHorizontal: 6, paddingVertical: 2, borderRadius: radius.sm },
  featuredText:  { fontSize: 9, fontWeight: fontWeight.bold, color: colors.white },
  favBtn:      { position: 'absolute', top: 6, right: 6, width: 28, height: 28, borderRadius: radius.full, backgroundColor: 'rgba(255,255,255,0.9)', alignItems: 'center', justifyContent: 'center' },
  favBtnActive:{ backgroundColor: colors.red500 },
  body:        { padding: spacing.sm + 2 },
  price:       { fontSize: fontSize.base, fontWeight: fontWeight.bold, color: colors.brand, marginBottom: 2 },
  negotiable:  { fontSize: fontSize.xs, fontWeight: fontWeight.normal, color: colors.gray400 },
  title:       { fontSize: fontSize.sm, fontWeight: fontWeight.medium, color: colors.gray900, lineHeight: 18, marginBottom: 5 },
  meta:        { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 },
  location:    { flexDirection: 'row', alignItems: 'center', gap: 2, flex: 1 },
  locationText:{ fontSize: fontSize.xs, color: colors.gray400, flex: 1 },
  footer:      { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingTop: 4, borderTopWidth: 1, borderTopColor: colors.gray100, marginTop: 2 },
  time:        { fontSize: fontSize.xs, color: colors.gray400 },
  views:       { flexDirection: 'row', alignItems: 'center', gap: 2 },
  viewsText:   { fontSize: fontSize.xs, color: colors.gray400 },
})
