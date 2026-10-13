# 🚀 Mettre Artisans DZ en ligne — guide pas à pas

**Durée : ~30 minutes. Coût : 0 DA.**
À la fin, tu auras un **lien public** que tu peux envoyer par WhatsApp et installer sur un téléphone.

> Fais les parties **A → B → C** dans l'ordre. Ne saute pas la B : c'est là qu'on vérifie que tout
> est bien branché avant de publier.

---

## ✅ Vue d'ensemble

| Partie | Ce qu'on fait | Durée |
|---|---|---|
| **A** | Créer la base de données Supabase (gratuite) | ~10 min |
| **B** | Tester en local que la connexion fonctionne | ~5 min |
| **C** | Publier l'app sur Internet | ~10 min |
| **D** | Créer ton compte **administrateur** (vérifier les artisans, modérer les avis) | ~5 min |
| **E** | Installer sur ton téléphone + partager | ~5 min |

---

## 🅰️ Partie A — Créer la base de données Supabase

### A.1 — Créer le compte
1. Va sur **https://supabase.com** → **Start your project**
2. Inscris-toi (GitHub, ou e-mail + mot de passe)

### A.2 — Créer le projet
1. Clique sur **New project**
2. Remplis :
   - **Name** : `artisans-dz`
   - **Database Password** : clique sur *Generate a password* et **copie-le quelque part** (tu n'en
     auras probablement pas besoin, mais garde-le)
   - **Region** : choisis **Europe West (Paris)** ou **Central EU (Frankfurt)** — le plus proche de
     l'Algérie, donc le plus rapide
3. Clique sur **Create new project** et attends ~2 minutes (la base se prépare)

### A.3 — Installer les tables et les données de démo ⭐ (l'étape clé)

1. Dans le menu de gauche, clique sur **SQL Editor**
2. Clique sur **+ New query**
3. Ouvre le fichier **`supabase/setup.sql`** de ton projet, **copie TOUT** son contenu
4. **Colle** dans l'éditeur Supabase
5. Clique sur **Run** (ou `Ctrl + Entrée`)

**Résultat attendu :** `Success. No rows returned`

C'est fini : les tables, la sécurité, **l'espace d'administration** et les **12 artisans de démo
d'Oran** sont installés.

> 💡 `setup.sql` = le schéma (tables, vue, sécurité) **+** l'espace admin **+** les données de démo.
> C'est un seul copier-coller exprès. Si tu préfères une base **vide** (sans les artisans fictifs),
> exécute `supabase/schema.sql` **puis** `supabase/admin.sql`.

### A.4 — Récupérer les 2 clés
1. Menu de gauche → **Project Settings** (roue dentée en bas) → **API**
2. Copie ces deux valeurs :

| Nom dans Supabase | Nom à utiliser dans le projet |
|---|---|
| **Project URL** | `VITE_SUPABASE_URL` |
| **anon** `public` **ou** **publishable** | `VITE_SUPABASE_ANON_KEY` |

#### ⚠️ Les 2 pièges classiques (à connaître)

**Piège 1 — l'URL.** Ne copie pas l'URL du "Data API" qui finit par `/rest/v1/`.
L'URL à utiliser est celle du **projet**, sans chemin :

```
✅ https://xxxxxxxx.supabase.co
❌ https://xxxxxxxx.supabase.co/rest/v1/
```

*(Avec le suffixe, la bibliothèque envoie `/rest/v1//rest/v1/...` et tout échoue.)*

**Piège 2 — la clé.** Selon la date de création du projet, la clé publique a deux formats :

| Format | Ressemble à | À utiliser comme |
|---|---|---|
| Ancien (« anon ») | `eyJhbGciOiJIUzI1NiIs...` (très long) | `VITE_SUPABASE_ANON_KEY` |
| Nouveau (« publishable ») | `sb_publishable_xxxxxxxxxxxx` | `VITE_SUPABASE_ANON_KEY` |

Dans les deux cas, c'est la **clé publique** : elle finit par être envoyée au navigateur, elle est
protégée par les règles de sécurité (RLS) installées en A.3.

