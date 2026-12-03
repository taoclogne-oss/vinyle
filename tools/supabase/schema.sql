-- =====================================================================
-- PHØNO — compte en ligne (lot 4, décembre 2026)
-- À coller en entier dans Supabase › SQL Editor › « New query », puis « Run ».
-- Se relance sans danger : aucune donnée n'est effacée.
-- =====================================================================
begin;

-- 1) Réglages du compte (une ligne par compte) : langue, pressage du disque, visite guidée.
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  lang text check (char_length(lang) <= 8),
  vinyl_style jsonb check (pg_column_size(vinyl_style) < 4000),
  is_first_login boolean not null default true,
  tutorial_seen boolean not null default false,
  updated_at timestamptz not null default now()
);

-- 2) Copie de tes données (coups de cœur, bacs, wishlist, XP, avis, profil) : une ligne par compte.
--    rev = numéro de version (deux appareils ne s'écrasent pas sans prévenir).
create table if not exists public.backups (
  id uuid primary key references auth.users (id) on delete cascade,
  rev integer not null default 1 check (rev > 0),
  saved_at timestamptz not null default now(),
  device text check (char_length(device) <= 40),
  format text not null check (format in ('json', 'gzip')),
  data text not null check (octet_length(data) < 5000000)
);

-- 3) Sécurité : chacun ne voit et ne modifie que SES lignes.
alter table public.profiles enable row level security;
alter table public.backups enable row level security;

drop policy if exists "profile read own" on public.profiles;
create policy "profile read own" on public.profiles
  for select to authenticated using ((select auth.uid()) = id);
drop policy if exists "profile insert own" on public.profiles;
create policy "profile insert own" on public.profiles
  for insert to authenticated with check ((select auth.uid()) = id);
drop policy if exists "profile update own" on public.profiles;
create policy "profile update own" on public.profiles
  for update to authenticated using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

drop policy if exists "backup read own" on public.backups;
create policy "backup read own" on public.backups
  for select to authenticated using ((select auth.uid()) = id);
drop policy if exists "backup insert own" on public.backups;
create policy "backup insert own" on public.backups
  for insert to authenticated with check ((select auth.uid()) = id);
drop policy if exists "backup update own" on public.backups;
create policy "backup update own" on public.backups
  for update to authenticated using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

-- 4) Accès depuis le site : seulement pour une personne connectée
--    (obligatoire pour les projets créés après le 30/05/2026).
revoke all on table public.profiles, public.backups from anon;
grant select, insert, update on table public.profiles, public.backups to authenticated;

-- 5) « Supprimer mon compte » : efface le compte, ses réglages et sa copie (par cascade).
create or replace function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'connexion requise';
  end if;
  delete from auth.users where id = auth.uid();
end;
$$;
revoke execute on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;

commit;
