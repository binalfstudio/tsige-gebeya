/**
 * generate-app-assets.ts
 * Generates:
 *   icon.png          1024×1024  (App Store / Play Store icon)
 *   adaptive-icon.png 1024×1024  (Android adaptive icon foreground — logo centred on transparent)
 *   splash.png        2048×2048  (Expo splash screen — logo centred on brand green)
 *   favicon.png       196×196
 *
 * Run: npx tsx generate-app-assets.ts
 */

import sharp from 'sharp'
import path  from 'path'
import fs    from 'fs'

const LOGO_SRC   = path.join(__dirname, 'apps/mobile/assets/logo.png')
const ASSETS_DIR = path.join(__dirname, 'apps/mobile/assets')

const BRAND_GREEN  = { r: 0,   g: 140, b: 85  }   // #008C55
const WHITE        = { r: 255, g: 255, b: 255 }

async function run() {
  if (!fs.existsSync(LOGO_SRC)) {
    console.error('❌ Logo not found at:', LOGO_SRC)
    process.exit(1)
  }

  // ── 1. icon.png  ─────────────────────────────────────────────────────────────
  // 1024×1024, white background, logo centred at ~65% of canvas width
  console.log('🎨 Generating icon.png ...')
  const ICON_SIZE   = 1024
  const LOGO_W_ICON = Math.round(ICON_SIZE * 0.70)

  const logoForIcon = await sharp(LOGO_SRC)
    .resize(LOGO_W_ICON, Math.round(ICON_SIZE * 0.70), { fit: 'inside' })
    .toBuffer()

  const iconMeta = await sharp(logoForIcon).metadata()
  const iconOffX  = Math.round((ICON_SIZE - (iconMeta.width  ?? LOGO_W_ICON)) / 2)
  const iconOffY  = Math.round((ICON_SIZE - (iconMeta.height ?? LOGO_W_ICON)) / 2)

  await sharp({
    create: { width: ICON_SIZE, height: ICON_SIZE, channels: 4,
      background: { ...WHITE, alpha: 1 } },
  })
    .composite([{ input: logoForIcon, left: iconOffX, top: iconOffY }])
    .png()
    .toFile(path.join(ASSETS_DIR, 'icon.png'))

  console.log('  ✅ icon.png (1024×1024, white bg)')

  // ── 2. adaptive-icon.png  ─────────────────────────────────────────────────────
  // 1024×1024 transparent background, logo centred at 68% (Android safe zone ~66%)
  console.log('🎨 Generating adaptive-icon.png ...')
  const ADAPT_SIZE   = 1024
  const LOGO_W_ADAPT = Math.round(ADAPT_SIZE * 0.60)

  const logoForAdapt = await sharp(LOGO_SRC)
    .resize(LOGO_W_ADAPT, Math.round(ADAPT_SIZE * 0.60), { fit: 'inside' })
    .toBuffer()

  const adaptMeta = await sharp(logoForAdapt).metadata()
  const adaptOffX  = Math.round((ADAPT_SIZE - (adaptMeta.width  ?? LOGO_W_ADAPT)) / 2)
  const adaptOffY  = Math.round((ADAPT_SIZE - (adaptMeta.height ?? LOGO_W_ADAPT)) / 2)

  await sharp({
    create: { width: ADAPT_SIZE, height: ADAPT_SIZE, channels: 4,
      background: { r: 0, g: 0, b: 0, alpha: 0 } },
  })
    .composite([{ input: logoForAdapt, left: adaptOffX, top: adaptOffY }])
    .png()
    .toFile(path.join(ASSETS_DIR, 'adaptive-icon.png'))

  console.log('  ✅ adaptive-icon.png (1024×1024, transparent bg)')

  // ── 3. splash.png  ───────────────────────────────────────────────────────────
  // 2048×2048, brand green background, logo centred at 55% width
  console.log('🎨 Generating splash.png ...')
  const SPLASH_SIZE   = 2048
  const LOGO_W_SPLASH = Math.round(SPLASH_SIZE * 0.55)

  const logoForSplash = await sharp(LOGO_SRC)
    .resize(LOGO_W_SPLASH, Math.round(SPLASH_SIZE * 0.55), { fit: 'inside' })
    .toBuffer()

  const splashMeta = await sharp(logoForSplash).metadata()
  const splashOffX  = Math.round((SPLASH_SIZE - (splashMeta.width  ?? LOGO_W_SPLASH)) / 2)
  const splashOffY  = Math.round((SPLASH_SIZE - (splashMeta.height ?? LOGO_W_SPLASH)) / 2)

  // The logo has a white background — put it on a white pill/rounded rect to look clean on green
  // We just composite it directly; the logo's own white bg will form a natural card look
  await sharp({
    create: { width: SPLASH_SIZE, height: SPLASH_SIZE, channels: 4,
      background: { ...BRAND_GREEN, alpha: 1 } },
  })
    .composite([{ input: logoForSplash, left: splashOffX, top: splashOffY }])
    .png()
    .toFile(path.join(ASSETS_DIR, 'splash.png'))

  console.log('  ✅ splash.png (2048×2048, #008C55 green bg)')

  // ── 4. favicon.png  ──────────────────────────────────────────────────────────
  console.log('🎨 Generating favicon.png ...')
  const FAV_SIZE   = 196
  const LOGO_W_FAV = Math.round(FAV_SIZE * 0.70)

  const logoForFav = await sharp(LOGO_SRC)
    .resize(LOGO_W_FAV, Math.round(FAV_SIZE * 0.70), { fit: 'inside' })
    .toBuffer()

  const favMeta = await sharp(logoForFav).metadata()
  const favOffX  = Math.round((FAV_SIZE - (favMeta.width  ?? LOGO_W_FAV)) / 2)
  const favOffY  = Math.round((FAV_SIZE - (favMeta.height ?? LOGO_W_FAV)) / 2)

  await sharp({
    create: { width: FAV_SIZE, height: FAV_SIZE, channels: 4,
      background: { ...WHITE, alpha: 1 } },
  })
    .composite([{ input: logoForFav, left: favOffX, top: favOffY }])
    .png()
    .toFile(path.join(ASSETS_DIR, 'favicon.png'))

  console.log('  ✅ favicon.png (196×196, white bg)')

  console.log('\n✅ All mobile assets generated successfully!\n')
}

run().catch((e) => { console.error('❌ Error:', e); process.exit(1) })
