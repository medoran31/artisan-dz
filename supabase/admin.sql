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
