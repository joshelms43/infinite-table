-- ============================================================
-- Infinite Table — the whole database setup in one paste:
-- schema.sql, then accounts.sql, then home.sql, in that order.
-- For a project that has never had schema.sql run ("relation
-- profiles does not exist"). Paste all of it → Run.
-- ============================================================

-- ============================================================
-- Infinite Table — schema v2 (HARDENED)  (v0.4.1)
-- Safe to run whether or not the v1 schema was applied.
-- Paste the whole file into Supabase → SQL Editor → Run.
-- Context: anonymous sign-ins use the `authenticated` role, so
-- every policy below assumes "authenticated" includes strangers.
-- ============================================================

create table if not exists profiles (
  id uuid primary key references auth.users on delete cascade,
  name text not null default 'Player',
  friend_code text unique not null,
  elo int not null default 1000,
  games int not null default 0,
  wins int not null default 0,
  created_at timestamptz default now()
);
create table if not exists friends (
  a uuid references profiles(id) on delete cascade,
  b uuid references profiles(id) on delete cascade,
  created_at timestamptz default now(),
  primary key (a, b)
);
create table if not exists matches (
  id bigint generated always as identity primary key,
  played_at timestamptz default now(),
  player_ids uuid[] not null,
  player_names text[] not null default '{}',
  winner uuid,
  rounds int
);
alter table profiles enable row level security;
alter table friends enable row level security;
alter table matches enable row level security;

drop policy if exists "profiles are readable" on profiles;
drop policy if exists "insert own profile" on profiles;
drop policy if exists "update own profile" on profiles;
drop policy if exists "read own friendships" on friends;
drop policy if exists "add friendship" on friends;
drop policy if exists "matches are readable" on matches;

-- profiles: readable minus friend_code; only `name` self-editable
create policy "profiles readable" on profiles for select using (true);
create policy "insert own profile" on profiles for insert with check (auth.uid() = id);
create policy "update own profile" on profiles for update using (auth.uid() = id) with check (auth.uid() = id);
revoke select, update on profiles from anon, authenticated;
grant select (id, name, elo, games, wins, created_at) on profiles to anon, authenticated;
grant update (name) on profiles to authenticated;
grant insert on profiles to authenticated;

-- friends: created only via add_friend (proof of code); removable
create policy "read own friendships" on friends for select using (auth.uid() = a or auth.uid() = b);
create policy "remove friendship" on friends for delete using (auth.uid() = a or auth.uid() = b);
revoke insert on friends from anon, authenticated;

-- matches: readable; written only by record_match
create policy "matches readable" on matches for select using (true);

create or replace function my_friend_code()
returns text language sql security definer set search_path = public as $$
  select friend_code from profiles where id = auth.uid();
$$;
grant execute on function my_friend_code to authenticated;

create or replace function add_friend(p_code text)
returns json language plpgsql security definer set search_path = public as $$
declare fid uuid; fname text;
begin
  select id, name into fid, fname from profiles where friend_code = upper(trim(p_code));
  if fid is null then return json_build_object('ok', false, 'err', 'not_found'); end if;
  if fid = auth.uid() then return json_build_object('ok', false, 'err', 'self'); end if;
  insert into friends(a, b) values (auth.uid(), fid) on conflict do nothing;
  return json_build_object('ok', true, 'name', fname);
end $$;
grant execute on function add_friend to authenticated;

create or replace function remove_friend(p_id uuid)
returns void language sql security definer set search_path = public as $$
  delete from friends where (a = auth.uid() and b = p_id) or (b = auth.uid() and a = p_id);
$$;
grant execute on function remove_friend to authenticated;

create or replace function record_match(p_players uuid[], p_winner uuid, p_rounds int)
returns void language plpgsql security definer set search_path = public as $$
declare
  loser uuid; we int; le int; ea numeric; k int := 32; d int; recent int;
begin
  if auth.uid() is null or not (auth.uid() = any(p_players)) then
    raise exception 'caller must be a match participant';
  end if;
  if array_length(p_players, 1) < 2 or array_length(p_players, 1) > 4 then
    raise exception 'invalid player count';
  end if;
  if p_winner is null or not (p_winner = any(p_players)) then
    raise exception 'winner must be a participant';
  end if;
  select count(*) into recent from matches
    where auth.uid() = any(player_ids) and played_at > now() - interval '45 seconds';
  if recent > 0 then return; end if;

  insert into matches(player_ids, winner, rounds, player_names)
  values (
    p_players, p_winner, p_rounds,
    coalesce((select array_agg(p.name order by array_position(p_players, p.id)) from profiles p where p.id = any(p_players)), '{}')
  );
  foreach loser in array p_players loop
    if loser = p_winner or loser is null then continue; end if;
    select elo into we from profiles where id = p_winner;
    select elo into le from profiles where id = loser;
    if we is null or le is null then continue; end if;
    ea := 1.0 / (1.0 + power(10, (le - we) / 400.0));
    d := round(k * (1 - ea));
    update profiles set elo = elo + d where id = p_winner;
    update profiles set elo = greatest(100, elo - d) where id = loser;
  end loop;
  update profiles set games = games + 1 where id = any(p_players);
  update profiles set wins = wins + 1 where id = p_winner;
end $$;
grant execute on function record_match to authenticated;

-- ============================================================
-- Infinite Table — accounts, SQL only  (M Deal, v0.11.5)
-- Paste the whole file into Supabase → SQL Editor → Run.
-- Safe to run more than once.
-- ============================================================
--
-- Why this exists:
--   Registration needs a server, because minting a user requires privileges
--   a browser must never hold. The Edge Function does that job, but Edge
--   Functions only deploy from the dashboard's Functions page or the CLI —
--   and with no terminal, that step kept not happening. This does the same
--   work from the SQL editor, which is reachable.
--
--   It sends no email. The account is written already-confirmed, so there is
--   no verification step to rate-limit, and Supabase's two-mails-an-hour
--   ceiling is never approached.
--
--   The address `name@coastline.game` is an internal primary key, not a
--   mailbox. Nothing is ever delivered to it.
--
-- What it is not:
--   This writes into `auth.users` directly, which is Supabase's own schema
--   rather than ours. That is the trade: it works without a terminal, and it
--   depends on a table shape Supabase could change. The identity insert below
--   is written to survive that; if the shape ever moves under us, sign-in
--   breaks loudly rather than quietly, and supabase/functions/register is
--   still there as the supported path.

create extension if not exists pgcrypto with schema extensions;

create or replace function public.create_account(p_username text, p_password text)
returns json
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  u        text;
  em       text;
  uid      uuid;
  code     text;
  alphabet text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  i        int;
  recent   int;
  ident_ok boolean := true;
begin
  -- 1. same rules the client and the Edge Function apply
  u := lower(regexp_replace(coalesce(p_username, ''), '[^a-zA-Z0-9_]', '', 'g'));
  u := left(u, 16);
  if length(u) < 3 then
    return json_build_object('ok', false, 'err', 'username');
  end if;
  if p_password is null or length(p_password) < 6 then
    return json_build_object('ok', false, 'err', 'password');
  end if;

  em := u || '@coastline.game';

  -- 2. this function is callable by strangers, so it needs a brake.
  --    Generous enough that a table of mates never sees it.
  select count(*) into recent from auth.users where created_at > now() - interval '1 hour';
  if recent >= 40 then
    return json_build_object('ok', false, 'err', 'throttled');
  end if;

  if exists (select 1 from auth.users where email = em) then
    return json_build_object('ok', false, 'err', 'taken');
  end if;

  -- 3. mint the account, already confirmed. email_confirmed_at is what makes
  --    this a no-email signup: there is nothing left to verify.
  uid := gen_random_uuid();
  insert into auth.users (
    instance_id, id, aud, role, email, encrypted_password,
    email_confirmed_at, created_at, updated_at,
    raw_app_meta_data, raw_user_meta_data,
    confirmation_token, recovery_token, email_change_token_new, email_change
  ) values (
    '00000000-0000-0000-0000-000000000000', uid, 'authenticated', 'authenticated', em,
    extensions.crypt(p_password, extensions.gen_salt('bf')),
    now(), now(), now(),
    '{"provider":"email","providers":["email"]}'::jsonb,
    json_build_object('username', u)::jsonb,
    '', '', '', ''            -- GoTrue reads these as strings; NULL makes it error
  );

  -- 4. the identity row. Its shape has changed across GoTrue versions, so a
  --    failure here must not lose the account — password sign-in reads
  --    auth.users, not this.
  begin
    insert into auth.identities (provider_id, user_id, identity_data, provider,
                                 last_sign_in_at, created_at, updated_at)
    values (uid::text, uid,
            json_build_object('sub', uid::text, 'email', em, 'email_verified', true,
                              'phone_verified', false)::jsonb,
            'email', now(), now(), now());
  exception when others then
    ident_ok := false;
  end;

  -- 5. the profile, so a fresh account is complete the moment it exists.
  --    Friend codes are unique; collisions are rare and retried.
  for i in 1..8 loop
    code := '';
    for i in 1..6 loop
      code := code || substr(alphabet, 1 + floor(random() * length(alphabet))::int, 1);
    end loop;
    begin
      insert into profiles (id, name, friend_code) values (uid, left(u, 12), code);
      exit;
    exception when unique_violation then
      code := null;   -- try another
    end;
  end loop;

  return json_build_object('ok', true, 'username', u, 'identity', ident_ok);
end $$;

-- Registration happens before sign-in, so the caller is anonymous.
revoke all on function public.create_account(text, text) from public;
grant execute on function public.create_account(text, text) to anon, authenticated;


-- ============================================================
-- The bots are players too  (M Deal v0.11.7)
-- ============================================================
--
-- Bazza and Shazza hold real accounts with real ratings, so beating them
-- moves your Elo and losing to them costs you. They are seeded once with
-- fixed ids the client knows by name.
--
-- They cannot be signed into. The password hash below is bcrypt over a value
-- generated here and never stored, so no password verifies against it.
--
-- A note on farming, since solo games are rated: `record_match` already
-- refuses a second result inside 45 seconds, and a bot's Elo falls as it
-- loses — so a bot you beat repeatedly is worth less each time, and the
-- floor of 100 makes it worth almost nothing. Grinding converges rather
-- than climbing.

do $$
declare
  bots constant jsonb := '[
    {"id":"ba22a000-0000-4000-8000-000000000001","name":"Bazza", "code":"BAZZA2"},
    {"id":"5a22a000-0000-4000-8000-000000000002","name":"Shazza","code":"SHAZZA"}
  ]';
  b jsonb;
