import React, { useState } from 'react'
import {
  View, Text, Image, ScrollView, TouchableOpacity,
  StyleSheet, Dimensions, Share, ActivityIndicator, Alert,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'
import { useListing } from '@/hooks/useListings'
import { useToggleFavorite } from '@/hooks/useFavorites'
import { useMe } from '@/hooks/useAuth'
import { useRelatedListings } from '@/hooks/useSearch'
import { useSellerProfile } from '@/hooks/useSellers'
import { useStartConversation } from '@/hooks/useConversations'
import { ConditionBadge } from '@/components/ui/Badge'
import { ListingCard } from '@/components/listing/ListingCard'
import { colors, spacing, radius, fontSize, fontWeight } from '@/components/ui/theme'
import { formatPrice, timeAgo } from '@/lib/utils'
import type { RootStackProps } from '@/navigation/types'

const { width: SCREEN_WIDTH } = Dimensions.get('window')

export function ListingDetailScreen({ route, navigation }: RootStackProps<'ListingDetail'>) {
  const { slug }  = route.params
  const { data: me } = useMe()
  const { data: listing, isLoading } = useListing(slug)
  const { data: related }            = useRelatedListings(listing?.id ?? '')
  const { add, remove }              = useToggleFavorite()
  const { data: sellerData }         = useSellerProfile(listing?.sellerId ?? '')
  const startConv                    = useStartConversation()

  const [imgIndex, setImgIndex] = useState(0)

  if (isLoading) {
    return (
      <View style={styles.loadingWrap}>
        <ActivityIndicator size="large" color={colors.brand} />
      </View>
    )
  }

  if (!listing) {
    return (
      <View style={styles.loadingWrap}>
        <Ionicons name="alert-circle-outline" size={48} color={colors.gray300} />
        <Text style={styles.notFoundText}>Listing not found</Text>
      </View>
    )
  }

  const images = listing.images.length > 0 ? listing.images : []
  const seller = listing.seller?.sellerProfile

  function handleFav() {
    if (!me) { navigation.navigate('Auth'); return }
    if (!listing) return
    if (listing.isFavorited) remove.mutate(listing.id)
    else add.mutate(listing.id)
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
    await Share.share({ message: `Check out: ${listing.title} — ${formatPrice(listing.price)} | EthioMarket` })
  }

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <ScrollView showsVerticalScrollIndicator={false}>

        {/* Image gallery */}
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
                  <Image key={i} source={{ uri: img.url }} style={styles.mainImage} resizeMode="contain" />
                ))}
              </ScrollView>
              {images.length > 1 && (
                <View style={styles.dotsRow}>
                  {images.map((_, i) => (
                    <View key={i} style={[styles.dot, i === imgIndex && styles.dotActive]} />
                  ))}
                </View>
              )}
            </>
          ) : (
            <View style={[styles.mainImage, styles.noImage]}>
              <Ionicons name="image-outline" size={48} color={colors.gray300} />
              <Text style={styles.noImageText}>No photos</Text>
            </View>
          )}

          {/* Gallery actions overlay */}
          <View style={styles.galleryActions}>
            <TouchableOpacity style={styles.galBtn} onPress={handleFav}>
              <Ionicons
                name={listing.isFavorited ? 'heart' : 'heart-outline'}
                size={20}
                color={listing.isFavorited ? colors.red500 : colors.gray700}
              />
            </TouchableOpacity>
            <TouchableOpacity style={styles.galBtn} onPress={() => void handleShare()}>
              <Ionicons name="share-outline" size={20} color={colors.gray700} />
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.content}>
          {/* Price + title */}
          <Text style={styles.price}>
            {formatPrice(listing.price, listing.currency)}
            {listing.isNegotiable && <Text style={styles.neg}> · Negotiable</Text>}
          </Text>
          <Text style={styles.title}>{listing.title}</Text>
          {listing.titleAm && <Text style={styles.titleAm}>{listing.titleAm}</Text>}

          {/* Meta chips */}
          <View style={styles.metaRow}>
            <ConditionBadge condition={listing.condition} />
            <View style={styles.metaItem}>
              <Ionicons name="location-outline" size={13} color={colors.gray400} />
              <Text style={styles.metaText}>{listing.location.name}</Text>
            </View>
            <View style={styles.metaItem}>
              <Ionicons name="eye-outline" size={13} color={colors.gray400} />
              <Text style={styles.metaText}>{listing.views} views</Text>
            </View>
          </View>

          <Text style={styles.time}>Posted {listing.publishedAt ? timeAgo(listing.publishedAt) : timeAgo(listing.createdAt)}</Text>

          <View style={styles.divider} />

          {/* Description */}
          <Text style={styles.sectionTitle}>Description</Text>
          <Text style={styles.description}>{listing.description}</Text>
          {listing.descriptionAm && (
            <Text style={[styles.description, styles.amharic]}>{listing.descriptionAm}</Text>
          )}

          {/* Specs */}
          {listing.attributes.length > 0 && (
            <>
              <View style={styles.divider} />
              <Text style={styles.sectionTitle}>Specifications</Text>
              <View style={styles.specsGrid}>
                {listing.attributes.map((a) => (
                  <View key={a.id} style={styles.specItem}>
                    <Text style={styles.specKey}>{a.categoryAttribute.name}</Text>
                    <Text style={styles.specVal}>
                      {a.value}{a.categoryAttribute.unit ? ` ${a.categoryAttribute.unit}` : ''}
                    </Text>
                  </View>
                ))}
              </View>
            </>
          )}

          {/* Tags */}
          {listing.tags.length > 0 && (
            <View style={styles.tagsRow}>
              {listing.tags.map((tag) => (
                <View key={tag} style={styles.tag}>
                  <Text style={styles.tagText}>#{tag}</Text>
                </View>
              ))}
            </View>
          )}

          {/* Seller card */}
          {seller && (
            <>
              <View style={styles.divider} />
              <TouchableOpacity
                style={styles.sellerCard}
                onPress={() => navigation.navigate('SellerProfile', { id: seller.id })}
              >
                <View style={styles.sellerAvatar}>
                  {seller.logoUrl
                    ? <Image source={{ uri: seller.logoUrl }} style={styles.sellerAvatarImg} />
                    : <Text style={styles.sellerAvatarText}>{seller.businessName[0]}</Text>
                  }
                </View>
                <View style={styles.sellerInfo}>
                  <View style={styles.sellerNameRow}>
                    <Text style={styles.sellerName}>{seller.businessName}</Text>
                    {seller.isVerified && (
                      <Ionicons name="checkmark-circle" size={14} color={colors.brand} style={{ marginLeft: 4 }} />
                    )}
                  </View>
                  <View style={styles.ratingRow}>
                    <Ionicons name="star" size={12} color={colors.accent} />
                    <Text style={styles.ratingText}>{Number(seller.rating).toFixed(1)}</Text>
                  </View>
                </View>
                <Ionicons name="chevron-forward" size={18} color={colors.gray300} />
              </TouchableOpacity>
            </>
          )}

          {/* Related */}
          {(related?.length ?? 0) > 0 && (
            <>
              <View style={styles.divider} />
              <Text style={styles.sectionTitle}>Similar Listings</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.relatedScroll}>
                {related!.map((item) => (
                  <View key={item.id} style={styles.relatedItem}>
                    <ListingCard listing={item} compact />
                  </View>
                ))}
              </ScrollView>
            </>
          )}
        </View>
      </ScrollView>

      {/* Bottom CTA */}
      <View style={styles.bottomBar}>
        <TouchableOpacity
            style={styles.contactBtn}
            onPress={() => void handleContact()}
            disabled={startConv.isPending}
          >
            {startConv.isPending
              ? <ActivityIndicator size="small" color={colors.white} />
              : <Ionicons name="chatbubble-outline" size={18} color={colors.white} />
            }
            <Text style={styles.contactText}>
              {startConv.isPending ? 'Starting chat…' : 'Contact Seller'}
            </Text>
          </TouchableOpacity>
        <TouchableOpacity style={styles.favBarBtn} onPress={handleFav}>
          <Ionicons
            name={listing.isFavorited ? 'heart' : 'heart-outline'}
            size={22}
            color={listing.isFavorited ? colors.red500 : colors.gray500}
          />
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safe:           { flex: 1, backgroundColor: colors.white },
  loadingWrap:    { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.md },
  notFoundText:   { fontSize: fontSize.base, color: colors.gray500 },
  gallery:        { position: 'relative', backgroundColor: colors.gray100 },
  mainImage:      { width: SCREEN_WIDTH, height: SCREEN_WIDTH * 0.75, backgroundColor: colors.gray100 },
  noImage:        { alignItems: 'center', justifyContent: 'center', gap: spacing.sm },
  noImageText:    { fontSize: fontSize.sm, color: colors.gray400 },
  dotsRow:        { flexDirection: 'row', justifyContent: 'center', gap: spacing.xs, paddingVertical: spacing.sm },
  dot:            { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.gray300 },
  dotActive:      { backgroundColor: colors.brand, width: 16 },
  galleryActions: { position: 'absolute', top: spacing.md, right: spacing.md, gap: spacing.sm },
  galBtn:         { width: 36, height: 36, borderRadius: radius.full, backgroundColor: 'rgba(255,255,255,0.9)', alignItems: 'center', justifyContent: 'center' },
  content:        { padding: spacing.lg, gap: spacing.sm },
  price:          { fontSize: fontSize['2xl'], fontWeight: fontWeight.bold, color: colors.brand },
  neg:            { fontSize: fontSize.sm, fontWeight: fontWeight.normal, color: colors.gray400 },
  title:          { fontSize: fontSize.lg, fontWeight: fontWeight.bold, color: colors.gray900, lineHeight: 24 },
  titleAm:        { fontSize: fontSize.base, color: colors.gray500, lineHeight: 22 },
  metaRow:        { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, alignItems: 'center' },
  metaItem:       { flexDirection: 'row', alignItems: 'center', gap: 3 },
  metaText:       { fontSize: fontSize.xs, color: colors.gray400 },
  time:           { fontSize: fontSize.xs, color: colors.gray400 },
  divider:        { height: 1, backgroundColor: colors.gray100, marginVertical: spacing.sm },
  sectionTitle:   { fontSize: fontSize.base, fontWeight: fontWeight.semibold, color: colors.gray900, marginBottom: spacing.sm },
  description:    { fontSize: fontSize.sm, color: colors.gray700, lineHeight: 22 },
  amharic:        { marginTop: spacing.sm, color: colors.gray500 },
  specsGrid:      { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  specItem:       { width: '47%', backgroundColor: colors.gray50, borderRadius: radius.md, padding: spacing.sm },
  specKey:        { fontSize: fontSize.xs, color: colors.gray400, marginBottom: 2 },
  specVal:        { fontSize: fontSize.sm, fontWeight: fontWeight.semibold, color: colors.gray900 },
  tagsRow:        { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginTop: spacing.sm },
  tag:            { paddingHorizontal: spacing.sm, paddingVertical: 3, backgroundColor: colors.gray100, borderRadius: radius.full },
  tagText:        { fontSize: fontSize.xs, color: colors.gray500 },
  sellerCard:     { flexDirection: 'row', alignItems: 'center', gap: spacing.md, backgroundColor: colors.gray50, borderRadius: radius.lg, padding: spacing.md },
  sellerAvatar:   { width: 44, height: 44, borderRadius: radius.md, backgroundColor: colors.brandLight, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  sellerAvatarImg:{ width: 44, height: 44 },
  sellerAvatarText:{ fontSize: fontSize.lg, fontWeight: fontWeight.bold, color: colors.brand },
  sellerInfo:     { flex: 1, gap: 2 },
  sellerNameRow:  { flexDirection: 'row', alignItems: 'center' },
  sellerName:     { fontSize: fontSize.sm, fontWeight: fontWeight.semibold, color: colors.gray900 },
  ratingRow:      { flexDirection: 'row', alignItems: 'center', gap: 3 },
  ratingText:     { fontSize: fontSize.xs, color: colors.gray500 },
  relatedScroll:  { gap: spacing.sm, paddingRight: spacing.lg },
  relatedItem:    { width: 160 },
  bottomBar:      { flexDirection: 'row', gap: spacing.sm, padding: spacing.md, borderTopWidth: 1, borderTopColor: colors.gray200, backgroundColor: colors.white },
  contactBtn:     { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.sm, backgroundColor: colors.brand, borderRadius: radius.lg, height: 48 },
  contactText:    { color: colors.white, fontWeight: fontWeight.bold, fontSize: fontSize.base },
  favBarBtn:      { width: 48, height: 48, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.gray200, alignItems: 'center', justifyContent: 'center' },
})
