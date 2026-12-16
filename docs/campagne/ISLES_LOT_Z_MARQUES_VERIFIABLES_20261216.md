# The Isles — lot Z : marques de retour vérifiables côté serveur

*16 décembre 2026 · Story ISLES-LOT-Z.* Suite du [lot V](ISLES_LOT_V_INFESTATION_DUEL_20261216.md) (marques de retour du
mode « Humains contre yautja », `app/game/isles/islesRoomModesV1.ts`).

> **État : proposition.** Le SQL ci-dessous n'est **pas appliqué**. Il doit être montré à l'utilisateur et validé avant
> toute application sur le projet Supabase. Aucune API Supabase n'a été appelée pendant ce lot.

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

La prime d'honneur de victoire (`returnWinHonor` × marques) reste calculée sur le client, comme tout l'honneur du jeu.
Ce qui devient vérifiable, c'est le **nombre de marques** que les autres joueurs voient et que le yautja touche.

### 3.3 Hors ligne, sans compte, ou si le serveur ne répond pas

- **Salle locale, joueur non connecté, ou option coupée dans les données** : comportement du lot V inchangé (marques
  déclarées, plafonnées à 3). Le salon les marque **« non vérifié »**.
- **Doyen connecté, joueur non inscrit** : la politique est réglée dans les données (`unverifiedSeat`). Voir la question
  Q2 de la section 7.
- **Échec réseau ou délai dépassé** : on revient au mode « non vérifié » pour cette manche ; le jeu continue.

### 3.4 Réglages (données, jamais dans le code)

Nouveau fichier `app/game/data/islesReturnMarksV1.json` :

| Clé | Valeur de départ | Rôle |
| --- | --- | --- |
| `verify` | `true` | active la vérification en ligne |
| `unverifiedSeat` | `"zero"` | marques d'un siège non inscrit quand le doyen vérifie (`"zero"` ou `"cap"`) |
| `checkSeconds` | `2` | délai minimal entre deux contrôles du doyen |
| `timeoutMs` | `5000` | délai maximal d'un appel au serveur |
| `labels.verified` / `labels.unverified` | « vérifié » / « non vérifié » | libellés du salon |

Les limites côté serveur (3 marques, 2 h de validité, 120 s minimum avant le règlement, 20 manches par heure et par hôte)
sont des constantes du SQL. Elles sont recopiées dans le JSON pour l'affichage et les tests, et un test vérifie que les
deux sources concordent.

## 4. SQL proposé (à montrer à l'utilisateur, non appliqué)

Fichier prévu : `supabase/migrations/20261216120000_yautja_isles_return_marks_z.sql`.

