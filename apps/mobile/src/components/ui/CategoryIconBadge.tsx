import React from 'react'
import { View, StyleSheet } from 'react-native'
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons'
import { useTheme } from '@/theme/ThemeContext'

interface IconSpec {
  pack: 'ion' | 'mci'
  name: string
  color: string
  darkColor?: string
}

const SLUG_ICON_MAP: Record<string, IconSpec> = {
  electronics:            { pack: 'ion', name: 'phone-portrait',          color: '#008C55', darkColor: '#10B981' },
  'phones-tablets':       { pack: 'ion', name: 'phone-portrait',          color: '#008C55', darkColor: '#10B981' },
  'computers-laptops':    { pack: 'ion', name: 'laptop',                  color: '#059669', darkColor: '#34D399' },
  vehicles:               { pack: 'ion', name: 'car-sport',               color: '#2563EB', darkColor: '#60A5FA' },
  property:               { pack: 'ion', name: 'home',                    color: '#7C3AED', darkColor: '#A78BFA' },
  fashion:                { pack: 'ion', name: 'shirt',                   color: '#DB2777', darkColor: '#F472B6' },
  'home-furniture':       { pack: 'mci', name: 'sofa',                    color: '#EA580C', darkColor: '#FB923C' },
  services:               { pack: 'ion', name: 'construct',               color: '#0891B2', darkColor: '#22D3EE' },
  agriculture:            { pack: 'ion', name: 'leaf',                    color: '#16A34A', darkColor: '#4ADE80' },
  'baby-kids':            { pack: 'mci', name: 'baby-carriage',           color: '#D97706', darkColor: '#FBBF24' },
  'sports-fitness':       { pack: 'ion', name: 'fitness',                 color: '#DC2626', darkColor: '#F87171' },
  'books-education':      { pack: 'ion', name: 'book',                    color: '#4F46E5', darkColor: '#818CF8' },
  'beauty-personal-care': { pack: 'ion', name: 'sparkles',                color: '#C026D3', darkColor: '#E879F9' },
  'food-beverages':       { pack: 'ion', name: 'cafe',                    color: '#CA8A04', darkColor: '#FACC15' },
  'industrial-business':  { pack: 'ion', name: 'business',                color: '#475569', darkColor: '#94A3B8' },
  jobs:                   { pack: 'ion', name: 'briefcase',               color: '#0D9488', darkColor: '#2DD4BF' },
  other:                  { pack: 'ion', name: 'cube',                    color: '#6366F1', darkColor: '#818CF8' },
}

const FALLBACK_LIST: IconSpec[] = [
  { pack: 'ion', name: 'grid',           color: '#008C55', darkColor: '#10B981' },
  { pack: 'ion', name: 'pricetag',       color: '#2563EB', darkColor: '#60A5FA' },
  { pack: 'ion', name: 'bag-handle',     color: '#EA580C', darkColor: '#FB923C' },
  { pack: 'ion', name: 'compass',        color: '#7C3AED', darkColor: '#A78BFA' },
]

function resolveSpec(slug: string | undefined, index: number): IconSpec {
  if (slug && SLUG_ICON_MAP[slug]) return SLUG_ICON_MAP[slug]!
  const lower = (slug ?? '').toLowerCase()
  for (const [key, spec] of Object.entries(SLUG_ICON_MAP)) {
    if (lower.includes(key.split('-')[0]!)) return spec
  }
  return FALLBACK_LIST[index % FALLBACK_LIST.length]!
}

export function CategoryIconBadge({
  slug,
  index = 0,
  size = 58,
}: {
  slug?: string
  index?: number
  size?: number
}) {
  const { isDark } = useTheme()
  const spec = resolveSpec(slug, index)
  const tint = isDark ? (spec.darkColor ?? spec.color) : spec.color
  const iconSize = Math.round(size * 0.42)
  const innerSize = Math.round(size * 0.72)

  return (
    <View
      style={[
        styles.outer,
        {
          width: size,
          height: size,
          borderRadius: Math.round(size * 0.34),
          backgroundColor: isDark ? `${tint}18` : `${tint}12`,
          borderColor: isDark ? `${tint}38` : `${tint}26`,
        },
      ]}
    >
      <View
        style={[
          styles.inner,
          {
            width: innerSize,
            height: innerSize,
            borderRadius: Math.round(innerSize * 0.34),
            backgroundColor: isDark ? `${tint}24` : `${tint}18`,
          },
        ]}
      >
        {spec.pack === 'mci' ? (
          <MaterialCommunityIcons name={spec.name as any} size={iconSize} color={tint} />
        ) : (
          <Ionicons name={spec.name as any} size={iconSize} color={tint} />
        )}
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  outer: {
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  inner: {
    alignItems: 'center',
    justifyContent: 'center',
  },
})
