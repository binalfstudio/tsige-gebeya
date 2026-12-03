import React from 'react'
import { Alert, View, StyleSheet } from 'react-native'
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs'
import { useNavigation }            from '@react-navigation/native'
import { useTranslation }           from 'react-i18next'
import { Ionicons }                 from '@expo/vector-icons'
import type { TabParamList, RootStackParamList } from './types'
import type { NativeStackNavigationProp } from '@react-navigation/native-stack'
import { useMe } from '@/hooks/useAuth'
import { radius, fontWeight } from '@/components/ui/theme'
import { useTheme, useThemedStyles } from '@/theme/ThemeContext'

import { HomeScreen }      from '@/screens/public/HomeScreen'
import { SearchScreen }    from '@/screens/public/SearchScreen'
import { FavoritesScreen } from '@/screens/account/FavoritesScreen'
import { ProfileScreen }   from '@/screens/account/ProfileScreen'

const Tab = createBottomTabNavigator<TabParamList>()

function PostAdPlaceholder() { return null }

export function TabNavigator() {
  const { t }        = useTranslation()
  const navigation   = useNavigation<NativeStackNavigationProp<RootStackParamList>>()
  const { data: user } = useMe()
  const { colors }   = useTheme()
  const styles       = useThemedStyles(makeStyles)

  return (
    <Tab.Navigator
      screenOptions={({ route }: { route: any }) => ({
        headerShown: false,
        tabBarActiveTintColor: colors.brand,
        tabBarInactiveTintColor: colors.gray400,
        tabBarStyle: styles.tabBar,
        tabBarLabelStyle: styles.tabLabel,
        tabBarIcon: ({ color, size, focused }: { color: string; size: number; focused: boolean }) => {
          const icons: Record<string, { active: string; inactive: string }> = {
            HomeTab:      { active: 'home',         inactive: 'home-outline' },
            SearchTab:    { active: 'search',        inactive: 'search-outline' },
            PostAdTab:    { active: 'add-circle',    inactive: 'add-circle-outline' },
            FavoritesTab: { active: 'heart',         inactive: 'heart-outline' },
            ProfileTab:   { active: 'person',        inactive: 'person-outline' },
          }

          if (route.name === 'PostAdTab') {
            return (
              <View style={styles.postAdIcon}>
                <Ionicons name="add" size={26} color={colors.white} />
              </View>
            )
          }

          const icon = icons[route.name] ?? { active: 'ellipse', inactive: 'ellipse-outline' }
          const name = (focused ? icon.active : icon.inactive) as keyof typeof Ionicons.glyphMap
          return <Ionicons name={name} size={size} color={color} />
        },
      })}
    >
      <Tab.Screen name="HomeTab"      component={HomeScreen}      options={{ tabBarLabel: t('tabs.home') }} />
      <Tab.Screen name="SearchTab"    component={SearchScreen}    options={{ tabBarLabel: t('tabs.browse') }} />
      <Tab.Screen
        name="PostAdTab"
        component={PostAdPlaceholder}
        options={{ tabBarLabel: '' }}
        listeners={{
          tabPress: (e) => {
            e.preventDefault()
            if (!user) {
              navigation.navigate('Auth')
            } else if (!user.roles.includes('SELLER')) {
              Alert.alert(
                'Seller Account Required',
                'Posting listings requires a Seller account. Your current account is set up for buying only.\n\nWould you like to set up a Seller account?',
                [
                  { text: 'Not Now', style: 'cancel' },
                  { text: 'Become a Seller', onPress: () => navigation.navigate('BecomeSeller') },
                ],
              )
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

const makeStyles = (colors: ReturnType<typeof useTheme>['colors']) => StyleSheet.create({
  tabBar: {
    borderTopColor: colors.borderSubtle,
    borderTopWidth: 1,
    paddingBottom: 6,
    paddingTop: 6,
    height: 64,
    backgroundColor: colors.tabBarBg,
  },
  tabLabel: {
    fontSize: 11,
    fontWeight: fontWeight.medium,
    marginTop: 2,
  },
  postAdIcon: {
    width: 48,
    height: 48,
    borderRadius: radius.full,
    backgroundColor: colors.brand,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
    shadowColor: colors.brand,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
    elevation: 6,
  },
})
