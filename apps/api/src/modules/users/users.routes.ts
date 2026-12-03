// =============================================================
// Users Routes — all require authentication
// =============================================================

import { Router, IRouter } from 'express'
import multer from 'multer'
import path from 'path'
import fs from 'fs'
import { authenticate } from '@/shared/middleware/auth.middleware'
import { validateBody, validateParams } from '@/shared/middleware/validate.middleware'
import { asyncHandler } from '@/shared/utils/asyncHandler'
import {
  UpdateProfileSchema,
  CreateAddressSchema,
  UpdateAddressSchema,
  IdParamSchema,
} from '@ethiopian-marketplace/validation'
import { z } from 'zod'
import {
  handleGetProfile,
  handleUpdateProfile,
  handleChangePassword,
  handleDeactivate,
  handleListAddresses,
  handleCreateAddress,
  handleUpdateAddress,
  handleDeleteAddress,
  handleSetDefaultAddress,
  handleAvatarUpload,
} from './users.controller'

export const usersRouter: IRouter = Router()

// ── Avatar multer — disk storage ──────────────────────────────
const avatarDir = path.join(process.cwd(), 'public', 'uploads', 'avatars')
if (!fs.existsSync(avatarDir)) fs.mkdirSync(avatarDir, { recursive: true })

const avatarUpload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, avatarDir),
    filename: (_req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase() || '.jpg'
      cb(null, `${Date.now()}-${Math.random().toString(36).slice(2)}${ext}`)
    },
  }),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB
  fileFilter: (_req, file, cb) => {
    if (['image/jpeg', 'image/png', 'image/webp'].includes(file.mimetype)) cb(null, true)
    else cb(new Error('Only JPEG, PNG, WebP images are allowed.'))
  },
})

usersRouter.use(authenticate)

// ── Profile ───────────────────────────────────────────────────

usersRouter.get('/me', asyncHandler(handleGetProfile))
usersRouter.patch('/me', validateBody(UpdateProfileSchema), asyncHandler(handleUpdateProfile))
usersRouter.delete('/me', asyncHandler(handleDeactivate))

// ── Avatar upload ─────────────────────────────────────────────
usersRouter.post('/me/avatar', avatarUpload.single('avatar'), asyncHandler(handleAvatarUpload))

usersRouter.post(
  '/me/change-password',
  validateBody(
    z.object({
      currentPassword: z.string().min(1),
      newPassword: z.string().min(8).max(128).regex(/[a-zA-Z]/).regex(/[0-9]/),
    }),
  ),
  asyncHandler(handleChangePassword),
)

// ── Addresses ─────────────────────────────────────────────────

usersRouter.get('/me/addresses', asyncHandler(handleListAddresses))
usersRouter.post('/me/addresses', validateBody(CreateAddressSchema), asyncHandler(handleCreateAddress))

usersRouter.patch(
  '/me/addresses/:id',
  validateParams(IdParamSchema),
  validateBody(UpdateAddressSchema),
  asyncHandler(handleUpdateAddress),
)

usersRouter.delete(
  '/me/addresses/:id',
  validateParams(IdParamSchema),
  asyncHandler(handleDeleteAddress),
)

usersRouter.patch(
  '/me/addresses/:id/default',
  validateParams(IdParamSchema),
  asyncHandler(handleSetDefaultAddress),
)
