// Genere les icones PNG de la PWA sans aucune dependance externe.
// Encodeur PNG minimal (zlib natif de Node) + rendu anti-aliase d'une loupe.
// Usage: npm run icons
import { deflateSync } from 'node:zlib'
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const OUT = resolve(__dirname, '..', 'public', 'icons')
mkdirSync(OUT, { recursive: true })

/* ----------------------------- PNG encoder ----------------------------- */
const CRC_TABLE = (() => {
  const t = new Uint32Array(256)
  for (let n = 0; n < 256; n++) {
    let c = n
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
    t[n] = c >>> 0
  }
  return t
})()

function crc32(buf) {
  let c = 0xffffffff
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}

function chunk(type, data) {
  const len = Buffer.alloc(4)
  len.writeUInt32BE(data.length, 0)
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data])
  const crc = Buffer.alloc(4)
  crc.writeUInt32BE(crc32(body), 0)
  return Buffer.concat([len, body, crc])
}

function encodePNG(w, h, rgba) {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(w, 0)
  ihdr.writeUInt32BE(h, 4)
  ihdr[8] = 8 // bit depth
  ihdr[9] = 6 // RGBA
  const stride = w * 4
  const raw = Buffer.alloc((stride + 1) * h)
  for (let y = 0; y < h; y++) {
    raw[y * (stride + 1)] = 0 // filtre "None"
    rgba.copy(raw, y * (stride + 1) + 1, y * stride, y * stride + stride)
  }
  return Buffer.concat([
    sig,
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ])
}

/* ------------------------------- Rendering ------------------------------ */
const lerp = (a, b, t) => a + (b - a) * t

// Vert degrade (marque) : #12a06d -> #0a6b4a
function bgColor(t) {
  return [lerp(18, 10, t), lerp(160, 107, t), lerp(109, 74, t)]
}

// Rectangle arrondi (coordonnees 0..1)
function insideRoundedRect(x, y, r) {
  const rx = Math.min(Math.max(x, r), 1 - r)
  const ry = Math.min(Math.max(y, r), 1 - r)
  const dx = x - rx
  const dy = y - ry
  return dx * dx + dy * dy <= r * r
}

function distToSegment(px, py, ax, ay, bx, by) {
  const vx = bx - ax
  const vy = by - ay
  const wx = px - ax
  const wy = py - ay
  const c = Math.max(0, Math.min(1, (wx * vx + wy * vy) / (vx * vx + vy * vy)))
  const cx = ax + c * vx
  const cy = ay + c * vy
  return Math.hypot(px - cx, py - cy)
}

// La loupe (anneau + manche) en blanc
function insideLoupe(x, y) {
  const cx = 0.44
  const cy = 0.42
  const r = 0.185
  const t = 0.085
  const d = Math.hypot(x - cx, y - cy)
  if (Math.abs(d - r) <= t / 2) return true
  const dh = distToSegment(x, y, 0.575, 0.555, 0.735, 0.715)
  return dh <= 0.052
}

function render(size, { maskable = false } = {}) {
  const SS = 3 // supersampling
  const rgba = Buffer.alloc(size * size * 4)
  const radius = maskable ? 0 : 0.225
  for (let py = 0; py < size; py++) {
    for (let px = 0; px < size; px++) {
      let r = 0
      let g = 0
      let b = 0
      let a = 0
      for (let sy = 0; sy < SS; sy++) {
        for (let sx = 0; sx < SS; sx++) {
          const x = (px + (sx + 0.5) / SS) / size
          const y = (py + (sy + 0.5) / SS) / size
          const inBg = maskable ? true : insideRoundedRect(x, y, radius)
          if (!inBg) continue
          if (insideLoupe(x, y)) {
            r += 255
            g += 255
            b += 255
          } else {
            const c = bgColor(Math.min(1, (x + y) / 2))
            r += c[0]
            g += c[1]
            b += c[2]
          }
          a += 255
        }
      }
      const n = SS * SS
      const i = (py * size + px) * 4
      const cov = a / n
      if (cov > 0) {
        // moyenne des couleurs ponderee par la couverture
        const cnt = a / 255
        rgba[i] = Math.round(r / cnt)
        rgba[i + 1] = Math.round(g / cnt)
        rgba[i + 2] = Math.round(b / cnt)
        rgba[i + 3] = Math.round(cov)
      }
    }
  }
  return encodePNG(size, size, rgba)
}

const targets = [
  ['icon-192.png', 192, {}],
  ['icon-512.png', 512, {}],
  ['icon-512-maskable.png', 512, { maskable: true }],
  ['apple-touch-icon.png', 180, { maskable: true }],
]

for (const [name, size, opts] of targets) {
  writeFileSync(resolve(OUT, name), render(size, opts))
  console.log('✓ public/icons/' + name)
}
