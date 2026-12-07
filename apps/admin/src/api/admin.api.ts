import { apiClient } from './client'

export interface AdminStats {
  users: {
    total: number
    newToday: number
  }
  listings: {
    total: number
    newToday: number
    pending: number
    active: number
  }
  orders: {
    total: number
    byStatus: Record<string, number>
  }
  revenue: {
    total: number
  }
  topCategories: Array<{
    name: string
    count: number
  }>
  recentOrders: Array<{
    id: string
    status: string
    totalAmount: string | number
    currency: string
    createdAt: string
    buyer: { firstName: string; lastName: string }
    listing: { title: string }
  }>
}

export interface AdminListing {
  id: string
  title: string
  description?: string
  status: string
  price: string | number
  currency: string
  createdAt: string
  publishedAt: string | null
  views: number
  slug: string
  category: { name: string }
  location: { name: string }
  seller: { id: string; firstName: string; lastName: string; email: string }
  images: Array<{ url: string; isPrimary: boolean }>
}

export interface AdminUserItem {
  id: string
  firstName: string
  lastName: string
  email: string
  phone: string | null
  status: string
  emailVerified: boolean
  createdAt: string
  lastLoginAt: string | null
  roles: Array<{ role: string }>
  sellerProfile: {
    id: string
    businessName: string
    isVerified: boolean
    totalListings: number
  } | null
}

export interface AdminOrderItem {
  id: string
  status: string
  totalAmount: string | number
  currency: string
  notes: string | null
  createdAt: string
  completedAt: string | null
  cancelledAt: string | null
  buyer: { id: string; firstName: string; lastName: string; email: string; phone: string | null }
  seller: { id: string; firstName: string; lastName: string; email: string; phone: string | null }
  listing: {
    id: string
    title: string
    slug: string
    images: Array<{ url: string }>
  }
  payment: {
    id: string
    provider: string
    status: string
    amount: string | number
    currency: string
  } | null
}

export interface AdminCategoryItem {
  id: string
  name: string
  nameAm: string | null
  slug: string
  description: string | null
  iconUrl: string | null
  imageUrl: string | null
  sortOrder: number
  isActive: boolean
  parentId: string | null
  parent: { id: string; name: string } | null
  children: Array<{
    id: string
    name: string
    slug: string
    _count: { listings: number }
  }>
  _count: { listings: number; children: number }
}

export interface PaginatedResult<T> {
  data: T[]
  pagination: {
    total: number
    page: number
    limit: number
    totalPages: number
  }
}

// ── Admin API Methods ─────────────────────────────────────────

export async function fetchAdminStats(): Promise<AdminStats> {
  const res = await apiClient.get<{ success: boolean; data: AdminStats }>('/admin/stats')
  return res.data.data
}

export async function fetchAdminListings(params?: {
  page?: number
  limit?: number
  status?: string
  search?: string
}): Promise<PaginatedResult<AdminListing>> {
  const res = await apiClient.get<{ success: boolean; data: PaginatedResult<AdminListing> }>('/admin/listings', { params })
  return res.data.data
}

export async function updateAdminListingStatus(
  id: string,
  status: string,
  reason?: string,
): Promise<{ id: string; status: string; title: string }> {
  const res = await apiClient.patch<{ success: boolean; data: { id: string; status: string; title: string } }>(`/admin/listings/${id}`, { status, reason })
  return res.data.data
}

export async function fetchAdminUsers(params?: {
  page?: number
  limit?: number
  status?: string
  search?: string
}): Promise<PaginatedResult<AdminUserItem>> {
  const res = await apiClient.get<{ success: boolean; data: PaginatedResult<AdminUserItem> }>('/admin/users', { params })
  return res.data.data
}

export async function updateAdminUserStatus(id: string, status: string): Promise<{ id: string; status: string }> {
  const res = await apiClient.patch<{ success: boolean; data: { id: string; status: string } }>(`/admin/users/${id}`, { status })
  return res.data.data
}

export async function fetchAdminOrders(params?: {
  page?: number
  limit?: number
  status?: string
  search?: string
}): Promise<PaginatedResult<AdminOrderItem>> {
  const res = await apiClient.get<{ success: boolean; data: PaginatedResult<AdminOrderItem> }>('/admin/orders', { params })
  return res.data.data
}

