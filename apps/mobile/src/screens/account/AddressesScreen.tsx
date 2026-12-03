// =============================================================
// AddressesScreen — manage saved delivery addresses
// =============================================================

import React, { useState } from 'react'
import {
  View, Text, StyleSheet, TouchableOpacity, FlatList,
  Alert, ActivityIndicator, Modal, ScrollView, KeyboardAvoidingView, Platform,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'
import { useNavigation } from '@react-navigation/native'
import {
  useAddresses, useCreateAddress, useUpdateAddress,
  useDeleteAddress, useSetDefaultAddress,
} from '@/hooks/useAddresses'
import type { Address, CreateAddressInput } from '@/hooks/useAddresses'
import { Button } from '@/components/ui/Button'
import { Input }  from '@/components/ui/Input'
import { NetworkError } from '@/components/ui/NetworkError'
import { spacing, radius, fontSize, fontWeight, type ThemeColors } from '@/components/ui/theme'
import { useTheme, useThemedStyles } from '@/theme/ThemeContext'
import { getApiError } from '@/lib/api'

// ── Address form modal ────────────────────────────────────────

interface FormState {
  label:         string
  recipientName: string
  phone:         string
  addressLine1:  string
  addressLine2:  string
  city:          string
  region:        string
  country:       string
}

const BLANK: FormState = {
  label: '', recipientName: '', phone: '',
  addressLine1: '', addressLine2: '', city: '', region: '', country: 'Ethiopia',
}

function addressToForm(a: Address): FormState {
  return {
    label:         a.label,
    recipientName: a.recipientName,
    phone:         a.phone,
    addressLine1:  a.addressLine1,
    addressLine2:  a.addressLine2 ?? '',
    city:          a.city,
    region:        a.region,
    country:       a.country,
  }
}

interface AddressModalProps {
  visible:   boolean
  initial?:  Address
  onClose:   () => void
  onSave:    (form: FormState, id?: string) => void
  isPending: boolean
}

function AddressModal({ visible, initial, onClose, onSave, isPending }: AddressModalProps) {
  const { colors } = useTheme()
  const modal = useThemedStyles(makeModalStyles)
  const [form, setForm] = useState<FormState>(initial ? addressToForm(initial) : BLANK)

  // Reset when modal opens with new initial
  React.useEffect(() => {
    setForm(initial ? addressToForm(initial) : BLANK)
  }, [initial, visible])

  function set(key: keyof FormState) {
    return (val: string) => setForm(f => ({ ...f, [key]: val }))
  }

  function handleSubmit() {
    const required: (keyof FormState)[] = ['label', 'recipientName', 'phone', 'addressLine1', 'city', 'region']
    for (const k of required) {
      if (!form[k].trim()) {
        Alert.alert('Missing field', `Please fill in ${k.replace(/([A-Z])/g, ' $1').toLowerCase()}.`)
        return
      }
    }
    onSave(form, initial?.id)
  }

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <SafeAreaView style={modal.safe} edges={['top', 'bottom']}>
        {/* Header */}
        <View style={modal.header}>
          <TouchableOpacity onPress={onClose} style={modal.closeBtn}>
            <Ionicons name="close" size={22} color={colors.gray700} />
          </TouchableOpacity>
          <Text style={modal.title}>{initial ? 'Edit Address' : 'New Address'}</Text>
          <View style={{ width: 38 }} />
        </View>

        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <ScrollView contentContainerStyle={modal.container} keyboardShouldPersistTaps="handled">
            <Input label="Label *" placeholder="e.g. Home, Office" value={form.label} onChangeText={set('label')} />
            <Input label="Recipient Name *" placeholder="Full name" value={form.recipientName} onChangeText={set('recipientName')} />
            <Input label="Phone *" placeholder="+251..." value={form.phone} onChangeText={set('phone')} keyboardType="phone-pad" />
            <Input label="Address Line 1 *" placeholder="Street / Area" value={form.addressLine1} onChangeText={set('addressLine1')} />
            <Input label="Address Line 2" placeholder="Apt, suite, etc. (optional)" value={form.addressLine2} onChangeText={set('addressLine2')} />
            <View style={modal.row}>
              <View style={modal.half}>
                <Input label="City *" placeholder="Addis Ababa" value={form.city} onChangeText={set('city')} />
              </View>
              <View style={modal.half}>
                <Input label="Region *" placeholder="Oromia" value={form.region} onChangeText={set('region')} />
              </View>
            </View>
            <Input label="Country" placeholder="Ethiopia" value={form.country} onChangeText={set('country')} />
            <Button
              title={isPending ? 'Saving…' : 'Save Address'}
              onPress={handleSubmit}
              loading={isPending}
              fullWidth
              style={modal.saveBtn}
            />
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </Modal>
  )
}