```sql
-- Lot Z (Story ISLES-LOT-Z) : marques de retour vérifiables des Îles. Ajouts seulement ;
-- aucune table, aucun réglage d'auth et aucune table d'un autre jeu ne changent.

-- Le compteur : lecture de sa propre ligne, jamais d'écriture directe.
create table public.yautja_isles_return_marks (
 user_id uuid primary key references auth.users(id) on delete cascade,
 marks smallint not null default 0 check (marks between 0 and 3),
 updated_at timestamptz not null default now()
);

-- Les manches vérifiées : un hôte (le doyen connecté), un code de salle, un règlement unique.
create table public.yautja_isles_return_matches (
 match_id uuid primary key,
 host_id uuid not null references auth.users(id) on delete cascade,
 room text not null check (room ~ '^[A-HJ-NP-Z2-9]{6}$'),
 opened_at timestamptz not null default now(),
 settled_at timestamptz
);
create index yautja_isles_return_matches_host_idx on public.yautja_isles_return_matches (host_id, opened_at desc);

-- Qui occupe quel siège : le serveur relie le siège au compte, le canal ne voit jamais le compte.
create table public.yautja_isles_return_mark_entries (
 match_id uuid not null references public.yautja_isles_return_matches(match_id) on delete cascade,
 seat text not null check (char_length(seat) between 1 and 64),
 user_id uuid not null references auth.users(id) on delete cascade,
 marks smallint not null check (marks between 0 and 3),
 joined_at timestamptz not null default now(),
 primary key (match_id, seat),
 unique (match_id, user_id)
);

-- Journal en ajout seul : au plus un événement par compte et par manche.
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

alter table public.yautja_isles_return_marks enable row level security;
alter table public.yautja_isles_return_matches enable row level security;
alter table public.yautja_isles_return_mark_entries enable row level security;
alter table public.yautja_isles_return_mark_events enable row level security;
revoke all on public.yautja_isles_return_marks from anon, authenticated;
revoke all on public.yautja_isles_return_matches from anon, authenticated;
revoke all on public.yautja_isles_return_mark_entries from anon, authenticated;
revoke all on public.yautja_isles_return_mark_events from anon, authenticated;
grant select on public.yautja_isles_return_marks to authenticated;
grant select on public.yautja_isles_return_mark_events to authenticated;
create policy yautja_isles_return_marks_select_own on public.yautja_isles_return_marks
 for select to authenticated using ((select auth.uid()) = user_id);
create policy yautja_isles_return_mark_events_select_own on public.yautja_isles_return_mark_events
 for select to authenticated using ((select auth.uid()) = user_id);
-- Pas de politique sur matches et entries : seules les fonctions ci-dessous y touchent.

-- Le journal refuse toute modification. La suppression reste possible pour la seule cascade
-- d'un compte supprimé (aucun client n'a le droit DELETE).
create function public.yautja_isles_return_mark_events_frozen_z() returns trigger
language plpgsql security invoker set search_path = '' as $$
begin
 raise exception 'Return mark events are append-only' using errcode = '42501';
end;
$$;
revoke all on function public.yautja_isles_return_mark_events_frozen_z() from public, anon, authenticated;
create trigger yautja_isles_return_mark_events_frozen_z before update on public.yautja_isles_return_mark_events
 for each row execute function public.yautja_isles_return_mark_events_frozen_z();

-- 1. Le doyen connecté ouvre une manche vérifiée (au plus 20 par heure).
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

-- 2. Un joueur connecté inscrit son siège ; renvoie ses marques actuelles.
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
 select e.marks into v_marks from public.yautja_isles_return_mark_entries e
  where e.match_id = p_match and e.user_id = v_uid and e.seat = p_seat;
 if found then return v_marks; end if;
 v_marks := coalesce((select r.marks from public.yautja_isles_return_marks r where r.user_id = v_uid), 0);
 -- Un autre siège pour ce compte, ou ce siège pour un autre compte : refus (unique_violation).
 insert into public.yautja_isles_return_mark_entries (match_id, seat, user_id, marks)
  values (p_match, p_seat, v_uid, v_marks);
 return v_marks;
end;
$$;

-- 3. Le doyen hôte lit les marques des sièges inscrits (jamais les comptes).
create function public.yautja_isles_return_marks_check(p_match uuid)
returns table (seat text, marks smallint)
language plpgsql stable security definer set search_path = '' as $$
begin
 if auth.uid() is null or not exists (select 1 from public.yautja_isles_return_matches m
   where m.match_id = p_match and m.host_id = auth.uid()) then
  raise exception 'Not the host of this match' using errcode = '42501';
 end if;
 return query select e.seat, e.marks from public.yautja_isles_return_mark_entries e
  where e.match_id = p_match order by e.seat;
end;
$$;

-- 4. Le doyen hôte règle la manche, une seule fois, au moins 120 s après son ouverture.
--    Épargné : +1 (au plus 3), jamais pour l'hôte lui-même. Joué : remis à 0.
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
   where e.match_id = p_match and (e.seat = any (p_spared) or e.seat = any (p_played)) loop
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

revoke all on function public.yautja_isles_return_match_open(uuid, text) from public, anon;
revoke all on function public.yautja_isles_return_marks_join(uuid, text) from public, anon;
revoke all on function public.yautja_isles_return_marks_check(uuid) from public, anon;
revoke all on function public.yautja_isles_return_marks_settle(uuid, text[], text[]) from public, anon;
grant execute on function public.yautja_isles_return_match_open(uuid, text) to authenticated;
grant execute on function public.yautja_isles_return_marks_join(uuid, text) to authenticated;
grant execute on function public.yautja_isles_return_marks_check(uuid) to authenticated;
grant execute on function public.yautja_isles_return_marks_settle(uuid, text[], text[]) to authenticated;

comment on table public.yautja_isles_return_marks is 'Isles lot Z: verified return marks (0..3) per account; written only by SECURITY DEFINER RPCs.';
comment on table public.yautja_isles_return_mark_events is 'Isles lot Z: append-only grant/spend log, one event per account per match.';
```

## 5. Modèle de menace

