// =============================================================
// Reports Controller
// =============================================================

import type { Request, Response, NextFunction } from 'express'
import { sendSuccess, sendPaginated } from '@/shared/utils/response'
import {
  createReport,
  getMyReports,
  listReports,
  resolveReport,
  type CreateReportInput,
  type ResolveReportInput,
} from './reports.service'

// POST /api/v1/reports
export async function handleCreateReport(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const report = await createReport(req.user!.id, req.body as CreateReportInput)
    sendSuccess(res, report, 201)
  } catch (e) { next(e) }
}

// GET /api/v1/reports/mine
export async function handleMyReports(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { reports, page, limit, total } = await getMyReports(req.user!.id, req)
    sendPaginated(res, reports, { page, limit, total })
  } catch (e) { next(e) }
}

// GET /api/v1/reports (Admin / Moderator)
export async function handleListReports(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { reports, page, limit, total, pendingCount } = await listReports(req)
    sendSuccess(res, {
      data: reports,
      pendingCount,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    })
  } catch (e) { next(e) }
}

// PATCH /api/v1/reports/:id/resolve (Admin / Moderator)
export async function handleResolveReport(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const resolved = await resolveReport(
      req.params['id'] ?? '',
      req.user!.id,
      req.body as ResolveReportInput,
    )
    sendSuccess(res, resolved)
  } catch (e) { next(e) }
}
