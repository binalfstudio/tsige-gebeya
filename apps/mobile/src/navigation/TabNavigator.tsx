import React from 'react'
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs'
import { useNavigation }            from '@react-navigation/native'
import { useTranslation }           from 'react-i18next'
import { Ionicons }                 from '@expo/vector-icons'
import type { TabParamList, RootStackParamList } from './types'
import type { NativeStackNavigationProp } from '@react-navigation/native-stack'
import { useMe } from '@/hooks/useAuth'

import { HomeScreen }      from '@/screens/public/HomeScreen'
import { SearchScreen }    from '@/screens/public/SearchScreen'
import { FavoritesScreen } from '@/screens/account/FavoritesScreen'
import { ProfileScreen }   from '@/screens/account/ProfileScreen'

const Tab = createBottomTabNavigator<TabParamList>()

// Placeholder component for the "Post Ad" tab — it navigates immediately
function PostAdPlaceholder() {
  return null
}

const BRAND = '#16a34a'

export function TabNavigator() {
  const { t } = useTranslation()
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>()
  const { data: user } = useMe()

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: BRAND,
        tabBarInactiveTintColor: '#9ca3af',
        tabBarStyle: { borderTopColor: '#e5e7eb', paddingBottom: 4, paddingTop: 4, height: 58 },
        tabBarLabelStyle: { fontSize: 11, fontWeight: '500' },
        tabBarIcon: ({ color, size, focused }) => {
          const icons: Record<string, { active: string; inactive: string }> = {
            HomeTab:      { active: 'home',          inactive: 'home-outline' },
            SearchTab:    { active: 'search',         inactive: 'search-outline' },
            PostAdTab:    { active: 'add-circle',     inactive: 'add-circle-outline' },
            FavoritesTab: { active: 'heart',          inactive: 'heart-outline' },
            ProfileTab:   { active: 'person',         inactive: 'person-outline' },
          }
          const icon = icons[route.name] ?? { active: 'ellipse', inactive: 'ellipse-outline' }
          const name = (focused ? icon.active : icon.inactive) as keyof typeof Ionicons.glyphMap
          return <Ionicons name={name} size={route.name === 'PostAdTab' ? 28 : size} color={color} />
        },
      })}
    >
      <Tab.Screen name="HomeTab"      component={HomeScreen}      options={{ tabBarLabel: t('tabs.home') }} />
      <Tab.Screen name="SearchTab"    component={SearchScreen}    options={{ tabBarLabel: t('tabs.browse') }} />
      <Tab.Screen
        name="PostAdTab"
        component={PostAdPlaceholder}
        options={{ tabBarLabel: t('tabs.postAd'), tabBarActiveTintColor: BRAND }}
        listeners={{
          tabPress: (e) => {
            e.preventDefault()
            if (!user) {
              navigation.navigate('Auth')
            } else if (!user.roles.includes('SELLER')) {
              navigation.navigate('BecomeSeller')
            } else {
              navigation.navigate('CreateListing', {})
            }
          },
        }}
      />
      <Tab.Screen name="FavoritesTab" component={FavoritesScreen} options={{ tabBarLabel: t('tabs.saved') }} />
      <Tab.Screen name="ProfileTab"   component={ProfileScreen}   options={{ tabBarLabel: t('tabs.profile') }} />
    </Tab.Navigator>
  )
}
