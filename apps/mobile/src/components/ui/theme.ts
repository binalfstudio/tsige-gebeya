// Design tokens — single source of truth for colors, spacing, typography

export const lightColors = {
  // Brand — Tsige Gebeya official palette
  brand:        '#008C55',  // Official emerald green
  brandDark:    '#006B42',  // Deeper green for active/pressed states
  brandDeep:    '#004D30',  // Darkest green
  brandLight:   '#E6F5EE',  // Soft green background
  brandMid:     '#A8D5BB',  // Mid green for borders/separators

  // Gold accent (use sparingly — highlights, premium badges)
  gold:         '#FFC928',
  goldLight:    '#FFF3CD',
  goldDark:     '#D4A800',

  // Rose / Error accent (notifications, destructive, warnings)
  rose:         '#E5243B',
  roseLight:    '#FDEAED',

  // Legacy accent (amber — keep for compatibility)
  accent:       '#f59e0b',
  accentLight:  '#fef3c7',
  accentDark:   '#d97706',
  orange:       '#f97316',
  orangeLight:  '#fff7ed',

  // Static ink constants (do not invert in dark mode)
  white:        '#ffffff',
  black:        '#000000',

  // Adaptive semantic surfaces & text
  bg:           '#f1f5f1',
  card:         '#ffffff',
  cardElevated: '#f9fafb',
  cardMuted:    '#f3f4f6',
  heroBg:       '#008C55',
  heroOverlay:  'rgba(255,255,255,0.12)',
  heroBorder:   'transparent',
  tabBarBg:     '#ffffff',
  border:       '#e5e7eb',
  borderSubtle: '#EAEEEC',
  inputBg:      '#ffffff',
  inputSearchBg:'#f3f4f6',
  text:         '#111827',
  textSecondary:'#374151',
  textMuted:    '#6b7280',
  textFaint:    '#9ca3af',

  // Adaptive Neutrals
  surface:  '#f1f5f1',
  gray50:   '#f9fafb',
  gray100:  '#f3f4f6',
  gray200:  '#e5e7eb',
  gray300:  '#d1d5db',
  gray400:  '#9ca3af',
  gray500:  '#6b7280',
  gray700:  '#374151',
  gray900:  '#111827',

  // Status
  red500:    '#ef4444',
  red50:     '#fef2f2',
  green50:   '#f0fdf4',
  green700:  '#15803d',
  blue50:    '#eff6ff',
  blue500:   '#3b82f6',
  blue700:   '#1d4ed8',
  yellow50:  '#fefce8',
  yellow700: '#a16207',
}

export type ThemeColors = typeof lightColors

export const blackColors: ThemeColors = {
  // Brand — brighter emerald for crisp contrast on OLED black
  brand:        '#00A86B',
  brandDark:    '#008C55',
  brandDeep:    '#052E1E',
  brandLight:   '#0B281D',
  brandMid:     '#1F5C43',

  // Gold accent
  gold:         '#FFD24A',
  goldLight:    '#2B2107',
  goldDark:     '#FBBF24',

  // Rose / Error
  rose:         '#FF4D62',
  roseLight:    '#2E1015',

  // Legacy accent
  accent:       '#FBBF24',
  accentLight:  '#291E08',
  accentDark:   '#F59E0B',
  orange:       '#FB923C',
  orangeLight:  '#2B170A',

  // Static ink constants
  white:        '#ffffff',
  black:        '#000000',

  // Adaptive semantic surfaces & text (True OLED Black)
  bg:           '#000000',
  card:         '#111316',
  cardElevated: '#181B20',
  cardMuted:    '#14171B',
  heroBg:       '#080A09',
  heroOverlay:  'rgba(0,168,107,0.12)',
  heroBorder:   '#1C2126',
  tabBarBg:     '#090A0C',
  border:       '#262A32',
  borderSubtle: '#1E2229',
  inputBg:      '#14171C',
  inputSearchBg:'#1A1D22',
  text:         '#F8FAFC',
  textSecondary:'#D1D5DB',
  textMuted:    '#949DA9',
  textFaint:    '#6E7785',

  // Adaptive Neutrals
  surface:  '#000000',
  gray50:   '#090B0E',
  gray100:  '#181B20',
  gray200:  '#262A32',
  gray300:  '#3B414D',
  gray400:  '#6E7785',
  gray500:  '#949DA9',
  gray700:  '#D1D5DB',
  gray900:  '#F8FAFC',

  // Status
  red500:    '#F87171',
  red50:     '#2A1114',
  green50:   '#0B281B',
  green700:  '#4ADE80',
  blue50:    '#0E1F38',
  blue500:   '#60A5FA',
  blue700:   '#60A5FA',
  yellow50:  '#292008',
  yellow700: '#FBBF24',
}

// Default light export for backward compatibility
export const colors = lightColors

export const spacing = {
  xs: 4, sm: 8, md: 12, lg: 16, xl: 20, '2xl': 24, '3xl': 32, '4xl': 40, '5xl': 56,
}

export const radius = {
  xs: 4, sm: 8, md: 12, lg: 16, xl: 20, '2xl': 28, full: 999,
}

export const fontSize = {
  xs: 11, sm: 13, base: 15, lg: 17, xl: 20, '2xl': 24, '3xl': 30, '4xl': 36,
}

export const fontWeight = {
  normal:    '400' as const,
  medium:    '500' as const,
  semibold:  '600' as const,
  bold:      '700' as const,
  extrabold: '800' as const,
}

export const shadow = {
  sm: {
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06, shadowRadius: 4, elevation: 2,
  },
  md: {
    shadowColor: '#000', shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.10, shadowRadius: 8, elevation: 4,
  },
  lg: {
    shadowColor: '#000', shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.14, shadowRadius: 16, elevation: 8,
  },
}
