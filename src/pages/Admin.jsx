import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import Avatar from '../components/Avatar'
import ArtisanForm from '../components/ArtisanForm'
import { Stars } from '../components/StarRating'
import { useToast } from '../components/Toast'
import { metierInfo, METIERS } from '../lib/constants'
import { MESSAGE_FR, VARIANTES_AR, messageProspectionAr } from '../lib/messages'
import {
  ADMIN_LOCAL_ONLY,
  adminCreateArtisan,
  adminDeleteArtisan,
  adminDeleteReview,
  adminImportArtisans,
  adminLoadAll,
  adminSetReviewStatus,
  adminSetVerified,
  checkAdmin,
  signInAdmin,
  signOutAdmin,
} from '../lib/data'

/* ------------------------------------------------------------------ */
/* Helpers d'affichage                                                 */
/* ------------------------------------------------------------------ */

function fmtDate(value) {
  if (!value) return ''
  try {
    return new Date(value).toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    })
  } catch {
    return ''
  }
}

function waLink(phone, text = '') {
  const digits = String(phone || '').replace(/\D/g, '')
  const intl = digits.startsWith('0') ? `213${digits.slice(1)}` : digits
  return `https://wa.me/${intl}${text ? `?text=${encodeURIComponent(text)}` : ''}`
}

const STATUS_LABEL = { published: 'Publié', pending: 'En attente', rejected: 'Masqué' }
const STATUS_CLASS = {
  published: 'status--ok',
  pending: 'status--wait',
  rejected: 'status--off',
}

/* ------------------------------------------------------------------ */
/* Écran de connexion                                                  */
/* ------------------------------------------------------------------ */

