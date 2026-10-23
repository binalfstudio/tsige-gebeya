// =============================================================
// Cloudflare R2 Storage Provider
// R2 is S3-compatible so we use the AWS SDK v3 S3 client.
// Zero egress fees make it ideal for serving marketplace images.
// =============================================================

import {
  S3Client,
  PutObjectCommand,
  DeleteObjectCommand,
  DeleteObjectsCommand,
  GetObjectCommand,
} from '@aws-sdk/client-s3'
import { getSignedUrl } from '@aws-sdk/s3-request-presigner'
import { config } from '@/config'
import { StorageProvider, UploadOptions, UploadResult } from './storage.interface'
import { ServiceUnavailableError } from '@/shared/utils/errors'
import { logger } from '@/shared/utils/logger'

export class R2StorageProvider implements StorageProvider {
  private readonly client: S3Client
  private readonly bucket: string
  private readonly publicUrl: string

  constructor() {
    if (
      !config.R2_ACCOUNT_ID ||
      !config.R2_ACCESS_KEY_ID ||
      !config.R2_SECRET_ACCESS_KEY ||
      !config.R2_BUCKET_NAME ||
      !config.R2_PUBLIC_URL
    ) {
      throw new Error(
        'R2 storage is configured as the provider but R2_* environment variables are missing.',
      )
    }

    this.bucket = config.R2_BUCKET_NAME
    this.publicUrl = config.R2_PUBLIC_URL.replace(/\/$/, '')

    this.client = new S3Client({
      region: 'auto',
      endpoint: `https://${config.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
      credentials: {
        accessKeyId: config.R2_ACCESS_KEY_ID,
        secretAccessKey: config.R2_SECRET_ACCESS_KEY,
      },
    })
  }

  async upload(fileBuffer: Buffer, options: UploadOptions): Promise<UploadResult> {
    const { key, mimeType, metadata, isPublic = true } = options

    try {
      await this.client.send(
        new PutObjectCommand({
          Bucket: this.bucket,
          Key: key,
          Body: fileBuffer,
          ContentType: mimeType,
          ContentLength: fileBuffer.length,
          Metadata: metadata,
          // R2 does not use ACLs the same way S3 does;
          // public access is configured at the bucket/domain level
          ...(isPublic ? {} : {}),
        }),
      )

      return {
        url: `${this.publicUrl}/${key}`,
        key,
        sizeBytes: fileBuffer.length,
      }
    } catch (err) {
      logger.error({ err, key }, 'R2 upload failed')
      throw new ServiceUnavailableError('File upload failed. Please try again.')
    }
  }

  async delete(key: string): Promise<void> {
    try {
      await this.client.send(
        new DeleteObjectCommand({ Bucket: this.bucket, Key: key }),
      )
    } catch (err) {
      // Log but do not throw — a failed delete should not crash a request
      logger.error({ err, key }, 'R2 delete failed')
    }
  }

  async deleteMany(keys: string[]): Promise<void> {
    if (keys.length === 0) return

    try {
      await this.client.send(
        new DeleteObjectsCommand({
          Bucket: this.bucket,
          Delete: {
            Objects: keys.map((Key) => ({ Key })),
            Quiet: true,
          },
        }),
      )
    } catch (err) {
      logger.error({ err, count: keys.length }, 'R2 batch delete failed')
    }
  }

  async getSignedUrl(key: string, expiresInSeconds: number): Promise<string> {
    const command = new GetObjectCommand({ Bucket: this.bucket, Key: key })
    return getSignedUrl(this.client, command, { expiresIn: expiresInSeconds })
  }
}
