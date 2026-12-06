-- =====================================================================
-- COMPTEUR DE VISITES ANONYME (point 11, 06/12/2026)
-- À coller une fois dans Supabase : « Éditeur SQL » → « Nouvelle requête » → coller → « Exécuter ».
-- · L'appli appelle count_visit() une fois par jour et par téléphone : seulement « +1 aujourd'hui ».
-- · Aucune colonne sur la personne (ni identifiant, ni IP, ni appareil). Juste : jour → nombre.
-- · Personne ne peut lire ni modifier la table depuis l'appli (RLS sans règle) ; toi tu la vois dans
--   « Éditeur de tables » → visits, ou avec la requête « tableau de bord » en bas de ce fichier.
-- =====================================================================
create table if not exists public.visits (
  day date primary key,
  n integer not null default 0
);
alter table public.visits enable row level security;   -- aucune règle = aucun accès depuis l'appli
revoke all on public.visits from anon, authenticated;

create or replace function public.count_visit() returns void
language sql security definer set search_path = public as $$
  insert into public.visits(day, n) values ((now() at time zone 'Europe/Paris')::date, 1)
  on conflict (day) do update set n = visits.n + 1;
$$;
revoke all on function public.count_visit() from public;
grant execute on function public.count_visit() to anon, authenticated;

-- =====================================================================
-- TABLEAU DE BORD (à garder dans l'Éditeur SQL : « Enregistrer » sous le nom « Stats Tuneaway »,
-- puis « Exécuter » quand tu veux voir tes chiffres). Ne crée rien, ne fait que lire.
-- =====================================================================
-- select
--   (select coalesce(n, 0) from public.visits where day = (now() at time zone 'Europe/Paris')::date) as "visiteurs aujourd'hui",
--   (select coalesce(sum(n), 0) from public.visits where day > (now() at time zone 'Europe/Paris')::date - 7)  as "visites 7 jours",
--   (select coalesce(sum(n), 0) from public.visits where day > (now() at time zone 'Europe/Paris')::date - 30) as "visites 30 jours",
--   (select count(*) from auth.users)          as "comptes",
--   (select count(*) from public.pub_profiles) as "profils Communauté",
--   (select count(*) from public.pub_reviews)  as "avis publiés";