begin
  for b in select * from jsonb_array_elements(bots) loop
    insert into auth.users (
      instance_id, id, aud, role, email, encrypted_password,
      email_confirmed_at, created_at, updated_at,
      raw_app_meta_data, raw_user_meta_data,
      confirmation_token, recovery_token, email_change_token_new, email_change
    ) values (
      '00000000-0000-0000-0000-000000000000',
      (b->>'id')::uuid, 'authenticated', 'authenticated',
      lower(b->>'name') || '@bot.coastline.game',
      extensions.crypt(encode(extensions.gen_random_bytes(32), 'hex'), extensions.gen_salt('bf')),
      now(), now(), now(),
      '{"provider":"email","providers":["email"],"bot":true}'::jsonb,
      json_build_object('username', lower(b->>'name'), 'bot', true)::jsonb,
      '', '', '', ''
    )
    on conflict (id) do nothing;

    insert into profiles (id, name, friend_code)
    values ((b->>'id')::uuid, b->>'name', b->>'code')
    on conflict (id) do nothing;
  end loop;
end $$;

-- ============================================================
-- Infinite Table — the home screen: a rating per game, bots with
-- fixed ratings, the monthly pass, and what you have equipped.
-- Paste the whole file into Supabase → SQL Editor → Run.
-- Safe to run more than once. Run it AFTER schema.sql and accounts.sql
-- (and again after either of those is ever re-run: this file replaces
-- record_match with a version that feeds the per-game ratings).
-- ============================================================
--
-- What changes:
--   * `ratings` holds one Elo per player per game. Deal's existing numbers
--     are carried over; Settlers starts everyone at 1000.
--   * The bots keep real accounts, but their ratings are FIXED — a bot is a
--     measuring stick, not a punching bag. Beat a 1200 bot often enough and
--     you settle where you belong instead of dragging it to the floor.
--   * `record_result` is the one writer: ratings, the match row, and pass XP
--     in a single call, so the 45-second brake covers all three.
--   * `record_match` (what Deal already calls) now delegates to it, so Deal
--     needs no new client code and `profiles.elo` stays its Deal rating.
--   * The pass is XP per season (a Brisbane calendar month). Unlocks are not
--     rows: an item is `season:tier`, and you own it if your XP in that
--     season reaches the tier. `set_loadout` checks exactly that.
--
-- The numbers below (30 / 30 / 60 XP, half against bots, 100 XP a tier,
-- 30 tiers, K = 32) are mirrored in shared/pass.js; tests/passsim.js fails
-- the gate if the two ever disagree.

