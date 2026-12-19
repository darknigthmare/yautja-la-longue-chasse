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
