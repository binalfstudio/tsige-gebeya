import React from 'react'
import {
  View, Text, Image, ScrollView, TouchableOpacity,
  StyleSheet, ActivityIndicator, Alert,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useNavigation } from '@react-navigation/native'
import { Ionicons } from '@expo/vector-icons'
import { useSellerProfile, useSellerListings, useSellerReviews } from '@/hooks/useSellers'
import { useMe } from '@/hooks/useAuth'
import { useStartConversation } from '@/hooks/useConversations'
import { useFavoriteToggle } from '@/hooks/useFavorites'
import { ListingCard } from '@/components/listing/ListingCard'
import { spacing, radius, fontSize, fontWeight, type ThemeColors } from '@/components/ui/theme'
import { useTheme, useThemedStyles } from '@/theme/ThemeContext'
import type { RootStackProps, RootStackParamList } from '@/navigation/types'
import type { NativeStackNavigationProp } from '@react-navigation/native-stack'
import type { ListingCard as LC } from '@/hooks/useListings'

type Nav = NativeStackNavigationProp<RootStackParamList>

function StarRow({ rating }: { rating: number }) {
  const { colors } = useTheme()
  return (
    <View style={{ flexDirection: 'row', gap: 2 }}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Ionicons
          key={i}
          name={i <= Math.round(rating) ? 'star' : 'star-outline'}
          size={12}
          color={i <= Math.round(rating) ? '#f59e0b' : colors.gray300}
        />
      ))}
    </View>
  )
}

