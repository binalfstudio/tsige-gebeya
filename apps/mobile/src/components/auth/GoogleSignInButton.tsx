import React, { useState } from 'react'
import {
  TouchableOpacity,
  Text,
  View,
  StyleSheet,
  ActivityIndicator,
  Alert,
} from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import * as WebBrowser from 'expo-web-browser'
import * as Linking from 'expo-linking'
import { API_URL, getApiError } from '@/lib/api'
import { useGoogleLogin } from '@/hooks/useAuth'
import { useTheme, useThemedStyles } from '@/theme/ThemeContext'
import { radius, spacing, fontSize, fontWeight, type ThemeColors } from '@/components/ui/theme'

WebBrowser.maybeCompleteAuthSession()

interface GoogleSignInButtonProps {
  label?: string
}

export function GoogleSignInButton({ label = 'Continue with Google' }: GoogleSignInButtonProps) {
  const { colors } = useTheme()
  const styles = useThemedStyles(makeStyles)
  const googleLogin = useGoogleLogin()
  const [opening, setOpening] = useState(false)

  const busy = opening || googleLogin.isPending

  async function handleGooglePress() {
    if (busy) return
    setOpening(true)
    try {
      const redirectUri = Linking.createURL('oauth')
      const startUrl = `${API_URL}/auth/google/start?redirectUri=${encodeURIComponent(redirectUri)}`

      const result = await WebBrowser.openAuthSessionAsync(startUrl, redirectUri)
      if (result.type !== 'success' || !result.url) {
        return
      }

      const parsed = Linking.parse(result.url)
      const errParam = parsed.queryParams?.error
      if (errParam) {
        const message = Array.isArray(errParam) ? errParam[0] : errParam
        Alert.alert('Google Sign-In', String(message))
        return
      }

      const codeParam = parsed.queryParams?.code
      const code = Array.isArray(codeParam) ? codeParam[0] : codeParam
      if (!code) {
        Alert.alert('Google Sign-In', 'Did not receive an authorization code from Google.')
        return
      }

      await googleLogin.mutateAsync(String(code))
    } catch (err) {
      Alert.alert('Google Sign-In Failed', getApiError(err).message)
    } finally {
      setOpening(false)
    }
  }

  return (
    <TouchableOpacity
      style={[styles.btn, busy && styles.btnDisabled]}
      onPress={handleGooglePress}
      disabled={busy}
      activeOpacity={0.82}
      accessibilityRole="button"
      accessibilityLabel={label}
    >
      {busy ? (
        <ActivityIndicator size="small" color={colors.brand} />
      ) : (
        <>
          <View style={styles.iconBadge}>
            <Ionicons name="logo-google" size={16} color="#4285F4" />
          </View>
          <Text style={styles.label}>{label}</Text>
        </>
      )}
    </TouchableOpacity>
  )
}

const makeStyles = (colors: ThemeColors, isDark: boolean) =>
  StyleSheet.create({
    btn: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: spacing.sm,
      height: 50,
      borderRadius: radius.xl,
      backgroundColor: isDark ? colors.cardElevated : colors.white,
      borderWidth: 1.5,
      borderColor: isDark ? colors.border : '#CBD5E1',
      paddingHorizontal: spacing.lg,
    },
    btnDisabled: {
      opacity: 0.65,
    },
    iconBadge: {
      width: 26,
      height: 26,
      borderRadius: 13,
      backgroundColor: isDark ? '#0F182B' : '#EFF6FF',
      alignItems: 'center',
      justifyContent: 'center',
    },
    label: {
      fontSize: fontSize.base,
      fontWeight: fontWeight.semibold,
      color: colors.text,
    },
  })