create extension if not exists pgcrypto with schema extensions;

-- ---------- a rating per game ----------
create table if not exists ratings (
  user_id uuid not null references profiles(id) on delete cascade,
  game    text not null check (game in ('deal', 'settlers')),
  elo     int  not null default 1000,
  games   int  not null default 0,
  wins    int  not null default 0,
  fixed   boolean not null default false,
  primary key (user_id, game)
);
alter table ratings enable row level security;
drop policy if exists "ratings readable" on ratings;
create policy "ratings readable" on ratings for select using (true);
revoke insert, update, delete on ratings from anon, authenticated;
grant select on ratings to anon, authenticated;

alter table matches add column if not exists game text not null default 'deal';

-- ---------- the pass ----------
create table if not exists pass_progress (
  user_id uuid not null references profiles(id) on delete cascade,
  season  text not null,                 -- 'YYYY-MM', Brisbane time
  xp      int  not null default 0,
  last_win_day date,                     -- for the first-win-of-the-day bonus
  primary key (user_id, season)
);
alter table pass_progress enable row level security;
drop policy if exists "pass readable" on pass_progress;
create policy "pass readable" on pass_progress for select using (true);
revoke insert, update, delete on pass_progress from anon, authenticated;
grant select on pass_progress to anon, authenticated;

