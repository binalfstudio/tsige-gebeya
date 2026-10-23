import React, { useState } from 'react'
import { View, Text, StyleSheet, ScrollView, Alert, KeyboardAvoidingView, Platform } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'
import { useCreateSellerProfile } from '@/hooks/useSellers'
import { Button } from '@/components/ui/Button'
import { Input }  from '@/components/ui/Input'
import { colors, spacing, radius, fontSize, fontWeight } from '@/components/ui/theme'
import { getApiError } from '@/lib/api'
import type { RootStackProps } from '@/navigation/types'

export function BecomeSellerScreen({ navigation }: RootStackProps<'BecomeSeller'>) {
  const createMut = useCreateSellerProfile()
  const [businessName,   setBName] = useState('')
  const [businessNameAm, setBNameAm] = useState('')
  const [description,    setDesc]  = useState('')

  function handleSubmit() {
    if (!businessName.trim()) {
      Alert.alert('Required', 'Please enter your store name.')
      return
    }
    createMut.mutate(
      { businessName: businessName.trim(), businessNameAm: businessNameAm.trim() || undefined, description: description.trim() || undefined },
      {
        onSuccess: () => { Alert.alert('✅ Store Created!', 'You can now post listings.', [{ text: 'OK', onPress: () => navigation.navigate('Main') }]) },
        onError:   (err) => Alert.alert('Error', getApiError(err).message),
      },
    )
  }

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
          <View style={styles.iconWrap}>
            <View style={styles.icon}>
              <Ionicons name="storefront" size={32} color={colors.brand} />
            </View>
            <Text style={styles.title}>Start Selling</Text>
            <Text style={styles.subtitle}>Create your store and reach millions of buyers across Ethiopia</Text>
          </View>

          <View style={styles.form}>
            <Input label="Store Name (English)" placeholder="e.g. Abebe Electronics" value={businessName} onChangeText={setBName} />
            <Input label="Store Name (Amharic)" placeholder="አበበ ኤሌክትሮኒክስ" value={businessNameAm} onChangeText={setBNameAm} />
            <Input label="Description (optional)" placeholder="Tell buyers about your store…" value={description} onChangeText={setDesc} multiline numberOfLines={3} style={styles.multiline} />
          </View>

          <Button title={createMut.isPending ? 'Creating…' : 'Create My Store'} onPress={handleSubmit} loading={createMut.isPending} fullWidth style={styles.btn} />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safe:      { flex: 1, backgroundColor: colors.white },
  flex:      { flex: 1 },
  container: { padding: spacing['2xl'], gap: spacing.lg },
  iconWrap:  { alignItems: 'center', gap: spacing.sm },
  icon:      { width: 72, height: 72, borderRadius: radius.xl, backgroundColor: colors.brandLight, alignItems: 'center', justifyContent: 'center' },
  title:     { fontSize: fontSize['2xl'], fontWeight: fontWeight.bold, color: colors.gray900 },
  subtitle:  { fontSize: fontSize.sm, color: colors.gray500, textAlign: 'center', lineHeight: 20 },
  form:      { gap: spacing.md },
  multiline: { height: 80, textAlignVertical: 'top', paddingTop: spacing.sm },
  btn:       { marginTop: spacing.sm },
})
