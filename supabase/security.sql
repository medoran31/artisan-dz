-- ===========================================================================
-- Artisans DZ — CORRECTIF DE SECURITE
--
-- A executer UNIQUEMENT si la base a ete installee AVANT le 2026-10-13
-- (avant l'ajout de security_invoker dans schema.sql), ou si Supabase affiche
-- une pastille rouge « unrestricted » sur la vue `artisans_with_ratings`
-- dans Table Editor.
--
-- Sur une installation neuve, ce fichier est inutile : schema.sql cree
-- directement la vue avec security_invoker = true.
--
-- Comment l'utiliser :
--   1. Supabase > SQL Editor > New query
--   2. Colle TOUT ce fichier
--   3. Clique sur "Run"  (attendu : "Success. No rows returned")
--
-- Idempotent : peut etre relance sans risque.
-- ===========================================================================

-- Une vue Postgres s'execute par defaut avec les droits de son proprietaire
-- (postgres) : elle contourne donc la RLS des tables qu'elle lit, et les rôles
-- anon / authenticated peuvent voir des lignes qu'ils ne devraient pas voir.
-- security_invoker = true la fait s'executer avec les droits de l'appelant :
-- la RLS de `artisans`, `services` et `reviews` s'applique alors normalement.
alter view public.artisans_with_ratings set (security_invoker = true);

-- Droit de lecture pour les visiteurs (sous reserve des policies ci-dessus).
grant select on public.artisans_with_ratings to anon, authenticated;

-- Verification : affiche l'etat de l'option pour toutes les vues publiques.
-- Chaque ligne doit indiquer security_invoker = true.
select
  c.relname as vue,
  coalesce(
    (select option_value from pg_options_to_table(c.reloptions)
     where option_name = 'security_invoker'),
    'false'
  ) as security_invoker
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public' and c.relkind = 'v';