export function SellerProfileScreen({ route }: RootStackProps<'SellerProfile'>) {
  const { id } = route.params
  const { colors }                 = useTheme()
  const styles                     = useThemedStyles(makeStyles)
  const nav                        = useNavigation<Nav>()
  const { data: me }               = useMe()
  const { isFavorited, toggleFavorite } = useFavoriteToggle()
  const { data: seller, isLoading } = useSellerProfile(id)
  const { data: listingsData }      = useSellerListings(id)
  const { data: reviewsData }       = useSellerReviews(id)
  const startConv                   = useStartConversation()

  async function handleMessage() {
    if (!me) { nav.navigate('Auth'); return }
    if (!seller?.userId) {
      Alert.alert('Error', 'Cannot contact this seller right now. Please try again.')
      return
    }
    startConv.mutate(
      {
        recipientId: seller.userId,
        message: `Hi ${seller.businessName}! I'd like to get in touch.`,
      },
      {
        onSuccess: (conv) => nav.navigate('Chat', {
          conversationId: conv.id,
          recipientName:  seller.businessName,
        }),
        onError: () => Alert.alert('Error', 'Could not start conversation. Please try again.'),
      },
    )
  }

  if (isLoading || !seller) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={colors.brand} />
      </View>
    )
  }

  const reviews = reviewsData?.data ?? []

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Banner */}
        <View style={styles.banner}>
          {seller.bannerUrl
            ? <Image source={{ uri: seller.bannerUrl }} style={styles.bannerImg} />
            : <View style={styles.bannerFill} />
          }
        </View>

        <View style={styles.profileWrap}>
          {/* Avatar */}
          <View style={styles.avatarWrap}>
            {seller.logoUrl
              ? <Image source={{ uri: seller.logoUrl }} style={styles.avatar} />
              : <View style={[styles.avatar, styles.avatarFallback]}>
                  <Text style={styles.avatarLetter}>{seller.businessName[0]}</Text>
                </View>
            }
          </View>

          <Text style={styles.name}>{seller.businessName}</Text>
          {seller.businessNameAm && <Text style={styles.nameAm}>{seller.businessNameAm}</Text>}
          {seller.isVerified && (
            <View style={styles.verifiedRow}>
              <Ionicons name="checkmark-circle" size={14} color={colors.brand} />
              <Text style={styles.verifiedText}>Verified Seller</Text>
            </View>
          )}

          {/* Stats */}
          <View style={styles.statsRow}>
            {[
              { val: seller.totalListings, label: 'Listings' },
              { val: seller.totalSales,    label: 'Sales'    },
              { val: Number(seller.rating).toFixed(1), label: 'Rating' },
              { val: seller.totalReviews,  label: 'Reviews'  },
            ].map((s, i, arr) => (
              <React.Fragment key={s.label}>
                <View style={styles.stat}>
                  <Text style={styles.statVal}>{s.val}</Text>
                  <Text style={styles.statLabel}>{s.label}</Text>
                </View>
                {i < arr.length - 1 && <View style={styles.statDivider} />}
              </React.Fragment>
            ))}
          </View>

          {seller.description && <Text style={styles.description}>{seller.description}</Text>}

          <TouchableOpacity
            style={styles.messageBtn}
            onPress={() => void handleMessage()}
            disabled={startConv.isPending}
          >
            {startConv.isPending
              ? <ActivityIndicator size="small" color={colors.white} />
              : <Ionicons name="chatbubble-outline" size={18} color={colors.white} />
            }
            <Text style={styles.messageBtnText}>
              {startConv.isPending ? 'Starting chat…' : 'Message Seller'}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Listings */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            Listings ({listingsData?.pagination?.total ?? 0})
          </Text>
          {(listingsData?.data?.length ?? 0) > 0 ? (
            <View style={styles.grid}>
              {(listingsData?.data ?? []).map((item: LC) => (
                <View key={item.id} style={styles.gridItem}>
                  <ListingCard
                    listing={item}
                    isFavorited={isFavorited(item.id)}
                    onFavorite={toggleFavorite}
                  />
                </View>
              ))}
            </View>
          ) : (
            <Text style={styles.emptyText}>No listings yet</Text>
          )}
        </View>

        {/* Reviews */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            Reviews ({reviewsData?.pagination?.total ?? 0})
          </Text>
          {reviews.length === 0 ? (
            <Text style={styles.emptyText}>No reviews yet</Text>
          ) : (
            <View style={styles.reviewsList}>
              {reviews.map((review) => (
                <View key={review.id} style={styles.reviewCard}>
                  <View style={styles.reviewHeader}>
                    <View style={styles.reviewAvatar}>
                      <Text style={styles.reviewAvatarText}>
                        {review.reviewer.firstName[0]?.toUpperCase()}
                      </Text>
                    </View>
                    <View style={styles.reviewMeta}>
                      <Text style={styles.reviewName}>
                        {review.reviewer.firstName} {review.reviewer.lastName}
                      </Text>
                      <StarRow rating={review.rating} />
                    </View>
                    <Text style={styles.reviewDate}>
                      {new Date(review.createdAt).toLocaleDateString()}
                    </Text>
                  </View>
                  {review.title ? (
                    <Text style={styles.reviewTitle}>{review.title}</Text>
                  ) : null}
                  {review.content ? (
                    <Text style={styles.reviewContent}>{review.content}</Text>
                  ) : null}
                  {review.listing ? (
                    <Text style={styles.reviewListing}>Re: {review.listing.title}</Text>
                  ) : null}
                </View>
              ))}
            </View>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  )
}

const makeStyles = (colors: ThemeColors, isDark: boolean) => StyleSheet.create({
  safe:           { flex: 1, backgroundColor: colors.surface },
  center:         { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surface },
  banner:         { height: 120, backgroundColor: colors.heroBg },
  bannerImg:      { width: '100%', height: 120 },
  bannerFill:     { flex: 1, backgroundColor: colors.heroBg },
  profileWrap:    { padding: spacing.lg, paddingTop: 0, alignItems: 'center', backgroundColor: colors.card, borderBottomWidth: 1, borderBottomColor: colors.gray100 },
  avatarWrap:     { marginTop: -36, marginBottom: spacing.md },
  avatar:         { width: 72, height: 72, borderRadius: radius.xl, borderWidth: 3, borderColor: colors.card },
  avatarFallback: { backgroundColor: colors.brandLight, alignItems: 'center', justifyContent: 'center' },
  avatarLetter:   { fontSize: fontSize['3xl'], fontWeight: fontWeight.bold, color: colors.brand },
  name:           { fontSize: fontSize.xl, fontWeight: fontWeight.bold, color: colors.gray900, textAlign: 'center' },
  nameAm:         { fontSize: fontSize.base, color: colors.gray500, textAlign: 'center', marginTop: 2 },
  verifiedRow:    { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: spacing.xs },
  verifiedText:   { fontSize: fontSize.xs, color: colors.brand, fontWeight: fontWeight.medium },
  statsRow:       { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.gray50, borderRadius: radius.lg, padding: spacing.sm, marginTop: spacing.md, width: '100%', borderWidth: isDark ? 1 : 0, borderColor: colors.borderSubtle },
  stat:           { flex: 1, alignItems: 'center', gap: 2 },
  statDivider:    { width: 1, height: 32, backgroundColor: colors.gray200 },
  statVal:        { fontSize: fontSize.base, fontWeight: fontWeight.bold, color: colors.gray900 },
  statLabel:      { fontSize: fontSize.xs, color: colors.gray400 },
  description:    { fontSize: fontSize.sm, color: colors.gray500, textAlign: 'center', marginTop: spacing.md, lineHeight: 20 },
  messageBtn:     { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, backgroundColor: colors.brand, borderRadius: radius.lg, paddingHorizontal: spacing.xl, paddingVertical: spacing.md, marginTop: spacing.md },
  messageBtnText: { color: colors.white, fontWeight: fontWeight.bold, fontSize: fontSize.base },
  section:        { padding: spacing.lg, borderTopWidth: 1, borderTopColor: colors.gray100 },
  sectionTitle:   { fontSize: fontSize.base, fontWeight: fontWeight.bold, color: colors.gray900, marginBottom: spacing.md },
  grid:           { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  gridItem:       { width: '48%' },
  emptyText:      { fontSize: fontSize.sm, color: colors.gray400, textAlign: 'center', paddingVertical: spacing.xl },
  reviewsList:    { gap: spacing.sm },
  reviewCard:     { backgroundColor: colors.card, borderRadius: radius.lg, padding: spacing.md, gap: spacing.sm, borderWidth: 1, borderColor: colors.borderSubtle },
  reviewHeader:   { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm },
  reviewAvatar:   { width: 34, height: 34, borderRadius: radius.full, backgroundColor: colors.brand, alignItems: 'center', justifyContent: 'center' },
  reviewAvatarText: { fontSize: fontSize.sm, fontWeight: fontWeight.bold, color: colors.white },
  reviewMeta:     { flex: 1, gap: 3 },
  reviewName:     { fontSize: fontSize.sm, fontWeight: fontWeight.semibold, color: colors.gray900 },
  reviewDate:     { fontSize: fontSize.xs, color: colors.gray400 },
  reviewTitle:    { fontSize: fontSize.sm, fontWeight: fontWeight.semibold, color: colors.gray900 },
  reviewContent:  { fontSize: fontSize.sm, color: colors.gray700, lineHeight: 20 },
  reviewListing:  { fontSize: fontSize.xs, color: colors.gray400, fontStyle: 'italic' },
})
