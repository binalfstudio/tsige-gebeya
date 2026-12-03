import React, { useState, useEffect } from 'react'
import {
  View, Text, ScrollView, StyleSheet, Alert,
  TouchableOpacity, KeyboardAvoidingView, Platform, ActivityIndicator,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'
import { useListing, useUpdateListing } from '@/hooks/useListings'
import { useCategoryTree } from '@/hooks/useCategories'
import { useLocationTree } from '@/hooks/useLocations'
import { Button } from '@/components/ui/Button'
import { Input }  from '@/components/ui/Input'
import { spacing, radius, fontSize, fontWeight, type ThemeColors } from '@/components/ui/theme'
import { useTheme, useThemedStyles } from '@/theme/ThemeContext'
import { getApiError } from '@/lib/api'
import type { RootStackProps } from '@/navigation/types'

const CONDITIONS = [
  { value: 'NEW', label: 'New' }, { value: 'LIKE_NEW', label: 'Like New' },
  { value: 'GOOD', label: 'Good' }, { value: 'FAIR', label: 'Fair' },
  { value: 'FOR_PARTS', label: 'For Parts' },
]

export function EditListingScreen({ route, navigation }: RootStackProps<'EditListing'>) {
  const { id } = route.params
  const { colors } = useTheme()
  const styles = useThemedStyles(makeStyles)
  const { data: listing, isLoading } = useListing(id)
  const updateMut = useUpdateListing()
  const { data: catTree } = useCategoryTree()
  const { data: locTree } = useLocationTree()

  const [title,       setTitle]      = useState('')
  const [description, setDesc]       = useState('')
  const [price,       setPrice]      = useState('')
  const [condition,   setCondition]  = useState('GOOD')
  const [catId,       setCatId]      = useState('')
  const [locId,       setLocId]      = useState('')
  const [negotiable,  setNegotiable] = useState(false)

  useEffect(() => {
    if (listing) {
      setTitle(listing.title)
      setDesc(listing.description)
      setPrice(String(listing.price))
      setCondition(listing.condition)
      setCatId(listing.categoryId)
      setLocId(listing.locationId)
      setNegotiable(listing.isNegotiable)
    }
  }, [listing])

  const allCats = catTree?.flatMap((c) => [
    { value: c.id, label: c.name },
    ...(c.children?.map((ch) => ({ value: ch.id, label: `  ${ch.name}` })) ?? []),
  ]) ?? []

  const allLocs = locTree?.flatMap((r) => [
    { value: r.id, label: r.name },
    ...(r.children?.map((c) => ({ value: c.id, label: `  ${c.name}` })) ?? []),
  ]) ?? []

  function handleSave() {
    if (!title.trim() || !description.trim() || !price.trim()) {
      Alert.alert('Missing fields', 'Please fill in title, description, and price.')
      return
    }
    const priceNum = Number(price)
    if (isNaN(priceNum) || priceNum <= 0) {
      Alert.alert('Invalid price', 'Please enter a valid price greater than 0.')
      return
    }
    updateMut.mutate(
      {
        id,
        data: {
          title:       title.trim(),
          description: description.trim(),
          price:       priceNum,
          condition,
          categoryId:  catId || undefined,
          locationId:  locId || undefined,
          isNegotiable: negotiable,
        },
      },
      {
        onSuccess: () => Alert.alert('✅ Saved', 'Your listing has been updated.', [
          { text: 'OK', onPress: () => navigation.goBack() },
        ]),
        onError: (err) => Alert.alert('Error', getApiError(err).message),
      },
    )
  }

  if (isLoading) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <ActivityIndicator size="large" color={colors.brand} style={styles.loader} />
      </SafeAreaView>
    )
  }

  if (!listing) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <View style={styles.center}>
          <Text style={styles.errorText}>Listing not found</Text>
        </View>
      </SafeAreaView>
    )
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color={colors.gray700} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Edit Listing</Text>
        <View style={{ width: 38 }} />
      </View>

      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">

          {/* Basic Info */}
          <View style={styles.card}>
            <Text style={styles.cardLabel}>LISTING DETAILS</Text>
            <Input label="Title" placeholder="What are you selling?" value={title} onChangeText={setTitle} />
            <Input
              label="Description"
              placeholder="Describe your item in detail…"
              value={description}
              onChangeText={setDesc}
              multiline
              numberOfLines={4}
              style={styles.multiline}
            />
            <Input label="Price (ETB)" placeholder="e.g. 5000" value={price} onChangeText={setPrice} keyboardType="numeric" />
          </View>

          {/* Condition */}
          <View style={styles.card}>
            <Text style={styles.cardLabel}>CONDITION</Text>
            <View style={styles.condRow}>
              {CONDITIONS.map((c) => (
                <TouchableOpacity
                  key={c.value}
                  style={[styles.condBtn, condition === c.value && styles.condBtnActive]}
                  onPress={() => setCondition(c.value)}
                >
                  <Text style={[styles.condText, condition === c.value && styles.condTextActive]}>
                    {c.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Negotiable toggle */}
          <TouchableOpacity style={styles.toggleRow} onPress={() => setNegotiable((v) => !v)}>
            <Text style={styles.toggleLabel}>Price is negotiable</Text>
            <View style={[styles.toggle, negotiable && styles.toggleOn]}>
              <View style={[styles.toggleThumb, negotiable && styles.toggleThumbOn]} />
            </View>
          </TouchableOpacity>

          {/* Category */}
          {allCats.length > 0 && (
            <View style={styles.card}>
              <Text style={styles.cardLabel}>CATEGORY</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
                {allCats.map((c) => (
                  <TouchableOpacity
                    key={c.value}
                    style={[styles.chip, catId === c.value && styles.chipActive]}
                    onPress={() => setCatId(c.value)}
                  >
                    <Text style={[styles.chipText, catId === c.value && styles.chipTextActive]}>
                      {c.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          )}

          {/* Location */}
          {allLocs.length > 0 && (
            <View style={styles.card}>
              <Text style={styles.cardLabel}>LOCATION</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
                {allLocs.map((l) => (
                  <TouchableOpacity
                    key={l.value}
                    style={[styles.chip, locId === l.value && styles.chipActive]}
                    onPress={() => setLocId(l.value)}
                  >
                    <Text style={[styles.chipText, locId === l.value && styles.chipTextActive]}>
                      {l.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          )}

          <Button
            title={updateMut.isPending ? 'Saving…' : 'Save Changes'}
            onPress={handleSave}
            loading={updateMut.isPending}
            fullWidth
            style={styles.saveBtn}
          />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}

const makeStyles = (colors: ThemeColors) => StyleSheet.create({
  safe:           { flex: 1, backgroundColor: colors.gray50 },
  flex:           { flex: 1 },
  loader:         { marginTop: 60 },
  center:         { flex: 1, alignItems: 'center', justifyContent: 'center' },
  errorText:      { fontSize: fontSize.base, color: colors.gray500 },
  header:         { flexDirection: 'row', alignItems: 'center', padding: spacing.md, backgroundColor: colors.card, borderBottomWidth: 1, borderBottomColor: colors.gray200 },
  backBtn:        { padding: spacing.xs },
  headerTitle:    { flex: 1, fontSize: fontSize.lg, fontWeight: fontWeight.bold, color: colors.gray900, marginLeft: spacing.sm },
  container:      { padding: spacing.md, gap: spacing.md, paddingBottom: spacing['3xl'] },
  card:           { backgroundColor: colors.card, borderRadius: radius.lg, padding: spacing.md, borderWidth: 1, borderColor: colors.gray200, gap: spacing.sm },
  cardLabel:      { fontSize: fontSize.xs, fontWeight: fontWeight.bold, color: colors.gray400, letterSpacing: 0.8 },
  multiline:      { height: 100, textAlignVertical: 'top', paddingTop: spacing.sm },
  condRow:        { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  condBtn:        { paddingHorizontal: spacing.md, paddingVertical: spacing.xs + 2, borderRadius: radius.full, backgroundColor: colors.gray100, borderWidth: 1, borderColor: 'transparent' },
  condBtnActive:  { backgroundColor: colors.brandLight, borderColor: colors.brand },
  condText:       { fontSize: fontSize.sm, color: colors.gray700 },
  condTextActive: { color: colors.brand, fontWeight: fontWeight.semibold },
  toggleRow:      { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.card, padding: spacing.md, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.gray200 },
  toggleLabel:    { flex: 1, fontSize: fontSize.base, color: colors.gray900 },
  toggle:         { width: 44, height: 24, borderRadius: 12, backgroundColor: colors.gray300, padding: 2 },
  toggleOn:       { backgroundColor: colors.brand },
  toggleThumb:    { width: 20, height: 20, borderRadius: 10, backgroundColor: colors.white },
  toggleThumbOn:  { transform: [{ translateX: 20 }] },
  chips:          { gap: spacing.sm, paddingVertical: spacing.xs },
  chip:           { paddingHorizontal: spacing.md, paddingVertical: spacing.xs + 2, borderRadius: radius.full, backgroundColor: colors.gray100, borderWidth: 1, borderColor: 'transparent' },
  chipActive:     { backgroundColor: colors.brandLight, borderColor: colors.brand },
  chipText:       { fontSize: fontSize.sm, color: colors.gray700 },
  chipTextActive: { color: colors.brand, fontWeight: fontWeight.semibold },
  saveBtn:        { marginTop: spacing.sm },
})
