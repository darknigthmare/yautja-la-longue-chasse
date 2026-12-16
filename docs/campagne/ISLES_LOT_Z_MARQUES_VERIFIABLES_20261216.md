# The Isles — lot Z : marques de retour vérifiables côté serveur

*16 décembre 2026 · Story ISLES-LOT-Z.* Suite du [lot V](ISLES_LOT_V_INFESTATION_DUEL_20261216.md) (marques de retour du
mode « Humains contre yautja », `app/game/isles/islesRoomModesV1.ts`).

> **État : migration appliquée le 16 décembre 2026**, après relecture du SQL par l'utilisateur (migration
> `yautja_isles_return_marks_z`). Le SQL ci-dessous est une copie exacte du fichier de migration. Avec les nouveaux
> éléments, l'analyse de sécurité Supabase ne signale que les deux cas prévus : trois tables sans politique, accessibles
> uniquement par les fonctions, et des fonctions SECURITY DEFINER appelables par les comptes connectés (aucune par `anon`).
> La recette à deux navigateurs avec de vrais comptes reste à faire.

## 1. Le problème

Depuis le lot V, un humain rendu et épargné jusqu'à la fin d'une manche gagne une **marque de retour** (au plus
`returnMarkMax` = 3). Sa prochaine manche gagnée comme humain rapporte `returnWinHonor` (50) par marque ; le yautja qui prend
le trophée d'un humain **armé** revenu avec N marques gagne `returnHuntHonor` (25) × N.

Aujourd'hui, la marque vit dans la sauvegarde locale (`asymReturnV1`, `islesSaveV1.ts`). Le joueur la **déclare** avec son
siège (`asymSeat.marks`) et le doyen la plafonne à 3 (`islesAsymMarksOfV1`). Un client modifié peut donc annoncer 3 marques
sans jamais s'être rendu. Cela gonfle la prime du yautja et l'enjeu affiché aux autres joueurs.

## 2. Ce qui existe déjà

- **Salle en ligne** : Supabase Realtime (WebSocket brut, clé publiable, `islesRealtimeV1.ts`). Les identifiants de
  présence (`hunterId`) sont tirés au hasard à chaque partie et ne sont **pas** liés à un compte.
