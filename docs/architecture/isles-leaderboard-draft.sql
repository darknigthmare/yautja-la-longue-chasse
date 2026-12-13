-- =====================================================================================================================
-- BROUILLON — NE PAS APPLIQUER TEL QUEL. À RELIRE PAR L'UTILISATEUR AVANT TOUTE EXÉCUTION.
-- Classement des saisons du mode « The Isles » (docs/campagne/MODE_THE_ISLES_20261121.md, section 18.1 :
-- « honneur de saison et victoires en Chasse inversée »). Décision de l'utilisateur du 2026-12-13, réponse 21 :
-- table Supabase dédiée, SQL montré avant application.
--
-- Ce fichier n'a été exécuté sur aucune base. Aucun test ne s'y connecte.
-- Client : app/game/isles/islesSeasonLeaderboardV1.ts (createIslesLeaderboardRestTransportV1).
-- Données : `leaderboard` de app/game/data/islesSeasonsV1.json.
--
-- Ajouts seulement : une table nouvelle, son index, ses politiques RLS, ses droits et une fonction de déclencheur à
-- elle. Rien d'existant n'est modifié ni supprimé (aucun DROP, aucun ALTER d'une table existante, aucune donnée
-- touchée). Les seuls REVOKE portent sur la table créée ici.
--
-- Valeurs à garder égales à celles du JSON (tests/isles-season-leaderboard-v1.test.mjs le vérifie) :
--   250       = leaderboard.reverseWinPoints
--   24        = leaderboard.nameMaxLength
--   10000000  = leaderboard.maxHonor
--   100000    = leaderboard.maxReverseWins
--
-- Limites connues, à trancher avant application :
--   1. Le score est déclaré par le client : RLS garantit qu'un compte n'écrit que sa propre ligne et que les valeurs
--      restent dans les bornes, pas qu'elles sont honnêtes. La Bible demande une validation par le serveur des actions
--      importantes (ISLES_ACCUEIL_ECONOMIE_SUCCES, section 7) : il faudrait une fonction côté serveur qui compte
--      elle-même les prises. Hors de ce brouillon.
--   2. `display_name` est public (lu sans compte). Aucune adresse ni autre donnée du compte n'est exposée.
--      Aucun filtre de langage n'est prévu ici.
--   3. Une ligne ne baisse jamais (le déclencheur garde le meilleur honneur et le plus de victoires) : une faute qui
--      retire de l'honneur en jeu ne fait pas redescendre au classement. À confirmer.
-- =====================================================================================================================

create table if not exists public.yautja_isles_leaderboard (
  -- Clé de saison du client : « c<cycle>-<saison> », par exemple « c0-ouragan ».
  season_key   text        not null check (season_key ~ '^c-?[0-9]{1,6}-[a-z0-9-]{1,40}$'),
  user_id      uuid        not null default auth.uid() references auth.users (id) on delete cascade,
  display_name text        not null check (char_length(display_name) between 1 and 24),
  honor        integer     not null default 0 check (honor between 0 and 10000000),
  reverse_wins integer     not null default 0 check (reverse_wins between 0 and 100000),
  -- Calculé par la base : le client ne peut pas envoyer un score qui ne correspond pas à ses deux compteurs.
  score        bigint      generated always as (honor::bigint + reverse_wins::bigint * 250) stored,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  primary key (season_key, user_id)
);

comment on table public.yautja_isles_leaderboard is
  'Yautja : La Longue Chasse — classement des saisons de The Isles. Une ligne par compte et par saison.';

-- Lecture des premiers d'une saison : score, puis honneur, puis le plus ancien.
create index if not exists yautja_isles_leaderboard_rank_idx
  on public.yautja_isles_leaderboard (season_key, score desc, honor desc, updated_at asc);

-- ---------------------------------------------------------------------------------------------------------------------
-- Sécurité au niveau des lignes
-- ---------------------------------------------------------------------------------------------------------------------
alter table public.yautja_isles_leaderboard enable row level security;

-- Tout le monde lit le classement, avec ou sans compte.
create policy yautja_isles_leaderboard_select_all
  on public.yautja_isles_leaderboard
  for select
  to anon, authenticated
  using (true);

-- Un compte connecté crée sa propre ligne, et seulement la sienne.
create policy yautja_isles_leaderboard_insert_own
  on public.yautja_isles_leaderboard
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

-- Un compte connecté met à jour sa propre ligne, et seulement la sienne.
create policy yautja_isles_leaderboard_update_own
  on public.yautja_isles_leaderboard
  for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- Aucune politique DELETE : personne ne supprime de ligne par l'API. La suppression du compte emporte ses lignes
-- (on delete cascade).

-- ---------------------------------------------------------------------------------------------------------------------
-- Droits : lecture pour tous ; écriture des seules colonnes que le client a le droit de fixer.
-- (REVOKE sur la table créée ci-dessus uniquement.)
-- ---------------------------------------------------------------------------------------------------------------------
revoke all on public.yautja_isles_leaderboard from anon, authenticated;
grant select on public.yautja_isles_leaderboard to anon, authenticated;
grant insert (season_key, user_id, display_name, honor, reverse_wins) on public.yautja_isles_leaderboard to authenticated;
-- L'envoi du client est un « upsert » (POST avec on_conflict=season_key,user_id et Prefer: resolution=merge-duplicates) :
-- la mise à jour qu'il produit nomme toutes les colonnes envoyées, y compris season_key et user_id. Le droit UPDATE
-- leur est donc donné ; le déclencheur plus bas les ramène toujours à leur ancienne valeur, et la politique RLS
-- refuse toute ligne d'un autre compte. NON VÉRIFIÉ sur une vraie base : à essayer avant application.
grant update (season_key, user_id, display_name, honor, reverse_wins) on public.yautja_isles_leaderboard to authenticated;

-- ---------------------------------------------------------------------------------------------------------------------
-- Une ligne ne baisse jamais, et ses dates sont celles du serveur.
-- ---------------------------------------------------------------------------------------------------------------------
create function public.yautja_isles_leaderboard_keep_best()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.season_key   := old.season_key;
  new.user_id      := old.user_id;
  new.created_at   := old.created_at;
  new.honor        := greatest(old.honor, new.honor);
  new.reverse_wins := greatest(old.reverse_wins, new.reverse_wins);
  if new.honor = old.honor and new.reverse_wins = old.reverse_wins then
    new.updated_at := old.updated_at;  -- un simple changement de nom ne fait pas perdre le rang d'ancienneté
  else
    new.updated_at := now();
  end if;
  return new;
end;
$$;

create trigger yautja_isles_leaderboard_keep_best_trg
  before update on public.yautja_isles_leaderboard
  for each row
  execute function public.yautja_isles_leaderboard_keep_best();

-- ---------------------------------------------------------------------------------------------------------------------
-- Vérifications à faire à la main après application (dans une base d'essai d'abord) :
--   select * from public.yautja_isles_leaderboard where season_key = 'c0-ouragan'
--     order by score desc, honor desc, updated_at asc limit 50;                      -- lecture sans compte : permise
--   insert ... avec le user_id d'un autre compte                                      -- doit être refusé par RLS
--   update ... set honor = honor - 100                                                -- la ligne ne doit pas baisser
--   insert ... (score) values (...)                                                   -- doit être refusé (colonne générée)
-- ---------------------------------------------------------------------------------------------------------------------
