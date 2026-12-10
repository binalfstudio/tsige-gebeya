import React, { useState } from 'react'
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  ActivityIndicator, Alert, Image, Modal, TextInput,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'
import * as ImagePicker from 'expo-image-picker'
import {
  useOrder, useUpdateOrderStatus, useCancelOrder,
  useOrderReview, useCreateReview,
  useUploadReceipt, useVerifyReceipt, useRejectReceipt,
  type OrderStatus,
} from '@/hooks/useOrders'
import { useMe } from '@/hooks/useAuth'
import { Button } from '@/components/ui/Button'
import { spacing, radius, fontSize, fontWeight, shadow, type ThemeColors } from '@/components/ui/theme'
import { useTheme, useThemedStyles } from '@/theme/ThemeContext'
import { formatPrice, formatDate } from '@/lib/utils'
import { getApiError, API_URL, api } from '@/lib/api'
import type { RootStackProps } from '@/navigation/types'

const BASE_URL = API_URL.replace('/api/v1', '')

function resolveImageUri(url?: string): string | null {
  if (!url) return null
  return url.startsWith('http') ? url : `${BASE_URL}${url}`
}

const STEPS: Array<{ key: OrderStatus; label: string }> = [
  { key: 'PENDING',   label: 'Placed' },
  { key: 'CONFIRMED', label: 'Confirmed' },
  { key: 'SHIPPED',   label: 'Shipped' },
  { key: 'DELIVERED', label: 'Delivered' },
]

function getStepIndex(status: OrderStatus): number {
  switch (status) {
    case 'PENDING':    return 0
    case 'CONFIRMED':  return 1
    case 'PROCESSING': return 1
    case 'SHIPPED':    return 2
    case 'DELIVERED':  return 3
    case 'COMPLETED':  return 3
    default:           return -1
  }
}

