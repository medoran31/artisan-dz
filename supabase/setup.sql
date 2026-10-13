-- ===========================================================================
-- Artisans DZ — INSTALLATION COMPLETE (schema + admin + donnees de demonstration)
-- Fichier genere par scripts/gen-setup-sql.mjs — ne pas editer a la main.
--
-- Comment l'utiliser :
--   1. Supabase > SQL Editor > New query
--   2. Colle TOUT ce fichier
--   3. Clique sur "Run"  (une seule fois)
-- ===========================================================================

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

-- ===========================================================================
-- Artisans DZ — Espace d'administration (vérification + modération)
-- À exécuter APRÈS supabase/schema.sql
-- Supabase > SQL Editor > New query > coller TOUT > Run
-- ===========================================================================

-- ---------------------------------------------------------------------------
-- 1) Liste des administrateurs
-- ---------------------------------------------------------------------------
create table if not exists public.admins (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  email      text,
  created_at timestamptz not null default now()
);

alter table public.admins enable row level security;

-- Un administrateur peut lire son propre enregistrement (et seulement le sien).
drop policy if exists "admins_self_read" on public.admins;
create policy "admins_self_read" on public.admins
  for select using (auth.uid() = user_id);

-- ---------------------------------------------------------------------------
-- 2) Fonction utilitaire : l'utilisateur connecté est-il administrateur ?
-- ---------------------------------------------------------------------------
create or replace function public.is_admin()
returns boolean
language sql
stable
as $$
  select exists (select 1 from public.admins where user_id = auth.uid());
$$;

grant execute on function public.is_admin() to anon, authenticated;

-- ---------------------------------------------------------------------------
-- 3) Artisans — l'admin peut vérifier, corriger, supprimer
-- ---------------------------------------------------------------------------
drop policy if exists "artisans_admin_update" on public.artisans;
create policy "artisans_admin_update" on public.artisans
  for update using (public.is_admin()) with check (public.is_admin());

drop policy if exists "artisans_admin_delete" on public.artisans;
create policy "artisans_admin_delete" on public.artisans
  for delete using (public.is_admin());

-- Permet aussi de créer une fiche déjà vérifiée (saisie au guichet par l'admin)
drop policy if exists "artisans_admin_insert" on public.artisans;
create policy "artisans_admin_insert" on public.artisans
  for insert with check (public.is_admin());

-- ---------------------------------------------------------------------------
-- 4) Avis — l'admin voit tout (y compris masqués) et peut modérer
-- ---------------------------------------------------------------------------
drop policy if exists "reviews_admin_read" on public.reviews;
create policy "reviews_admin_read" on public.reviews
  for select using (public.is_admin());

drop policy if exists "reviews_admin_update" on public.reviews;
create policy "reviews_admin_update" on public.reviews
  for update using (public.is_admin()) with check (public.is_admin());

drop policy if exists "reviews_admin_delete" on public.reviews;
create policy "reviews_admin_delete" on public.reviews
  for delete using (public.is_admin());

-- ---------------------------------------------------------------------------
-- 5) Demandes de devis — lecture par l'admin
-- ---------------------------------------------------------------------------
drop policy if exists "devis_admin_read" on public.devis_requests;
create policy "devis_admin_read" on public.devis_requests
  for select using (public.is_admin());

-- ---------------------------------------------------------------------------
-- 6) Prestations — l'admin peut corriger ou supprimer
-- ---------------------------------------------------------------------------
drop policy if exists "services_admin_all" on public.services;
create policy "services_admin_all" on public.services
  for all using (public.is_admin()) with check (public.is_admin());

-- ---------------------------------------------------------------------------
-- 7) Droits
-- ---------------------------------------------------------------------------
grant usage on schema public to authenticated;
grant select, insert, update, delete on public.admins to authenticated;
grant update, delete, insert on public.artisans to authenticated;
grant update, delete on public.reviews to authenticated;
grant select, insert, update, delete on public.services to authenticated;
grant select on public.devis_requests to authenticated;

