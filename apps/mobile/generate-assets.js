/**
 * generate-assets.js
 * Creates EthioMarket branded icon.png and splash.png using only
 * Node.js built-ins (no canvas/sharp needed).
 *
 * The output is a valid minimal PNG with the Ethiopian flag green
 * background and a simple white bag icon encoded as base64.
 *
 * Run: node generate-assets.js
 */

const fs = require('fs')
const path = require('path')

// ------------------------------------------------------------------
// Minimal PNG encoder (no dependencies)
// ------------------------------------------------------------------
const zlib = require('zlib')

function createPNG(width, height, drawFn) {
  const pixels = new Uint8Array(width * height * 4)

  // Helper: set RGBA pixel
  function setPixel(x, y, r, g, b, a = 255) {
    if (x < 0 || x >= width || y < 0 || y >= height) return
    const idx = (y * width + x) * 4
    pixels[idx]     = r
    pixels[idx + 1] = g
    pixels[idx + 2] = b
    pixels[idx + 3] = a
  }

  // Fill background
  function fillRect(x0, y0, w, h, r, g, b, a = 255) {
    for (let y = y0; y < y0 + h; y++) {
      for (let x = x0; x < x0 + w; x++) {
        setPixel(x, y, r, g, b, a)
      }
    }
  }

  // Draw filled circle
  function fillCircle(cx, cy, radius, r, g, b, a = 255) {
    for (let y = cy - radius; y <= cy + radius; y++) {
      for (let x = cx - radius; x <= cx + radius; x++) {
        if ((x - cx) ** 2 + (y - cy) ** 2 <= radius ** 2) {
          setPixel(x, y, r, g, b, a)
        }
      }
    }
  }

  // Draw thick horizontal line
  function hLine(x0, x1, y, thick, r, g, b, a = 255) {
    for (let dy = -thick; dy <= thick; dy++) {
      for (let x = x0; x <= x1; x++) {
        setPixel(x, y + dy, r, g, b, a)
      }
    }
  }

  // Draw thick vertical line
  function vLine(x, y0, y1, thick, r, g, b, a = 255) {
    for (let dx = -thick; dx <= thick; dx++) {
      for (let y = y0; y <= y1; y++) {
        setPixel(x + dx, y, r, g, b, a)
      }
    }
  }

  // Draw rectangle outline
  function strokeRect(x0, y0, w, h, thick, r, g, b, a = 255) {
    hLine(x0, x0 + w, y0,     thick, r, g, b, a)
    hLine(x0, x0 + w, y0 + h, thick, r, g, b, a)
    vLine(x0,     y0, y0 + h, thick, r, g, b, a)
    vLine(x0 + w, y0, y0 + h, thick, r, g, b, a)
  }

  drawFn({ setPixel, fillRect, fillCircle, hLine, vLine, strokeRect, width, height })

  // Build PNG binary
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])

  function chunk(type, data) {
    const typeBuf = Buffer.from(type, 'ascii')
    const dataBuf = Buffer.isBuffer(data) ? data : Buffer.from(data)
    const crcBuf  = Buffer.alloc(4)
    let crc = 0xffffffff
    const crcTable = makeCRCTable()
    ;[...typeBuf, ...dataBuf].forEach(b => { crc = (crc >>> 8) ^ crcTable[(crc ^ b) & 0xff] })
    crc = (crc ^ 0xffffffff) >>> 0
    crcBuf.writeUInt32BE(crc, 0)
    const lenBuf = Buffer.alloc(4)
    lenBuf.writeUInt32BE(dataBuf.length, 0)
    return Buffer.concat([lenBuf, typeBuf, dataBuf, crcBuf])
  }

  function makeCRCTable() {
    const t = new Uint32Array(256)
    for (let n = 0; n < 256; n++) {
      let c = n
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
      t[n] = c
    }
    return t
  }

  // IHDR
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(width,  0)
  ihdr.writeUInt32BE(height, 4)
  ihdr[8]  = 8  // bit depth
  ihdr[9]  = 2  // color type: RGB  — actually we use RGBA so set 6
  ihdr[9]  = 6  // RGBA
  ihdr[10] = 0  // compression
  ihdr[11] = 0  // filter
  ihdr[12] = 0  // interlace

  // Raw scanlines
  const rawLines = Buffer.alloc(height * (1 + width * 4))
  for (let y = 0; y < height; y++) {
    rawLines[y * (1 + width * 4)] = 0  // filter type None
    for (let x = 0; x < width; x++) {
      const src = (y * width + x) * 4
      const dst = y * (1 + width * 4) + 1 + x * 4
      rawLines[dst]     = pixels[src]
      rawLines[dst + 1] = pixels[src + 1]
      rawLines[dst + 2] = pixels[src + 2]
      rawLines[dst + 3] = pixels[src + 3]
    }
  }

  const compressed = zlib.deflateSync(rawLines)

  return Buffer.concat([
    sig,
    chunk('IHDR', ihdr),
    chunk('IDAT', compressed),
    chunk('IEND', Buffer.alloc(0)),
  ])
}

// ------------------------------------------------------------------
// Brand colours
// ------------------------------------------------------------------
const BRAND_G = [22, 163, 74]   // #16a34a
const WHITE   = [255, 255, 255]
const DARK_G  = [21, 128, 61]   // #15803d

