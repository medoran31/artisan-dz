// Genere supabase/seed.sql a partir des donnees de demonstration (src/lib/seed.js)
// afin de garder une seule source de verite. Usage: node scripts/gen-seed-sql.mjs
import { createHash } from 'node:crypto'
import { writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { DEMO_ARTISANS } from '../src/lib/seed.js'

const __dirname = dirname(fileURLToPath(import.meta.url))
const OUT = resolve(__dirname, '..', 'supabase', 'seed.sql')

// UUID v5 deterministe : meme "id" logique => meme UUID a chaque generation.
function uuidv5(name, namespace = '6ba7b810-9dad-11d1-80b4-00c04fd430c8') {
  const ns = Buffer.from(namespace.replace(/-/g, ''), 'hex')
  const hash = createHash('sha1').update(Buffer.concat([ns, Buffer.from(name, 'utf8')])).digest()
  const b = Buffer.from(hash.subarray(0, 16))
  b[6] = (b[6] & 0x0f) | 0x50
  b[8] = (b[8] & 0x3f) | 0x80
  const hex = b.toString('hex')
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`
}

const q = (v) => (v === null || v === undefined ? 'null' : `'${String(v).replace(/'/g, "''")}'`)
const n = (v) => (v === null || v === undefined || v === '' ? 'null' : Number(v))
const b = (v) => (v ? 'true' : 'false')

const lines = [
  '-- ---------------------------------------------------------------------------',
  '-- Artisans DZ : jeu de donnees de demonstration (artisans FICTIFS, Alger)',
  '-- Genere automatiquement par scripts/gen-seed-sql.mjs — ne pas editer a la main.',
  '-- A executer APRÈS supabase/schema.sql',
  '-- ---------------------------------------------------------------------------',
  '',
]

// --- Artisans ---
lines.push('insert into public.artisans (id, full_name, metier, phone, whatsapp, wilaya, commune, quartiers, bio, years_experience, verified, created_at) values')
const artisanRows = DEMO_ARTISANS.map(
  (a) =>
    `  (${q(uuidv5('artisan:' + a.id))}, ${q(a.full_name)}, ${q(a.metier)}::metier, ${q(a.phone)}, ${q(
      a.whatsapp,
    )}, ${q(a.wilaya)}, ${q(a.commune)}, ${q(a.quartiers)}, ${q(a.bio)}, ${n(a.years_experience)}, ${b(
      a.verified,
    )}, ${q(a.created_at)})`,
)
lines.push(artisanRows.join(',\n') + '\non conflict (id) do nothing;\n')

// --- Services ---
const services = DEMO_ARTISANS.flatMap((a) => a.services.map((s) => ({ ...s, artisan_id: a.id })))
lines.push(
  'insert into public.services (id, artisan_id, label, price_min, price_max, unit) values',
)
lines.push(
  services
    .map(
      (s) =>
        `  (${q(uuidv5('service:' + s.id))}, ${q(uuidv5('artisan:' + s.artisan_id))}, ${q(
          s.label,
        )}, ${n(s.price_min)}, ${n(s.price_max)}, ${q(s.unit)})`,
    )
    .join(',\n') + '\non conflict (id) do nothing;\n',
)

// --- Avis ---
const reviews = DEMO_ARTISANS.flatMap((a) => a.reviews.map((r) => ({ ...r, artisan_id: a.id })))
lines.push(
  'insert into public.reviews (id, artisan_id, author_name, rating, comment, service_label, price_paid, status, created_at) values',
)
lines.push(
  reviews
    .map(
      (r) =>
        `  (${q(uuidv5('review:' + r.id))}, ${q(uuidv5('artisan:' + r.artisan_id))}, ${q(
          r.author_name,
        )}, ${n(r.rating)}, ${q(r.comment)}, ${q(r.service_label)}, ${n(r.price_paid)}, 'published', ${q(
          r.created_at,
        )})`,
    )
    .join(',\n') + '\non conflict (id) do nothing;\n',
)

writeFileSync(OUT, lines.join('\n'), 'utf8')
console.log(`✓ supabase/seed.sql (${DEMO_ARTISANS.length} artisans, ${services.length} services, ${reviews.length} avis)`)