function LoginScreen({ email, setEmail, password, setPassword, onSubmit, signing, authError }) {
  return (
    <div className="container" style={{ paddingTop: 24, maxWidth: 460 }}>
      <h1 className="section-title-lg" style={{ marginTop: 6 }}>
        🔐 Espace d'administration
      </h1>
      <p className="small muted" style={{ marginTop: 0 }}>
        Réservé au propriétaire de l'annuaire. Connecte-toi avec le compte créé dans Supabase
        (Authentication → Users).
      </p>

      <form className="panel" onSubmit={onSubmit} style={{ marginTop: 14 }}>
        {authError && (
          <div className="toast-note" style={{ marginBottom: 14, background: '#fff1f1', borderColor: '#ffd6d6', color: '#b42318' }}>
            ⚠️ {authError}
            {authError.includes('incorrect') && email ? (
              <div className="small" style={{ marginTop: 8, color: '#7a271a' }}>
                Email utilisé : <b>{email.trim()}</b>
                <br />
                Vérifie qu'il n'y a pas d'<b>espace</b> ni de <b>majuscule</b> ajoutés
                automatiquement, et que le mot de passe est bien celui noté.
              </div>
            ) : null}
          </div>
        )}

        <div className="field">
          <label htmlFor="admin-email">Email</label>
          <input
            id="admin-email"
            type="email"
            inputMode="email"
            autoComplete="username"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="ton-email@exemple.com"
          />
        </div>

        <div className="field">
          <label htmlFor="admin-password">Mot de passe</label>
          <input
            id="admin-password"
            type="password"
            autoComplete="current-password"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
          />
        </div>

        <button className="btn btn--primary btn--block" type="submit" disabled={signing}>
          {signing ? 'Connexion…' : 'Se connecter'}
        </button>
      </form>

      <p className="small muted" style={{ marginTop: 14 }}>
        <Link to="/">← Retour à l'annuaire</Link>
      </p>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Lignes de listes                                                    */
/* ------------------------------------------------------------------ */

/* ------------------------------------------------------------------ */
/* Import en masse d'annonces publiques                                */
/* ------------------------------------------------------------------ */

// « électricien » -> « electricien », « maçon » -> « macon », etc.
const stripAccents = (s) =>
  String(s || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')

const METIER_ALIASES = {
  plombier: 'plombier',
  plombiers: 'plombier',
  plomberie: 'plombier',
  electricien: 'electricien',
  electriciens: 'electricien',
  electricite: 'electricien',
  elec: 'electricien',
  peintre: 'peintre',
  peintres: 'peintre',
  peinture: 'peintre',
  macon: 'macon',
  macons: 'macon',
  maconnerie: 'macon',
}

/**
 * Transforme un texte collé en liste de fiches.
 * Format : Nom | Téléphone | Métier | Commune | Quartiers (quartiers facultatif)
 * Séparateur accepté : | ; ou tabulation. Les lignes vides ou #... sont ignorées.
 */
function parseImportText(text) {
  const rows = []
  const errors = []
  String(text || '')
    .split(/\r?\n/)
    .forEach((raw, index) => {
      const line = raw.trim()
      if (!line || line.startsWith('#')) return
      const parts = line.split(/\s*[|;\t]\s*/).map((s) => s.trim())
      const [full_name, phone, metier, commune, quartiers] = parts
      if (!full_name || !phone || !metier || !commune) {
        errors.push({ line: index + 1, why: 'il manque un champ (nom | téléphone | métier | commune)' })
        return
      }
      const m = METIER_ALIASES[stripAccents(metier)]
      if (!m) {
        errors.push({ line: index + 1, why: `métier non reconnu « ${metier} »` })
        return
      }
      if (String(phone).replace(/\D/g, '').length < 9) {
        errors.push({ line: index + 1, why: `téléphone incomplet « ${phone} »` })
        return
      }
      rows.push({ full_name, phone, metier: m, commune, quartiers: quartiers || '' })
    })
  return { rows, errors }
}

const IMPORT_EXAMPLE = `Karim Benali | 0550 12 34 56 | plombier | Bir El Djir | Canastel, USTO
Mourad Haddad | 0550 65 43 21 | électricien | Oran | Medina Jdida
# Les lignes comme celle-ci sont ignorées`

function ImportPanel({ onImport, busy }) {
  const [text, setText] = useState('')
  const [source, setSource] = useState('Annonce publique')

  const { rows, errors } = useMemo(() => parseImportText(text), [text])

  return (
    <div className="panel" style={{ marginTop: 16 }}>
      <div className="results-head">
        <b>📥 Import rapide d'annonces</b>
        <span className="small muted">
          Une fiche par ligne. Tout arrive marqué « 📄 Non vérifiée » — jamais de badge ✅.
        </span>
      </div>

      <div className="field">
        <label htmlFor="imp-source">Source affichée sur les fiches</label>
        <input
          id="imp-source"
          value={source}
          onChange={(e) => setSource(e.target.value)}
          placeholder="ex : Google Maps, Facebook, Annonce publique"
        />
      </div>

      <div className="field">
        <label htmlFor="imp-text">Liste des artisans</label>
        <textarea
          id="imp-text"
          rows={10}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={IMPORT_EXAMPLE}
          style={{ fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace', fontSize: 13 }}
        />
      </div>

      <p className="small muted" style={{ lineHeight: 1.6 }}>
        Format : <code>Nom | Téléphone | Métier | Commune | Quartiers</code> — séparateur{' '}
        <code>|</code>, <code>;</code> ou tabulation. Métiers acceptés :{' '}
        {METIERS.map((m) => m.label).join(', ')}.
      </p>

      {text.trim() && (
        <p className="small" style={{ marginTop: 8 }}>
          <b>{rows.length}</b> fiche{rows.length > 1 ? 's' : ''} prête{rows.length > 1 ? 's' : ''} à
          importer
          {errors.length ? (
            <>
              {' '}
              · <span style={{ color: '#b42318' }}>{errors.length} ligne(s) ignorée(s)</span>
            </>
          ) : null}
        </p>
      )}

      {errors.length > 0 && (
        <ul className="small" style={{ marginTop: 6, paddingLeft: 18, color: '#b42318' }}>
          {errors.slice(0, 5).map((e) => (
            <li key={e.line}>
              Ligne {e.line} : {e.why}
            </li>
          ))}
          {errors.length > 5 && <li>… et {errors.length - 5} autre(s)</li>}
        </ul>
      )}

      <div style={{ marginTop: 14, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <button className="btn btn--primary" disabled={busy || !rows.length} onClick={() => onImport(rows, source)}>
          {busy ? '…' : `📥 Importer ${rows.length || ''} fiche${rows.length > 1 ? 's' : ''}`}
        </button>
        <button className="btn btn--ghost" disabled={busy || !text} onClick={() => setText('')}>
          Vider
        </button>
      </div>

      <p className="small muted" style={{ marginTop: 12 }}>
        ⚠️ N'importe que des annonces <b>publiques</b>, et vérifie le numéro avant d'accorder le
        badge ✅.
      </p>
    </div>
  )
}

function ArtisanRow({ artisan, busy, onVerify, onUnverify, onDelete, prospection = false }) {
  const info = metierInfo(artisan.metier)
  return (
    <div className="admin-row">
      <Avatar name={artisan.full_name} metier={artisan.metier} src={artisan.photo_url} />

      <div className="admin-row__main">
        <div className="admin-row__name">
          <span>{artisan.full_name}</span>
          {artisan.verified ? (
            <span className="badge badge--verified">✅ Vérifié</span>
          ) : (
            <span className="badge badge--new">⏳ En attente</span>
          )}
        </div>

        <div className="small muted">
          {info.emoji} {info.label} · {artisan.commune}
          {artisan.years_experience ? ` · ${artisan.years_experience} ans d'exp.` : ''}
        </div>

        <div className="small muted">
          📞 <a href={`tel:${artisan.phone}`}>{artisan.phone}</a>
          {artisan.price_from ? ` · dès ${artisan.price_from} DA` : ''}
          {` · ${artisan.rating_count || 0} avis`}
          {artisan.created_at ? ` · inscrit le ${fmtDate(artisan.created_at)}` : ''}
          {artisan.source ? ` · source : ${artisan.source}` : ''}
        </div>

        {artisan.bio ? (
          <p className="small muted" style={{ margin: '6px 0 0' }}>
            {artisan.bio}
          </p>
        ) : null}
      </div>

      <div className="admin-actions">
        <Link className="btn btn--outline btn--sm" to={`/artisan/${artisan.id}`}>
          Voir
        </Link>
        {prospection ? (
          <>
            <a
              className="btn btn--whatsapp btn--sm"
              href={waLink(artisan.phone, messageProspectionAr(artisan.id))}
              target="_blank"
              rel="noreferrer"
              title="Envoyer le message d'invitation en arabe"
            >
              💬 WhatsApp عربي
            </a>
            <a
              className="btn btn--outline btn--sm btn--wa"
              href={waLink(artisan.phone, MESSAGE_FR)}
              target="_blank"
              rel="noreferrer"
              title="Même message, en français"
            >
              FR
            </a>
          </>
        ) : (
          <a
            className="btn btn--outline btn--sm btn--wa"
            href={waLink(artisan.phone, `Bonjour ${artisan.full_name}, votre fiche sur Artisans DZ est en cours de vérification.`)}
            target="_blank"
            rel="noreferrer"
          >
            💬
          </a>
        )}

        {artisan.verified ? (
          <button className="btn btn--ghost btn--sm" disabled={busy} onClick={() => onUnverify(artisan)}>
            ↩ Retirer
          </button>
        ) : (
          <button className="btn btn--primary btn--sm" disabled={busy} onClick={() => onVerify(artisan)}>
            {busy ? '…' : '✅ Vérifier'}
          </button>
        )}

        <button
          className="btn btn--danger btn--sm"
          disabled={busy}
          title="Supprimer définitivement"
          onClick={() => onDelete(artisan)}
        >
          {prospection ? '❌ Supprimer' : '🗑'}
        </button>
      </div>
    </div>
  )
}

function ReviewRow({ review, busy, onStatus, onDelete }) {
  return (
    <div className="admin-row">
      <div className="admin-row__main">
        <div className="admin-row__name">
          <span>{review.author_name}</span>
          <span className={`status ${STATUS_CLASS[review.status] || 'status--ok'}`}>
            {STATUS_LABEL[review.status] || review.status}
          </span>
        </div>

        <div className="small muted">
          <Stars value={review.rating || 0} count={0} /> · concernant{' '}
          <b>{review.artisan?.full_name || 'artisan supprimé'}</b>
          {review.created_at ? ` · ${fmtDate(review.created_at)}` : ''}
        </div>

        {review.comment ? (
          <p style={{ margin: '7px 0 0', fontSize: 14.5 }}>{review.comment}</p>
        ) : null}

        {review.service_label || review.price_paid ? (
          <div className="small muted" style={{ marginTop: 5 }}>
            {review.service_label}
            {review.price_paid ? ` · payé ${review.price_paid} DA` : ''}
          </div>
        ) : null}
      </div>

      <div className="admin-actions">
        {review.status !== 'published' && (
          <button className="btn btn--primary btn--sm" disabled={busy} onClick={() => onStatus(review, 'published')}>
            ✅ Publier
          </button>
        )}
        {review.status !== 'rejected' && (
          <button className="btn btn--outline btn--sm" disabled={busy} onClick={() => onStatus(review, 'rejected')}>
            🙈 Masquer
          </button>
        )}
        <button className="btn btn--danger btn--sm" disabled={busy} title="Supprimer" onClick={() => onDelete(review)}>
          🗑
        </button>
      </div>
    </div>
  )
}

function DevisRow({ devis }) {
  return (
    <div className="admin-row">
      <div className="admin-row__main">
        <div className="admin-row__name">
          <span>{devis.client_name}</span>
          <span className="badge badge--metier">📨 Demande de devis</span>
        </div>
        <div className="small muted">
          📞 <a href={`tel:${devis.phone}`}>{devis.phone}</a>
          {devis.commune ? ` · ${devis.commune}` : ''}
          {devis.artisan?.full_name ? ` · pour ${devis.artisan.full_name}` : ''}
          {devis.created_at ? ` · ${fmtDate(devis.created_at)}` : ''}
        </div>
        <p style={{ margin: '7px 0 0', fontSize: 14.5 }}>{devis.description}</p>
      </div>

      <div className="admin-actions">
        <a
          className="btn btn--whatsapp btn--sm"
          href={waLink(devis.phone, `Bonjour ${devis.client_name}, au sujet de votre demande de devis sur Artisans DZ :`)}
          target="_blank"
          rel="noreferrer"
        >
          💬 Répondre
        </a>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Tableau de bord                                                     */
/* ------------------------------------------------------------------ */

function Dashboard({ session, onSignOut }) {
  const toast = useToast()
  const [data, setData] = useState({ artisans: [], reviews: [], devis: [] })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [tab, setTab] = useState('pending')
  const [reviewFilter, setReviewFilter] = useState('all')
  const [busy, setBusy] = useState(null)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const res = await adminLoadAll()
      setData(res)
      setError(null)
    } catch (e) {
      setError(e?.message || 'Chargement impossible')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const pending = useMemo(
    () => data.artisans.filter((a) => !a.verified),
    [data.artisans],
  )
  const verified = useMemo(() => data.artisans.filter((a) => a.verified), [data.artisans])
  const reviews = useMemo(
    () => (reviewFilter === 'all' ? data.reviews : data.reviews.filter((r) => r.status === reviewFilter)),
    [data.reviews, reviewFilter],
  )

  const run = async (key, fn, okMessage) => {
    setBusy(key)
    try {
      await fn()
      toast.success(okMessage)
      await load()
    } catch (e) {
      toast.error(e?.message || 'Action impossible')
    } finally {
      setBusy(null)
    }
  }

  const confirmDelete = (label) =>
    window.confirm(`Supprimer définitivement ${label} ? Cette action est irréversible.`)

  const TABS = [
    { id: 'pending', label: `⏳ À vérifier (${pending.length})` },
    { id: 'verified', label: `✅ Vérifiés (${verified.length})` },
    { id: 'reviews', label: `💬 Avis (${data.reviews.length})` },
    { id: 'devis', label: `📨 Demandes (${data.devis.length})` },
  ]

  // Création d'une fiche sur le terrain (l'admin remplit à la place de l'artisan).
  const handleCreate = async (payload) => {
    setBusy('new')
    try {
      const created = await adminCreateArtisan(payload)
      toast.success(
        payload.verified === false
          ? `Fiche de ${created.full_name} créée — en attente de vérification.`
          : `${created.full_name} est en ligne ✅`,
      )
      await load()
      setTab(payload.verified === false ? 'pending' : 'verified')
    } catch (e) {
      toast.error(e?.message || 'Création impossible')
    } finally {
      setBusy(null)
    }
  }

  // Import en masse d'annonces publiques (fiches non vérifiées).
  const handleImport = async (rows, source) => {
    setBusy('import')
    try {
      const { inserted } = await adminImportArtisans(rows.map((r) => ({ ...r, source })))
      toast.success(`${inserted} fiche(s) importée(s) — en attente de vérification.`)
      await load()
      setTab('pending')
    } catch (e) {
      toast.error(e?.message || 'Import impossible')
    } finally {
      setBusy(null)
    }
  }

  return (
    <div className="container" style={{ paddingTop: 20 }}>
      <div className="admin-head">
        <div>
          <h1 className="section-title-lg" style={{ margin: 0 }}>
            🛠️ Administration
          </h1>
          <div className="small muted">
            {ADMIN_LOCAL_ONLY
              ? 'Mode démo — les modifications restent dans ce navigateur.'
              : `Connecté : ${session?.user?.email || 'administrateur'}`}
          </div>
        </div>
        <div className="admin-head__actions">
          <button
            className={`btn btn--sm ${tab === 'add' ? 'btn--primary' : 'btn--outline'}`}
            onClick={() => setTab(tab === 'add' ? 'pending' : 'add')}
          >
            {tab === 'add' ? '✕ Fermer' : '➕ Ajouter un artisan'}
          </button>
          <button
            className={`btn btn--sm ${tab === 'import' ? 'btn--primary' : 'btn--outline'}`}
            onClick={() => setTab(tab === 'import' ? 'pending' : 'import')}
          >
            {tab === 'import' ? '✕ Fermer' : '📥 Import rapide'}
          </button>
          <button className="btn btn--outline btn--sm" onClick={load} disabled={loading}>
            ↻ Rafraîchir
          </button>
          {!ADMIN_LOCAL_ONLY && (
            <button className="btn btn--ghost btn--sm" onClick={onSignOut}>
              Se déconnecter
            </button>
          )}
        </div>
      </div>

      <div className="admin-stats">
        <button type="button" className={`stat ${tab === 'pending' ? 'stat--active' : ''}`} onClick={() => setTab('pending')}>
          <b>{pending.length}</b>
          <span>à vérifier</span>
        </button>
        <button type="button" className={`stat ${tab === 'verified' ? 'stat--active' : ''}`} onClick={() => setTab('verified')}>
          <b>{verified.length}</b>
          <span>vérifiés</span>
        </button>
        <button type="button" className={`stat ${tab === 'reviews' ? 'stat--active' : ''}`} onClick={() => setTab('reviews')}>
          <b>{data.reviews.length}</b>
          <span>avis</span>
        </button>
        <button type="button" className={`stat ${tab === 'devis' ? 'stat--active' : ''}`} onClick={() => setTab('devis')}>
          <b>{data.devis.length}</b>
          <span>demandes</span>
        </button>
      </div>

      {error && (
        <div className="toast-note" style={{ marginTop: 14, background: '#fff1f1', borderColor: '#ffd6d6', color: '#b42318' }}>
          ⚠️ {error}
        </div>
      )}

      {loading ? (
        <div className="spinner" />
      ) : (
        <>
          {tab === 'add' && (
            <>
              <div className="results-head">
                <b>➕ Ajouter un artisan</b>
                <span className="small muted">
                  Remplis la fiche pendant que tu es avec l'artisan : le badge ✅ peut être posé tout
                  de suite.
                </span>
              </div>
              <ArtisanForm admin busy={busy === 'new'} onSubmit={handleCreate} />
            </>
          )}

          {tab === 'import' && <ImportPanel onImport={handleImport} busy={busy === 'import'} />}

          {tab === 'pending' && (
            <>
              <div className="results-head">
                <b>Artisans à contacter</b>
                <span className="small muted">
                  Contacte-les sur WhatsApp (message en arabe), puis donne le badge ✅ dès qu'ils
                  sont d'accord.
                </span>
              </div>

              <div
                className="toast-note"
                style={{ background: '#f0fdf4', borderColor: '#bbf7d0', color: '#14532d' }}
              >
                📲 <b>Mode d'emploi :</b> clique sur <b>💬 WhatsApp عربي</b> pour envoyer le message
                (il est déjà écrit, il ne reste qu'à appuyer sur « Envoyer »). Le bouton <b>FR</b>
                envoie la même chose en français.
                <br />
                ⚠️ Envoie <b>5 à 8 messages par jour maximum</b> — pas les {pending.length} d'un coup,
                sinon WhatsApp peut bloquer ton numéro. Pas de réponse = la fiche reste
                « 📄 Non vérifiée ».
                <br />
                ❌ <b>Tri :</b> ces numéros viennent d'anciennes annonces. Si la personne n'est pas (ou
                plus) plombier, clique sur <b>❌ Supprimer</b> pour retirer sa fiche du site.
                <details style={{ marginTop: 8 }}>
                  <summary style={{ cursor: 'pointer' }}>
                    👀 Voir les messages envoyés (arabe / français)
                  </summary>
                  {VARIANTES_AR.map((m, i) => (
                    <div key={i} style={{ marginTop: 10 }}>
                      <div className="small" style={{ fontWeight: 700 }}>
                        Version {i + 1} (arabe)
                      </div>
                      <div
                        dir="rtl"
                        style={{
                          textAlign: 'right',
                          whiteSpace: 'pre-wrap',
                          lineHeight: 1.9,
                          fontSize: 14.5,
                        }}
                      >
                        {m}
                      </div>
                    </div>
                  ))}
                  <div style={{ marginTop: 10 }}>
                    <div className="small" style={{ fontWeight: 700 }}>
                      Version française
                    </div>
                    <div style={{ whiteSpace: 'pre-wrap', lineHeight: 1.7, fontSize: 14.5 }}>
                      {MESSAGE_FR}
                    </div>
                  </div>
                </details>
              </div>

              {pending.length === 0 ? (
                <div className="empty">
                  <div className="empty__icon">🎉</div>
                  <b>Aucune fiche en attente</b>
                  <p className="small">Tout est à jour. Bravo !</p>
                </div>
              ) : (
                pending.map((a) => (
                  <ArtisanRow
                    key={a.id}
                    artisan={a}
                    prospection
                    busy={busy === a.id}
                    onVerify={(art) =>
                      run(a.id, () => adminSetVerified(art.id, true), `${art.full_name} est maintenant vérifié ✅`)
                    }
                    onUnverify={(art) =>
                      run(a.id, () => adminSetVerified(art.id, false), `Badge retiré à ${art.full_name}`)
                    }
                    onDelete={(art) => {
                      if (!confirmDelete(art.full_name)) return
                      run(a.id, () => adminDeleteArtisan(art.id), `${art.full_name} a été supprimé`)
                    }}
                  />
                ))
              )}
            </>
          )}

          {tab === 'verified' && (
            <>
              <div className="results-head">
                <b>Artisans vérifiés</b>
                <span className="small muted">Ils portent le badge ✅ dans l'annuaire</span>
              </div>
              {verified.length === 0 ? (
                <div className="empty">
                  <div className="empty__icon">🔎</div>
                  <b>Aucun artisan vérifié</b>
                  <p className="small">Valide une fiche depuis l'onglet « À vérifier ».</p>
                </div>
              ) : (
                verified.map((a) => (
                  <ArtisanRow
                    key={a.id}
                    artisan={a}
                    busy={busy === a.id}
                    onVerify={(art) =>
                      run(a.id, () => adminSetVerified(art.id, true), `${art.full_name} est vérifié ✅`)
                    }
                    onUnverify={(art) =>
                      run(a.id, () => adminSetVerified(art.id, false), `Badge retiré à ${art.full_name}`)
                    }
                    onDelete={(art) => {
                      if (!confirmDelete(art.full_name)) return
                      run(a.id, () => adminDeleteArtisan(art.id), `${art.full_name} a été supprimé`)
                    }}
                  />
                ))
              )}
            </>
          )}

          {tab === 'reviews' && (
            <>
              <div className="results-head">
                <b>Modération des avis</b>
              </div>
              <div className="chips" style={{ marginBottom: 12 }}>
                {[
                  { id: 'all', label: 'Tous' },
                  { id: 'published', label: 'Publiés' },
                  { id: 'pending', label: 'En attente' },
                  { id: 'rejected', label: 'Masqués' },
                ].map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    className={`chip ${reviewFilter === f.id ? 'chip--active' : ''}`}
                    onClick={() => setReviewFilter(f.id)}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              {reviews.length === 0 ? (
                <div className="empty">
                  <div className="empty__icon">💬</div>
                  <b>Aucun avis dans cette catégorie</b>
                </div>
              ) : (
                reviews.map((r) => (
                  <ReviewRow
                    key={r.id}
                    review={r}
                    busy={busy === r.id}
                    onStatus={(rev, status) =>
                      run(r.id, () => adminSetReviewStatus(rev.id, status), `Avis ${status === 'rejected' ? 'masqué' : 'publié'}`)
                    }
                    onDelete={(rev) => {
                      if (!confirmDelete(`l'avis de ${rev.author_name}`)) return
                      run(r.id, () => adminDeleteReview(rev.id), 'Avis supprimé')
                    }}
                  />
                ))
              )}
            </>
          )}

          {tab === 'devis' && (
            <>
              <div className="results-head">
                <b>Demandes de devis reçues</b>
                <span className="small muted">Contacte le client pour ne pas perdre la demande</span>
              </div>
              {data.devis.length === 0 ? (
                <div className="empty">
                  <div className="empty__icon">📨</div>
                  <b>Aucune demande de devis</b>
                  <p className="small">Les demandes envoyées depuis les fiches apparaîtront ici.</p>
                </div>
              ) : (
                data.devis.map((d) => <DevisRow key={d.id} devis={d} />)
              )}
            </>
          )}
        </>
      )}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

export default function Admin() {
  const toast = useToast()
  const [booting, setBooting] = useState(!ADMIN_LOCAL_ONLY)
  const [session, setSession] = useState(null)
  const [isAdmin, setIsAdmin] = useState(ADMIN_LOCAL_ONLY)
  const [authError, setAuthError] = useState(null)

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [signing, setSigning] = useState(false)

  useEffect(() => {
    if (ADMIN_LOCAL_ONLY) return
    let alive = true
    checkAdmin().then((res) => {
      if (!alive) return
      setSession(res.session)
      setIsAdmin(res.admin)
      setAuthError(res.error)
      setBooting(false)
    })
    return () => {
      alive = false
    }
  }, [])

  const handleLogin = async (e) => {
    e.preventDefault()
    setSigning(true)
    try {
      await signInAdmin(email, password)
      const res = await checkAdmin()
      setSession(res.session)
      setIsAdmin(res.admin)
      setAuthError(res.error)
      if (res.error) {
        // Ex. : la table `admins` n'a pas encore été créée → on montre la vraie cause.
        toast.error(res.error)
      } else if (res.admin) {
        toast.success('Bienvenue dans ton espace 👋')
      } else {
        toast.error("Ce compte n'est pas administrateur.")
      }
    } catch (err) {
      toast.error(err.message)
    } finally {
      setSigning(false)
    }
  }

  const handleSignOut = async () => {
    await signOutAdmin()
    setSession(null)
    setIsAdmin(false)
    toast.push('Déconnecté.')
  }

  if (booting) {
    return (
      <div className="container">
        <div className="spinner" />
      </div>
    )
  }

  if (!isAdmin) {
    // Utilisateur connecté mais pas dans la table `admins`.
    if (session) {
      return (
        <div className="container" style={{ paddingTop: 24, maxWidth: 520 }}>
          <h1 className="section-title-lg" style={{ marginTop: 6 }}>
            🚫 Accès refusé
          </h1>
          <div className="toast-note" style={{ marginBottom: 14 }}>
            Le compte <b>{session.user?.email}</b> est bien connecté, mais il n'est pas administrateur.
          </div>
          <div className="panel">
            <p className="small" style={{ marginTop: 0 }}>
              Pour l'autoriser, exécute cette requête dans Supabase → SQL Editor :
            </p>
            <pre className="code-block">{`insert into public.admins (user_id, email)
select id, email from auth.users
where email = '${session.user?.email}'
on conflict (user_id) do nothing;`}</pre>
          </div>
          <button className="btn btn--outline" style={{ marginTop: 14 }} onClick={handleSignOut}>
            Se déconnecter
          </button>
        </div>
      )
    }

    return (
      <LoginScreen
        email={email}
        setEmail={setEmail}
        password={password}
        setPassword={setPassword}
        onSubmit={handleLogin}
        signing={signing}
        authError={authError}
      />
    )
  }

  return <Dashboard session={session} onSignOut={handleSignOut} />
}