-- ---------- what you have equipped ----------
alter table profiles add column if not exists loadout jsonb not null default '{}'::jsonb;
grant select (loadout) on profiles to anon, authenticated;

-- ---------- Davo joins Bazza and Shazza ----------
-- Settlers seats three bots. Same shape as the seed in accounts.sql: a real
-- account nobody can sign into.
do $$
begin
  insert into auth.users (
    instance_id, id, aud, role, email, encrypted_password,
    email_confirmed_at, created_at, updated_at,
    raw_app_meta_data, raw_user_meta_data,
    confirmation_token, recovery_token, email_change_token_new, email_change
  ) values (
    '00000000-0000-0000-0000-000000000000',
    'da70a000-0000-4000-8000-000000000003', 'authenticated', 'authenticated',
    'davo@bot.coastline.game',
    extensions.crypt(encode(extensions.gen_random_bytes(32), 'hex'), extensions.gen_salt('bf')),
    now(), now(), now(),
    '{"provider":"email","providers":["email"],"bot":true}'::jsonb,
    '{"username":"davo","bot":true}'::jsonb,
    '', '', '', ''
  )
  on conflict (id) do nothing;
  insert into profiles (id, name, friend_code)
  values ('da70a000-0000-4000-8000-000000000003', 'Davo', 'DAVO22')
  on conflict (id) do nothing;
