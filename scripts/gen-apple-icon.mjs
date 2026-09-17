/**
 * Generates /public/apple-touch-icon.png (180×180)
 *            /public/icon-512.png         (512×512)
 * Pure Node.js — no external deps (uses built-in zlib)
 * Syllo S: indigo gradient rounded rect + white stroked S bezier
 */
import { createWriteStream } from 'fs'
import { deflateSync } from 'zlib'
import { join, dirname } from 'path'
import { fileURLToPath } from 'url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const PUBLIC = join(__dirname, '..', 'public')

/* ── PNG binary encoder ──────────────────────────────────────────── */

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

function pngEncode(pixels, size) {
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4)
  ihdr[8] = 8; ihdr[9] = 6 // 8-bit RGBA
  const raw = Buffer.alloc(size * (1 + size * 4))
  for (let y = 0; y < size; y++) {
    raw[y * (1 + size * 4)] = 0
    for (let x = 0; x < size; x++) {
      const pi = y * (1 + size * 4) + 1 + x * 4
      const ri = (y * size + x) * 4
      raw[pi] = pixels[ri]; raw[pi+1] = pixels[ri+1]
      raw[pi+2] = pixels[ri+2]; raw[pi+3] = pixels[ri+3]
    }
  }
  const idat = deflateSync(raw, { level: 9 })
  const sig = Buffer.from([137,80,78,71,13,10,26,10])
  return Buffer.concat([sig, chunk('IHDR', ihdr), chunk('IDAT', idat), chunk('IEND', Buffer.alloc(0))])
}

/* ── render one icon size ────────────────────────────────────────── */

