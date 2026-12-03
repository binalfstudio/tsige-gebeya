import React, { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react'
import { useColorScheme } from 'react-native'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { lightColors, blackColors, type ThemeColors } from '@/components/ui/theme'

export type ThemePreference = 'light' | 'black' | 'system'

const THEME_STORAGE_KEY = 'em_theme_mode'

let initialThemePreference: ThemePreference = 'light'

export function isThemePreference(v: unknown): v is ThemePreference {
  return v === 'light' || v === 'black' || v === 'system'
}

/** Load persisted theme before rendering the app to prevent light/dark flicker. */
export async function loadPersistedTheme(): Promise<void> {
  try {
    const saved = await AsyncStorage.getItem(THEME_STORAGE_KEY)
    if (isThemePreference(saved)) {
      initialThemePreference = saved
    }
  } catch {
    // Fall back to default light theme if storage fails.
  }
}

interface ThemeContextValue {
  preference:    ThemePreference
  isDark:        boolean
  colors:        ThemeColors
  setPreference: (pref: ThemePreference) => void
  toggleTheme:   () => void
}

const ThemeContext = createContext<ThemeContextValue>({
  preference:    'light',
  isDark:        false,
  colors:        lightColors,
  setPreference: () => {},
  toggleTheme:   () => {},
})

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const systemScheme = useColorScheme()
  const [preference, setPreferenceState] = useState<ThemePreference>(initialThemePreference)

  const isDark = preference === 'system'
    ? systemScheme === 'dark'
    : preference === 'black'

  const colors = isDark ? blackColors : lightColors

  const setPreference = useCallback((next: ThemePreference) => {
    initialThemePreference = next
    setPreferenceState(next)
    void AsyncStorage.setItem(THEME_STORAGE_KEY, next).catch(() => {})
  }, [])

  const toggleTheme = useCallback(() => {
    setPreference(isDark ? 'light' : 'black')
  }, [isDark, setPreference])

  const value = useMemo<ThemeContextValue>(() => ({
    preference,
    isDark,
    colors,
    setPreference,
    toggleTheme,
  }), [preference, isDark, colors, setPreference, toggleTheme])

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}

export function useTheme(): ThemeContextValue {
  return useContext(ThemeContext)
}

/**
 * Memoized dynamic StyleSheet helper — rebuilds styles only when the active theme changes.
 */
export function useThemedStyles<T>(factory: (colors: ThemeColors, isDark: boolean) => T): T {
  const { colors, isDark } = useTheme()
  const factoryRef = useRef(factory)
  factoryRef.current = factory
  return useMemo(() => factoryRef.current(colors, isDark), [colors, isDark])
}
