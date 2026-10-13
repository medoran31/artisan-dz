/**
 * Couche d'accès aux données.
 *
 * Deux modes, API identique :
 *  - "supabase" : si VITE_SUPABASE_URL et VITE_SUPABASE_ANON_KEY sont définies
 *  - "demo"     : sinon, les données vivent dans le localStorage du navigateur
 *
 * Toutes les fonctions sont asynchrones, ce qui permet de basculer d'un mode
 * à l'autre sans rien changer dans les composants.
 */
import { supabase, isSupabaseEnabled } from './supabase'
import { CITY } from './constants'
import { DEMO_ARTISANS } from './seed'

export const DATA_MODE = isSupabaseEnabled ? 'supabase' : 'demo'

const LS_KEY = 'artisan-dz:db:v1'

// Identifiant d'artisan en mode Supabase (uuid v4).
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

function computeRating(reviews = []) {
  const published = reviews.filter((r) => !r.status || r.status === 'published')
  if (!published.length) return { rating_avg: 0, rating_count: 0 }
  const sum = published.reduce((acc, r) => acc + Number(r.rating || 0), 0)
  return {
    rating_avg: Math.round((sum / published.length) * 10) / 10,
    rating_count: published.length,
  }
}

function priceFrom(services = []) {
  const mins = services.map((s) => Number(s.price_min)).filter((n) => n > 0)
  return mins.length ? Math.min(...mins) : null
}

/**
 * Normalise un artisan pour l'interface.
 * En mode Supabase, les listes ne chargent pas les services/avis : on conserve
 * alors les valeurs déjà calculées par la vue SQL (rating_avg, price_from…).
 */
function decorate(artisan) {
  const hasServices = Array.isArray(artisan.services)
  const hasReviews = Array.isArray(artisan.reviews)
  const services = hasServices ? artisan.services : []
  const reviews = hasReviews ? artisan.reviews : []
  const rating = hasReviews
    ? computeRating(reviews)
    : {
        rating_avg: Number(artisan.rating_avg) || 0,
        rating_count: Number(artisan.rating_count) || 0,
      }
  return {
    ...artisan,
    services,
    reviews,
    rating_avg: rating.rating_avg,
    rating_count: rating.rating_count,
    price_from: hasServices ? priceFrom(services) : (artisan.price_from ?? null),
  }
}

/* ------------------------------------------------------------------ */
/* Mode démo : localStorage                                            */
/* ------------------------------------------------------------------ */

let memoryFallback = null

function seedDb() {
  return {
    artisans: DEMO_ARTISANS.map((a) => ({
      ...a,
      services: a.services.map((s) => ({ ...s })),
      reviews: a.reviews.map((r) => ({ ...r, status: 'published' })),
    })),
    devis: [],
  }
}

function loadLocal() {
  try {
    const raw = localStorage.getItem(LS_KEY)
    if (raw) {
      const parsed = JSON.parse(raw)
      if (parsed && Array.isArray(parsed.artisans)) return parsed
    }
  } catch {
    /* ignore */
  }
  if (memoryFallback) return memoryFallback
  const fresh = seedDb()
  saveLocal(fresh)
  return fresh
}

function saveLocal(db) {
  memoryFallback = db
  try {
    localStorage.setItem(LS_KEY, JSON.stringify(db))
  } catch {
    /* quota / mode privé : on garde en mémoire */
  }
}

export function resetDemoData() {
  const fresh = seedDb()
  saveLocal(fresh)
  return fresh
}

