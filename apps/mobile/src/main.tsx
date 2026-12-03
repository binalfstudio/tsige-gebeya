// ⚠️  This MUST stay the first import — see src/polyfills.ts for explanation.
import './polyfills'

import '@/localization'
import React, { useEffect, useMemo, useState } from 'react'
import { View, ActivityIndicator, StyleSheet } from 'react-native'
import { NavigationContainer, DarkTheme, DefaultTheme } from '@react-navigation/native'
import { QueryClientProvider }  from '@tanstack/react-query'
import { StatusBar }            from 'expo-status-bar'
import { SafeAreaProvider }     from 'react-native-safe-area-context'
import { registerRootComponent } from 'expo'
import { queryClient }          from '@/lib/queryClient'
import { setSessionExpiredHandler } from '@/lib/api'
import { loadPersistedLanguage } from '@/localization'
import { authKeys }            from '@/hooks/useAuth'
import { colors }              from '@/components/ui/theme'
import { ThemeProvider, loadPersistedTheme, useTheme } from '@/theme/ThemeContext'
import { RootNavigator }        from '@/navigation/RootNavigator'

// RealtimeBridge is loaded lazily to avoid socket.io-client crashing
// at module-evaluation time before the URL polyfill is fully in effect.
let RealtimeBridge: (() => null) | null = null
try {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const { useRealtimeSync } = require('@/hooks/useRealtimeSync') as { useRealtimeSync: () => void }
  RealtimeBridge = function RealtimeBridgeInner(): null {
    useRealtimeSync()
    return null
  }
} catch (e) {
  console.warn('[RealtimeBridge] socket.io failed to load:', e)
}

function AppShell() {
  const { colors: themeColors, isDark } = useTheme()

  const navTheme = useMemo(() => ({
    ...(isDark ? DarkTheme : DefaultTheme),
    dark: isDark,
    colors: {
      ...(isDark ? DarkTheme.colors : DefaultTheme.colors),
      primary:      themeColors.brand,
      background:   themeColors.bg,
      card:         themeColors.card,
      text:         themeColors.text,
      border:       themeColors.border,
      notification: themeColors.rose,
    },
  }), [themeColors, isDark])

  return (
    <NavigationContainer theme={navTheme}>
      <StatusBar style={isDark ? 'light' : 'dark'} backgroundColor={themeColors.card} />
      <RootNavigator />
    </NavigationContainer>
  )
}

function App() {
  const [ready, setReady] = useState(false)

  useEffect(() => {
    Promise.all([loadPersistedLanguage(), loadPersistedTheme()]).finally(() => setReady(true))
    setSessionExpiredHandler(() => queryClient.setQueryData(authKeys.me, undefined))
    return () => setSessionExpiredHandler(null)
  }, [])

  if (!ready) {
    return (
      <View style={styles.bootstrap}>
        <ActivityIndicator size="large" color={colors.brand} />
      </View>
    )
  }

  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <QueryClientProvider client={queryClient}>
          {RealtimeBridge ? <RealtimeBridge /> : null}
          <AppShell />
        </QueryClientProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  )
}

const styles = StyleSheet.create({
  bootstrap: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.white },
})

// Explicitly register the root component — required for Expo Go.
registerRootComponent(App)
