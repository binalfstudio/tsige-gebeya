import { Router, IRouter } from 'express'
import multer from 'multer'
import path from 'path'
import fs from 'fs'
import { authenticate, requireRole } from '@/shared/middleware/auth.middleware'
import { asyncHandler } from '@/shared/utils/asyncHandler'
import {
  handleCreateOrder,
  handleGetOrder,
  handleListOrders,
  handleUpdateStatus,
  handleCancelOrder,
  handleAdminListOrders,
  handleAdminOrderStats,
  handleUploadReceipt,
  handleVerifyReceipt,
  handleRejectReceipt,
} from './orders.controller'

export const ordersRouter: IRouter = Router()

const auth      = [authenticate]
const adminAuth = [authenticate, requireRole('ADMIN', 'SUPER_ADMIN')]

// ── Multer — storage for payment receipt screenshots ──────────
const receiptUploadDir = fs.existsSync(path.join(process.cwd(), 'apps', 'api', 'public'))
  ? path.join(process.cwd(), 'apps', 'api', 'public', 'uploads', 'receipts')
  : path.join(process.cwd(), 'public', 'uploads', 'receipts')
if (!fs.existsSync(receiptUploadDir)) fs.mkdirSync(receiptUploadDir, { recursive: true })

const receiptStorage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, receiptUploadDir),
  filename:    (_req, file, cb) => {
    const ext  = path.extname(file.originalname).toLowerCase() || '.jpg'
    const name = `receipt-${Date.now()}-${Math.random().toString(36).slice(2)}${ext}`
    cb(null, name)
  },
})

const uploadReceiptMiddleware = multer({
  storage: receiptStorage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
  fileFilter: (_req, file, cb) => {
    const allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/heic']
    if (allowed.includes(file.mimetype) || file.mimetype.startsWith('image/')) cb(null, true)
    else cb(new Error('Only image files (JPEG, PNG, WebP) are allowed for payment receipts.'))
  },
})

// ── Buyer/Seller ──────────────────────────────────────────────
ordersRouter.get('/',                     ...auth, asyncHandler(handleListOrders))
ordersRouter.post('/',                    ...auth, asyncHandler(handleCreateOrder))
ordersRouter.get('/:id',                  ...auth, asyncHandler(handleGetOrder))
ordersRouter.patch('/:id/status',         ...auth, asyncHandler(handleUpdateStatus))
ordersRouter.post('/:id/cancel',          ...auth, asyncHandler(handleCancelOrder))

// ── Payment Receipt Upload & Verification ──────────────────────
ordersRouter.post(
  '/:id/receipt',
  ...auth,
  uploadReceiptMiddleware.single('receipt'),
  asyncHandler(handleUploadReceipt),
)
ordersRouter.post('/:id/verify-receipt',  ...auth, asyncHandler(handleVerifyReceipt))
ordersRouter.post('/:id/reject-receipt',  ...auth, asyncHandler(handleRejectReceipt))

// ── Admin ─────────────────────────────────────────────────────
ordersRouter.get('/admin/all',   ...adminAuth, asyncHandler(handleAdminListOrders))
ordersRouter.get('/admin/stats', ...adminAuth, asyncHandler(handleAdminOrderStats))