// ── Address card ──────────────────────────────────────────────

function AddressCard({
  address, onEdit, onDelete, onSetDefault,
}: {
  address:      Address
  onEdit:       (a: Address) => void
  onDelete:     (id: string) => void
  onSetDefault: (id: string) => void
}) {
  const { colors } = useTheme()
  const card = useThemedStyles(makeCardStyles)
  return (
    <View style={card.wrap}>
      <View style={card.topRow}>
        <View style={card.labelRow}>
          <Ionicons name="location-outline" size={16} color={colors.brand} />
          <Text style={card.label}>{address.label}</Text>
          {address.isDefault && (
            <View style={card.defaultBadge}>
              <Text style={card.defaultText}>Default</Text>
            </View>
          )}
        </View>
        <View style={card.actions}>
          <TouchableOpacity onPress={() => onEdit(address)} style={card.actionBtn}>
            <Ionicons name="pencil-outline" size={16} color={colors.gray500} />
          </TouchableOpacity>
          <TouchableOpacity onPress={() => onDelete(address.id)} style={card.actionBtn}>
            <Ionicons name="trash-outline" size={16} color={colors.red500} />
          </TouchableOpacity>
        </View>
      </View>
      <Text style={card.name}>{address.recipientName}</Text>
      <Text style={card.line}>{address.addressLine1}{address.addressLine2 ? `, ${address.addressLine2}` : ''}</Text>
      <Text style={card.line}>{address.city}, {address.region}, {address.country}</Text>
      <Text style={card.phone}>{address.phone}</Text>
      {!address.isDefault && (
        <TouchableOpacity style={card.setDefaultBtn} onPress={() => onSetDefault(address.id)}>
          <Text style={card.setDefaultText}>Set as default</Text>
        </TouchableOpacity>
      )}
    </View>
  )
}

// ── Main screen ───────────────────────────────────────────────

export function AddressesScreen() {
  const nav         = useNavigation()
  const { colors }  = useTheme()
  const styles      = useThemedStyles(makeStyles)
  const { data: addresses, isLoading, isError, refetch } = useAddresses()
  const createMut   = useCreateAddress()
  const updateMut   = useUpdateAddress()
  const deleteMut   = useDeleteAddress()
  const defaultMut  = useSetDefaultAddress()

  const [modalOpen,   setModalOpen]   = useState(false)
  const [editTarget,  setEditTarget]  = useState<Address | undefined>()

  const isMutating = createMut.isPending || updateMut.isPending

  function openCreate() { setEditTarget(undefined); setModalOpen(true) }
  function openEdit(a: Address) { setEditTarget(a); setModalOpen(true) }

  function handleSave(form: FormState, id?: string) {
    const payload: CreateAddressInput = {
      label:         form.label.trim(),
      recipientName: form.recipientName.trim(),
      phone:         form.phone.trim(),
      addressLine1:  form.addressLine1.trim(),
      addressLine2:  form.addressLine2.trim() || null,
      city:          form.city.trim(),
      region:        form.region.trim(),
      country:       form.country.trim() || 'Ethiopia',
    } as CreateAddressInput

    if (id) {
      updateMut.mutate({ id, ...payload }, {
        onSuccess: () => setModalOpen(false),
        onError: (err) => Alert.alert('Error', getApiError(err).message),
      })
    } else {
      createMut.mutate(payload, {
        onSuccess: () => setModalOpen(false),
        onError: (err) => Alert.alert('Error', getApiError(err).message),
      })
    }
  }

  function handleDelete(id: string) {
    Alert.alert('Delete Address', 'Remove this address?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete', style: 'destructive',
        onPress: () => deleteMut.mutate(id, {
          onError: (err) => Alert.alert('Error', getApiError(err).message),
        }),
      },
    ])
  }

  function handleSetDefault(id: string) {
    defaultMut.mutate(id, {
      onError: (err) => Alert.alert('Error', getApiError(err).message),
    })
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => nav.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color={colors.gray700} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>My Addresses</Text>
        <TouchableOpacity onPress={openCreate} style={styles.addBtn}>
          <Ionicons name="add" size={22} color={colors.brand} />
        </TouchableOpacity>
      </View>

      {isLoading ? (
        <ActivityIndicator size="large" color={colors.brand} style={styles.loader} />
      ) : isError ? (
        <NetworkError onRetry={() => void refetch()} />
      ) : (
        <FlatList
          data={addresses ?? []}
          keyExtractor={(a) => a.id}
          contentContainerStyle={styles.list}
          renderItem={({ item }) => (
            <AddressCard
              address={item}
              onEdit={openEdit}
              onDelete={handleDelete}
              onSetDefault={handleSetDefault}
            />
          )}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Ionicons name="location-outline" size={52} color={colors.gray300} />
              <Text style={styles.emptyTitle}>No addresses yet</Text>
              <Text style={styles.emptyHint}>Add your first delivery address</Text>
              <Button title="Add Address" onPress={openCreate} style={styles.emptyBtn} />
            </View>
          }
        />
      )}

      {/* FAB for add — only when there are addresses */}
      {(addresses?.length ?? 0) > 0 && (
        <TouchableOpacity style={styles.fab} onPress={openCreate} activeOpacity={0.85}>
          <Ionicons name="add" size={26} color={colors.white} />
        </TouchableOpacity>
      )}

      <AddressModal
        visible={modalOpen}
        initial={editTarget}
        onClose={() => setModalOpen(false)}
        onSave={handleSave}
        isPending={isMutating}
      />
    </SafeAreaView>
  )
}