end $$;

-- ---------- Settlers' bot ladder ----------
-- Thirty more bot accounts, nobody can sign into them, rated from about 150
-- to 1840 at 5-second rolls by tools/botladder.js (the same brains made worse; see
-- settlers-rules.js botMoveAt). A quick match seats three near your rating.
-- They are labelled as bots wherever they appear.
do $$
declare b record;
begin
  for b in select * from (values
    ('b0700000-0000-4000-8000-000000000001', 'kirra_w', 'BOT001'),
    ('b0700000-0000-4000-8000-000000000002', 'jono_b', 'BOT002'),
    ('b0700000-0000-4000-8000-000000000003', 'tash22', 'BOT003'),
    ('b0700000-0000-4000-8000-000000000004', 'lozza', 'BOT004'),
    ('b0700000-0000-4000-8000-000000000005', 'bec.r', 'BOT005'),
    ('b0700000-0000-4000-8000-000000000006', 'dazza88', 'BOT006'),
    ('b0700000-0000-4000-8000-000000000007', 'shell_c', 'BOT007'),
    ('b0700000-0000-4000-8000-000000000008', 'jacko', 'BOT008'),
    ('b0700000-0000-4000-8000-000000000009', 'tilly.p', 'BOT009'),
    ('b0700000-0000-4000-8000-000000000010', 'macca', 'BOT010'),
    ('b0700000-0000-4000-8000-000000000011', 'robbo', 'BOT011'),
    ('b0700000-0000-4000-8000-000000000012', 'steph_k', 'BOT012'),
    ('b0700000-0000-4000-8000-000000000013', 'hamo', 'BOT013'),
    ('b0700000-0000-4000-8000-000000000014', 'deano', 'BOT014'),
    ('b0700000-0000-4000-8000-000000000015', 'pip', 'BOT015'),
    ('b0700000-0000-4000-8000-000000000016', 'kez', 'BOT016'),
    ('b0700000-0000-4000-8000-000000000017', 'fitzy', 'BOT017'),
    ('b0700000-0000-4000-8000-000000000018', 'nat.j', 'BOT018'),
    ('b0700000-0000-4000-8000-000000000019', 'brett_w', 'BOT019'),
    ('b0700000-0000-4000-8000-000000000020', 'mel.o', 'BOT020'),
    ('b0700000-0000-4000-8000-000000000021', 'sully', 'BOT021'),
    ('b0700000-0000-4000-8000-000000000022', 'kylie_t', 'BOT022'),
    ('b0700000-0000-4000-8000-000000000023', 'benno', 'BOT023'),
    ('b0700000-0000-4000-8000-000000000024', 'gemma.s', 'BOT024'),
    ('b0700000-0000-4000-8000-000000000025', 'woody', 'BOT025'),
    ('b0700000-0000-4000-8000-000000000026', 'tazz', 'BOT026'),
    ('b0700000-0000-4000-8000-000000000027', 'clancy', 'BOT027'),
    ('b0700000-0000-4000-8000-000000000028', 'ruby_d', 'BOT028'),
    ('b0700000-0000-4000-8000-000000000029', 'gaz', 'BOT029'),
    ('b0700000-0000-4000-8000-000000000030', 'noosa_nic', 'BOT030')
  ) as v(id, name, code) loop
    insert into auth.users (
      instance_id, id, aud, role, email, encrypted_password,
      email_confirmed_at, created_at, updated_at,
      raw_app_meta_data, raw_user_meta_data,
      confirmation_token, recovery_token, email_change_token_new, email_change
    ) values (
      '00000000-0000-0000-0000-000000000000',
      b.id::uuid, 'authenticated', 'authenticated',
      lower(b.code) || '@bot.coastline.game',
      extensions.crypt(encode(extensions.gen_random_bytes(32), 'hex'), extensions.gen_salt('bf')),
      now(), now(), now(),
      '{"provider":"email","providers":["email"],"bot":true}'::jsonb,
      jsonb_build_object('username', b.name, 'bot', true),
      '', '', '', ''
    )
    on conflict (id) do nothing;
    insert into profiles (id, name, friend_code)
    values (b.id::uuid, b.name, b.code)
    on conflict (id) do nothing;
  end loop;
