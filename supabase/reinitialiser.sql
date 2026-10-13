-- ===========================================================================
-- Artisans DZ — Remise à zéro des données
--
-- Efface TOUS les artisans, leurs prestations et leurs avis.
-- À exécuter dans : Supabase > SQL Editor > New query
--
-- ⚠️ À n'utiliser QUE pour repartir d'une base propre (par exemple pour
--    remplacer le jeu de démonstration d'une ville par celui d'une autre).
--    Les demandes de devis reçues ne sont PAS effacées.
--
-- Mode d'emploi pour changer de ville :
--   1. exécuter CE fichier          -> la base est vide
--   2. exécuter supabase/seed.sql   -> le nouveau jeu de données est chargé
-- ===========================================================================

delete from public.reviews;
delete from public.services;
delete from public.artisans;

-- Vérification : doit renvoyer 0, 0, 0
select
  (select count(*) from public.artisans) as artisans,
  (select count(*) from public.services) as services,
  (select count(*) from public.reviews)  as avis;
