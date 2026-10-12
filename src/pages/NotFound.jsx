import { Link } from 'react-router-dom'

export default function NotFound() {
  return (
    <div className="container">
      <div className="empty">
        <div className="empty__icon">🧭</div>
        <b>Page introuvable</b>
        <p className="small">Le lien que vous avez suivi n'existe pas (ou plus).</p>
        <Link className="btn btn--primary" to="/">
          Retour à l'accueil
        </Link>
      </div>
    </div>
  )
}