-- ---------------------------------------------------------------------------
-- 8) ⭐ CRÉER TON COMPTE ADMINISTRATEUR
--
--   Étape 1 : Supabase > Authentication > Users > "Add user" > "Create new user"
--             - Email    : ton-email@exemple.com
--             - Password : un mot de passe solide
--             - ✅ Coche "Auto Confirm User" (sinon l'utilisateur ne peut pas se connecter)
--
--   Étape 2 : reviens ici, remplace l'email ci-dessous, décommente les 3 lignes
--             et clique sur Run.
--
--   insert into public.admins (user_id, email)
--   select id, email from auth.users where email = 'ton-email@exemple.com'
--   on conflict (user_id) do nothing;
-- ---------------------------------------------------------------------------

-- ---------------------------------------------------------------------------
-- Artisans DZ : jeu de donnees de demonstration (artisans FICTIFS, Oran)
-- Genere automatiquement par scripts/gen-seed-sql.mjs — ne pas editer a la main.
-- A executer APRÈS supabase/schema.sql
-- ---------------------------------------------------------------------------

insert into public.artisans (id, full_name, metier, phone, whatsapp, wilaya, commune, quartiers, bio, years_experience, verified, created_at) values
  ('697405a2-4554-5fd5-8528-b4d0126ef34c', 'Karim Benali', 'plombier'::metier, '0550 00 00 01', '0550000001', 'Oran', 'Bir El Djir', 'Bir El Djir, Canastel, Haï Es Sabah, USTO', 'Plombier depuis 12 ans, spécialisé dans la recherche de fuites et les chauffe-eau. Intervention rapide 7j/7 dans l''est d''Oran.', 12, true, '2024-03-11T09:00:00Z'),
  ('0f151e69-87a5-5b3f-bdf5-d435444d64bb', 'Mourad Haddad', 'electricien'::metier, '0550 00 00 02', '0550000002', 'Oran', 'Oran', 'Medina Jdida, Sidi El Houari, Karguentah, Saint-Antoine', 'Électricien qualifié, spécialiste des tableaux électriques et de la mise aux normes. Devis gratuit sur place.', 8, true, '2024-06-20T09:00:00Z'),
  ('9c55ad45-3fc9-5683-bdf8-181eb0df3db6', 'Sofiane Belkacem', 'peintre'::metier, '0550 00 00 03', '0550000003', 'Oran', 'Oran', 'Centre-ville, Miramar, Saint-Pierre, Delmonte', 'Peintre-décorateur, 15 ans d''expérience. Travail soigné, protection du mobilier incluse. Prix au m² dégressif selon la surface.', 15, true, '2023-11-05T09:00:00Z'),
  ('2bf49eb7-2505-5a0f-bbb3-bd10cf0bd8e9', 'Yacine Boudiaf', 'macon'::metier, '0550 00 00 04', '0550000004', 'Oran', 'Oran', 'Sidi El Houari, La Casbah, Les Planteurs, Ras El Ain', 'Maçon polyvalent : murs, dalles, carrelage et petites rénovations. Habitué aux chantiers de la vieille ville et des immeubles anciens.', 6, false, '2025-05-02T09:00:00Z'),
  ('eede8136-0e98-5f92-a219-42b2ac5a0d6b', 'Rachid Meziane', 'plombier'::metier, '0550 00 00 05', '0550000005', 'Oran', 'Es Senia', 'Es Senia, Sidi Chami, Haï Bouamama, USTO', '20 ans de métier. Urgences 24h/24 (dégâts des eaux). Travail garanti 3 mois sur les pièces remplacées.', 20, true, '2023-02-18T09:00:00Z'),
  ('2b0bfdc1-6442-5e57-bfa1-b2b30b4b55aa', 'Amine Cherif', 'electricien'::metier, '0550 00 00 06', '0550000006', 'Oran', 'Oran', 'El Hamri, Les Castors, Gambetta, Delmonte', 'Électricien bâtiment. Installation d''éclairage LED, climatisation et panneaux solaires en option.', 10, true, '2024-01-30T09:00:00Z'),
  ('ab0490ad-714c-58c7-a170-db3af4f95ae7', 'Nabil Bouzar', 'peintre'::metier, '0550 00 00 07', '0550000007', 'Oran', 'Hassi Bounif', 'Hassi Bounif, Es Senia, Sidi Chami, Haï Es Salem', 'Jeune peintre motivé, début en indépendant. Tarifs très compétitifs dans le sud d''Oran et les nouvelles cités.', 4, false, '2026-01-12T09:00:00Z'),
  ('601a4232-e863-5b67-9f46-4badaea60c54', 'Hocine Zerrouki', 'macon'::metier, '0550 00 00 08', '0550000008', 'Oran', 'Oran', 'El Hamri, Ennasr, Boulanger, Les Amandiers', 'Chef d''équipe maçonnerie, 18 ans d''expérience. Gros œuvre et rénovation d''appartements.', 18, true, '2023-07-04T09:00:00Z'),
  ('0bf35643-c769-5b2c-8512-f935e48c6364', 'Samir Lounis', 'plombier'::metier, '0550 00 00 09', '0550000009', 'Oran', 'Aïn El Turk', 'Aïn El Turk, Bousfer, Les Andalouses, El Ançor', 'Plombier-chauffagiste. Spécialiste chauffe-eau et radiateurs. Intervention sur tout le littoral ouest (Aïn El Turk, Bousfer, El Ançor).', 9, true, '2024-09-14T09:00:00Z'),
  ('03fa7de8-0662-5235-b43a-6f7ca3a17104', 'Farid Benali', 'electricien'::metier, '0550 00 00 10', '0550000010', 'Oran', 'Bir El Djir', 'Bir El Djir, Haï Akid Lotfi, Canastel, Haï Es Sabah', 'Électricien indépendant, début de carrière. Bon pour les petits travaux et dépannages rapides à prix mini.', 3, false, '2026-03-08T09:00:00Z'),
  ('c67e3f06-5aec-5f65-b126-70fb184fab2c', 'Djamel Ouali', 'peintre'::metier, '0550 00 00 11', '0550000011', 'Oran', 'Oran', 'Miramar, Point du Jour, Les Palmiers, Canastel', 'Peintre décorateur haut de gamme. Finitions soignées, staff et plâtre décoratif.', 11, true, '2024-04-22T09:00:00Z'),
  ('21d9703a-4ea0-548c-bdbd-8fc453b5e40c', 'Sid Ahmed Brahimi', 'macon'::metier, '0550 00 00 12', '0550000012', 'Oran', 'Arzew', 'Arzew, Bethioua, Gdyel, Hassi Mefsoukh', 'Maçonnerie générale et carrelage. Devis gratuit, déplacement dans toute la zone industrielle et l''est de la wilaya.', 7, true, '2025-02-16T09:00:00Z')
on conflict (id) do nothing;

insert into public.services (id, artisan_id, label, price_min, price_max, unit) values
  ('7749ee0e-ec98-5a65-9c52-3b1aeca73683', '697405a2-4554-5fd5-8528-b4d0126ef34c', 'Recherche de fuite', 2500, 4500, 'forfait'),
  ('468fd303-1374-516d-9dbb-ea282b04b145', '697405a2-4554-5fd5-8528-b4d0126ef34c', 'Remplacement de robinet', 1500, 3000, 'forfait'),
  ('5e876639-238a-521f-bab3-3214fea5758b', '697405a2-4554-5fd5-8528-b4d0126ef34c', 'Débouchage évier / WC', 2500, 5000, 'forfait'),
  ('74767d33-9a41-5c8c-8166-a7b39c475743', '697405a2-4554-5fd5-8528-b4d0126ef34c', 'Installation chauffe-eau', 4000, 9000, 'forfait'),
  ('43a24b5a-da99-5721-879f-60555f1746d6', '0f151e69-87a5-5b3f-bdf5-d435444d64bb', 'Dépannage panne électrique', 1500, 3500, 'forfait'),
  ('233f0d81-85a6-59ae-9bc8-f75e2557f6e3', '0f151e69-87a5-5b3f-bdf5-d435444d64bb', 'Remplacement disjoncteur', 1000, 2500, 'forfait'),
  ('16037b4c-06e5-5bd1-a6d7-2aac617fb125', '0f151e69-87a5-5b3f-bdf5-d435444d64bb', 'Pose de prise / interrupteur', 800, 1800, 'forfait'),
  ('4055bd37-632a-52d5-a582-d64ed37c3f3e', '0f151e69-87a5-5b3f-bdf5-d435444d64bb', 'Tableau électrique complet', 18000, 45000, 'forfait'),
  ('8ab3f65f-c713-5a51-b777-714fb4576ccc', '9c55ad45-3fc9-5683-bdf8-181eb0df3db6', 'Peinture murale', 450, 900, 'm²'),
  ('896a52da-e71c-533e-a158-6024ffe8e684', '9c55ad45-3fc9-5683-bdf8-181eb0df3db6', 'Enduit / ragréage', 700, 1300, 'm²'),
  ('cc1c1cbc-c11c-5874-8956-3c2d98142323', '9c55ad45-3fc9-5683-bdf8-181eb0df3db6', 'Peinture plafond', 550, 1000, 'm²'),
  ('f52e981d-c1e2-52bc-82fc-cdce8ec20331', '9c55ad45-3fc9-5683-bdf8-181eb0df3db6', 'Pose de papier peint', 800, 1600, 'm²'),
  ('5233d24b-be96-5bb8-9ca3-f92e91fbdd3f', '2bf49eb7-2505-5a0f-bbb3-bd10cf0bd8e9', 'Pose de carrelage', 1200, 2500, 'm²'),
  ('0445a6c9-8b6d-555d-849c-7d596d1be8fd', '2bf49eb7-2505-5a0f-bbb3-bd10cf0bd8e9', 'Construction de mur', 1500, 3000, 'm²'),
  ('34627155-0d8b-54bd-b716-206c7aa3d6ba', '2bf49eb7-2505-5a0f-bbb3-bd10cf0bd8e9', 'Dalle béton', 2500, 5000, 'm²'),
  ('d4d4a41a-7bd8-5c61-8673-d8a38c364c76', '2bf49eb7-2505-5a0f-bbb3-bd10cf0bd8e9', 'Réparation de façade', 900, 1800, 'm²'),
  ('7cd3977e-25e8-5ff7-b155-b64879516972', 'eede8136-0e98-5f92-a219-42b2ac5a0d6b', 'Urgence dégât des eaux', 3000, 6000, 'forfait'),
  ('8fe876af-a980-5021-b02f-8145ce1031ac', 'eede8136-0e98-5f92-a219-42b2ac5a0d6b', 'Remplacement chasse d’eau', 2000, 4000, 'forfait'),
  ('64b3bd6f-d66e-52cf-8c82-2dc2a03a3461', 'eede8136-0e98-5f92-a219-42b2ac5a0d6b', 'Tuyauterie complète salle de bain', 15000, 40000, 'forfait'),
  ('e1bb5851-4ebb-55ca-981d-2635e3643db9', 'eede8136-0e98-5f92-a219-42b2ac5a0d6b', 'Pose WC / lavabo', 5000, 11000, 'forfait'),
  ('346dcbe1-100f-5d70-a71e-d691d0189f86', '2b0bfdc1-6442-5e57-bfa1-b2b30b4b55aa', 'Installation éclairage LED', 1200, 3000, 'forfait'),
  ('b2e8d77c-ada6-5b0c-9f3f-7f084d77303d', '2b0bfdc1-6442-5e57-bfa1-b2b30b4b55aa', 'Installation climatiseur (électricité)', 4000, 9000, 'forfait'),
  ('075bf96a-80df-50a0-8e66-9fa0ee467dbc', '2b0bfdc1-6442-5e57-bfa1-b2b30b4b55aa', 'Mise à la terre', 5000, 12000, 'forfait'),
  ('4199cbdc-36d5-5dc6-9d88-88cd821468e5', '2b0bfdc1-6442-5e57-bfa1-b2b30b4b55aa', 'Pose de spots / lustre', 1000, 2500, 'forfait'),
  ('a7e8f16d-dae3-59f7-abc5-7e0d105aa796', 'ab0490ad-714c-58c7-a170-db3af4f95ae7', 'Peinture murale', 350, 750, 'm²'),
  ('8ac3b8b8-56c5-54fb-a03e-d13eb3b2d6c2', 'ab0490ad-714c-58c7-a170-db3af4f95ae7', 'Peinture plafond', 450, 850, 'm²'),
  ('84fd5ed6-26ac-5674-a42d-76240044cd43', 'ab0490ad-714c-58c7-a170-db3af4f95ae7', 'Alfresque / déco murale', 1500, 4000, 'm²'),
  ('7978aec1-bf7c-5982-9fc4-4c1cb3b01d6a', '601a4232-e863-5b67-9f46-4badaea60c54', 'Pose de carrelage', 1400, 2800, 'm²'),
  ('7eb37c4d-37bb-5d2f-a113-7e2cdbac8791', '601a4232-e863-5b67-9f46-4badaea60c54', 'Dalle béton', 2800, 5200, 'm²'),
  ('dae1c898-9dab-5099-b713-1551dc4cabf1', '601a4232-e863-5b67-9f46-4badaea60c54', 'Ouverture dans un mur', 15000, 35000, 'forfait'),
  ('af5a94e3-f81c-572b-8cb3-b3d0507b6741', '601a4232-e863-5b67-9f46-4badaea60c54', 'Chape / mortier de sol', 1200, 2400, 'm²'),
  ('d63e8f00-14b9-5855-a922-5dbadfc70ac8', '0bf35643-c769-5b2c-8512-f935e48c6364', 'Entretien chauffe-eau', 2500, 5000, 'forfait'),
  ('29e04547-dcb7-541d-adf7-81edacd752d3', '0bf35643-c769-5b2c-8512-f935e48c6364', 'Installation radiateur', 6000, 14000, 'forfait'),
  ('1127f8df-930c-52b5-a7e4-cdd1f07992aa', '0bf35643-c769-5b2c-8512-f935e48c6364', 'Recherche de fuite', 3000, 5000, 'forfait'),
  ('d9cffcf2-1088-5286-824f-71ac957dd177', '03fa7de8-0662-5235-b43a-6f7ca3a17104', 'Dépannage panne électrique', 1000, 2500, 'forfait'),
  ('c7210b00-2813-5fc7-be5f-db293a3180a9', '03fa7de8-0662-5235-b43a-6f7ca3a17104', 'Pose de prise / interrupteur', 600, 1400, 'forfait'),
  ('d6f05f7b-9f48-5ff5-a8f4-ee7a1c0ceaea', '03fa7de8-0662-5235-b43a-6f7ca3a17104', 'Remplacement disjoncteur', 900, 2000, 'forfait'),
  ('2ab44387-c15e-5420-9264-c0511d55b96b', 'c67e3f06-5aec-5f65-b126-70fb184fab2c', 'Peinture murale', 700, 1400, 'm²'),
  ('10149adb-6477-5d16-b9a2-fef6387d0c37', 'c67e3f06-5aec-5f65-b126-70fb184fab2c', 'Plâtre décoratif / staff', 1800, 4000, 'm²'),
  ('64aa1692-805e-5169-9db8-5af34df46aa0', 'c67e3f06-5aec-5f65-b126-70fb184fab2c', 'Enduit / ragréage', 900, 1600, 'm²'),
  ('d25599d7-5dd5-5e7a-905e-6d1063a63be8', 'c67e3f06-5aec-5f65-b126-70fb184fab2c', 'Vernis / laquage boiseries', 1200, 2800, 'm²'),
  ('f91ea773-9936-58bb-ae1c-c6781944e2f4', '21d9703a-4ea0-548c-bdbd-8fc453b5e40c', 'Pose de carrelage', 1300, 2600, 'm²'),
  ('b1c05408-4b50-5e76-86fd-e086951225c8', '21d9703a-4ea0-548c-bdbd-8fc453b5e40c', 'Construction de mur', 1600, 3200, 'm²'),
  ('c5d237e0-72b2-594b-82f7-4e54e2fd7987', '21d9703a-4ea0-548c-bdbd-8fc453b5e40c', 'Réparation de façade', 900, 1700, 'm²')
on conflict (id) do nothing;

insert into public.reviews (id, artisan_id, author_name, rating, comment, service_label, price_paid, status, created_at) values
  ('384c572a-3ef8-5e2c-a370-e5eacf154873', '697405a2-4554-5fd5-8528-b4d0126ef34c', 'Nadia B.', 5, 'Fuite trouvée en 20 min, travail propre et prix respecté. Je recommande !', 'Recherche de fuite', 3000, 'published', '2026-08-14T10:00:00Z'),
  ('1f9738d6-b543-5384-9c99-8af87d1d57f0', '697405a2-4554-5fd5-8528-b4d0126ef34c', 'Omar T.', 5, 'Chauffe-eau installé le jour même. Très professionnel.', 'Installation chauffe-eau', 6500, 'published', '2026-06-02T10:00:00Z'),
  ('6fc28d5c-274c-599c-885c-9d9ec2abb9b8', '697405a2-4554-5fd5-8528-b4d0126ef34c', 'Salah M.', 4, 'Bon travail mais 30 min de retard sans prévenir.', 'Débouchage évier / WC', 3000, 'published', '2026-04-21T10:00:00Z'),
  ('13782fee-6fe4-51a1-9c33-e58988119798', '697405a2-4554-5fd5-8528-b4d0126ef34c', 'Amel K.', 5, 'Il explique ce qu’il fait et donne des conseils pour éviter que ça recommence.', 'Remplacement de robinet', 2000, 'published', '2026-02-09T10:00:00Z'),
  ('57d57293-517d-5d57-aafd-be3a84120193', '697405a2-4554-5fd5-8528-b4d0126ef34c', 'Yacine D.', 5, 'Debboucha une canalisation que 2 autres avaient abandonnée.', 'Débouchage évier / WC', 4500, 'published', '2025-12-18T10:00:00Z'),
  ('ace567ab-34f2-52a5-8533-5324b5b76b7a', '0f151e69-87a5-5b3f-bdf5-d435444d64bb', 'Farid L.', 5, 'Tableau refait aux normes, facture claire. Excellent travail.', 'Tableau électrique complet', 32000, 'published', '2026-09-01T10:00:00Z'),
  ('f3964bc7-bcd8-5da9-8ff5-57b8fab80f66', '0f151e69-87a5-5b3f-bdf5-d435444d64bb', 'Yasmine R.', 5, 'Panne réglée en soirée, il est venu tout de suite.', 'Dépannage panne électrique', 2500, 'published', '2026-07-12T10:00:00Z'),
  ('538eb56d-b502-5fcd-ac99-18925ac7c489', '0f151e69-87a5-5b3f-bdf5-d435444d64bb', 'Mehdi A.', 4, 'Sérieux et propre. Un peu cher mais le travail est garanti.', 'Pose de prise / interrupteur', 1200, 'published', '2026-05-03T10:00:00Z'),
  ('1361f2ef-2ccb-57ee-a7eb-331db50f7d9d', '0f151e69-87a5-5b3f-bdf5-d435444d64bb', 'Leila S.', 4, 'Bon diagnostic, il a évité un court-circuit dangereux.', 'Dépannage panne électrique', 2000, 'published', '2026-01-27T10:00:00Z'),
  ('e47e5339-5c9c-537c-b440-744fa4677821', '9c55ad45-3fc9-5683-bdf8-181eb0df3db6', 'Samira H.', 5, 'Appartement repeint en 3 jours, résultat impeccable. Équipe ponctuelle.', 'Peinture murale', 65000, 'published', '2026-08-22T10:00:00Z'),
  ('a133b983-1366-503c-a632-44efd8adb0bd', '9c55ad45-3fc9-5683-bdf8-181eb0df3db6', 'Khaled N.', 5, 'Très bon rapport qualité/prix, il a protégé tout le mobilier.', 'Enduit / ragréage', 90000, 'published', '2026-06-15T10:00:00Z'),
  ('e9557026-4489-5965-b374-21cd4fce4342', '9c55ad45-3fc9-5683-bdf8-181eb0df3db6', 'Nour E.', 3, 'Beau travail mais délai dépassé de 4 jours.', 'Peinture murale', 48000, 'published', '2026-03-30T10:00:00Z'),
  ('a45e9a58-bae9-5d94-92cc-09be45a65e55', '9c55ad45-3fc9-5683-bdf8-181eb0df3db6', 'Rachid B.', 5, 'Le meilleur peintre que j’ai eu. Finitions parfaites.', 'Peinture plafond', 30000, 'published', '2025-11-08T10:00:00Z'),
  ('d4129f77-b327-51b2-be70-a94a1dcb2f0d', '9c55ad45-3fc9-5683-bdf8-181eb0df3db6', 'Hanane M.', 4, 'Bon travail, je recommande pour un budget maîtrisé.', 'Peinture murale', 52000, 'published', '2025-09-19T10:00:00Z'),
  ('d0f4769e-3fd2-5652-9758-b41e59f78dfc', '2bf49eb7-2505-5a0f-bbb3-bd10cf0bd8e9', 'Mohamed Z.', 4, 'Carrelage posé proprement, bon ouvrier.', 'Pose de carrelage', 35000, 'published', '2026-07-06T10:00:00Z'),
  ('e6e63f9e-cd60-5101-bc82-795619780074', '2bf49eb7-2505-5a0f-bbb3-bd10cf0bd8e9', 'Fatima O.', 3, 'Travail correct mais il faut surveiller le niveau.', 'Construction de mur', 42000, 'published', '2026-04-14T10:00:00Z'),
  ('01aacb3d-4fe1-523d-b068-cd2f2a811174', '2bf49eb7-2505-5a0f-bbb3-bd10cf0bd8e9', 'Bilal K.', 4, 'Réactive et honnête sur les prix.', 'Réparation de façade', 15000, 'published', '2025-12-01T10:00:00Z'),
  ('6ded2d13-2759-57fe-bee6-b0341feff009', 'eede8136-0e98-5f92-a219-42b2ac5a0d6b', 'Djamel F.', 5, 'Venu à 23h pour une fuite, problème réglé. Sauveur !', 'Urgence dégât des eaux', 5000, 'published', '2026-09-10T10:00:00Z'),
  ('c310141d-f891-5a10-bb3e-075383120668', 'eede8136-0e98-5f92-a219-42b2ac5a0d6b', 'Aicha L.', 5, 'Très expérimenté, il a tout réglé en une visite.', 'Tuyauterie complète salle de bain', 28000, 'published', '2026-05-25T10:00:00Z'),
  ('43957aee-83ea-5d30-9b55-960ac0c2f258', 'eede8136-0e98-5f92-a219-42b2ac5a0d6b', 'Sofiane R.', 5, 'Salle de bain refaite, aucun souci depuis.', 'Pose WC / lavabo', 8000, 'published', '2026-02-01T10:00:00Z'),
  ('18064763-19aa-53b6-a4d3-b268e6a6de80', 'eede8136-0e98-5f92-a219-42b2ac5a0d6b', 'Hakim B.', 4, 'Compétent. Un peu difficile à joindre par moments.', 'Remplacement chasse d’eau', 2500, 'published', '2025-10-11T10:00:00Z'),
  ('4e888f75-832d-522f-b773-2cf715dc7d92', '2b0bfdc1-6442-5e57-bfa1-b2b30b4b55aa', 'Zohra A.', 5, 'Installation climatiseur nickel, aucun souci électrique.', 'Installation climatiseur (électricité)', 7000, 'published', '2026-08-05T10:00:00Z'),
  ('2600742e-fd18-5aab-9f8a-78b4a3337d10', '2b0bfdc1-6442-5e57-bfa1-b2b30b4b55aa', 'Nadjib M.', 5, 'Très bon technicien, il conseille bien.', 'Installation éclairage LED', 2000, 'published', '2026-06-28T10:00:00Z'),
  ('f40131ca-1c13-5055-b5fc-33570ee35703', '2b0bfdc1-6442-5e57-bfa1-b2b30b4b55aa', 'Wassim T.', 4, 'Bon travail, prix correct.', 'Pose de spots / lustre', 1800, 'published', '2026-03-17T10:00:00Z'),
  ('a9855ba6-cb56-50cb-b07d-de8398990b9b', 'ab0490ad-714c-58c7-a170-db3af4f95ae7', 'Imane C.', 4, 'Pas cher et travail correct pour le prix.', 'Peinture murale', 18000, 'published', '2026-07-19T10:00:00Z'),
  ('ff0ea914-0299-5346-b077-087b91de877d', 'ab0490ad-714c-58c7-a170-db3af4f95ae7', 'Redouane S.', 4, 'Bon rapport qualité/prix, ponctuel.', 'Peinture plafond', 12000, 'published', '2026-05-09T10:00:00Z'),
  ('543bda7d-58eb-52a7-98ca-40acf699cc60', '601a4232-e863-5b67-9f46-4badaea60c54', 'Ramzi B.', 5, 'Équipe sérieuse, chantier propre. Carrelage parfait.', 'Pose de carrelage', 55000, 'published', '2026-08-30T10:00:00Z'),
  ('6883a08c-1eca-56a8-99e1-83ea3f815f9a', '601a4232-e863-5b67-9f46-4badaea60c54', 'Souad M.', 5, 'Rénovation complète réussie, dans les délais.', 'Chape / mortier de sol', 30000, 'published', '2026-05-16T10:00:00Z'),
  ('18fefb76-2eaa-5205-ba04-62b698e7a969', '601a4232-e863-5b67-9f46-4badaea60c54', 'Ali G.', 4, 'Bon travail, un peu bruyant mais normal pour un chantier.', 'Ouverture dans un mur', 25000, 'published', '2026-01-05T10:00:00Z'),
  ('4cc986b5-ba71-5e34-a9d5-b594bd88403e', '601a4232-e863-5b67-9f46-4badaea60c54', 'Karima D.', 5, 'Honnête et professionnel, je recommande.', 'Pose de carrelage', 48000, 'published', '2025-10-02T10:00:00Z'),
  ('9c230e90-b062-5183-b299-0282d79b2fec', '0bf35643-c769-5b2c-8512-f935e48c6364', 'Malik H.', 5, 'Chauffage installé impeccable. Très technique.', 'Installation radiateur', 11000, 'published', '2026-09-05T10:00:00Z'),
  ('6fb4ece4-792d-5d5c-b858-3ef06469a7da', '0bf35643-c769-5b2c-8512-f935e48c6364', 'Djamila K.', 4, 'Bon plombier, il explique bien.', 'Entretien chauffe-eau', 3500, 'published', '2026-06-11T10:00:00Z'),
  ('f9baccc8-f5c7-5660-9fbf-bc11dcec26fc', '0bf35643-c769-5b2c-8512-f935e48c6364', 'Anis B.', 5, 'Fuite réparée du premier coup.', 'Recherche de fuite', 4000, 'published', '2026-02-23T10:00:00Z'),
  ('a43b6801-45ab-5f38-a906-ca1b70fe7448', '03fa7de8-0662-5235-b43a-6f7ca3a17104', 'Youcef L.', 4, 'Rapide et pas cher. Bon débutant sérieux.', 'Dépannage panne électrique', 1800, 'published', '2026-08-18T10:00:00Z'),
  ('56a32d4e-5a5f-5ada-a697-c803f5795e26', '03fa7de8-0662-5235-b43a-6f7ca3a17104', 'Salima T.', 3, 'Travail correct mais il a fallu revoir une prise.', 'Pose de prise / interrupteur', 1000, 'published', '2026-06-30T10:00:00Z'),
  ('9ca55f5b-e465-5f57-9c8c-03759b808a0e', 'c67e3f06-5aec-5f65-b126-70fb184fab2c', 'Nassim R.', 5, 'Travail de finition exceptionnel, on dirait un hôtel.', 'Plâtre décoratif / staff', 85000, 'published', '2026-09-12T10:00:00Z'),
  ('9bcf5c8f-85f2-5942-b802-70202e2bd89d', 'c67e3f06-5aec-5f65-b126-70fb184fab2c', 'Ines B.', 5, 'Très soigneux, résultat magnifique.', 'Peinture murale', 70000, 'published', '2026-04-08T10:00:00Z'),
  ('3ac15398-d79b-5f3d-b1f9-e2a81554d925', 'c67e3f06-5aec-5f65-b126-70fb184fab2c', 'Tarek M.', 4, 'Prestation haut de gamme, prix en conséquence.', 'Enduit / ragréage', 40000, 'published', '2025-12-27T10:00:00Z'),
  ('f5cf255c-efc2-5858-b808-a0292dbebf45', '21d9703a-4ea0-548c-bdbd-8fc453b5e40c', 'Riad S.', 5, 'Carrelage posé rapidement et bien. Prix honnête.', 'Pose de carrelage', 40000, 'published', '2026-07-25T10:00:00Z'),
  ('66ae4d0f-0464-5011-afa3-3dc8a87cb4ab', '21d9703a-4ea0-548c-bdbd-8fc453b5e40c', 'Meriem Z.', 4, 'Bon travail, respecte les délais.', 'Construction de mur', 36000, 'published', '2026-03-02T10:00:00Z'),
  ('2d53f06a-a0a8-5966-843a-8f4dc3dd4c15', '21d9703a-4ea0-548c-bdbd-8fc453b5e40c', 'Oussama K.', 5, 'Façade refaite comme neuve.', 'Réparation de façade', 20000, 'published', '2025-11-21T10:00:00Z')
on conflict (id) do nothing;