> 🔒 Ne mets **JAMAIS** dans le `.env` la clé `secret` / `service_role` (l'ancien nom) : elle donne
> tous les droits et contourne la sécurité. C'est la seule clé vraiment secrète.

---

## 🅱️ Partie B — Tester en local

### B.1 — Créer le fichier `.env`
Dans le dossier `artisan-dz/`, crée un fichier nommé exactement **`.env`** (sans extension) avec :

```env
VITE_SUPABASE_URL=https://ton-projet.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGciOi...ta-longue-cle...
```

⚠️ Remplace bien les valeurs par les tiennes. Pas de guillemets, pas d'espace autour du `=`.

### B.2 — Lancer et vérifier
```bash
npm run dev
```

**Ce que tu dois voir :**
- Le bandeau en haut de l'app passe au **vert** : 🟢 *Connecté à Supabase — données en ligne*
- La page d'accueil affiche **12 artisans**
- La recherche renvoie des résultats

**Si le bandeau reste jaune 🧪 :** le fichier `.env` n'est pas lu (mauvais nom, mauvais dossier, ou
serveur pas relancé). **Si tu vois un message d'erreur rouge :** l'URL ou la clé est incorrecte.

### B.3 — Test rapide de bout en bout
1. Ouvre une fiche artisan → laisse **un avis** de test
2. Retourne sur la fiche : l'avis apparaît, la note moyenne a bougé
3. Dans Supabase → **Table Editor** → table `reviews` : ton avis est bien là ✅

Ça prouve que la chaîne complète fonctionne.

> 🧹 Ensuite, supprime ton avis de test dans le Table Editor (`reviews`).

---

## 🅲 Partie C — Publier sur Internet

⚠️ **Important :** les valeurs du `.env` sont *intégrées* dans le code au moment du build. Donc il
faut avoir fait la **partie B** avant. Si tu changes les clés plus tard, il faut **reconstruire**.

### Option 1 — La plus simple : Netlify Drop (2 min, aucun compte technique)

```bash
npm run build
```

1. Va sur **https://app.netlify.com/drop**
2. **Glisse-dépose le dossier `artisan-dz/dist`** dans la page
3. Netlify te donne une adresse du type `https://random-name-123.netlify.app` 🎉

**Pour garder le site à long terme** (et changer le nom) : crée un compte gratuit, puis
*Claim your site* → *Site settings* → *Change site name* → par exemple `artisan-dz.netlify.app`.

