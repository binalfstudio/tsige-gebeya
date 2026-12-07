import type { NativeStackScreenProps } from '@react-navigation/native-stack'
import type { NavigatorScreenParams } from '@react-navigation/native'

export type RootStackParamList = {
  Auth:          undefined
  Main:          NavigatorScreenParams<TabParamList> | undefined
  ListingDetail: { slug: string }
  SellerProfile: { id: string }
  CreateListing: { id?: string }
  BecomeSeller:  undefined
  Conversations: undefined
  Chat:          { conversationId: string; recipientName?: string; listingTitle?: string }
  Language:      undefined
  Notifications: undefined
  MyListings:       undefined
  AccountSettings:  undefined
  EditListing:      { id: string }
  StoreSettings:    undefined
  ChangePassword:   undefined
  AIAssistant:      undefined
  AIBuyerAssistant: undefined
  Addresses:        undefined
  Orders:           { initialTab?: 'buyer' | 'seller' } | undefined
  OrderDetail:      { orderId: string }
  Checkout:         { listing: { id: string; title: string; price: number; currency: string; images?: string[] } }
  PromoteListing:       { listingId: string; listingTitle: string }
  AdminPendingListings: undefined
}

export type AuthStackParamList = {
  Login:          undefined
  Register:       undefined
  ForgotPassword: undefined
}

export type TabParamList = {
  HomeTab:      undefined
  SearchTab:    { categoryId?: string; q?: string } | undefined
  PostAdTab:    undefined
  FavoritesTab: undefined
  ProfileTab:   undefined
}

export type RootStackProps<T extends keyof RootStackParamList> =
  NativeStackScreenProps<RootStackParamList, T>

export type AuthStackProps<T extends keyof AuthStackParamList> =
  NativeStackScreenProps<AuthStackParamList, T>
