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
  electronics:            { pack: 'ion', name: 'phone-portrait',          color: '#2563EB', darkColor: '#60A5FA' },
  'phones-tablets':       { pack: 'ion', name: 'phone-portrait',          color: '#2563EB', darkColor: '#60A5FA' },
  'computers-laptops':    { pack: 'ion', name: 'laptop',                  color: '#2563EB', darkColor: '#60A5FA' },
  vehicles:               { pack: 'ion', name: 'car-sport',               color: '#2563EB', darkColor: '#60A5FA' },
  property:               { pack: 'ion', name: 'home',                    color: '#2563EB', darkColor: '#60A5FA' },
  fashion:                { pack: 'ion', name: 'shirt',                   color: '#2563EB', darkColor: '#60A5FA' },
  'home-furniture':       { pack: 'mci', name: 'sofa',                    color: '#2563EB', darkColor: '#60A5FA' },
  services:               { pack: 'ion', name: 'construct',               color: '#2563EB', darkColor: '#60A5FA' },
  agriculture:            { pack: 'ion', name: 'leaf',                    color: '#2563EB', darkColor: '#60A5FA' },
  'baby-kids':            { pack: 'mci', name: 'baby-carriage',           color: '#2563EB', darkColor: '#60A5FA' },
  'sports-fitness':       { pack: 'ion', name: 'fitness',                 color: '#2563EB', darkColor: '#60A5FA' },
  'books-education':      { pack: 'ion', name: 'book',                    color: '#2563EB', darkColor: '#60A5FA' },
  'beauty-personal-care': { pack: 'ion', name: 'sparkles',                color: '#2563EB', darkColor: '#60A5FA' },
  'food-beverages':       { pack: 'ion', name: 'cafe',                    color: '#2563EB', darkColor: '#60A5FA' },
  'industrial-business':  { pack: 'ion', name: 'business',                color: '#2563EB', darkColor: '#60A5FA' },
  jobs:                   { pack: 'ion', name: 'briefcase',               color: '#2563EB', darkColor: '#60A5FA' },
  other:                  { pack: 'ion', name: 'cube',                    color: '#2563EB', darkColor: '#60A5FA' },
}

const FALLBACK_LIST: IconSpec[] = [
  { pack: 'ion', name: 'grid',           color: '#2563EB', darkColor: '#60A5FA' },
  { pack: 'ion', name: 'pricetag',       color: '#2563EB', darkColor: '#60A5FA' },
  { pack: 'ion', name: 'bag-handle',     color: '#2563EB', darkColor: '#60A5FA' },
  { pack: 'ion', name: 'compass',        color: '#2563EB', darkColor: '#60A5FA' },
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
