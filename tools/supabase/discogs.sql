-- =====================================================================
-- PHØNO — liaison des comptes Discogs (décembre 2026)
-- À coller en entier dans Supabase › SQL Editor › « New query », puis « Run ».
-- Se relance sans danger : aucune donnée n'est effacée.
-- Une salle d'attente de quelques minutes : pendant qu'une personne autorise PHØNO sur Discogs,
-- le relais (fonction « clever-api ») y range un jeton CHIFFRÉ, que l'appli vient chercher une seule fois.
-- Personne d'autre ne peut la lire : ni les visiteurs, ni les comptes PHØNO. Seul le relais y accède.
-- =====================================================================
begin;

create table if not exists public.dgs_pending (
  n text primary key check (n ~ '^[A-Za-z0-9_-]{20,64}$'),
  rts text check (char_length(rts) <= 1000),
  blob text check (char_length(blob) <= 2000),
  username text check (char_length(username) <= 100),
  created_at timestamptz not null default now()
);

alter table public.dgs_pending enable row level security;
-- aucune règle d'accès : la table est fermée à tout le monde sauf au relais (clé serveur)
revoke all on public.dgs_pending from anon, authenticated;
-- le relais passe par la clé serveur (rôle service_role) : il lui faut ce droit explicite
grant select, insert, update, delete on public.dgs_pending to service_role;

commit;
