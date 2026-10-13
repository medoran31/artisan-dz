-- ===========================================================================
-- Artisans DZ — Schéma de base de données pour Supabase (PostgreSQL)
-- À exécuter dans : Supabase > SQL Editor > New query
-- ===========================================================================

create extension if not exists "pgcrypto";

-- Type des métiers -----------------------------------------------------------
do $$
begin
  if not exists (select 1 from pg_type where typname = 'metier') then
    create type metier as enum ('plombier', 'electricien', 'peintre', 'macon');
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

create table if not exists public.artisans (
  id               uuid primary key default gen_random_uuid(),
  full_name        text not null,
  metier           metier not null,
  phone            text not null,
  whatsapp         text,
  wilaya           text not null default 'Oran',
  commune          text not null,
  quartiers        text default '',
  bio              text default '',
  years_experience int  not null default 0,
  verified         boolean not null default false,
  -- D'où vient la fiche : 'Bouche à oreille', 'Google Maps', 'Facebook'…
  -- NULL = fiche créée par l'artisan lui-même ou saisie au guichet.
  -- Une fiche avec `source` et `verified = false` est une fiche IMPORTÉE,
  -- affichée comme « non vérifiée » (voir src/components/Badge.jsx).
  source           text,
  photo_url        text,
  created_at       timestamptz not null default now(),
  search_vector    tsvector generated always as (
                     to_tsvector('french',
                       coalesce(full_name, '') || ' ' ||
                       coalesce(commune, '')   || ' ' ||
                       coalesce(quartiers, '') || ' ' ||
                       coalesce(bio, ''))
                   ) stored
);

create table if not exists public.services (
  id         uuid primary key default gen_random_uuid(),
  artisan_id uuid not null references public.artisans (id) on delete cascade,
  label      text not null,
  price_min  int  not null default 0,
  price_max  int  not null default 0,
  unit       text not null default 'forfait'
);

create table if not exists public.reviews (
  id            uuid primary key default gen_random_uuid(),
  artisan_id    uuid not null references public.artisans (id) on delete cascade,
  author_name   text not null,
  rating        int  not null check (rating between 1 and 5),
  comment       text default '',
  service_label text default '',
  price_paid    int,
  status        text not null default 'published' check (status in ('published', 'pending', 'rejected')),
  created_at    timestamptz not null default now()
);

create table if not exists public.devis_requests (
  id          uuid primary key default gen_random_uuid(),
  artisan_id  uuid references public.artisans (id) on delete set null,
  client_name text not null,
  phone       text not null,
  commune     text default '',
  description text not null,
  created_at  timestamptz not null default now()
);

-- Index ---------------------------------------------------------------------
create index if not exists artisans_metier_idx  on public.artisans (metier);
create index if not exists artisans_commune_idx on public.artisans (commune);
create index if not exists artisans_search_idx  on public.artisans using gin (search_vector);
create index if not exists services_artisan_idx on public.services (artisan_id);
create index if not exists reviews_artisan_idx  on public.reviews (artisan_id);
create index if not exists devis_artisan_idx    on public.devis_requests (artisan_id);

-- ---------------------------------------------------------------------------
-- Vue : artisans + note moyenne + nombre d'avis + prix de départ
--
-- security_invoker = true : sans cette option, une vue Postgres s'exécute avec
-- les droits de son propriétaire et CONTOURNE la RLS des tables sous-jacentes
-- (Supabase l'affiche alors en rouge : « unrestricted »). Avec l'option, la vue
-- respecte les policies de `artisans`, `services` et `reviews` de l'appelant.
-- ---------------------------------------------------------------------------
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

-- ---------------------------------------------------------------------------
-- Sécurité (RLS) — modèle MVP ouvert en lecture, écriture contrôlée par RLS.
-- ---------------------------------------------------------------------------
alter table public.artisans       enable row level security;
alter table public.services       enable row level security;
alter table public.reviews        enable row level security;
alter table public.devis_requests enable row level security;

-- Lecture publique des artisans, services et avis publiés
drop policy if exists "artisans_public_read" on public.artisans;
create policy "artisans_public_read" on public.artisans
  for select using (true);

drop policy if exists "services_public_read" on public.services;
create policy "services_public_read" on public.services
  for select using (true);

drop policy if exists "reviews_public_read" on public.reviews;
create policy "reviews_public_read" on public.reviews
  for select using (status = 'published');

-- Écriture publique (MVP). À durcir plus tard :
--  - passer les créations d'artisans/avis par une Edge Function avec modération
--  - n'autoriser `verified` que côté service_role (admin)
drop policy if exists "artisans_public_insert" on public.artisans;
create policy "artisans_public_insert" on public.artisans
  for insert with check (verified = false);

drop policy if exists "services_public_insert" on public.services;
create policy "services_public_insert" on public.services
  for insert with check (true);

drop policy if exists "reviews_public_insert" on public.reviews;
create policy "reviews_public_insert" on public.reviews
  for insert with check (status = 'published');

drop policy if exists "devis_public_insert" on public.devis_requests;
create policy "devis_public_insert" on public.devis_requests
  for insert with check (true);

-- ---------------------------------------------------------------------------
-- Droits pour les rôles anonyme / authentifié (front public)
-- ---------------------------------------------------------------------------
grant usage on schema public to anon, authenticated;
grant select on public.artisans, public.services, public.reviews to anon, authenticated;
grant select on public.artisans_with_ratings to anon, authenticated;
grant insert on public.artisans, public.services, public.reviews, public.devis_requests to anon, authenticated;