> Pour **mettre à jour** le site plus tard : `npm run build` puis re-glisse le dossier `dist`.
> (Simple, mais il faut refaire l'étape à la main à chaque modification.)

### Option 2 — La plus propre : GitHub + Vercel (mises à jour automatiques)

1. Crée un dépôt **privé** sur GitHub et pousse le dossier `artisan-dz`
   (le fichier `.gitignore` protège déjà `.env` : tes clés ne partiront **pas** sur GitHub)
2. Sur **https://vercel.com** → *Add New* → *Project* → importe ton dépôt
3. Frame­work détecté : **Vite**. Laisse les réglages.
4. **Avant de déployer**, ouvre **Environment Variables** et ajoute :

| Key | Value |
|---|---|
| `VITE_SUPABASE_URL` | ton URL Supabase |
| `VITE_SUPABASE_ANON_KEY` | ta clé anon |

5. Clique sur **Deploy**

Tu obtiens `https://ton-projet.vercel.app`. Chaque `git push` redéploiera automatiquement.

> ⚠️ **Le piège n°1 de Vercel (offre gratuite)** — tes déploiements apparaissent en
> **`Blocked`** au lieu de `Ready`, et le site ne se met jamais à jour.
>
> **Pourquoi** : sur l'offre gratuite, Vercel refuse un déploiement si **l'auteur du commit**
> (l'email inscrit dans Git) n'est pas reconnu comme **toi** (le propriétaire du compte
> Vercel). Un email inventé, ou un email différent de celui de ton compte GitHub, suffit
> à tout bloquer.
>
> **Vérifier l'auteur de tes commits** :
> ```bash
> git config user.email      # doit être un email de TON compte GitHub
> ```
>
> **Corriger** (puis pousser un nouveau commit) :
> ```bash
> git config user.name "ton-utilisateur-github"
> git config user.email "ton-email-verifie@gmail.com"
> # ou, pour ne pas exposer son email :
> # git config user.email "TON-ID+ton-utilisateur@users.noreply.github.com"
> git commit --allow-empty -m "Chore: auteur git correct"
> git push
> ```
>
> **Deux autres conditions** :
> - Ton compte Vercel doit être **relié à GitHub** : Vercel → *Settings* → *Authentication*
>   → **GitHub** connecté.
> - Un dépôt **public** n'a pas cette restriction (la collaboration est libre en open source).
>
> **Solution immédiate** (sans rien corriger) : Vercel → *Deployments* → clique sur le
> déploiement bloqué → **⋯ → Redeploy**.

---

## 🅳 Partie D — Ton compte administrateur

L'app possède un **espace d'administration** (adresse `ton-lien/#/admin`, ou lien **« Espace admin »**
en bas de chaque page). Il sert à :

| Onglet | Ce que tu peux faire |
|---|---|
| **⏳ À vérifier** | ✅ donner le badge **Vérifié** à un artisan (ou le retirer) · 🗑 supprimer une fiche |
| **✅ Vérifiés** | revoir les artisans déjà validés |
| **💬 Avis** | **publier / masquer / supprimer** un avis (filtres : publiés, en attente, masqués) |
| **📨 Demandes** | voir les **demandes de devis** reçues + bouton **Répondre sur WhatsApp** |

> 🔐 **Pourquoi un compte ?** Un artisan ne peut **jamais** s'auto-vérifier (sinon le badge ne vaut
> rien). Seule une personne connectée à ton compte admin peut le faire. C'est ce qui protège ton
> annuaire des faux profils.

### D.1 — Créer le compte

1. Supabase → menu de gauche → **Authentication** → onglet **Users**
2. Bouton **Add user** → **Create new user**
3. Remplis :
   - **Email** : ton email
   - **Password** : un mot de passe solide (note-le bien)
   - ✅ **Coche « Auto Confirm User »** ⚠️ — sans ça, la connexion sera refusée
4. Clique sur **Create user**

> 💡 **Quel email choisir ? Le tien, mais lequel ?**
> L'email saisi ici est **uniquement l'identifiant pour te connecter à l'espace admin de l'app**.
> Il peut être **n'importe lequel** de tes emails (celui de ton compte Supabase, celui de ton compte
> Vercel, ou un autre) : ça n'a aucune importance… **tant que tu t'en souviens**.
>
> Règle simple :
> - **Vercel** → son email ne sert qu'à ouvrir le **tableau de bord Vercel**. Jamais pour l'app.
> - **Supabase** → son email ne sert qu'à ouvrir le **tableau de bord Supabase**. Jamais pour l'app.
> - **L'app (`/#/admin`)** → l'email tapé dans **Authentication → Users**, c'est-à-dire ici même.
>
> Si tu as un doute, cette requête (SQL Editor → New query) te dit **exactement** quel email utiliser,
> et s'il a les droits admin :
>
> ```sql
> select u.email, (a.user_id is not null) as admin
> from auth.users u
> left join public.admins a on a.user_id = u.id
> order by u.created_at desc;
> ```

### D.2 — Autoriser ce compte comme administrateur

1. Supabase → **SQL Editor** → **+ New query**
2. Si tu n'as **pas** utilisé `setup.sql` en A.3, exécute d'abord **`supabase/admin.sql`**
   (colle tout → **Run**)
3. Puis colle ceci en **remplaçant l'email par le tien**, et clique sur **Run** :

```sql
insert into public.admins (user_id, email)
select id, email from auth.users
where email = 'ton-email@exemple.com'
on conflict (user_id) do nothing;
```

**Résultat attendu :** `Success. No rows returned`

### D.3 — Se connecter et vérifier ton premier artisan

