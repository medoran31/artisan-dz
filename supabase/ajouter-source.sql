-- ===========================================================================
-- Artisans DZ — Migration « source » + rafraîchissement de la vue
--
-- À exécuter dans : Supabase > SQL Editor > New query  (coller TOUT, puis Run)
--
-- Corrige deux choses :
--   1. ajoute la colonne `source` à la table artisans (si absente) ;
--   2. RECRÉE la vue `artisans_with_ratings` pour qu'elle expose cette colonne.
--      ⚠️ Indispensable : une vue PostgreSQL fige la liste de ses colonnes à sa
--      création. Ajouter une colonne à la table ne la fait PAS apparaître dans
--      la vue — sans cette étape, la mention « 📄 Non vérifiée » et la source
--      ne s'affichent pas dans la liste.
--
-- Sans danger : ne modifie ni ne supprime aucune donnée existante.
-- Idempotent : peut être relancé autant de fois que nécessaire.
-- ===========================================================================

-- 1. La colonne `source` ----------------------------------------------------
alter table public.artisans add column if not exists source text;

-- 2. La vue (identique à supabase/schema.sql, mais appliquée maintenant) -----
create or replace view public.artisans_with_ratings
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

-- 3. Vérification -----------------------------------------------------------
-- Doit renvoyer une ligne avec la colonne `source` (ici : 'Annonce publique').
select full_name, commune, verified, source
from public.artisans_with_ratings
where source is not null
order by full_name
limit 3;
