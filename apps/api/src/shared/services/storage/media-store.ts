// =============================================================
// Persistent Media Store
// Stores uploaded images (listings, avatars, receipts) in PostgreSQL
// alongside local disk so files survive ephemeral container restarts
// and deployments on free-tier hosting (Render).
// =============================================================

import fs from 'fs/promises'
import sharp from 'sharp'
import { prisma } from '@/prisma'
import { logger } from '@/shared/utils/logger'

const MAX_DIMENSION = 1400

async function optimizeImageBuffer(
  raw: Buffer,
  mimeType: string,
): Promise<{ buffer: Buffer; mimeType: string }> {
  try {
    if (mimeType === 'image/gif') {
      return { buffer: raw, mimeType }
    }

    const pipeline = sharp(raw)
      .rotate()
      .resize(MAX_DIMENSION, MAX_DIMENSION, {
        fit: 'inside',
        withoutEnlargement: true,
      })

    if (mimeType === 'image/png') {
      return {
        buffer: await pipeline.png({ compressionLevel: 8 }).toBuffer(),
        mimeType: 'image/png',
      }
    }
    if (mimeType === 'image/webp') {
      return {
        buffer: await pipeline.webp({ quality: 82 }).toBuffer(),
        mimeType: 'image/webp',
      }
    }
    return {
      buffer: await pipeline.jpeg({ quality: 82, mozjpeg: true }).toBuffer(),
      mimeType: 'image/jpeg',
    }
  } catch (err) {
    logger.warn({ err, mimeType }, 'Image optimization skipped — storing raw bytes')
    return { buffer: raw, mimeType }
  }
}

export async function persistUploadedMedia(
  diskPath: string,
  publicPath: string,
  inputMimeType: string,
): Promise<number> {
  const raw = await fs.readFile(diskPath)
  const { buffer, mimeType } = await optimizeImageBuffer(raw, inputMimeType)

  // Keep the local disk copy optimized too
  await fs.writeFile(diskPath, buffer).catch(() => {})

  await prisma.mediaFile.upsert({
    where: { path: publicPath },
    update: { mimeType, sizeBytes: buffer.length, data: buffer },
    create: { path: publicPath, mimeType, sizeBytes: buffer.length, data: buffer },
  })

  return buffer.length
}

export async function findStoredMedia(publicPath: string) {
  return prisma.mediaFile.findUnique({
    where: { path: publicPath },
    select: { mimeType: true, data: true },
  })
}

export async function deleteStoredMedia(publicPath: string): Promise<void> {
  if (!publicPath.startsWith('/uploads/')) return
  await prisma.mediaFile.deleteMany({ where: { path: publicPath } }).catch(() => {})
}