- **Compte** : Supabase Auth via REST (`app/game/systems/cloudAccountRestV71.ts`). La session (`CloudSessionV71`, jeton
  d'accès) est rangée dans `localStorage` sous `yautja-long-hunt.cloud.session-v71`.
- **Migrations** : `supabase/migrations/`. Le seul précédent (`20261001235556_yautja_cloud_saves_v71.sql`) fixe le style :
  ajouts seulement, tables `yautja_*`, RLS, `revoke all ... from anon, authenticated` puis droits minimaux, fonctions avec
  `set search_path = ''`.

## 3. Conception

### 3.1 Principe

Le compteur de marques vit dans une table que **personne ne peut modifier directement**. Seules quatre fonctions
`SECURITY DEFINER` le lisent ou le changent, et chacune vérifie qui l'appelle.

Une manche vérifiée a un identifiant aléatoire (`match_id`, UUID tiré par le doyen). Les identifiants de compte ne
circulent jamais sur le canal de la salle. Le serveur relie lui-même un siège (`hunterId`) au compte qui l'a déclaré.

### 3.2 Déroulé d'une manche

1. **Ouverture (doyen)** : en mode asymétrique, si le doyen est connecté, il appelle
   `yautja_isles_return_match_open(match_id, room)` et le serveur l'enregistre comme hôte. Le doyen annonce `match_id` sur
   le canal (nouveau message `asymVerify`, ignoré par les clients plus anciens).
2. **Inscription (chaque joueur connecté)** : à réception de `asymVerify`, le joueur appelle
   `yautja_isles_return_marks_join(match_id, hunterId)`. Le serveur range son compteur **actuel** dans une entrée
   (match, siège) → compte. Un compte a au plus un siège par manche ; un siège a au plus un compte.
3. **Contrôle (doyen)** : `yautja_isles_return_marks_check(match_id)` renvoie la liste (siège, marques), **sans** les
   identifiants de compte. Le doyen remplace les marques déclarées des sièges par celles du serveur. Ces marques passent
   ensuite dans l'instantané de la manche, comme au lot V.
4. **Règlement (doyen, une seule fois)** : à `asymResult`, le doyen appelle
   `yautja_isles_return_marks_settle(match_id, épargnés[], joués[])`. Les deux listes sont calculées par la même règle que
   `islesAsymReturnV1` :
   - **épargné** (humain rendu, en jeu à la fin, couteau jamais dégainé) : **+1** marque, au plus 3 (`grant`) ;
   - **joué** (humain qui a joué jusqu'au résultat sans être épargné) : marques remises à **0** (`spend`) ;
   - **ni l'un ni l'autre** (yautja, abandon) : rien ne change.
   Chaque changement écrit une ligne dans le journal `yautja_isles_return_mark_events`, qui n'accepte que des ajouts.
5. **Signe de vie et transfert d'hôte** : l'hôte appelle `check` toutes les `checkSeconds` au salon et toutes les
   `heartbeatSeconds` (20 s) pendant la manche ; chaque appel met à jour `host_seen_at`. Si le doyen part et qu'un autre
   reprend la manche (règle du lot O), le nouveau doyen n'est pas l'hôte du serveur. À la fin de la manche, il appelle
   `yautja_isles_return_match_transfer_host(match_id)` toutes les `transferRetrySeconds` (au plus `transferAttempts` fois).
   Le serveur n'accepte que si l'appelant est inscrit à la manche, que la manche n'est pas réglée et que l'hôte est muet
   depuis 60 s. Il désigne alors le compte inscrit le plus ancien (première inscription, puis siège) qui n'a jamais été
   hôte de cette manche, journalise le transfert et renvoie son siège. Le doyen l'annonce (`asymVerify` avec ce siège) ; le
   client désigné règle la manche avec la liste qu'il a gardée de `asymResult`.

La prime d'honneur de victoire (`returnWinHonor` × marques) reste calculée sur le client, comme tout l'honneur du jeu.
Ce qui devient vérifiable, c'est le **nombre de marques** que les autres joueurs voient et que le yautja touche.

### 3.3 Hors ligne, sans compte, ou si le serveur ne répond pas

- **Salle locale, joueur non connecté, ou option coupée dans les données** : comportement du lot V inchangé (marques
  déclarées, plafonnées à 3). Le salon les marque **« non vérifié »**.
- **Doyen connecté, joueur non inscrit** (pas de compte, échec réseau) : **0 marque** (`unverifiedSeat: "zero"`, décision
  de l'utilisateur), affiché « non vérifié ».
- **Échec réseau ou délai dépassé** : on revient au mode « non vérifié » pour cette manche ; le jeu continue.

### 3.4 Réglages (données, jamais dans le code)

Nouveau fichier `app/game/data/islesReturnMarksV1.json` :

| Clé | Valeur de départ | Rôle |
| --- | --- | --- |
| `verify` | `true` | active la vérification en ligne |
| `unverifiedSeat` | `"zero"` | marques d'un siège non inscrit quand le doyen vérifie (`"zero"` ou `"cap"`) |
| `checkSeconds` | `2` | délai minimal entre deux contrôles du doyen au salon |
| `heartbeatSeconds` | `20` | signe de vie de l'hôte pendant la manche (au plus la moitié de `hostSilentSeconds`) |
| `transferRetrySeconds` / `transferAttempts` | `15` / `8` | nouvelles tentatives de reprise de l'hôte |
| `timeoutMs` | `5000` | délai maximal d'un appel au serveur |
| `labels.verified` / `labels.unverified` | « vérifié » / « non vérifié » | libellés du salon |

Les limites côté serveur (3 marques, 2 h de validité, 120 s minimum avant le règlement, 20 manches par heure et par hôte,
60 s de silence avant un transfert, 5 transferts par manche, 10 demandes de transfert par compte et par heure)
sont des constantes du SQL. Elles sont recopiées dans le JSON pour l'affichage et les tests, et un test vérifie que les
deux sources concordent.

## 4. SQL à relire (non appliqué)

Fichier : `supabase/migrations/20261216120000_yautja_isles_return_marks_z.sql`. Copie exacte :

```sql
-- Lot Z (Story ISLES-LOT-Z): verifiable return marks of The Isles (docs/campagne/ISLES_LOT_Z_MARQUES_VERIFIABLES_20261216.md).
-- Additive Yautja-only storage. No existing table, auth setting or other game's table changes.
-- Applied to the Yautja Supabase project on 2026-12-16 (migration yautja_isles_return_marks_z), after the user reviewed this SQL.
-- Server limits (mirrored in app/game/data/islesReturnMarksV1.json "server", checked by tests/isles-lot-z-marques-verifiables.test.mjs):
--   maxMarks 3 · matchHours 2 · settleMinSeconds 120 · opensPerHour 20 · hostSilentSeconds 60 · transfersPerMatch 5 · transfersPerHour 10

-- The counter: each account reads its own row; nobody writes it directly.
create table public.yautja_isles_return_marks (
 user_id uuid primary key references auth.users(id) on delete cascade,
 marks smallint not null default 0 check (marks between 0 and 3),
 updated_at timestamptz not null default now()
);

-- Verified matches: one host (the signed-in eldest), the room code, the host's last sign of life, one settlement.
create table public.yautja_isles_return_matches (
 match_id uuid primary key,
 host_id uuid not null references auth.users(id) on delete cascade,
 room text not null check (room ~ '^[A-HJ-NP-Z2-9]{6}$'),
 opened_at timestamptz not null default now(),
 host_seen_at timestamptz not null default now(),
 transfers smallint not null default 0 check (transfers between 0 and 5),
 settled_at timestamptz
);
create index yautja_isles_return_matches_host_idx on public.yautja_isles_return_matches (host_id, opened_at desc);

-- Who holds which seat: the server binds the seat to the account; the room channel never sees the account.
create table public.yautja_isles_return_mark_entries (
 match_id uuid not null references public.yautja_isles_return_matches(match_id) on delete cascade,
 seat text not null check (char_length(seat) between 1 and 64),
 user_id uuid not null references auth.users(id) on delete cascade,
 marks smallint not null check (marks between 0 and 3),
 joined_at timestamptz not null default now(),
 primary key (match_id, seat),
 unique (match_id, user_id)
);

-- Append-only log of mark changes: at most one event per account and per match.
create table public.yautja_isles_return_mark_events (
 id bigint generated always as identity primary key,
 match_id uuid not null references public.yautja_isles_return_matches(match_id) on delete cascade,
 user_id uuid not null references auth.users(id) on delete cascade,
 granted_by uuid not null references auth.users(id) on delete cascade,
 kind text not null check (kind in ('grant', 'spend')),
 marks_before smallint not null check (marks_before between 0 and 3),
 marks_after smallint not null check (marks_after between 0 and 3),
 created_at timestamptz not null default now(),
 unique (match_id, user_id)
);

-- Append-only log of host transfers.
create table public.yautja_isles_return_host_transfers (
 id bigint generated always as identity primary key,
 match_id uuid not null references public.yautja_isles_return_matches(match_id) on delete cascade,
 from_host uuid not null references auth.users(id) on delete cascade,
 to_host uuid not null references auth.users(id) on delete cascade,
 requested_by uuid not null references auth.users(id) on delete cascade,
 created_at timestamptz not null default now()
);
create index yautja_isles_return_host_transfers_requester_idx on public.yautja_isles_return_host_transfers (requested_by, created_at desc);
create index yautja_isles_return_host_transfers_match_idx on public.yautja_isles_return_host_transfers (match_id);

alter table public.yautja_isles_return_marks enable row level security;
alter table public.yautja_isles_return_matches enable row level security;
alter table public.yautja_isles_return_mark_entries enable row level security;
alter table public.yautja_isles_return_mark_events enable row level security;
alter table public.yautja_isles_return_host_transfers enable row level security;
revoke all on public.yautja_isles_return_marks from anon, authenticated;
revoke all on public.yautja_isles_return_matches from anon, authenticated;
revoke all on public.yautja_isles_return_mark_entries from anon, authenticated;
revoke all on public.yautja_isles_return_mark_events from anon, authenticated;
revoke all on public.yautja_isles_return_host_transfers from anon, authenticated;
grant select on public.yautja_isles_return_marks to authenticated;
grant select on public.yautja_isles_return_mark_events to authenticated;
create policy yautja_isles_return_marks_select_own on public.yautja_isles_return_marks
 for select to authenticated using ((select auth.uid()) = user_id);
create policy yautja_isles_return_mark_events_select_own on public.yautja_isles_return_mark_events
 for select to authenticated using ((select auth.uid()) = user_id);
-- No policy and no grant on matches, entries and host transfers: only the functions below touch them.

-- The logs refuse any update. Deletion stays possible for the sole cascade of a deleted account (no client has DELETE).
create function public.yautja_isles_return_log_frozen_z() returns trigger
language plpgsql security invoker set search_path = '' as $$
begin
 raise exception 'Isles return logs are append-only' using errcode = '42501';
end;
$$;
revoke all on function public.yautja_isles_return_log_frozen_z() from public, anon, authenticated;
create trigger yautja_isles_return_mark_events_frozen_z before update on public.yautja_isles_return_mark_events
 for each row execute function public.yautja_isles_return_log_frozen_z();
create trigger yautja_isles_return_host_transfers_frozen_z before update on public.yautja_isles_return_host_transfers
 for each row execute function public.yautja_isles_return_log_frozen_z();

-- 1. The signed-in eldest opens a verified match (at most 20 per hour).
create function public.yautja_isles_return_match_open(p_match uuid, p_room text) returns void
language plpgsql security definer set search_path = '' as $$
declare
 v_uid uuid := auth.uid();
begin
 if v_uid is null then raise exception 'Not signed in' using errcode = '42501'; end if;
 if p_match is null or p_room is null or p_room !~ '^[A-HJ-NP-Z2-9]{6}$' then
  raise exception 'Invalid match' using errcode = '22023';
 end if;
 if (select count(*) from public.yautja_isles_return_matches m
     where m.host_id = v_uid and m.opened_at > pg_catalog.now() - interval '1 hour') >= 20 then
  raise exception 'Too many matches' using errcode = '54000';
 end if;
 insert into public.yautja_isles_return_matches (match_id, host_id, room) values (p_match, v_uid, p_room);
end;
$$;

-- 2. A signed-in player registers its seat; returns its current marks. A join of the host is also its sign of life.
create function public.yautja_isles_return_marks_join(p_match uuid, p_seat text) returns smallint
language plpgsql security definer set search_path = '' as $$
declare
 v_uid uuid := auth.uid();
 v_marks smallint;
begin
 if v_uid is null then raise exception 'Not signed in' using errcode = '42501'; end if;
 if p_seat is null or char_length(p_seat) not between 1 and 64 then
  raise exception 'Invalid seat' using errcode = '22023';
 end if;
 perform 1 from public.yautja_isles_return_matches m
  where m.match_id = p_match and m.settled_at is null and m.opened_at > pg_catalog.now() - interval '2 hours';
 if not found then raise exception 'Unknown or closed match' using errcode = 'P0002'; end if;
 update public.yautja_isles_return_matches set host_seen_at = pg_catalog.clock_timestamp()
  where match_id = p_match and host_id = v_uid;
 select e.marks into v_marks from public.yautja_isles_return_mark_entries e
  where e.match_id = p_match and e.user_id = v_uid and e.seat = p_seat;
 if found then return v_marks; end if;
 v_marks := coalesce((select r.marks from public.yautja_isles_return_marks r where r.user_id = v_uid), 0);
 -- Another seat for this account, or this seat for another account: refused (unique_violation).
 insert into public.yautja_isles_return_mark_entries (match_id, seat, user_id, marks)
  values (p_match, p_seat, v_uid, v_marks);
 return v_marks;
end;
$$;

-- 3. The host reads the marks of the registered seats (never the accounts). Also its heartbeat.
create function public.yautja_isles_return_marks_check(p_match uuid)
returns table (seat text, marks smallint)
language plpgsql security definer set search_path = '' as $$
begin
 update public.yautja_isles_return_matches m set host_seen_at = pg_catalog.clock_timestamp()
  where m.match_id = p_match and m.host_id = auth.uid() and auth.uid() is not null;
 if not found then raise exception 'Not the host of this match' using errcode = '42501'; end if;
 return query select e.seat, e.marks from public.yautja_isles_return_mark_entries e
  where e.match_id = p_match order by e.seat;
end;
$$;

-- 4. The host settles the match, once, at least 120 s after it opened.
--    Spared: +1 (at most 3), never for the host itself. Played: back to 0 (the host spends, Q1 of the doc).
create function public.yautja_isles_return_marks_settle(p_match uuid, p_spared text[], p_played text[])
returns integer
language plpgsql security definer set search_path = '' as $$
declare
 v_uid uuid := auth.uid();
 v_match public.yautja_isles_return_matches%rowtype;
 v_entry record;
 v_before smallint;
 v_after smallint;
 v_kind text;
 v_count integer := 0;
begin
 if v_uid is null then raise exception 'Not signed in' using errcode = '42501'; end if;
 select * into v_match from public.yautja_isles_return_matches m where m.match_id = p_match for update;
 if not found or v_match.host_id <> v_uid then
  raise exception 'Not the host of this match' using errcode = '42501';
 end if;
 if v_match.settled_at is not null then raise exception 'Match already settled' using errcode = '23505'; end if;
 if v_match.opened_at > pg_catalog.now() - interval '120 seconds'
   or v_match.opened_at < pg_catalog.now() - interval '2 hours' then
  raise exception 'Match outside its settlement window' using errcode = '22023';
 end if;
 if coalesce(cardinality(p_spared), 0) + coalesce(cardinality(p_played), 0) > 6
   or coalesce(p_spared && p_played, false) then
  raise exception 'Invalid settlement' using errcode = '22023';
 end if;
 for v_entry in select e.seat, e.user_id from public.yautja_isles_return_mark_entries e
   where e.match_id = p_match and (e.seat = any (p_spared) or e.seat = any (p_played)) order by e.seat loop
  if v_entry.seat = any (p_spared) and v_entry.user_id = v_uid then continue; end if;
  insert into public.yautja_isles_return_marks (user_id) values (v_entry.user_id) on conflict (user_id) do nothing;
  select r.marks into v_before from public.yautja_isles_return_marks r where r.user_id = v_entry.user_id for update;
  if v_entry.seat = any (p_spared) then
   v_kind := 'grant'; v_after := least(3, v_before + 1);
  else
   v_kind := 'spend'; v_after := 0;
  end if;
  if v_after = v_before then continue; end if;
  update public.yautja_isles_return_marks set marks = v_after, updated_at = pg_catalog.clock_timestamp()
   where user_id = v_entry.user_id;
  insert into public.yautja_isles_return_mark_events (match_id, user_id, granted_by, kind, marks_before, marks_after)
   values (p_match, v_entry.user_id, v_uid, v_kind, v_before, v_after);
  v_count := v_count + 1;
 end loop;
 update public.yautja_isles_return_matches set settled_at = pg_catalog.clock_timestamp() where match_id = p_match;
 return v_count;
end;
$$;

-- 5. Host transfer (Q3 of the doc): a registered account of an unsettled match whose host has been silent for 60 s
--    hands the match to the eldest registered account (earliest join, then seat) that has never held it. Returns the
--    seat of the new host. At most 5 transfers per match, 10 requests per account per hour; each one is logged.
create function public.yautja_isles_return_match_transfer_host(p_match uuid) returns text
language plpgsql security definer set search_path = '' as $$
declare
 v_uid uuid := auth.uid();
 v_match public.yautja_isles_return_matches%rowtype;
 v_seat text;
 v_next_seat text;
 v_next_user uuid;
begin
 if v_uid is null then raise exception 'Not signed in' using errcode = '42501'; end if;
 select * into v_match from public.yautja_isles_return_matches m where m.match_id = p_match for update;
 if not found then raise exception 'Unknown match' using errcode = 'P0002'; end if;
 select e.seat into v_seat from public.yautja_isles_return_mark_entries e where e.match_id = p_match and e.user_id = v_uid;
 if not found then raise exception 'Not registered in this match' using errcode = '42501'; end if;
 if v_match.settled_at is not null or v_match.opened_at < pg_catalog.now() - interval '2 hours' then
  raise exception 'Match closed' using errcode = '22023';
 end if;
 if v_match.host_id = v_uid then return v_seat; end if;
 if v_match.host_seen_at > pg_catalog.now() - interval '60 seconds' then
  raise exception 'Host still active' using errcode = '55000';
 end if;
 if v_match.transfers >= 5 then raise exception 'Too many transfers for this match' using errcode = '54000'; end if;
 if (select count(*) from public.yautja_isles_return_host_transfers t
     where t.requested_by = v_uid and t.created_at > pg_catalog.now() - interval '1 hour') >= 10 then
  raise exception 'Too many transfer requests' using errcode = '54000';
 end if;
 select e.seat, e.user_id into v_next_seat, v_next_user from public.yautja_isles_return_mark_entries e
  where e.match_id = p_match and e.user_id <> v_match.host_id
   and not exists (select 1 from public.yautja_isles_return_host_transfers t where t.match_id = p_match and t.from_host = e.user_id)
  order by e.joined_at, e.seat limit 1;
 if not found then raise exception 'No registered successor' using errcode = 'P0002'; end if;
 update public.yautja_isles_return_matches
  set host_id = v_next_user, host_seen_at = pg_catalog.clock_timestamp(), transfers = transfers + 1
  where match_id = p_match;
 insert into public.yautja_isles_return_host_transfers (match_id, from_host, to_host, requested_by)
  values (p_match, v_match.host_id, v_next_user, v_uid);
 return v_next_seat;
end;
$$;

revoke all on function public.yautja_isles_return_match_open(uuid, text) from public, anon;
revoke all on function public.yautja_isles_return_marks_join(uuid, text) from public, anon;
revoke all on function public.yautja_isles_return_marks_check(uuid) from public, anon;
revoke all on function public.yautja_isles_return_marks_settle(uuid, text[], text[]) from public, anon;
revoke all on function public.yautja_isles_return_match_transfer_host(uuid) from public, anon;
grant execute on function public.yautja_isles_return_match_open(uuid, text) to authenticated;
grant execute on function public.yautja_isles_return_marks_join(uuid, text) to authenticated;
grant execute on function public.yautja_isles_return_marks_check(uuid) to authenticated;
grant execute on function public.yautja_isles_return_marks_settle(uuid, text[], text[]) to authenticated;
grant execute on function public.yautja_isles_return_match_transfer_host(uuid) to authenticated;

comment on table public.yautja_isles_return_marks is 'Isles lot Z: verified return marks (0..3) per account; written only by SECURITY DEFINER functions.';
comment on table public.yautja_isles_return_mark_events is 'Isles lot Z: append-only grant/spend log, one event per account per match.';
comment on table public.yautja_isles_return_host_transfers is 'Isles lot Z: append-only log of host transfers of a verified match.';
```

## 5. Modèle de menace

| Attaque | Avant (lot V) | Après (lot Z) |
| --- | --- | --- |
| Un client modifié annonce 3 marques sans s'être rendu | Accepté (plafonné à 3) | **Refusé** : le doyen connecté prend la valeur du serveur ; un siège non inscrit a 0 marque |
| Un client écrit directement dans le compteur (REST) | — | **Refusé** : aucun droit `insert`/`update`/`delete` ; RLS en lecture seule sur sa propre ligne |
| Un joueur s'inscrit sur le siège d'un autre | — | Il ne récupère que **ses propres** marques ; le vrai joueur est refusé et passe à 0 « non vérifié » (nuisance, aucun gain) |
| Un joueur rejoue une ancienne manche réglée | — | **Refusé** : manche réglée ou âgée de plus de 2 h |
| Un hôte s'attribue une marque | Possible (sauvegarde locale) | **Refusé** : l'hôte ne peut jamais se marquer « épargné » |
| Un hôte règle deux fois ou une manche de moins de 120 s | — | **Refusé** : un seul règlement, après 120 s |
| Lire les marques ou le compte d'un autre joueur | — | **Refusé** : `check` ne répond qu'à l'hôte et ne renvoie que (siège, marques) ; le canal ne porte jamais d'identifiant de compte |
| Un joueur vole l'hôte d'une manche en cours | — | **Refusé** tant que l'hôte donne signe de vie (60 s) ; le successeur est désigné par le serveur, pas choisi par l'appelant ; 5 transferts par manche, 10 demandes par heure, tout est journalisé |
| Un joueur non inscrit demande le transfert | — | **Refusé** : seul un compte inscrit à la manche peut le demander |

**Ce qui reste fait sur parole : l'hôte (le doyen), et après un transfert le nouvel hôte.** Le serveur ne rejoue pas la
manche. Un hôte modifié peut donc :

- déclarer « épargné » un complice inscrit dans sa manche : +1 marque par manche, au plus 3. Deux comptes complices
  atteignent 3 marques en 3 manches d'au moins 120 s, avec au plus 20 manches par heure et par hôte ;
- ne pas se compter lui-même comme « joué » et garder ses marques (la dépense est faite par l'hôte au règlement :
  décision de l'utilisateur, faute de mieux sans serveur de manche) ;
- remettre à 0 les marques d'un joueur honnête de sa manche (le journal garde la trace : `granted_by`) ;
- ne jamais régler (les marques ne changent pas, comme pour un abandon) ;
- se taire volontairement 60 s pour que le serveur passe l'hôte à un complice inscrit (même pouvoir, aucun de plus).

C'est la même limite que le reste du mode asymétrique : le lot O la documente déjà (« un doyen modifié pourrait tricher »,
`IslesModeV1.tsx`, commentaire de `asymMatch`). La supprimer demanderait un serveur de manche faisant autorité (Edge
Function ou serveur dédié), hors périmètre. Les journaux permettent de repérer ensuite un hôte qui accorde trop de marques.

## 6. Code client

| Fichier | Nature | Contenu |
| --- | --- | --- |
| `supabase/migrations/20261216120000_yautja_isles_return_marks_z.sql` | nouveau | le SQL de la section 4 (non appliqué) |
| `app/game/data/islesReturnMarksV1.json` | nouveau | réglages de la section 3.4 |
| `app/game/isles/islesReturnMarksV1.ts` | nouveau | règles pures (`islesReturnSeatMarksV1`, `islesReturnLobbyMarksV1`, `islesReturnSettlementV1`), adaptateur RPC (`createIslesReturnMarksRpcV1`, `fetch` injecté, messages du serveur jamais affichés) et contrôleur d'un client (`createIslesReturnMarksControllerV1` : ouverture, inscription, contrôle et signe de vie, règlement, reprise de l'hôte) |
| `app/game/isles/islesRoomModesV1.ts` | modifié | message `asymVerify` (doyen → salle : `verify` = identifiant de la manche vérifiée, `host` = siège de l'hôte) ; champ facultatif `verified` d'un siège humain |
| `app/game/isles/islesRealtimeV1.ts` | modifié | `asymVerify` accepté par l'analyseur |
| `app/game/IslesModeV1.tsx` | modifié | session lue par `parseCloudSessionV71` (jeton expiré : non vérifié) ; contrôleur créé avec la salle ; le doyen ouvre et annonce la manche vérifiée avec le salon, résout les marques des sièges, règle à la fin ; le joueur suit `asymVerify` et sa sauvegarde locale prend la valeur du serveur ; libellé « N marque(s) de retour (vérifié / non vérifié) » au salon |
| `tests/isles-lot-z-marques-verifiables.test.mjs` | nouveau | 14 tests : concordance JSON ↔ SQL, forme de la migration, règles pures, `asymVerify`, adaptateur RPC (faux `fetch`), contrôleur (faux RPC) dont le transfert d'hôte |

Le protocole de salle reste au numéro 1 : un client sans le lot Z ignore `asymVerify` et le champ `verified`.

## 7. Décisions de l'utilisateur et points ouverts

- **Q1 → l'hôte dépense** les marques au règlement ; il ne reçoit jamais +1.
- **Q2 → 0 marque** pour un joueur non inscrit dans une manche vérifiée.
- **Q3 → transfert d'hôte** côté serveur (fonction 5), journalisé et limité.
- **Q4 → `asymReturnV1` reste une copie locale**, réécrite avec la valeur du serveur à chaque inscription.
- **Migration** : appliquée seulement après relecture du SQL par l'utilisateur.

Points ouverts :

- Une manche de moins de 120 s n'est pas réglée (marques inchangées).
- La session de compte n'est pas rafraîchie par le mode des Îles : un jeton expiré fait jouer en « non vérifié »
  jusqu'au prochain rafraîchissement par le panneau du compte.
- Pas encore de recette à deux navigateurs avec un vrai projet Supabase : elle suppose la migration appliquée.