end $$;

-- ---------- the bots' fixed ratings ----------
-- Settlers: the Builder wins about half of bot-only games, the Trader and the
-- Expander about a quarter each, so they are graded in that order. Deal's
-- bots share one brain, so they share one rating.
insert into ratings (user_id, game, elo, fixed)
select v.id::uuid, v.game, v.elo, true
from (values
  ('ba22a000-0000-4000-8000-000000000001', 'settlers', 2000),
  ('5a22a000-0000-4000-8000-000000000002', 'settlers', 1990),
  ('da70a000-0000-4000-8000-000000000003', 'settlers', 1980),
  ('b0700000-0000-4000-8000-000000000001', 'settlers', 1840),
  ('b0700000-0000-4000-8000-000000000002', 'settlers', 1820),
  ('b0700000-0000-4000-8000-000000000003', 'settlers', 1810),
  ('b0700000-0000-4000-8000-000000000004', 'settlers', 1650),
  ('b0700000-0000-4000-8000-000000000005', 'settlers', 1620),
  ('b0700000-0000-4000-8000-000000000006', 'settlers', 1570),
  ('b0700000-0000-4000-8000-000000000007', 'settlers', 1430),
  ('b0700000-0000-4000-8000-000000000008', 'settlers', 1430),
  ('b0700000-0000-4000-8000-000000000009', 'settlers', 1400),
  ('b0700000-0000-4000-8000-000000000010', 'settlers', 1260),
  ('b0700000-0000-4000-8000-000000000011', 'settlers', 1230),
  ('b0700000-0000-4000-8000-000000000012', 'settlers', 1210),
  ('b0700000-0000-4000-8000-000000000013', 'settlers', 1050),
  ('b0700000-0000-4000-8000-000000000014', 'settlers', 1020),
  ('b0700000-0000-4000-8000-000000000015', 'settlers', 970),
  ('b0700000-0000-4000-8000-000000000016', 'settlers', 940),
  ('b0700000-0000-4000-8000-000000000017', 'settlers', 870),
  ('b0700000-0000-4000-8000-000000000018', 'settlers', 800),
  ('b0700000-0000-4000-8000-000000000019', 'settlers', 750),
  ('b0700000-0000-4000-8000-000000000020', 'settlers', 730),
  ('b0700000-0000-4000-8000-000000000021', 'settlers', 700),
  ('b0700000-0000-4000-8000-000000000022', 'settlers', 640),
  ('b0700000-0000-4000-8000-000000000023', 'settlers', 610),
  ('b0700000-0000-4000-8000-000000000024', 'settlers', 590),
  ('b0700000-0000-4000-8000-000000000025', 'settlers', 450),
  ('b0700000-0000-4000-8000-000000000026', 'settlers', 440),
  ('b0700000-0000-4000-8000-000000000027', 'settlers', 400),
  ('b0700000-0000-4000-8000-000000000028', 'settlers', 220),
  ('b0700000-0000-4000-8000-000000000029', 'settlers', 210),
  ('b0700000-0000-4000-8000-000000000030', 'settlers', 150),
  ('ba22a000-0000-4000-8000-000000000001', 'deal',     1100),
  ('5a22a000-0000-4000-8000-000000000002', 'deal',     1100),
  ('da70a000-0000-4000-8000-000000000003', 'deal',     1100)
) as v(id, game, elo)
where exists (select 1 from profiles p where p.id = v.id::uuid)
on conflict (user_id, game) do update set elo = excluded.elo, fixed = true;

-- ---------- everyone's Deal rating carries over ----------
insert into ratings (user_id, game, elo, games, wins)
select id, 'deal', elo, games, wins from profiles
on conflict (user_id, game) do nothing;
update profiles p set elo = r.elo
from ratings r where r.user_id = p.id and r.game = 'deal' and r.fixed;

