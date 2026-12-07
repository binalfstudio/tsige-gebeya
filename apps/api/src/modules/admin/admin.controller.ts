import type { Request, Response } from 'express'
import { sendSuccess } from '@/shared/utils/response'
import { ListingStatus, AccountStatus, OrderStatus } from '@prisma/client'
import {
  getAdminStats,
  adminListListings,
  adminUpdateListingStatus,
  adminListUsers,
  adminUpdateUserStatus,
  adminListOrders,
  adminUpdateOrderStatus,
  adminVerifySeller,
  adminListCategories,
  adminCreateCategory,
  adminGetAIUsage,
} from './admin.service'

export async function handleGetStats(_req: Request, res: Response) {
  const stats = await getAdminStats()
  sendSuccess(res, stats)
}

export async function handleAdminListings(req: Request, res: Response) {
  const result = await adminListListings({
    page:   Number(req.query.page   ?? 1),
    limit:  Number(req.query.limit  ?? 20),
    status: req.query.status as string | undefined,
    search: req.query.search as string | undefined,
  })
  sendSuccess(res, result)
}

export async function handleAdminUpdateListing(req: Request, res: Response) {
  const { status, reason } = req.body as { status: ListingStatus; reason?: string }
  const result = await adminUpdateListingStatus(req.params.id!, status, req.user?.id, reason)
  sendSuccess(res, result)
}

export async function handleAdminUsers(req: Request, res: Response) {
  const result = await adminListUsers({
    page:   Number(req.query.page   ?? 1),
    limit:  Number(req.query.limit  ?? 20),
    status: req.query.status as string | undefined,
    search: req.query.search as string | undefined,
  })
  sendSuccess(res, result)
}

export async function handleAdminUpdateUser(req: Request, res: Response) {
  const { status } = req.body as { status: AccountStatus }
  const result = await adminUpdateUserStatus(req.params.id!, status)
  sendSuccess(res, result)
}

export async function handleAdminOrders(req: Request, res: Response) {
  const result = await adminListOrders({
    page:   Number(req.query.page   ?? 1),
    limit:  Number(req.query.limit  ?? 20),
    status: req.query.status as string | undefined,
    search: req.query.search as string | undefined,
  })
  sendSuccess(res, result)
}

export async function handleAdminUpdateOrder(req: Request, res: Response) {
  const { status } = req.body as { status: OrderStatus }
  const result = await adminUpdateOrderStatus(req.params.id!, status)
  sendSuccess(res, result)
}

export async function handleAdminVerifySeller(req: Request, res: Response) {
  const { isVerified } = req.body as { isVerified: boolean }
  const result = await adminVerifySeller(req.params.id!, isVerified)
  sendSuccess(res, result)
}

export async function handleAdminCategories(_req: Request, res: Response) {
  const result = await adminListCategories()
  sendSuccess(res, result)
}

export async function handleAdminCreateCategory(req: Request, res: Response) {
  const result = await adminCreateCategory(req.body)
  sendSuccess(res, result, 201)
}

export async function handleAdminAIUsage(_req: Request, res: Response) {
  const result = await adminGetAIUsage()
  sendSuccess(res, result)
}
