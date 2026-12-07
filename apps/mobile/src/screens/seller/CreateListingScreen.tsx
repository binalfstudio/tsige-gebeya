import React, { useState } from 'react'
import {
  View, Text, ScrollView, StyleSheet, Alert,
  TouchableOpacity, Image, KeyboardAvoidingView, Platform, ActivityIndicator,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'
import * as ImagePicker from 'expo-image-picker'
import { useCreateListing, usePublishListing } from '@/hooks/useListings'
import { useCategoryTree } from '@/hooks/useCategories'
import { useLocationTree } from '@/hooks/useLocations'
import { useMe } from '@/hooks/useAuth'
import { Button } from '@/components/ui/Button'
import { Input }  from '@/components/ui/Input'
import { spacing, radius, fontSize, fontWeight, type ThemeColors } from '@/components/ui/theme'
import { useTheme, useThemedStyles } from '@/theme/ThemeContext'
import { getApiError, tokenStorage, API_URL } from '@/lib/api'
import type { RootStackProps } from '@/navigation/types'
import type { NativeStackNavigationProp } from '@react-navigation/native-stack'
import type { RootStackParamList } from '@/navigation/types'

type Nav = NativeStackNavigationProp<RootStackParamList>

const CONDITIONS = [
  { value: 'NEW', label: 'New' }, { value: 'LIKE_NEW', label: 'Like New' },
  { value: 'GOOD', label: 'Good' }, { value: 'FAIR', label: 'Fair' },
  { value: 'FOR_PARTS', label: 'For Parts' },
]

export function CreateListingScreen({ navigation }: RootStackProps<'CreateListing'>) {
  const nav        = navigation as unknown as Nav
  const { colors } = useTheme()
  const styles     = useThemedStyles(makeStyles)
  const createMut  = useCreateListing()
  const publishMut = usePublishListing()

  const { data: catTree } = useCategoryTree()
  const { data: locTree } = useLocationTree()

  // Guard: redirect to BecomeSeller if user is not a SELLER.
  // We use `isFetched` (not isLoading) so we only act once the first
  // successful fetch completes — avoids redirecting on cache-invalidation refetches.
  const { data: user, isFetched: userFetched } = useMe()
  React.useEffect(() => {
    if (userFetched && user && !user.roles.includes('SELLER')) {
      navigation.replace('BecomeSeller')
    }
  }, [user, userFetched, navigation])

  const [step,        setStep]        = useState<'details' | 'images' | 'done'>('details')
  const [listingId,   setListingId]   = useState('')
  const [images,      setImages]      = useState<Array<{ uri: string; uploaded: boolean }>>([])

  const [uploading,   setUploading]   = useState(false)

  // Form state
  const [title,       setTitle]       = useState('')
  const [description, setDesc]        = useState('')
  const [price,       setPrice]       = useState('')
  const [condition,   setCondition]   = useState('GOOD')
  const [catId,       setCatId]       = useState('')
  const [locId,       setLocId]       = useState('')
  const [negotiable,  setNegotiable]  = useState(false)

  // Flat cat/loc arrays for pickers
  const allCats = catTree?.flatMap((c) => [{ value: c.id, label: c.name, indent: false }, ...(c.children?.map((ch) => ({ value: ch.id, label: ch.name, indent: true })) ?? [])]) ?? []
  const allLocs = locTree?.flatMap((r) => [{ value: r.id, label: r.name, indent: false }, ...(r.children?.map((c) => ({ value: c.id, label: c.name, indent: true })) ?? [])]) ?? []

  async function pickImage() {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync()
    if (!perm.granted) {
      Alert.alert('Permission needed', 'Please allow access to your photo library.')
      return
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.8,
      allowsMultipleSelection: true,
      selectionLimit: 10 - images.length,
    })
    if (!result.canceled) {
      setImages(prev => [...prev, ...result.assets.map(a => ({ uri: a.uri, uploaded: false }))])
    }
  }

  async function handleSaveDraft() {
    if (!title.trim() || !description.trim() || !price.trim() || !catId || !locId) {
      Alert.alert('Missing fields', 'Please fill in title, description, price, category, and location.')
      return
    }
    if (isNaN(Number(price)) || Number(price) <= 0) {
      Alert.alert('Invalid price', 'Please enter a valid price.')
      return
    }
    createMut.mutate({
      title: title.trim(), description: description.trim(),
      price: Number(price), condition, categoryId: catId, locationId: locId,
      isNegotiable: negotiable,
    }, {
      onSuccess: (listing) => {
        setListingId(listing.id)
        setStep('images')
      },
      onError: (err) => Alert.alert('Error', getApiError(err).message),
    })
  }

  async function handleUploadImages() {
    const pending = images.filter(i => !i.uploaded)
    if (pending.length === 0) { setStep('done'); return }

    setUploading(true)
    let uploadedAny = false

    for (const img of pending) {
      try {
        const formData = new FormData()
        const filename = img.uri.split('/').pop() ?? 'image.jpg'
        const ext      = (/\.(\w+)$/.exec(filename) ?? [])[1] ?? 'jpg'
        const type     = `image/${ext === 'jpg' ? 'jpeg' : ext}`
        // React Native FormData accepts the object-style blob for files
        formData.append('image', { uri: img.uri, name: filename, type } as unknown as Blob)

        const token = await tokenStorage.getAccess()
        const res   = await fetch(`${API_URL}/listings/${listingId}/images/upload`, {
          method:  'POST',
          headers: { Authorization: `Bearer ${token ?? ''}` },
          body:    formData,
        })
        if (res.ok) {
          setImages(prev => prev.map(i => i.uri === img.uri ? { ...i, uploaded: true } : i))
          uploadedAny = true
        }
      } catch {
        // continue to next image
      }
    }

    setUploading(false)

    if (!uploadedAny && images.length > 0) {
      Alert.alert(
        'Photos Not Uploaded',
        'Could not upload photos. Your listing will be saved without photos.',
        [{ text: 'Continue Anyway', onPress: () => setStep('done') }],
      )
      return
    }
    setStep('done')
  }

  async function handlePublish() {
    publishMut.mutate(listingId, {
      onSuccess: () => {
        Alert.alert(
          '⏳ Sent for Admin Verification',
          'Your product has been submitted to the admin. Once verified and approved, it will appear live in the app.',
          [
            { text: 'View My Listings', onPress: () => { navigation.replace('MyListings') } },
            { text: 'Go Home',          onPress: () => { navigation.navigate('Main') } },
          ],
        )
      },
      onError: (err) => Alert.alert('Error', getApiError(err).message),
    })
  }

  function ConditionChip({ value, label }: { value: string; label: string }) {
    return (
      <TouchableOpacity
        style={[styles.chip, condition === value && styles.chipActive]}
        onPress={() => setCondition(value)}
      >
        <Text style={[styles.chipText, condition === value && styles.chipTextActive]}>{label}</Text>
      </TouchableOpacity>
    )
  }

  // Show spinner while user data loads (avoid premature SELLER check)
  if (!userFetched || !user) {
    return (
      <SafeAreaView style={[styles.safe, { alignItems: 'center', justifyContent: 'center' }]} edges={['bottom']}>
        <ActivityIndicator size="large" color={colors.brand} />
      </SafeAreaView>
    )
  }

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      {/* Progress */}
      <View style={styles.progress}>
        {['Details', 'Photos', 'Publish'].map((s, i) => {
          const stepIndex = step === 'details' ? 0 : step === 'images' ? 1 : 2
          return (
            <React.Fragment key={s}>
              <View style={styles.progressStep}>
                <View style={[styles.progressDot, i <= stepIndex && styles.progressDotActive]}>
                  <Text style={[styles.progressDotText, i <= stepIndex && styles.progressDotTextActive]}>{i + 1}</Text>
                </View>
                <Text style={[styles.progressLabel, i <= stepIndex && styles.progressLabelActive]}>{s}</Text>
              </View>
              {i < 2 && <View style={[styles.progressLine, i < stepIndex && styles.progressLineActive]} />}
            </React.Fragment>
          )
        })}
      </View>

      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">

          {/* ── Step 1: Details ───────────────────── */}
          {step === 'details' && (
            <View style={styles.form}>
              <View style={styles.stepHeader}>
                <Text style={styles.stepTitle}>Listing Details</Text>
                <TouchableOpacity style={styles.aiBtn} onPress={() => nav.navigate('AIAssistant')}>
                  <Ionicons name="sparkles" size={14} color={colors.brand} />
                  <Text style={styles.aiBtnText}>AI Help</Text>
                </TouchableOpacity>
              </View>

              {/* Category */}
              <View>
                <Text style={styles.label}>Category *</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipsRow}>
                  {allCats.map((c) => (
                    <TouchableOpacity
                      key={c.value}
                      style={[styles.chip, catId === c.value && styles.chipActive, c.indent && styles.chipIndent]}
                      onPress={() => setCatId(c.value)}
                    >
                      <Text style={[styles.chipText, catId === c.value && styles.chipTextActive]}>{c.label}</Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>

              {/* Location */}
              <View>
                <Text style={styles.label}>Location *</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipsRow}>
                  {allLocs.map((l) => (
                    <TouchableOpacity
                      key={l.value}
                      style={[styles.chip, locId === l.value && styles.chipActive, l.indent && styles.chipIndent]}
                      onPress={() => setLocId(l.value)}
                    >
                      <Text style={[styles.chipText, locId === l.value && styles.chipTextActive]}>{l.label}</Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>

              <Input label="Title *" placeholder="e.g. Samsung Galaxy S24 — Black" value={title} onChangeText={setTitle} />
              <Input label="Description *" placeholder="Describe your item…" value={description} onChangeText={setDesc} multiline numberOfLines={4} style={styles.multiline} />

              <View style={styles.priceRow}>
                <View style={styles.priceInput}>
                  <Input label="Price (ETB) *" placeholder="e.g. 45000" value={price} onChangeText={setPrice} keyboardType="numeric" />
                </View>
                <TouchableOpacity
                  style={[styles.negToggle, negotiable && styles.negToggleActive]}
                  onPress={() => setNegotiable(v => !v)}
                >
                  <Ionicons name={negotiable ? 'checkmark-circle' : 'ellipse-outline'} size={16} color={negotiable ? colors.brand : colors.gray400} />
                  <Text style={[styles.negText, negotiable && styles.negTextActive]}>Negotiable</Text>
                </TouchableOpacity>
              </View>

              <View>
                <Text style={styles.label}>Condition *</Text>
                <View style={styles.condRow}>
                  {CONDITIONS.map((c) => <ConditionChip key={c.value} {...c} />)}
                </View>
              </View>

              <Button title={createMut.isPending ? 'Saving…' : 'Save & Add Photos →'} onPress={() => void handleSaveDraft()} loading={createMut.isPending} fullWidth />
            </View>
          )}

          {/* ── Step 2: Images ────────────────────── */}
          {step === 'images' && (
            <View style={styles.form}>
              <Text style={styles.stepTitle}>Add Photos</Text>
              <Text style={styles.stepHint}>At least 1 photo required to publish</Text>

              {/* Image grid */}
              <View style={styles.imgGrid}>
                {images.map((img, i) => (
                  <View key={i} style={styles.imgWrap}>
                    <Image source={{ uri: img.uri }} style={styles.imgThumb} />
                    {img.uploaded && (
                      <View style={styles.uploadedBadge}>
                        <Ionicons name="checkmark" size={12} color={colors.white} />
                      </View>
                    )}
                    <TouchableOpacity
                      style={styles.removeImg}
                      onPress={() => setImages(prev => prev.filter((_, j) => j !== i))}
                    >
                      <Ionicons name="close" size={12} color={colors.white} />
                    </TouchableOpacity>
                  </View>
                ))}
                {images.length < 10 && (
                  <TouchableOpacity style={styles.addImgBtn} onPress={() => void pickImage()}>
                    <Ionicons name="camera-outline" size={28} color={colors.gray400} />
                    <Text style={styles.addImgText}>Add Photo</Text>
                  </TouchableOpacity>
                )}
              </View>

              <View style={styles.btnRow}>
                <Button
                  title={uploading ? 'Uploading…' : images.length === 0 ? 'Skip (No Photos)' : `Upload ${images.length} Photo${images.length > 1 ? 's' : ''}`}
                  onPress={() => void handleUploadImages()}
                  loading={uploading}
                  fullWidth
                  variant={images.length === 0 ? 'secondary' : 'primary'}
                />
              </View>
            </View>
          )}

          {/* ── Step 3: Submit for Verification ──────── */}
          {step === 'done' && (
            <View style={[styles.form, styles.doneWrap]}>
              <View style={styles.doneIcon}>
                <Ionicons name="shield-checkmark" size={60} color={colors.brand} />
              </View>
              <Text style={styles.doneTitle}>Ready for Verification!</Text>
              <Text style={styles.doneHint}>
                {images.filter(i => i.uploaded).length > 0
                  ? `${images.filter(i => i.uploaded).length} photo(s) added. Submit to admin for verification before going live.`
                  : 'Your draft is saved. Submit to admin for verification (at least 1 photo is required).'}
              </Text>
              <Button title={publishMut.isPending ? 'Submitting…' : 'Submit for Admin Approval'} onPress={() => void handlePublish()} loading={publishMut.isPending} fullWidth />
              <Button title="Save as Draft" onPress={() => navigation.navigate('Main')} variant="ghost" fullWidth />
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}

const makeStyles = (colors: ThemeColors) => StyleSheet.create({
  safe:               { flex: 1, backgroundColor: colors.surface },
  flex:               { flex: 1 },
  progress:           { flexDirection: 'row', alignItems: 'center', padding: spacing.lg, backgroundColor: colors.card, borderBottomWidth: 1, borderBottomColor: colors.gray100 },
  progressStep:       { alignItems: 'center', gap: 3 },
  progressDot:        { width: 26, height: 26, borderRadius: radius.full, backgroundColor: colors.gray200, alignItems: 'center', justifyContent: 'center' },
  progressDotActive:  { backgroundColor: colors.brand },
  progressDotText:    { fontSize: fontSize.xs, fontWeight: fontWeight.bold, color: colors.gray400 },
  progressDotTextActive:{ color: colors.white },
  progressLabel:      { fontSize: 10, color: colors.gray400 },
  progressLabelActive:{ color: colors.brand, fontWeight: fontWeight.medium },
  progressLine:       { flex: 1, height: 2, backgroundColor: colors.gray200, marginBottom: spacing.lg },
  progressLineActive: { backgroundColor: colors.brand },
  container:          { padding: spacing.lg, paddingBottom: spacing['3xl'] },
  form:               { gap: spacing.md },
  stepTitle:          { fontSize: fontSize.lg, fontWeight: fontWeight.bold, color: colors.gray900 },
  stepHint:           { fontSize: fontSize.sm, color: colors.gray400 },
  stepHeader:         { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  aiBtn:              { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: colors.brandLight, paddingHorizontal: spacing.sm, paddingVertical: 5, borderRadius: radius.full },
  aiBtnText:          { fontSize: fontSize.xs, color: colors.brand, fontWeight: fontWeight.semibold },
  label:              { fontSize: fontSize.sm, fontWeight: fontWeight.medium, color: colors.gray700, marginBottom: 5 },
  chipsRow:           { flexDirection: 'row', gap: spacing.sm, paddingVertical: 4 },
  chip:               { paddingHorizontal: spacing.md, paddingVertical: spacing.xs + 1, borderRadius: radius.full, backgroundColor: colors.gray100, borderWidth: 1, borderColor: 'transparent' },
  chipActive:         { backgroundColor: colors.brandLight, borderColor: colors.brand },
  chipIndent:         { opacity: 0.9 },
  chipText:           { fontSize: fontSize.xs, color: colors.gray700, fontWeight: fontWeight.medium },
  chipTextActive:     { color: colors.brand, fontWeight: fontWeight.semibold },
  multiline:          { height: 90, textAlignVertical: 'top', paddingTop: spacing.sm },
  priceRow:           { flexDirection: 'row', gap: spacing.sm, alignItems: 'flex-end' },
  priceInput:         { flex: 1 },
  negToggle:          { flexDirection: 'row', alignItems: 'center', gap: 4, paddingBottom: 12, paddingHorizontal: spacing.sm },
  negToggleActive:    {},
  negText:            { fontSize: fontSize.xs, color: colors.gray400 },
  negTextActive:      { color: colors.brand },
  condRow:            { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  imgGrid:            { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  imgWrap:            { width: 90, height: 90, position: 'relative' },
  imgThumb:           { width: 90, height: 90, borderRadius: radius.md, backgroundColor: colors.gray100 },
  uploadedBadge:      { position: 'absolute', bottom: 4, right: 4, width: 18, height: 18, borderRadius: radius.full, backgroundColor: colors.brand, alignItems: 'center', justifyContent: 'center' },
  removeImg:          { position: 'absolute', top: 4, right: 4, width: 18, height: 18, borderRadius: radius.full, backgroundColor: 'rgba(0,0,0,0.5)', alignItems: 'center', justifyContent: 'center' },
  addImgBtn:          { width: 90, height: 90, borderRadius: radius.md, borderWidth: 2, borderColor: colors.gray200, borderStyle: 'dashed', alignItems: 'center', justifyContent: 'center', gap: 3 },
  addImgText:         { fontSize: 10, color: colors.gray400 },
  btnRow:             { gap: spacing.sm },
  doneWrap:           { alignItems: 'center', paddingTop: spacing['3xl'] },
  doneIcon:           { marginBottom: spacing.md },
  doneTitle:          { fontSize: fontSize.xl, fontWeight: fontWeight.bold, color: colors.gray900, textAlign: 'center' },
  doneHint:           { fontSize: fontSize.sm, color: colors.gray500, textAlign: 'center', lineHeight: 20, marginBottom: spacing.lg },
})