| Attaque | Avant (lot V) | Après (lot Z) |
| --- | --- | --- |
| Un client modifié annonce 3 marques sans s'être rendu | Accepté (plafonné à 3) | **Refusé** : le doyen connecté prend la valeur du serveur |
| Un client écrit directement dans le compteur (REST) | — | **Refusé** : aucun droit `insert`/`update` ; RLS en lecture seule sur sa propre ligne |
| Un joueur s'inscrit sur le siège d'un autre | — | Il ne récupère que **ses propres** marques ; le vrai joueur est refusé et passe « non vérifié » (nuisance, aucun gain) |
| Un joueur rejoue une ancienne manche réglée | — | **Refusé** : manche réglée ou âgée de plus de 2 h |
| Un hôte s'attribue une marque | Possible (sauvegarde locale) | **Refusé** : un hôte ne peut pas se marquer « épargné » |
| Un hôte règle deux fois ou une manche de moins de 120 s | — | **Refusé** : un seul règlement, après 120 s |
| Lire les marques ou le compte d'un autre joueur | — | **Refusé** : `check` ne répond qu'à l'hôte et ne renvoie que (siège, marques) |

**Ce qui reste fait sur parole : l'hôte (le doyen).** Le serveur ne rejoue pas la manche. Un doyen modifié peut donc :

- déclarer « épargné » un complice inscrit dans sa manche : +1 marque par manche, au plus 3. Deux comptes complices
  atteignent 3 marques en 3 manches d'au moins 120 s, avec au plus 20 manches par heure et par hôte ;
- ne pas se compter lui-même comme « joué » et garder ses marques ;
- remettre à 0 les marques d'un joueur honnête de sa manche (le journal garde la trace : `granted_by`) ;
- ne jamais régler (les marques ne changent pas, comme pour un abandon).

C'est la même limite que le reste du mode asymétrique : le lot O le documente déjà (« un doyen modifié pourrait tricher »,
`IslesModeV1.tsx`, commentaire de `asymMatch`). La supprimer demanderait un serveur de manche faisant autorité (Edge
Function ou serveur dédié), hors périmètre. Le journal permet de repérer ensuite un hôte qui accorde trop de marques.

## 6. Code client prévu (soumis à validation)

| Fichier | Nature | Contenu |
| --- | --- | --- |
| `supabase/migrations/20261216120000_yautja_isles_return_marks_z.sql` | nouveau | le SQL de la section 4 (non appliqué) |
| `app/game/data/islesReturnMarksV1.json` | nouveau | réglages de la section 3.4 |
| `app/game/isles/islesReturnMarksV1.ts` | nouveau | logique pure (mode vérifié ou non, marques d'un siège, listes du règlement, lecture des réponses) et adaptateur RPC avec `fetch` injecté |
| `app/game/isles/islesRoomModesV1.ts` | modifié | message `asymVerify` (doyen → salle : `match_id`) ; champ facultatif `verified` d'un siège et d'un joueur de l'instantané |
| `app/game/isles/islesRealtimeV1.ts` | modifié | `asymVerify` accepté par l'analyseur et l'envoi |
| `app/game/IslesModeV1.tsx` | modifié | session lue par `parseCloudSessionV71` ; ouverture, inscription, contrôle et règlement ; libellé « vérifié » / « non vérifié » au salon |
| `tests/isles-lot-z-marques-verifiables.test.mjs` | nouveau | logique pure, adaptateur RPC avec un faux `fetch`, concordance JSON ↔ SQL, analyseur `asymVerify` |

## 7. Questions ouvertes

- **Q1. Qui dépense les marques ?** La proposition initiale disait « dépense par le propriétaire seul ». Un tricheur ne
  dépenserait alors jamais ses marques. Ce lot propose la dépense **par l'hôte au règlement**. Elle a la même limite de
  confiance que l'attribution.
- **Q2. Joueur non inscrit dans une manche vérifiée** (pas de compte, échec réseau) : `"zero"` (0 marque, sûr mais dur
  pour un joueur sans compte) ou `"cap"` (valeur déclarée plafonnée, comme au lot V, affichée « non vérifié ») ?
- **Q3. Reprise par un autre doyen** : le nouveau doyen n'est pas l'hôte enregistré et ne peut pas régler. La manche est
  alors traitée comme un abandon (les marques ne bougent pas). Faut-il plutôt permettre de transférer l'hôte ?
- **Q4. Sauvegarde locale** : quand la vérification est active, `asymReturnV1` devient un simple reflet, réécrit avec la
  valeur du serveur à chaque inscription. On garde ce champ tel quel ?
