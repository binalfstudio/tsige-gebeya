import '@/localization'
import React, { useEffect, useState } from 'react'
import { View, ActivityIndicator, StyleSheet } from 'react-native'
import { NavigationContainer } from '@react-navigation/native'
import { QueryClientProvider }  from '@tanstack/react-query'
import { StatusBar }            from 'expo-status-bar'
import { SafeAreaProvider }     from 'react-native-safe-area-context'
import { queryClient }          from '@/lib/queryClient'
import { setSessionExpiredHandler } from '@/lib/api'
import { loadPersistedLanguage } from '@/localization'
import { authKeys }            from '@/hooks/useAuth'
import { useRealtimeSync }     from '@/hooks/useRealtimeSync'
import { colors }              from '@/components/ui/theme'
import { RootNavigator }        from '@/navigation/RootNavigator'

// Opens/closes the Socket.IO connection with the session and keeps
// React Query caches updated with realtime events.
function RealtimeBridge(): null {
  useRealtimeSync()
  return null
}

export default function App() {
  const [ready, setReady] = useState(false)

  useEffect(() => {
    // Restore the saved language before the first render of app content.
    loadPersistedLanguage().finally(() => setReady(true))

    // When a token refresh fails the session is over — drop the cached user
    // so the UI immediately returns to a logged-out state.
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
      <QueryClientProvider client={queryClient}>
        <RealtimeBridge />
        <NavigationContainer>
          <StatusBar style="auto" />
          <RootNavigator />
        </NavigationContainer>
      </QueryClientProvider>
    </SafeAreaProvider>
  )
}

const styles = StyleSheet.create({
  bootstrap: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.white },
})
