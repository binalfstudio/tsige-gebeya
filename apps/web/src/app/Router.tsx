import { createBrowserRouter, RouterProvider } from 'react-router-dom'
import { Layout } from '@/components/layout/Layout'
import { SellerDashboardLayout } from '@/pages/dashboard/DashboardLayout'
import { ProtectedRoute } from '@/components/auth/ProtectedRoute'

// ── Public pages ──────────────────────────────────────────────
import { HomePage }           from '@/pages/public/HomePage'
import { SearchPage }         from '@/pages/public/SearchPage'
import { ListingDetailPage }  from '@/pages/public/ListingDetailPage'
import { SellerProfilePage }  from '@/pages/public/SellerProfilePage'

// ── Auth pages ────────────────────────────────────────────────
import { LoginPage }    from '@/pages/auth/LoginPage'
import { RegisterPage } from '@/pages/auth/RegisterPage'

// ── Dashboard pages ───────────────────────────────────────────
import { DashboardOverviewPage }   from '@/pages/dashboard/DashboardOverviewPage'
import { MyListingsPage }          from '@/pages/dashboard/MyListingsPage'
import { CreateEditListingPage }   from '@/pages/dashboard/CreateEditListingPage'
import { BecomeSellerPage }        from '@/pages/dashboard/BecomeSellerPage'
import { FavoritesPage }           from '@/pages/dashboard/FavoritesPage'
import { OrdersPage }             from '@/pages/dashboard/OrdersPage'
import { OrderDetailPage }        from '@/pages/dashboard/OrderDetailPage'
import { CheckoutPage }           from '@/pages/dashboard/CheckoutPage'

// ── Admin pages ───────────────────────────────────────────────
import { AdminDashboardPage }     from '@/pages/admin/AdminDashboardPage'

// ── Messages pages ────────────────────────────────────────────
import { ConversationsPage } from '@/pages/messages/ConversationsPage'
import { ChatPage }          from '@/pages/messages/ChatPage'

// ── 404 ───────────────────────────────────────────────────────
function NotFound() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4 text-center p-4">
      <p className="text-6xl font-black text-gray-200">404</p>
      <h1 className="text-xl font-bold text-gray-900">Page not found</h1>
      <p className="text-gray-500 text-sm max-w-sm">
        The page you're looking for doesn't exist or has been moved.
      </p>
      <a href="/" className="text-brand-600 hover:underline text-sm">← Back to Home</a>
    </div>
  )
}

const router = createBrowserRouter([
  {
    path: '/',
    element: <Layout />,
    children: [
      { index: true,            element: <HomePage /> },
      { path: 'search',         element: <SearchPage /> },
      { path: 'listings/:slug', element: <ListingDetailPage /> },
      { path: 'sellers/:id',    element: <SellerProfilePage /> },
      {
        path: 'checkout/:listingId',
        element: <ProtectedRoute><CheckoutPage /></ProtectedRoute>,
      },
      {
        path: 'favorites',
        element: <ProtectedRoute><FavoritesPage /></ProtectedRoute>,
      },
      {
        path: 'conversations',
        element: <ProtectedRoute><ConversationsPage /></ProtectedRoute>,
      },
      {
        path: 'conversations/:id',
        element: <ProtectedRoute><ChatPage /></ProtectedRoute>,
      },
      { path: '*', element: <NotFound /> },
    ],
  },

  // Auth — full-screen
  { path: '/auth/login',    element: <LoginPage /> },
  { path: '/auth/register', element: <RegisterPage /> },

  // Seller Dashboard — protected
  {
    path: '/dashboard',
    element: <ProtectedRoute><SellerDashboardLayout /></ProtectedRoute>,
    children: [
      { index: true,               element: <DashboardOverviewPage /> },
      { path: 'listings',          element: <MyListingsPage /> },
      { path: 'listings/new',      element: <ProtectedRoute requireSeller><CreateEditListingPage /></ProtectedRoute> },
      { path: 'listings/:id/edit', element: <ProtectedRoute requireSeller><CreateEditListingPage /></ProtectedRoute> },
      { path: 'orders',            element: <OrdersPage /> },
      { path: 'orders/:id',        element: <OrderDetailPage /> },
      { path: 'become-seller',     element: <BecomeSellerPage /> },
      { path: 'profile',           element: <DashboardOverviewPage /> },
    ],
  },

  // Admin Dashboard — protected (ADMIN, SUPER_ADMIN)
  {
    path: '/admin',
    element: <ProtectedRoute requireAdmin><AdminDashboardPage /></ProtectedRoute>,
  },
])

export function AppRouter() {
  return <RouterProvider router={router} />
}
