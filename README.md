# 🛠️ Artisans DZ

> Annuaire d'artisans **vérifiés** en Algérie — plombier, électricien, peintre, maçon — avec
> **avis clients**, **tarifs indicatifs** et **contact direct (Appel / WhatsApp)**.

Application **PWA** (installable sur Android et iPhone), construite avec React + Vite.
Fonctionne **immédiatement en mode démo** (données locales), puis bascule sur **Supabase** quand tu veux.
**Coût : 0 DA / mois.**

---

## ✨ Fonctionnalités

| Écran | Ce qu'on peut faire |
|---|---|
| **Accueil** | Rechercher par besoin + commune, parcourir les 4 métiers, voir les mieux notés, statistiques |
| **Recherche** | Filtres métier / commune / note minimale / vérifié uniquement, tri (note, nb d'avis, prix, nouveauté), lien partageable |
| **Fiche artisan** | Note, avis détaillés, tarifs indicatifs par prestation, **prix moyen réellement payé**, boutons Appeler + WhatsApp |
| **Laisser un avis** | Note 1–5, prestation, **prix payé**, commentaire |
| **Demander un devis** | Formulaire transmis à l'artisan |
| **Créer sa fiche** | Formulaire artisan avec tarifs + badge « En vérification » |
| **Espace admin** | Vérifier / refuser un artisan, **ajouter une fiche sur le terrain**, **importer des annonces en masse**, modérer les avis, consulter les demandes de devis (protégé par un compte Supabase Auth) |

**Tarifs indicatifs** : affichés par prestation (ex. *recherche de fuite 2 500 – 4 500 DA*) et enrichis
par les **prix réellement déclarés dans les avis** — c'est ce qui crée la confiance.

---

## 🚀 Démarrage (2 minutes)

```bash
cd artisan-dz
npm install
npm run dev
```

Ouvre l'adresse affichée (http://localhost:5173). L'app démarre en **mode démo** avec 12 artisans
fictifs d'Oran, 44 prestations et 41 avis.

> Le numéro affiché en haut confirme : 🧪 *Mode démo* ou 🟢 *Connecté à Supabase*.

### Build de production

```bash
npm run build     # génère dist/
npm run preview   # teste le build sur http://localhost:4173
```

---

## 🔌 Brancher Supabase (gratuit, ~5 min)

1. Crée un projet sur **[supabase.com](https://supabase.com)** (plan Free : 500 Mo de base, 1 Go de
   fichiers, 50 000 utilisateurs — largement suffisant pour démarrer).
2. Dans **SQL Editor**, exécute dans l'ordre :
   - `supabase/schema.sql` (tables + vue + sécurité)
   - `supabase/admin.sql` (espace d'administration)
   - `supabase/seed.sql` (les 12 artisans de démo, à sauter si tu veux une base vide)

   *(ou plus simple : `supabase/setup.sql` seul, qui contient les trois)*

   > **Base déjà installée avant le 13/10/2026 ?** Exécute une fois `supabase/security.sql`
   > (une ligne) : sans ça, Supabase signale la vue `artisans_with_ratings` en rouge
   > « unrestricted », car une vue contourne la RLS par défaut.
3. Dans **Project Settings → API**, copie `Project URL` et la clé `anon public`.
4. À la racine du projet, crée un fichier `.env` :

   ```env
   VITE_SUPABASE_URL=https://xxxxxxxx.supabase.co
   VITE_SUPABASE_ANON_KEY=eyJhbGciOi...
   ```

5. Relance `npm run dev`. Le bandeau passe au vert 🟢 : les données sont en ligne et partagées.

> Les données de démo sont régénérables dans `supabase/seed.sql` via `node scripts/gen-seed-sql.mjs`
> (source unique : `src/lib/seed.js`).
>
> 💡 Pour prévisualiser le **mode démo** alors que `.env` est rempli : `npm run dev:demo`
> (utilise `.env.demo`, qui vide volontairement les identifiants Supabase).

---

## 🔐 Espace d'administration

Adresse : **`/#/admin`** (lien discret « Espace admin » dans le pied de page).

| Onglet | Actions |
|---|---|
| **⏳ À vérifier** | ✅ Vérifier · ↩ Retirer le badge · 🗑 Supprimer la fiche · 💬 WhatsApp à l'artisan |
| **✅ Vérifiés** | Revoir les fiches validées |
| **💬 Avis** | ✅ Publier · 🙈 Masquer · 🗑 Supprimer (filtres *publiés / en attente / masqués*) |
| **📨 Demandes** | Demandes de devis reçues + **Répondre sur WhatsApp** |
| **📥 Import rapide** | Coller une liste d'annonces (une par ligne) → crée les fiches **non vérifiées** avec leur source |

> **Import rapide** : les fiches importées n'ont **jamais** le badge ✅, portent la mention
> « 📄 Non vérifiée » + leur `source`, et sont supprimables en un clic. Voir `IMPORT-ANNONCES.md`.

**Sécurité (pourquoi c'est fiable) :**

- Accès protégé par **Supabase Auth** (email + mot de passe), pas par un simple mot de passe en dur.
- L'appartenance à l'administration est la table `public.admins` (RLS : chacun ne lit que sa ligne).
- Les règles RLS autorisent `update`/`delete` sur `artisans`, `reviews`, `services` et la lecture de
  `devis_requests` **uniquement** si `is_admin()` est vrai.
- Le badge `verified` reste forcé à `false` à l'insertion publique : impossible de s'auto-vérifier.

**Mise en place** (≈ 5 min, détaillée en partie D de `MISE-EN-LIGNE.md`) :

1. Exécuter `supabase/admin.sql` (inclus dans `setup.sql`).
2. Supabase → **Authentication → Users → Add user** (cocher **Auto Confirm User**).
3. SQL Editor :
   ```sql
   insert into public.admins (user_id, email)
   select id, email from auth.users where email = 'ton-email@exemple.com'
   on conflict (user_id) do nothing;
   ```

---

## ☁️ Déploiement gratuit

Le build est un site statique (`dist/`). Au choix :

- **Vercel** — `vercel` (le `vercel.json` gère les routes SPA). Domaine `*.vercel.app` gratuit.
- **Netlify** — glisse-dépose `dist/` (le fichier `public/_redirects` gère les routes).
- **Cloudflare Pages** — build `npm run build`, dossier `dist`.

Le PWA est installable : sur Android via « Ajouter à l'écran d'accueil », sur iPhone via
Partager → « Sur l'écran d'accueil ». **Pas besoin du Play Store** (payant).

---

## 🧱 Structure du projet

```
artisan-dz/
├── src/
│   ├── lib/
│   │   ├── data.js        # couche de données (bascule démo <-> Supabase)
│   │   ├── supabase.js    # client Supabase (optionnel)
│   │   ├── seed.js        # 12 artisans fictifs d'Oran (source unique)
│   │   ├── constants.js   # ville (CITY/COMMUNES), métiers, couleurs
│   │   └── format.js      # prix (DA), dates, WhatsApp, initiales
│   ├── components/        # Header, ArtisanCard, Stars, Badges, Toasts…
│   │                       # + ArtisanForm (formulaire partagé public / admin)
│   ├── pages/             # Home, Search, ArtisanDetail, AddArtisan, Admin
│   └── index.css          # design system (mobile first)
├── scripts/
│   ├── gen-icons.mjs      # icônes PWA générées sans dépendance
│   ├── gen-seed-sql.mjs   # seed.js -> supabase/seed.sql
│   └── gen-setup-sql.mjs  # schema + admin + seed -> supabase/setup.sql
└── supabase/
    ├── schema.sql         # tables, vue, RLS
    ├── admin.sql          # administrateurs, politique is_admin(), RLS admin
    ├── security.sql       # correctif : vues en security_invoker (bases déjà installées)
    ├── ajouter-source.sql # migration : colonne `source` (bases déjà installées)
    ├── reinitialiser.sql  # remise à zéro des données (changer de ville)
    ├── setup.sql          # INSTALLATION COMPLETE (généré, un seul copier-coller)
    └── seed.sql           # jeu de données de démonstration
```

**Bascule automatique** : `src/lib/data.js` expose une API unique (`getArtisans`, `getArtisan`,
`createArtisan`, `addReview`, `createDevis`, plus les fonctions d'admin `checkAdmin`,
`adminLoadAll`, `adminSetVerified`, `adminSetReviewStatus`…). Si `.env` est renseigné → Supabase,
sinon → localStorage. Aucun composant à modifier.

---

## 📚 Documentation

| Fichier | À quoi ça sert |
|---|---|
| `README.md` | vue d'ensemble, installation, structure, sécurité |
| `MISE-EN-LIGNE.md` | mettre en ligne (GitHub + Vercel) et créer le compte administrateur |
| `PROSPECTION.md` | **kit terrain** : messages WhatsApp, script d'approche, réponses aux objections, checklist d'inscription |
| `IMPORT-ANNONCES.md` | **import d'annonces publiques** : méthode, format de la liste, règles à respecter, transformation en fiches vérifiées |

---

## 💰 Pistes de monétisation

1. **Boost** — l'artisan paie pour apparaître en tête de sa catégorie/commune.
2. **Abonnement Premium** — badge, statistiques, plus de photos, réponses aux avis.
3. **Commission sur devis** qualifiés.
4. **Partenariats** — magasins de matériaux, assurances habitation.

---

## ⚠️ À durcir avant un vrai lancement

- **Vérification réelle** : pièce d'identité + 2 références ; le badge ✅ ne peut être donné que
  depuis l'**espace admin** (jamais depuis le formulaire public). ✔️ déjà en place.
- **Modération des avis** : les avis publics arrivent en `published`. Pour les modérer *avant*
  publication, passer l'insertion à `status = 'pending'` et les publier depuis l'espace admin.
- **Anti-spam** : limitation de débit + captcha sur les formulaires publics (artisans, avis, devis).
- **RGPD / vie privée** : politique de confidentialité et consentement pour les numéros de téléphone.

---

## 🗺️ Suite possible

- Carte des artisans (Leaflet + OpenStreetMap, gratuit) et tri « près de moi ».
- Comptes artisans (Supabase Auth) pour gérer leur fiche et répondre aux avis.
- Notifications push (OneSignal) pour prévenir l'artisan d'une nouvelle demande.
- Version arabe / darija (i18n + RTL).
- Upload de photos du chantier dans les avis (Supabase Storage).

---

*Projet de démonstration — les artisans, avis et numéros fournis sont fictifs.*
