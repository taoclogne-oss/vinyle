-- =====================================================================
-- PHØNO — Communauté publique (décembre 2026)
-- À coller en entier dans Supabase › SQL Editor › « New query », puis « Run ».
-- Se relance sans danger : aucune donnée n'est effacée.
-- Choix de Tao (04/12/2026) : lecture ouverte à tous ; publier, signaler, bloquer = compte ;
-- photo de profil visible ; avis masqué automatiquement après 3 signalements ; Tao modère.
-- =====================================================================
begin;

-- 1) Profil public : pseudo unique, photo, grade (une ligne par compte qui publie).
--    La photo n'est jamais une adresse libre : c'est le fichier avatars/<id>.jpg, photo_v = sa version.
create table if not exists public.pub_profiles (
  id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  pseudo text not null check (char_length(pseudo) between 3 and 24 and pseudo = btrim(pseudo) and pseudo !~ '[[:cntrl:]<>"\\]'),
  photo_v integer check (photo_v is null or photo_v > 0),
  photo_hidden boolean not null default false,
  grade text check (char_length(grade) <= 30),
  grade_i smallint not null default 0 check (grade_i between 0 and 6),
  variety smallint not null default 0 check (variety between 0 and 100),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index if not exists pub_profiles_pseudo_unique on public.pub_profiles (lower(pseudo));

-- 2) Avis publics : un par disque (ou par morceau) et par personne.
--    item_key = clé du disque calculée par l'appli (artiste + titre + morceau, sans accents ni majuscules).
create table if not exists public.pub_reviews (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.pub_profiles (id) on delete cascade,
  item_key text not null check (char_length(item_key) between 3 and 320),
  artist text not null check (char_length(artist) between 1 and 80),
  title text not null check (char_length(title) between 1 and 120),
  track text check (track is null or char_length(track) between 1 and 120),
  year smallint check (year is null or year between 1900 and 2100),
  cover text check (cover is null or (char_length(cover) <= 400 and cover ~ '^https://([a-z0-9-]+\.)*(mzstatic\.com|dzcdn\.net)/[^[:space:]"''<>\\]+$')),
  note numeric(3,1) not null check (note between 0 and 10 and note * 2 = round(note * 2)),
  body text not null default '' check (char_length(body) <= 600),
  hidden boolean not null default false,
  reports smallint not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, item_key)
);
create index if not exists pub_reviews_recent on public.pub_reviews (created_at desc) where not hidden;
create index if not exists pub_reviews_user on public.pub_reviews (user_id, created_at desc);

-- 3) Signalements (un seul par personne et par avis / profil) et blocages.
create table if not exists public.pub_reports (
  id bigint generated always as identity primary key,
  reporter uuid not null default auth.uid() references auth.users (id) on delete cascade,
  review_id uuid references public.pub_reviews (id) on delete cascade,
  profile_id uuid references public.pub_profiles (id) on delete cascade,
  reason text not null check (reason in ('spam', 'offensive', 'hate', 'sexual', 'other')),
  created_at timestamptz not null default now(),
  check ((review_id is null) <> (profile_id is null))
);
create unique index if not exists pub_reports_one_review on public.pub_reports (reporter, review_id) where review_id is not null;
create unique index if not exists pub_reports_one_profile on public.pub_reports (reporter, profile_id) where profile_id is not null;

create table if not exists public.pub_blocks (
  blocker uuid not null default auth.uid() references auth.users (id) on delete cascade,
  blocked uuid not null references public.pub_profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker, blocked),
  check (blocker <> blocked)
);

-- 4) Modérateurs (Tao). Personne ne peut s'y ajouter depuis le site : seulement ici, dans le SQL Editor.
create table if not exists public.pub_admins (
  user_id uuid primary key references auth.users (id) on delete cascade
);

create or replace function public.is_pub_admin()
returns boolean language sql stable security definer set search_path = ''
as $$ select exists (select 1 from public.pub_admins where user_id = auth.uid()) $$;

-- 5) Garde-fous automatiques.
--    a) dates mises à jour par le serveur ;
create or replace function public.pub_touch()
returns trigger language plpgsql set search_path = ''
as $$ begin new.updated_at := now(); if tg_op = 'UPDATE' then new.created_at := old.created_at; end if; return new; end $$;
drop trigger if exists pub_profiles_touch on public.pub_profiles;
create trigger pub_profiles_touch before insert or update on public.pub_profiles for each row execute function public.pub_touch();
drop trigger if exists pub_reviews_touch on public.pub_reviews;
create trigger pub_reviews_touch before insert or update on public.pub_reviews for each row execute function public.pub_touch();

--    b) pas plus de 20 avis publiés par 24 h et par compte, 30 signalements par 24 h ;
create or replace function public.pub_limit_reviews()
returns trigger language plpgsql security definer set search_path = ''
as $$ begin
  if (select count(*) from public.pub_reviews where user_id = new.user_id and created_at > now() - interval '24 hours') >= 20 then
    raise exception 'limite atteinte : 20 avis par jour' using errcode = 'P0001';
  end if;
  return new;