function renderIcon(SIZE) {
  const pixels = new Uint8ClampedArray(SIZE * SIZE * 4)

  function setPixel(x, y, r, g, b, a) {
    if (x < 0 || x >= SIZE || y < 0 || y >= SIZE) return
    const i = (y * SIZE + x) * 4
    if (a >= 254) { pixels[i]=r; pixels[i+1]=g; pixels[i+2]=b; pixels[i+3]=255; return }
    const sa = a / 255, da = pixels[i+3] / 255, oa = sa + da * (1 - sa)
    if (oa < 0.001) return
    pixels[i]   = Math.round((r * sa + pixels[i]   * da * (1-sa)) / oa)
    pixels[i+1] = Math.round((g * sa + pixels[i+1] * da * (1-sa)) / oa)
    pixels[i+2] = Math.round((b * sa + pixels[i+2] * da * (1-sa)) / oa)
    pixels[i+3] = Math.round(oa * 255)
  }

  // ── 1. Background: rounded rect with indigo gradient ─────────────
  const CORNER = Math.round(SIZE * 0.22)  // iOS-style corner radius
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      // Corner distance test
      const cx = Math.max(0, Math.max(CORNER - x, x - (SIZE - 1 - CORNER)))
      const cy = Math.max(0, Math.max(CORNER - y, y - (SIZE - 1 - CORNER)))
      const d2 = cx*cx + cy*cy
      if (d2 > CORNER * CORNER) { setPixel(x, y, 0, 0, 0, 0); continue }

      // Anti-aliased rounded corner edge
      const edgeDist = Math.sqrt(d2) - CORNER
      let alpha = 255
      if (edgeDist > -1.5 && edgeDist < 0) alpha = Math.round(255 * (1 + edgeDist / 1.5))

      // Radial gradient: bright indigo center → deeper violet corners
      const nx = (x - SIZE/2) / (SIZE * 0.6), ny = (y - SIZE/2) / (SIZE * 0.6)
      const t = Math.min(1, Math.sqrt(nx*nx + ny*ny))
      const ri = Math.round(99  + (55  - 99)  * t)   // #63 → #37
      const gi = Math.round(102 + (48  - 102) * t)   // #66 → #30
      const bi = Math.round(241 + (163 - 241) * t)   // #f1 → #a3
      setPixel(x, y, ri, gi, bi, alpha)
    }
  }

  // ── 2. Draw Syllo S ───────────────────────────────────────────────
  // SVG path: M17 8 C17 6.1 14.8 5 12 5 C9.2 5 7 6.5 7 9
  //           C7 11.5 9.5 12.2 12 12.8 C14.5 13.4 17 14.2 17 16.8
  //           C17 19.4 14.8 20.5 12 20.5 C9.2 20.5 7 19 7 17.2
  // ViewBox: 0 0 24 24 — center of S at approx (12, 12.75)

  // Correct mapping: scale the full 24×24 viewBox into canvas (with PAD on all sides)
  // so the center (12, 12) lands exactly at canvas center (SIZE/2, SIZE/2).
  const PAD = SIZE * 0.10   // 10% padding — lets S breathe without being tiny
  const SCALE = (SIZE - 2 * PAD) / 24

  function mp(vx, vy) {
    return [PAD + vx * SCALE, PAD + vy * SCALE]
  }

  // Cubic bezier at t
  function cbez(p0, p1, p2, p3, t) {
    const m = 1 - t
    return [
      m*m*m*p0[0] + 3*m*m*t*p1[0] + 3*m*t*t*p2[0] + t*t*t*p3[0],
      m*m*m*p0[1] + 3*m*m*t*p1[1] + 3*m*t*t*p2[1] + t*t*t*p3[1],
    ]
  }

  // Thick anti-aliased line segment (sub-pixel cross-sections)
  function thickLine([x0,y0], [x1,y1], halfW) {
    const dx = x1-x0, dy = y1-y0
    const len = Math.sqrt(dx*dx+dy*dy) || 1
    const nx = -dy/len, ny = dx/len
    const steps = Math.max(1, Math.ceil(len * 2.5))
    for (let s = 0; s <= steps; s++) {
      const t = s/steps
      const cx = x0+dx*t, cy = y0+dy*t
      for (let r = -halfW - 1; r <= halfW + 1; r += 0.35) {
        const px = cx + nx*r, py = cy + ny*r
        const dist = Math.abs(r) - halfW
        const alpha = dist < 0 ? 255 : Math.round(255 * Math.max(0, 1 - dist))
        if (alpha > 0) setPixel(Math.round(px), Math.round(py), 255, 255, 255, alpha)
      }
    }
  }

  // Draw curve with enough sample steps for smooth rendering
  function drawCurve(p0, p1, p2, p3, halfW, steps = 300) {
    let prev = cbez(p0, p1, p2, p3, 0)
    for (let i = 1; i <= steps; i++) {
      const cur = cbez(p0, p1, p2, p3, i/steps)
      thickLine(prev, cur, halfW)
      prev = cur
    }
  }

  // Stroke half-width — ~1.5 SVG units scaled to canvas
  const HW = SCALE * 1.45

  // S curves (6 bezier segments)
  drawCurve(mp(17,8),    mp(17,6.1), mp(14.8,5),   mp(12,5),    HW)
  drawCurve(mp(12,5),    mp(9.2,5),  mp(7,6.5),    mp(7,9),     HW)
  drawCurve(mp(7,9),     mp(7,11.5), mp(9.5,12.2), mp(12,12.8), HW)
  drawCurve(mp(12,12.8), mp(14.5,13.4), mp(17,14.2), mp(17,16.8), HW)
  drawCurve(mp(17,16.8), mp(17,19.4), mp(14.8,20.5), mp(12,20.5), HW)
  drawCurve(mp(12,20.5), mp(9.2,20.5), mp(7,19),   mp(7,17.2),  HW)

  return pixels
}

/* ── write both sizes ────────────────────────────────────────────── */

for (const [size, name] of [[180, 'apple-touch-icon.png'], [512, 'icon-512.png']]) {
  const pixels = renderIcon(size)
  const buf = pngEncode(Buffer.from(pixels.buffer), size)
  const out = join(PUBLIC, name)
  const ws = createWriteStream(out)
  ws.write(buf); ws.end()
  console.log(`✓ ${name}  ${size}×${size}  ${buf.length} bytes`)
}
