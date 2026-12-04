// =============================================================
// Users Controller
// =============================================================

import { Request, Response, NextFunction } from 'express'
import { sendSuccess, sendNoContent } from '@/shared/utils/response'
import {
  getProfile,
  updateProfile,
  changePassword,
  deactivateAccount,
  listAddresses,
  createAddress,
  updateAddress,
  deleteAddress,
  setDefaultAddress,
} from './users.service'
import type { UpdateProfileInput, ChangePasswordInput, CreateAddressInput } from './users.types'
import { persistUploadedMedia } from '@/shared/services/storage/media-store'

export async function handleGetProfile(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    sendSuccess(res, await getProfile(req.user!.id))
  } catch (err) { next(err) }
}

export async function handleUpdateProfile(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    sendSuccess(res, await updateProfile(req.user!.id, req.body as UpdateProfileInput))
  } catch (err) { next(err) }
}

export async function handleChangePassword(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { currentPassword, newPassword } = req.body as ChangePasswordInput
    await changePassword(req.user!.id, currentPassword, newPassword)
    sendSuccess(res, { message: 'Password changed. Please log in again.' })
  } catch (err) { next(err) }
}

export async function handleDeactivate(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    await deactivateAccount(req.user!.id)
    sendNoContent(res)
  } catch (err) { next(err) }
}

export async function handleListAddresses(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    sendSuccess(res, await listAddresses(req.user!.id))
  } catch (err) { next(err) }
}

export async function handleCreateAddress(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    sendSuccess(res, await createAddress(req.user!.id, req.body as CreateAddressInput), 201)
  } catch (err) { next(err) }
}

export async function handleUpdateAddress(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const id = req.params['id'] ?? ''
    sendSuccess(res, await updateAddress(req.user!.id, id, req.body as Partial<CreateAddressInput>))
  } catch (err) { next(err) }
}

export async function handleDeleteAddress(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const id = req.params['id'] ?? ''
    await deleteAddress(req.user!.id, id)
    sendNoContent(res)
  } catch (err) { next(err) }
}

export async function handleSetDefaultAddress(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const id = req.params['id'] ?? ''
    await setDefaultAddress(req.user!.id, id)
    sendSuccess(res, { message: 'Default address updated.' })
  } catch (err) { next(err) }
}

export async function handleAvatarUpload(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.file) {
      res.status(400).json({ error: { message: 'No file uploaded.' } })
      return
    }
    const avatarUrl = `/uploads/avatars/${req.file.filename}`
    await persistUploadedMedia(req.file.path, avatarUrl, req.file.mimetype)
    const user = await updateProfile(req.user!.id, { avatarUrl })
    sendSuccess(res, { avatarUrl, user })
  } catch (err) { next(err) }
}
