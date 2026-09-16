/**
 * Generates /public/apple-touch-icon.png
 * Pure Node.js — no external deps (uses built-in zlib)
 * 180×180 indigo background + white "S" drawn as a thick stroked path
 */
import { createWriteStream } from 'fs'
import { deflateSync } from 'zlib'
import { join, dirname } from 'path'
import { fileURLToPath } from 'url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const SIZE = 180
const OUT = join(__dirname, '..', 'public', 'apple-touch-icon.png')

/* ── helpers ────────────────────────────────────────────────────── */

function crc32(buf) {
  const tbl = new Uint32Array(256)
  for (let n = 0; n < 256; n++) {
    let c = n
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
    tbl[n] = c
  }
  let c = 0xffffffff
  for (let i = 0; i < buf.length; i++) c = tbl[(c ^ buf[i]) & 0xff] ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}

function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length, 0)
  const hdr = Buffer.concat([Buffer.from(type), data])
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(hdr), 0)
  return Buffer.concat([len, hdr, crc])
}

function pngEncode(rgba) {
  // IHDR
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(SIZE, 0); ihdr.writeUInt32BE(SIZE, 4)
  ihdr[8] = 8; ihdr[9] = 6; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0

  // Raw image data: each row has a filter byte (0) + RGBA pixels
  const raw = Buffer.alloc(SIZE * (1 + SIZE * 4))
  for (let y = 0; y < SIZE; y++) {
    raw[y * (1 + SIZE * 4)] = 0  // filter none
    for (let x = 0; x < SIZE; x++) {
      const pi = y * (1 + SIZE * 4) + 1 + x * 4
      const ri = (y * SIZE + x) * 4
      raw[pi] = rgba[ri]; raw[pi+1] = rgba[ri+1]; raw[pi+2] = rgba[ri+2]; raw[pi+3] = rgba[ri+3]
    }
  }

  const idat = deflateSync(raw, { level: 9 })
  const sig = Buffer.from([137,80,78,71,13,10,26,10])
  return Buffer.concat([sig, chunk('IHDR', ihdr), chunk('IDAT', idat), chunk('IEND', Buffer.alloc(0))])
}

/* ── drawing ────────────────────────────────────────────────────── */

const pixels = new Uint8ClampedArray(SIZE * SIZE * 4)

// Background: radial-ish indigo #4338ca → #3730a3 corners
function setPixel(x, y, r, g, b, a=255) {
  if (x < 0 || x >= SIZE || y < 0 || y >= SIZE) return
  const i = (y * SIZE + x) * 4
  if (a === 255) { pixels[i]=r; pixels[i+1]=g; pixels[i+2]=b; pixels[i+3]=255; return }
  // alpha blend over existing
  const sa = a / 255, da = pixels[i+3] / 255, oa = sa + da * (1 - sa)
  if (oa === 0) return
  pixels[i]   = (r * sa + pixels[i]   * da * (1 - sa)) / oa
  pixels[i+1] = (g * sa + pixels[i+1] * da * (1 - sa)) / oa
  pixels[i+2] = (b * sa + pixels[i+2] * da * (1 - sa)) / oa
  pixels[i+3] = oa * 255
}

// Fill background with rounded rect (radius 40) + indigo gradient
const R = 40
for (let y = 0; y < SIZE; y++) {
  for (let x = 0; x < SIZE; x++) {
    // corner test
    const dx = Math.max(0, Math.max(R - x, x - (SIZE - 1 - R)))
    const dy = Math.max(0, Math.max(R - y, y - (SIZE - 1 - R)))
    if (dx * dx + dy * dy > R * R) { setPixel(x, y, 0, 0, 0, 0); continue }
    // gradient: center bright, corners darker
    const cx = (x - SIZE/2) / (SIZE/2), cy = (y - SIZE/2) / (SIZE/2)
    const d = Math.min(1, Math.sqrt(cx*cx + cy*cy))
    const ri = Math.round(79  + (67  - 79)  * d)  // #4f → #43
    const gi = Math.round(70  + (48  - 70)  * d)  // #46 → #30
    const bi = Math.round(229 + (163 - 229) * d)  // #e5 → #a3
    setPixel(x, y, ri, gi, bi, 255)
  }
}

