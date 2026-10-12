import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import ArtisanCard from '../components/ArtisanCard'
import { useToast } from '../components/Toast'
import { METIERS } from '../lib/constants'
import { ALGER_COMMUNES, getArtisans, getStats } from '../lib/data'

export default function Home() {
  const navigate = useNavigate()
  const toast = useToast()
  const [q, setQ] = useState('')
  const [commune, setCommune] = useState('')
  const [stats, setStats] = useState(null)
  const [top, setTop] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    let alive = true
    Promise.all([getStats(), getArtisans({ sort: 'rating' })])
      .then(([s, list]) => {
        if (!alive) return
        setStats(s)
        setTop(list.slice(0, 6))
        setError(null)
      })
      .catch((e) => {
        if (!alive) return
        setError(e?.message || 'Connexion aux données impossible')
        toast.error('Impossible de charger les artisans. Vérifie la configuration Supabase.')
      })
      .finally(() => alive && setLoading(false))
    return () => {
      alive = false
    }
  }, [toast])

  function submit(e) {
    e.preventDefault()
    const params = new URLSearchParams()
    if (q.trim()) params.set('q', q.trim())
    if (commune) params.set('commune', commune)
    navigate(`/recherche?${params.toString()}`)
  }

  return (
    <>
      <section className="hero">
        <div className="container">
          <h1 className="hero__title">Un artisan de confiance, près de chez vous.</h1>
          <p className="hero__sub">
            Plombier, électricien, peintre ou maçon : trouvez un professionnel <b>vérifié</b>, avec les
            avis de vrais clients et des tarifs indicatifs affichés avant de l'appeler.
          </p>
          <div className="hero__stats">
            <div className="hero__stat">
              <b>{stats ? stats.artisans : '—'}</b>
              <span>artisans référencés</span>
            </div>
            <div className="hero__stat">
              <b>{stats ? stats.verified : '—'}</b>
              <span>profils vérifiés</span>
            </div>
            <div className="hero__stat">
              <b>{stats ? stats.reviews : '—'}</b>
              <span>avis clients</span>
            </div>
          </div>
        </div>
      </section>

      <div className="container">
        <form className="search-card" onSubmit={submit}>
          <div className="search-bar">
            <input
              className="search-bar__grow"
              type="search"
              placeholder="Quel travail ? (ex : fuite d'eau, carrelage...)"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              aria-label="Recherche"
            />
            <select value={commune} onChange={(e) => setCommune(e.target.value)} aria-label="Commune">
              <option value="">Toute la wilaya d'Alger</option>
              {ALGER_COMMUNES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <button className="btn btn--primary search-bar__btn" type="submit">
              🔍 Rechercher
            </button>
          </div>
        </form>

        <section className="section">
          <div className="section__head">
            <h2 className="section__title">Quel artisan vous faut-il ?</h2>
          </div>
          <div className="cat-grid">
            {METIERS.map((m) => (
              <Link key={m.id} to={`/recherche?metier=${m.id}`} className="cat">
                <span className="cat__icon" style={{ color: m.color, background: `${m.color}14` }}>
                  {m.emoji}
                </span>
                <span className="cat__label">{m.label}</span>
                <span className="cat__desc">{m.desc}</span>
              </Link>
            ))}
          </div>
        </section>

        <section className="section">
          <div className="section__head">
            <h2 className="section__title">Les mieux notés à Alger</h2>
            <Link className="section__link" to="/recherche">
              Tout voir →
            </Link>
          </div>

          {loading ? (
            <div className="grid">
              {[1, 2, 3].map((i) => (
                <div className="skeleton" key={i} />
              ))}
            </div>
          ) : error ? (
            <div className="toast-note">
              ⚠️ Impossible de charger les artisans. {error}
              <br />
              Vérifie que <code>VITE_SUPABASE_URL</code> et <code>VITE_SUPABASE_ANON_KEY</code> sont
              corrects (fichier <code>.env</code> en local, variables d'environnement en ligne).
            </div>
          ) : (
            <div className="grid">
              {top.map((a) => (
                <ArtisanCard key={a.id} artisan={a} />
              ))}
            </div>
          )}
        </section>

        <section className="section">
          <div className="panel">
            <div className="feature-list">
              <div className="feature">
                <span className="feature__icon">🛡️</span>
                <div>
                  <b>Artisans vérifiés</b>
                  <p>Pièce d'identité et références contrôlées avant publication du profil.</p>
                </div>
              </div>
              <div className="feature">
                <span className="feature__icon">⭐</span>
                <div>
                  <b>Avis de vrais clients</b>
                  <p>Chaque avis indique la prestation et le prix réellement payé.</p>
                </div>
              </div>
              <div className="feature">
                <span className="feature__icon">💰</span>
                <div>
                  <b>Tarifs indicatifs</b>
                  <p>Des fourchettes de prix affichées à l'avance : plus de mauvaise surprise.</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="section">
          <div className="panel" style={{ textAlign: 'center' }}>
            <h2 className="section__title">Vous êtes artisan ?</h2>
            <p className="muted small" style={{ margin: '8px auto 16px', maxWidth: '42ch' }}>
              Créez votre fiche gratuitement. Après vérification, vous recevez des demandes de devis de
              clients de votre commune.
            </p>
            <Link to="/ajouter" className="btn btn--primary btn--lg">
              + Créer ma fiche artisan
            </Link>
          </div>
        </section>
      </div>
    </>
  )
}
