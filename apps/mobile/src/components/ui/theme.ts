// Design tokens — single source of truth for colors, spacing, typography
export const colors = {
  brand:    '#16a34a',
  brandDark:'#15803d',
  brandLight:'#dcfce7',
  accent:   '#eab308',
  white:    '#ffffff',
  black:    '#000000',
  gray50:   '#f9fafb',
  gray100:  '#f3f4f6',
  gray200:  '#e5e7eb',
  gray300:  '#d1d5db',
  gray400:  '#9ca3af',
  gray500:  '#6b7280',
  gray700:  '#374151',
  gray900:  '#111827',
  red500:   '#ef4444',
  red50:    '#fef2f2',
  green50:  '#f0fdf4',
  green700: '#15803d',
  blue50:   '#eff6ff',
  blue700:  '#1d4ed8',
  yellow50: '#fefce8',
  yellow700:'#a16207',
}

export const spacing = {
  xs: 4, sm: 8, md: 12, lg: 16, xl: 20, '2xl': 24, '3xl': 32,
}

export const radius = {
  sm: 6, md: 10, lg: 14, xl: 18, full: 999,
}

export const fontSize = {
  xs: 11, sm: 13, base: 15, lg: 17, xl: 19, '2xl': 22, '3xl': 26,
}

export const fontWeight = {
  normal:    '400' as const,
  medium:    '500' as const,
  semibold:  '600' as const,
  bold:      '700' as const,
}
