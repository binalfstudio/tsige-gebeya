import React, { useState } from 'react'
import {
  View, Text, TouchableOpacity, StyleSheet,
  ScrollView, KeyboardAvoidingView, Platform, Alert,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useNavigation } from '@react-navigation/native'
import { Ionicons } from '@expo/vector-icons'
import { useChangePassword } from '@/hooks/useAuth'
import { Button } from '@/components/ui/Button'
import { Input }  from '@/components/ui/Input'
import { spacing, radius, fontSize, fontWeight, type ThemeColors } from '@/components/ui/theme'
import { useTheme, useThemedStyles } from '@/theme/ThemeContext'
import { getApiError } from '@/lib/api'

export function ChangePasswordScreen() {
  const nav = useNavigation()
  const { colors } = useTheme()
  const styles = useThemedStyles(makeStyles)
  const changeMut = useChangePassword()

  const [current, setCurrent] = useState('')
  const [newPass, setNewPass] = useState('')
  const [confirm, setConfirm] = useState('')

  function handleSubmit() {
    if (!current || !newPass || !confirm) {
      Alert.alert('Required', 'Please fill in all fields.')
      return
    }
    if (newPass.length < 8) {
      Alert.alert('Too Short', 'New password must be at least 8 characters.')
      return
    }
    if (!/[a-zA-Z]/.test(newPass) || !/[0-9]/.test(newPass)) {
      Alert.alert('Weak Password', 'Password must contain at least one letter and one number.')
      return
    }
    if (newPass !== confirm) {
      Alert.alert('Mismatch', 'New passwords do not match.')
      return
    }
    changeMut.mutate(
      { currentPassword: current, newPassword: newPass },
      {
        onSuccess: () => Alert.alert('✅ Password Changed', 'Your password has been updated.', [
          { text: 'OK', onPress: () => nav.goBack() },
        ]),
        onError: (err) => Alert.alert('Error', getApiError(err).message),
      },
    )
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => nav.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color={colors.gray700} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Change Password</Text>
        <View style={{ width: 38 }} />
      </View>

      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
          <View style={styles.infoCard}>
            <Ionicons name="shield-checkmark-outline" size={20} color={colors.brand} />
            <Text style={styles.infoText}>
              Password must be at least 8 characters and include a letter and a number.
            </Text>
          </View>

          <View style={styles.card}>
            <Input
              label="Current Password"
              placeholder="Your current password"
              value={current}
              onChangeText={setCurrent}
              secureTextEntry
            />
            <Input
              label="New Password"
              placeholder="Min 8 chars, letter + number"
              value={newPass}
              onChangeText={setNewPass}
              secureTextEntry
            />
            <Input
              label="Confirm New Password"
              placeholder="Repeat your new password"
              value={confirm}
              onChangeText={setConfirm}
              secureTextEntry
            />
          </View>

          <Button
            title={changeMut.isPending ? 'Changing…' : 'Change Password'}
            onPress={handleSubmit}
            loading={changeMut.isPending}
            fullWidth
            style={styles.btn}
          />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}

const makeStyles = (colors: ThemeColors) => StyleSheet.create({
  safe:        { flex: 1, backgroundColor: colors.gray50 },
  flex:        { flex: 1 },
  header:      { flexDirection: 'row', alignItems: 'center', padding: spacing.md, backgroundColor: colors.card, borderBottomWidth: 1, borderBottomColor: colors.gray200 },
  backBtn:     { padding: spacing.xs },
  headerTitle: { flex: 1, fontSize: fontSize.lg, fontWeight: fontWeight.bold, color: colors.gray900, marginLeft: spacing.sm },
  container:   { padding: spacing.md, gap: spacing.md, paddingBottom: spacing['3xl'] },
  infoCard:    { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm, backgroundColor: colors.brandLight, borderRadius: radius.lg, padding: spacing.md },
  infoText:    { flex: 1, fontSize: fontSize.sm, color: colors.brand, lineHeight: 20 },
  card:        { backgroundColor: colors.card, borderRadius: radius.lg, padding: spacing.md, borderWidth: 1, borderColor: colors.gray200, gap: spacing.sm },
  btn:         { marginTop: spacing.sm },
})