end $$;
drop trigger if exists pub_reviews_limit on public.pub_reviews;
create trigger pub_reviews_limit before insert on public.pub_reviews for each row execute function public.pub_limit_reviews();

--    c) un signalement : pas sur soi-même ; à 3 personnes différentes, l'avis (ou la photo) est masqué.
create or replace function public.pub_on_report()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare n integer;
begin
  if (select count(*) from public.pub_reports where reporter = new.reporter and created_at > now() - interval '24 hours') >= 30 then
    raise exception 'limite atteinte : 30 signalements par jour' using errcode = 'P0001';
  end if;
  if new.review_id is not null then
    if exists (select 1 from public.pub_reviews where id = new.review_id and user_id = new.reporter) then
      raise exception 'impossible de signaler son propre avis' using errcode = 'P0001';
    end if;
    select count(*) + 1 into n from public.pub_reports where review_id = new.review_id;
    update public.pub_reviews set reports = n, hidden = (hidden or n >= 3) where id = new.review_id;
  else
    if new.profile_id = new.reporter then
      raise exception 'impossible de signaler son propre profil' using errcode = 'P0001';
    end if;
    select count(*) + 1 into n from public.pub_reports where profile_id = new.profile_id;
    if n >= 3 then update public.pub_profiles set photo_hidden = true where id = new.profile_id; end if;
  end if;
  return new;
end $$;
drop trigger if exists pub_reports_count on public.pub_reports;
create trigger pub_reports_count before insert on public.pub_reports for each row execute function public.pub_on_report();

-- 6) Règles de sécurité (RLS).
alter table public.pub_profiles enable row level security;
alter table public.pub_reviews enable row level security;
alter table public.pub_reports enable row level security;
alter table public.pub_blocks enable row level security;
alter table public.pub_admins enable row level security;

-- profils : lisibles par tous ; chacun crée et modifie le sien
drop policy if exists "pub profiles read" on public.pub_profiles;
create policy "pub profiles read" on public.pub_profiles for select to anon, authenticated using (true);
drop policy if exists "pub profiles insert own" on public.pub_profiles;
create policy "pub profiles insert own" on public.pub_profiles for insert to authenticated with check ((select auth.uid()) = id);
drop policy if exists "pub profiles update own" on public.pub_profiles;
create policy "pub profiles update own" on public.pub_profiles for update to authenticated using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

-- avis : visibles par tous sauf masqués ; l'auteur voit les siens même masqués ; jamais ceux des personnes que j'ai bloquées
drop policy if exists "pub reviews read anon" on public.pub_reviews;
create policy "pub reviews read anon" on public.pub_reviews for select to anon using (not hidden);
drop policy if exists "pub reviews read" on public.pub_reviews;
create policy "pub reviews read" on public.pub_reviews for select to authenticated using (
  (not hidden or user_id = (select auth.uid()) or (select public.is_pub_admin()))
  and not exists (select 1 from public.pub_blocks b where b.blocker = (select auth.uid()) and b.blocked = pub_reviews.user_id));
drop policy if exists "pub reviews insert own" on public.pub_reviews;
create policy "pub reviews insert own" on public.pub_reviews for insert to authenticated with check ((select auth.uid()) = user_id);
drop policy if exists "pub reviews update own" on public.pub_reviews;
create policy "pub reviews update own" on public.pub_reviews for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
drop policy if exists "pub reviews delete own" on public.pub_reviews;
create policy "pub reviews delete own" on public.pub_reviews for delete to authenticated using ((select auth.uid()) = user_id);

-- signalements : je crée les miens et je ne vois que les miens (Tao voit tout par la fonction de modération)
drop policy if exists "pub reports insert own" on public.pub_reports;
create policy "pub reports insert own" on public.pub_reports for insert to authenticated with check ((select auth.uid()) = reporter);
drop policy if exists "pub reports read own" on public.pub_reports;
create policy "pub reports read own" on public.pub_reports for select to authenticated using ((select auth.uid()) = reporter);

-- blocages : seulement les miens
drop policy if exists "pub blocks own" on public.pub_blocks;
create policy "pub blocks own" on public.pub_blocks for all to authenticated using ((select auth.uid()) = blocker) with check ((select auth.uid()) = blocker);

-- modérateurs : chacun peut seulement savoir s'il en est un
drop policy if exists "pub admins self" on public.pub_admins;
create policy "pub admins self" on public.pub_admins for select to authenticated using ((select auth.uid()) = user_id);

