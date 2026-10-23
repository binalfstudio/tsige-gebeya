import React from 'react'
import { createNativeStackNavigator } from '@react-navigation/native-stack'
import { useTranslation } from 'react-i18next'
import type { RootStackParamList } from './types'

import { AuthNavigator }     from './AuthNavigator'
import { TabNavigator }      from './TabNavigator'
import { ListingDetailScreen } from '@/screens/public/ListingDetailScreen'
import { SellerProfileScreen } from '@/screens/public/SellerProfileScreen'
import { CreateListingScreen } from '@/screens/seller/CreateListingScreen'
import { BecomeSellerScreen }  from '@/screens/seller/BecomeSellerScreen'
import { MyListingsScreen }    from '@/screens/seller/MyListingsScreen'
import { ConversationsScreen } from '@/screens/messages/ConversationsScreen'
import { ChatScreen }          from '@/screens/messages/ChatScreen'
import { NotificationsScreen } from '@/screens/account/NotificationsScreen'
import { LanguageScreen }      from '@/screens/settings/LanguageScreen'

const Stack = createNativeStackNavigator<RootStackParamList>()

export function RootNavigator() {
  const { t } = useTranslation()

  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      {/* Main tabs — always accessible (guests can browse) */}
      <Stack.Screen name="Main" component={TabNavigator} />

      {/* Auth — shown as modal when a protected action requires it */}
      <Stack.Screen
        name="Auth"
        component={AuthNavigator}
        options={{ presentation: 'modal', animation: 'slide_from_bottom' }}
      />

      {/* Detail screens pushed from anywhere */}
      <Stack.Screen
        name="ListingDetail"
        component={ListingDetailScreen}
        options={{ headerShown: true, title: '', headerBackTitle: '' }}
      />
      <Stack.Screen
        name="SellerProfile"
        component={SellerProfileScreen}
        options={{ headerShown: true, title: '', headerBackTitle: '' }}
      />
      <Stack.Screen
        name="CreateListing"
        component={CreateListingScreen}
        options={{ headerShown: true, title: '', headerBackTitle: '' }}
      />
      <Stack.Screen
        name="BecomeSeller"
        component={BecomeSellerScreen}
        options={{ headerShown: true, title: '', headerBackTitle: '' }}
      />

      {/* Messaging */}
      <Stack.Screen
        name="Conversations"
        component={ConversationsScreen}
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name="Chat"
        component={ChatScreen}
        options={({ route }) => ({
          headerShown: true,
          title: route.params.recipientName ?? t('messages.title'),
          headerBackTitle: '',
        })}
      />

      {/* Settings */}
      <Stack.Screen
        name="Language"
        component={LanguageScreen}
        options={{ headerShown: true, title: t('language.title'), headerBackTitle: '' }}
      />
      <Stack.Screen
        name="Notifications"
        component={NotificationsScreen}
        options={{ headerShown: true, title: t('notifications.title'), headerBackTitle: '' }}
      />
      <Stack.Screen
        name="MyListings"
        component={MyListingsScreen}
        options={{ headerShown: false }}
      />
    </Stack.Navigator>
  )
}
