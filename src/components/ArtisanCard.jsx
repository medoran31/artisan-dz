import { Link } from 'react-router-dom'
import Avatar from './Avatar'
import { Stars } from './StarRating'
import { MetierBadge, PriceFrom, VerifiedBadge } from './Badge'
import { metierInfo } from '../lib/constants'

export default function ArtisanCard({ artisan }) {
  const info = metierInfo(artisan.metier)
  return (
    <Link to={`/artisan/${artisan.id}`} className="card" aria-label={`${artisan.full_name}, ${info.label} à ${artisan.commune}`}>
      <div className="card__top">
        <Avatar name={artisan.full_name} metier={artisan.metier} src={artisan.photo_url} />
        <div style={{ minWidth: 0, flex: 1 }}>
          <div className="card__name">
            <span>{artisan.full_name}</span>
            <VerifiedBadge verified={artisan.verified} source={artisan.source} />
          </div>
          <div className="card__meta">
            {info.emoji} {info.label} · {artisan.commune}
            {artisan.years_experience ? ` · ${artisan.years_experience} ans d'exp.` : ''}
          </div>
          <div style={{ marginTop: 6 }}>
            <Stars value={artisan.rating_avg || 0} count={artisan.rating_count || 0} />
          </div>
        </div>
      </div>
      <div className="card__foot">
        <PriceFrom value={artisan.price_from} />
        <span className="badge badge--metier" style={{ color: info.color, borderColor: `${info.color}33` }}>
          Voir la fiche →
        </span>
      </div>
    </Link>
  )
}