1. Ouvre **`ton-lien/#/admin`** (ou le lien « Espace admin » en bas de l'app)
2. Connecte-toi avec l'email + le mot de passe de D.1
3. Onglet **⏳ À vérifier** → ton artisan de test doit y être → clique **✅ Vérifier**
4. Retourne sur sa fiche : il porte maintenant le badge **✅ Vérifié**

> 💡 Sur ton téléphone tu restes connecté (la session est gardée dans le navigateur). Le mot de
> passe n'est jamais écrit dans le code : c'est Supabase qui vérifie ta connexion.

### D.4 — Si la connexion ne marche pas

| Message | Cause | Solution |
|---|---|---|
| « Email ou mot de passe incorrect » | compte non créé / faute de frappe | refais D.1 |
| « Ce compte n'est pas encore confirmé » | *Auto Confirm User* non coché | Authentication → Users → ouvre l'utilisateur → **Confirm email** |
| « Ce compte n'est pas administrateur » | D.2 pas exécuté (ou email différent) | refais D.2 avec **le même** email |
| « La table des administrateurs n'existe pas » | `admin.sql` pas exécuté | exécute `supabase/admin.sql` |
| Pastille rouge **« unrestricted »** sur `artisans_with_ratings` (Table Editor) | vue créée avant le correctif : une vue contourne la RLS par défaut | exécute `supabase/security.sql` |

---

## 🅴 Partie E — Téléphone & partage

### Installer l'app sur Android
1. Ouvre ton lien dans **Chrome**
2. Menu **⋮** → **Ajouter à l'écran d'accueil** → **Installer**
3. L'icône Artisans DZ apparaît comme une vraie application

### Installer sur iPhone
1. Ouvre le lien dans **Safari**
2. Bouton **Partager** → **Sur l'écran d'accueil**

### Partager
Le lien fonctionne pour tout le monde. Pour envoyer une recherche précise, l'URL contient les
filtres, par exemple :

```
https://ton-lien.netlify.app/#/recherche?metier=plombier&commune=Kouba
```

---

## 🧯 En cas de problème

| Symptôme | Cause probable | Solution |
|---|---|---|
| Bandeau jaune 🧪 alors que `.env` existe | Serveur non relancé / mauvais nom de fichier | Relance `npm run dev`, vérifie que le fichier s'appelle bien `.env` |
| « Impossible de charger les artisans » | URL ou clé `anon` erronée | Recopie-les depuis *Project Settings → API* |
| Page blanche en ligne, mais OK en local | Build fait **sans** le `.env` | Refais `npm run build` puis redéploie |
| « permission denied for table » | Le SQL de la partie A.3 n'a pas été exécuté en entier | Relance `supabase/setup.sql` complet |
| L'espace admin refuse la connexion | Compte absent ou non autorisé | Voir le tableau **D.4** |
| Le site reste bloqué sur l'ancienne version | Cache du Service Worker (PWA) | Recharge en forçant : `Ctrl + Shift + R` |

---

## 🧭 Démarrer avec une base vide (optionnel)

Quand tu es prêt à saisir tes **vrais** artisans, tu peux supprimer les données de démonstration.
Le plus simple : exécute le fichier **`supabase/reinitialiser.sql`** dans Supabase → **SQL Editor**.
(Ou colle simplement :)

```sql
delete from public.reviews;
delete from public.services;
delete from public.artisans;
```

Ensuite, utilise le formulaire **« + Ajouter »** de l'app pour créer les vraies fiches. ⚠️ Un artisan
créé via le formulaire arrive avec le statut **« ⏳ En vérification »** : pour lui donner le badge
✅ *Vérifié*, ouvre **l'espace admin** (partie D) → onglet **⏳ À vérifier** → **Vérifier** — après
avoir contrôlé au téléphone sa pièce d'identité et ses références.

---

## 🏙️ Changer de ville

Tout est piloté par **un seul fichier** : `src/lib/constants.js`.

```js
export const CITY = 'Oran'          // la ville affichée partout
export const COMMUNES = [ ... ]     // la liste déroulante des communes
```

Puis, pour les données :
1. `supabase/reinitialiser.sql` → vide la base ;
2. `supabase/seed.sql` → recharge le jeu de démonstration (ville voulue) ;
3. `src/lib/seed.js` → à adapter si tu veux changer les fiches de démo.

---

## 📥 Ajouter la colonne `source` (bases déjà installées)

Si ta base a été créée **avant** l'ajout de l'import d'annonces, exécute **une fois** :

`supabase/ajouter-source.sql` (ou colle :)

```sql
alter table public.artisans add column if not exists source text;
```

Cette colonne sert à afficher d'où vient une fiche importée (*Google Maps*, *Facebook*…).
Pour importer des annonces en masse, voir **`IMPORT-ANNONCES.md`**.

---

## 📞 Ce qu'il me faut pour vérifier avec toi

Quand tu as fini la **partie A.4**, tu peux me coller ici :

- l'**URL** du projet (`https://xxxx.supabase.co`)
- ton **lien** final (Netlify ou Vercel)

*(Uniquement l'URL et la clé `anon`. Ne me donne jamais la `service_role`, ni ton mot de passe.)*

Et si quelque chose coince à une étape, dis-moi **le numéro de l'étape** + **le message exact** :
je te débloque.