// ------------------------------------------------------------------
// Icon  1024×1024
// ------------------------------------------------------------------
const iconSize = 1024
const iconPNG = createPNG(iconSize, iconSize, ({ fillRect, fillCircle, hLine, vLine, strokeRect, width, height }) => {
  const [R, G, B] = BRAND_G
  // Green background
  fillRect(0, 0, width, height, R, G, B)

  // White rounded square in centre (shopping bag shape)
  const cx = width / 2
  const cy = height / 2

  // --- Draw a simple shopping bag icon ---
  const bagW  = Math.round(width * 0.52)
  const bagH  = Math.round(height * 0.46)
  const bagX  = Math.round(cx - bagW / 2)
  const bagY  = Math.round(cy - bagH * 0.35)
  const thick = Math.round(width * 0.035)

  // Bag body (white filled rect)
  fillRect(bagX, bagY, bagW, bagH, ...WHITE)

  // Bag handle (two arcs approximated as rect arcs)
  const hW  = Math.round(bagW * 0.4)
  const hH  = Math.round(bagH * 0.38)
  const hX  = Math.round(cx - hW / 2)
  const hY  = Math.round(bagY - hH)
  const ht  = Math.round(thick * 0.75)

  // Left handle arm
  vLine(hX, hY, bagY, ht, ...WHITE)
  // Right handle arm
  vLine(hX + hW, hY, bagY, ht, ...WHITE)
  // Top of handle (arc = horizontal line for simplicity)
  hLine(hX, hX + hW, hY, ht, ...WHITE)

  // Green "E" mark on bag body
  const ex = bagX + Math.round(bagW * 0.28)
  const ey = bagY + Math.round(bagH * 0.28)
  const ew = Math.round(bagW * 0.45)
  const eh = Math.round(bagH * 0.46)
  const et = Math.round(thick * 0.6)
  ;[R, G, B]  // use brand green for E
  // Vertical bar
  fillRect(ex, ey, et, eh, R, G, B)
  // Top bar
  fillRect(ex, ey, ew, et, R, G, B)
  // Middle bar
  fillRect(ex, Math.round(ey + eh * 0.45), Math.round(ew * 0.75), et, R, G, B)
  // Bottom bar
  fillRect(ex, ey + eh - et, ew, et, R, G, B)
})

// ------------------------------------------------------------------
// Splash  1284×2778 (iPhone 14 Pro Max, also fine for Android)
// ------------------------------------------------------------------
const splW = 1284
const splH = 2778
const splashPNG = createPNG(splW, splH, ({ fillRect, fillCircle, hLine, vLine, width, height }) => {
  const [R, G, B] = BRAND_G
  fillRect(0, 0, width, height, R, G, B)

  // Centre the icon elements
  const cx = Math.round(width / 2)
  const cy = Math.round(height * 0.4)
  const scale = width / iconSize

  const bagW  = Math.round(iconSize * 0.52 * scale)
  const bagH  = Math.round(iconSize * 0.46 * scale)
  const bagX  = Math.round(cx - bagW / 2)
  const bagY  = Math.round(cy - bagH * 0.35)
  const thick = Math.round(iconSize * 0.035 * scale)

  fillRect(bagX, bagY, bagW, bagH, ...WHITE)

  const hW = Math.round(bagW * 0.4)
  const hH = Math.round(bagH * 0.38)
  const hX = Math.round(cx - hW / 2)
  const hY = Math.round(bagY - hH)
  const ht = Math.round(thick * 0.75)

  vLine(hX,      hY, bagY, ht, ...WHITE)
  vLine(hX + hW, hY, bagY, ht, ...WHITE)
  hLine(hX, hX + hW, hY, ht, ...WHITE)

  // App name text approximation (horizontal bars below icon)
  const textY = bagY + bagH + Math.round(height * 0.07)
  const barH  = Math.round(height * 0.012)
  // "EthioMarket" — three bars of different widths
  const barW1 = Math.round(width * 0.55)
  const barW2 = Math.round(width * 0.38)
  const barW3 = Math.round(width * 0.28)
  fillRect(cx - barW1 / 2, textY,                   barW1, barH, ...WHITE)
  fillRect(cx - barW2 / 2, textY + barH * 2.5,      barW2, Math.round(barH * 0.7), 255, 255, 255, 180)
  fillRect(cx - barW3 / 2, textY + barH * 4.2,      barW3, Math.round(barH * 0.5), 255, 255, 255, 120)
})

// ------------------------------------------------------------------
// Write files
// ------------------------------------------------------------------
const assetsDir = path.join(__dirname, 'assets')

fs.writeFileSync(path.join(assetsDir, 'icon.png'),          iconPNG)
fs.writeFileSync(path.join(assetsDir, 'adaptive-icon.png'), iconPNG)
fs.writeFileSync(path.join(assetsDir, 'splash.png'),        splashPNG)
fs.writeFileSync(path.join(assetsDir, 'favicon.png'),       iconPNG)

console.log('✅ Assets generated:')
console.log('  assets/icon.png          ', iconPNG.length, 'bytes')
console.log('  assets/adaptive-icon.png ', iconPNG.length, 'bytes')
console.log('  assets/splash.png        ', splashPNG.length, 'bytes')
console.log('  assets/favicon.png       ', iconPNG.length, 'bytes')
