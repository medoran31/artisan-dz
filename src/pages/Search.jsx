import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import ArtisanCard from '../components/ArtisanCard'
import { METIERS } from '../lib/constants'
import { ALGER_COMMUNES, getArtisans } from '../lib/data'

export default function Search() {
  const [params, setParams] = useSearchParams()

  const [filters, setFilters] = useState(() => ({
    q: params.get('q') || '',
    metier: params.get('metier') || '',
    commune: params.get('commune') || '',
    minRating: params.get('minRating') || '',
    verifiedOnly: params.get('verified') === '1',
    sort: params.get('sort') || 'rating',
  }))

  const [results, setResults] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  // Synchronise l'URL avec les filtres (partage du lien possible).
  useEffect(() => {
    const p = new URLSearchParams()
    if (filters.q) p.set('q', filters.q)
    if (filters.metier) p.set('metier', filters.metier)
    if (filters.commune) p.set('commune', filters.commune)
    if (filters.minRating) p.set('minRating', filters.minRating)
    if (filters.verifiedOnly) p.set('verified', '1')
    if (filters.sort && filters.sort !== 'rating') p.set('sort', filters.sort)
    setParams(p, { replace: true })
  }, [filters, setParams])

  // Recharge les résultats (léger debounce pour la saisie texte).
  useEffect(() => {
    let alive = true
    setLoading(true)
    const t = setTimeout(() => {
      getArtisans(filters)
        .then((list) => {
          if (!alive) return
          setResults(list)
          setError(null)
        })
        .catch((e) => {
          if (!alive) return
          setResults([])
          setError(e?.message || 'Connexion aux données impossible')
        })
        .finally(() => alive && setLoading(false))
    }, 200)
    return () => {
      alive = false
      clearTimeout(t)
    }
  }, [filters])

  const update = (patch) => setFilters((f) => ({ ...f, ...patch }))
  const activeCount = ['q', 'metier', 'commune', 'minRating', 'verifiedOnly'].filter(
    (k) => filters[k],
  ).length

  return (
    <div className="container" style={{ paddingTop: 20 }}>
      <h1 className="section-title-lg" style={{ marginTop: 6 }}>
        Rechercher un artisan
      </h1>

      <div className="panel" style={{ marginBottom: 16 }}>
        <div className="search-bar" style={{ marginBottom: 12 }}>
          <input
            className="search-bar__grow"
            type="search"
            placeholder="Nom, prestation, quartier (ex : chauffe-eau)"
            value={filters.q}
            onChange={(e) => update({ q: e.target.value })}
            aria-label="Recherche"
          />
        </div>

        <div className="chips" style={{ marginBottom: 12 }}>
          <button
            type="button"
            className={`chip ${!filters.metier ? 'chip--active' : ''}`}
            onClick={() => update({ metier: '' })}
          >
            Tous les métiers
          </button>
          {METIERS.map((m) => (
            <button
              key={m.id}
              type="button"
              className={`chip ${filters.metier === m.id ? 'chip--active' : ''}`}
              onClick={() => update({ metier: m.id })}
            >
              {m.emoji} {m.label}
            </button>
          ))}
        </div>

        <div className="filters">
          <div className="field" style={{ marginBottom: 0 }}>
            <label htmlFor="f-commune">Commune</label>
            <select
              id="f-commune"
              value={filters.commune}
              onChange={(e) => update({ commune: e.target.value })}
            >
              <option value="">Toute la wilaya d'Alger</option>
              {ALGER_COMMUNES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div className="field" style={{ marginBottom: 0 }}>
            <label htmlFor="f-note">Note minimale</label>
            <select
              id="f-note"
              value={filters.minRating}
              onChange={(e) => update({ minRating: e.target.value })}
            >
              <option value="">Toutes les notes</option>
              <option value="4">4 étoiles et plus</option>
              <option value="3">3 étoiles et plus</option>
            </select>
          </div>
        </div>

        <div className="filters__row" style={{ marginTop: 14, justifyContent: 'space-between' }}>
          <label className="checkbox">
            <input
              type="checkbox"
              checked={filters.verifiedOnly}
              onChange={(e) => update({ verifiedOnly: e.target.checked })}
            />
            Uniquement les artisans vérifiés
          </label>

          <div className="filters__row">
            <label className="small muted" htmlFor="f-sort">
              Trier par
            </label>
            <select
              id="f-sort"
              value={filters.sort}
              onChange={(e) => update({ sort: e.target.value })}
              style={{ height: 42, borderRadius: 12, border: '1px solid var(--line)', padding: '0 10px', background: 'var(--surface-2)' }}
            >
              <option value="rating">Mieux notés</option>
              <option value="reviews">Plus d'avis</option>
              <option value="price_asc">Prix croissant</option>
              <option value="price_desc">Prix décroissant</option>
              <option value="recent">Nouveaux artisans</option>
            </select>
          </div>
        </div>

        {activeCount > 0 && (
          <button
            type="button"
            className="btn btn--ghost"
            style={{ marginTop: 12 }}
            onClick={() =>
              update({ q: '', metier: '', commune: '', minRating: '', verifiedOnly: false, sort: 'rating' })
            }
          >
            ✕ Réinitialiser les filtres
          </button>
        )}
      </div>

      <div className="results-head">
        <b>
          {loading
            ? 'Recherche…'
            : error
              ? 'Erreur de chargement'
              : `${results.length} artisan${results.length > 1 ? 's' : ''} trouvé${results.length > 1 ? 's' : ''}`}
        </b>
      </div>

      {loading ? (
        <div className="grid">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div className="skeleton" key={i} />
          ))}
        </div>
      ) : error ? (
        <div className="toast-note">
          ⚠️ Impossible de charger les artisans. {error}
          <br />
          Vérifie la configuration Supabase (<code>.env</code> en local, variables d'environnement en
          ligne).
        </div>
      ) : results.length === 0 ? (
        <div className="empty">
          <div className="empty__icon">🔍</div>
          <b>Aucun artisan ne correspond à ces critères</b>
          <p className="small">
            Essayez d'élargir la zone ou de retirer le filtre « vérifié ». Nous ajoutons de nouveaux
            artisans chaque semaine.
          </p>
        </div>
      ) : (
        <div className="grid">
          {results.map((a) => (
            <ArtisanCard key={a.id} artisan={a} />
          ))}
        </div>
      )}
    </div>
  )
}
