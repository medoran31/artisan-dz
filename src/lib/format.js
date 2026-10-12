// Formatage des montants et des dates (contexte algérien).
const nf = new Intl.NumberFormat('fr-DZ')

export function formatDA(value) {
  if (value === null || value === undefined || value === '') return '—'
  return `${nf.format(Math.round(value))} DA`
}

export function formatRange(min, max, unit) {
  const suffix = unit && unit !== 'forfait' ? ` / ${unit}` : ''
  if (min && max && min !== max) return `${nf.format(min)} – ${nf.format(max)} DA${suffix}`
  if (min) return `à partir de ${nf.format(min)} DA${suffix}`
  return 'Sur devis'
}

export function formatDate(iso) {
  if (!iso) return ''
  try {
    return new Date(iso).toLocaleDateString('fr-DZ', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    })
  } catch {
    return ''
  }
}

export function timeAgo(iso) {
  if (!iso) return ''
  const diff = Date.now() - new Date(iso).getTime()
  const day = 86400000
  if (diff < day) return "aujourd'hui"
  if (diff < 30 * day) return `il y a ${Math.round(diff / day)} j`
  if (diff < 365 * day) return `il y a ${Math.round(diff / (30 * day))} mois`
  return `il y a ${Math.round(diff / (365 * day))} an(s)`
}

// Numéro algérien -> format international pour wa.me
export function toWhatsapp(number) {
  if (!number) return ''
  let d = String(number).replace(/\D/g, '')
  if (d.startsWith('00')) d = d.slice(2)
  if (d.startsWith('213')) return d
  if (d.startsWith('0')) d = d.slice(1)
  return '213' + d
}

export function initials(name = '') {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() || '')
    .join('')
}
