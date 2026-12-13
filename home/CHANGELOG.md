# Home — Changelog

## v0.7.0 — 2026-12-13
Deal opens on its new table from the lobby. Every way in (Quick Match, Host
A Room, Join, Challenge, an accepted invite, Jump Back In) now carries
`table=2`: ten fixed homes, tap to inspect with the real card faces,
glowing legal targets, swipe up to play, hold to move. It survives reloads,
because Deal never rewrites its own address. Opened directly, `/coastline/`
is still the classic table. Josh played it, rating included, and wants it
as the default. Online rooms go through the same play functions (and
NET.intercept) as the old table, but have not yet been played by people on
the new one.

## v0.6.0 — 2026-12-13
Simulate is one game at a time on the real table. The button opens Settlers
(`?sim=1&simr=<your rating>`), which plays it out; the sheet of twenty is
gone. Still practice only.

## v0.5.0 — 2026-12-13
**Simulate**, in Settlers' world: a 1900-strength bot plays your seat for 20
quick matches from your current rating, instantly (about 8 ms a game), and
the sheet shows the climb: rating and league, a line of every game, and the
last eight results with who it played. "Simulate 20 More" carries on.
- Real games: the engine, the ladder bots matched as Quick Match matches
  them, 5-second rolls. The bot in your seat is the Builder brain at skill
  0.85, which settles at about 1875 over 300 games (between the 2000 and
  ~1820 rungs).
- The rating moves with the database's own maths (Pass.eloResult).
- **Practice only.** Nothing is sent: the server takes one result per 45
  seconds, and a bot's wins are not yours. Your real rating is untouched.

## v0.4.1 — 2026-12-13
- 5 seconds is now the default roll clock everywhere, not only Quick Match.
  A clock saved before that (it was 30s or 60s) is not carried over, so Play
  Bots opens on 5s; Settlers' Play Again keeps the clock it was launched with.

## v0.4.0 — 2026-12-13
Quick Match is a 5-second game.
- Settlers' Quick Match always rolls every 5 seconds: one rated clock, so
  ratings compare, and a game takes minutes. The button says so. Play Bots
  gains 5s as a choice beside 20s, 30s, 60s and Custom.
- The ladder is regraded at 5-second rolls (`tools/botladder.js` now takes
  the clock and defaults to 5s). A fast clock punishes a slow, hesitant bot
  far harder than a 30-second one: at 5s the old skill steps fell below zero,
  so the steps were respaced (1 down to -1.45) and graded again, 7,000
  games, two seeds. The ladder now runs 150 to 2000 with no gap wider than
  180. The weakest Builder measured about 0 with wide noise and is set at
  150, just above the floor.
- `supabase/home.sql` carries the new ratings (run it again; safe), and
  `setup-all.sql` is rebuilt from it.

## v0.3.0 — 2026-12-12
Settlers gets a full ladder to climb before there are people on it.
- **Quick Match seats three bots near your rating.** Thirty-three Settlers
  bots now span about 170 to 2000: Bazza, Shazza and Davo are the full
  brains at the top (~2000), and thirty more labelled bot accounts fill the
  rungs below. The button names who you'll face ("vs kez 1210, nat.j 1140,
  brett_w 990") and that is exactly the table you get; the next quick match
  picks again. Play Bots still sits you with the top three.
- **The leaderboard shows bots too**, tagged Bot, so the ladder reads full.
  They never move: a bot is a measuring stick.
- **Run `supabase/home.sql` again** (it is safe to re-run): it creates the
  thirty ladder accounts and sets every Settlers bot's rating. Until then a
  quick match still plays, but a game against an unseeded bot moves your
  rating only against the bots that are seeded.

