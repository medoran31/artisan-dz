# 📥 Import d'annonces publiques — mode d'emploi

Ce guide sert à **remplir l'annuaire vite** en récupérant des artisans **réellement présents
à Oran**, sans attendre de les croiser un par un.

> ⚠️ **Lis d'abord la partie « Les 4 règles » en bas.** L'import marche très bien, mais mal
> utilisé il peut te faire perdre la confiance des artisans **et** des clients.

---

## 🎯 Ce que fait l'import

Tu colles une **liste de lignes**, et l'app crée les fiches d'un coup. Chaque fiche importée est :

| Propriété | Valeur |
|---|---|
| Badge | **jamais ✅** — toujours « 📄 Non vérifiée » |
| Source | affichée publiquement sur la fiche (ex : *Google Maps*) |
| Visibilité | normale : elle apparaît dans la recherche |
| Suppression | 1 clic dans l'admin (bouton 🗑) |

Quand tu appelles l'artisan et qu'il est d'accord, tu cliques **✅ Vérifier** : la mention
« 📄 Non vérifiée » disparaît et il devient un vrai membre de l'annuaire.

---

## 🧭 Pas à pas

### 1. Ouvre l'espace d'administration

- Va sur **`/#/admin`** (ou le lien « Espace admin »)
- Connecte-toi avec ton **email + mot de passe admin**

### 2. Clique sur **📥 Import rapide**

Le panneau s'ouvre avec 2 champs :

- **Source affichée sur les fiches** → mets d'où vient l'info (`Google Maps`, `Facebook`…)
- **Liste des artisans** → colle tes lignes

### 3. Le format (très simple)

Une ligne = un artisan. Séparateur : **`|`**, **`;`** ou **tabulation**.

```
Nom | Téléphone | Métier | Commune | Quartiers
```

- **Nom** — le nom tel qu'il apparaît sur l'annonce
- **Téléphone** — au moins 9 chiffres
- **Métier** — `plombier`, `électricien`, `peintre` ou `maçon` (les accents et variantes
  comme « plomberie » / « électricité » sont acceptés)
- **Commune** — parmi les 26 communes d'Oran (Oran, Bir El Djir, Es Senia, Aïn El Turk…)
- **Quartiers** *(facultatif)* — les zones desservies

**Exemple à copier :**

```
Karim Benali | 0550 12 34 56 | plombier | Bir El Djir | Canastel, USTO
Mourad Haddad | 0550 65 43 21 | électricien | Oran | Medina Jdida
Sofiane Belkacem ; 0550 77 88 99 ; peintre ; Es Senia ; Sidi Chami
# Les lignes qui commencent par # sont ignorées
```

### 4. Vérifie l'aperçu puis clique **📥 Importer**

L'app t'annonce : *« 12 fiches prêtes à importer · 2 lignes ignorées »*.
Les lignes refusées t'indiquent **pourquoi** (champ manquant, métier inconnu, téléphone trop court).
Corrige-les puis relance : **les bonnes lignes ne seront pas dupliquées** si tu les retires.

### 5. Contrôle dans l'onglet **⏳ À vérifier**

Tes fiches importées y sont, avec leur source. C'est ta liste d'appels. 📞

---

## 🗺️ Où trouver les annonces (1 heure = 40 numéros)

