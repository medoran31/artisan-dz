import { useState } from 'react'
import { useToast } from './Toast'
import { METIERS } from '../lib/constants'
import { ALGER_COMMUNES } from '../lib/data'

const UNITS = ['forfait', 'm²', 'heure', 'ml']
const emptyService = () => ({ label: '', price_min: '', price_max: '', unit: 'forfait' })

/**
 * Formulaire de fiche artisan, partagé par deux écrans :
 *  - la page publique « Ajouter un artisan »            (admin = false)
 *  - l'espace d'administration, pour saisir au guichet  (admin = true)
 *
 * Le parent gère l'enregistrement (`onSubmit`) et l'état `busy` : le formulaire
 * ne fait que collecter et valider les champs.
 */
export default function ArtisanForm({ admin = false, busy = false, onSubmit }) {
  const toast = useToast()

  const [form, setForm] = useState({
    full_name: '',
    metier: 'plombier',
    phone: '',
    whatsapp: '',
    commune: 'Bab Ezzouar',
    quartiers: '',
    years_experience: '',
    bio: '',
  })
  const [verified, setVerified] = useState(true)
  const [services, setServices] = useState([emptyService(), emptyService()])

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))

  const setService = (i, k) => (e) =>
    setServices((list) => list.map((s, idx) => (idx === i ? { ...s, [k]: e.target.value } : s)))

  function handleSubmit(e) {
    e.preventDefault()
    if (!form.full_name.trim()) return toast.error('Le nom est obligatoire.')
    if (!form.phone.trim()) return toast.error('Le numéro de téléphone est obligatoire.')
    if (!form.commune) return toast.error('Choisissez une commune.')
    onSubmit({
      ...form,
      verified,
      services: services.filter((s) => s.label.trim()),
    })
  }

  return (
    <form className="panel" onSubmit={handleSubmit}>
      <div className="panel__title">👤 {admin ? "Informations de l'artisan" : 'Vos informations'}</div>

      <div className="field">
        <label htmlFor="a-name">Nom et prénom *</label>
        <input
          id="a-name"
          value={form.full_name}
          onChange={set('full_name')}
          placeholder="ex : Karim Benali"
        />
      </div>

      <div className="field-row">
        <div className="field">
          <label htmlFor="a-metier">Métier *</label>
          <select id="a-metier" value={form.metier} onChange={set('metier')}>
            {METIERS.map((m) => (
              <option key={m.id} value={m.id}>
                {m.emoji} {m.label}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="a-exp">Années d'expérience</label>
          <input
            id="a-exp"
            type="number"
            min="0"
            value={form.years_experience}
            onChange={set('years_experience')}
            placeholder="ex : 8"
          />
        </div>
      </div>

      <div className="field-row">
        <div className="field">
          <label htmlFor="a-phone">Téléphone *</label>
          <input
            id="a-phone"
            inputMode="tel"
            value={form.phone}
            onChange={set('phone')}
            placeholder="0550 00 00 00"
          />
        </div>
        <div className="field">
          <label htmlFor="a-wa">WhatsApp</label>
          <input
            id="a-wa"
            inputMode="tel"
            value={form.whatsapp}
            onChange={set('whatsapp')}
            placeholder="idem téléphone"
          />
        </div>
      </div>

      <div className="field">
        <label htmlFor="a-commune">Commune *</label>
        <select id="a-commune" value={form.commune} onChange={set('commune')}>
          {ALGER_COMMUNES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>

      <div className="field">
        <label htmlFor="a-quartiers">Quartiers / zones desservies</label>
        <input
          id="a-quartiers"
          value={form.quartiers}
          onChange={set('quartiers')}
          placeholder="ex : Kouba, Birkhadem, Dely Ibrahim"
        />
      </div>

      <div className="field">
        <label htmlFor="a-bio">
          {admin ? 'Présentation (recopier ce que dit l\'artisan)' : 'Présentation'}
        </label>
        <textarea
          id="a-bio"
          value={form.bio}
          onChange={set('bio')}
          placeholder="Décrivez votre spécialité, vos garanties, vos horaires..."
        />
      </div>

      <div className="panel__title" style={{ marginTop: 22 }}>
        💰 {admin ? 'Prestations et tarifs' : 'Vos tarifs indicatifs'}
      </div>
      <p className="field__hint" style={{ marginTop: -6, marginBottom: 12 }}>
        {admin
          ? 'Deux ou trois prestations courantes suffisent. Demande-lui ses fourchettes de prix.'
          : 'Indiquez des fourchettes. Elles aident les clients à vous choisir.'}
      </p>

      {services.map((s, i) => (
        <div className="field-row" key={i} style={{ gridTemplateColumns: '2fr 1fr 1fr 1fr' }}>
          <div className="field" style={{ marginBottom: 10 }}>
            <input
              value={s.label}
              onChange={setService(i, 'label')}
              placeholder={i === 0 ? 'ex : Recherche de fuite' : 'Prestation'}
              aria-label={`Prestation ${i + 1}`}
            />
          </div>
          <div className="field" style={{ marginBottom: 10 }}>
            <input
              type="number"
              min="0"
              value={s.price_min}
              onChange={setService(i, 'price_min')}
              placeholder="Min (DA)"
              aria-label={`Prix min ${i + 1}`}
            />
          </div>
          <div className="field" style={{ marginBottom: 10 }}>
            <input
              type="number"
              min="0"
              value={s.price_max}
              onChange={setService(i, 'price_max')}
              placeholder="Max (DA)"
              aria-label={`Prix max ${i + 1}`}
            />
          </div>
          <div className="field" style={{ marginBottom: 10 }}>
            <select value={s.unit} onChange={setService(i, 'unit')} aria-label={`Unité ${i + 1}`}>
              {UNITS.map((u) => (
                <option key={u} value={u}>
                  {u}
                </option>
              ))}
            </select>
          </div>
        </div>
      ))}

      <button
        type="button"
        className="btn btn--outline"
        onClick={() => setServices((l) => [...l, emptyService()])}
      >
        + Ajouter une prestation
      </button>

      {admin && (
        <label className="checkbox checkbox--block">
          <input
            type="checkbox"
            checked={verified}
            onChange={(e) => setVerified(e.target.checked)}
          />
          <span>
            <b>Badge ✅ Vérifié immédiatement</b>
            <span className="small muted" style={{ display: 'block' }}>
              À cocher si tu as vu la pièce d'identité et testé le numéro. Sinon, la fiche part
              dans « À vérifier ».
            </span>
          </span>
        </label>
      )}

      <div style={{ marginTop: 22 }}>
        <button className="btn btn--primary btn--lg btn--block" disabled={busy} type="submit">
          {busy
            ? 'Enregistrement…'
            : admin
              ? 'Enregistrer la fiche'
              : 'Créer ma fiche gratuitement'}
        </button>
      </div>

      <p className="field__hint" style={{ textAlign: 'center', marginTop: 10 }}>
        {admin
          ? "La fiche est enregistrée dans ton annuaire dès la validation."
          : "En créant votre fiche, vous acceptez d'être contacté par des clients de votre zone."}
      </p>
    </form>
  )
}
