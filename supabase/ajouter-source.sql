-- ===========================================================================
-- Artisans DZ — Migration « source » + rafraîchissement de la vue
--
-- À exécuter dans : Supabase > SQL Editor > New query  (coller TOUT, puis Run)
--
-- Fait trois choses :
--   1. ajoute la colonne `source` à la table artisans (si absente) ;
--   2. RECRÉE la vue `artisans_with_ratings` pour qu'elle expose cette colonne ;
--   3. remet la commune écrite en minuscules (« oran ») en « Oran ».
--
-- Pourquoi DROP + CREATE et pas CREATE OR REPLACE ?
--   Une vue PostgreSQL fige l'ORDRE de ses colonnes. Comme `a.*` inclut
--   maintenant `source` au milieu de la liste, un `create or replace view`
--   échoue avec :
--     ERROR 42P16: cannot change name of view column "rating_avg" to "source"
--   On supprime donc la vue (une vue ne contient AUCUNE donnée), puis on la
--   recrée, et on réattribue les droits de lecture.
--
-- Sans danger : aucune table n'est touchée (artisans, services et reviews sont
-- intactes, les 35 fiches sont conservées). Relançable sans risque.
-- ===========================================================================

-- 1. La colonne `source` ----------------------------------------------------
alter table public.artisans add column if not exists source text;

-- 2. La vue -----------------------------------------------------------------
-- Une vue ne stocke pas de données : la supprimer n'efface rien.
drop view if exists public.artisans_with_ratings;

create view public.artisans_with_ratings
with (security_invoker = true) as
select
  a.*,
  coalesce(r.rating_avg, 0)::numeric(3, 2) as rating_avg,
  coalesce(r.rating_count, 0)              as rating_count,
  s.price_from
from public.artisans a
left join (
  select artisan_id,
         round(avg(rating)::numeric, 1) as rating_avg,
         count(*)                       as rating_count
  from public.reviews
  where status = 'published'
  group by artisan_id
) r on r.artisan_id = a.id
left join (
  select artisan_id, min(price_min) as price_from
  from public.services
  group by artisan_id
) s on s.artisan_id = a.id;

grant select on public.artisans_with_ratings to anon, authenticated;

-- 3. La commune écrite en minuscules ----------------------------------------
update public.artisans set commune = 'Oran' where lower(commune) = 'oran';

-- 4. Vérification -----------------------------------------------------------
-- a) doit renvoyer 35
select count(*) as total_artisans from public.artisans;

-- b) la colonne `source` doit apparaître (ex. « Annonce publique »)
select full_name, commune, verified, source
from public.artisans_with_ratings
where source is not null
order by full_name
limit 3;
