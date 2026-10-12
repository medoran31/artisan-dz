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
