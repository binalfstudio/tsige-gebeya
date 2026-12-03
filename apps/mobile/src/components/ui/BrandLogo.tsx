import React from 'react'
import { Image, View, Text, StyleSheet, type ViewStyle } from 'react-native'
import { radius, spacing, fontSize, fontWeight, shadow, type ThemeColors } from './theme'
import { useTheme, useThemedStyles } from '@/theme/ThemeContext'

const LOGO = require('../../../assets/logo.png')
const LOGO_ASPECT = 998 / 224

interface BrandLogoProps {
  height?:   number
  variant?:  'badge' | 'plain'
  showText?: boolean
  style?:    ViewStyle
}

export function BrandLogo({
  height = 34,
  variant = 'plain',
  showText = false,
  style,
}: BrandLogoProps) {
  const { isDark } = useTheme()
  const styles = useThemedStyles(makeStyles)
  const imgW = Math.round(height * LOGO_ASPECT)
  // Logo wordmark includes dark navy ink, so give it a crisp light pill when shown over black theme.
  const useLightPill = variant === 'badge' || isDark

  return (
    <View style={[styles.container, style]}>
      <View
        style={[
          styles.badge,
          useLightPill && styles.badgeStyle,
        ]}
      >
        <Image
          source={LOGO}
          style={{ width: imgW, height }}
          resizeMode="contain"
        />
      </View>
      {showText && (
        <View style={styles.textWrap}>
          <Text
            style={[
              styles.brandName,
              variant === 'badge' ? styles.brandNameWhite : styles.brandNameDark,
            ]}
          >
            Tsige Gebeya
          </Text>
          <Text
            style={[
              styles.brandSub,
              variant === 'badge' ? styles.brandSubWhite : styles.brandSubDark,
            ]}
          >
            ጽጌ ገበያ
          </Text>
        </View>
      )}
    </View>
  )
}

const makeStyles = (colors: ThemeColors) => StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  badge: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeStyle: {
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    paddingHorizontal: 10,
    paddingVertical: 5,
    ...shadow.sm,
  },
  textWrap: {
    justifyContent: 'center',
  },
  brandName: {
    fontSize: fontSize.base,
    fontWeight: fontWeight.extrabold,
    letterSpacing: -0.3,
  },
  brandNameWhite: {
    color: colors.white,
  },
  brandNameDark: {
    color: colors.gray900,
  },
  brandSub: {
    fontSize: 10,
    fontWeight: fontWeight.bold,
    marginTop: -2,
  },
  brandSubWhite: {
    color: 'rgba(255,255,255,0.85)',
  },
  brandSubDark: {
    color: colors.brand,
  },
})
