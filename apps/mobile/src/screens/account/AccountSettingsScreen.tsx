import React, { useState, useEffect } from 'react'
import {
  View, Text, TouchableOpacity, StyleSheet,
  ScrollView, KeyboardAvoidingView, Platform, Alert, ActivityIndicator, Image,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useNavigation } from '@react-navigation/native'
import { useQueryClient } from '@tanstack/react-query'
import { Ionicons } from '@expo/vector-icons'
import * as ImagePicker from 'expo-image-picker'
import { useMe, useUpdateProfile, authKeys } from '@/hooks/useAuth'
import { Button } from '@/components/ui/Button'
import { Input }  from '@/components/ui/Input'
import { spacing, radius, fontSize, fontWeight, type ThemeColors } from '@/components/ui/theme'
import { useTheme, useThemedStyles } from '@/theme/ThemeContext'
import { getApiError, API_URL, tokenStorage } from '@/lib/api'

const BASE_URL = API_URL.replace('/api/v1', '')

export function AccountSettingsScreen() {
  const nav = useNavigation()
  const qc  = useQueryClient()
  const { colors } = useTheme()
  const styles = useThemedStyles(makeStyles)
  const { data: user, isLoading } = useMe()
  const updateMut = useUpdateProfile()

  const [firstName,     setFirstName]     = useState('')
  const [lastName,      setLastName]      = useState('')
  const [avatarUri,     setAvatarUri]     = useState<string | null>(null)
  const [avatarLoading, setAvatarLoading] = useState(false)

  // Pre-fill from user data once loaded
  useEffect(() => {
    if (user) {
      setFirstName(user.firstName)
      setLastName(user.lastName)
      // Resolve relative avatar URLs to full URLs for display
      if (user.avatarUrl) {
        const resolved = user.avatarUrl.startsWith('http')
          ? user.avatarUrl
          : `${BASE_URL}${user.avatarUrl}`
        setAvatarUri(resolved)
      } else {
        setAvatarUri(null)
      }
    }
  }, [user])

  async function pickAvatar() {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync()
    if (!perm.granted) {
      Alert.alert('Permission needed', 'Please allow access to your photo library.')
      return
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.7,
      allowsEditing: true,
      aspect: [1, 1],
    })
    if (result.canceled || !result.assets[0]) return

    const asset    = result.assets[0]
    const filename = asset.uri.split('/').pop() ?? 'avatar.jpg'
    const ext      = (/\.(\w+)$/.exec(filename) ?? [])[1] ?? 'jpg'
    const type     = `image/${ext === 'jpg' ? 'jpeg' : ext}`

    setAvatarLoading(true)
    try {
      const token = await tokenStorage.getAccess()
      const formData = new FormData()
      formData.append('avatar', { uri: asset.uri, name: filename, type } as unknown as Blob)

      const res = await fetch(`${API_URL}/users/me/avatar`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token ?? ''}` },
        body: formData,
      })
      const json = await res.json() as { data?: { avatarUrl?: string }; error?: { message?: string } }

      if (!res.ok) throw new Error(json?.error?.message ?? 'Upload failed')

      const rawUrl = json.data?.avatarUrl ?? ''
      const fullUrl = rawUrl.startsWith('http') ? rawUrl : `${BASE_URL}${rawUrl}`
      setAvatarUri(fullUrl)

      // Refresh the cached user so the avatar shows everywhere
      void qc.invalidateQueries({ queryKey: authKeys.me })
      Alert.alert('✅ Photo Updated', 'Your profile photo has been saved.')
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Could not upload photo.'
      Alert.alert('Error', msg)
    } finally {
      setAvatarLoading(false)
    }
  }

  function handleSave() {
    const fn = firstName.trim()
    const ln = lastName.trim()
    if (!fn || !ln) {
      Alert.alert('Required', 'Please enter your first and last name.')
      return
    }
    updateMut.mutate(
      { firstName: fn, lastName: ln },
      {
        onSuccess: () =>
          Alert.alert('✅ Saved', 'Your profile has been updated.', [
            { text: 'OK', onPress: () => nav.goBack() },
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

  if (!user) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <View style={styles.center}>
          <Text style={styles.hint}>Please log in to access account settings.</Text>
        </View>
      </SafeAreaView>
    )
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => nav.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color={colors.gray700} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Account Settings</Text>
        <View style={{ width: 38 }} />
      </View>

      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">

          {/* Avatar */}
          <View style={styles.avatarSection}>
            <TouchableOpacity style={styles.avatarWrap} onPress={() => void pickAvatar()} activeOpacity={0.8}>
              {avatarLoading ? (
                <ActivityIndicator size="small" color={colors.white} />
              ) : avatarUri ? (
                <Image source={{ uri: avatarUri }} style={styles.avatarImage} />
              ) : (
                <Text style={styles.avatarText}>{user.firstName[0]?.toUpperCase()}</Text>
              )}
              {/* Camera badge */}
              <View style={styles.cameraBadge}>
                <Ionicons name="camera" size={12} color={colors.white} />
              </View>
            </TouchableOpacity>
            <Text style={styles.avatarName}>{user.firstName} {user.lastName}</Text>
            <Text style={styles.avatarEmail}>{user.email ?? user.phone}</Text>
            <Text style={styles.avatarHint}>Tap photo to change</Text>
          </View>

          {/* Form */}
          <View style={styles.card}>
            <Text style={styles.sectionLabel}>Personal Info</Text>
            <View style={styles.row}>
              <View style={styles.half}>
                <Input
                  label="First Name"
                  placeholder="Abebe"
                  value={firstName}
                  onChangeText={setFirstName}
                />
              </View>
              <View style={styles.half}>
                <Input
                  label="Last Name"
                  placeholder="Bekele"
                  value={lastName}
                  onChangeText={setLastName}
                />
              </View>
            </View>
          </View>

          {/* Read-only info */}
          <View style={styles.card}>
            <Text style={styles.sectionLabel}>Account Info</Text>
            <View style={styles.infoRow}>
              <Ionicons name="mail-outline" size={16} color={colors.gray400} />
              <Text style={styles.infoLabel}>Email</Text>
              <Text style={styles.infoValue} numberOfLines={1}>
                {user.email ?? '—'}
              </Text>
              {user.emailVerified && (
                <Ionicons name="checkmark-circle" size={14} color={colors.brand} />
              )}
            </View>
            {user.phone ? (
              <View style={[styles.infoRow, styles.infoRowBorder]}>
                <Ionicons name="call-outline" size={16} color={colors.gray400} />
                <Text style={styles.infoLabel}>Phone</Text>
                <Text style={styles.infoValue}>{user.phone}</Text>
              </View>
            ) : null}
            <View style={[styles.infoRow, styles.infoRowBorder]}>
              <Ionicons name="shield-checkmark-outline" size={16} color={colors.gray400} />
              <Text style={styles.infoLabel}>Roles</Text>
              <Text style={styles.infoValue}>{user.roles.join(', ')}</Text>
            </View>
          </View>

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
  safe:         { flex: 1, backgroundColor: colors.gray50 },
  flex:         { flex: 1 },
  loader:       { marginTop: 60 },
  center:       { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing['2xl'] },
  hint:         { fontSize: fontSize.base, color: colors.gray500, textAlign: 'center' },
  header:       {
    flexDirection: 'row', alignItems: 'center',
    padding: spacing.md, backgroundColor: colors.card,
    borderBottomWidth: 1, borderBottomColor: colors.gray200,
  },
  backBtn:      { padding: spacing.xs },
  headerTitle:  {
    flex: 1, fontSize: fontSize.lg, fontWeight: fontWeight.bold,
    color: colors.gray900, marginLeft: spacing.sm,
  },
  container:    { padding: spacing.md, gap: spacing.md, paddingBottom: spacing['3xl'] },
  avatarSection:{ alignItems: 'center', paddingVertical: spacing.xl, gap: spacing.xs },
  avatarWrap:   {
    width: 84, height: 84, borderRadius: 42,
    backgroundColor: colors.brand, alignItems: 'center', justifyContent: 'center',
    position: 'relative', marginBottom: spacing.xs,
  },
  avatarImage:  { width: 84, height: 84, borderRadius: 42 },
  avatarText:   { fontSize: fontSize['3xl'], fontWeight: fontWeight.bold, color: colors.white },
  cameraBadge:  {
    position: 'absolute', bottom: 0, right: 0,
    width: 26, height: 26, borderRadius: 13,
    backgroundColor: colors.brandDark, alignItems: 'center', justifyContent: 'center',
    borderWidth: 2, borderColor: colors.card,
  },
  avatarName:   { fontSize: fontSize.lg, fontWeight: fontWeight.bold, color: colors.gray900 },
  avatarEmail:  { fontSize: fontSize.sm, color: colors.gray500 },
  avatarHint:   { fontSize: fontSize.xs, color: colors.gray400, marginTop: 2 },
  card:         {
    backgroundColor: colors.card, borderRadius: radius.lg,
    padding: spacing.md, borderWidth: 1, borderColor: colors.gray200, gap: spacing.sm,
  },
  sectionLabel: { fontSize: fontSize.xs, fontWeight: fontWeight.bold, color: colors.gray400, textTransform: 'uppercase', letterSpacing: 0.8, marginBottom: spacing.xs },
  row:          { flexDirection: 'row', gap: spacing.sm },
  half:         { flex: 1 },
  infoRow:      { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.xs },
  infoRowBorder:{ borderTopWidth: 1, borderTopColor: colors.gray100, marginTop: spacing.xs, paddingTop: spacing.sm },
  infoLabel:    { fontSize: fontSize.sm, color: colors.gray500, width: 50 },
  infoValue:    { flex: 1, fontSize: fontSize.sm, color: colors.gray900, fontWeight: fontWeight.medium },
  saveBtn:      { marginTop: spacing.sm },
})