Cherche **uniquement des annonces où le professionnel publie lui-même son numéro pour
être appelé** (c'est le cas de la quasi-totalité des annonces de professionnels) :

1. **Google Maps** — tape `plombier Oran`, `électricien Bir El Djir`, `peintre Es Senia`…
   Ouvre chaque fiche, note **nom + téléphone + adresse**.
   ⭐ *la source la plus fiable : les numéros y sont souvent à jour.*
2. **Pages Facebook professionnelles** — recherche `plombier Oran`, regarde les **pages**
   (pas les profils personnels). Le numéro est presque toujours dans « À propos ».
3. **TikTok** — beaucoup d'artisans publient leurs chantiers avec leur numéro en bio.
4. **Sites d'annonces** — annonces de professionnels uniquement.

**Astuce de tri** : ne prends que les annonces **de moins de 6 mois**. Une annonce de 3 ans
= un numéro probablement mort.

---

## 🔁 De « importée » à « vérifiée » : le message à envoyer

C'est **la partie qui transforme un import brut en vrai annuaire**. Colle ce message sur
WhatsApp :

```
Salam alikoum, je m'appelle Mohamed, je lance un annuaire d'artisans à Oran
(artisan-dz.vercel.app). J'ai trouvé votre numéro sur Google.
Je vous ai créé une fiche GRATUITE — elle est en ligne, regardez : [lien de sa fiche]
Est-ce que le numéro et les infos sont corrects ?
Si oui, je mets le badge « Vérifié » ✅ et vous recevrez des appels de clients de votre zone.
```

- **Réponse positive** → clique **✅ Vérifier** dans l'admin, c'est réglé.
- **« Enlève ma fiche »** → clique **🗑** immédiatement, sans discuter. C'est la loi et c'est
  ta réputation.

Ce message fait de l'import **un outil de prospection**, pas un pillage : en 2 minutes tu
obtiens l'accord en plus du numéro.

---

## 🛡️ Les 4 règles à respecter

1. **Uniquement des annonces publiées par des professionnels** dans le but d'être contactés.
   Jamais de données d'un particulier (profil perso, groupe privé, « copain d'un copain »).
2. **Jamais de badge ✅ automatique.** Une fiche importée reste « 📄 Non vérifiée » jusqu'à
   ce que tu aies parlé à l'artisan.
3. **Suppression immédiate** si l'artisan (ou quiconque) demande le retrait. Sans condition.
4. **Vérifie le numéro** avant de passer une fiche en ✅. Un numéro mort fait fuir le client.

### Pourquoi ces règles ?

- **La loi algérienne 18-07** protège les données personnelles (dont un numéro de téléphone).
  Une fiche retirée sur demande, c'est le minimum absolu.
- **Les sites sources interdisent l'extraction automatique** de leurs données. On ne
  copie jamais en masse avec un robot : on note **à la main**, annonce par annonce.
- **Ton argument de vente, c'est « vérifié ».** Si la moitié des fiches sont des copies
  fantômes, tu deviens un annuaire comme les autres — et les clients ne rappellent pas.

---

## 🧹 Tri obligatoire : les annonces sont souvent périmées

⚠️ **Leçon apprise sur le terrain** : les annonces publiques ont parfois **plus de 10 ans**.
Résultat : une partie des numéros

- appartient à des gens qui **ont arrêté le métier**,
- ou a été **réattribuée** à quelqu'un qui n'a rien à voir avec la plomberie.

Donc **l'import n'est pas une fin en soi** : c'est une liste d'appel **à trier**. À chaque contact :

| Ce que tu constates | Ce que tu fais |
|---|---|
| C'est bien un plombier et il est d'accord | **✅ Vérifier** → sa fiche devient vérifiée |
| Il a changé de métier / ce n'est pas lui / numéro faux | **❌ Supprimer** → la fiche part tout de suite |
| Pas de réponse | On garde (fiche « 📄 Non vérifiée »), on revoit plus tard |

**Règle d'or** : ne jamais laisser un numéro faux en ligne. Un client qui appelle un mauvais
numéro ne revient jamais — et c'est le seul client qui compte au début.

**Conclusion** : l'import sert à **démarrer**, pas à remplir. La vraie croissance vient du
bouche-à-oreille et du terrain (voir `PROSPECTION.md`).

---

## ☎️ Le lien « Vous êtes cet artisan ? »

Chaque fiche importée affiche automatiquement :

> 📄 Cette fiche provient d'une source publique (Google Maps) et n'a pas encore été confirmée
> par l'artisan. **Vous êtes cet artisan ? Demandez la correction ou la suppression.**

Pour que le lien soit cliquable, remplis ton numéro dans **`src/lib/constants.js`** :

```js
export const CONTACT_PHONE = '0550 12 34 56'   // ton WhatsApp
```

Laisser vide = le texte reste, sans lien.

---

## 📊 Objectif réaliste

| Étape | Temps | Résultat |
|---|---|---|
| Collecte manuelle sur Google Maps | 1 h | ~40 numéros |
| Import dans l'admin | 5 min | 40 fiches « non vérifiées » |
| Message WhatsApp en série | 1 h/jour | 15–20 réponses positives |
| Clic **✅ Vérifier** | 30 s / fiche | 30 artisans **vérifiés** |

👉 En **2 à 3 jours**, l'annuaire est plein **et** crédible — sans avoir copié une seule
donnée privée.
