import { useEffect } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { CITY } from '../lib/constants'
import { DATA_MODE } from '../lib/data'

function ScrollToTop() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [pathname])
  return null
}

export default function Layout() {
  return (
    <div className="app">
      <ScrollToTop />

      {DATA_MODE === 'demo' && (
        <div className="demo-banner">
          🧪 Mode démo — données d'exemple ({CITY}) enregistrées dans ton navigateur. Configure
          Supabase pour passer en ligne.
        </div>
      )}

      {/* Bandeau technique : visible seulement sur ton ordinateur (jamais sur le site public). */}
      {import.meta.env.DEV && DATA_MODE === 'supabase' && (
        <div className="demo-banner demo-banner--live">🟢 Connecté à Supabase — données en ligne</div>
      )}

      <header className="header">
        <div className="container header__row">
          <NavLink to="/" className="brand">
            <span className="brand__logo" aria-hidden="true">
              <svg width="18" height="18" viewBox="0 0 64 64" fill="none">
                <circle cx="28" cy="27" r="12" stroke="#fff" strokeWidth="6" />
                <line x1="37" y1="36" x2="47" y2="46" stroke="#fff" strokeWidth="7" strokeLinecap="round" />
              </svg>
            </span>
            <span>
              Artisans DZ
              <small>Annuaire d'artisans vérifiés</small>
            </span>
          </NavLink>

          <nav className="nav">
            <NavLink to="/" end>
              Accueil
            </NavLink>
            <NavLink to="/recherche">Rechercher</NavLink>
            <NavLink to="/ajouter" className="nav__cta">
              + Ajouter
            </NavLink>
            <NavLink
              to="/admin"
              className="nav__admin"
              title="Espace d'administration"
              aria-label="Espace d'administration"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <rect
                  x="4"
                  y="10"
                  width="16"
                  height="11"
                  rx="2.5"
                  stroke="currentColor"
                  strokeWidth="2.2"
                />
                <path
                  d="M8 10V7a4 4 0 1 1 8 0v3"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                />
              </svg>
              <span className="nav__admin-label">Admin</span>
            </NavLink>
          </nav>
        </div>
      </header>

      <main className="main">
        <Outlet />
      </main>

      <footer className="footer">
        <div className="container">
          <b>Artisans DZ</b> — trouvez un artisan de confiance près de chez vous.
          <br />
          Annuaire des artisans de la wilaya d'Oran. Une fiche n'est marquée « ✅ Vérifié »
          qu'après confirmation avec l'artisan. ·
          <NavLink to="/ajouter"> Ajouter un artisan</NavLink> ·
          <NavLink to="/admin"> Espace admin</NavLink>
        </div>
      </footer>
    </div>
  )
}
