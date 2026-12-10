// Design tokens — single source of truth for colors, spacing, typography

export const lightColors = {
  // Brand — Tsige Gebeya Blue & White palette
  brand:        '#2563EB',  // Royal blue
  brandDark:    '#1D4ED8',  // Deeper blue for active/pressed states
  brandDeep:    '#1E3A8A',  // Deep navy blue
  brandLight:   '#EFF6FF',  // Soft ice-blue tint
  brandMid:     '#BFDBFE',  // Mid sky-blue for borders/separators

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
  bg:           '#F4F7FC',
  card:         '#FFFFFF',
  cardElevated: '#F8FAFC',
  cardMuted:    '#F1F5F9',
  heroBg:       '#1D4ED8',
  heroOverlay:  'rgba(255,255,255,0.14)',
  heroBorder:   'transparent',
  tabBarBg:     '#FFFFFF',
  border:       '#E2E8F0',
  borderSubtle: '#E8EEF7',
  inputBg:      '#FFFFFF',
  inputSearchBg:'#F1F5F9',
  text:         '#111827',
  textSecondary:'#374151',
  textMuted:    '#6b7280',
  textFaint:    '#9ca3af',

  // Adaptive Neutrals
  surface:  '#F4F7FC',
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
  // Brand — vibrant blue for crisp contrast on midnight navy surfaces
  brand:        '#3B82F6',
  brandDark:    '#2563EB',
  brandDeep:    '#172554',
  brandLight:   '#102142',
  brandMid:     '#1E3A8A',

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

  // Adaptive semantic surfaces & text (Midnight Navy — subtle blue depth, never flat black)
  bg:           '#070D19',
  card:         '#0F182B',
  cardElevated: '#16223B',
  cardMuted:    '#121C32',
  heroBg:       '#0B162C',
  heroOverlay:  'rgba(59,130,246,0.14)',
  heroBorder:   '#1E2D4A',
  tabBarBg:     '#091120',
  border:       '#22314F',
  borderSubtle: '#1A2742',
  inputBg:      '#121D34',
  inputSearchBg:'#17243F',
  text:         '#F8FAFC',
  textSecondary:'#D1D5DB',
  textMuted:    '#949DA9',
  textFaint:    '#6E7785',

  // Adaptive Neutrals (Midnight Navy undertones)
  surface:  '#070D19',
  gray50:   '#0B1324',
  gray100:  '#142038',
  gray200:  '#22314F',
  gray300:  '#33466B',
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