// Draw white "S" — defined as a series of thick line segments approximating the SVG path:
// M17 8 C17 6.1 14.8 5 12 5 C9.2 5 7 6.5 7 9 C7 11.5 9.5 12.2 12 12.8
//        C14.5 13.4 17 14.2 17 16.8 C17 19.4 14.8 20.5 12 20.5 C9.2 20.5 7 19 7 17.2
// Original viewBox is 0 0 24 24, we map to SIZE with padding

const PAD = 44  // padding each side
const W = SIZE - PAD * 2  // drawable width
const H = SIZE - PAD * 2  // drawable height

function mapPt(vx, vy) {
  return [PAD + (vx / 24) * SIZE, PAD + (vy / 24) * SIZE]
}

// cubic bezier point at t
function cubicBezier(p0, p1, p2, p3, t) {
  const mt = 1 - t
  return [
    mt*mt*mt*p0[0] + 3*mt*mt*t*p1[0] + 3*mt*t*t*p2[0] + t*t*t*p3[0],
    mt*mt*mt*p0[1] + 3*mt*mt*t*p1[1] + 3*mt*t*t*p2[1] + t*t*t*p3[1],
  ]
}

function drawCurve(pts, steps=200) {
  const [p0, p1, p2, p3] = pts
  let prev = cubicBezier(p0, p1, p2, p3, 0)
  for (let i = 1; i <= steps; i++) {
    const cur = cubicBezier(p0, p1, p2, p3, i / steps)
    drawThickLine(prev, cur, 13)
    prev = cur
  }
}

function drawThickLine([x0,y0], [x1,y1], thickness) {
  const dx = x1 - x0, dy = y1 - y0
  const len = Math.sqrt(dx*dx + dy*dy) || 1
  const nx = -dy/len, ny = dx/len
  const hw = thickness / 2
  // draw perpendicular cross-sections
  const steps = Math.max(1, Math.ceil(len))
  for (let s = 0; s <= steps; s++) {
    const t = s / steps
    const cx = x0 + dx*t, cy = y0 + dy*t
    for (let r = -hw; r <= hw; r += 0.5) {
      const px = cx + nx*r, py = cy + ny*r
      // anti-alias
      const dist = Math.abs(r) - (hw - 1)
      const alpha = dist < 0 ? 255 : Math.round(255 * Math.max(0, 1 - dist))
      setPixel(Math.round(px), Math.round(py), 255, 255, 255, alpha)
    }
  }
}

// The S path from SVG (viewBox 0 0 24 24), remapped to canvas coords
// M17 8 — top right
// C17 6.1 14.8 5 12 5  — top curve down to center-left
// C9.2 5 7 6.5 7 9     — bottom of top curve
// C7 11.5 9.5 12.2 12 12.8 — middle inflection
// C14.5 13.4 17 14.2 17 16.8 — upper middle to bottom right
// C17 19.4 14.8 20.5 12 20.5 — top of bottom curve
// C9.2 20.5 7 19 7 17.2 — end

const curves = [
  // Segment 1: top right → top of S
  [mapPt(17,8),  mapPt(17,6.1), mapPt(14.8,5),  mapPt(12,5)],
  // Segment 2: continue down
  [mapPt(12,5),  mapPt(9.2,5),  mapPt(7,6.5),   mapPt(7,9)],
  // Segment 3: middle swell
  [mapPt(7,9),   mapPt(7,11.5), mapPt(9.5,12.2),mapPt(12,12.8)],
  // Segment 4: cross middle
  [mapPt(12,12.8),mapPt(14.5,13.4),mapPt(17,14.2),mapPt(17,16.8)],
  // Segment 5: lower curve
  [mapPt(17,16.8),mapPt(17,19.4),mapPt(14.8,20.5),mapPt(12,20.5)],
  // Segment 6: bottom left
  [mapPt(12,20.5),mapPt(9.2,20.5),mapPt(7,19),mapPt(7,17.2)],
]

for (const c of curves) drawCurve(c)

// Encode and write
const buf = pngEncode(Buffer.from(pixels.buffer))
const ws = createWriteStream(OUT)
ws.write(buf)
ws.end()
console.log(`✓ Written ${buf.length} bytes → ${OUT}`)
