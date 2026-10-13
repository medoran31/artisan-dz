-- ===========================================================================
-- Artisans DZ — Migration : colonne `source`
--
-- À exécuter UNE SEULE FOIS sur une base déjà installée
-- (Supabase > SQL Editor > New query > coller > Run).
--
-- Ajoute la colonne `source` qui indique d'où vient une fiche :
--   - NULL        -> fiche saisie par l'artisan ou au guichet (normale)
--   - 'Google Maps', 'Facebook', 'Annonce publique'…
--                 -> fiche IMPORTÉE : elle s'affiche « 📄 Non vérifiée »
--
-- Sans danger : ne modifie ni ne supprime aucune donnée existante.
-- ===========================================================================

alter table public.artisans add column if not exists source text;

-- Vérification : doit renvoyer 0 (toutes les fiches actuelles n'ont pas de source)
select count(*) as fiches_sans_source from public.artisans where source is null;
