// =============================================================
// Users Routes — all require authentication
// =============================================================

import { Router, IRouter } from 'express'
import { authenticate } from '@/shared/middleware/auth.middleware'
import { validateBody, validateParams } from '@/shared/middleware/validate.middleware'
import { asyncHandler } from '@/shared/utils/asyncHandler'
import {
  UpdateProfileSchema,
  CreateAddressSchema,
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
} from './users.controller'

export const usersRouter: IRouter = Router()

usersRouter.use(authenticate)

// ── Profile ───────────────────────────────────────────────────

usersRouter.get('/me', asyncHandler(handleGetProfile))
usersRouter.patch('/me', validateBody(UpdateProfileSchema), asyncHandler(handleUpdateProfile))
usersRouter.delete('/me', asyncHandler(handleDeactivate))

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
  validateBody(CreateAddressSchema.partial()),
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
