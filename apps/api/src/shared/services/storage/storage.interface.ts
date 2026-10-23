// =============================================================
// Storage Provider Interface
// All file storage operations go through this abstraction.
// Switching from R2 → S3 → Cloudinary requires only swapping
// the provider implementation — no changes to upload logic.
// =============================================================

export interface UploadOptions {
  /** Target key/path inside the bucket, e.g. "listings/abc123/image-1.webp" */
  key: string
  /** MIME type of the file */
  mimeType: string
  /** Optional metadata to store with the object */
  metadata?: Record<string, string>
  /** Make the object publicly readable (default: true for marketplace images) */
  isPublic?: boolean
}

export interface UploadResult {
  /** Full public URL to access the file */
  url: string
  /** The storage key used */
  key: string
  /** Size in bytes */
  sizeBytes: number
}

export interface StorageProvider {
  /**
   * Upload a file buffer to object storage.
   * Returns the public URL.
   */
  upload(fileBuffer: Buffer, options: UploadOptions): Promise<UploadResult>

  /**
   * Delete a file by its storage key.
   */
  delete(key: string): Promise<void>

  /**
   * Delete multiple files by their storage keys.
   */
  deleteMany(keys: string[]): Promise<void>

  /**
   * Generate a pre-signed URL for temporary access to a private file.
   * @param expiresInSeconds — how long the URL is valid
   */
  getSignedUrl(key: string, expiresInSeconds: number): Promise<string>
}

// ── Key generation helpers ────────────────────────────────────

import { v4 as uuidv4 } from 'uuid'
import path from 'path'

/**
 * Generate a safe, unique storage key for a listing image.
 * Format: listings/<listingId>/<uuid>.<ext>
 */
export function listingImageKey(listingId: string, originalFilename: string): string {
  const ext = path.extname(originalFilename).toLowerCase().replace(/[^.a-z0-9]/g, '')
  return `listings/${listingId}/${uuidv4()}${ext}`
}

/**
 * Generate a storage key for a seller avatar/logo.
 */
export function sellerLogoKey(sellerId: string, originalFilename: string): string {
  const ext = path.extname(originalFilename).toLowerCase().replace(/[^.a-z0-9]/g, '')
  return `sellers/${sellerId}/logo-${uuidv4()}${ext}`
}

/**
 * Generate a storage key for a seller verification document.
 */
export function verificationDocKey(sellerId: string, originalFilename: string): string {
  const ext = path.extname(originalFilename).toLowerCase().replace(/[^.a-z0-9]/g, '')
  return `verifications/${sellerId}/${uuidv4()}${ext}`
}