-- 7) Droits par colonne : ce que le site peut écrire. Jamais « hidden », « reports », « photo_hidden » ni les dates.
revoke all on table public.pub_profiles, public.pub_reviews, public.pub_reports, public.pub_blocks, public.pub_admins from anon, authenticated;
grant select on table public.pub_profiles, public.pub_reviews to anon, authenticated;
grant insert (id, pseudo, photo_v, grade, grade_i, variety) on table public.pub_profiles to authenticated;
grant update (pseudo, photo_v, grade, grade_i, variety) on table public.pub_profiles to authenticated;
grant insert (user_id, item_key, artist, title, track, year, cover, note, body) on table public.pub_reviews to authenticated;
grant update (artist, title, track, year, cover, note, body) on table public.pub_reviews to authenticated;
grant delete on table public.pub_reviews to authenticated;
grant select, insert (reporter, review_id, profile_id, reason) on table public.pub_reports to authenticated;
grant select, insert (blocker, blocked), delete on table public.pub_blocks to authenticated;
grant select on table public.pub_admins to authenticated;

-- 8) Modération (Tao seulement) : liste des signalements, rétablir / masquer, supprimer.
create or replace function public.mod_queue()
returns table (kind text, target uuid, author uuid, pseudo text, artist text, title text, track text, body text,
               hidden boolean, reports bigint, reasons text[], last_at timestamptz)
language plpgsql stable security definer set search_path = ''
as $$ begin
  if not public.is_pub_admin() then raise exception 'réservé à la modération' using errcode = '42501'; end if;
  return query
    select 'review'::text, r.id, r.user_id, p.pseudo, r.artist, r.title, r.track, r.body, r.hidden,
           count(x.id), array_agg(distinct x.reason), max(x.created_at)
      from public.pub_reports x join public.pub_reviews r on r.id = x.review_id join public.pub_profiles p on p.id = r.user_id
      group by r.id, p.pseudo
    union all
    select 'profile'::text, p.id, p.id, p.pseudo, null, null, null, null, p.photo_hidden,
           count(x.id), array_agg(distinct x.reason), max(x.created_at)
      from public.pub_reports x join public.pub_profiles p on p.id = x.profile_id
      group by p.id
    order by 12 desc;
end $$;

create or replace function public.mod_set_hidden(kind text, target uuid, hide boolean)
returns void language plpgsql security definer set search_path = ''
as $$ begin
  if not public.is_pub_admin() then raise exception 'réservé à la modération' using errcode = '42501'; end if;
  if kind = 'review' then
    update public.pub_reviews set hidden = hide where id = target;
    if not hide then delete from public.pub_reports where review_id = target; update public.pub_reviews set reports = 0 where id = target; end if;
  elsif kind = 'profile' then
    update public.pub_profiles set photo_hidden = hide where id = target;
    if not hide then delete from public.pub_reports where profile_id = target; end if;
  else raise exception 'type inconnu'; end if;
end $$;

create or replace function public.mod_delete_review(target uuid)
returns void language plpgsql security definer set search_path = ''
as $$ begin
  if not public.is_pub_admin() then raise exception 'réservé à la modération' using errcode = '42501'; end if;
  delete from public.pub_reviews where id = target;
end $$;

revoke execute on function public.mod_queue(), public.mod_set_hidden(text, uuid, boolean), public.mod_delete_review(uuid) from public, anon;
grant execute on function public.mod_queue(), public.mod_set_hidden(text, uuid, boolean), public.mod_delete_review(uuid) to authenticated;
revoke execute on function public.pub_limit_reviews(), public.pub_on_report(), public.pub_touch() from public, anon, authenticated;
grant execute on function public.is_pub_admin() to anon, authenticated;

-- 9) Photos de profil : dossier public « avatars », un fichier par compte (<id>.jpg), 300 Ko maximum, images seulement.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', true, 307200, array['image/jpeg', 'image/webp', 'image/png'])
on conflict (id) do update set public = true, file_size_limit = 307200, allowed_mime_types = array['image/jpeg', 'image/webp', 'image/png'];

drop policy if exists "avatar read own" on storage.objects;
create policy "avatar read own" on storage.objects for select to authenticated
  using (bucket_id = 'avatars' and name = (select auth.uid())::text || '.jpg');
drop policy if exists "avatar insert own" on storage.objects;
create policy "avatar insert own" on storage.objects for insert to authenticated
  with check (bucket_id = 'avatars' and name = (select auth.uid())::text || '.jpg');
drop policy if exists "avatar update own" on storage.objects;
create policy "avatar update own" on storage.objects for update to authenticated
  using (bucket_id = 'avatars' and name = (select auth.uid())::text || '.jpg')
  with check (bucket_id = 'avatars' and name = (select auth.uid())::text || '.jpg');
drop policy if exists "avatar delete own" on storage.objects;
create policy "avatar delete own" on storage.objects for delete to authenticated
  using (bucket_id = 'avatars' and name = (select auth.uid())::text || '.jpg');

commit;

-- =====================================================================
-- 10) À FAIRE UNE SEULE FOIS, APRÈS le « Run » ci-dessus : te déclarer modérateur.
--     Remplace ton-adresse@exemple.fr par l'e-mail de TON compte PHØNO, sélectionne
--     seulement la ligne ci-dessous, puis « Run ».
-- insert into public.pub_admins (user_id) select id from auth.users where email = 'ton-adresse@exemple.fr' on conflict do nothing;
-- =====================================================================