function applyFilters(list, filters = {}) {
  const { q, metier, commune, verifiedOnly, minRating, sort } = filters
  let out = list.slice()

  if (metier) out = out.filter((a) => a.metier === metier)
  if (commune) out = out.filter((a) => a.commune === commune)
  if (verifiedOnly) out = out.filter((a) => a.verified)
  if (minRating) out = out.filter((a) => (a.rating_avg || 0) >= Number(minRating))

  if (q && q.trim()) {
    const needle = q.trim().toLowerCase()
    out = out.filter((a) => {
      const haystack = [
        a.full_name,
        a.commune,
        a.quartiers,
        a.bio,
        ...(a.services || []).map((s) => s.label),
      ]
        .join(' ')
        .toLowerCase()
      return haystack.includes(needle)
    })
  }

  switch (sort) {
    case 'reviews':
      out.sort((a, b) => (b.rating_count || 0) - (a.rating_count || 0))
      break
    case 'price_asc':
      out.sort((a, b) => (a.price_from ?? Infinity) - (b.price_from ?? Infinity))
      break
    case 'price_desc':
      out.sort((a, b) => (b.price_from ?? -Infinity) - (a.price_from ?? -Infinity))
      break
    case 'recent':
      out.sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0))
      break
    default:
      out.sort((a, b) => (b.rating_avg || 0) - (a.rating_avg || 0) || (b.rating_count || 0) - (a.rating_count || 0))
  }
  return out
}

/* ------------------------------------------------------------------ */
/* API publique                                                        */
/* ------------------------------------------------------------------ */

export async function getArtisans(filters = {}) {
  if (DATA_MODE === 'supabase') {
    let query = supabase.from('artisans_with_ratings').select('*')
    if (filters.metier) query = query.eq('metier', filters.metier)
    if (filters.commune) query = query.eq('commune', filters.commune)
    if (filters.verifiedOnly) query = query.eq('verified', true)
    if (filters.minRating) query = query.gte('rating_avg', Number(filters.minRating))
    if (filters.q) query = query.textSearch('search_vector', filters.q, { type: 'websearch' })
    const { data, error } = await query.limit(200)
    if (error) throw error
    return applyFilters((data || []).map(decorate), { ...filters, q: filters.q })
  }
  return applyFilters(loadLocal().artisans.map(decorate), filters)
}

export async function getArtisan(id) {
  if (DATA_MODE === 'supabase') {
    // Un identifiant qui n'est pas un uuid (ex : ancien lien de démo) ne peut pas exister :
    // on évite une requête inutile et on affiche proprement "Artisan introuvable".
    if (!UUID_RE.test(String(id))) return null
    const { data, error } = await supabase
      .from('artisans_with_ratings')
      .select('*')
      .eq('id', id)
      .maybeSingle()
    if (error) throw error
    if (!data) return null
    const [{ data: services }, { data: reviews }] = await Promise.all([
      supabase.from('services').select('*').eq('artisan_id', id).order('price_min'),
      supabase
        .from('reviews')
        .select('*')
        .eq('artisan_id', id)
        .eq('status', 'published')
        .order('created_at', { ascending: false }),
    ])
    return decorate({ ...data, services: services || [], reviews: reviews || [] })
  }
  const found = loadLocal().artisans.find((a) => a.id === id)
  return found ? decorate(found) : null
}

