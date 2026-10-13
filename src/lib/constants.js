/* ------------------------------------------------------------------ */
/* Ville de lancement — UNE SEULE SOURCE DE VÉRITÉ                     */
/* Pour viser une autre ville plus tard : change CITY et COMMUNES ici. */
/* (le jeu de données de démo se trouve dans src/lib/seed.js)           */
/* ------------------------------------------------------------------ */

export const CITY = 'Oran'
export const WILAYA = 'Oran'

// Numéro affiché publiquement pour les demandes de correction / suppression
// d'une fiche (artisan qui veut être retiré, client qui signale une erreur).
// ⚠️ À REMPLIR avec ton numéro WhatsApp, ex : '0550 12 34 56'
// Laisse la chaîne vide pour masquer le lien (le texte d'information reste).
export const CONTACT_PHONE = '0771 33 17 92'

// Numéro WhatsApp personnel de l'admin, utilisé dans l'espace d'administration.
// (facultatif — laisse vide si tu n'en as pas besoin)
export const ADMIN_WHATSAPP = '0771 33 17 92'

// Les 26 communes de la wilaya d'Oran.
export const COMMUNES = [
  'Aïn El Bia',
  'Aïn El Kerma',
  'Aïn El Turk',
  'Arzew',
  'Ben Freha',
  'Bethioua',
  'Bir El Djir',
  'Boufatis',
  'Bousfer',
  'Boutlelis',
  'El Ançor',
  'El Braya',
  'El Kerma',
  'Es Senia',
  'Gdyel',
  'Hassi Ben Okba',
  'Hassi Bounif',
  'Hassi Mefsoukh',
  'Marsat El Hadjadj',
  'Mers El Kébir',
  'Misserghin',
  'Oran',
  'Oued Tlelat',
  'Sidi Benyebka',
  'Sidi Chami',
  'Tafraoui',
]

// Métiers proposés + couleurs/icônes associées.
export const METIERS = [
  {
    id: 'plombier',
    label: 'Plombier',
    emoji: '🚰',
    color: '#0ea5e9',
    desc: 'Fuites, chauffe-eau, sanitaires',
  },
  {
    id: 'electricien',
    label: 'Électricien',
    emoji: '⚡',
    color: '#f59e0b',
    desc: 'Pannes, tableaux, éclairage',
  },
  {
    id: 'peintre',
    label: 'Peintre',
    emoji: '🎨',
    color: '#a855f7',
    desc: 'Peinture, enduit, décoration',
  },
  {
    id: 'macon',
    label: 'Maçon',
    emoji: '🧱',
    color: '#ef4444',
    desc: 'Murs, dalles, carrelage',
  },
]

export const METIER_MAP = Object.fromEntries(METIERS.map((m) => [m.id, m]))

export function metierInfo(id) {
  return (
    METIER_MAP[id] || { id, label: id, emoji: '🛠️', color: '#64748b', desc: '' }
  )
}

// Quotient de confiance : plus l'artisan a d'avis, plus sa note est fiable.
export function trustLevel(verified, ratingCount) {
  if (verified && ratingCount >= 5) return 'excellent'
  if (verified) return 'bon'
  return 'nouveau'
}