export function OrderDetailScreen({ navigation, route }: RootStackProps<'OrderDetail'>) {
  const { orderId } = route.params
  const { colors } = useTheme()
  const styles = useThemedStyles(makeStyles)
  const { data: user } = useMe()

  const { data: order, isLoading, refetch } = useOrder(orderId)
  const { data: review } = useOrderReview(orderId)

  const updateStatusMut = useUpdateOrderStatus()
  const cancelOrderMut  = useCancelOrder()
  const createReviewMut = useCreateReview()
  const uploadReceiptMut = useUploadReceipt()
  const verifyReceiptMut = useVerifyReceipt()
  const rejectReceiptMut = useRejectReceipt()

  // Review modal state
  const [showReviewModal, setShowReviewModal]   = useState(false)
  const [rating, setRating]                     = useState(5)
  const [reviewContent, setReviewContent]       = useState('')
  const [openingChat, setOpeningChat]           = useState(false)

  // Payment receipt verification state
  const [uploadingReceipt, setUploadingReceipt] = useState(false)
  const [previewImage, setPreviewImage]         = useState<string | null>(null)
  const [txRefInput, setTxRefInput]             = useState('')
  const [showRejectModal, setShowRejectModal]   = useState(false)
  const [rejectReason, setRejectReason]         = useState('')

  if (isLoading || !order) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <View style={styles.header}>
          <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
            <Ionicons name="arrow-back" size={22} color={colors.white} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Order Details</Text>
          <View style={{ width: 36 }} />
        </View>
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.brand} />
          <Text style={styles.loadingText}>Loading order details…</Text>
        </View>
      </SafeAreaView>
    )
  }

  const isBuyer  = user?.id === order.buyer.id
  const isSeller = user?.id === order.seller.id
  const isCancelled = order.status === 'CANCELLED' || order.status === 'REFUNDED'
  const stepIdx = getStepIndex(order.status)
  const imageUri = resolveImageUri(order.listing?.images?.[0]?.url)
  const otherUser = isBuyer ? order.seller : order.buyer

  // Status updates
  async function handleAdvanceStatus(newStatus: OrderStatus) {
    try {
      await updateStatusMut.mutateAsync({ orderId, status: newStatus })
      Alert.alert('Status Updated', `Order marked as ${newStatus.toLowerCase()}.`)
      void refetch()
    } catch (err) {
      Alert.alert('Update Failed', getApiError(err).message)
    }
  }

  function confirmCancel() {
    Alert.alert(
      'Cancel Order',
      'Are you sure you want to cancel this order?',
      [
        { text: 'Keep Order', style: 'cancel' },
        {
          text: 'Cancel Order',
          style: 'destructive',
          onPress: async () => {
            try {
              await cancelOrderMut.mutateAsync({ orderId, reason: 'Cancelled by user' })
              Alert.alert('Cancelled', 'Your order has been cancelled.')
              void refetch()
            } catch (err) {
              Alert.alert('Cancellation Failed', getApiError(err).message)
            }
          },
        },
      ],
    )
  }

  async function handleSubmitReview() {
    if (!order || !order.listing) return
    try {
      await createReviewMut.mutateAsync({
        sellerId:  order.seller.id,
        listingId: order.listing.id,
        orderId:   order.id,
        rating,
        content:   reviewContent.trim() || undefined,
      })
      setShowReviewModal(false)
      Alert.alert('Thank You!', 'Your review has been submitted.')
    } catch (err) {
      Alert.alert('Review Failed', getApiError(err).message)
    }
  }

  const handleOpenChat = async () => {
    if (openingChat) return
    setOpeningChat(true)
    try {
      let convId = (order as any).conversationId
      if (!convId) {
        const { data } = await api.post<{ data: { id: string } }>('/conversations', {
          recipientId: otherUser.id,
          listingId: order.listing?.id,
          message: `Order #${order.id.slice(-6).toUpperCase()} discussion`,
        })
        convId = data?.data?.id
      }
      if (convId) {
        navigation.navigate('Chat', {
          conversationId: convId,
          recipientName: `${otherUser.firstName} ${otherUser.lastName}`,
          listingTitle: order.listing?.title,
        })
      } else {
        Alert.alert('Chat', 'Could not open conversation.')
      }
    } catch (err) {
      Alert.alert('Chat Error', getApiError(err).message || 'Unable to start chat.')
    } finally {
      setOpeningChat(false)
    }
  }

  const payment = order.payment
  const paymentReceiptUri = resolveImageUri(
    payment?.providerReference ?? (payment as any)?.checkoutUrl ?? null
  )
  const isPaymentPaid = payment?.status === 'COMPLETED'
  const isPaymentFailed = payment?.status === 'FAILED'
  const hasReceipt = !!paymentReceiptUri

  // Upload payment screenshot
  async function handlePickReceipt() {
    try {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync()
      if (!perm.granted) {
        Alert.alert('Permission Required', 'Please grant photo library access to upload payment screenshot.')
        return
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        quality: 0.85,
      })

      if (result.canceled || !result.assets[0]?.uri) return

      const uri = result.assets[0].uri
      setUploadingReceipt(true)
      await uploadReceiptMut.mutateAsync({
        orderId,
        receiptUri: uri,
        transactionRef: txRefInput.trim() || undefined,
      })
      Alert.alert(
        'Receipt Uploaded! 🎉',
        'Your payment screenshot has been sent to the seller for verification.',
      )
      void refetch()
    } catch (err) {
      Alert.alert('Upload Failed', getApiError(err).message || 'Could not upload screenshot.')
    } finally {
      setUploadingReceipt(false)
    }
  }

  // Seller verifies payment screenshot
  function confirmVerifyPayment() {
    Alert.alert(
      'Verify Payment',
      'Have you confirmed the receipt against your Telebirr / CBE account balance? This will verify payment and confirm the order.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Verify & Confirm',
          onPress: async () => {
            try {
              await verifyReceiptMut.mutateAsync(orderId)
              Alert.alert('Payment Verified! ✅', 'Order is now confirmed.')
              void refetch()
            } catch (err) {
              Alert.alert('Verification Failed', getApiError(err).message)
            }
          },
        },
      ],
    )
  }

  // Seller rejects payment screenshot
  async function handleConfirmRejectReceipt() {
    try {
      await rejectReceiptMut.mutateAsync({
        orderId,
        reason: rejectReason.trim() || 'Could not verify payment receipt screenshot.',
      })
      setShowRejectModal(false)
      setRejectReason('')
      Alert.alert('Receipt Rejected', 'The buyer has been notified to provide valid payment proof.')
      void refetch()
    } catch (err) {
      Alert.alert('Rejection Failed', getApiError(err).message)
    }
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      {/* ── Header ────────────────────────────────────────── */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={22} color={colors.white} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Order #{order.id.slice(-6).toUpperCase()}</Text>
        <TouchableOpacity
          style={styles.backBtn}
          onPress={handleOpenChat}
        >
          <Ionicons name="chatbubble-ellipses-outline" size={20} color={colors.white} />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        {/* ── Status tracker card ─────────────────────────── */}
        <View style={[styles.card, shadow.sm]}>
          <View style={styles.statusHeaderRow}>
            <View>
              <Text style={styles.statusLabel}>Order Status</Text>
              <Text style={[styles.statusMain, isCancelled && { color: colors.red500 }]}>
                {order.status}
              </Text>
            </View>
            <Text style={styles.statusDate}>Placed on {formatDate(order.createdAt)}</Text>
          </View>

          {/* Stepper (only if not cancelled) */}
          {!isCancelled && (
            <View style={styles.stepperWrap}>
              {STEPS.map((s, idx) => {
                const isPassed = stepIdx >= idx
                const isCurrent = stepIdx === idx
                return (
                  <View key={s.key} style={styles.stepItem}>
                    <View style={styles.stepNodeRow}>
                      {idx > 0 && (
                        <View
                          style={[
                            styles.stepLine,
                            isPassed && styles.stepLineActive,
                          ]}
                        />
                      )}
                      <View
                        style={[
                          styles.stepNode,
                          isPassed && styles.stepNodeActive,
                          isCurrent && styles.stepNodeCurrent,
                        ]}
                      >
                        {isPassed ? (
                          <Ionicons name="checkmark" size={14} color={colors.white} />
                        ) : (
                          <Text style={styles.stepNumber}>{idx + 1}</Text>
                        )}
                      </View>
                      {idx < STEPS.length - 1 && (
                        <View
                          style={[
                            styles.stepLine,
                            stepIdx > idx && styles.stepLineActive,
                          ]}
                        />
                      )}
                    </View>
                    <Text
                      style={[
                        styles.stepLabel,
                        isPassed && styles.stepLabelActive,
                        isCurrent && styles.stepLabelCurrent,
                      ]}
                    >
                      {s.label}
                    </Text>
                  </View>
                )
              })}
            </View>
          )}

          {isCancelled && (
            <View style={styles.cancelledBox}>
              <Ionicons name="alert-circle" size={18} color={colors.red500} />
              <Text style={styles.cancelledText}>
                This order was cancelled. {order.cancellationReason ?? ''}
              </Text>
            </View>
          )}
        </View>

        {/* ── Item preview card ───────────────────────────── */}
        <View style={[styles.card, shadow.sm]}>
          <Text style={styles.sectionTitle}>Ordered Item</Text>
          <TouchableOpacity
            style={styles.itemRow}
            onPress={() => {
              if (order.listing?.slug) {
                navigation.navigate('ListingDetail', { slug: order.listing.slug })
              }
            }}
            activeOpacity={0.8}
          >
            {imageUri ? (
              <Image source={{ uri: imageUri }} style={styles.itemImage} />
            ) : (
              <View style={styles.itemPlaceholder}>
                <Ionicons name="cube-outline" size={28} color={colors.gray400} />
              </View>
            )}
            <View style={styles.itemDetails}>
              <Text style={styles.itemTitle} numberOfLines={2}>
                {order.listing?.title}
              </Text>
              <Text style={styles.itemPrice}>
                {formatPrice(order.totalAmount, order.currency)}
              </Text>
              <View style={styles.tapHintRow}>
                <Text style={styles.tapHint}>View original listing</Text>
                <Ionicons name="arrow-forward" size={12} color={colors.brand} />
              </View>
            </View>
          </TouchableOpacity>
        </View>

        {/* ── Delivery Address card ───────────────────────── */}
        {order.deliveryAddress && (
          <View style={[styles.card, shadow.sm]}>
            <View style={styles.sectionHeaderRow}>
              <Ionicons name="location-outline" size={18} color={colors.brand} />
              <Text style={styles.sectionTitle}>Delivery Details</Text>
            </View>
            <Text style={styles.addrName}>
              {order.deliveryAddress.recipientName} • {order.deliveryAddress.phone}
            </Text>
            <Text style={styles.addrLine}>
              {order.deliveryAddress.addressLine1 || order.deliveryAddress.streetAddress || ''}
              {order.deliveryAddress.city ? `, ${order.deliveryAddress.city}` : ''}
              {order.deliveryAddress.region ? `, ${order.deliveryAddress.region}` : ''}
            </Text>
            {order.notes && (
              <View style={styles.notesBox}>
                <Text style={styles.notesLabel}>Notes from buyer:</Text>
                <Text style={styles.notesText}>{order.notes}</Text>
              </View>
            )}
          </View>
        )}

        {/* ── Payment & Receipt Verification card ───────── */}
        <View style={[styles.card, shadow.sm]}>
          <View style={styles.sectionHeaderRow}>
            <Ionicons name="card-outline" size={18} color={colors.brand} />
            <Text style={styles.sectionTitle}>Payment & Receipt</Text>
            <View style={{ flex: 1 }} />
            {isPaymentPaid ? (
              <View style={[styles.badgePill, { backgroundColor: colors.brandLight }]}>
                <Ionicons name="checkmark-circle" size={13} color={colors.brand} />
                <Text style={[styles.badgeText, { color: colors.brand }]}>Paid</Text>
              </View>
            ) : hasReceipt ? (
              <View style={[styles.badgePill, { backgroundColor: colors.accentLight }]}>
                <Ionicons name="time" size={13} color={colors.accentDark} />
                <Text style={[styles.badgeText, { color: colors.accentDark }]}>Under Review</Text>
              </View>
            ) : (
              <View style={[styles.badgePill, { backgroundColor: colors.red50 }]}>
                <Ionicons name="alert-circle" size={13} color={colors.red500} />
                <Text style={[styles.badgeText, { color: colors.red500 }]}>Unpaid</Text>
              </View>
            )}
          </View>

          {/* Amount info */}
          <View style={styles.paymentAmountRow}>
            <Text style={styles.paymentAmountLabel}>Total Amount Due:</Text>
            <Text style={styles.paymentAmountValue}>
              {formatPrice(order.totalAmount, order.currency)}
            </Text>
          </View>

          {/* When payment is already verified */}
          {isPaymentPaid && (
            <View style={styles.verifiedPaymentBox}>
              <Ionicons name="checkmark-circle" size={24} color={colors.brand} />
              <View style={{ flex: 1 }}>
                <Text style={styles.verifiedPaymentTitle}>Payment Verified & Confirmed</Text>
                <Text style={styles.verifiedPaymentSub}>
                  {payment?.verifiedAt ? `Verified on ${formatDate(payment.verifiedAt)}` : 'Payment received successfully.'}
                </Text>
              </View>
            </View>
          )}

          {/* If receipt screenshot exists: show thumbnail + view full size */}
          {hasReceipt && (
            <View style={styles.receiptContainer}>
              <Text style={styles.receiptSectionTitle}>Payment Screenshot / Proof:</Text>
              <TouchableOpacity
                style={styles.receiptPreviewWrap}
                onPress={() => setPreviewImage(paymentReceiptUri)}
                activeOpacity={0.85}
              >
                <Image
                  source={{ uri: paymentReceiptUri! }}
                  style={styles.receiptThumbnail}
                  resizeMode="cover"
                />
                <View style={styles.receiptOverlayPill}>
                  <Ionicons name="scan-outline" size={14} color={colors.white} />
                  <Text style={styles.receiptOverlayText}>Tap to View Full Screen</Text>
                </View>
              </TouchableOpacity>

              {payment?.providerTransactionId && (
                <Text style={styles.txRefText}>
                  Tx Ref / ID: <Text style={{ fontWeight: fontWeight.bold }}>{payment.providerTransactionId}</Text>
                </Text>
              )}
            </View>
          )}

          {/* If receipt was rejected */}
          {isPaymentFailed && (
            <View style={styles.rejectedBox}>
              <Ionicons name="close-circle" size={20} color="#DC2626" />
              <View style={{ flex: 1 }}>
                <Text style={styles.rejectedTitle}>Receipt Could Not Be Verified</Text>
                <Text style={styles.rejectedSub}>{payment?.failureReason ?? 'Please re-upload a clear screenshot.'}</Text>
              </View>
            </View>
          )}

          {/* SELLER VERIFICATION CONTROLS */}
          {isSeller && hasReceipt && !isPaymentPaid && (
            <View style={styles.sellerVerifyBox}>
              <Text style={styles.sellerVerifyPrompt}>
                Buyer uploaded this payment proof. Check your Telebirr / CBE balance, then verify or reject:
              </Text>
              <View style={styles.sellerBtnRow}>
                <TouchableOpacity
                  style={[styles.verifyBtn, verifyReceiptMut.isPending && { opacity: 0.6 }]}
                  onPress={confirmVerifyPayment}
                  disabled={verifyReceiptMut.isPending}
                >
                  {verifyReceiptMut.isPending ? (
                    <ActivityIndicator size="small" color={colors.white} />
                  ) : (
                    <>
                      <Ionicons name="checkmark-done" size={18} color={colors.white} />
                      <Text style={styles.verifyBtnText}>Verify & Confirm</Text>
                    </>
                  )}
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.rejectBtn}
                  onPress={() => setShowRejectModal(true)}
                  disabled={rejectReceiptMut.isPending}
                >
                  <Ionicons name="close-outline" size={18} color="#DC2626" />
                  <Text style={styles.rejectBtnText}>Reject</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}

          {/* BUYER UPLOAD / RE-UPLOAD CONTROLS */}
          {isBuyer && !isPaymentPaid && (
            <View style={styles.buyerUploadBox}>
              {!hasReceipt ? (
                <>
                  <Text style={styles.buyerInstructionText}>
                    1. Transfer {formatPrice(order.totalAmount, order.currency)} via Telebirr or CBE Birr to seller ({order.seller.firstName} {order.seller.phone ? `• ${order.seller.phone}` : ''}).{'\n'}
                    2. Take a screenshot of the completed payment receipt.{'\n'}
                    3. Upload the screenshot below so the seller can verify your order.
                  </Text>
                  <TextInput
                    style={styles.txInput}
                    placeholder="Optional: Enter Transaction ID / Ref #"
                    placeholderTextColor={colors.gray400}
                    value={txRefInput}
                    onChangeText={setTxRefInput}
                  />
                  <Button
                    title="📸 Upload Payment Screenshot"
                    onPress={() => void handlePickReceipt()}
                    loading={uploadingReceipt}
                  />
                </>
              ) : (
                <View style={{ marginTop: spacing.sm }}>
                  <Text style={styles.buyerPendingNotice}>
                    ⏳ Your payment screenshot is awaiting verification by {order.seller.firstName}.
                  </Text>
                  <Button
                    title="Change / Re-upload Screenshot"
                    variant="secondary"
                    size="sm"
                    onPress={() => void handlePickReceipt()}
                    loading={uploadingReceipt}
                    style={{ marginTop: spacing.xs }}
                  />
                </View>
              )}
            </View>
          )}
        </View>

        {/* ── Counterparty card (Seller or Buyer) ─────────── */}
        <View style={[styles.card, shadow.sm]}>
          <View style={styles.sectionHeaderRow}>
            <Ionicons
              name={isBuyer ? 'storefront-outline' : 'person-outline'}
              size={18}
              color={colors.brand}
            />
            <Text style={styles.sectionTitle}>
              {isBuyer ? 'Seller Information' : 'Buyer Information'}
            </Text>
          </View>
          <View style={styles.contactRow}>
            <View style={styles.contactAvatar}>
              <Text style={styles.avatarInitial}>
                {otherUser.firstName?.charAt(0) ?? 'U'}
              </Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.contactName}>
                {otherUser.firstName} {otherUser.lastName}
              </Text>
              {otherUser.phone && (
                <Text style={styles.contactPhone}>{otherUser.phone}</Text>
              )}
            </View>
          </View>
        </View>

        {/* ── Review card (if exists or can leave) ────────── */}
        {review ? (
          <View style={[styles.card, shadow.sm]}>
            <View style={styles.sectionHeaderRow}>
              <Ionicons name="star" size={18} color="#eab308" />
              <Text style={styles.sectionTitle}>Customer Review</Text>
            </View>
            <View style={styles.ratingStarsRow}>
              {[1, 2, 3, 4, 5].map((s) => (
                <Ionicons
                  key={s}
                  name={s <= review.rating ? 'star' : 'star-outline'}
                  size={18}
                  color="#eab308"
                />
              ))}
              <Text style={styles.ratingNum}>({review.rating} / 5)</Text>
            </View>
            {review.content && (
              <Text style={styles.reviewComment}>“{review.content}”</Text>
            )}
          </View>
        ) : (
          isBuyer && (order.status === 'DELIVERED' || order.status === 'COMPLETED') && (
            <View style={[styles.card, shadow.sm, { alignItems: 'center' }]}>
              <Ionicons name="star-outline" size={32} color="#eab308" />
              <Text style={styles.reviewPromptTitle}>How was your order?</Text>
              <Text style={styles.reviewPromptSub}>
                Share your experience to help other buyers.
              </Text>
              <Button
                title="Write a Review"
                onPress={() => setShowReviewModal(true)}
                style={{ marginTop: spacing.md }}
                fullWidth
              />
            </View>
          )
        )}

        {/* ── Actions: Seller Management ─────────────────── */}
        {isSeller && !isCancelled && (
          <View style={[styles.card, shadow.sm]}>
            <Text style={styles.sectionTitle}>Seller Actions</Text>
            <View style={styles.actionsCol}>
              {order.status === 'PENDING' && (
                <Button
                  title="Confirm Order"
                  onPress={() => handleAdvanceStatus('CONFIRMED')}
                  loading={updateStatusMut.isPending}
                />
              )}
              {order.status === 'CONFIRMED' && (
                <Button
                  title="Mark as Shipped"
                  onPress={() => handleAdvanceStatus('SHIPPED')}
                  loading={updateStatusMut.isPending}
                />
              )}
              {order.status === 'SHIPPED' && (
                <Button
                  title="Mark as Delivered"
                  onPress={() => handleAdvanceStatus('DELIVERED')}
                  loading={updateStatusMut.isPending}
                />
              )}
              {order.status === 'PENDING' && (
                <Button
                  title="Decline / Cancel Order"
                  variant="danger"
                  onPress={confirmCancel}
                  loading={cancelOrderMut.isPending}
                />
              )}
            </View>
          </View>
        )}

        {/* ── Actions: Buyer Cancellation ────────────────── */}
        {isBuyer && order.status === 'PENDING' && (
          <View style={{ marginTop: spacing.sm }}>
            <Button
              title="Cancel Order"
              variant="danger"
              onPress={confirmCancel}
              loading={cancelOrderMut.isPending}
            />
          </View>
        )}

        {/* ── Chat Connection Card ──────────────────────── */}
        <View style={[styles.card, shadow.sm, { marginTop: spacing.sm }]}>
          <Text style={styles.sectionTitle}>
            {isBuyer ? 'Seller Connection' : 'Buyer Connection'}
          </Text>
          <Text style={{ fontSize: fontSize.xs, color: colors.gray500, marginBottom: spacing.md }}>
            {order.status === 'COMPLETED'
              ? '🎉 Order is finished! Buyer and seller are connected.'
              : 'Direct messaging between buyer and seller.'}
          </Text>
          <Button
            title={`Chat with ${isBuyer ? 'Seller' : 'Buyer'} (${otherUser.firstName})`}
            variant="secondary"
            onPress={handleOpenChat}
            loading={openingChat}
          />
        </View>

        <View style={{ height: spacing['4xl'] }} />
      </ScrollView>

      {/* ── Review Modal ──────────────────────────────────── */}
      <Modal
        visible={showReviewModal}
        animationType="slide"
        transparent
        onRequestClose={() => setShowReviewModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, shadow.lg]}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Rate & Review</Text>
              <TouchableOpacity onPress={() => setShowReviewModal(false)}>
                <Ionicons name="close" size={24} color={colors.gray500} />
              </TouchableOpacity>
            </View>

            <Text style={styles.starPrompt}>Select Rating</Text>
            <View style={styles.starPicker}>
              {[1, 2, 3, 4, 5].map((star) => (
                <TouchableOpacity
                  key={star}
                  onPress={() => setRating(star)}
                  style={{ padding: spacing.xs }}
                >
                  <Ionicons
                    name={star <= rating ? 'star' : 'star-outline'}
                    size={36}
                    color="#eab308"
                  />
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.commentPrompt}>Your Review (Optional)</Text>
            <TextInput
              style={styles.reviewInput}
              placeholder="Tell others what you think about the item and seller..."
              placeholderTextColor={colors.gray400}
              value={reviewContent}
              onChangeText={setReviewContent}
              multiline
              numberOfLines={4}
            />

            <Button
              title={createReviewMut.isPending ? 'Submitting…' : 'Submit Review'}
              onPress={handleSubmitReview}
              loading={createReviewMut.isPending}
              style={{ marginTop: spacing.lg }}
              fullWidth
            />
          </View>
        </View>
      </Modal>

      {/* ── Receipt Full Screen Modal ──────────────────────── */}
      <Modal
        visible={!!previewImage}
        transparent
        animationType="fade"
        onRequestClose={() => setPreviewImage(null)}
      >
        <SafeAreaView style={styles.imageModalContainer}>
          <View style={styles.imageModalHeader}>
            <Text style={styles.imageModalTitle}>Payment Receipt Screenshot</Text>
            <TouchableOpacity
              style={styles.imageModalClose}
              onPress={() => setPreviewImage(null)}
            >
              <Ionicons name="close" size={24} color={colors.white} />
            </TouchableOpacity>
          </View>
          {previewImage && (
            <Image
              source={{ uri: previewImage }}
              style={styles.fullReceiptImage}
              resizeMode="contain"
            />
          )}
        </SafeAreaView>
      </Modal>

      {/* ── Reject Receipt Modal ──────────────────────────── */}
      <Modal
        visible={showRejectModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowRejectModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, shadow.lg]}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Reject Payment Receipt</Text>
              <TouchableOpacity onPress={() => setShowRejectModal(false)}>
                <Ionicons name="close" size={22} color={colors.gray500} />
              </TouchableOpacity>
            </View>
            <Text style={styles.commentPrompt}>
              Explain why this receipt cannot be verified (e.g. wrong amount, missing transaction, blurry):
            </Text>
            <TextInput
              style={styles.reviewInput}
              placeholder="e.g. Amount transferred did not match order total..."
              placeholderTextColor={colors.gray400}
              value={rejectReason}
              onChangeText={setRejectReason}
              multiline
            />
            <View style={{ flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md }}>
              <Button
                title="Cancel"
                variant="secondary"
                onPress={() => setShowRejectModal(false)}
                style={{ flex: 1 }}
              />
              <Button
                title="Reject Receipt"
                variant="danger"
                onPress={() => void handleConfirmRejectReceipt()}
                loading={rejectReceiptMut.isPending}
                style={{ flex: 1 }}
              />
            </View>
          </View>
        </View>
      </Modal>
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
    fontSize: fontSize.base,
    fontWeight: fontWeight.bold,
    color: colors.white,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
  },
  loadingText: {
    fontSize: fontSize.sm,
    color: colors.gray500,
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
  statusHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: spacing.md,
  },
  statusLabel: {
    fontSize: fontSize.xs,
    color: colors.gray400,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  statusMain: {
    fontSize: fontSize.xl,
    fontWeight: fontWeight.bold,
    color: colors.brand,
    marginTop: 2,
  },
  statusDate: {
    fontSize: fontSize.xs,
    color: colors.gray500,
  },
  stepperWrap: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: spacing.md,
    paddingHorizontal: spacing.xs,
  },
  stepItem: {
    alignItems: 'center',
    flex: 1,
  },
  stepNodeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
    justifyContent: 'center',
  },
  stepLine: {
    flex: 1,
    height: 3,
    backgroundColor: colors.gray200,
  },
  stepLineActive: {
    backgroundColor: colors.brand,
  },
  stepNode: {
    width: 26,
    height: 26,
    borderRadius: radius.full,
    backgroundColor: colors.gray200,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepNodeActive: {
    backgroundColor: colors.brand,
  },
  stepNodeCurrent: {
    borderWidth: 2,
    borderColor: colors.brand,
  },
  stepNumber: {
    fontSize: 10,
    color: colors.gray500,
    fontWeight: fontWeight.bold,
  },
  stepLabel: {
    fontSize: 11,
    color: colors.gray400,
    marginTop: 6,
    textAlign: 'center',
  },
  stepLabelActive: {
    color: colors.gray700,
    fontWeight: fontWeight.semibold,
  },
  stepLabelCurrent: {
    color: colors.brand,
    fontWeight: fontWeight.bold,
  },
  cancelledBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: '#fee2e2',
    padding: spacing.md,
    borderRadius: radius.md,
    marginTop: spacing.sm,
  },
  cancelledText: {
    flex: 1,
    fontSize: fontSize.xs,
    color: colors.red500,
  },
  sectionTitle: {
    fontSize: fontSize.base,
    fontWeight: fontWeight.bold,
    color: colors.gray900,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    marginBottom: spacing.sm,
  },
  itemRow: {
    flexDirection: 'row',
    gap: spacing.md,
    marginTop: spacing.sm,
    alignItems: 'center',
  },
  itemImage: {
    width: 68,
    height: 68,
    borderRadius: radius.lg,
    backgroundColor: colors.gray100,
  },
  itemPlaceholder: {
    width: 68,
    height: 68,
    borderRadius: radius.lg,
    backgroundColor: colors.gray100,
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemDetails: { flex: 1, gap: 2 },
  itemTitle: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.semibold,
    color: colors.gray900,
  },
  itemPrice: {
    fontSize: fontSize.base,
    fontWeight: fontWeight.bold,
    color: colors.brand,
  },
  tapHintRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    marginTop: 2,
  },
  tapHint: {
    fontSize: fontSize.xs,
    color: colors.brand,
    fontWeight: fontWeight.medium,
  },
  addrName: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.bold,
    color: colors.gray700,
  },
  addrLine: {
    fontSize: fontSize.xs,
    color: colors.gray500,
    marginTop: 2,
  },
  notesBox: {
    backgroundColor: colors.gray50,
    padding: spacing.sm,
    borderRadius: radius.md,
    marginTop: spacing.sm,
  },
  notesLabel: {
    fontSize: 10,
    fontWeight: fontWeight.bold,
    color: colors.gray500,
  },
  notesText: {
    fontSize: fontSize.xs,
    color: colors.gray700,
    marginTop: 1,
  },
  contactRow: {
    flexDirection: 'row',
    gap: spacing.md,
    alignItems: 'center',
    marginTop: spacing.xs,
  },
  contactAvatar: {
    width: 44,
    height: 44,
    borderRadius: radius.full,
    backgroundColor: colors.brandLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitial: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.bold,
    color: colors.brand,
  },
  contactName: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.bold,
    color: colors.gray900,
  },
  contactPhone: {
    fontSize: fontSize.xs,
    color: colors.gray500,
    marginTop: 1,
  },
  ratingStarsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: spacing.xs,
  },
  ratingNum: {
    fontSize: fontSize.xs,
    fontWeight: fontWeight.bold,
    color: colors.gray500,
    marginLeft: 4,
  },
  reviewComment: {
    fontSize: fontSize.sm,
    fontStyle: 'italic',
    color: colors.gray700,
    marginTop: spacing.sm,
  },
  reviewPromptTitle: {
    fontSize: fontSize.base,
    fontWeight: fontWeight.bold,
    color: colors.gray900,
    marginTop: spacing.xs,
  },
  reviewPromptSub: {
    fontSize: fontSize.xs,
    color: colors.gray500,
    textAlign: 'center',
    marginTop: 2,
  },
  actionsCol: {
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    padding: spacing.lg,
  },
  modalContent: {
    backgroundColor: colors.card,
    borderRadius: radius['2xl'],
    padding: spacing.xl,
    borderWidth: isDark ? 1 : 0,
    borderColor: colors.borderSubtle,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  modalTitle: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.bold,
    color: colors.gray900,
  },
  starPrompt: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.semibold,
    color: colors.gray700,
    marginTop: spacing.lg,
    textAlign: 'center',
  },
  starPicker: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: spacing.xs,
    marginTop: spacing.sm,
  },
  commentPrompt: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.semibold,
    color: colors.gray700,
    marginTop: spacing.lg,
    marginBottom: spacing.xs,
  },
  reviewInput: {
    borderWidth: 1.5,
    borderColor: colors.gray200,
    backgroundColor: colors.inputBg,
    borderRadius: radius.md,
    padding: spacing.md,
    fontSize: fontSize.sm,
    color: colors.gray900,
    minHeight: 80,
    textAlignVertical: 'top',
  },
  // ── Payment & Receipt Styles ────────────────────────
  badgePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderRadius: radius.full,
  },
  badgeText: {
    fontSize: fontSize.xs,
    fontWeight: fontWeight.bold,
  },
  paymentAmountRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.gray100,
    marginBottom: spacing.sm,
  },
  paymentAmountLabel: {
    fontSize: fontSize.sm,
    color: colors.gray500,
  },
  paymentAmountValue: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.bold,
    color: colors.brand,
  },
  verifiedPaymentBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.brandLight,
    padding: spacing.md,
    borderRadius: radius.lg,
    marginVertical: spacing.xs,
  },
  verifiedPaymentTitle: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.bold,
    color: colors.brand,
  },
  verifiedPaymentSub: {
    fontSize: fontSize.xs,
    color: colors.gray500,
    marginTop: 2,
  },
  receiptContainer: {
    marginTop: spacing.sm,
  },
  receiptSectionTitle: {
    fontSize: fontSize.xs,
    fontWeight: fontWeight.bold,
    color: colors.gray700,
    marginBottom: spacing.xs,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  receiptPreviewWrap: {
    borderRadius: radius.lg,
    overflow: 'hidden',
    position: 'relative',
    height: 180,
    backgroundColor: colors.gray100,
    borderWidth: 1.5,
    borderColor: colors.gray200,
  },
  receiptThumbnail: {
    width: '100%',
    height: '100%',
  },
  receiptOverlayPill: {
    position: 'absolute',
    bottom: spacing.sm,
    alignSelf: 'center',
    backgroundColor: 'rgba(0,0,0,0.7)',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radius.full,
  },
  receiptOverlayText: {
    color: colors.white,
    fontSize: fontSize.xs,
    fontWeight: fontWeight.bold,
  },
  txRefText: {
    fontSize: fontSize.xs,
    color: colors.gray500,
    marginTop: spacing.xs,
  },
  rejectedBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.red50,
    padding: spacing.md,
    borderRadius: radius.lg,
    marginVertical: spacing.xs,
  },
  rejectedTitle: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.bold,
    color: colors.red500,
  },
  rejectedSub: {
    fontSize: fontSize.xs,
    color: colors.gray700,
    marginTop: 2,
  },
  sellerVerifyBox: {
    marginTop: spacing.md,
    padding: spacing.md,
    backgroundColor: colors.gray50,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.gray200,
  },
  sellerVerifyPrompt: {
    fontSize: fontSize.xs,
    color: colors.gray700,
    lineHeight: 18,
    marginBottom: spacing.sm,
  },
  sellerBtnRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  verifyBtn: {
    flex: 2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: colors.brand,
    paddingVertical: spacing.md,
    borderRadius: radius.lg,
  },
  verifyBtnText: {
    color: colors.white,
    fontWeight: fontWeight.bold,
    fontSize: fontSize.sm,
  },
  rejectBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    borderWidth: 1.5,
    borderColor: colors.red500,
    backgroundColor: colors.card,
    paddingVertical: spacing.md,
    borderRadius: radius.lg,
  },
  rejectBtnText: {
    color: colors.red500,
    fontWeight: fontWeight.bold,
    fontSize: fontSize.sm,
  },
  buyerUploadBox: {
    marginTop: spacing.sm,
  },
  buyerInstructionText: {
    fontSize: fontSize.xs,
    color: colors.gray500,
    lineHeight: 18,
    marginBottom: spacing.sm,
  },
  txInput: {
    borderWidth: 1.5,
    borderColor: colors.gray200,
    backgroundColor: colors.inputBg,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    fontSize: fontSize.sm,
    color: colors.gray900,
    marginBottom: spacing.sm,
  },
  buyerPendingNotice: {
    fontSize: fontSize.xs,
    color: '#D97706',
    fontWeight: fontWeight.semibold,
    lineHeight: 18,
    marginBottom: spacing.xs,
  },
  imageModalContainer: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.92)',
  },
  imageModalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
  },
  imageModalTitle: {
    color: colors.white,
    fontSize: fontSize.base,
    fontWeight: fontWeight.bold,
  },
  imageModalClose: {
    width: 36,
    height: 36,
    borderRadius: radius.full,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  fullReceiptImage: {
    flex: 1,
    width: '100%',
    height: '100%',
  },
})