export async function updateAdminOrderStatus(id: string, status: string): Promise<{ id: string; status: string }> {
  const res = await apiClient.patch<{ success: boolean; data: { id: string; status: string } }>(`/admin/orders/${id}/status`, { status })
  return res.data.data
}

export async function verifyAdminSeller(id: string, isVerified: boolean): Promise<{ id: string; isVerified: boolean; verificationStatus: string }> {
  const res = await apiClient.patch<{ success: boolean; data: { id: string; isVerified: boolean; verificationStatus: string } }>(`/admin/sellers/${id}/verify`, { isVerified })
  return res.data.data
}

export async function fetchAdminCategories(): Promise<AdminCategoryItem[]> {
  const res = await apiClient.get<{ success: boolean; data: AdminCategoryItem[] }>('/admin/categories')
  return res.data.data
}

export async function createAdminCategory(data: {
  name: string
  nameAm?: string
  slug: string
  description?: string
  iconUrl?: string
  parentId?: string
  sortOrder?: number
}): Promise<AdminCategoryItem> {
  const res = await apiClient.post<{ success: boolean; data: AdminCategoryItem }>('/admin/categories', data)
  return res.data.data
}

export interface AdminAIUsage {
  totalRequests: number
  successRequests: number
  failedRequests: number
  successRate: number
  totalTokens: number
  avgDurationMs: number
  byType: Record<string, number>
  recentRequests: Array<{
    id: string
    type: string
    provider: string
    totalTokens: number | null
    durationMs: number | null
    success: boolean
    errorMessage: string | null
    createdAt: string
    user: { id: string; firstName: string; lastName: string; email: string }
    rawInput: string | null
  }>
}

export async function fetchAdminAIUsage(): Promise<AdminAIUsage> {
  const res = await apiClient.get<{ success: boolean; data: AdminAIUsage }>('/admin/ai-usage')
  return res.data.data
}

export async function testListingAssist(rawText: string, language: 'en' | 'am' | 'mixed' = 'en') {
  const res = await apiClient.post<{ success: boolean; data: { draft: any } }>('/ai/listing-assist', {
    rawText,
    language,
  })
  return res.data.data
}

export async function testBuyerAssist(query: string) {
  const res = await apiClient.post<{ success: boolean; data: any }>('/ai/buyer-assist', {
    query,
  })
  return res.data.data
}

export async function testModerate(data: { title: string; description: string; categoryName: string; price: number }) {
  const res = await apiClient.post<{ success: boolean; data: any }>('/ai/moderate', data)
  return res.data.data
}

// ── Reports & Moderation ──────────────────────────────────────

export interface AdminReportItem {
  id: string
  reason: string
  details: string | null
  status: string
  resolution: string | null
  resolvedAt: string | null
  createdAt: string
  reporter: { id: string; firstName: string; lastName: string; email: string | null }
  listing: {
    id: string
    title: string
    slug: string
    status: string
    sellerId: string
    images: Array<{ url: string }>
  } | null
  reportedUser: {
    id: string
    firstName: string
    lastName: string
    email: string | null
    status: string
  } | null
  resolver: { id: string; firstName: string; lastName: string } | null
}

export async function fetchAdminReports(params?: {
  page?: number
  limit?: number
  status?: string
  reason?: string
}): Promise<PaginatedResult<AdminReportItem> & { pendingCount: number }> {
  const res = await apiClient.get<{
    success: boolean
    data: PaginatedResult<AdminReportItem> & { pendingCount: number }
  }>('/reports', { params })
  return res.data.data
}

export async function resolveAdminReport(
  id: string,
  payload: {
    status: 'RESOLVED_ACTION_TAKEN' | 'RESOLVED_NO_ACTION' | 'DISMISSED'
    resolution?: string
    action?: 'NONE' | 'REMOVE_LISTING' | 'WARN_USER' | 'SUSPEND_USER'
  },
): Promise<AdminReportItem> {
  const res = await apiClient.patch<{ success: boolean; data: AdminReportItem }>(
    `/reports/${id}/resolve`,
    payload,
  )
  return res.data.data
}