export async function createArtisan(payload) {
  const services = (payload.services || []).filter((s) => s.label)

  if (DATA_MODE === 'supabase') {
    const { data, error } = await supabase
      .from('artisans')
      .insert({
        full_name: payload.full_name,
        metier: payload.metier,
        phone: payload.phone,
        whatsapp: payload.whatsapp || payload.phone,
        wilaya: payload.wilaya || CITY,
        commune: payload.commune,
        quartiers: payload.quartiers || '',
        bio: payload.bio || '',
        years_experience: Number(payload.years_experience) || 0,
        // La vérification est faite par un administrateur : jamais à l'insertion.
        verified: false,
        photo_url: payload.photo_url || null,
        source: payload.source || null,
      })
      .select()
      .single()
    if (error) throw error
    if (services.length) {
      const { error: e2 } = await supabase
        .from('services')
        .insert(services.map((s) => ({ ...s, artisan_id: data.id })))
      if (e2) throw e2
    }
    return getArtisan(data.id)
  }

  const db = loadLocal()
  const now = new Date().toISOString()
  const artisan = {
    id: `local-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    full_name: payload.full_name,
    metier: payload.metier,
    phone: payload.phone,
    whatsapp: payload.whatsapp || payload.phone,
    wilaya: payload.wilaya || CITY,
    commune: payload.commune,
    quartiers: payload.quartiers || '',
    bio: payload.bio || '',
    years_experience: Number(payload.years_experience) || 0,
    verified: false,
    photo_url: payload.photo_url || null,
    source: payload.source || null,
    created_at: now,
    services: services.map((s, i) => ({
      id: `svc-${Date.now()}-${i}`,
      label: s.label,
      price_min: Number(s.price_min) || 0,
      price_max: Number(s.price_max) || 0,
      unit: s.unit || 'forfait',
    })),
    reviews: [],
  }
  db.artisans.unshift(artisan)
  saveLocal(db)
  return decorate(artisan)
}

export async function addReview(artisanId, payload) {
  const review = {
    author_name: payload.author_name,
    rating: Number(payload.rating),
    comment: payload.comment || '',
    service_label: payload.service_label || '',
    price_paid: payload.price_paid ? Number(payload.price_paid) : null,
    status: 'published',
  }

  if (DATA_MODE === 'supabase') {
    const { data, error } = await supabase
      .from('reviews')
      .insert({ ...review, artisan_id: artisanId })
      .select()
      .single()
    if (error) throw error
    return data
  }

  const db = loadLocal()
  const artisan = db.artisans.find((a) => a.id === artisanId)
  if (!artisan) throw new Error('Artisan introuvable')
  const stored = { ...review, id: `rev-${Date.now()}`, created_at: new Date().toISOString() }
  artisan.reviews = [stored, ...(artisan.reviews || [])]
  saveLocal(db)
  return stored
}

export async function createDevis(payload) {
  const request = {
    artisan_id: payload.artisan_id,
    client_name: payload.client_name,
    phone: payload.phone,
    commune: payload.commune || '',
    description: payload.description,
  }
  if (DATA_MODE === 'supabase') {
    const { data, error } = await supabase.from('devis_requests').insert(request).select().single()
    if (error) throw error
    return data
  }
  const db = loadLocal()
  const stored = { ...request, id: `dev-${Date.now()}`, created_at: new Date().toISOString() }
  db.devis = [stored, ...(db.devis || [])]
  saveLocal(db)
  return stored
}

export async function getCommunes() {
  if (DATA_MODE === 'supabase') {
    const { data, error } = await supabase.from('artisans').select('commune')
    if (error) throw error
    const set = new Set((data || []).map((r) => r.commune).filter(Boolean))
    return [...set].sort((a, b) => a.localeCompare(b, 'fr'))
  }
  const set = new Set(loadLocal().artisans.map((a) => a.commune).filter(Boolean))
  return [...set].sort((a, b) => a.localeCompare(b, 'fr'))
}

export async function getStats() {
  const artisans = await getArtisans()
  const reviews = artisans.reduce((n, a) => n + (a.rating_count || 0), 0)
  const verified = artisans.filter((a) => a.verified).length
  return { artisans: artisans.length, reviews, verified }
}

/* ================================================================== */
/* Administration (vérification des artisans + modération des avis)    */
/* ================================================================== */

/** En mode démo il n'y a pas de serveur : l'espace d'admin est ouvert en local. */
export const ADMIN_LOCAL_ONLY = DATA_MODE === 'demo'

function authError(message = '') {
  const m = message.toLowerCase()
  if (m.includes('invalid login credentials')) return 'Email ou mot de passe incorrect.'
  if (m.includes('email not confirmed'))
    return "Ce compte n'est pas encore confirmé : dans Supabase, Authentication > Users, ouvre l'utilisateur et clique sur « Confirm email »."
  if (m.includes('failed to fetch') || m.includes('networkerror'))
    return 'Connexion impossible : vérifie ta connexion internet.'
  if (m.includes('invalid api key')) return 'Clé Supabase invalide : vérifie le fichier .env.'
  return message || 'Connexion impossible.'
}

/** Session en cours (null si personne n'est connecté). */
export async function getSession() {
  if (!supabase) return null
  const { data } = await supabase.auth.getSession()
  return data?.session ?? null
}

export async function signInAdmin(email, password) {
  if (!supabase) throw new Error("La connexion n'est disponible qu'avec Supabase configuré.")
  // L'email peut arriver avec un espace ajouté par le clavier du téléphone :
  // Supabase le refuserait (« Email ou mot de passe incorrect »). On le nettoie.
  const { data, error } = await supabase.auth.signInWithPassword({
    email: String(email || '').trim().toLowerCase(),
    password,
  })
  if (error) throw new Error(authError(error.message))
  return data.session
}

export async function signOutAdmin() {
  if (supabase) await supabase.auth.signOut()
}

/**
 * Vérifie qui est connecté et si ce compte est administrateur.
 * Renvoie { session, admin, error }.
 */
export async function checkAdmin() {
  if (!supabase) return { session: null, admin: false, error: null }
  const session = await getSession()
  if (!session) return { session: null, admin: false, error: null }

  // La table `admins` n'est lisible que par son propriétaire (RLS) : si la
  // requête renvoie une ligne, l'utilisateur connecté est administrateur.
  const { data, error } = await supabase.from('admins').select('user_id').limit(1)
  if (error) {
    const missing = error.code === '42P01' || /does not exist|schema cache/i.test(error.message)
    return {
      session,
      admin: false,
      error: missing
        ? "La table des administrateurs n'existe pas encore : exécute supabase/admin.sql dans Supabase."
        : error.message,
    }
  }
  return { session, admin: (data || []).length > 0, error: null }
}

/** Toutes les données nécessaires à l'espace d'admin, en une fois. */
export async function adminLoadAll() {
  const [artisans, reviews, devis] = await Promise.all([
    adminGetArtisans(),
    adminGetReviews(),
    adminGetDevis(),
  ])
  return { artisans, reviews, devis }
}

export async function adminGetArtisans({ verified } = {}) {
  const sortDesc = (a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0)

  if (DATA_MODE === 'supabase') {
    let query = supabase.from('artisans_with_ratings').select('*').order('created_at', { ascending: false })
    if (verified === true) query = query.eq('verified', true)
    if (verified === false) query = query.eq('verified', false)
    const { data, error } = await query.limit(500)
    if (error) throw error
    return (data || []).map(decorate)
  }

  let list = loadLocal().artisans.map(decorate).sort(sortDesc)
  if (verified === true) list = list.filter((a) => a.verified)
  if (verified === false) list = list.filter((a) => !a.verified)
  return list
}

/**
 * Création d'une fiche par un administrateur (recrutement sur le terrain).
 * Contrairement à `createArtisan`, le badge ✅ peut être posé tout de suite :
 * l'admin a rencontré l'artisan et contrôlé ses papiers.
 */
export async function adminCreateArtisan(payload) {
  const services = (payload.services || []).filter((s) => s.label)
  const verified = payload.verified !== false

  if (DATA_MODE === 'supabase') {
    const { data, error } = await supabase
      .from('artisans')
      .insert({
        full_name: payload.full_name,
        metier: payload.metier,
        phone: payload.phone,
        whatsapp: payload.whatsapp || payload.phone,
        wilaya: payload.wilaya || CITY,
        commune: payload.commune,
        quartiers: payload.quartiers || '',
        bio: payload.bio || '',
        years_experience: Number(payload.years_experience) || 0,
        verified,
        photo_url: payload.photo_url || null,
        source: payload.source || null,
      })
      .select()
      .single()
    if (error) throw error
    if (services.length) {
      const { error: e2 } = await supabase
        .from('services')
        .insert(services.map((s) => ({ ...s, artisan_id: data.id })))
      if (e2) throw e2
    }
    return getArtisan(data.id)
  }

  // Mode démo : on crée puis on ajuste le badge localement.
  const created = await createArtisan({ ...payload, services })
  await adminSetVerified(created.id, verified)
  return getArtisan(created.id)
}

/**
 * Import en masse de fiches « publiques » (non vérifiées).
 *
 * Utilisé par l'admin pour injecter des annonces trouvées sur d'autres sites
 * (Google Maps, Facebook…). Chaque fiche est créée avec :
 *   - `verified = false` : jamais de badge ✅ sans vérification manuelle ;
 *   - `source`           : la provenance, affichée publiquement sur la fiche.
 *
 * @param {Array} rows  [{ full_name, metier, phone, commune, quartiers, source }]
 * @returns {Promise<{inserted:number}>}
 */
export async function adminImportArtisans(rows) {
  const clean = (rows || [])
    .filter((r) => r && r.full_name && r.phone && r.metier && r.commune)
    .map((r) => ({
      full_name: String(r.full_name).trim(),
      metier: r.metier,
      phone: String(r.phone).trim(),
      whatsapp: String(r.whatsapp || r.phone).replace(/\s/g, ''),
      wilaya: r.wilaya || CITY,
      commune: String(r.commune).trim(),
      quartiers: String(r.quartiers || '').trim(),
      bio: String(r.bio || '').trim(),
      years_experience: Number(r.years_experience) || 0,
      verified: false,
      source: String(r.source || 'Annonce publique').trim(),
    }))

  if (!clean.length) return { inserted: 0 }

  if (DATA_MODE === 'supabase') {
    const { data, error } = await supabase.from('artisans').insert(clean).select('id')
    if (error) throw error
    return { inserted: data?.length || clean.length }
  }

  const db = loadLocal()
  const now = new Date().toISOString()
  clean.forEach((r, i) => {
    db.artisans.unshift({
      ...r,
      id: `local-import-${Date.now()}-${i}`,
      created_at: now,
      services: [],
      reviews: [],
    })
  })
  saveLocal(db)
  return { inserted: clean.length }
}

export async function adminSetVerified(id, value) {
  if (DATA_MODE === 'supabase') {
    const { error } = await supabase.from('artisans').update({ verified: !!value }).eq('id', id)
    if (error) throw error
    return true
  }
  const db = loadLocal()
  const artisan = db.artisans.find((a) => a.id === id)
  if (!artisan) throw new Error('Artisan introuvable')
  artisan.verified = !!value
  saveLocal(db)
  return true
}

export async function adminDeleteArtisan(id) {
  if (DATA_MODE === 'supabase') {
    const { error } = await supabase.from('artisans').delete().eq('id', id)
    if (error) throw error
    return true
  }
  const db = loadLocal()
  db.artisans = db.artisans.filter((a) => a.id !== id)
  saveLocal(db)
  return true
}

export async function adminGetReviews(status = 'all') {
  if (DATA_MODE === 'supabase') {
    // `artisan:artisans(...)` joint la fiche concernée pour l'afficher dans la liste.
    let query = supabase
      .from('reviews')
      .select('*, artisan:artisans(full_name)')
      .order('created_at', { ascending: false })
    if (status !== 'all') query = query.eq('status', status)
    const { data, error } = await query.limit(500)
    if (error) throw error
    return data || []
  }

  const rows = []
  for (const a of loadLocal().artisans) {
    for (const r of a.reviews || []) {
      rows.push({ ...r, status: r.status || 'published', artisan: { full_name: a.full_name } })
    }
  }
  rows.sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0))
  return status === 'all' ? rows : rows.filter((r) => r.status === status)
}

export async function adminSetReviewStatus(id, status) {
  if (DATA_MODE === 'supabase') {
    // Pas de `.select()` : la ligne masquée n'est plus lisible par la politique
    // publique, ce qui ferait échouer un retour de représentation.
    const { error } = await supabase.from('reviews').update({ status }).eq('id', id)
    if (error) throw error
    return true
  }
  const db = loadLocal()
  for (const a of db.artisans) {
    const found = (a.reviews || []).find((r) => r.id === id)
    if (found) {
      found.status = status
      saveLocal(db)
      return true
    }
  }
  throw new Error('Avis introuvable')
}

export async function adminDeleteReview(id) {
  if (DATA_MODE === 'supabase') {
    const { error } = await supabase.from('reviews').delete().eq('id', id)
    if (error) throw error
    return true
  }
  const db = loadLocal()
  for (const a of db.artisans) a.reviews = (a.reviews || []).filter((r) => r.id !== id)
  saveLocal(db)
  return true
}

export async function adminGetDevis() {
  if (DATA_MODE === 'supabase') {
    const { data, error } = await supabase
      .from('devis_requests')
      .select('*, artisan:artisans(full_name, phone)')
      .order('created_at', { ascending: false })
      .limit(300)
    if (error) throw error
    return data || []
  }
  return (loadLocal().devis || [])
    .map((d) => ({
      ...d,
      artisan: d.artisan_id
        ? { full_name: loadLocal().artisans.find((a) => a.id === d.artisan_id)?.full_name }
        : null,
    }))
    .sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0))
}
