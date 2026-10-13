import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import Avatar from '../components/Avatar'
import { Stars, StarsInput } from '../components/StarRating'
import { MetierBadge, VerifiedBadge } from '../components/Badge'
import { useToast } from '../components/Toast'
import { metierInfo, CONTACT_PHONE } from '../lib/constants'
import { formatDA, formatDate, formatRange, timeAgo, toWhatsapp } from '../lib/format'
import { addReview, createDevis, getArtisan } from '../lib/data'

// Lien WhatsApp vers l'administrateur (uniquement si un numéro est configuré
// dans src/lib/constants.js -> CONTACT_PHONE).
function contactWhatsapp(text = '') {
  if (!CONTACT_PHONE) return null
  const digits = String(CONTACT_PHONE).replace(/\D/g, '')
  if (!digits) return null
  const intl = digits.startsWith('0') ? `213${digits.slice(1)}` : digits
  return `https://wa.me/${intl}${text ? `?text=${encodeURIComponent(text)}` : ''}`
}

export default function ArtisanDetail() {
  const { id } = useParams()

  const [artisan, setArtisan] = useState(null)
  const [loading, setLoading] = useState(true)
  const [showReviewForm, setShowReviewForm] = useState(false)
  const [error, setError] = useState(null)

  const load = () =>
    getArtisan(id)
      .then(setArtisan)
      .catch((e) => setError(e?.message || 'Connexion aux données impossible'))
      .finally(() => setLoading(false))

  useEffect(() => {
    let alive = true
    setLoading(true)
    getArtisan(id)
      .then((a) => {
        if (!alive) return
        setArtisan(a)
        setError(null)
      })
      .catch((e) => alive && setError(e?.message || 'Connexion aux données impossible'))
      .finally(() => alive && setLoading(false))
    return () => {
      alive = false
    }
  }, [id])

  if (loading) return <div className="spinner" />

  if (error) {
    return (
      <div className="container">
        <div className="empty">
          <div className="empty__icon">⚠️</div>
          <b>Impossible de charger cette fiche</b>
          <p className="small">{error}</p>
          <Link className="btn btn--primary" to="/">
            Retour à l'accueil
          </Link>
        </div>
      </div>
    )
  }

  if (!artisan) {
    return (
      <div className="container">
        <div className="empty">
          <div className="empty__icon">🤷</div>
          <b>Artisan introuvable</b>
          <p className="small">Ce profil n'existe pas ou a été retiré.</p>
          <Link className="btn btn--primary" to="/recherche">
            Retour à la recherche
          </Link>
        </div>
      </div>
    )
  }

  const info = metierInfo(artisan.metier)
  const waNumber = toWhatsapp(artisan.whatsapp || artisan.phone)
  const waText = encodeURIComponent(
    `Bonjour ${artisan.full_name}, je vous contacte via Artisans DZ. J'ai besoin d'un ${info.label.toLowerCase()} à ${artisan.commune}. Êtes-vous disponible ?`,
  )
  const paidReviews = artisan.reviews.filter((r) => r.price_paid > 0)
  const avgPaid = paidReviews.length
    ? Math.round(paidReviews.reduce((s, r) => s + Number(r.price_paid), 0) / paidReviews.length)
    : null

  return (
    <div className="container" style={{ paddingTop: 12 }}>
      <Link to="/recherche" className="back-link">
        ← Retour aux résultats
      </Link>

      {/* --- En-tête de la fiche --- */}
      <div className="panel">
        <div className="detail-hero">
          <Avatar
            name={artisan.full_name}
            metier={artisan.metier}
            src={artisan.photo_url}
            size="lg"
          />
          <div style={{ flex: 1, minWidth: 220 }}>
            <div className="detail-name">
              {artisan.full_name}
              <VerifiedBadge verified={artisan.verified} source={artisan.source} />
            </div>
            <div className="detail-sub">
              <MetierBadge metier={artisan.metier} />{' '}
              {artisan.years_experience ? `· ${artisan.years_experience} ans d'expérience ` : ''}
              · 📍 {artisan.commune} ({artisan.wilaya})
            </div>
            <div style={{ marginTop: 8 }}>
              <Stars value={artisan.rating_avg || 0} count={artisan.rating_count || 0} />
            </div>
          </div>
        </div>

        {artisan.bio && <p style={{ marginTop: 14, color: '#333d4c' }}>{artisan.bio}</p>}

        {!artisan.verified && artisan.source && (
          <p className="small muted" style={{ marginTop: 12, lineHeight: 1.6 }}>
            📄 Cette fiche provient d'une source publique (<b>{artisan.source}</b>) et n'a pas
            encore été confirmée par l'artisan.{' '}
            {(() => {
              const claim = contactWhatsapp(
                `Bonjour, je souhaite corriger ou supprimer la fiche « ${artisan.full_name} » (${artisan.commune}).`,
              )
              return claim ? (
                <a href={claim} target="_blank" rel="noopener noreferrer">
                  Vous êtes cet artisan ? Demandez la correction ou la suppression.
                </a>
              ) : (
                <span>Vous êtes cet artisan ? Contactez-nous pour la corriger ou la supprimer.</span>
              )
            })()}
          </p>
        )}

        <div className="detail-actions">
          <a className="btn btn--primary" href={`tel:${String(artisan.phone).replace(/\s/g, '')}`}>
            📞 Appeler
          </a>
          <a
            className="btn btn--whatsapp"
            href={`https://wa.me/${waNumber}?text=${waText}`}
            target="_blank"
            rel="noopener noreferrer"
          >
            💬 WhatsApp
          </a>
          <a className="btn btn--outline" href="#devis">
            📝 Demander un devis
          </a>
        </div>

        <div style={{ marginTop: 16 }}>
          <div className="kv">
            <span>Téléphone</span>
            <b>{artisan.phone}</b>
          </div>
          <div className="kv">
            <span>Zone couverte</span>
            <b>{artisan.quartiers || artisan.commune}</b>
          </div>
          <div className="kv">
            <span>Fiche créée</span>
            <b>{formatDate(artisan.created_at)}</b>
          </div>
        </div>
      </div>

      {/* --- Tarifs indicatifs --- */}
      <div className="panel">
        <div className="panel__title">
          💰 Tarifs indicatifs <span className="badge badge--new">À titre indicatif</span>
        </div>
        {artisan.services.length === 0 ? (
          <p className="muted small">Aucun tarif renseigné — demandez un devis directement.</p>
        ) : (
          <>
            <div>
              {artisan.services.map((s) => (
                <div className="price-row" key={s.id}>
                  <div>
                    <span className="price-row__label">{s.label}</span>
                  </div>
                  <div>
                    <span className="price-row__value">
                      {formatRange(s.price_min, s.price_max, s.unit)}
                    </span>
                    {s.unit && s.unit !== 'forfait' && (
                      <span className="price-row__unit">tarif par {s.unit}</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
            {avgPaid && (
              <div className="toast-note" style={{ marginTop: 14 }}>
                ℹ️ Prix moyen réellement payé par les clients de cette fiche : <b>{formatDA(avgPaid)}</b>{' '}
                ({paidReviews.length} avis).
              </div>
            )}
          </>
        )}
        <p className="muted small" style={{ marginTop: 12, marginBottom: 0 }}>
          Les tarifs peuvent varier selon l'état des lieux et les matériaux. Demandez toujours un devis
          avant les travaux.
        </p>
      </div>

      {/* --- Avis --- */}
      <div className="panel">
        <div className="panel__title" style={{ justifyContent: 'space-between' }}>
          <span>⭐ Avis des clients ({artisan.rating_count})</span>
          <button
            className="btn btn--outline"
            onClick={() => setShowReviewForm((v) => !v)}
            type="button"
          >
            {showReviewForm ? 'Annuler' : '+ Laisser un avis'}
          </button>
        </div>

        {showReviewForm && (
          <ReviewForm
            artisan={artisan}
            onDone={async () => {
              setShowReviewForm(false)
              await load()
            }}
          />
        )}

        {artisan.reviews.length === 0 && !showReviewForm && (
          <p className="muted small">
            Aucun avis pour le moment. Soyez le premier à donner votre expérience.
          </p>
        )}

        <div>
          {artisan.reviews.map((r) => (
            <div className="review" key={r.id}>
              <div className="review__head">
                <Avatar name={r.author_name} metier={artisan.metier} size="sm" />
                <div>
                  <div className="review__author">{r.author_name}</div>
                  <div className="review__date">
                    {timeAgo(r.created_at)} · {new Date(r.created_at).toLocaleDateString('fr-DZ')}
                  </div>
                </div>
                <div style={{ marginLeft: 'auto' }}>
                  <Stars value={r.rating} />
                </div>
              </div>
              {r.comment && <p className="review__body">{r.comment}</p>}
              {(r.service_label || r.price_paid) && (
                <span className="review__tag">
                  {r.service_label}
                  {r.service_label && r.price_paid ? ' · ' : ''}
                  {r.price_paid ? `payé ${formatDA(r.price_paid)}` : ''}
                </span>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* --- Demande de devis --- */}
      <div className="panel" id="devis">
        <div className="panel__title">📝 Demander un devis gratuit</div>
        <DevisForm artisan={artisan} />
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */

function ReviewForm({ artisan, onDone }) {
  const toast = useToast()
  const [rating, setRating] = useState(5)
  const [author, setAuthor] = useState('')
  const [service, setService] = useState(artisan.services[0]?.label || '')
  const [price, setPrice] = useState('')
  const [comment, setComment] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(e) {
    e.preventDefault()
    if (!author.trim()) return toast.error('Indiquez votre prénom ou initiales.')
    if (!comment.trim() && rating < 4) return toast.error('Expliquez la raison de votre note.')
    setBusy(true)
    try {
      await addReview(artisan.id, {
        author_name: author.trim(),
        rating,
        comment: comment.trim(),
        service_label: service,
        price_paid: price,
      })
      toast.success('Merci ! Votre avis est publié.')
      onDone()
    } catch (err) {
      toast.error("Impossible d'enregistrer l'avis.")
    } finally {
      setBusy(false)
    }
  }

  return (
    <form
      onSubmit={submit}
      style={{ border: '1px solid var(--line)', borderRadius: 12, padding: 14, marginBottom: 16 }}
    >
      <div className="field">
        <label>Votre note</label>
        <StarsInput value={rating} onChange={setRating} />
      </div>
      <div className="field">
        <label htmlFor="rv-author">Votre nom (ou initiales)</label>
        <input
          id="rv-author"
          value={author}
          onChange={(e) => setAuthor(e.target.value)}
          placeholder="ex : Nadia B."
        />
      </div>
      <div className="field-row">
        <div className="field">
          <label htmlFor="rv-service">Prestation concernée</label>
          <select id="rv-service" value={service} onChange={(e) => setService(e.target.value)}>
            <option value="">—</option>
            {artisan.services.map((s) => (
              <option key={s.id} value={s.label}>
                {s.label}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="rv-price">Prix réellement payé (DA)</label>
          <input
            id="rv-price"
            type="number"
            min="0"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            placeholder="ex : 3500"
          />
        </div>
      </div>
      <div className="field">
        <label htmlFor="rv-comment">Votre commentaire</label>
        <textarea
          id="rv-comment"
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          placeholder="Travail réalisé, ponctualité, prix, qualité..."
        />
      </div>
      <button className="btn btn--primary" disabled={busy} type="submit">
        {busy ? 'Envoi…' : "Publier l'avis"}
      </button>
      <p className="field__hint">
        Les avis sont modérés. Indiquez le prix payé : ça aide toute la communauté.
      </p>
    </form>
  )
}

function DevisForm({ artisan }) {
  const toast = useToast()
  const [form, setForm] = useState({ client_name: '', phone: '', commune: '', description: '' })
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState(false)

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))

  async function submit(e) {
    e.preventDefault()
    if (!form.client_name.trim() || !form.phone.trim() || !form.description.trim()) {
      return toast.error('Nom, téléphone et description sont obligatoires.')
    }
    setBusy(true)
    try {
      await createDevis({ ...form, artisan_id: artisan.id })
      setDone(true)
      toast.success('Demande envoyée ! L\'artisan vous contactera.')
    } catch {
      toast.error("Impossible d'envoyer la demande.")
    } finally {
      setBusy(false)
    }
  }

  if (done) {
    return (
      <div className="toast-note">
        ✅ Votre demande a bien été transmise à {artisan.full_name}. Il vous contactera au numéro
        indiqué. Vous pouvez aussi l'appeler directement.
      </div>
    )
  }

  return (
    <form onSubmit={submit}>
      <div className="field-row">
        <div className="field">
          <label htmlFor="dv-name">Votre nom *</label>
          <input id="dv-name" value={form.client_name} onChange={set('client_name')} />
        </div>
        <div className="field">
          <label htmlFor="dv-phone">Téléphone *</label>
          <input id="dv-phone" inputMode="tel" value={form.phone} onChange={set('phone')} placeholder="05xx xx xx xx" />
        </div>
      </div>
      <div className="field">
        <label htmlFor="dv-commune">Votre commune</label>
        <input id="dv-commune" value={form.commune} onChange={set('commune')} placeholder="ex : Bir El Djir" />
      </div>
      <div className="field">
        <label htmlFor="dv-desc">Décrivez le travail à réaliser *</label>
        <textarea
          id="dv-desc"
          value={form.description}
          onChange={set('description')}
          placeholder="ex : fuite sous l'évier de la cuisine, besoin d'un passage cette semaine."
        />
      </div>
      <button className="btn btn--primary btn--lg" disabled={busy} type="submit">
        {busy ? 'Envoi…' : 'Envoyer ma demande'}
      </button>
      <p className="field__hint">Gratuit et sans engagement. Au moins 3 devis recommandés.</p>
    </form>
  )
}
