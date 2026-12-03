// =============================================================
// generate-placeholders.ts
// - Creates colored placeholder images for each category using sharp
// - Saves them to public/uploads/listings/
// - Updates ALL listing images in the DB to use the local backend URL
//   (relative path so it works on any IP/host)
//
// Run with:
//   cd apps/api  or via monorepo:
//   DATABASE_URL=... npx tsx prisma/generate-placeholders.ts
// =============================================================

import sharp from 'sharp'
import path  from 'path'
import fs    from 'fs'
import { PrismaClient } from '@prisma/client'

const prisma   = new PrismaClient()
const UPLOADS  = path.join(process.cwd(), 'public', 'uploads', 'listings')

// ── One distinct color per root category ──────────────────────
const CATEGORY_PALETTES: Record<string, { bg: [number,number,number]; text: string }> = {
  'electronics':          { bg: [22,  163, 74],   text: '📱' },
  'vehicles':             { bg: [59,  130, 246],  text: '🚗' },
  'property':             { bg: [139, 92,  246],  text: '🏠' },
  'fashion':              { bg: [236, 72,  153],  text: '👗' },
  'home-furniture':       { bg: [249, 115, 22],   text: '🛋️'  },
  'services':             { bg: [6,   182, 212],  text: '🔧' },
  'agriculture':          { bg: [16,  185, 129],  text: '🌾' },
  'baby-kids':            { bg: [245, 158, 11],   text: '🍼' },
  'sports-fitness':       { bg: [239, 68,  68],   text: '⚽' },
  'books-education':      { bg: [99,  102, 241],  text: '📚' },
  'beauty-personal-care': { bg: [217, 70,  239],  text: '💄' },
  'food-beverages':       { bg: [234, 179, 8],    text: '🍲' },
  'industrial-business':  { bg: [107, 114, 128],  text: '🏭' },
  'jobs':                 { bg: [20,  184, 166],  text: '💼' },
  'other':                { bg: [156, 163, 175],  text: '📦' },
}

async function generatePlaceholder(slug: string, palette: { bg: [number,number,number]; text: string }): Promise<string> {
  if (!fs.existsSync(UPLOADS)) fs.mkdirSync(UPLOADS, { recursive: true })

  const filename = `placeholder-${slug}.jpg`
  const filepath = path.join(UPLOADS, filename)

  const [r, g, b] = palette.bg

  // Create a simple 800×600 colored image with a subtle gradient effect
  // using solid color as base + a slightly lighter center circle
  const svgBuffer = Buffer.from(`
    <svg width="800" height="600" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <radialGradient id="grad" cx="50%" cy="45%" r="55%">
          <stop offset="0%"   stop-color="rgb(${Math.min(r+40,255)},${Math.min(g+40,255)},${Math.min(b+40,255)})" />
          <stop offset="100%" stop-color="rgb(${r},${g},${b})" />
        </radialGradient>
      </defs>
      <rect width="800" height="600" fill="url(#grad)" />
      <text x="400" y="260" font-size="120" text-anchor="middle" dominant-baseline="middle" font-family="Arial">${palette.text}</text>
      <text x="400" y="370" font-size="36" text-anchor="middle" dominant-baseline="middle" font-family="Arial" fill="rgba(255,255,255,0.85)" font-weight="bold">${slug.replace(/-/g,' ').replace(/\b\w/g,(l)=>l.toUpperCase())}</text>
      <text x="400" y="420" font-size="22" text-anchor="middle" dominant-baseline="middle" font-family="Arial" fill="rgba(255,255,255,0.6)">EthioMarket</text>
    </svg>
  `)

  await sharp(svgBuffer)
    .resize(800, 600)
    .jpeg({ quality: 85 })
    .toFile(filepath)

  return `/uploads/listings/${filename}`
}

async function main() {
  console.log('\n🎨 Generating category placeholder images...\n')

  // 1. Generate one image per root category
  const slugToPath: Record<string, string> = {}

  for (const [slug, palette] of Object.entries(CATEGORY_PALETTES)) {
    const relativePath = await generatePlaceholder(slug, palette)
    slugToPath[slug] = relativePath
    console.log(`   ✅ ${slug}  →  ${relativePath}`)
  }

  // 2. Load all categories to map category IDs → root category slug
  console.log('\n📦 Mapping category IDs to root slugs...')

  const categories = await prisma.category.findMany({
    select: { id: true, slug: true, parentId: true },
  })

  // Build id→slug and id→parentId maps
  const idToSlug     = new Map(categories.map((c) => [c.id, c.slug]))
  const idToParentId = new Map(categories.map((c) => [c.id, c.parentId]))

  // Resolve a category ID to its root slug
  function getRootSlug(catId: string): string {
    let current = catId
    for (let i = 0; i < 5; i++) {
      const parentId = idToParentId.get(current)
      if (!parentId) break
      current = parentId
    }
    return idToSlug.get(current) ?? 'other'
  }

  // 3. Update all listing images to use local placeholder
  console.log('\n🔄 Updating listing images in database...')

  const listings = await prisma.listing.findMany({
    select: { id: true, categoryId: true },
  })

  let updated = 0
  for (const listing of listings) {
    const rootSlug   = getRootSlug(listing.categoryId)
    const imgPath    = slugToPath[rootSlug] ?? slugToPath['other']!

    // Delete existing images
    await prisma.listingImage.deleteMany({ where: { listingId: listing.id } })

    // Create fresh image record with local relative path
    await prisma.listingImage.create({
      data: {
        listingId:    listing.id,
        url:          imgPath,
        thumbnailUrl: imgPath,
        isPrimary:    true,
        sortOrder:    0,
      },
    })
    updated++
  }

  console.log(`\n✅ Updated ${updated} listings with local placeholder images.`)
  console.log('   Images are served from the backend — no internet needed.\n')
}

main()
  .catch((err) => {
    console.error('❌ Failed:', err)
    process.exit(1)
  })
  .finally(() => prisma.$disconnect())