-- ---------- the one writer ----------
create or replace function public.record_result(p_game text, p_players uuid[], p_winner uuid, p_rounds int)
returns json language plpgsql security definer set search_path = public as $$
declare
  v_me uuid := auth.uid();
  v_n int; v_recent int; v_pid uuid;
  v_we int; v_le int; v_ea numeric; v_d int; v_gain int := 0;
  v_k constant int := 32;
  v_before int; v_after int;
  v_humans int; v_season text; v_today date; v_last date;
  v_xp int; v_bonus int;
  v_my_xp int := 0; v_my_bonus int := 0; v_my_total int := 0;
begin
  if v_me is null or not (v_me = any(p_players)) then
    raise exception 'caller must be a match participant';
  end if;
  if p_game is null or p_game not in ('deal', 'settlers') then
    raise exception 'unknown game';
  end if;
  v_n := coalesce(array_length(p_players, 1), 0);
  if v_n < 2 or v_n > 4 then
    raise exception 'invalid player count';
  end if;
  if p_winner is null or not (p_winner = any(p_players)) then
    raise exception 'winner must be a participant';
  end if;
  if (select count(distinct x) from unnest(p_players) as x) <> v_n then
    raise exception 'a player is listed twice';
  end if;
  select count(*) into v_recent from matches
    where v_me = any(player_ids) and played_at > now() - interval '45 seconds';
  if v_recent > 0 then
    return json_build_object('ok', false, 'err', 'throttled');
  end if;

  -- everyone with a profile gets a row for this game the first time they play it
  insert into ratings (user_id, game)
  select p.id, p_game from profiles p where p.id = any(p_players)
  on conflict do nothing;
  select elo into v_before from ratings where user_id = v_me and game = p_game;

  insert into matches (player_ids, winner, rounds, player_names, game)
  values (
    p_players, p_winner, p_rounds,
    coalesce((select array_agg(p.name order by array_position(p_players, p.id)) from profiles p where p.id = any(p_players)), '{}'),
    p_game
  );

  -- Elo: the winner against each loser, every pairing judged on the ratings
  -- they sat down with. A fixed rating (a bot) takes part and never moves.
  select elo into v_we from ratings where user_id = p_winner and game = p_game;
  if v_we is not null then
    foreach v_pid in array p_players loop
      if v_pid = p_winner then continue; end if;
      select elo into v_le from ratings where user_id = v_pid and game = p_game;
      if v_le is null then continue; end if;
      v_ea := 1.0 / (1.0 + power(10, (v_le - v_we) / 400.0));
      v_d := round(v_k * (1 - v_ea));
      v_gain := v_gain + v_d;
      update ratings set elo = greatest(100, elo - v_d)
        where user_id = v_pid and game = p_game and not fixed;
    end loop;
    update ratings set elo = elo + v_gain
      where user_id = p_winner and game = p_game and not fixed;
  end if;
  update ratings set games = games + 1 where user_id = any(p_players) and game = p_game;
  update ratings set wins = wins + 1 where user_id = p_winner and game = p_game;
  update profiles set games = games + 1 where id = any(p_players);
  update profiles set wins = wins + 1 where id = p_winner;
  -- profiles.elo is the Deal rating: Deal's own screens read it
  if p_game = 'deal' then
    update profiles p set elo = r.elo
    from ratings r where r.user_id = p.id and r.game = 'deal' and p.id = any(p_players);
  end if;

  -- pass XP for every person at the table (never the bots): 30 for finishing,
  -- 30 more for the win, halved when the only opponents were bots, and 60 on
  -- top for the first win of the Brisbane day.
  v_today := (now() at time zone 'Australia/Brisbane')::date;
  v_season := greatest(to_char(v_today, 'YYYY-MM'), '2026-12');   -- the first pass opens early
  select count(*) into v_humans from ratings
    where user_id = any(p_players) and game = p_game and not fixed;
  foreach v_pid in array p_players loop
    if not exists (select 1 from ratings where user_id = v_pid and game = p_game and not fixed) then
      continue;
    end if;
    v_xp := 30 + case when v_pid = p_winner then 30 else 0 end;
    if v_humans < 2 then v_xp := v_xp / 2; end if;
    v_bonus := 0;
    if v_pid = p_winner then
      select max(last_win_day) into v_last from pass_progress where user_id = v_pid;
      if v_last is null or v_last < v_today then v_bonus := 60; end if;
    end if;
    insert into pass_progress (user_id, season, xp, last_win_day)
    values (v_pid, v_season, v_xp + v_bonus, case when v_pid = p_winner then v_today end)
    on conflict (user_id, season) do update
      set xp = pass_progress.xp + excluded.xp,
          last_win_day = coalesce(excluded.last_win_day, pass_progress.last_win_day);
    if v_pid = v_me then
      v_my_xp := v_xp; v_my_bonus := v_bonus;
    end if;
  end loop;

  select elo into v_after from ratings where user_id = v_me and game = p_game;
  select xp into v_my_total from pass_progress where user_id = v_me and season = v_season;
  return json_build_object(
    'ok', true, 'game', p_game,
    'before', v_before, 'after', v_after, 'delta', coalesce(v_after, 0) - coalesce(v_before, 0),
    'xp', v_my_xp, 'bonus', v_my_bonus, 'xp_total', coalesce(v_my_total, 0), 'season', v_season
  );
