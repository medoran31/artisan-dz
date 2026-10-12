import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useToast } from '../components/Toast'
import { METIERS } from '../lib/constants'
import { ALGER_COMMUNES, DATA_MODE, createArtisan, resetDemoData } from '../lib/data'

const UNITS = ['forfait', 'm²', 'heure', 'ml']
const emptyService = () => ({ label: '', price_min: '', price_max: '', unit: 'forfait' })

export default function AddArtisan() {
  const navigate = useNavigate()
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
  const [services, setServices] = useState([emptyService(), emptyService()])
  const [busy, setBusy] = useState(false)

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))

  const setService = (i, k) => (e) =>
    setServices((list) => list.map((s, idx) => (idx === i ? { ...s, [k]: e.target.value } : s)))

  async function submit(e) {
    e.preventDefault()
    if (!form.full_name.trim()) return toast.error('Le nom est obligatoire.')
    if (!form.phone.trim()) return toast.error('Le numéro de téléphone est obligatoire.')
    if (!form.commune) return toast.error('Choisissez une commune.')
    setBusy(true)
    try {
      const created = await createArtisan({ ...form, services: services.filter((s) => s.label.trim()) })
      toast.success('Fiche créée ! Elle sera vérifiée par notre équipe.')
      navigate(`/artisan/${created.id}`)
    } catch (err) {
      toast.error('Création impossible. Vérifiez les champs.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="container" style={{ paddingTop: 20 }}>
      <h1 className="section-title-lg" style={{ marginTop: 6 }}>
        Créer ma fiche artisan
      </h1>
      <p className="muted small" style={{ marginBottom: 18 }}>
        Gratuit. Votre fiche apparaîtra avec le badge « En vérification » jusqu'à validation de votre
        identité et de vos références.
      </p>

      <form className="panel" onSubmit={submit}>
        <div className="panel__title">👤 Vos informations</div>

        <div className="field">
          <label htmlFor="a-name">Nom et prénom *</label>
          <input id="a-name" value={form.full_name} onChange={set('full_name')} placeholder="ex : Karim Benali" />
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
            <input id="a-phone" inputMode="tel" value={form.phone} onChange={set('phone')} placeholder="0550 00 00 00" />
          </div>
          <div className="field">
            <label htmlFor="a-wa">WhatsApp</label>
            <input id="a-wa" inputMode="tel" value={form.whatsapp} onChange={set('whatsapp')} placeholder="idem téléphone" />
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
          <label htmlFor="a-bio">Présentation</label>
          <textarea
            id="a-bio"
            value={form.bio}
            onChange={set('bio')}
            placeholder="Décrivez votre spécialité, vos garanties, vos horaires..."
          />
        </div>

        <div className="panel__title" style={{ marginTop: 22 }}>
          💰 Vos tarifs indicatifs
        </div>
        <p className="field__hint" style={{ marginTop: -6, marginBottom: 12 }}>
          Indiquez des fourchettes. Elles aident les clients à vous choisir.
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

        <div style={{ marginTop: 22 }}>
          <button className="btn btn--primary btn--lg btn--block" disabled={busy} type="submit">
            {busy ? 'Création…' : 'Créer ma fiche gratuitement'}
          </button>
        </div>

        <p className="field__hint" style={{ textAlign: 'center', marginTop: 10 }}>
          En créant votre fiche, vous acceptez d'être contacté par des clients de votre zone.
        </p>
      </form>

      {DATA_MODE === 'demo' && (
        <div className="panel" style={{ marginTop: 16 }}>
          <div className="panel__title">🧪 Données de démonstration</div>
          <p className="muted small" style={{ marginTop: -4 }}>
            Les fiches que vous créez ici sont stockées dans ce navigateur. Réinitialisez pour revenir
            aux 12 artisans d'exemple.
          </p>
          <button
            type="button"
            className="btn btn--outline"
            onClick={() => {
              resetDemoData()
              toast.success('Données de démo réinitialisées.')
              setTimeout(() => window.location.reload(), 600)
            }}
          >
            ↺ Réinitialiser les données de démo
          </button>
        </div>
      )}
    </div>
  )
}
