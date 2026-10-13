import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import ArtisanForm from '../components/ArtisanForm'
import { useToast } from '../components/Toast'
import { DATA_MODE, createArtisan, resetDemoData } from '../lib/data'

export default function AddArtisan() {
  const navigate = useNavigate()
  const toast = useToast()
  const [busy, setBusy] = useState(false)

  async function submit(payload) {
    setBusy(true)
    try {
      const created = await createArtisan(payload)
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

      <ArtisanForm busy={busy} onSubmit={submit} />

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