end $$;
revoke all on function public.record_result(text, uuid[], uuid, int) from public;
grant execute on function public.record_result(text, uuid[], uuid, int) to authenticated;

-- Deal already calls this; it now feeds the Deal rating and the pass.
create or replace function public.record_match(p_players uuid[], p_winner uuid, p_rounds int)
returns void language plpgsql security definer set search_path = public as $$
begin
  perform public.record_result('deal', p_players, p_winner, p_rounds);
end $$;
grant execute on function public.record_match(uuid[], uuid, int) to authenticated;

-- ---------- equipping ----------
-- A loadout is {slot: 'season:tier'}. A slot left out wears the default.
-- An item is yours if your XP in its season reaches its tier (100 a tier).
create or replace function public.set_loadout(p jsonb)
returns json language plpgsql security definer set search_path = public as $$
declare
  v_me uuid := auth.uid();
  v_k text; v_v text; v_season text; v_tier int; v_have int;
  v_slots constant text[] := array['avatar','frame','banner','title','s_color','s_dice','s_island','s_robber','d_felt','d_back'];
begin
  if v_me is null then
    raise exception 'sign in first';
  end if;
  if p is null or jsonb_typeof(p) <> 'object' then
    return json_build_object('ok', false, 'err', 'shape');
  end if;
  for v_k, v_v in select key, value #>> '{}' from jsonb_each(p) loop
    if not (v_k = any(v_slots)) then
      return json_build_object('ok', false, 'err', 'slot', 'slot', v_k);
    end if;
    if v_v is null or v_v !~ '^[0-9]{4}-[0-9]{2}:[0-9]{1,2}$' then
      return json_build_object('ok', false, 'err', 'item', 'item', v_v);
    end if;
    v_season := split_part(v_v, ':', 1);
    v_tier := split_part(v_v, ':', 2)::int;
    if v_tier < 1 or v_tier > 30 then
      return json_build_object('ok', false, 'err', 'item', 'item', v_v);
    end if;
    select xp into v_have from pass_progress where user_id = v_me and season = v_season;
    if coalesce(v_have, 0) < v_tier * 100 then
      return json_build_object('ok', false, 'err', 'locked', 'item', v_v);
    end if;
  end loop;
  update profiles set loadout = p where id = v_me;
  return json_build_object('ok', true);
end $$;
revoke all on function public.set_loadout(jsonb) from public;
grant execute on function public.set_loadout(jsonb) to authenticated;