How the ratings were found (`tools/botladder.js`): the weaker bots are the
same three brains turned down by one knob (Settlers v0.5.0's skill), and
each rung was graded by 7,000 four-seat bot-vs-bot games played in real
time, fitted to Elo with the full Builder anchored at 2000. Two seeds agree
to within about 50 points at every rung. These are bot-vs-bot numbers: a
person will read them differently, which is what playing them will tell us.

Verification:
- `passsim`: the ladder is 33 bots from under 300 to ~2000 with no gap over
  360, every one a real personality and skill; a quick match seats three
  different bots near any rating from 100 to 2400; SQL seeds each at the
  rating the lobby shows.
- `homesim`: Quick Match names the bots it matched and launches exactly
  them; Settlers seats them by name, personality and skill and reports the
  result against their accounts; a bad seat list falls back to the three;
  the leaderboard labels bots.
- `settlerssim`: weakened bots never send an illegal move (12 mixed
  tables, 2,338 moves, audit after each), mixed tables play to a winner,
  and skill 1 is the full brain untouched.
- `tools/sql-check.sh` on Postgres 16: the ladder seeds once across three
  runs, and the Elo assertions use the new ratings.

## v0.2.0 — 2026-12-12
The lobby Josh designed, on the plumbing v0.1.0 built. Still a preview at
`/home/`; the old lobby stays at `/` until Josh swaps it in.
- **Two levels.** The Hub (Play · Review · Profile) lists the games. Tapping
  one opens that game's own world (Play · Leaderboard · Wardrobe · Profile)
  in its own look (Deal's green felt with its own card faces, Settlers' sea
  and island), with a Hub button top-left on every screen of it. Deal's and
  Settlers' "Home" buttons land you back inside their world.
- **Leagues instead of a bare number.** Bronze, Silver, Gold, Platinum: 500
  points each, five divisions of 100 (V at the bottom). Diamond is 2000 and
  up, and from there the number is the rank. The rating card shows your
  number, your league, a bar and "60 to Gold II". Ranked shows as locked
  until Diamond.
- **Play:** Quick Match starts at once and says what it will start; Play A
  Friend (Deal: host, join by code, challenge a friend; Settlers: honest
  Coming Soon) and Play Bots (the table with each bot's rating, Settlers'
  bot count and roll clock) open as sheets.
- **Leaderboard:** real players for that game, best first, you highlighted
  (pinned at the bottom if you are off the list), Global or Friends. Bots
  are fixed-rated and never listed.
- **Profile in a world:** rating, league, games / wins / losses / win rate,
  and your recent games of that game.
- **Wardrobe in a world:** that game's items plus your look; the Hub's
  Profile holds what follows you everywhere (avatar, frame, banner, title),
  your friend code and friends. "Nothing is random, ever" is written on the
  pass.
- **Review** says what is coming (the moves that swung your win chance)
  instead of an empty screen.

The build:
- `shared/account.js`: two reads, `top(game)` and `recent(id, game)`, over
  tables home.sql already made readable. No new SQL.
- The plumbing is v0.1.0's unchanged: sign-in, ratings, `record_result`,
  launch links, rejoin, challenges, equipping and its rollback.

Verification:
- `homesim` rewritten for the new navigation, through the page's own
  buttons: 68 pins (was 55), including league boundaries (0, 499, 500,
  1240, 1499, 1999, 2000), leaderboard order and the no-bots rule, the
  world's wardrobe holding only that game's slots, and `?game=deal`
  landing in Deal's world.
- The full gate is green. Every screen looked at in headless Chrome at
  390×844.

Not in v0.2.0, and why:
- **Avatars v2.** The design's new characters are a pass catalogue change
  (`shared/pass.js` and `home.sql` pin the same items); the screens wear
  whatever the pass draws.
- **The new Deal table** (inspect, glow-to-place, swipe and hold). That is
  Deal's renderer, its own job.
- **Review's win-chance swings** need the review engine.
- **Ranked seasons** wait for Diamond players to exist.

## v0.1.0 — 2026-11-21
One front door, as a preview at `/home/`. The old lobby stays at `/` until
Josh swaps it in.
- Home: you (avatar, name, title, the month's pass and tier), two game
  cards — Settlers and Deal, each with its art and your rating beside its
  name — one Play button, any table you can walk back to, and friends with a
  Challenge button each. The other games are not listed; they still work at
  their own links.
- Play is the one lobby. Pick the game and how to play, see the table with
  each bot's rating beside its name, set the options (Settlers: bots and the
  roll clock, including Custom), and Start drops you on the table with no
  menu in between. Deal: bots, Host A Room, Join by code, or challenge a
  friend. Deal's tables are rated, so a guest is asked to sign in and then
  carried on to the table they asked for; Settlers lets a guest play
  unrated.
- Friends: your code, add by code, everyone with the rating for the chosen
  game beside their name, Challenge, remove.
- Profile: a rating and record per game; the pass — thirty tiers, 100 XP
  each, an item per tier — and equipping by tapping what you own. Sign Out.
- The pass: 30 XP for finishing a game, 30 more for a win, half against
  bots only, 60 for the first win of the Brisbane day. December's track is
  Coastline: four avatars, two frames, two banners, three titles; for
  Settlers four colours, three dice sets, two islands, two robbers; for
  Deal four tables and four card backs. The first pass opens early (now)
  so there is a full run at it. What you unlock stays yours: an item is
  `season:tier`, owned while your XP for that season reaches the tier.
- Art: Deal wears the card fan its lobby card always had. Settlers gets an
  island of five hexes with tokens, a road, a settlement and a city; the
  hexes drift apart under your thumb the way the fan splays.

The build:
- `supabase/home.sql` — `ratings` (one Elo per player per game, bots
  fixed), `pass_progress`, `profiles.loadout`, and two functions:
  `record_result` (ratings + match + XP in one call, under the existing
  45-second brake) and `set_loadout` (owned tiers in known slots only).
  `record_match` now delegates to it. **Josh must paste this file into the
  Supabase SQL editor once**; until then the home screen shows the Deal
  rating from where Deal keeps it and leaves the pass out of sight.
- `shared/pass.js` — the catalog and the maths, pure. `shared/account.js`
  — the reads and writes, no screen. Sign-in is still `shared/identity.js`.

Verification:
- `tools/sql-check.sh` runs schema.sql, accounts.sql and home.sql on a real
  local Postgres 16 (with a stand-in for Supabase's auth schema) and
  exercises them: the exact Elo for a win over three bots (+62), a loss
  (−10) and a head-to-head (+16/−16); bots never moving; XP, the daily
  bonus and its reset the next day; the brake; Deal's old call feeding the
  new tables and `profiles.elo`; every loadout refusal; that a browser role
  cannot write any of it; and that the files are safe to re-run.
- `passsim` (33 pins): the catalog is complete and drawable, seasons are
  Brisbane months, tiers, XP, Elo, owning, equipping — and the co-pin that
  the numbers in pass.js are the numbers in home.sql. Nine mutation proofs.
- `homesim` (55 pins): the real page in jsdom over an in-memory Supabase,
  through its own buttons; then Settlers and Deal as launched from it.
  Seven mutation proofs.
- `tools/render-home.js`: every tab, the sign-in sheet and a guest's view
  at phone size, plus Settlers wearing two islands — looked at before
  shipping.

Root causes of what the build caught:
- Equipping silently did nothing: the account module only learned who was
  signed in when a page asked it at boot, and the home screen signs in
  through identity.js, so `set_loadout` was refused as a guest. It now
  checks the session at the moment of the call. Caught by `homesim`.
- Two pass items shared a name (Sunset). Caught by `passsim`.
- `schema.sql` is not safe to run twice (it re-creates policies it does not
  drop) — found by the SQL check, pre-existing, left alone and noted in
  home.sql's header rather than changed under a live database.

Not in v0.1.0, and why:
- **Your Games for slow games.** It lists only a Deal table you can rejoin.
  Hour-a-move Deal and hourly Settlers need games that live on the server.
- **Settlers with friends, and Settlers challenges.** Settlers has no
  online rooms yet; the lobby says Coming Soon.
- **Deal's room waiting list is still drawn by the Deal page.** You reach
  it straight from the lobby and never see Deal's menu, but the list of
  who has joined is a live connection that cannot survive leaving one page
  for another; moving it means reworking Deal's netcode and deserves its
  own pass.
- **Other people seeing your cosmetics in a game, emotes, piece styles,
  Deal card faces, a paid track, matchmaking.** The loadout is stored on
  the server and friends' avatars already show on the home screen; in-game
  it is your own screen for now.
- **Bot difficulty levels.** The three Settlers bots are graded by measured
  strength; Deal's bots share one brain and one rating.
- **Game results are reported by the player's own device**, as Deal's
  always were. Fine among friends; a server-run game is the real fix and
  arrives with slow games.
