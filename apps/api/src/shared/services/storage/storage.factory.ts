// =============================================================
// Storage Factory
// Returns the configured provider as a singleton.
// Only the provider chosen in STORAGE_PROVIDER is instantiated.
// =============================================================

import { config } from '@/config'
import { StorageProvider } from './storage.interface'
import { R2StorageProvider } from './r2.provider'

let _instance: StorageProvider | null = null

export function getStorageProvider(): StorageProvider {
  if (_instance) return _instance

  if (config.STORAGE_PROVIDER === 'r2') {
    _instance = new R2StorageProvider()
    return _instance
  }

  if (config.STORAGE_PROVIDER === 's3') {
    throw new Error('S3 provider not yet implemented. Set STORAGE_PROVIDER=r2.')
  }

  if (config.STORAGE_PROVIDER === 'cloudinary') {
    throw new Error('Cloudinary provider not yet implemented. Set STORAGE_PROVIDER=r2.')
  }

  // This point is unreachable due to Zod enum validation at startup
  throw new Error('Unknown storage provider in configuration.')
}
