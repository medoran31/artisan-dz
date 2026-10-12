// Assemble supabase/schema.sql + supabase/seed.sql dans un seul fichier
// supabase/setup.sql, à coller directement dans le SQL Editor de Supabase.
// Usage: npm run sql:setup
import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const root = resolve(__dirname, '..')
const read = (p) => readFileSync(resolve(root, p), 'utf8')

const schema = read('supabase/schema.sql')
const admin = read('supabase/admin.sql')
const seed = read('supabase/seed.sql')

const banner = `-- ===========================================================================
-- Artisans DZ — INSTALLATION COMPLETE (schema + admin + donnees de demonstration)
-- Fichier genere par scripts/gen-setup-sql.mjs — ne pas editer a la main.
--
-- Comment l'utiliser :
--   1. Supabase > SQL Editor > New query
--   2. Colle TOUT ce fichier
--   3. Clique sur "Run"  (une seule fois)
-- ===========================================================================

`

// Le seed est un fichier de donnees : sans le schema il ne sert a rien, et il
// n'est pas rejouable tel quel (on conflict do nothing le rend idempotent).
const out =
  banner + schema.trimEnd() + '\n\n' + admin.trimEnd() + '\n\n' + seed.trimEnd() + '\n'
writeFileSync(resolve(root, 'supabase/setup.sql'), out, 'utf8')
console.log('✓ supabase/setup.sql généré (schema + admin + seed, un seul copier-coller)')