// ── Styles ─────────────────────────────────────────────────────

const makeStyles = (colors: ThemeColors) => StyleSheet.create({
  safe:        { flex: 1, backgroundColor: colors.gray50 },
  loader:      { marginTop: 60 },
  header:      { flexDirection: 'row', alignItems: 'center', padding: spacing.md, backgroundColor: colors.card, borderBottomWidth: 1, borderBottomColor: colors.gray200 },
  backBtn:     { padding: spacing.xs },
  headerTitle: { flex: 1, fontSize: fontSize.lg, fontWeight: fontWeight.bold, color: colors.gray900, marginLeft: spacing.sm },
  addBtn:      { padding: spacing.xs },
  list:        { padding: spacing.md, gap: spacing.md, paddingBottom: 96 },
  empty:       { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing['3xl'], gap: spacing.md, marginTop: 60 },
  emptyTitle:  { fontSize: fontSize.lg, fontWeight: fontWeight.bold, color: colors.gray700 },
  emptyHint:   { fontSize: fontSize.sm, color: colors.gray500, textAlign: 'center' },
  emptyBtn:    { marginTop: spacing.sm },
  fab:         { position: 'absolute', bottom: 28, right: 20, width: 54, height: 54, borderRadius: 27, backgroundColor: colors.brand, alignItems: 'center', justifyContent: 'center', elevation: 4, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.2, shadowRadius: 4 },
})

const makeCardStyles = (colors: ThemeColors) => StyleSheet.create({
  wrap:         { backgroundColor: colors.card, borderRadius: radius.lg, padding: spacing.md, borderWidth: 1, borderColor: colors.gray200, gap: spacing.xs },
  topRow:       { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  labelRow:     { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  label:        { fontSize: fontSize.base, fontWeight: fontWeight.bold, color: colors.gray900 },
  defaultBadge: { backgroundColor: colors.brandLight, paddingHorizontal: 7, paddingVertical: 2, borderRadius: radius.full },
  defaultText:  { fontSize: 10, color: colors.brand, fontWeight: fontWeight.semibold },
  actions:      { flexDirection: 'row', gap: spacing.sm },
  actionBtn:    { padding: spacing.xs },
  name:         { fontSize: fontSize.sm, color: colors.gray700, fontWeight: fontWeight.medium },
  line:         { fontSize: fontSize.sm, color: colors.gray500 },
  phone:        { fontSize: fontSize.sm, color: colors.gray500 },
  setDefaultBtn:{ marginTop: spacing.xs, alignSelf: 'flex-start' },
  setDefaultText:{ fontSize: fontSize.xs, color: colors.brand, fontWeight: fontWeight.semibold },
})

const makeModalStyles = (colors: ThemeColors) => StyleSheet.create({
  safe:      { flex: 1, backgroundColor: colors.card },
  header:    { flexDirection: 'row', alignItems: 'center', padding: spacing.md, borderBottomWidth: 1, borderBottomColor: colors.gray200 },
  closeBtn:  { padding: spacing.xs },
  title:     { flex: 1, fontSize: fontSize.lg, fontWeight: fontWeight.bold, color: colors.gray900, textAlign: 'center' },
  container: { padding: spacing.md, gap: spacing.md, paddingBottom: spacing['3xl'] },
  row:       { flexDirection: 'row', gap: spacing.sm },
  half:      { flex: 1 },
  saveBtn:   { marginTop: spacing.sm },
})
