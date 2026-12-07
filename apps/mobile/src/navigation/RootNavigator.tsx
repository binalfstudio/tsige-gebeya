import React from 'react'
import { createNativeStackNavigator } from '@react-navigation/native-stack'
import { useTranslation } from 'react-i18next'
import { useTheme } from '@/theme/ThemeContext'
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
import { AccountSettingsScreen } from '@/screens/account/AccountSettingsScreen'
import { EditListingScreen }     from '@/screens/seller/EditListingScreen'
import { StoreSettingsScreen }   from '@/screens/seller/StoreSettingsScreen'
import { ChangePasswordScreen }  from '@/screens/account/ChangePasswordScreen'
import { AIListingAssistantScreen } from '@/screens/seller/AIListingAssistantScreen'
import { AIBuyerAssistantScreen }   from '@/screens/public/AIBuyerAssistantScreen'
import { AddressesScreen }         from '@/screens/account/AddressesScreen'
import { OrdersScreen }            from '@/screens/orders/OrdersScreen'
import { OrderDetailScreen }        from '@/screens/orders/OrderDetailScreen'
import { CheckoutScreen }           from '@/screens/orders/CheckoutScreen'
import { PromoteListingScreen }     from '@/screens/seller/PromoteListingScreen'
import { AdminPendingListingsScreen } from '@/screens/admin/AdminPendingListingsScreen'

const Stack = createNativeStackNavigator<RootStackParamList>()

export function RootNavigator() {
  const { t } = useTranslation()
  const { colors } = useTheme()

  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.bg },
        headerStyle: { backgroundColor: colors.card },
        headerTintColor: colors.text,
        headerTitleStyle: { color: colors.text },
        headerShadowVisible: false,
      }}
    >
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
      <Stack.Screen name="AccountSettings" component={AccountSettingsScreen} options={{ headerShown: false }} />
      <Stack.Screen name="EditListing"     component={EditListingScreen}     options={{ headerShown: false }} />
      <Stack.Screen name="StoreSettings"   component={StoreSettingsScreen}   options={{ headerShown: false }} />
      <Stack.Screen name="ChangePassword"  component={ChangePasswordScreen}  options={{ headerShown: false }} />
      <Stack.Screen name="AIAssistant"     component={AIListingAssistantScreen} options={{ headerShown: false }} />
      <Stack.Screen name="AIBuyerAssistant" component={AIBuyerAssistantScreen} options={{ headerShown: false }} />
      <Stack.Screen name="Addresses"       component={AddressesScreen}       options={{ headerShown: false }} />
      <Stack.Screen name="Orders"          component={OrdersScreen}          options={{ headerShown: false }} />
      <Stack.Screen name="OrderDetail"     component={OrderDetailScreen}     options={{ headerShown: false }} />
      <Stack.Screen name="Checkout"        component={CheckoutScreen}        options={{ headerShown: false }} />
      <Stack.Screen name="PromoteListing"       component={PromoteListingScreen}       options={{ headerShown: false }} />
      <Stack.Screen name="AdminPendingListings" component={AdminPendingListingsScreen} options={{ headerShown: false }} />
    </Stack.Navigator>
  )
}
