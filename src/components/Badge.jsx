import { metierInfo } from '../lib/constants'
import { formatDA } from '../lib/format'

export function VerifiedBadge({ verified, source }) {
  if (verified) {
    return (
      <span className="badge badge--verified" title="Identité et références vérifiées">
        ✅ Vérifié
      </span>
    )
  }
  // Fiche importée : provenance connue mais artisan non contacté.
  if (source) {
    return (
      <span
        className="badge badge--new"
        title={`Fiche issue d'une source publique (${source}), non confirmée par l'artisan`}
      >
        📄 Non vérifiée
      </span>
    )
  }
  return (
    <span className="badge badge--new" title="Profil pas encore vérifié par notre équipe">
      ⏳ En vérification
    </span>
  )
}

export function MetierBadge({ metier }) {
  const info = metierInfo(metier)
  return (
    <span className="badge badge--metier" style={{ color: info.color, borderColor: `${info.color}33` }}>
      {info.emoji} {info.label}
    </span>
  )
}

export function PriceFrom({ value }) {
  return (
    <div className="card__price">
      {value ? (
        <>
          à partir de <b>{formatDA(value)}</b>
        </>
      ) : (
        'Tarif sur devis'
      )}
    </div>
  )
}
