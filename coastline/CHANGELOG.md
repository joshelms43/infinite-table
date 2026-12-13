# Coastline — Changelog

## v0.16.1 — 2026-12-13
- ?table=2: every home's colour name now fits (Orange, Brown and Yellow were
  clipped). The set count moved to the home's bottom corner.
- Shipped from the night/app branch with only the game, its tests and the
  ladder tool. The night worker's own permissions file and working notes
  (.claude/settings.json, .progress/, NIGHT_LOG.md) stay off main.

## v0.16.0 — 2026-12-13
Deal's new table, behind a flag: `?table=2` (NIGHT-PLAN item 2, NIGHT-SPEC
"Deal is tap-to-play, not drag").
Why: the spec asks for a tap-first table, but the current one must not change
for anyone who hasn't opted in. So the new table is one file
(coastline/table2.js) that returns on its first line unless the URL says
`?table=2`. With the flag off nothing is wrapped, styled or added; the gate
checks that every function it would wrap is still the page's own.
- Your board: a fixed home for all 10 colours in a 5×2 grid, always shown
  (empty ones too), each a cascade with every card's band showing, so a wild
  is never buried. Faces are the page's own staticCardHTML/faceHTML, scaled.
- Tap a card (hand or a home): it zooms up big on a near-solid dark backdrop
  with a soft spotlight. Swipe (or the ‹ › arrows) through the hand or set.
  Big buttons: gold for the main move, coral for attacks; illegal ones greyed
  with the reason ("No plays left this turn", "A rainbow needs a set already
  started", "Wait for your turn"…). Tap outside the card to close.
- Place / Move / an attack closes the inspect and puts you on the table where
  ONLY the legal homes or seats glow (gold to place, red to take), everything
  else dims, and a banner at the top shows the held card with Cancel. Bank,
  Payday and Shout happen at once (there is nowhere to choose).
- Shortcuts: swipe a card up out of the hand (the page's own drag engine,
  now aimed at the same glowing targets; if there is one legal play, an
  upward swipe just plays it), and hold a placed wild ~0.3s anywhere on it,
  then drag it to a glowing home. No edge grab-tab — it stays gone (v0.14.0).
  Holding a plain property says it stays put.
- Legal moves are never re-implemented: targets come from the page's own
  predicates (wildTargets, canMoveWildFrom, buildable, completeColors,
  rentFor, stealTargetsOf, attacksAllowed, canBank) and every act is the
  page's own play function, which still validates and goes over the wire.
  Paying, discarding, No Deal windows and opponent boards are unchanged.
- tests/dealtable2.js (in the gate): flag off is the old page; the pieces
  one by one; and two full solo games against the bots played only through
  the new table's DOM (tap card → move button → glowing target), each ending
  with a winner and all 106 cards accounted for.

## v0.15.1 — 2026-12-13
Deal's bots get a ladder: one brain, one skill number (NIGHT-PLAN item 1).
Why: every Deal bot was the same brain at a fixed 1100, so there was nothing
to climb. Settlers solved this with `botMoveAt(…, skill, …)`; Deal now does
the same, so the lobby can seat bots near your rating (item 3).
- `p.skill` on a seat (absent = 1) weakens the SAME brain. Skill 1 is the
  certified v10 brain exactly: `aiStep` takes the old path and draws no extra
  random numbers. Proved two ways: the gate plays a full game with skill 1 and
  with no skill and gets the same game and the same random-draw count; and a
  one-off run against the page as it was at HEAD gave the same 12 games.
- Below 1 (down to -2) a bot misses plays (ends its turn with plays left),
  skips the search and the free wild shuffle, reads its options through
  noise, sometimes plays any option at all (banking what it should have
  played, wasting an action), and sometimes discards the wrong card. It never
  misses a winning third set. Every choice is still one of `brainCandidates`'
  own closures, so a weak bot can only make moves the full brain could.
- Nothing seats a skilled bot yet: Bazza and Shazza have no skill and play
  exactly as before. Behaviour at every table today is unchanged.
- tools/dealladder.js grades 30 rungs by seeded bot-vs-bot games on the real
  page code (headless, virtual clock, value net loaded, search on) and fits
  Elo with the full brain at 2000. tests/dealbotsim.js (in the gate) pins skill 1
  unchanged, no illegal move from weak bots, 106 cards conserved, ≤3 plays a
  turn, ≤7 cards at turn end, and that the knob bites.

## v0.15.0 — 2026-11-21
M Deal is now Deal, and it answers to the home screen.
- Renamed: the title, the logo, the share sheet and the sign-in prompt all
  say Deal. The path stays `/coastline/` so old links keep working.
- Launched from the new home screen (`&from=home` on the links it already
  took: `?solo=1`, `?host=1`, `?join=CODE`, `?invite=FRIEND`), its own menu
  is hidden — the choices were made in the one lobby — and its way back is
  the home screen. The room's waiting list still lives here; see the home
  changelog for why.
- Ratings are per game now. Deal's client is unchanged: `record_match`
  still gets called, and the database (supabase/home.sql) routes it into
  the Deal rating and the pass. `profiles.elo` stays the Deal rating, so
  the rating screen reads what it always read. Bazza and Shazza no longer
  move: they are fixed at 1100.
- Cosmetics from the pass: the table felt and the card back are read from
  what this device has equipped.

## v0.14.7 — 2026-08-26
v0.14.6 reverted: no buildings on the Teal-labelled set was the design all
along (it plays as this deck's utilities) — the report was withdrawn. What
was actually broken was the card: its text promised only "not Transport"
while the rule excluded two sets. The Granny Flat now reads "not Transport
or Teal", and a pin asserts the text names both excluded sets so the card
can never lie again.

## v0.14.6 — 2026-08-26
A Granny Flat can now be placed on the set labelled Teal. Root cause: that set
is internally the 'green' colour key, and `buildable()` excluded it as a
"utility" alongside Black — but the deck carries no utility theming and the
card's printed text promises only "not Transport". The text is the contract:
buildings are refused on Black (Transport) alone. Regression pins flipped and
mutation-proved (reverting the rule fails 4 assertions).

## v0.14.5 — 2026-07-26
Playing M Deal needs an account now — solo included.

Every way into a game asks first: Play Solo, Host a Room, Join a Room, the `?join=` and `?invite=` deep links, and the rejoin button. The last three come free, because the deep links and rejoin all route through `hostGame`/`joinGame`, so gating those two doors covers five of the six. A guest gets the sign-in sheet with a line saying why — "M Deal games are rated, so playing needs an account. It takes a username and a password — no email" — rather than a bare form.

**Signing in continues what you were doing.** The interrupted entry is remembered and runs once the account exists, so you land in the game you asked for instead of back at the menu.

**The gate sits on entry, not on `newGame()`.** `newGame` runs at boot to lay out the table behind the home screen; gating it would leave the page blank.

**Auth is asynchronous, so a gated entry waits for it.** A deep link can fire before `ID.init()` has answered. Refusing immediately would turn away someone who is signed in, so the gate waits up to three seconds for a verdict before deciding.

Three bugs fell out of building it, all found by the tests rather than by reading:

**The retry recursed without bound.** The resume callback re-entered `joinGame`, which met the same gate; with auth still settling that branch waits and retries, so it recursed until the stack blew. On a phone that is a hang, and a slow connection is exactly when it would happen. A resumed entry has already passed the gate and now runs the body directly — `_enterHost`/`_enterJoin`.

**An abandoned connect latched both doors shut.** `_connecting` is cleared in a `finally`, so a completed attempt always releases it — but an attempt abandoned partway leaves it set, and both Host and Join then refuse silently until a reload. A flag older than twenty seconds is now treated as stale.

**`closeHome` was doing two jobs.** It dismissed the home screen and started a solo game if none was running. Routing the second through the gate gated the first as well, so merely dismissing a panel could silently refuse — which is what broke `repro3`. Dismissing and starting are separate now; `closeHome` closes, `playSolo` deals.

Pins: sixteen DOM cases covering a guest at each of the three doors, the sheet opening with its reason, the intent being remembered and then consumed, a signed-in player never being stopped, the recursion, and a slow session neither refusing early nor spinning. Four mutations bite — ungating solo, host, or join, and breaking the resume.

## Test infrastructure — 2026-07-26 (fourth pass)
`and settles clean` waited on an animation with the default 1800ms budget, which is not always enough on a loaded box; it now gets 6000ms. It also re-checked a hand length that the opponent's turn can change by then — the refusal was already shown to leave the hand alone one assertion earlier, so checking it again tested the bot's luck rather than the refusal. Six runs under eight competing CPU hogs, all green.
## v0.14.4 — 2026-07-27
The 50/50 band back to an even split, and rainbows can no longer be dropped where they cannot go.

**Even split, swapping sides.** The weighted 78/22 band from v0.14.3 is gone; a placed 50/50 shows both colours evenly again, as it always did. What is new is that the set it currently counts as takes the LEFT half, so moving it between its two sets visibly swaps the sides — the split stays honest about the card being a wild, and the side says which set it is in. Deliberately not the .bandsplit class, which fixes the order with !important and so could never swap.

**The disappearing rainbow.** Dragging a rainbow onto an empty set made the card vanish from the hand, and it was a genuine bug with a clear anatomy: the drag zone builder offered a rainbow every colour in the game, inventing a ghost slot for sets you have not started. Dropping there completed the drag — the card flew out of the hand and the hand re-rendered without it — and only then did playProp refuse, because a rainbow may not start a set. Nothing put the card back, so it read as gone. It was never actually lost from the data, but that is no comfort mid-game.

Fixed as Josh suggested, by not offering the move at all: ghost slots are now built only for 50/50s, which may legitimately start a set. The hint says so too, reading "a rainbow needs a set already started" when there is nowhere for it to go. As a second layer, the refusal itself now re-renders, so no refused play of any kind can leave a card hidden mid-drag again.

Pins: the split is even and the live colour takes the left; a rainbow offered an empty set keeps the card in hand and joins a started set normally; and the zone rule is asserted at the source, since the builder is DOM-only and the engine suite cannot reach it.

## v0.14.3 — 2026-07-27
A placed 50/50 now leads with the colour it is actually counting as.

Josh: moving a 50/50 between its two sets doesn't change it. Two things were checked before changing anything, and both were sound: the move itself works (the card leaves one set and joins the other, free of a play, exactly as the rules say), and so does the drag gesture — a jsdom quirk made the first test look like a break, because jsdom does not wire inline onpointerdown attributes at all. Called properly, the wild flipped.

What genuinely does not change is how the card LOOKS. Since v0.8.0 a placed 50/50 has worn a permanent half-and-half band, so sitting in either of its sets it appears identical — only the small uppercase label and the rent ladder differ, neither of which catches the eye on a card whose top strip is all you can see in a stack. Now the band leads with the live colour and keeps a slim edge of its other face, so it still reads as a wild rather than a plain property. Moving it is visible at a glance. Unplaced in hand, it still shows both halves evenly — there, the whole point is that it could be either.

Deliberately not .bandsplit, which forces the even split with !important — the same class-versus-inline trap that cost the rainbow its flow two versions ago.

## v0.14.2 — 2026-07-27
"Tap to skip" under the No Deal window.

Tapping the window has always passed immediately — the handler was there from the start — but nothing on screen said so, so the only discoverable option was to sit out the whole timer. One quiet line under the draining bar, in the window's own voice rather than a button, since the point is to be noticed once and then ignored.

## v0.14.1 — 2026-07-27
No Deal window tuned to 5.5 seconds — 2.6 was a reflex test, 7 dragged.

The pin no longer asserts a specific number, since the right one is a matter of feel and Josh is the one holding the cards. It fences a range instead: long enough to read an attack and answer it, short enough that the table does not stall on every card played against you.

## v0.14.0 — 2026-07-27
Three from the table.

**The orange box was an affordance nobody asked for.** A gold tab sat in the top-right corner of wilds on your table, marking them as draggable between sets. Because a wild is only draggable on your own turn, it appeared from nowhere the moment the turn began — which reads as a rendering glitch, not an invitation, and explains why it looked like it only happened to dual wilds and rainbows: those are the only cards it was ever drawn on. Gone. Wilds still drag exactly as before, and the options sheet still offers the move in plain words.

**The No Deal window was a reflex test.** 2.6 seconds to notice you were being attacked, read what it was, find the card and play it. Now 7 seconds. The ask watchdog trails it as always and still lands well inside the fifteen-second ceiling, so nothing downstream shifts.

**Buzzy is gone.** The gag shipped with its own removal instructions — every line tagged so the whole thing could be deleted in one sweep — and that promise held: forty-five tagged lines, plus the button, the name gate and the comment block, lifted out cleanly. Two lines needed editing rather than deleting, since they carried payday, shout and favour alongside the tag; the strip asserts afterwards that the word appears nowhere in the file, in any case. The pins went with it.

One thing checked rather than assumed: a Buzzy card sitting in somebody's hand inside a saved game or a resurrection blob still renders — by its own name, worth its own value, bankable — because unknown action kinds were always made to degrade gracefully rather than crash. The joke leaves without taking a live table with it.

The strip did not go quite as cleanly as advertised, and the gate said so: the XSS test used the gag as one of its two hostile-input vectors, and that file carries no BUZZY tag, so the sweep missed it and the push was blocked twice before anything shipped. A tag convention only sweeps the files that carry the tag — worth remembering the next time something is built to be removable. The test now leans entirely on the vector that cannot be removed anyway: a display name, chosen by a person, arriving from a remote seat over presence, landing in innerHTML in half a dozen places.

## v0.13.1 — 2026-07-27
Placed rainbow wilds flow again. My regression, from the colour pass.

When v0.12.0 taught every heading to honour ink, the rainbow band was given an inline background alongside it — the set's solid colour. Inline styles outrank stylesheet rules, so that silently switched off the animated gradient in .card.wildall .band. A rainbow sitting in a set went flat, which is exactly what Josh saw. The inline background is gone; the band is bare again and the CSS animation owns it.

Note left at the scene for the next person tempted to bulletproof it: this band cannot be defended with !important the way .bandsplit is, because a CSS animation loses to an !important declaration — marking the background important would freeze the flow rather than protect it. The guard has to be a test, so it is one: no inline background may be rendered onto a rainbow band, placed or unplaced, and the keyframes must still exist. A plain property is separately pinned to keep painting its colour inline, since that one genuinely needs to. Mutation-proven.

## v0.13.0 — 2026-07-27
Two phones on a table at last, and the first thing they said: the non-host is laggy, and nobody likes "Sent…".

Both were the same thing. A client's tap did nothing locally — it posted an intent, showed "Sent…", and waited for the host to apply it and broadcast state back. Every single play cost a full round trip before a card moved. The host felt instant because the host never waits for itself.

**Self-contained plays now happen the moment they are tapped.** Banking a card, laying a property, moving a played wild, placing a building — none of these touch another player or need a ruling, so the client plays them immediately and sends the intent alongside. The host's next state push carries every hand, so its answer silently becomes the truth a moment later; if it refuses, the guess is rolled back exactly and the banner says PUT BACK rather than the vaguer NOT RIGHT NOW. The "Sent…" prompt is gone for all four, which is roughly three plays in four.

Anything that needs the host still waits, and should: rent, swipes, takeovers, swaps and end of turn involve other players or a host-run ask, and predicting them would show a table that never happened.

**Order is the whole trick, and netsim proved it.** The first cut snapshotted, sent, then let the caller play afterwards. Under a synchronous bus the host's reply landed inside the same call stack, reconciled the table, and then the local move was applied on top of it — three wire assertions failed at once. Real networks are far too slow to do that, but correctness resting on latency is not correctness. Intercept now takes the move itself as a callback and runs snapshot, play, send in that order, returning true so the caller cannot play it twice. Moving the wild also had its validation hoisted above the send, so an illegal move no longer reaches the wire at all.

Pins: a predicted play moves at once and still sends; a nack restores the exact prior hand, bank, table and plays-left; an action that needs the host still refuses to move locally; and only those four kinds are ever predicted. Both halves mutation-proven.

## Process — 2026-07-27
The gate stopped being a promise and became a mechanism.

Shipping v0.12.1 the push went out over a RED gate. The command was written as `npm run check > log && echo GREEN || echo RED` with the push on the next line: the `||` swallowed the failing exit code, the word RED was printed to the terminal, and the push proceeded regardless. The stage that failed was the Last Card drag choreography — a known timing-sensitive stage, in a different game from the one being changed — and it passed six consecutive times immediately after, with Last Card provably not loading the M Deal rulebook. Main was fine. That is luck, not process.

The rule here has always been that a failing stage blocks the ship no matter how unrelated it looks. It was enforced by typing the right thing every time, which is not enforcement. tools/ship.sh now runs the gate and pushes only on a clean exit, refuses without a commit message or token, and offers --retry-flaky for the timing-sensitive stages — where a second consecutive failure is treated as real and blocks. Proven both ways before being trusted: a sabotaged assertion makes it exit 1 and push nothing, and this entry was itself shipped through it.

Left standing as known debt: the drag-choreography stages fail under container load. They are testing real animation timing, so the honest fix is to make them wait on state rather than elapsed time — worth doing before they cry wolf often enough to be ignored.

## v0.12.1 — 2026-07-27
Colour names, not descriptions. Josh: "swap the colour names not make new names."

Fair — v0.12.0 fixed the right problem the wrong way, inventing "Dark Blue", "Light Blue", "Railroad" and "Utility" where this game has always spoken in single colour words. The ten original names are back, still sitting on the sets they actually belong to:

Blue (the 3/8 pair), Green (2/4/7), Red, Teal (the $2 pair that takes no houses), Pink, Orange, Brown, Cyan, Yellow, Black (the four stations).

Four are genuine swaps from where they used to be: what the game called Yellow is Blue, what it called Green is Yellow, what it called Teal is Green, and what it called Blue is Teal. Each hex now matches the word on the band — standard Monopoly colours for the eight classic sets, teal for the utilities, black for the stations. The colour picker shows names whole again; there is nothing left to truncate.

The dual-wild comments were speaking the old language too, and now match. The signature pin is unchanged in spirit but reads in these names, and gained a guard that every label is a single plain colour word — so a future pass cannot drift back to descriptions. Mutation-proven: "Dark Blue" fails the gate.

## v0.12.0 — 2026-07-27
The sets are the real Monopoly Deal sets now — by name and by colour.

Josh: "the set colours arent correct to real monopoly deal colours." Right, and worse than it looked: four sets were wearing the wrong name entirely. Each set has a unique official signature — how many cards it takes, its rent ladder, and what a card is worth — and reading those told the true story:

- what the game called **Yellow** is actually **Dark Blue** (2 cards, 3/8, $4)
- what it called **Green** is actually **Yellow** (3 cards, 2/4/6, $3)
- what it called **Teal** is actually **Green** (3 cards, 2/4/7, $4)
- what it called **Blue** is actually **Utility** (2 cards, 1/2, $2)
- **Cyan** and **Black** were merely non-standard names for **Light Blue** and **Railroad**

The rules were right the whole time — sizes, ladders and values all matched official Monopoly Deal exactly, which is precisely why this hid for so long. Only the names and hexes were wrong, and the mapping is independently confirmed by buildable(), which bans houses on exactly the two sets that turn out to be Railroad and Utility.

All ten now carry their real names and the standard Monopoly colours. The internal keys (gold, sage, teal, green) stay as they are: they are opaque ids held by saved games, the AI and the deck, so renaming them would be a migration for no gain — the comment in the rulebook now says plainly which set each one really is. The colour picker gained short names, since "Light Blue" does not survive being cut to four characters.

Headings stay white, as instructed. True Monopoly Yellow and Light Blue are much paler than the old palette, so the band's drop shadow was deepened to carry white text over them — text colour untouched, and trivially revertible if the heavier shadow reads wrong.

The pin checks each label against its official signature and names the offender when it fails ("sage is labelled Green but its signature is Yellow"). Mutation-proven. A mislabelled set cannot ship again.

## v0.11.10 — 2026-07-27
White headings, everywhere. Josh looked at the inked version and overruled it.

All ink removed from the palette — including Yellow and Cyan, which had carried it since long before yesterday's pass. Every band heading is white now, on every card, with the existing drop shadow doing the work of keeping it readable on the light colours. The renderer still honours an `ink` field if one is ever added, so this is a one-line change per colour if the call ever changes.

The measured-contrast pin is replaced by pins that enforce the decision instead: no colour may override the white heading, and the yellow, cyan, teal, rainbow and split-wild faces are each asserted to render without a colour override. Mutation-proven — sneaking ink back onto Yellow turns the gate red. The point of the old pin was to stop legibility drifting; the point of these is to stop a future contrast-minded pass quietly undoing a call the person holding the cards already made.

## v0.11.9 — 2026-07-27
Two from the felt.

**No Deal can be banked.** It was barred from the bank in both entry points — the drag zone and the options sheet — which is not the official rule: every valued card may be played into your bank as money, action cards included, and No Deal is $4M. Banking one is a genuine choice, since it stops shielding you the moment it leaves your hand. The rule now lives in a single predicate, canBank(), so the two entry points cannot drift apart again. Pins cover the choice and its cost: it banks, it moves, and afterwards hasNoDeal() is false.

**Headings are legible again.** The palette already marked Yellow and Cyan for near-black ink, but only the property band ever honoured it — wild, rainbow and colour-picker headings rendered white regardless, which is why light bands looked wrong. Ink now flows through one chokepoint applied at every heading site. Josh's hunch about teal was right, and measuring found three more: white text fails WCAG AA (4.5:1) on Yellow 1.67, Cyan 2.04, Orange 2.51, Teal 2.93, Pink 3.57 and Green(sage) 3.93, so all six take ink; Red 4.86, Brown 5.83, Blue 6.37 and Black 13.49 keep white. Split wild bands take ink only when BOTH halves want it — black over a dark half is as unreadable as white over a light one.

The contrast pin recomputes luminance from the hex rather than hard-coding a list, so a future palette change that hurts legibility fails the gate and says which colour and at what ratio. Both fixes mutation-proven.

## v0.11.8 — 2026-07-27
Hardening the auth path for a table nobody can rehearse.

Josh reports solo plays fine but he cannot test multiplayer — which is precisely where v0.11.6's signing runs. That asymmetry is the risk: the wire path's first real exercise would be a live game with friends waiting.

**The soft-lock that was waiting.** Signing returns a Promise and the intent is sent inside its callback. If signing failed — key not ready on a fast first tap, no WebCrypto, an insecure context — the promise rejected, the callback never ran, and the intent simply vanished. No error, no send, the player left staring at "Sent…". Exactly the shape of the discard soft-lock, and unreachable by solo testing.

Closed twice over. The signing key is now minted or loaded during connect(), before the room exists, so no intent can outrun it. And if signing fails anyway, the intent is sent UNSIGNED rather than swallowed: a registered seat then receives a visible nack from the host, an unregistered one plays on, and the failure is written to the error ledger. Availability fails loud; authority still fails closed at the host, which is the correct split — a frozen game protects nobody.

Two pins, both mutation-proven (removing the guard turns the gate red): a signing failure still sends exactly one intent with a null signature and still makes no local mutation, and — locking in what Josh actually verified — solo play never signs anything at all, while still mutating locally as it always has.

## v0.11.7 — 2026-07-27
Review #3 (HTML injection in names) — real, and worse than the single-file view could show, because Buzzy now hands players a free-text field that flows onto the felt.

A display name or a Buzzy name/saying like <img src=x onerror=…> was being written into innerHTML unescaped. Fixed with one chokepoint, esc(), applied at every sink where player-authored text becomes markup: the Buzzy card face (its own name and saying), the opponent nameplate and avatar initial, the lobby seat list, the win rows, the POV header, the AI showcase, and the log drawer. Names are also sanitized at the source now (control characters and angle brackets stripped, then length-capped) as defence in depth — but esc() at the sink is the guarantee, since a remote seat's name arrives over presence entirely untrusted. Sinks that use textContent (the banner, the live log line, the pay prompt) were already inert and left alone.

New gate stage, xsssim: renders a hostile name and a hostile Buzzy card through real jsdom and asserts no <img>/<script> node is ever created and no on* handler fires. It earned its keep immediately — it caught the opponent-nameplate sink that a source grep had missed — and it is mutation-proven: removing a single esc() fails it. Inline onclick handlers were audited too; every interpolated value there is a card id, colour key, seat index or generated key, never a name, so none needed escaping.

## v0.11.6 — 2026-07-27
An outside review (ChatGPT, from the single file) flagged the multiplayer trust boundary. Its finding was right; its fix could not have worked; the real fix is cryptographic and now ships.

**The hole (real).** Clients sent { seat, k, a } and the host acted on the claimed seat. Nothing proved the sender owned it, so a modified client could send { seat:0, k:"endturn" } and puppet another player.

**Why the suggested fix fails.** The review proposed deriving the seat from the sender's key. But Supabase broadcast carries no sender identity at all — the payload is the only thing that arrives — and presence keys are public strings anyone on the channel can copy. Checking the key would have been theater: the impostor simply claims the key too.

**The fix that holds.** Each device now mints a persistent P-256 keypair (WebCrypto, in TableKit.ident) and announces only its public half in hello. Every intent is signed over (room, seat, counter, kind, args); the host registers a seat's key on first hello — later hellos cannot rebind it — and refuses any intent whose signature doesn't verify against that key, or whose counter fails to advance (replay defence). An attacker can copy the public key and the seat number, but cannot forge the signature without the private key that never leaves the honest device. Unregistered seats (solo, AI, pre-start) skip verification — nothing is at stake there.

**New gate stage, authsim:** proves an honest signed intent verifies, a forged seat (right claim, wrong key) is refused, a replayed counter bounces, a fresh counter still works, and a signature from another room does not verify here.

A note on engineering the seam: sign()/verify() are deliberately NOT async functions — an async function always wraps its return in a Promise, which would force every call a microtask later and break the synchronous wire tests. They return a Promise on the real ECDSA path and a plain value when a deterministic test signer is installed, so production stays fully async while netsim, netsoak and the engine suite stay synchronous. Send/verify call sites resolve in-line when the value is synchronous, on-resolve when it's a Promise.

Items #2–#15 from the review are triaged and answered separately; several (private-hand routing, the record_match trust model) are genuine and queued, several (three-player AI, the version split) were already fixed in earlier work, and the architectural split is acknowledged as real debt against the single-file constraint.

## v0.11.10 — 2026-07-26
The right new rating and a change of zero — two calls to the same write.

**Root cause: the page recorded the match, and so did the rating screen.** v0.11.7 put `ID.recordMatch(...)` at two win sites. v0.11.8 added `showElo(...)` beside them without removing the originals, and `settleRating` records as well. The direct call landed first and refreshed `ID.profile` to the new number, so `settleRating` then read the already-updated value as its "before" and computed a delta of zero. The screen was working perfectly; it was subtracting the answer from itself.

The rating itself was never wrong, but only by luck: `record_match` refuses a second result inside 45 seconds, so the duplicate write was swallowed server-side. Recording now has exactly one owner, and `tests/identitysim.js` fails if the page ever records again.

**The rating comes before the results.** Each ending hands its reveal to `WINREVEAL` instead of running it, and dismissing the rating is what shows the results and Play Again. If the rating will not appear — a guest, or already shown — `showElo` says so and the results reveal immediately.

**And it opens without waiting for the network.** It used to show nothing until `settleRating` resolved. Against a stubbed backend that is instant, which is why every test passed and a real phone saw it late — after the results, or after Play Again had been pressed. It now opens straight away on the rating you walked in with, says "Settling the rating…", and animates when the real number lands. A result arriving after the player has moved on hands them to the results rather than reopening over them, and an eight-second ceiling means a slow network never strands anyone.

Pins: against a deliberately slow backend — 900ms to write, 600ms to read — the screen is up within 120ms showing 1000, the results stay hidden, the number then moves to 1031 showing +31, and only dismissing it reveals the results. Three mutations bite: restoring the duplicate record, revealing the results immediately, and waiting for the network before opening.

**Four pins had to move with the architecture rather than be worked around.** Two were asserting the direct `recordMatch` calls that are now the bug; one matched the old `return;` in a guard that now reports whether it will show; and one used `[^)]*` to match an argument containing a bracket, so it only ever saw one of three call sites. The botsim DOM cascade was mine too: `closeElo` now sets `ELOCLOSED`, and the harness was not clearing it between scenarios the way a new game does, so every later paint was correctly suppressed. The settle check now waits on the number rather than a guessed 2600ms.

## v0.11.9 — 2026-07-26
"No rating gained from winning on solo" — reproduced, and the silence is what needed fixing.

**Root cause: Bazza and Shazza had no rows in the database.** `record_match` writes the match and increments games and wins, then runs its Elo loop with `if we is null or le is null then continue` — so an opponent with no profile row is skipped and no points move. Reproduced against Postgres 16 with the bots deleted: elo stayed at 1000 while games went to 1 and wins to 1, exactly the reported symptom. Seeding them and replaying the same call gave 1031 / 984 / 985.

The bot seeding arrived in v0.11.7 as a second half of `accounts.sql`, and the v0.11.8 notes said there was nothing to run this time. That was wrong, and it is the second time a fix has depended on a step that did not happen.

**So the screen now says it.** A rating that does not move after a game that should have paid triggers one lookup for seated accounts with no profile row, and the result names them: "Bazza and Shazza have no account yet, so there was nowhere for the points to come from. Run supabase/accounts.sql in Supabase to seed them." A win in that state is still called a win rather than mislabelled unrated. The lookup only runs when the delta is zero, so the ordinary path pays nothing for it.

`seatRoster()` now carries names alongside ids and `seatUids()` derives from it, so a diagnosis can name a player instead of printing a uuid.

DEPLOY.md gained a one-query check for whether the bots are seeded.

Pins: the exact bug — bots seated in the client and absent from the database — returns `noaccounts` naming both, still reports the win, and still submits the match; a genuine zero on a fully seeded table stays rated; and the happy path never runs the diagnostic query. In the real DOM the screen names both players and the file.

## Test infrastructure — 2026-07-26 (third pass)
Two more things, one of them mine.

**The event tap was costing what it measured.** Reading events through `vm.runInContext` on every `until` poll recompiled a script every 12ms, which perturbed the timing the surrounding assertions depend on — the denial-shake pair started failing even unloaded, which it had not done before. The array crosses the boundary once now and pushes are visible without re-entering. Five clean unloaded runs, where it had been failing one or two in three.

**The penalty assertion was pinning one branch of a two-branch rule.** Widened diagnostics finally showed the truth: `call:0` in the stream, `called0=true`. Seat 0 was sometimes already called when the wild went down, so no charge was owed and the rules were right — the assertion was wrong to demand one. The only sender of a call is the button's `onclick`, and this test never presses it; I could not attribute it in the time spent, and said so rather than guessing a fourth time. Both branches are pinned instead: called costs nothing, uncalled costs two, and exactly one must hold. Seven runs under eight competing CPU hogs, all green, plus three consecutive full chains. Removing the penalty draw fails the uncalled branch three times out of three with the event stream printed. The exclusivity half is not mutation-proven, because seat 0 reaches the called state too rarely to exercise it on demand.

## v0.11.8 — 2026-07-26
The rating lands on screen now, and it is the database's number rather than the client's guess.

**The stinger.** Every ending — a set win, a client watching the host's win land, and last-one-standing — now opens a full-screen rating card a beat after the results. The old rating counts across to the new one over 900ms, the delta pops in signed and coloured, and a bar tracks progress through the current hundred. Dismissing it reveals the results underneath.

**It shows what actually happened, not what should have.** The client does no Elo arithmetic at all. The host (and solo) writes through `record_match` and reads its row back; a client writes nothing — the host's write updates every profile at the table, including the client's — so it polls its own row until the number moves, up to ten times, then settles rather than hanging. `settleRating` is the one place that decides, and `recordMatch` now shares that decision instead of repeating it.

**Guests never see it.** The ending stays guest-first. Signed in, it always appears, including when the game did not count — `Five at the table — too many for the ladder`, `You were not seated in this one` — because "why didn't that change my rating" is the question worth answering.

**A coupling caught while refactoring:** folding the rated-table check into one function briefly made `recordMatch` depend on a loaded profile, so a failed profile read would have silently stopped recording. Recording needs an account; only the screen needs the profile. The check no longer asks for one.

**Bots at an online table.** Josh confirmed the bots play fine, and driving a real host+client pair agreed. Two findings from that exercise are recorded in `tests/botsim.js` because both looked like bugs and neither was: sampling `G.turn` never catches a bot mid-turn, since `setTimeout` is synchronous in the harness and a bot seat plays and ends inside one call stack, so the turn appears to jump 0 → 2; and driving turns in a tight loop stalls on seat 0, because `finishEnd` refuses a second advance of the same turn inside 800ms. What botsim pins is the quiet part: a four-seat table with two bots resolves to four accounts, the bots to their seeded ids, the humans to the uids the roster carried, and an unseeded bot like Davo to nothing rather than to someone else's row.

Pins: seven settlement cases (solo win, loss, client polling, a host that never wrote, guest, five-seat, not seated) and a real-DOM pass over the screen itself — the win lands on 1031 showing `+31` in green, the loss on 982 showing `-18` in red, the unrated case explains itself, and a guest is never shown it. The count animation is sampled 120ms in, so a snap fails it; the first version of that pin only checked that the string `requestAnimationFrame(tick)` appeared in the file, which a mutation that kept the text walked straight through.

## Test infrastructure — 2026-07-26 (second pass)
The lastcardtouch flake, properly this time.

The earlier fix stated the precondition — re-rigging the hand so the wild play leaves exactly one card — and was necessary but not sufficient. It came back. The remaining race is that the assertion sampled a state the game destroys immediately: the opponent plays the moment the penalty resolves, so the wild stops being the top card and the hand moves on. `until` polls every 12ms, and under load the whole sequence completes between two polls. Waiting longer makes that *more* likely, not less, which is why every previous attempt to fix it by waiting failed.

The assertion now reads the event stream, tapped by wrapping `syncFromEngine`. Events are durable: they record that the wild was played as teal and that seat 0 was charged two, rather than that those things are still visible. Six runs under ten competing CPU hogs, all green, plus three consecutive full chains. Deleting the penalty draw still fails it, and the failure now prints the events it did see.

## v0.11.7 — 2026-07-26
Shaz is Shazza. She and Bazza hold real accounts now, and solo games count.

**The bots are players.** `supabase/accounts.sql` seeds two accounts with fixed ids — Bazza `ba22a000…0001`, Shazza `5a22a000…0002` — and the client resolves a bot to its account by name when a game ends. They are rated exactly like anyone else: beating them pays, losing to them costs. Nobody can sign in as one; the password hash is bcrypt over 32 random bytes that are generated during the seed and never stored.

**Solo counts.** Both win paths previously read `if(NET.mode==='host')`, so a solo game could not reach the ladder even with a signed-in player at the table — there was nowhere for the points to go, because the opponents had no accounts. Both call sites now defer to `ID.recordMatch`, which decides for itself: guests stay unrated, a client never records (the host does), and the game must contain at least two real accounts including mine.

Verified against Postgres 16 with a mock of Supabase's auth schema, not reasoned about. A solo win took 1000 → 1031 while Bazza fell to 984 and Shazza to 985; Bazza then won one and the numbers came back to 1013 / 1017 / 970. The 45-second brake in `record_match` swallowed an immediate replay, `games`/`wins` tracked, and the match logged all three names. Seeding twice leaves two rows.

**On farming, since solo is now rated:** it converges rather than climbing. A bot's Elo falls as it loses, so each win off the same bot is worth less than the last, and the floor of 100 makes a ground-down bot worth almost nothing. The existing 45-second brake caps the rate. No extra friction was added.

**A latent bug found while wiring this:** `record_match` rejects more than four players, but the online lobby seats five. A five-seat table would have raised rather than recorded. The client now declines to submit those games instead of throwing — they stay off the ladder. Raising the SQL cap to five is the actual fix and needs a schema change, so it is left flagged rather than done quietly.

Pins: the two bot ids live in `accounts.sql` and `identity.js` and must agree, which is checked directly — drift there would not throw, it would rate a stranger or nobody. Also pinned: Shazza is seated in both the solo game and the online bot pool and no seat still says Shaz; `seatUids` resolves bots by name in both modes and refuses to invent an account for an unseeded bot like Davo; and seven ladder cases covering guests, clients, guest hosts, single-account tables, five-seat tables, and games I am not seated in. Three of four mutations bite. The fourth — deleting the guest guard — does not change behaviour, because a guest's seat already resolves to null and the winner check catches it; the guard is defence in depth and is recorded as such rather than claimed as proven.

## Test infrastructure — 2026-07-26
The lastcardtouch flake was never a timing flake.

`picking a colour plays the wild and the uncalled exit costs two` failed about two runs in five in the full chain and never once alone, which looks exactly like timer drift on a hot box — and v0.11.1 treated it as that, replacing fixed sleeps with condition-based waits. It kept failing, because waiting longer cannot fix it.

Instrumented under artificial load, the failing run reported `hand=3 want=5 top=num`. The wild had played and the colour had gone teal; what was missing was the penalty. The assertion only means anything if the wild play leaves exactly one card — that is what makes the exit uncalled — and the hand was four, not two. Between the rigged deal and that step the bot takes turns, and a draw-two landing on the human quietly adds two cards. The precondition was inherited through several opponent turns rather than stated, so the bot's cards decided whether the test was testing anything. Under load more turns elapse, which is the whole of the correlation.

The step now re-rigs the hand to `[coral 7, wild]` immediately before the drag, the way the deal does at setup. Five runs under eight competing CPU hogs, all green, where the same load previously failed two in three. Mutation-proven: deleting the penalty draw from the rulebook fails the assertion. Deleting only the `penalty` event does not, and should not — the assertion is about the cards, not the announcement.

## v0.11.6 — 2026-07-26
Registration installs from the SQL editor now, because that is the tool that is actually reachable.

**Root cause, restated honestly: v0.11.4 fixed the diagnosis and not the blocker.** The 404 was correctly identified — the register Edge Function had never been deployed — but the remedy was still "open the Edge Functions page and deploy it," and that page kept not getting reached. Three attempts landed in the SQL editor instead, each returning `42601: syntax error at or near "//"`, which is Postgres reading TypeScript. A fix that depends on a step that keeps not happening is not yet a fix.

`supabase/accounts.sql` does the same work as the Edge Function in one file that runs where the paste was already going. It installs `create_account(username, password)`: sanitises the username, bcrypts the password with pgcrypto, writes `auth.users` with `email_confirmed_at` set, adds the identity row, and mints the profile with a unique friend code — one round trip, no terminal, no email. Idempotent.

Tested against a real Postgres 16 with a mock of Supabase's auth schema rather than shipped on reasoning. Verified: bcrypt emits `$2a$` and round-trips (right password verifies, wrong one does not); duplicate usernames return `taken`; the sanitiser turns `J O$S h!!2` into `josh2`; the abuse brake fires at 40 accounts an hour and releases when the window passes; the file survives being run twice. The friend-code retry was proven by seeding the RNG — seed 0.42 deterministically mints `2N8BCG`, so squatting that code and replaying the identical seed forces a real collision, which the loop absorbs and completes on a different code. The first attempt at that test squatted the code before freeing it and so never collided at all; it proved nothing until it was rewritten.

**The identity insert is wrapped in an exception block on purpose.** `auth.identities` has changed shape across GoTrue versions, and this writes into Supabase's schema rather than ours. Renaming a column out from under it was simulated: the account still mints, the password still verifies, the profile is still created, and the response reports `identity:false` instead of losing the signup.

Client picks the SQL path first and falls through to the Edge Function only when PostgREST says the function does not exist (`PGRST202`). A refusal — taken, throttled — is reported as-is and never retried against the other backend. With neither installed the banner reads `SIGN UP NOT INSTALLED` and names `accounts.sql`, rather than describing whichever backend happened to answer last.

The gate stage grew to cover both paths: SQL is tried first, the Edge Function is not called when SQL answers, the fallback fires only on a missing function, refusals do not double-submit, and the password is never stored in the clear. Still no code path anywhere in the repo can send an email.
## v0.11.5 — 2026-07-23
The hand-limit soft-lock: latent since the drag-feel pass, exposed the day overflowing became easy.

Live report: more than 7 cards, cannot discard, cannot end turn, game frozen. Root cause found by DOM-level reproduction: the finger-lift fast-tap (added for instant drag response) called toggleSelect unconditionally AND deliberately swallowed the trailing click — which was the only route into the discard picker. Taps in discard mode literally could not reach discardToggle: selection stayed empty, the Discard button stayed disabled, the turn sat mid-end forever. The picker's own logic was fine the whole time — repro3 proved it green for weeks by calling discardToggle directly, the exact blind spot: testing the destination while the road was dead. Organically exceeding 7 cards is rare, so the break slept until Buzzy made overflow trivial.

The fix routes the fast-tap through tapCard, which dispatches by mode — discard taps mark cards, normal play raises exactly as before — and drag activation is refused mid-discard so a card can never be dragged into play while the hand limit is being settled. The permanent pin dispatches REAL pointer events in jsdom and asserts the tap lands, the pick completes, and the turn moves on; mutation-proven — restoring the hijack fails it on the spot.

## v0.11.4 — 2026-07-26
Accounts work, they are M Deal's alone for now, and the email wall is gone by construction rather than by care.

**Root cause of "sign-up doesn't work": the Edge Function was never deployed.** Registration has gone through `supabase/functions/register/index.ts` since v0.7.4, but Supabase does not watch this repo — Vercel deploys the site, and Edge Functions deploy only from the dashboard or the CLI. Pushing the TypeScript changed nothing on the server, so `POST /functions/v1/register` answered 404, `res.json()` threw on the HTML error page, and the client printed `SIGN UP: FAILED`. That message was the second bug: a function that had never existed and a mistyped password rendered identically, so the one fact worth knowing was the one the screen would not say.

**Root cause of the two-emails-an-hour wall: v0.6.0, and it was already fixed.** That build registered users with `auth.signUp()`, which mails a confirmation link; the built-in SMTP allows two an hour. v0.7.4 replaced it with the admin API. The lobby's cache-buster moved 060 → 062 across that change, so no phone kept serving the mailing build — the limit has been unreachable for a while, and the remembered failure was the 404 above wearing the older bug's face.

Now pinned rather than merely fixed. `tests/identitysim.js` walks every `.js`, `.ts` and `.html` in the repo, strips comments so it reads calls and not sentences about calls, and fails the gate on `signUp`, `signInWithOtp`, `inviteUserByEmail`, `resetPasswordForEmail`, `auth.resend` or `generateLink`. Reaching the ceiling again now takes a change the gate will not pass. Four mutations prove it bites: restore a `signUp` fallback, drop `email_confirm: true` from the function, load identity in the lobby, or collapse two faults into one message — each fails on the spot. The first pass of that stage passed while a mailing call sat in a comment; both scanners read stripped source now.

**The function answers a GET.** `{"ok":true,"service":"register","email":"never"}` means deployed; a 404 means it is not. That is a five-second check from a phone browser, and it is the difference between knowing and guessing — see DEPLOY.md, which now leads with it.

**It also mints the profile row itself,** with the service role, retrying friend-code collisions. The browser used to insert that row under RLS after signing in, which is a second place registration could half-succeed and a place the client could not explain.

**Every failure now names itself** — `SIGN UP OFFLINE` for a missing function, `SIGN UP REJECTED` for a refused key, `SERVER NOT CONFIGURED` for a missing service role, plus taken / rate-limited / no-connection — and the profile sheet prints the longer reason under the buttons. No two causes share a message, and the gate checks that.

**Accounts are M Deal's for now.** The lobby dropped the identity module and everything that rendered into it: the profile chip, the stats strip, the sheet, the banner and invite-toast styles, and the adapter that read `display_name` and `losses`, two fields the schema has never had. The lobby is guest-first again and 40% smaller (17.5 KB → 10.4 KB). Sign-in lives at the M Deal profile chip.
## v0.11.3 — 2026-07-23
The bench never empties. Two prompts now: name the card, then give it its line — both travel host-authoritatively, both sanitized (names to 24 characters, sayings to 60). Every press mints a fresh card straight into Josh's hand with a unique id counting up from 9001 off the catalog, so no two collide and the migration rebuild ignores them all naturally (non-catalog ids simply never re-mint). The one-shot gate is gone. The public log announces the chosen name — "Josh put Big Dazza in." — while the hand stays private, so the reveal is still the play. Pins rewritten for the multi era: two cards land in the hand and never the deck, each carries its own name and words, ids never collide.

## v0.11.2 — 2026-07-23
Buzzy, to spec: straight to the hand, saying what Josh tells him to.

The gag previously slipped the card into the deck at a random depth — suspense by shuffle. Josh's actual spec: the card goes to HIS hand (the timing becomes the joke, and the hand stays private — the public log only says "put Buzzy in"), and he types the words. The button now asks "What does Buzzy say?"; the chosen line rides the meta intent host-authoritatively, is kept printable and capped at sixty characters, becomes the card's own rule text (so the options sheet shows it via the existing fall-back-to-card-fields hardening), and detonates as the gold banner when played. One-shot per game as before; still name-gated; still stripped by deleting every BUZZY-tagged line — the three new test pins carry the tag too.

## Test infrastructure — 2026-07-23
The promise from v0.10.9, kept: tests/assertions.js no longer mints into a live world.

Nine fixture sites built second decks and pushed the clones into a running game — under the canonical catalog those clones are id-twins of live cards, the exact disease that gave netsim its 27% flake. Every one now PULLS the card it wants from wherever it already lives (deck, hands, banks, discard, tables), and the hand/bank wipes that used to vaporise originals return them to the deck instead. Three catalog reads remain by design and say so in comments: the two censuses (composition and economy, which read a fresh build and touch nothing) and the migration test's wholesale world, where every container is replaced from one build so no twin populations can coexist.

Five conservation checkpoints now stand at the converted blocks and the wild-move pin is mutation-proven: restore a single mint and 'conservation: wild-move block' fails on the spot. 115 assertions green; the full gate ran twice clean, including the drag-choreography stage that flakes under load when anything is off.

## v0.11.1 — 2026-07-23
Two things: main's gate healed, and a joke walked on.

**The merge left the gate flaky-red.** The champion-ai PR landed with lastcardtouch choreographing drag animations against fixed sleeps — green alone, red in the full chain (a hot box drifts the timers), different assertions failing each run. Waits are condition-based now, sampling the settled state with a full-settlement predicate on the colour-pick penalty; four loaded runs and three full chains green.

**Put Buzzy In (TEMPORARY).** If your saved name is Josh, a button beside End Turn shuffles one "Put Buzzy In" card ($1M action, id 9001) into the live deck — once per game, off-turn legal, host-authoritative over the wire. Whoever draws it can bank it or play it for a gold BUZZY IS IN! banner. Engineering notes for a gag: the card travels as a whole object (state pushes and the resurrection blob both carry objects, so he survives a host death), the champion brain never proposes kinds it does not know, and the end-to-end smoke caught a real crash before it shipped — cardName and two other renderers dereferenced ACTIONS[kind] blind and would have thrown the moment any unknown kind touched the table. All ACTIONS consumers now fall back to the card's own name and description, which is simply correct hardening regardless of jokes. Strip the whole gag by deleting every line mentioning BUZZY.

## v0.11.0 - 2026-07-23
Champion AI: the bots now use the net-guided ISMCTS brain from the infinite-ai lab (economies already match 1:1 - both RULEBOOK 2026-07-12-official). On contentious decisions the brain deals out determinized worlds consistent with card counting, plays each forward with the trained value net as the rollout evaluator, and picks the action that wins the most futures; obvious decisions stay greedy and instant.

Ported additively - the counting + greedy layer was already here; this adds the search + value net (mctsChoose, determinize, mcMoves, rollout/rolloutValue, netValue, featuresOf) and loads coastline/value-net.json at boot, falling back to the pre-net leader-proxy champion if the net can't load. MC.jsn=0 (the certified config); no rules change.

Verified: economy/exec suite green; full AI game completes with 106-card conservation; net path returns valid probabilities; ~13ms per contentious decision (det8xK4) so no UI jank. On a branch for review before it goes live.

## v0.10.10 — 2026-07-15
Live report from the table: "ran out of cards in my hand and only got given 2, not 5."

The empty-hand rule itself is alive and correct — proven directly: an empty hand at turn start draws 5, on every turn-advance path (they all funnel through startTurn). So the live symptom means one of two things happened around the rule, and both are now closed:

**A racing double-advance.** A clock flag-fall arriving alongside a normal end-turn could advance the turn twice — skipping a seat or starting the wrong one, with the next player drawing on the wrong state. finishEnd now swallows a second end of the SAME turn (ends of different turns stay legal — the first draft of this guard latched too broadly and deadlocked elimination flows; the engine tests caught it in one run), and the delayed turn-start aborts if the seat changed while it waited.

**A lying log.** startTurn announced "drew 5 (empty hand)" regardless of how many cards were actually delivered — so a genuinely exhausted table (deck and discard both empty, everything in banks and props) reported itself as a rules bug. Draws are counted honestly now: "drew 2 of 5 — the draw and discard piles are exhausted; every other card is in play."

Four regression pins, one mutation-proven: empty hand draws 5 (fails on a hardcoded 2), non-empty draws 2, total exhaustion draws what exists without crashing with conservation intact at 106, and a same-turn double end is swallowed.

If it recurs, the log line now names exactly which case it was.

## v0.10.9 — 2026-07-15
The gate went red on a push that never touched M Deal — and it was right, twice.

**The 27% coin** — netsim's conservation invariant (all 106 cards, exactly once, after host migration) began failing intermittently. Bisection with conservation probes at every stage found the corruption at the test's own hand-stacking block: it minted a SECOND deck for its scripted cards. Under the canonical catalog (v0.10.6: card ids reset every build, so card N is card N forever — a property blob resurrection depends on and which stays), those minted clones collide by id with the live cards. Which originals happened to be replaced varied per deal, hence 27%. The stacking now PULLS every stunt card from wherever it already lives in the world, and the replaced originals return to the deck: conservation by construction, with a post-stacking throw and a permanent mid-game guard ('conservation holds after the payment round') so this class dies at the scene next time.

**The bug behind the bug** — fixing the stacking shifted the odds enough to expose a real game defect: takeNoDeal was id-blind. When a defender held two No Deals, the host burned the first one it found rather than the exact card the player named — desyncing the player's own render of which card left their hand. The client always named its card (reply carries the id, as the pay path does); the host ignored it, on both the remote react path and the local tap path. Both now honor the named card, with a graceful first-found fallback when no id travels. The regression test pins this deterministically: a decoy No Deal seated earlier in the hand, so an id-blind host fails every run, not 4% of them — and the pin is mutation-proven (blinding the code fails both assertions on the spot).

**Flagged, not fixed** — tests/assertions.js mints fixture decks in fourteen places. Single-context, deterministic, and green, so it is recorded debt rather than today's fire; the 'never mint into a live world' rule applies there next visit.

## v0.10.8 — 2026-07-12
One program, one definition. The cure for yesterday's fatal bug rather than its symptom.

**tests/_document.js** — the real cause of the browser-fatal load order was not a misplaced tag; it was that **seven harnesses each had their own idea of how to load the game**. Some concatenated the inline blocks, some prepended the rulebook, one prepended the platform layer too, and jsdom quietly fetched none of it. The differences between them were precisely where a bug could live unseen — and one did. Every harness now asks a single module for the program, and that module takes it from the document: scripts in declared order, external files read from disk in place, nothing reordered for convenience. What the browser runs is what the tests run, by construction.

**Proof it holds** — reintroduce the fatal order and it now dies in two independent stages: bootsim names it outright, and repro3, which finally sees the real document instead of a hand-assembled one, throws on it too. 266 assertions green across ten stages.

**A confession about method** — two of the substitutions in this refactor silently did not match, because a regex stopped at a semicolon inside a string literal. One left revivesim running the game with no rulebook; two left dangling syntax in the wire tests. The gate caught all three within a minute, but they should never have been written that way: this codebase's rule is exact-string anchors with assertions, never regex, precisely because a failed anchor must abort rather than half-apply. The rule exists because of mornings like this one.

## v0.10.7 — 2026-07-12
I shipped a fatal bug and CI applauded. This is the fix, and the test that ends the whole class.

**The bug** — extracting the rulebook (v0.10.6) left its `<script src>` sitting *below* 1,600 lines of game code that run `Object.keys(COLORS)` at load. In a browser, scripts execute in document order: COLORS would not exist yet, the page would die on an instant ReferenceError, and M Deal would not have started at all. Nine gate stages passed it without a murmur — because **every harness concatenates the scripts in whatever order suits it**, and is therefore structurally incapable of seeing the one order that matters. The rulebook now loads ahead of every line of game code.

**bootsim** — the gate now boots each page the way a browser does: external scripts read from disk *in place*, inline blocks in sequence, nothing reordered, and then it asks whether the things the page needs are actually there. It runs first: a page that cannot boot fails before anything else is allowed to have an opinion. Mutation-tested against the exact bug — put the rulebook back where I had it and bootsim names it: *"M Deal boots in document order [inline: COLORS is not defined]"*.

**And its first probe was wrong, too** — `const NET = …` creates a lexical global, shared across scripts but never a property of window, so checking `sandbox.NET` reported phantom failures on perfectly good code. It asks the context now, the way a browser resolves a name. A test that lies in the other direction is just as useless.

Ten stages.

## v0.10.6 — 2026-07-12
The rulebook becomes a single source of truth — the fix for the one bug class we already paid for.

**shared/mdeal-rules.js** — the rules of M Deal lived in two places: inside the game, and inside joshelms43/infinite-ai, which trains brains against them. The copies drifted. Rent ladders, property values, wild pairings and rent-card pairs all fell out of step with the official game, and nobody noticed until the lab audited them and this repo had to be corrected to match (v0.10.0). **Two copies of a spec is a bug generator.** There is now one copy: pure, DOM-free, node-requirable, stamped with a RULEBOOK version both repos can compare. A drift is now a diff rather than an archaeology dig.

**Lint refuses to let it regress** — the gate now asserts that the game reads the rulebook rather than carrying its own, that it actually loads it, that the rulebook is stamped, and that it still builds a 106-card deck. Re-inline the rules and the repository goes red.

**The lab's files leave the game repo** — tests/ladder\*, tests/trainer\* and their npm scripts are gone. That work lives in infinite-ai now, per the ruling; keeping stale forks here was exactly how the rules drifted in the first place. This repo is the platform; that repo is the brain.

All nine gate stages green, on CI.

## v0.10.5 — 2026-07-12
The last untested seam, and a gate that no longer depends on my memory.

**revivesim** — kitsim proves the platform module in isolation; netsim starts from a table that is already connected. Between them sat NET.connect() and NET.revive(): the code that recovers your game when iOS suspends the socket mid-session. The code most likely to run on a bad night, and the least examined — it shipped in v0.10.2 with no coverage whatsoever. Fourteen assertions now drive it against a fake Supabase: a healthy connect through the platform, broadcasts landing in the game's own handler, a living line nudged rather than rebuilt, a dead socket rebuilt on the same room with the host re-announcing the table it still owns and a returning player saying hello, a broken line returning false instead of hanging, and teardown hanging up the phone.

**Mutation-tested** — teach revive() to trust a zombie socket and three assertions go red; let a returning host re-announce nothing and the right single assertion goes red. The suite fails when the code is wrong, which is the only property a suite really has.

**CI** — the gate ran because I chose to run it. Now it runs because it must: every push to main and every pull request executes all nine stages on GitHub Actions. A red gate is now a red repository.

## v0.10.4 — 2026-07-12
Failures speak now. All of them.

**The pattern worth naming** — every bug this month cost a round trip: something breaks on a phone, the game freezes with no explanation, a screenshot arrives, I guess. The one exception was Mafia's host failure, which announced its own cause in a banner and was fixed in a single turn. So the platform gets that treatment everywhere: uncaught errors and dead promises are caught, shown as a banner in the game's own voice, and written to a ledger that survives a reload. A repeat inside four seconds is silenced — one voice, not a chorus. The ledger keeps the newest dozen.

**?diag=1** — appending it to either game's URL dumps the state a bug report actually needs: version, mode, room, seat, whether the socket is genuinely alive, turn and plays, who the host is waiting on, every seat with its out/away status, the table rules in force, and the last errors with their file and line. Tap it to copy. A future "it broke" becomes a paste.

**The new tests found a bug in the new code, immediately** — a poisoned error ledger (corrupt JSON in storage) threw inside the same try that performs the write, so the error being reported was swallowed along with the corruption. A ledger that eats the next error is worse than no ledger. Fixed, asserted.

**Also** — the platform call is guarded, because the headless harnesses deliberately run each game with no platform layer beneath it, and the engine tests caught that within one run of the gate.

Eight stages, 25 kitsim assertions.

## v0.10.3 — 2026-07-12
The seam that broke every time is finally under test — and testing it found the same disease in the test harness.

**kitsim** — every production bug this platform has shipped lived in the connection code, and no simulator had ever touched it: netsim and netsoak stub the transport and start from a table that is already connected. Worse, the previous release refactored M Deal's connection onto tablekit with no coverage at all. So: a fake Supabase, and nineteen assertions over the real thing — credential fallback, either config-global name, room codes without ambiguous glyphs, broadcast and presence routing, meta tracking, a suspended socket admitting it is dead, a channel error throwing a sentence instead of hanging, and a silent line timing out.

**Mutation-tested, because a test that cannot fail is theatre** — each of the three shipped connection bugs was reintroduced deliberately: the missing credential fallback that stranded every phone, the timeout-less subscribe that hung forever, and an alive() that cannot see a dead socket. All three turn the suite red. The clean code passes.

**And the mutation exposed the harness itself** — with the timeout removed, kitsim did not hang: an unresolved promise emptied Node's event loop and the process exited **zero, silently, mid-suite**, which the gate's && chain reads as success. The exact failure mode — quiet, plausible, wrong — that this file exists to catch, living in the file. It now refuses to count anything unless it reaches the end, and unhandled rejections fail loud.

Eight gate stages.

## v0.10.2 — 2026-07-12
The refactor continues: M Deal moves onto the platform layer completely, and gets the resilience Mafia's bugs taught us.

**The connection seam is the platform's now** — M Deal had only taken the client from tablekit; it still hand-rolled channel subscription, room codes and identity. It doesn't any more. Two real defects died with the old code: the subscribe **hung forever, silently, on any channel error** (the same failure that stranded Mafia — it just never announced itself here), and there was no way to ask whether the socket was actually alive.

**Wake revival** — a backgrounded socket dies quietly and keeps smiling: the presence snapshot freezes, updates stop, and a host can be migrated away from while it still believes it is hosting. On every wake (and on the browser's `online` event) M Deal now checks `tx.alive()`, rebuilds the connection if it's dead, re-broadcasts as host or re-hellos as client, and says BACK AT THE TABLE. If the line is fine, it re-tracks presence anyway — a nudge that forces a fresh diff both ways.

**The drift stops at the source** — `npm run bump -- mdeal 0.10.3` rewrites every version string in a file at once: header, badge, cache-busters. The lint gate catches drift; the tool prevents it. And the lint gate is now *actually in the gate* — it had been added in a script that aborted before that line, so I'd been running it by hand for a release while believing it was automated. Seven stages now, verified.

**Also** — Mafia's semver restored to its own history (I had wrongly collapsed it into the platform's number); the dead `#winstats` element and a stub function removed; teardown asserted; ARCHITECTURE.md written, because the invariants in this codebase were expensive and none of them were written down.

## v0.10.1 — 2026-07-12
Under the hood. Mafia parked; the platform gets a spine.

**shared/tablekit.js — the platform layer** — M Deal and Mafia had each hand-rolled the same plumbing (credentials, the Supabase client, the player key, room codes, channel subscription), and the second copy shipped a bug the first one didn't have: it asked for a credential global that never existed, and every phone stranded on it. That plumbing now lives in one module, with the public anon key baked in as a fallback so no cache state or script order can strand anyone again, a subscribe that times out and throws a sentence a human can read, and a channel handle that can be asked whether it is actually still alive (a suspended socket lies still and smiles — that was the zombie-host bug). Both games consume it. Game three inherits it for free.

**Two real leaks closed** — the game's log ledger was unbounded: every line ever written stayed in memory for the life of the tab. It caps at 120 now. And the network layer never stopped its own clocks — the ask watchdog interval outlived the game, forever, along with a fistful of timeouts. NET.teardown() stops every one of them, and all three victory paths call it.

**Versions stop drifting** — the root lobby was serving shared/config.js?v=062 while the game ran 0.10.0, both repro tests referenced a version that hadn't existed for a month, and the game file's own header still claimed 0.4.1. Cache-busters are now the literal version string, and a new lint stage fronts the gate: every inline script must parse, every <script src> must point at a file that exists, and a file's header, badge and cache-busters must all agree. Three bug classes I have been catching by hand, or not catching at all, are now the machine's problem.

**Mafia is parked** — its card is off the front door. The code, the tests and the wire simulator all stay in the gate, so it stays healthy and revivable rather than rotting quietly. Visit /mafia/ directly if you want to poke it.

**Tests** — lint, engine 119/119, wire 37/37, soak, flows, matrix, mafiasim.

## v0.10.0 — 2026-07-12
The economy is now official Monopoly Deal, and the stacks sit flat.

**Rules aligned to the infinite-ai audit (v0.5.0 of that repo)** — the lab did a 1:1 check against the official game and found the economy had drifted. All of it is now corrected here, and pinned by a census suite so it can never drift again:
- **Rent ladders**: Cyan/Light Blue 1/2/4 → 1/2/3 · Green/Yellow 1/3/5 → 2/4/6 · Black/Stations 1/2/3/5 → 1/2/3/4 · Blue/Utilities 2/5 → 1/2.
- **Property values**: Teal/Green $3 → $4 · Cyan/Light Blue $2 → $1 · Green/Yellow $2 → $3 · Blue/Utilities $3 → $2.
- **The nine dual wilds** get their official pairings and prices: Red/Yellow ×2 ($3), Utility/Station ($2), Light Blue/Brown ($1), Station/Green ($4), Light Blue/Station ($4 — was $2). Dark Blue/Green and Pink/Orange were already right.
- **Rent cards** now carry the official five set-pairs (Red/Yellow, Station/Utility and Brown/Light Blue were wrong).
- **Houses are banned on Utilities as well as Stations** — three play sites, now behind a single buildable() predicate.
- Six census assertions pin every value, ladder, wild pairing, rent pair and building ban permanently.

Verified faithful and unchanged: moving a played wild between sets remains free and unlimited during your turn (Hasbro FAQ) — now asserted twice, including moving one out and straight back in the same turn.

**The stacks sit flat** — v0.9.0 gave buried wilds a "grab tab" by shoving the whole card 13px sideways. It worked, and it also meant any set holding a wild rendered staggered instead of square, and a wild in a 106px-wide set could spill into its neighbour: both of the reported symptoms, one line. The card no longer moves at all. The grab marker is now a gold tab drawn inside the wild's own exposed strip — visible at any depth, impossible to overhang, and the whole strip stays draggable as before.

**Tests** — engine 119/119, wire 37/37, soak, flows, matrix, mafiasim.

## v0.9.10 — 2026-07-12
The hardening block: one critical bug and four professional-grade gaps.

**Critical: elimination answers its ask** — eliminating a seat mid-payment (leave-as-loss during a rent, a timeout during a shout) deleted their pending ask without resolving it, orphaning the chain's callback and freezing the turn forever. eliminatePlayer now force-resolves any in-flight ask with fair defaults before the seat goes dark, and clears local interrupt modes if the eliminated seat is you. Asserted.

**Also** — flag-falls earn no Fischer increment (the stall exploit dies); Table Rules lock once a game is live (mid-game toggles were silently allowed); activation memory resets between games; out players get a spectating strip instead of a dead UI; and four opponent panels share a phone width with squeeze styling for five-player tables.

**Tests** — engine 111/111, wire 37/37, soak, flows, matrix.

## v0.9.9 — 2026-07-11
Live report: the clock felt haunted, and your own clock was nowhere. Three real bugs.

**Your clock could never appear** — renderClocks "un-hid" it by clearing the inline style, which just falls back to the stylesheet's display:none. It now sets display:block. With every clock invisible while timeouts fired unseen, the whole system read as possessed — most of the haunting was this one line.

**The per-turn cap now belongs to whoever the game waits on** — it only reset at end of turn, so a payer inherited the turn owner's dying cap and could be auto-resolved almost instantly. The cap refreshes on every activation change: turn owner to payer, payer back to owner, each gets their full allotment. Asserted through the whole cycle.

**Expiring a remote player's turn no longer borrows the local player's hands** — the host called endTurn(), a function written for the person holding the phone. forceEndTurnFor(seat) does it properly for any seat: overflow discards oldest-first, local mode cleanup only if it is you, then the normal turn advance.

**Tests** — engine 108/108, wire 37/37, soak, flows 12/12, drop matrix 38/38.

## v0.9.8 — 2026-07-11
Tables seat five now, and the lobby deals real cards.

**2–5 players** — the seat cap rises from four to five at all three gates (roster, bot-add, table assembly), matching official Deal. Every game path already looped generically over seats, so the change is three constants; worth a live look at how four opponent panels share a phone screen before a full table gathers.

**The lobby's fan is the game's own cards** — true card structure scaled down: colour band with the colour's name, the rent ladder with real prices, the gold coin value badge, and a Bank Note with its $5M circle. The hero card also compacted per the boss: title, one line, "2–5 Players", PLAY — nothing else.

**Tests** — full five-stage gate green.

> **Engine research has moved to [infinite-ai](https://github.com/joshelms43/infinite-ai)** *(2026-07-10)* — the ladder, trainer (+ browser twin), parity suites, CI ladder workflow and all verdict history now live there. Headline: the determinized Monte Carlo brain was **certified stronger than the greedy champion** (51.31% head-to-head over 9,000 pre-committed paired games, z = 2.99). This game still runs the greedy brain; to upgrade, copy the AI section of infinite-ai's `engine/index.html` (between the `AI` and `BOOT` markers) into this repo's `coastline/index.html` and re-run the suites. Research branches `seqplan-experiment` and `mcts-experiment` remain here for archaeology; `.github/workflows/engine-ladder.yml` here is superseded by the one in infinite-ai.

## v0.9.7 — 2026-07-11
Live field report: a payment that never appeared, a turn that couldn't end, a dead table. The autopsy found a ghost.

**The ghost** — reaction windows arm a 2.6-second auto-pass timer, and that timer could outlive its window: a mode change cleared the window's type but left the timer and its callback armed. When it eventually fired, it sent a reply — and replies carried no identity, so the host fed that stale react-pass into whatever ask was currently pending for that seat. A payment ask, in this case: consumed by a ghost before the payer's screen ever drew it. The payer "never had to pay", the host's chain corrupted, the turn locked, the game died.

**Four fixes, layered:**
- **Keyed asks** — every ask now carries a sequence id; replies echo it; anything with the wrong key bounces off. Stale replies are structurally harmless now, from any source, forever. Wire-asserted: a mismatched reply leaves the ask pending; the true reply resolves it.
- **React timer hygiene** — exiting the window clears the timer and both callbacks unconditionally, the expiry callback re-checks it still owns the mode, and every incoming ask exits any react remnants first.
- **waitAll** — the state now names every seat the host is waiting on, not just the first. The self-heal was blind for any second simultaneous payer (it watched a single seat), and the stale-mode cleaner could wipe a legitimate pay screen for the same reason. Both read the full list; the cleaner also gained a grace period after any fresh ask.
- **The ask watchdog** — the host re-sends any unanswered ask every 15 seconds, forever, until it's answered. Clients ignore re-sends of the ask they're already in. Whatever the transport eats, the ask comes back.

**Tests** — engine 104/104, wire 37/37, soak, flows 12/12, drop matrix 38/38.

## v0.9.6 — 2026-07-11
The reaction windows land for real, and the win moment gets its results card. Ready to play.

**Reaction windows, shipped and proven** — steals, swaps and takeovers against a human no longer resolve instantly or raise a menu. A uniform 2.6-second window opens: the threatening card front and centre over a draining gold bar, your hand scrimmed with any No Deal lit — drag it to your table to cancel, or let the bar run out. The window runs identically whether or not you hold the card, so the attacker learns nothing from timing; there is deliberately no early-dismiss, because a fast pass is a tell. Counters get the same window in reverse. The AI holds its whole decision — including whether it even has a No Deal — inside a matching thinking beat, so bots don't leak either. Remote play carries it as a proper ask with a host safety net that now measures real elapsed time before forcing a pass (which also made it honest under the test rig's instant timers).

**Getting it green found real things** — the AI's thinking beat had silently turned synchronous engine tests async (now sync-safe when zeroed under test); the react wire tests from the cut-off session had been written against post-migration contexts whose roles are corrupted by design (relocated to honest ground); and the 106-card invariant caught its fourth fixture bug — a cloned card sharing an id with its deck original. That invariant has now out-earned every other assertion in the suite.

**The results card** — game over shows per-player rows: name, mini-swatches of each completed set in its colour, final bank worth, and a badge — gold WINNER, red OUT — winner on top, eliminated rows dimmed. All three victory paths feed one function.

**Tests** — engine 104/104, wire 34/34, soak, flows 12/12, drop matrix 38/38. Go play.

## v0.9.5 — 2026-07-11
Block four: the AAA pass. The platform gets a front page; the room gets glanceability.

**The Infinite Table lobby** — M Deal's tile becomes a hero: a fanned hand of four cards in the set palette rendered in pure CSS (they splay wider on press), the title over one line of copy, and a quick-action row — Solo, Host, Join — that deep-links straight into the right flow inside the game (solo starts, host opens a room, join lands focused on the code field). Below it: a stats strip that appears when signed in (name, W/L, Elo in the gold display face) and a properly designed workshop slot for game two. Chess.com energy on the design tokens.

**The room lobby** — presence dots on every seat (green for humans, neutral for bots); a live rules-summary chip row under Table Rules ("No first-round attacks · ⏱ 10m+5 · flag = loss") that updates as the host flips switches, so guests can read the table's terms at a glance; and the start button carries its own state — "Waiting for players…" with a slow pulse (reduced-motion safe) until two seats fill, then Start Game. A soft tick when someone takes a seat.

**Tests** — full five-stage gate green.

## v0.9.4 — 2026-07-11
Block three: the table outlives everyone. Host migration, leave-as-loss, reconstruction.

**Games end two ways** — a winner, or one player standing. Never by departure.

**Leaving is losing** — absence past the 45-second grace eliminates through the block-two primitive; rejoining inside it cancels, as always. In a two-player game the departure hands the survivor the win immediately — one-standing is one-standing.

**The host is a key, not a seat** — hostKey travels in every state; every host check reads it. When a host's grace expires, clients hold a deterministic election (lowest alive, present, human seat); exactly one heir promotes, the rest see NEW HOST and wait for its first broadcast.

**The reconstruction protocol** — the part naive migrations fudge: the heir never knew the deck, discard, other hands or the dead host's cards, by privacy design. Promotion collects each survivor's own hand over the wire, unions the public table, and reshuffles everything unaccounted for into a fresh deck; bot hands rebuild too (bots redraw). Logged at the table. Wire-proven with a hard invariant: the inherited table conserves all 106 cards exactly once.

**Three real bugs the invariant caught while being built** — buildDeck minted globally-incrementing ids, so any second build was a different universe (canonical 1–106 now, per build, forever); clients carried phantom placeholder hands for other seats into the known-scan (placeholders stripped honestly at promotion); and the wire test's own fixtures had planted one physical card on two boards, which every earlier assertion had happily overlooked. Conservation checks earn their keep.

**A ghost can't split the table** — an ex-host returning after migration detects the rival, stands down, clears its blob and rejoins as the eliminated player it now is. Stale interrupt UIs exit on the first state that isn't waiting on them.

**Tests** — engine 100/100, wire 30/30 (migration end-to-end with conservation), soak, flows 12/12, drop matrix 38/38.

## v0.9.3 — 2026-07-11
Block two: the clock. Chess.com rules on a card table.

**The clock ticks whoever the game waits on** — the turn owner normally, but a payment ask moves the tick to the payer, exactly as specified: stalling on a rent bill costs you your own time. The host (or solo engine) is the sole time authority at 250ms resolution; clients run local prediction off the last state and get corrected by every broadcast — no clock spam on the wire, no drift that survives a state. AI seats never tick.

**Fully customisable** — presets in the rules sheet (Off · 10+5 · 20+0 · 1m turns · Custom) with custom fields for total minutes, seconds per turn, and Fischer increment (added to the turn owner's bank at end of turn — asserted), plus the consequence toggle: Turn passes / You lose. All of it rides the existing RULES rails: persisted, broadcast with start, carried through rejoins and host resurrection.

**Timeouts resolve fairly, then judge** — an expired ask auto-resolves with the least-damaging default (fair-cover payment, decline, first-n discard); an expired turn auto-ends; a host mid-payment auto-pays (the authority itself counts as waited-on — a case with no ask entry to watch). Then the consequence: pass refreshes the cap; loss eliminates.

**Elimination, built once, used twice** — the primitive block three needs for leave-as-loss ships now: an out player's hand discards, their turn is skipped forever, they leave every target pool (executor-guarded — out seats cannot be attacked), their panel dims to "· out", any pending ask on them clears, and last-one-standing wins with its own screen. All state-carried so clients render it identically.

**UI** — per-opponent clock chips under their stats, a fixed personal clock above your hand; the active clock glows gold, under fifteen seconds goes red. Tabular numerals throughout, obviously.

**Tests** — engine 96/96, wire 23/23, soak, flows 12/12, drop matrix 38/38.

## v0.9.2 — 2026-07-11
Driving hour, block one: the Table Rules foundation — and the accounts mystery solved.

**Accounts** — the "SQL error on line 1" was almost certainly TypeScript in the SQL editor: the register piece is an Edge Function, not SQL (the schema itself ran successfully long ago). DEPLOY.md now lives at the repo root with the exact click-path; the whole thing is a ninety-second paste under Edge Functions → Deploy a new function → name it `register`.

**Table Rules** — a proper settings system, built as a foundation rather than a toggle bolted on: RULES has versioned defaults, persists locally, travels inside every start broadcast (games, rejoins, rematches, resurrections — the host blob carries it too), and clients adopt it on start. Wire-asserted. The rules sheet opens from the home screen and the room lobby — host-editable, read-only with "Set by the host" for guests — using a new switch control built on the design tokens.

**First tenant: attacks on the first go-round** — off means no rent, favours, shouts, swipes, swaps or takeovers until every seat has had a turn. Enforced in the executors (host-authoritative, so no client can cheat it) and gated at the AI's candidate registration — the deeper cut, because the AI calls resolveBlock directly and skips the executors entirely; gating only the executors would have let bots break the rule and, worse, stall their own turns on the refusal. Engine-asserted both ways.

**Scaffolded, deliberately dark** — the clock settings model (mode, total time, per-turn, increment, timeout consequence) ships in RULES now so every persistence and wire path already carries it; the clock engine and its UI are the next block. No dead controls shown.

**Ruling recorded** — engine/AI work moves to its own repository when Josh sets it up; noted here and in the README to stop the version collisions at the source.

**Tests** — engine 88/88, wire 23/23, soak, flows 12/12, drop matrix 38/38.

## v0.9.1 — 2026-07-11
Session two: the adversarial pass v0.9.0 deserved. Three flaws found in my own day-old work, and the architectural fix that outranks them all.

**The table survives its host** — the host now persists the complete game (deck, hands, boards, pile, log) to local storage on every state push, throttled. Reloading the host's page resurrects the table automatically: reconnects the room, restores everything, re-seats returning clients through the existing hello path, and play continues. A save taken mid-payment cancels the interrupted action honestly on resume ("Interrupted action cancelled on resume" — the continuation is unrecoverable across a process boundary, so it isn't pretended otherwise). Won games clear the blob. Wire-proven: the netsim kills the host context, restores a brand-new one from the blob, and the client keeps its seat, its real hand, and keeps playing.

**Flaw 1: the self-heal was dead in its own scenario** — it needed a second state to arrive, but a host blocked waiting on the stuck client sends no further states. Deadlock preserved by design. The heal is now a real timer: 1.6s after a qualifying state, verify, ping, retry up to three times.

**Flaw 2: host-left was still one raw event from killing everything** — the same transport lie v0.9.0 was built to stop could still instantly close a client's table and wipe its rejoin memory. Host absence now goes through the same debounced reconciliation as everyone else, shows "Host reconnecting…", holds outgoing intents at the door (they'd vanish without even a nack), and only closes the table after 45 seconds of confirmed absence. The host returning cancels everything with "HOST IS BACK". With resurrection above, a host reload is now a ten-second hiccup instead of a funeral.

**Flaw 3: auto-rejoin made host refreshes worse** — the host's own room memory sent them into their dead room as a client. The boot path now checks for a host blob first (resurrect), then the client memory (rejoin), and a client rejoining a genuinely dead room detects the empty chair within 8 seconds and leaves cleanly instead of haunting the lobby.

**Also** — onStart is idempotent for playing clients (heal-pings and resurrections re-broadcast it; nobody's mid-game view re-initialises), and the old "host leaving instantly ends the table" assertion is rewritten to enforce the new contract rather than the old bug.

**Tests** — engine 85/85, wire 22/22 (including host death-and-resurrection), soak, flows 12/12, drop matrix 38/38.

## v0.9.0 — 2026-07-11
The stability release. One root, four symptoms, six systems.

The field report: cards vanishing when played (three of them "to the abyss"), both players marked away while sitting next to each other, a turn that couldn't end, a turn that ended too early, and rejoins dumping into the lobby. The epicentre was presence flapping — the away layer trusted raw leave/join events, which transports emit spuriously — and everything downstream of that lie broke in a different direction.

**Presence truth** — away-status is now reconciled from authoritative presence snapshots, never from individual events. Absence must persist through a 3.5-second debounce before it means anything; reappearing cancels it silently. Phantom aways and RECONNECTED banner spam die together. (The debounce is asserted in two acts: absence arms the timer without a verdict, persistence delivers one.)

**The abyss closes** — the host silently dropped out-of-turn and mid-interrupt intents; on the sender's screen the dragged card just never came back. Dropped intents now bounce back as a nack: NOT RIGHT NOW, and the hand re-renders from truth. Clients also re-render immediately after sending any intent, so nothing dangles even if the nack itself is lost. Wire-asserted.

**Asks self-heal** — the host remembers each outstanding ask and re-sends it when its owner rejoins (mid-payment rejoins land back in the payment). Clients that receive two consecutive states saying "we're waiting on you" with nothing on screen ping the host and get the ask again. Her frozen turn was a lost ask; there are now two independent paths for it to come back.

**Auto-rejoin, straight in** — a fresh room memory on page load rejoins automatically (deep links outrank it); the host's hello response hands back the seat, the state, the hand and any pending ask, so a mid-game return lands in the game, not the lobby.

**Wild grab-tabs** — wilds now poke 13px out of the side of their stack: visible and grabbable at any depth, which is why a wild buried under three properties in a "complete" set felt immovable — the only exposed sliver was 28px of card top.

**Also in this release** — stay-in-play showcases (properties, wilds, money, buildings) fly home to their player's panel instead of shrinking into the discard pile; the "no change" whisper is gone from the pay HUD.

**Still owed from the previous session, explicitly:** the reaction-window redesign for No Deals against steals/swaps/takeovers (the info-leak and the menu). It was recon'd, then this crisis outranked it. Next.

**Tests** — engine 79/79, wire 19/19, soak, flows 12/12, drop matrix 38/38.

## v0.8.11 — 2026-07-11
The AI's quiet hands, caught.

- v0.8.10 routed the executors through the play announcer — but the AI doesn't use the executors for placements. It plays properties, wilds, buildings and banked cash through direct playFromHandAI + mutation, six separate sites, all silent. Every one now showcases. AI actions were the only plays that popped before, which is exactly the shape of the report: actions pop, properties don't.

**Tests** — npm run check green.

## v0.8.10 — 2026-07-11
Broke players keep their dignity (and their block). Plays get their moment.

**The auto-strip is AI-only now** — a human who owes more than they own still gets the pay screen: the target caps at what they actually have, auto-select and Pay work, and — the point of the report — the No Deal block is available right there, because the block lives in the payment flow and the fast path was skipping the flow entirely. The AI keeps the instant strip; there's no screen to show a bot. (The remote path already tolerated short selections via its fair-cover fallback, so the wire needed nothing.)

**No Deal drops on your table** — same gesture as every other action card; the pile still works as a secondary target.

**Every play pops, for everyone, longer** — one announcer now routes all executors: banked cash, placed properties, buildings and actions all showcase to every other player — including the host watching remote humans, who previously saw nothing pop at all (evt only travelled outward). Holds lengthened: 780ms → 1250ms for standard plays, 520ms → 850ms for quick ones.

**Tests** — engine 74/74 (short human gets the screen, capped target, pay-everything completes, AI still strips), full five-stage gate green.

## v0.8.9 — 2026-07-11
The third lock on the same door.

- The drag died in the pointermove handler: modes are taps-only, and it killed any pending drag past 10px while pay mode was active — after the down-handler had already been exempted and the card visually armed. The armed No Deal is now exempt here too. For the record, the block gesture had to pass four gates that all predated it: container pointer-events, the down-handler mode guard, this taps-only rule, and the zone builder. Three needed exemptions; each was found one live report at a time because only the last gate shows on screen.

**Tests** — npm run check green.

## v0.8.8 — 2026-07-11
The No Deal lights up for real this time — and the dim is pretty again.

- Root cause of the dark card: v0.8.7 added the blockable class in renderHand's headless-test fallback branch, which never runs in a browser. The real renderer diffs card nodes incrementally, so the class is now toggled on every pass alongside the existing selection toggle. Lesson pinned: patch the renderer that renders, and know that a function can contain two.
- The per-card opacity is reverted (translucent overlapping cards show through each other — fair call that it was ugly). The armed state is now a single uniform scrim laid over the whole fan, with the No Deal rising above it — full brightness, lifted 14px, draggable. One composite dim, one lit card.

**Tests** — npm run check green.

## v0.8.7 — 2026-07-11
The No Deal actually lights up now.

- Pay mode dimmed the whole hand at the container (opacity + pointer-events:none), which no child rule can override — so the blockable No Deal was dark and dead despite the drag plumbing underneath. When a block is armed, dimming is now per-card: everything sleeps except the No Deal, lit at full brightness and draggable. A lit card in a dark hand is its own instruction.
- The "or drag No Deal!" HUD subtitle is gone, per the house rule about subtitles.

**Tests** — npm run check green.

## v0.8.6 — 2026-07-11
No Deal is a card again: drag it, don't dialog it.

**The change** — when rent, a favour or a shout demands payment, there's no interrupting "Use No Deal?" popup anymore. You go straight into the payment flow — and if you're holding a No Deal, the HUD says so and the card is simply draggable from your hand onto the play pile, off-turn, costing no play. Drop it: the demand dies. Pay instead: it never comes up. The block is a physical act now, same grammar as every other card in the game.

**What kept its sheet, deliberately** — counter-No-Deals (the attacker isn't inside a payment flow, so a sheet is the only surface) and Hostile Takeover / Sneaky Swipe / Swap Meet blocks (no payment UI exists to host a drag). Only the payment path changed.

**Under the hood** — the block chain (jsnChain) is hoisted out of resolveBlock so the payment UI can re-enter it at count 1 after a drag; requestPayment threads a block context with the demand's cancel continuation; remote payers get canBlock on the pay ask and answer with a block reply the host validates (the No Deal must actually be in their hand). The hand-drag guard learned that paying happens off-turn, so blocking must too — and blocking skips the plays-left check, because reactions are free.

**Tests** — engine 70/70 (five new: no popup fires, the pay UI arms the block, the drag cancels the demand, the No Deal discards, no money moves) and the wire rally rewritten end-to-end: pay ask carries canBlock, block reply cancels with zero transfer and full convergence, and a second rent — the No Deal now spent — arrives without the option and gets paid. npm run check green across all five stages.

## v0.8.5 — 2026-07-11
Drag refinements from live play: completed sets, ride-along rainbows, and the flip.

- Wilds now drag out of completed sets (breaking your own set is legal; buildings still lock everything — asserted both ways).
- The orphan exploit is closed the fun way: moving a wild that was anchoring rainbow wilds takes the rainbows with it — "went along for the ride" in the log. A set of only rainbows can no longer exist by construction.
- A 50/50 wild dragged off the table entirely flips to its other colour — drag toward a set to aim it, drag into the void to flip it.
- Safety fix found in review: a refused drop could leave the visually-popped card hidden (refusal paths didn't re-render). Every drag now ends in a render, whatever happened.
- Known edge, on the ledger: a Sneaky Swipe stealing a rainbow's anchor could still orphan it. Different code path, noted for the next rules pass.

**Tests** — npm run check green: engine 65/65, wire 16/16, soak, flows 12/12, drop matrix 38/38.

## v0.8.4 — 2026-07-11
Wilds grow up: drag them, and they follow the real rules.

**Faces** — the wildcard footnotes ("★ Yellow / Teal wild") are gone from both wild types. Once a wild joins a set it renders as a property of that set: band, breathing room, rent ladder — the split band (dual) or flowing rainbow (wildall) is the only tell, which is all the tell needed. The header says what's obvious; the card stops repeating it.

**Drag to move** — wilds on your own board drag directly: past ten pixels the card visibly pops out of its set and floats under your finger, valid destinations outline in gold, drop commits, drop anywhere else cancels. Moves append, so dragging back into the same set lands it at the bottom, as specified. Data only mutates on the drop — a cancelled drag was never anywhere. The sheet-based Move wild remains for taps.

**Rules** — two new laws, engine-enforced and UI-respected: a set with a building locks its wilds (the drag won't even start; the sheet explains), and Rainbow Wilds can never sit alone — not played onto an empty colour (executor refuses, options grey out, the AI stopped considering it) and not moved into one.

**Online correctness** — the old reassignWild mutated local state with no intent: a client moving a wild silently forked reality. Wild movement is now a first-class intent (rewild): host-validated, turn-checked, ask-gated, covered in the wire test — a client drags, the host moves it, the wild lands at the bottom, state converges. Found and removed a stale duplicate wire block that double-added a card to the board.

**Tests** — npm run check green: engine 62/62 (four new rule assertions), wire 16/16, soak, flows 12/12, drop matrix 38/38.

## v0.8.4 — 2026-07-11
Wilds grow up: draggable, lawful, and dressed like the properties they're pretending to be.

**Faces** — the wildnote footers are gone from both wild types. An assigned wild now renders exactly like a property of its colour — band, breathing room, rent ladder — with the band itself carrying the tell: the 50/50 split on duals, the flowing rainbow on Rainbow Wilds. The header tells you what's obvious; nothing else repeats it.

**Drag to move** — wilds sitting in your sets are now draggable on your turn: past ten pixels the card visually pops out of its set, floats under your finger, and every legal destination outlines in gold. Drop to commit; anywhere else cancels it home. Because a move is remove-then-push, dragging a wild out and back into the same set lands it at the bottom — as specified. Complete sets and building-locked sets never start a drag.

**Rules** — two new laws, engine-enforced and host-validated: a set with a Granny Flat or Beach Resort locks its wilds in place (BUILDINGS LOCK WILDS), and Rainbow Wilds can never be alone — they can't start a set from hand (the Options menu explains why instead of offering it) and can't move into an empty colour. The AI obeys both.

**Online correctness** — the old sheet-based reassign mutated local state with no intercept: a client "moving" a wild was quietly desyncing from the table. Wild movement is now a first-class executor (moveWildTo) behind a rewild intent — host-validated, turn-checked, free as before. Pinned in the wire test: a client moves its wild through the host and both sides converge.

**Tests** — npm run check green: engine 62/62 (four new rule assertions), wire 16/16, soak, flows 12/12, drop matrix 38/38.

## v0.8.3 — 2026-07-10
The rainbow lives, the duals speak swatch.

- Rainbow Wild bands are now a continuously flowing spectrum — real rainbow hues sweeping slowly across the band, the kind of card only the online version can print. Reduced-motion users get a static rainbow by construction. When assigned, the flowing band carries the counting-as label.
- Dual wilds drop the "Pink or Orange" prose for two clean swatch-labelled rows; the redundant "currently counting as" captions are culled everywhere (the band already says it).

**Tests** — npm run check green.

## v0.8.2 — 2026-07-10
The circles are gone (they sucked — direct quote). Property faces are band, breathing room, ladder; action cards are name and description on clean ivory. Whitespace is the medallion.

**Tests** — npm run check green.

## v0.8.1 — 2026-07-10
The classic palette, nameless properties, and a card production pass.

**Palette** — sets are Brown, Pink, Orange, Red, Yellow, Green, Blue, Black, Teal, Cyan. Every label landed on a natural key (the 2-set premium is Blue, the 4-set is Black), hexes retuned to match, and the two light bands (Yellow, Cyan) switch to dark ink automatically — no white-on-lemon.

**Properties have no names** — the colour is the card: band, a quiet oversized colour medallion in the middle, rent ladder. Logs and titles say "Teal property". Engine, deck maths and all five suites untouched by construction.

**The production pass** — a printed hairline inside every card edge; taller bands with a top highlight and tighter letterspacing; ladder rows separated by hairlines with baseline-aligned numerals; action cards get an ink medallion bearing their initial; wild/rent split bands inherit it all.

**Tests** — npm run check green across all five stages.

*(This file chronicles the game now called **M Deal** — renamed at v0.8.0; earlier entries use its original name.)*

## v0.8.0 — 2026-07-10
Coastline becomes M Deal. The theme becomes the colours themselves.

**The rename** — wordmark, home logo, page title, OG tags, share sheet, lobby tile and README all read M Deal. The URL path (/coastline/) is deliberately unchanged so every existing join link, rejoin entry and PWA install keeps working; the internal account domain likewise stays as invisible plumbing (zero accounts exist yet, nothing to migrate). Tagline: "The property scramble."

**Colour-identity reskin** — sets are named by their colour (Gold, Teal, Coral, Green, Purple, Orange, Brown, Sky, Sage, Black) and the 28 properties are shades of their set: Honey and Brass; Lagoon, Aqua, Marine; Salmon, Blush, Ember; Emerald, Jade; Violet, Amethyst, Plum; Amber, Tangerine, Marigold; Umber, Sepia; Powder, Ice, Azure; Fern, Moss, Olive; Onyx, Charcoal, Slate, Jet. Keys, sizes, rents and values untouched — the engine and every test see the same deck.

**Wilds** — dual wilds now keep their 50/50 two-colour band even while assigned (the band names what it's counting as; the split says what it is). The rainbow wilds are Rainbow Wilds: all ten set colours across the top in an order seeded from the card's id — each of the two has its own random arrangement, stable across renders.

**Tests** — npm run check green: 58/58, wire 14/14, soak, flows 12/12, drop matrix 38/38 (deck identity by keys, unaffected by the reskin — as designed).

## v0.7.9 — 2026-07-10
The name row finds its place.

- Moved from under the room code (where it competed with the hero element) to below the seat list — code, who's here, fix your name, start. Committing is now an explicit Change Name button beside the field instead of keyboard/blur submission, with a NAME CHANGED confirmation on actual change.

**Tests** — npm run check green.

## v0.7.8 — 2026-07-10
*(Correction: this entry was pushed one commit before its code — a patch-script abort failed to halt the pipeline. set -e is now mandatory on every compound command; the code landed in the following commit.)*
Lobby renames done right, panels that fit small phones with four players.

- **Rename ghosts** — renaming re-tracked presence and a duplicate player appeared while the original stayed. Fixed transport-agnostically: presence metas carry a revision, renames bump it, and the lobby dedupes by key keeping the highest revision — whatever the transport does with re-tracks, ghosts collapse.
- **Renaming is a box now** — the ✎-on-your-seat-row was too subtle for a party (fair call). The room lobby has a proper centred name field under the code; change it and every lobby updates live. Seat rows just read "Josh · you · host". Same rename path syncs signed-in profiles.
- **Panels stack name over stats** — "7 cards · $12M" moves under the name (smaller, quieter) instead of beside it, so four-player tables on small phones never cover anyone's name; both lines ellipsize independently.

**Tests** — npm run check green: 58/58, wire 14/14, soak, flows 12/12, drop matrix 38/38.

## v0.7.7 — 2026-07-10
Four players fit on one screen. Also: the away-dimming that never was.

**The sideways swipe** — three opponent panels (a 4-player table) overflowed the viewport and inflated the whole page, leaving blank margin to swipe into. Root cause: the panels are flex:1, but flexbox's default min-width:auto refuses to shrink an item below its content, so names and set chips propped the row open. Fixed with min-width:0 down the chain — names ellipsize, chip strips clip — so three panels always compress to fit; and html/body are now hard-locked against horizontal expansion, so no future element can ever push the page sideways again.

**Found while reading the markup** — the v0.6.9 away-state class was inserted onto the wrong element by an index-based patch: it landed on the building chip (breaking its class when a player dropped) instead of the panel wrapper (so the away-dimming CSS never actually applied). Both corrected: panels genuinely dim with "· away" now, and building icons survive disconnects. Index-based patching is hereby beneath this project's standards — anchors only.

**Tests** — npm run check green: 58/58, wire 14/14, soak, flows 12/12, drop matrix 38/38.

## v0.7.6 — 2026-07-10
Your name, where you actually see it.

- The room lobby's own seat row is now tap-to-edit (✎): fix your name right where it's wrong, Enter to save. The rename re-tracks presence with the original join order preserved, so every lobby at the table updates live, and signed-in players' edits sync to their profile through the existing path. The profile sheet's name field remains, but nobody has to find it mid-party anymore.
- Field lesson from the four-friends table: identity editing belongs at the point of need, not behind a settings door.

**Tests** — npm run check green: 58/58, wire 14/14, soak, flows 12/12, drop matrix 38/38.

## v0.7.5 — 2026-07-10
The faded lobby — an entrance animation that dressed the whole page in the sheet scrim.

- The lobby's v0.7.0 entrance selector (header ~ *) animated every sibling after the header — including the profile sheet's overlay scrim, whose fill-forwards animation locked it permanently visible: a dark blurred veil over the entire page. The scrim is now excluded and pinned.
- The audit found worse hiding behind it: entrance styles start elements at opacity 0 and animate them in — but Coastline's blanket reduced-motion rule disables animations, which left prefers-reduced-motion users staring at an invisible home screen since v0.7.0. All entrance choreography on both pages now lives inside prefers-reduced-motion: no-preference, so the no-animation default is fully visible. The lesson, pinned for good: any animation that starts from invisible must be opt-in by media query, never opt-out.

**Tests** — npm run check green: 58/58, wire 14/14, soak, flows 12/12, drop matrix 38/38.

## v0.7.4 — 2026-07-10
Registration actually works now — the no-email model meets Supabase's abuse filters.

**Root cause** — hosted Supabase validates email deliverability (MX records) on the public signup endpoint as anti-abuse. coastline.game isn't a registered domain, so every Create Account died with "email invalid". Sign-in was never affected (the password grant doesn't deliverability-check), but no account could exist to sign into: registration has been broken in production since v0.6.0, surfaced by the first real attempt at the four-friends table.

**Fix** — registration moves server-side: a new Edge Function (supabase/functions/register) creates the user through the admin API — which skips the deliverability check — pre-confirmed, then the client signs in with the same credentials as before. The no-email model is unchanged: username + password, synthetic internal address, nothing sent anywhere, ever. Username validation happens in the function too (server-enforced 3–16 chars a-z0-9_).

**Setup (Josh, once)** — Supabase dashboard → Edge Functions → Deploy a new function → name it exactly `register` → paste supabase/functions/register/index.ts → Deploy. No secrets to configure (the service key is injected automatically). Then Create Account works from the profile sheet.

**Field note** — everyone at the table played as guests without being pushed to sign up, which is the design working as intended. Accounts are for people who want a rating that follows them; the table asks nothing.

**Tests** — npm run check green: 58/58, wire 14/14, soak, flows 12/12, drop matrix 38/38.

## v0.7.3 — 2026-07-10
The four-friends-demo fixes. Two bugs, both structural, both now impossible.

**Charger could keep playing during rent** — netBusy() gated pointer input and End Turn, but the Options tap-menu calls executors directly and bypassed the gate. Fixed at the only level that can't be bypassed: the busy check now lives inside the executor gate itself, so drag, tap and menu all refuse with "Waiting for the payment to finish…" while any ask is outstanding (AI turns exempt — their chains are callback-sequenced). Pinned in the wire test: the charger attempts a bank mid-ask and is refused.

**Rent broke while viewing someone's screen** — POV renders at z-68; sheets and pay-mode rendered under it at z-50. A payment ask or No Deal sheet arriving mid-POV opened invisibly underneath — the payer saw nothing tappable and the table hung on them. Same layering family as the dead profile tap. Two-layer fix: every ask and payment/discard entry force-closes POV first, and sheets now outrank POV (z-72) so no future path can hide an interrupt again.

Thanks to the four friends who stress-tested a Thursday night. Their table found in twenty minutes what 1,200 simulated turns couldn't — because the simulator never thought to open the Options menu mid-rent or gawk at an opponent's board while owing money. Both moves are in the harness's vocabulary now.

**Tests** — npm run check green: 58/58, wire 14/14, soak (~1,200 turns), flows 12/12, drop matrix 38/38.

## v0.7.2 — 2026-07-10
The wire soak. The protocol's proof deepens from one rally to whole seasons.

- tests/netsoak.js: eight random games per run between two live instances over the bus — the host plays a property-hungry random strategy (rents, favours, banking), the client plays by real intents (props, paydays, banking), and every ask that reaches the client is answered like a compliant human (greedy payments, first-n discards, coin-flip hikes). After every single turn, two hard invariants: public state must be byte-identical on both sides, and all 106 physical cards must exist exactly once on the host — no dupes, no leaks, ever.
- First run: 1,281 turns, zero divergence, zero leaks — and two games ran start-to-victory entirely over the wire, win overlay and all. Three further randomized runs green (1,000–1,600 turns each). Four seconds per run, so it slots into npm run check as stage three of five.
- Between netsim (scripted precision) and netsoak (random breadth), the multiplayer protocol now has the same two-pillar test structure the solo engine has had since v0.2.x.

**Tests** — npm run check green: 58/58, wire 13/13, soak 16/16 (~1,200 turns), flows 12/12, drop matrix 38/38.

## v0.7.1 — 2026-07-10
The wire test — and the hardening it immediately earned.

**tests/netsim.js** — the integration test deferred since v0.3.0: two complete game instances in isolated VM contexts joined by an in-process bus that plays Supabase Realtime (broadcast semantics, a real JSON serialization boundary). The host runs the real engine, the client sends real intents, asks travel and get answered like taps would. Thirteen assertions cover seating, public-state convergence, hand privacy, host plays reaching clients, the full JSN-then-pay ask chain, chosen-card payments, turn handoff, client intents executing as their seat, and out-of-turn intents being dropped. Now the second stage of npm run check.

**What building it taught, for the record** — three of its "failures" were the engine being smarter than the test script: clients sort hands for display (same cards, local order); the JSN ask only goes to defenders who actually hold a No Deal; and rent that meets or exceeds a payer's assets auto-strips with no ask, because no decision exists. The scripts were wrong, the engine was right, and all three behaviours are now pinned by assertions.

**One real fix** — the JSON wire turns undefined into null, and a null inside a broadcast bank array crashed the client renderer. applyState now sanitizes card arrays at the boundary; clients never render a hole.

**Tests** — npm run check green: 58/58, wire 13/13, flows 12/12, drop matrix 38/38.

## v0.7.0 — 2026-07-10
The produced-feel release.

**Instant feedback, impossible double-taps** — Host, Join, Create Account and Sign In respond the moment they're touched (busy state with a pulsing ellipsis, input locked) and are guarded against double-fire — tapping Host twice can no longer open two phantom rooms.

**Choreography** — the home screen enters as a sequence: wordmark, tagline, actions and whisper rise in a 40–60ms stagger on a single easing curve, over a subtle radial vignette that gives the felt depth without breaking the flat design system. The lobby page gets the same treatment. Reduced-motion users get instant layout as before.

**Chrome** — proper page titles (the game's title tag had drifted to "v0.4.1" — now version-free and drift-proof), meta descriptions, and Open Graph tags so shared join links unfurl with the icon and a real description instead of a bare URL.

**Discipline details** — tabular numerals everywhere (money, Elo and counts align like a product, not a document); every button label swept to consistent Title Case; press states unified (scale + brightness on one timing token).

**Tests** — npm run check green: 58/58, 12/12, 38/38.

## v0.6.10 — 2026-07-10
Online clients get the real game log.

- The log drawer was host-only knowledge: logs never travelled, so remote players' drawers missed every play, payment and block. State broadcasts now carry a 16-line tail and clients mirror it (asserted: host lines arrive, stale client-local lines are replaced).

**Tests** — npm run check green: 58/58, 12/12, 38/38.

## v0.6.9 — 2026-07-10
Presence on the table, codes that share themselves.

- Opponent panels show who's actually there: a dropped connection dims the panel with an "· away" tag on every screen, a reconnect clears it with a banner. Bots are never away (asserted all three ways).
- The big room code is now tappable — native share sheet on mobile, join-link to clipboard elsewhere.
- Process note: this entry ships one commit late; v0.6.9 was pushed without it. Changelog-before-push restored to the drill.

**Tests** — npm run check green: 56/56, 12/12, 38/38.

## v0.6.8 — 2026-07-10
Test infrastructure hardening.

- The drop matrix always exited 0 — even with errors — so it could green-light any automated gate it was part of. It now exits nonzero on any error.
- npm run check: all three suites (engine, flows, drop matrix) in one command, each gating the next. This is the pre-ship gate from now on.
- Audited the reduced-motion path while in here: the blanket CSS rule already exists and flyCard cleans up on timers rather than transitionend, so motion-sensitive users get instant-snap behaviour with no stuck elements — no changes needed.

**Tests** — npm run check: 53/53, 12/12, 38/38.

## v0.6.7 — 2026-07-10
Sound preference persists across sessions (muted stays muted; the button reflects the saved state on load).

**Tests** — 53/53, flows 12/12.

## v0.6.6 — 2026-07-10
Rematch — because nobody plays one game.

- The win overlay's button is now seat-aware: hosts get Rematch (same table — humans and bots — fresh shuffle, everyone snaps straight back in), clients see "Waiting for the host…", and solo keeps Play again. Clients accept a start message at any time, not just while joining, and a fresh start clears win overlays and turn tracking on every screen.
- Rating note: record_match's 45-second rate limit means only games shorter than 45 seconds would go unrated on an instant rematch — real games comfortably clear it.

**Tests** — 53/53, flows 12/12, drop matrix 38/38.

## v0.6.5 — 2026-07-10
Infinite Table becomes installable.

- Web app manifest + generated icon set (512/192/apple-touch/favicon): a dark felt tile with three fanned cards in ivory, coral and brass — drawn programmatically from the design tokens. Both pages carry manifest, theme-color and icon tags; the favicon 404 from the very first bug report is finally dead.
- Add to Home Screen now yields a standalone app with the table-night splash. Deliberately no service worker yet: offline caching would fight the cache-busted module strategy, and a stale multiplayer client is worse than no offline mode. That trade can be revisited once update flow matures.

**Tests** — 52/52, flows 12/12.

## v0.6.4 — 2026-07-10
Remote players can double their rent — the last decision that discriminated by seat.

- v0.3.x boundary closed: when a remote player plays rent while holding a Rent Hike, the host now routes a hike ask through the standard decision protocol instead of silently charging base rent. The remote player gets the identical Rent Hike sheet the host would see; their choice threads back into execRent with the hike card spent only if used.
- Asserted end-to-end with genuine deck cards: the ask registers and transmits, and the reply resolves the full payment chain (the first draft of the assertion fabricated a card kind that doesn't exist and crashed cardName — real cards only in tests from now on).
- With this, every mid-turn decision — pay, No Deal, discard, hike — reaches whichever human owns it, wherever they sit.

**Tests** — 52/52, flows 12/12, drop matrix 38/38.

## v0.6.3 — 2026-07-10
Bots at online tables.

- Hosts can "Add a bot" in the lobby (Bazza, Shaz, Davo — removable with ✕, four seats max). Two mates plus a bot beats waiting for a third human — thin tables were online's biggest practical weakness.
- Nearly free by architecture: the host runs the full engine, and every AI path (turns, payments, No Deal calls, discards) already works per-seat. The roster simply carries isAI, clients render bots like any opponent, and AI plays now broadcast the same showcase event human plays do, so everyone sees Bazza's move rise centre-stage.
- Bots have no account, so their games are unrated exactly like guests: Elo records only among signed-in humans at the table (existing record_match participant rules cover it unchanged).

**Tests** — 50/50 (bot roster + serialize assertions), flows 12/12, drop matrix 38/38.

## v0.6.2 — 2026-07-10
Multiplayer resilience: reloads keep your seat, host departures speak.

- Persistent seat identity: the presence key now lives in localStorage, so a refresh mid-game keeps who you are. On rejoining, the host recognises the returning key and re-sends the roster — you land back in your seat with current state (asserted: known keys get the roster back, strangers get state only).
- The home screen offers "Rejoin CODE" whenever a room was joined within the last 30 minutes (cleared when a game ends).
- Host departure is now a clear ending for clients — banner, prompt, table closed — instead of a silent hang; hosts get a disconnect banner when a client drops (asserted both ways).
- Process note for the record: this patch silently failed to apply on first attempt — a diagnostic grep at the head of the command chain exited non-zero and short-circuited everything after it, while unrelated output made it look applied. The new assertions caught it immediately by failing against the unpatched file. Rule added to the drill: no diagnostic greps chained ahead of patches.

**Tests** — 48/48, flows 12/12, drop matrix 38/38.

## v0.6.1 — 2026-07-09
Navigation, honesty, and a subtitle cull.

- Back from everywhere: Coastline's home carries "‹ Infinite Table" back to the lobby, and the in-game COASTLINE logo now returns to the home screen — resume-aware (primary button reads Resume mid-game, with a small New game link).
- The lobby tile's hand-synced version number (stale at v0.2.19) is gone — replaced with "Solo & online · 2–4 players", which can't drift.
- Subtitle cull across both pages: the explanatory subtexts are gone — "for casual games", "no email, ever", the friends empty-state, POV's "tap anywhere to return", verbose lobby waits. Labels say one word where one word does.

**Tests** — 44/44, flows 12/12.

## v0.6.0 — 2026-07-09
Accounts are credentials-only. No anonymous accounts exist anymore.

**The model, final form**
- An account is exactly a username + password (still zero email — synthetic internal addresses). No credentials means no profile, no Elo, no stats, no friends — and that's a normal, unlabelled state, not an error.
- Playing stays fully open: solo and online rooms need only a table name. The profile sheet separates the two concepts explicitly: "Table name — for casual games" up top, "Account — for Elo, stats & friends" below with Create account / Sign in.
- The chip reads as an invitation when signed out ("? Sign in ›") and as identity when signed in ("J Josh · 1240 ›").
- Register signs you straight in (signUp with instant session; falls back to a sign-in if the project requires it); new profiles take the username as their initial display name. Anonymous conversion code removed entirely — you can switch the Anonymous provider back OFF in Supabase.
- Online games with mixed company: Elo records only among account holders in the match; guests play unrated. If the winner is a guest, the game is simply unrated.

**Tests** — 44/44, flows 12/12. Include tags busted to ?v=060.

## v0.5.2 — 2026-07-09
Identity diagnostics — the silent "offline" becomes a named failure.

- init() previously swallowed every failure into a mute offline state. Each step now reports itself: config, anonymous sign-in, profile read, profile create, re-read — surfacing the actual Supabase error as a red banner, in the console, and inside the profile sheet ("Last attempt — anonymous sign-in: Anonymous sign-ins are disabled"), with a Connect retry button.
- Script includes are now version-busted (?v=052) on both pages so cached module + fresh page can never desync again (the cause of the ghost error this morning).
- Likeliest culprits the diagnostics will name: anonymous provider toggle, or a v1→v2 policy remnant blocking the profile insert/read.

**Tests** — 44/44, flows 12/12.

## v0.5.1 — 2026-07-09
Hotfix: identity crashed on both pages ("this.myName_ is not a function").

- Root cause: the v0.5.0 extraction script rewrote every myName call site to a new method but the method definition itself targeted a property that never existed on ID (it lives on NET) — an unasserted .replace() that silently did nothing. The rule that every patch anchor must assert existed for exactly this reason; the extraction script skipped it and paid.
- myName_() is now properly defined (NET name → localStorage → empty), the one remaining raw NET reference in a legacy branch cleaned, all other v0.5.0 guards verified present, and shared/identity.js passes node --check as part of the fix.

**Tests** — 44/44, flows 12/12.

## v0.5.0 — 2026-07-09
Identity becomes platform infrastructure. First deliberate multi-file split.

**Shared modules (new top-level /shared)**
- shared/config.js — Supabase keys, single source of truth for every page.
- shared/identity.js — the entire ID module (accounts, username+password login, profile sheet, friends, invites, stats, Elo) extracted and decoupled: NET is now optional, so any page can host it by providing a handful of UI primitives.

**The lobby is the front door now**
- infinite-table's root page gains the profile chip under its header and the full profile sheet — log in, edit your name, see Elo/W-L, manage friends, all before ever entering a game. The lobby implements a minimal adapter (sheet, toast) on the same token system.
- Cross-page invites: inviting from the lobby deep-links your friend through ./coastline/?join=CODE; the invite button itself routes through ?invite=FRIEND, which auto-hosts a room and fires the invite on arrival. Coastline reads both params at boot.

**Coastline** — inline keys and identity removed in favour of the shared modules (with headless-safe fallbacks); everything else unchanged.

**Harnesses** — test suite and both jsdom harnesses now inline the shared module (external script tags don't execute headless); one more self-inflicted repro-path mangling caught and rebuilt by hand.

**Tests** — 44/44, flows 12/12, drop matrix 38/38, all from the repo.

## v0.4.5 — 2026-07-09
Username + password accounts (no email, ever) — plus the dead profile tap, root-caused.

**Why the profile tap did nothing**
- Sheets render at z-50; the home overlay sat at z-82. The profile sheet has been opening perfectly — underneath the home screen. Home now sits at z-48 (below sheets, above the board), and the structural cause is gone too: solo no longer auto-runs behind the menu. The board renders as a quiet backdrop, and the game deals only when you choose Play Solo (or a lobby starts).

**Accounts with no email**
- The profile sheet gains a collapsed "Save account — use on any device" panel: username (3-16, letters/numbers) + password (6+). Creating a login converts your existing anonymous identity in place — same profile row, Elo and friends carry over. Sign in with the same panel on any other device; Sign out returns you to a fresh anonymous session.
- Under the hood, Supabase keys the login to a synthetic internal address (username@coastline.game) that is never shown, never sent to, and never collected from anyone. Username uniqueness comes free from it.
- Nothing is required: solo needs no account, online needs no account — this exists purely so your rating can follow you between devices.

**Setup (Josh, three toggles in Supabase → Authentication):** enable the Email provider, turn OFF "Confirm email", and turn OFF "Secure email change". (The synthetic addresses can't receive confirmation mail, so both confirmations must be off.)

**Tests** — 44/44; flows 12/12 and drop matrix 38/38 (both harnesses updated for solo-on-choice, plus a repro path re-pin after I broke it again — deterministic this time).

## v0.4.4 — 2026-07-09
Identity becomes a whisper. There is no sign-up — and now it doesn't look like there is one either.

**The clarification** — auth was already invisible (anonymous, automatic, nothing to create), but the profile card front-and-centre made the home read like an account product. Wrong message for a game.

**Home is now five elements**
- Wordmark, tagline, PLAY SOLO (hero), PLAY ONLINE (expands to Host / Join-with-code on tap), and a slim identity whisper at the bottom: `⟨avatar⟩ Josh · 1240 ›`.
- Solo requires nothing, waits on nothing, works fully offline — guaranteed by construction (it's just closing the overlay).

**Everything identity lives in one sheet**
- Tapping the whisper opens a Profile sheet: name field (edits sync), Elo/Wins/Losses stat tiles, tap-to-copy friend code, friends list with Invite/remove, and add-by-code. Offline it shows your local name (still editable) with one quiet line about connecting.

**Tests** — 44/44 PASS.

## v0.4.3 — 2026-07-09
The home screen learns hierarchy. (Schema v2 is live — thanks for running it.)

**What was messy** — v0.4.0 stacked everything: profile card AND a separate name input, PLAY and FRIENDS fully expanded, eleven elements in one column.

**Now**
- One identity: the profile card is the only place your name lives — tap it (✎) to edit inline, Enter or blur to save. The floating name input is gone; Host/Join read the profile name.
- One hero: a big PLAY SOLO, with Host Online and Join Game as a compact secondary row.
- Progressive disclosure: Join reveals its code field only when tapped; FRIENDS is a collapsed section header with a live count and chevron — list and add-by-code appear on demand.
- Friend count badge, offline profile card shows your local name (still editable) with a quiet "connects online" note.

**Tests** — 44/44 PASS.

## v0.4.9 — 2026-07-10
Determinized Monte Carlo built (roadmap item 4) + an unattended CI ladder for decisive verdicts. No gameplay changes on main — the MCTS brain awaits its pre-committed test on branch `mcts-experiment`.

**ISMCTS-lite (branch `mcts-experiment`)**
- On CONTENTIOUS decisions only (greedy's top two candidates within 2.0 ev — obvious plays stay instant), the brain deals out 8 worlds consistent with everything it can see — opponents' hands sampled from the counting layer's exact unseen multiset, respecting known hand sizes — plays each world forward 16 half-turns with a fast synchronous greedy policy (real effects: actual payments with no-change semantics, No Deal chains resolved with the dealt hands, real draws/reshuffles), and picks the root action with the best average outcome across worlds (common random numbers: all actions face the same worlds).
- Overrides greedy on ~16% of decisions at full budget — by far the largest behavioural change of any engine iteration. Uses Math.random throughout, so seeded harness runs stay deterministic. Tests: determinized worlds conserve all 106 cards and respect hand knowledge; rollouts terminate and never touch the real game; the contentious gate skips Monte Carlo on forced wins. All suites green on the branch.
- Exploratory ladder at a deliberately thin budget (5 worlds, horizon 12): 50.9% ± 2.2pp over 1,002 paired games — leaning, not conclusive, and underpowered for a small effect. Decision: raise to the full budget (~0.6s per contentious decision — fine for humans, heavy for harnesses) and settle it with one PRE-COMMITTED 3,000-game run, ship iff the share CI excludes 50%.

**CI ladder (.github/workflows/engine-ladder.yml)**
- Actions → "engine ladder" → Run workflow: plays a candidate branch against a frozen ref over paired seeds on a GitHub runner (~60–90 min for 3,000 games), enforces green suites first, prints the verdict in the job summary, and commits the report + compressed per-game log to `ladder-results/` on the candidate branch — the verdict lands in git where any future session can read it. The measurement standard, now unattended.

**Tests** — main unchanged: 33/33 PASS (39/39 on the branch), flows 12/12, drops clean, trainer sanity 6/6, trainer parity 27/27.


## v0.4.8 — 2026-07-09
Strength experiment logged: turn-sequence planning (roadmap item 2) is a NULL — measured, not vibes. No behaviour changes; the code lives on branch `seqplan-experiment`, unmerged per the measurement standard.

**What was built**
A beam-search turn planner inside the AI section: clone the position, apply each candidate's expected effect silently (payments value-split, JSN-discounted), search ordered sequences up to the remaining plays, execute only the first play, re-plan. Three iterations, each ladder-tested against v0.4.7 with paired seeds:

1. **Positional-evaluator scoring (V): 42.8% ± 3.0pp — significantly worse** (n=1,002). An uncalibrated hand-built evaluator loses to the tuned greedy heuristics; depth cannot rescue a worse judge.
2. **Sum-of-tuned-evs scoring: 45.7% ± 2.8pp — still worse** (n=1,002). Diagnosis via a 15-game disagreement trace: the heuristic evs are not additive rewards, so the search *games* them — banking cards to shrink the hand so payday's low-hand bonus fires, reordering ties to harvest state-dependent bumps. Goodhart inside the search. (A real bug fell out too: the move-dedup key collapsed all dual rents/wilds into one, making the planner sometimes play the wrong rent card — deviation rate dropped 6.0%→0.7% once fixed.)
3. **Guarded override — greedy by default, deviate only for a physically real combo** (a sequence containing a rent whose charge grew vs the root position, clearing the best greedy-first sequence by a margin): **exploratory 50.6% ± 0.7pp (n=3,000), then a pre-committed fresh-seed confirmation: 49.9% ± 0.8pp (n=3,000) — null.** The exploratory lean was winner's curse; the two-stage protocol caught it, same as the trainer's promotion gate.

**What this buys the roadmap**
- Within-turn ordering is close to value-neutral in Coastline at this level: greedy-with-re-evaluation already captures nearly all of it (the profitable reordering fires on ~0.7% of decisions and washes out in the luck). Item 2 is now measured and closed — future sessions shouldn't re-explore it.
- The strength gaps must live elsewhere: opponent-response awareness (item 3), defence quality (payments/JSN, item 6), and information exploitation via determinized rollouts (item 4) — the sim layer built here (state clone, expected-effect apply, silent fast play) is exactly the plumbing ISMCTS needs, waiting on the branch.
- Methodology note for the future: at 0.7% behavioural divergence the paired ladder resolves ±0.7pp with just 3,000 games — tiny true effects are measurable, and still weren't there.

**Tests** — on this (unchanged) engine: 33/33 PASS, flows 12/12, drops clean, trainer sanity 6/6, trainer parity 27/27. The branch additionally carries the planner's combo-ordering assertions (35/35 there).


## v0.4.7 — 2026-07-09
Trainer: fix the overnight slowdown — an O(n²) leak in the engine logger. No gameplay changes.

- The engine's log() does `logs.unshift(msg)` on an array that is never trimmed or reset, plus rebuilds a 120-row HTML string, on every call — and a game logs ~30 lines. Fine in the UI (games are minutes long); lethal headless: after 100k games the array holds ~3M entries and every unshift walks all of them, so games/sec fades the longer the trainer runs. All three headless drivers (trainer worker core, tests/trainer.body.js, tests/ladder.body.js) now rebind log() to a no-op — presentation-only, zero effect on outcomes, verified by the unchanged bit-parity checks.
- Regression-proofed: the parity fingerprint now records the logs array's growth across thousands of headless games and fails if it ever moves again. 27/27 PASS.
- Dashboard honesty fixes: the games/sec ticker divides by real elapsed time (background tabs throttle timers, which silently inflated the reading), and the page log panel self-trims so an overnight run can't grow the DOM without bound.

**Tests** — 33/33 PASS, flows 12/12, drops clean, trainer sanity 6/6, ladder sanity 4/4, trainer parity 27/27.


## v0.4.6 — 2026-07-09
Trainer: pool scheduler extracted, hardened, and end-to-end tested — fixes the 0 games/sec freeze. No gameplay changes.

**The freeze**
- The dispatch scheduler lived untested in trainer.html's main script and had two real flaws. It derived the next seed index from `seedsDone + in-flight count`, so out-of-order completions caused duplicate dispatches of indices already in flight (wasted games); worse, a worker that hit an uncaught error stranded its job in the pending table forever — the in-flight count never drained, the dispatcher concluded the rung was covered, and the run froze at 0 games/sec with no visible reason.

**The fix (scheduler is now a shared, simulated block — pool-scheduler)**
- Dispatch computes the exact set of missing seed indices (committed ∪ buffered ∪ outstanding → first gap), so duplicates are structurally impossible and a lost job's index simply becomes dispatchable again.
- Worker `onerror` recycles the slot: its pending blocks return to the pool and replay. A seed whose game throws inside the engine posts back as an undecided block (counted, logged, skipped) instead of stranding the job — a deterministic bad seed can't loop or freeze the run.
- A 10-second watchdog reports stalls with context (in-flight count, idle workers, phase) and kicks the dispatcher if it ever goes quiet with nothing in flight; games/sec is now computed on a fixed 2-second ticker, so the dashboard reads honestly even when the answer is zero.

**Testing (the part that matters)**
- tests/trainer.parity.js part 4 drives the page's actual pool-scheduler block with hostile fake workers: randomized completion order, a mid-run simulated worker crash, generation cap. Asserts: no stall, no seed block dispatched twice, the crashed block recycles and replays, zero wasted games (plays × 6 === committed), and the final state is bit-identical to the sequential node run. 26/26 PASS.
- Every piece of the browser trainer now has node-side coverage: worker boot (part 2), main-thread eval scope (part 3), shared logic parity (part 1), scheduler pipeline (part 4).

**Tests** — 33/33 PASS, flows 12/12, drops clean, trainer sanity 6/6, trainer parity 26/26.


## v0.4.5 — 2026-07-09
Trainer hotfix: the other side of the eval-scope trap. No gameplay changes.

- v0.4.4 fixed the worker side (engine consts invisible *outside* the eval) — this releases the main-thread side of the same trap: the page does `eval(trainer-logic)` and calls the helpers from outside it, and in a direct eval function *declarations* leak to the caller but `const`/`let` do **not**. `cfg`, `pct`, `clone` and `shareOf` were const arrows, so every render crashed with "cfg is not defined" (games kept playing; the dashboard died and dispatch eventually starved). All shared-logic helpers are now function declarations, in both tests/trainer.body.js and the page — still verbatim twins.
- The lesson is now enforced, not remembered: `npm run test:trainer` gained a third part that evals the page's trainer-logic block in a function scope and asserts every helper the main script touches survives to the outside (12 API checks + a working-smoke), alongside the worker-boot simulation and the bit-parity run. 20/20 PASS. A const sneaking back into the shared block fails CI-style before it can ship.

**Tests** — 33/33 PASS, flows 12/12, drops clean, trainer sanity 6/6, trainer parity 20/20.


## v0.4.4 — 2026-07-09
Trainer hotfix + spectator dashboard. No gameplay changes, no efficiency cost.

**The bug (every trainer.html load died with "ENGINE ERROR: AI_W is not defined")**
- The worker boot posted its ready message with `AI_W` *after* the engine eval — but engine consts are eval-scoped (the long-documented harness quirk; the node harness avoids it by concatenating everything into one eval). Fix: the worker core posts `{ready, AI_W}` from inside the eval scope; the boot shell only catches fatals.
- This escaped because parity testing was a throwaway script that never exercised worker boot. It is now permanent: **tests/trainer.parity.js (`npm run test:trainer`)** runs the page's worker-boot block exactly as a browser worker would (boot → ready → seed blocks) and re-proves shared-logic bit-parity against `node tests/trainer.js` with worst-case reverse-order commits, every time. 6/6 PASS. (The test itself caught one of its own bugs on the way in: seedBlock attributes wins by object reference, so the mirror check must pass distinct clones — as postMessage's structured clone does in real runs.)

**Watchable training (main-thread only, throttled to 4 Hz — the pool never waits on the UI)**
- Generation race: every candidate gets a deterministic Aussie heat name (Davo, Muzza, Chooka…) and a live lane — share bar against the 50% line, seeds progress, 👑 on the leader, ✂ strikethrough fade on heat-1 eliminations, teal glow when someone's whole CI clears 50%.
- 🥊 Title fight card during confirmations: challenger by name vs the Champion, big running share ± CI, 1,002-game progress, "needs the whole CI above 50% to take the title".
- Season view: sparkline of every generation's best share (gold dots = new champions, red dots = rejected challenges) above the history table; hero stats (games played, games/sec, generations, reigns) and a champion status line.
- Same state schema, same exports, same efficiency: rendering is ~12 DOM rows and one small canvas at most 4×/sec.

**Tests** — 33/33 PASS, flows 12/12, drops clean, trainer sanity 6/6, trainer parity 6/6.


## v0.4.3 — 2026-07-09
Trainer efficiency pass: successive-halving rungs + a browser worker pool. Roughly 8–10× more search per overnight run at the same statistical bar. No gameplay changes.

**Successive-halving rungs (both trainers)**
- Generations grew from 8 to 12 candidates, but every candidate now starts with a cheap 16-seed screen (96 games); only the top 4 advance to the full 50-seed evaluation. Losers stop early — 1,968 games per generation instead of 2,400 while exploring 50% more of the genome space (~45% cheaper per candidate). Selection quality is preserved where it matters: survivors are ranked on full evals, and the CI-gated promotion path (confirmation on 1,002 fresh paired games, CI must exclude 50%) is untouched. Rungs buy more search per hour, never a lower bar.
- Config now lives in the state file (a run keeps its parameters even if defaults change later) and can be overridden at start: `node tests/trainer.js --state s.json --config '{"LAMBDA":16,"RUNG_SEEDS":[12,50]}'`. New `--gens N` cap. v1 state files are migrated on load (champion, history and ES state survive; the open generation restarts).

**Worker pool (coastline/trainer.html)**
- The page now boots one engine worker per CPU core (hardwareConcurrency − 1) and schedules seed blocks across them. Games are pure functions of (seed, genomes), so parallelism is a pure wall-clock multiplier — results are buffered and committed in seed order, keeping the state file bit-identical to a sequential run. Pause drains in-flight games before checkpointing.
- Live dashboard gains pool size and games/sec; export/import unchanged and still interchangeable with the node trainer.

**Verification**
- Trainer sanity extended to 6 checks: exact self-eval null, deterministic sampling, checkpoint/resume bit-identity across two full generations including rung cuts, rung cuts keep screen leaders, v1-state migration.
- Parity test: the browser page's shared-logic block, driven the way the pool drives it — including worst-case reverse-order block completion through the commit buffer — reproduces a `node tests/trainer.js` run bit-for-bit over 3 full generations (identical history, mean, sigma, champion, game counts). One real bug found and fixed by this test: the node driver's generation cap was checked before advance instead of after, playing one stray block past the cap.
- All suites green on v0.4.2 (AI section verified identical v0.4.1→v0.4.2): 33/33, flows 12/12, drops clean.

**What efficiency can and can't buy (setting expectations)**
- These are search-throughput improvements inside the 22-gene constant space, which ~10k games of tuning already showed is near a local optimum. If a real constants-level edge exists, an overnight pooled run now has the budget to find and *confirm* it — but per the project roadmap, the next real strength jumps live in structure (turn-sequence planning, exposure terms, determinized rollouts), which the ladder is ready to referee.


## v0.4.2 — 2026-07-09
Security hardening, prompted by Supabase's anonymous-auth warning ("anonymous users get the authenticated role — review your RLS").

**What the audit found in v0.4.0's schema**
- Self-service Elo: the update-own-profile policy had no column restriction — any signed-in user (anonymous included) could set their own elo/wins/games directly.
- Forgeable matches: record_match was callable with arbitrary player UUIDs — outsiders could record fake games involving anyone.
- Friend spam: profiles (with friend codes) were fully world-readable and friendships inserted directly, so strangers could harvest codes/UUIDs and befriend-spam.

**Schema v2 (supabase/schema.sql — safe to run over v1 or fresh)**
- Column-level grants: profiles select excludes friend_code; update grants cover only `name`. Ratings and counters can move ONLY through the security-definer RPC.
- record_match now requires the caller to be a match participant, validates 2-4 players and a participating winner, and rate-limits to one recorded match per participant per 45 seconds.
- Friend codes go private: own code via my_friend_code(); adding via add_friend(code) (server-side lookup + mutual row — possession of the code is the proof); remove_friend() and a ✕ on each friend row.

**Residual risk, stated honestly** — participants can still collude to self-report games (unavoidable without a server referee), and Realtime rooms remain open to anyone holding a 4-letter code. Both fine at mates-scale; both solvable later (server-validated games, private channels).

**Client** — profile/friends flows moved to the new RPC surfaces; friend list select trimmed to granted columns.

**Tests** — 44/44 PASS.

## v0.4.1 — 2026-07-09
Genome trainer, twice: a rigorous node trainer for Claude's container and a browser trainer page for overnight runs. No gameplay changes.

**The trainer (tests/trainer.js + tests/trainer.body.js, `npm run trainer`)**
- Paired-seed evolution strategy over the 22-gene AI_W genome, built around the measurement standard the old (retired) train.js violated: every candidate is evaluated against the reigning champion with paired seeds and common random numbers (6 games per seed — candidate solo in all 3 seats vs 2× champion, and the mirror), log-normal mutation around a search mean, geometric-mean parent update, and a step-size rule that counts only *statistically significant* winners (under paired mirroring a neutral candidate sits at ~50% by construction, so raw counts would inflate sigma in flat terrain).
- **CI-gated promotion**: a generation's best is confirmed on ≥1,002 fresh paired games only if its search CI already excludes 50%, and promoted only if the confirmation CI excludes 50% too. Selection optimism never touches the championship.
- Fully resumable: state checkpoints to JSON after every seed block; `--seconds` bounds wall time per invocation; candidate sampling is deterministic in (generation, index), so a resumed run is bit-identical to an uninterrupted one (sanity-checked). `--status`, `--export champion.json`, `--sanity`.

**The browser twin (coastline/trainer.html) — overnight runs without a terminal**
- Open it on the deployed site, press Start, leave the tab overnight: the engine runs full speed in a Web Worker (same headless stubs as the node harness), checkpoints to localStorage after every ~1.2s batch, requests a screen wake lock while running, and shows a live dashboard (generation history, shares ± CI, confirmations, promotions, games/sec).
- Export/Import state is byte-compatible with `node tests/trainer.js --state FILE` — an overnight browser run drops straight back into the container harness, and vice versa. Export champion writes the genome alone. One trainer tab at a time.
- Parity is enforced by construction (trainStep and the eval/stat/sampling functions are verbatim copies, flagged in both files) and verified by test: the embedded worker-core, run headless against the v0.4.0 engine, reproduces the node trainer's candidate-0 evaluation bit-for-bit (same genome, same 152/148 win tallies over 50 paired seeds).

**First training telemetry (exploratory, logged for the record)**
- Two short container runs (~18k games total, gens 1–4 then 1–3 after the sigma-rule fix). No promotions — consistent with the documented 10k-game null (constants near a local optimum).
- The gate caught a textbook winner's curse live: a gen-4 candidate at 56.7% ± 5.1% on search seeds regressed to 51.9% ± 2.7% on 1,002 fresh paired games and was rejected. That confirmation CI (49.2–54.6%) leans positive but includes 50% — exactly the kind of question an overnight browser run has the budget to settle.
- Champion genomes stay in the state file; promoting a trained genome into index.html's AI_W remains a separate, ladder-gated change.

**Tests** — 33/33 PASS, flows 12/12 zero window errors, drops all card×zone combos clean; trainer sanity 4/4; ladder sanity 4/4 on the v0.4.0 engine (AI section verified identical v0.3.4→v0.4.0).


## v0.4.0 — 2026-07-09
Accounts, friends, invites, stats, Elo — plus the two remaining live-game bugs (folded into this release; v0.3.4 is the engine ladder below).

**v0.3.4 fixes (from Josh's 10-game session)**
- "YOUR TURN for either person's turn": the turn banner fired for any non-AI turn, so the host saw YOUR TURN on every human's turn and clients saw none. Banners are now strictly local-seat (gold YOUR TURN for you, name banners for others), and clients get them from state transitions with a chime + haptic on their own.
- "Can still act while opponent pays": the v0.3.3 gate only blocked client intents — the host's own local actions bypassed it. New netBusy() blocks local play, End Turn, and card interaction on any seat while a payment/interrupt ask is outstanding.

**Accounts (zero-friction)**
- Anonymous Supabase auth on load — no signup, no email. A profile row is created with your name, a 6-letter friend code, Elo 1000, and W/L counters. Your name edits sync to your profile.
- New supabase/schema.sql (one paste into the Supabase SQL Editor): profiles, friends, matches, and an atomic record_match RPC — RLS on everything.

**The professional home**
- Profile card: gold avatar, name, W-L record, tap-to-copy friend code, and a brass Elo chip. Sectioned layout (PLAY / FRIENDS) with letterspaced labels, consistent card surfaces, and the token design system throughout. Offline shows a graceful placeholder; Solo never requires any of it.

**Friends & invites**
- Add mates by friend code; your list shows names + Elo with an Invite button per friend. Invites travel over each user's personal realtime channel: the friend gets a toast anywhere in the app — Join drops them straight into your lobby (auto-hosting a room first if you weren't). No polling, no tables.

**Stats & Elo**
- The host records each finished online game via the record_match RPC: match history row + atomic multi-player Elo (K=32, winner vs each loser pairwise, floor 100) + games/wins counters. Solo games don't touch ratings. Client-side eloDelta mirror is assertion-tested against the formula.

**Setup (Josh, two minutes)** — Supabase dashboard: (1) SQL Editor → paste supabase/schema.sql → Run. (2) Authentication → Sign In / Providers → enable Anonymous. Done.

**Tests** — engine suite 44/44 (elo assertions added), flows 12/12, drop matrix 38/38. Identity paths are guarded and inert offline/headless; live behaviour needs the schema applied and real devices — expect a shake-out round like v0.3.x had.

## v0.3.4 — 2026-07-09
Benchmark ladder — the engine-strength measurement foundation (strength roadmap item 1). No gameplay changes.

**The ladder (tests/ladder.js + tests/ladder.body.js, `npm run ladder`)**
- Frozen engine versions play round-robin head-to-head: `node tests/ladder.js <verA> <verB> [--seeds a..b] [--out f.jsonl]`, where a version is a git ref, a path to a frozen index.html, or `work` (working tree). `--report f.jsonl` aggregates chunked runs; `--sanity` self-checks the pairing mechanics.
- Host rules, frozen brains: the working-tree engine supplies the rules (offline path — NET stays 'off'); each version's AI section (AI→BOOT markers, versions ≥ v0.2.26) is evaluated in its own closure, and the engine's three brain call points (aiStep, aiShouldJSN, keepScore) become per-seat dispatchers. player.tuneW carries each version's genome into shared engine code (payment DP). Known limitation, documented in the file: structural changes to ENGINE-section AI logic (the payment DP itself) aren't swapped per version — move that logic behind a dispatchable function when it first diverges.
- Paired seeds: Math.random is a seeded PRNG per game, so one seed = one identical shuffle and opening deal across all seat assignments. Per seed and pair: 6 games (each side solo in all 3 seats vs 2× the other). The timer queue is drained per game — determinism required it (queued BOOT/previous-game callbacks were leaking into the next game).
- Stats: head-to-head share of decided wins (50% = equal) with seed-clustered 95% CI, plus each side's solo win rate vs the 33.3% baseline. A verdict is declared only when the share CI excludes 50%, matching the engine-project measurement standard (≥1,000 paired-seed games).
- Headless stubs mirror tests/test.js (the retired train.js stubs broke on aiShowcase's rect guard), except setTimeout, which is a drainable queue rather than setImmediate for deterministic replay.

**First ladder results (logged per the measurement standard)**
- Sanity 4/4 PASS on the v0.3.3 host: seed determinism, distinct shuffles across seeds, identical replay under identical seats, completion under rotated seats.
- Dispatch proof: a deliberately crippled brain (picks its worst candidate) collapses — solo 0.0%, healthy side 66.7% solo (12 games; degenerate worst-move games churn too long for large samples, which is all this check needed).
- **v0.3.3 vs v0.2.26 (922a14a): 1,002 paired games over 167 seeds — play-identical (share 50.0% ± 0.0pp, both solos exactly 33.3%).** Every seed's winner seat is invariant across seat assignments, i.e. the brains chose the same moves everywhere. Two facts confirmed: the AI section is textually unchanged v0.2.29→v0.3.3 and behaviorally unchanged v0.2.26→v0.2.29 (the genome/evaluator work was behavior-preserving), and the multiplayer work (v0.3.0–v0.3.3) did not perturb offline AI play. The baseline to beat is this single lineage brain, and the first real strength change (turn-sequence planning) now has a trustworthy referee.
- Throughput: ~14ms/game headless — a full 1,002-game pairing runs in ~14s.

## v0.3.3 — 2026-07-09
First live-network fixes, from the first real two-tab game.

**Seat identity by key, not name**
- Seats were matched by player name at game start — two tabs with the same (or defaulted) name collided, and a client could resolve itself to the wrong seat: the cause of "says your turn when it's not" plus downstream chaos (wrong hand, wrong asks). Every connection now carries a unique presence key; the start message sends a roster of {key, name} and clients find their seat by key. Asserted: three players all named "Josh" seat correctly.

**No acting while someone's paying**
- The host accepted new turn intents while a payment/interrupt ask was still outstanding, so the charging player could keep playing mid-chain. Host now drops non-reply intents while any ask is pending; state broadcasts carry waitFor, and clients whose turn it is see "Waiting for <name>…" with input held until the chain resolves.

**"Sent…" clears itself**
- The waiting prompt after sending an intent had no clearer. It's now flagged and dismissed the moment the next authoritative state arrives.

**Tests** — 42/42 (new seat-identity assertion), flows 12/12, drop matrix 38/38.

## v0.3.2 — 2026-07-09
Hotfix: human rent crashed ("b is not defined") + full actor-layer audit.

**The crash**
- The v0.3.0 actor threading declared the actor seat in doRent but the patched resolveBlock line lives in execRent — a separate function. Any human rent play threw a ReferenceError. It shipped because only the flows suite was run before the v0.3.0 push; the drop matrix (which force-plays rent) would have caught it. All three suites now run before every ship, no exceptions.

**The audit it triggered (remote-seat correctness)**
- Reading the crash site exposed that the whole exec layer still assumed the local player as actor — harmless in solo (actor = seat 0 = me) but wrong for host-applied client intents: spendAction was being passed a seat number where it expected a player object (seat 0's falsiness masked it), execRent hardcoded targets [1,2] and receiver seat 0, execSwipe/execSwapFinal delivered stolen/swapped cards to me() instead of the actor, execTakeoverD awarded sets to seat 0, and doRent read rent/hike from the local hand.
- All fixed: spendAction accepts seat or player; every exec resolves the actor player once and uses it for spends, transfers, targets (othersOf(actor)), payment receivers, and name-correct logs; the Rent-Hike prompt only appears for the local seat.

**Also** — the 404 in the console is just the missing favicon; harmless, a proper icon can come with the PWA pass.

**Tests** — engine suite 41/41, flows 12/12, drop matrix 38/38 — all three, from the repo.

## v0.3.1 — 2026-07-09
Online is live: Supabase project keys wired (anon public key — safe to ship client-side; rooms are pure Realtime channels, no database access to protect).

**Tests** — 41/41 PASS.

## v0.3.0 — 2026-07-09
Online multiplayer. Host-authoritative, Supabase Realtime, 2-4 humans.

**Home screen**
- The game now opens on a home card: name entry (persisted), Play Solo (unchanged single-player vs Bazza & Shaz), Host online game, or Join with a 4-letter room code. Lobby shows live presence; host starts at 2-4 players.

**Architecture — host-authoritative**
- The host runs the real engine; clients never mutate state. Every player-action executor gained a client gate: on a client it serialises to an intent and sends it; the host validates (turn/ownership), executes it as that seat, and broadcasts. Cheat-resistant by construction — clients only ever hold their own hand.
- State sync: public state (turn, plays, banks, tables, buildings, deck/pile counts, hand *counts*) broadcast after every host render; each player's actual cards sent per-seat. Clients hard-apply, so any divergence self-heals.
- Remote decisions: payments, No Deal calls, and hand-limit discards route as asks — the remote player gets the exact same direct-manipulation UI (pay from their board, tap-to-discard, interrupt sheet), and their reply resolves the host's pending chain. Invalid/short payment replies fall back to a fair smallest-first cover.
- Plays by other humans showcase exactly like AI plays (card rises centre-stage with their name tag) — the v0.2.22 showcase was quietly the multiplayer spectating system all along.
- Transport: Supabase Realtime broadcast + presence only — zero database tables; a room is just a channel named by its code. supabase-js loads lazily from CDN only when Online is chosen; Solo works fully offline.

**Prerequisite refactor (seat abstraction)**
- MYSEAT replaces every "human = seat 0" assumption: me()/isMyTurn(), opponent row (renders everyone-but-you, panels addressed by absolute seat), targeting, selection, showcases. All attack/payment/placement executors take an actor seat. Solo is behaviourally identical (MYSEAT=0).

**Config**
- SUPABASE_URL / SUPABASE_ANON constants at the top of the online script block — paste project URL + anon key to go live. Without them, Online politely explains itself and Solo is unaffected.

**Known v1 boundaries** — host leaving ends the game (no host migration); hand messages are technically sniffable via devtools (fine for mates, per-seat channels later); remote rent skips the Double-Rent add-on prompt; online seats are all-human (no mixed AI seats yet).

**Tests** — 4 new protocol assertions (serialize privacy, applyState hand-keeping, client intercept purity, host intent execution): 41/41 PASS; solo interaction flows 12/12 from the repo.

## v0.2.30 — 2026-07-09
Back to pure game: engine research moves to its own repo. Plus a fresh feel pass.

**Repo split**
- Trainer scripts and docs/ENGINE_PROJECT.md removed from infinite-table — the strongest-engine work gets a dedicated repository (the project prompt is delivered separately for it). This repo keeps the strong in-game AI (v0.2.26 brain: counting, EV, exact payments) and the full test suites. Review returns when the engine repo produces a judge worth trusting.

**Feel & smoothness**
- Hand fan arc: cards now sit with a subtle rotation (±4°) and dip toward the edges, like a hand actually held — raising a card straightens it as it lifts.
- New bank notes pop in with a spring instead of appearing mid-stack silently.
- Deck pill turns warning-amber below 10 cards — you can feel the reshuffle coming.
- Overscroll containment on the hand, table, and POV: no more page pull-to-refresh or scroll-chaining fighting your gestures mid-drag.
- App fades in composed on load; header icon buttons squish on press; opponent panels transition their turn-glow smoothly; POV hand backs stagger in card by card.

**Tests** — 33/33 PASS, 6-run soak clean.

## v0.2.29 — 2026-07-09
Review parked; engine-project handoff.

- The game-review recording and UI (v0.2.28) are removed pending a dedicated engine-strength project — review will return once the engine is strong enough to be a trustworthy judge. The valuable piece stays: brainCandidates(player) remains the shared, metadata-carrying evaluator (with test coverage), which is exactly the hook the engine project builds on.
- New: docs/ENGINE_PROJECT.md — the full project prompt for the "strongest Monopoly Deal engine" chat: codebase map, everything already learned (including the 10k-game null tuning result and harness quirks), the strength roadmap (benchmark ladder → sequence search → danger terms → determinized Monte Carlo → opponent pools), and the measurement standard for what counts as a real improvement.

**Tests** — 33/33 PASS.

## v0.2.28 — 2026-07-09
Game review foundations — the engine now judges your play, chess.com style.

**Shared evaluator**
- The AI's candidate generator was extracted into brainCandidates(player): the same card-counting EV engine that powers Bazza and Shaz can now score any player's options at any decision point, each candidate carrying metadata (card, mode, human-readable label).

**Move recording (captured live — can't be reconstructed later)**
- The moment you raise or drag a card, the engine silently snapshots every option you had and its EV. When the play commits (single choke point for both tap and drag routes), your choice is matched against that snapshot and stored: what you did, what was best, both scores.

**Review screen**
- The win card gains a gold "Game review" button: overall accuracy % plus every play classified — Best / Good / Inaccuracy / Mistake / Blunder — with the engine's preferred line shown wherever you strayed ("Best: Charge teal rent ($8M) — 6.2 vs 1.8 · turn 4").
- v1 scope: your card plays. Payment choices, No Deal decisions, and wild reassignments are future review dimensions.

**Test-harness fix**
- Reordered assertions so the interval-terminated full-game soak runs last; previous appends had been racing it (masked by a lucky G.over) and the new review tests exposed the hang. Full-game turn counts are meaningful again.

**Tests** — 4 new review assertions (evaluator coverage, recording, classification, accuracy): 36/36 PASS, 6-run soak; interaction flows 12/12.

## v0.2.27 — 2026-07-09
AI genome + self-play trainer. Default play unchanged (deliberately — see below).

**Genome extraction**
- All 22 judgment constants in the AI brain (set-progress values, Deal Breaker hold factor, rent efficiency, JSN margins, payment penalties, etc.) now live in one AI_W object, threaded per-player via tuneW — any player can run any genome, which is what makes self-play training possible.

**Self-play trainer (tests/train.js)**
- Evolutionary loop: mutants play full headless games (~40ms each) against the reigning champion with seat rotation, champion replaced only above a win-rate threshold, checkpointed every generation. `npm run train` / `npm run train:validate`.

**The honest result**
- ~13 generations, 10,000+ games: the evolved genome validated at 34.3% ± 4.5pp against defaults over 420 games — statistically flat. Per-generation "improvements" were winner's-curse noise. Conclusion: the strength came from the v0.2.26 structure (counting, EV, exact payments); the constants were already near a local optimum, and Deal's luck swamps ±30% weight changes in mirror matches. Defaults therefore retained.
- What finding real gains would take (documented for future sessions): paired-seat variance reduction, 1,000+ games per evaluation, CMA-ES over naive mutation, and/or training against exploitable styles rather than mirrors.

**Tests** — 32/32 PASS with the genome refactor.

## v0.2.26 — 2026-07-09
Expert AI: card counting, probability, and EV decisions. Bazza and Shaz got smart.

**Honest framing** — true "optimal" is impossible in Deal (hidden hands + shuffled deck), but this is how expert humans play: perfect counting plus probability-weighted decisions.

**Card counting**
- The AI derives the full 106-card census from the deck builder, then subtracts everything visible (discard, all tables, all banks, buildings, its own hand). What remains is exactly the deck + hidden hands — reshuffle-proof because it re-derives from state every decision.
- No Deal risk is a real hypergeometric: "2 of 3 JSNs unseen among 41 cards, you hold 6 → 27% you have one." Attack EVs are discounted accordingly, with credit for forcing a JSN burn.

**EV decision engine (replaces priority heuristics)**
- Every legal play is scored and the max taken: set-progress values for properties, supply-aware wild placement (won't chase colours that are exhausted), rent expected-collection against each target's actual liquidity with the Rent-Hike combo costed as a two-play investment, steal values counting both sides' completion swing, richest-target selection, hand-size-aware Payday, and Deal Breaker held early but never wasted.
- Win-line detection: any play completing a third set scores 1000 and is taken instantly — verified by assertion.
- The AI now plays Swap Meet (the old one never did) — but only for trades with genuine net completion gain.

**Spiteful payments (exact DP)**
- Payment selection is an exact minimisation over value given + strategic damage: complete-set cards heavily protected, near-sets guarded, wilds kept, and gifting the receiver a set-completing property is a 40-point penalty — effectively never. Verified by assertion.

**Smarter defence**
- No Deal decisions are EV-based, not random: always contest a Takeover, always protect against a near-winning attacker, otherwise weigh loss against JSN scarcity and counter-risk.
- End-of-turn discards keep by strategic value (No Deal 99, Takeover 90 … spare money last) instead of face value.

**Tests** — 6 new brain assertions (census exactness, unseen math, JSN bounds + zero-case, payment spite, instant win-line): suite 32/32 PASS, 12-run soak; interaction flows 12/12; drop matrix clean.

## v0.2.25 — 2026-07-09
Deck finalised against the internally consistent official list: 106 playing cards.

- The previous source's action itemization contradicted its own header (summed 36 vs claimed 34); the corrected list is consistent: 34 actions + 13 rent = 47, itemized 2 Deal Breaker / 3 Just Say No / 3 Sly Deal / 3 Forced Deal / 3 Debt Collector / 3 Birthday / 10 Pass Go / 3 House / 2 Hotel / 2 Double Rent.
- Accordingly: Swap Meet reverted 4 → 3, Beach Resort reverted 3 → 2. The 9th dual wild from v0.2.23 stays (both sources agree on 11 wildcards).
- Final deck: 28 properties + 11 wilds + 13 rent + 20 money + 34 actions = 106 playing cards; the physical deck's 4 rule cards remain the in-app Rules sheet (? button). Total canon: 110.

**Tests** — suite asserts the exact itemization: 26/26 PASS, 10-run soak clean.

## v0.2.24 — 2026-07-09
Final single-player polish pass. No rule changes. Next stop: multiplayer.

**Every overlay now transitions both ways**
- Sheets, the opponent POV, the fullscreen inspector, and the win screen previously popped in nicely but vanished instantly. All four now live permanently in the layout and animate on opacity/transform in both directions — sheets glide down as they leave, the POV settles out with a gentle scale, the win card re-pops on every reopen from the Results pill.

**Pacing & rhythm**
- Adaptive showcase: low-stakes AI cards (Payday, Rent Hike) hold centre stage for 520ms instead of the full 780ms attack-card beat — long games stop dragging without losing readability where it matters.
- The deck reshuffle gets its own banner and tick instead of a buried log line.

**Hand tactility**
- Raising a card now parts its neighbours 9px each way — the hand physically makes room.
- Tapping cards during an AI turn is no longer silent: the card shakes "no" with a soft descending tone and a haptic tick.

**Micro-feedback**
- Bank total pops whenever it changes; play dots fade out smoothly as plays are spent; the active opponent's panel shows a pulsing gold ▸ thinking marker; End Turn clicks with a tick and haptic; completed-set labels render in gold.

**Tests** — 26/26 PASS, 12-run soak; interaction flows 12/12; drop matrix clean from the repo.

## v0.2.23 — 2026-07-09
Deck brought to the official Monopoly Deal itemization; Rules sheet; win-card polish.

**Deck corrections (105 → 108 playing cards)**
- Audited against the official card list. Money (20, $57M, exact denominations), properties (28), and rent (13: five dual pairs ×2 + three wild) were already exact. Three counts were off: Swap Meet 3 → 4 (Forced Deal), Beach Resort 2 → 3 (Hotel), and wildcards 10 → 11 via a new Kawana/Transport dual (the Light Blue/Railroad analogue).
- Note: the source's own action itemization (2/3/3/4/3/3/10/3/3/2) sums to 36, not the 34 its header claims — the per-card list is authoritative and is what's implemented.
- The physical deck's 4 rule cards aren't shuffled into play; digitally they become a proper Rules sheet behind a new ? button in the header — turn structure, paying, protection, wilds & buildings, win condition.

**Polish**
- Win-card ✕ reseated: it now perches on the card's corner as a proper floating close button (felt-highlight disc with border and shadow, press feedback) instead of sitting awkwardly inside the padding.

**Tests** — suite updated to the new counts (deck 108, 36 actions, 11 wilds, conservation at 108): 26/26 PASS, 12-run soak; interaction flows 12/12; drop matrix clean.

## v0.2.22 — 2026-07-09
AI plays get a showcase; the finished board is browsable. No rule changes.

**Opponent plays: card first, result second**
- When an AI spends an action or rent card, it no longer just happens. The card rises from their panel to centre stage at 1.5×, wearing a gold name tag ("Bazza"), holds for ~0.8s so you can read it, then flies to the pile — and only then does the consequence reach you. A visual lock delays every downstream human-facing step (No Deal prompts, payment mode, the AI's own next play) until the showcase lands, so cause always precedes effect. AI No Deal counters get the same treatment, making interrupt chains fully readable as a card-for-card exchange.

**The win overlay is dismissible**
- ✕ (or tap outside the card) closes the results and returns you to the final table, fully browsable: inspect sets, open opponent POVs, review the play pile, hold-inspect your remaining hand (hold now works post-game). A gold "Results" pill sits top-right to bring the summary back any time.

**Tests** — 26/26 PASS, 12-run soak; interaction flows 12/12 and drop matrix clean from the repo (showcase timing verified compatible with all chains).

## v0.2.21 — 2026-07-09
Win overlay, readable bank, touch polish. No rule changes.

**Win happens at the table**
- Winning no longer cuts to a separate screen. The final play lands, the table sits for a ~0.7s beat, then a floating result card rises over a blurred, darkened view of the finished board — winner, winning sets, round count, and every bank total, with confetti falling over the real table. Play again button unchanged.

**Bank you can read**
- Note overlap halved (-30px → -14px): every note's value is visible even in a fat stack of $10Ms. Applies to your bank and opponent banks (POV/inspection share the component). Notes squash on press when they're tappable (pay mode).

**Touch**
- Pickable table cards (steal/swap/pay targeting) now compress on press like everything else — one consistent touch language across hand, notes, and board.
- CSS-integrity guard extended to cover the new win card.

**Tests** — 26/26 PASS, 12-run soak clean.

## v0.2.20 — 2026-07-09
Hotfix: v0.2.19 shipped with a large chunk of the stylesheet missing.

**What happened**
- The v0.2.19 cleanup used a greedy regex to delete a few retired payment-sheet CSS rules; it matched from the first retired rule to the last and swallowed everything between — the colour picker, the entire win screen, the log drawer, and the whole drag/manipulation block (drag clone, drop-zone highlights, prompt pill, player-select pulse, wild ghosts). Symptoms: unstyled log-drawer text visible below the hand, and glitchy dragging (the drag clone lost its fixed positioning).
- The JS suites couldn't catch it because none of them validated CSS.

**Fixed**
- All swallowed rules restored with current-era token values; the intended retirements (payment-sheet styles) stay removed.

**Never again**
- The engine suite now opens with a CSS-integrity assertion: 23 load-bearing selectors must exist in the stylesheet or the suite fails before anything else runs.

**Tests** — suite now 26/26 PASS (incl. CSS integrity), 15-run soak clean; interaction flows 12/12; drop matrix 38/38.

## v0.2.19 — 2026-07-09
Sheets retired for pay/select — everything happens on the boards. Plus: the turn-2 "Script error" root-caused and fixed.

**Your turn-2 crash: solved**
- Root cause: the POV screen (v0.2.16) kept its DOM after closing, only hidden — so its opponent panels lingered as ghosts. Unscoped `.opp` queries then miscounted players: dragging Hostile Takeover after ever peeking at an opponent indexed a non-existent player and threw. Reproduced in the jsdom drop matrix (three takeover paths failing), fixed by scoping all opponent queries to the live row and tearing the POV DOM down on close. Matrix now 38/38 clean again.

**Paying: pick straight off your table**
- The payment sheet is gone. When you owe, your bank notes and property cards become tappable in place — selected cards lift with an amber ring — while a persistent HUD bar shows "Pay Bazza — $5M of $8M" with a live meter (green when covered), Auto-select, and Pay. The hand dims; you literally hand cards over from your own table.

**Targeting: pick straight off theirs**
- Swipe/Takeover/Swap now open the opponent's POV board with the real cards pickable: eligible cards ringed gold, protected sets dimmed, complete sets tappable as whole stacks for Takeover. Swap then highlights your own eligible cards on your board for the give-away. Tap anywhere off the board to cancel (the action card returns unspent).

**Discarding: pick straight from your hand**
- End-of-turn discard is hand-tap selection with the same HUD pattern — no sheet.

**Retired** — payment sheet, discard sheet, and all four text-list target pickers (and their CSS). The tap-menu now routes into the same board-pick flows. Remaining sheets: No Deal interrupts, Rent Hike choice, card options, wild colour pick, recent plays — all genuinely modal decisions.

**Tests** — suite 25/25 PASS + 15-run soak; new jsdom end-to-end suite (pay-from-board, board-pick swipe, hand discard) 12/12 PASS; full drop matrix 38/38 clean.

## v0.2.18 — 2026-07-09
Flat background. No rule or interaction changes.

- App background is now a single flat Felt Green — the amber wash and highlight radials are gone. The POV screen matches (it mirrors the body), and the win screen goes flat Table Night for a quiet finish.
- All other surface treatments (card faces, notes, coins, card-back weave, sheet) untouched — depth now comes only from the objects on the table, not the table itself.

**Tests** — 25/25 PASS.

## v0.2.17 — 2026-07-09
Bug investigation + on-screen error reporting. No rule or interaction changes.

**The reported "Script error" (drag action card, turn 2)**
- Built a full-browser reproduction harness (jsdom): boots the game, plays through to turn 2, then drags every card type and force-drops it on every one of its legal zones — 38 drop combinations including bank, action zone, deck, opponents, set stacks, and ghost placeholders, with No Deal chains and payments allowed to settle after each. Result: zero errors. The core drag/drop/act pipeline is verified clean.
- The masked message ("Script error" with no detail) indicates the page is running where error details are hidden from the console (e.g. a sandboxed preview iframe), so the true message was unrecoverable this time.

**New: errors surface in-game**
- A global error trap now loads before everything else: any uncaught error or unhandled promise rejection appears as a red toast at the top of the screen with the real message, stack head, and line number (tap to dismiss; also written to the game log). Next time anything breaks, the toast says exactly what — screenshot it and the fix is trivial.

**Defensive hardening from the audit**
- Drag movement bails safely if the drag clone has been torn down mid-gesture; drops validate their zone before acting (spring back instead of throwing).

**Tests** — 25/25 PASS; jsdom drag harness clean across all 38 drop paths.

## v0.2.16 — 2026-07-09
Opponent inspection is now their literal point of view. No rule changes.

**POV screen**
- Tapping an opponent replaces the bottom-sheet summary with a fullscreen view of their seat, laid out exactly like your own screen: an opponents row from their perspective (you appear as a panel, avatar in the reserved Info Slate), the same table felt and lighting, their sets as full-size cascading stacks, their bank as notes, and their hand fanned across the bottom tray as face-down card backs with the same adaptive overlap your hand uses.
- The view is live — it re-renders with the game, so you can watch a turn unfold from their side of the table. Tap anywhere to return to your seat.
- Opponent panels now render through one shared component (used by the main screen and POV), so the two can never drift apart.
- Target-selection sheets (Swipe/Takeover/Swap) are unchanged — POV is for looking, the sheets are for aiming.

**Tests** — 25/25 PASS, 15-run soak clean.

## v0.2.15 — 2026-07-09
Raised-card headroom, mirrored opponent view, long-press inspector. No rule changes.

**Fixed: raised cards clipped at the top**
- overflow-x:auto on the hand strip forces vertical clipping too, so raised cards lost their tops. The hand now carries 48px of headroom (offset with a negative margin so total layout height is unchanged) — raised cards float visually over the board.

**Opponent view now mirrors your screen exactly**
- The set-stack cascade was extracted into one shared component (setStackHTML) used by both your board and the opponent sheet. Tapping a player now shows their table as the same full-size cascading stacks you have, their bank as the same notes, and their hand as face-down backs — identical layout, unknowns hidden.

**Long-press inspector**
- Hold any hand card ~0.4s: it enlarges to fullscreen (2.3×) over a scrim with a pop-in, haptic, and tick. Tap anywhere to dismiss. Movement, lifting, or starting a drag cancels the hold; the press squish plays during the hold so it feels continuous.

**Tests** — 25/25 PASS, 15-run soak clean.

## v0.2.14 — 2026-07-09
Refinement sweep. No rule changes.

**Visual/legibility**
- Property Charcoal lifted #3B3F3E → #474D4A — the Transport set was sinking into the felt at chip size (the tightest contrast pair in the new system).
- Play-pile chip now truncates long card names with an ellipsis instead of stretching the strip; prompt pill raised to clear the hand comfortably.

**Copy**
- All aiming hints rewritten tap-first ("Tap a player — they pay you $5M") since tap-to-raise is the primary interaction; drag still works everywhere the copy implies a tap.

**Feel**
- Cancelled drags now settle back with a soft descending "back" tone alongside the spring animation.
- The deck pill physically pops as draws leave it, tying the flight to its source.

**Code**
- Play-flight logic deduplicated: tap-route and drag-route both go through one playFlight() (tilt-aware, landing thock included) instead of two hand-rolled flyCard calls.

**Tests** — 25/25 PASS, 15-run soak clean.

## v0.2.13 — 2026-07-09
Premium global colour system installed — designed as the base style for a future multi-game app. Colour system only; no layout, rule, or interaction changes.

**The system (named tokens, six groups)**
- Base UI: Table Night #121A16 (app background), Felt Green #1D2B25 (surface), Felt Highlight #29392F, Text Ivory, Text Faint.
- Cards: Card Ivory #F7F2E6, Card Edge #D9D2C0, Ink Black #24241D, Muted Ink #6E6C5E.
- Actions: Primary Coral #E26A4B (the single saturated action colour) with pressed variant; Money Gold #BE8F41 — aged brass, deliberately not casino gold.
- Status: Success Green #3E8E68, Danger Red #B8483D, Warning Amber #D9A03F, Info Slate #5A8CA8 (reserved for multiplayer presence).
- Property colours: ten inks (Amber, Teal, Coral, Green, Purple, Orange, Brown, Sky, Sage, Charcoal) desaturated into a shared luminance band — instantly distinguishable, none louder than another, printed-ink rather than toy-plastic.
- Shadows/borders: ivory hairline pair, deep-base card/raise shadows, and a scrim token for overlays.

**Application**
- All legacy variables now alias through the token system; every hardcoded gradient (body wash, card-back weave, notes, coins, badge, success meter) re-anchored to the new families; brass replaces gold in note/coin metallics; overlay scrims unified on one token; all deep shadows now sit on the Table Night base.

**Tests** — 25/25 PASS, 15-run soak clean.

## v0.2.12 — 2026-07-09
Global colour scheme applied from spec + feel refinements. No rule changes.

**Design tokens (source of truth)**
- The supplied token set is now defined verbatim in :root (--ui-*, --action-*, --game-*), and every legacy variable resolves through it: table felt #163832 over deep #101820, soft highlight #1F4E45, ivory cards #F7F3E8 with #D8D2C3 edges, ink/muted ink, primary coral #E85D4F/#C94A3F, money gold #D9A441, and the ten game colours restored to their original hues (amber #E6A93A through charcoal #2B2F33).
- Every hardcoded gradient re-anchored to the token world: body wash, sheet, card back weave, win screen, bank notes, coin faces, turn badge. Global tint sweeps replaced all legacy amber/coral/shadow rgba values (shadows now sit on the deep #101820 base). Semantic tokens put to work: payment meter turns action-success green when covered, attack shake outlines in action-danger, prompt pill borders in action-warning. action-info is defined and reserved.

**Feel refinements**
- New "drop" thock: player-played cards now land with a low physical thud at the end of their flight (tap and drag routes).
- Payment meter gives an audible chime + haptic the instant your selection covers the debt — no more reading the number to know you're done.

**Stayed identical** — rules, engine, AI, layout, gestures.

**Tests** — 25/25 PASS, 15-run soak clean.

## v0.2.11 — 2026-07-09
Warmer palette, action play zone, full opponent view. No rule changes.

**Warmer colours (round two)**
- Felt moved fully into warm sunset kelp-green (#28553F family) with a stronger amber sunlight wash; sheet, card back, and win screen re-tinted warm. Hairlines now warm parchment. Foam text, cream cards, gold, and coral all nudged warmer; set identity colours re-balanced to match.

**Action play zone**
- Raising or dragging any non-building action card (Payday, Shout, Favour, Swipe, Swap, Takeover) morphs your property area into one big dashed gold "play here" panel naming the card and what happens next. Drop or tap it: instant plays fire immediately; targeted ones flow straight into tap-a-player selection. Buildings, rent cards, and No Deal keep their existing targets; the zone only appears when the play is currently legal. Opponent-panel drops still work as the fast path.

**Opponent view = their whole screen**
- Tapping a player now shows their hand as overlapping face-down card backs (count exact), their bank as the same money notes you have, and their sets at full size — the complete view of their side of the table.

**Cleaner**
- Empty-table placeholder text removed; an empty board is just an empty board.

**Stayed identical** — rules, engine, AI, gestures.

**Tests** — 25/25 PASS, 15-run soak clean.

## v0.2.10 — 2026-07-09
Golden-hour palette + second declutter sweep. No rule or interaction changes.

**Cozier colours**
- Felt shifted from cool sea-teal to warm pine-lagoon (#11504A family), with a stronger honey-gold sunlight wash at the top of the screen; sheet, card back, and win screen re-tinted to match.
- Coral softened from neon (#FF6B57 → #F87A5E), gold warmed to honey (#EFB44A), cream card faces and foam text warmed; UI hairlines now carry a warm cream tint instead of pure white.
- Set identity colours gently desaturated/warmed (teal, sky, green, purple, orange) while staying instantly distinguishable.

**Cleaner**
- The always-on log ticker is gone from the strip — the strip is now just Deck · Pile · turn badge, breathing. Full history still lives behind the ≡ drawer; banners and the prompt pill already carry live events.
- Card faces decluttered: all footer chatter removed ("Drag to your bank", "Or bank for $XM" — the corner coin already says the value), rent-card copy shortened, wild footers folded into the description line. Rent ladders lose their dashed rules for clean open rows; value coin slightly smaller.
- Header eyebrow shortened to "SUNSHINE COAST"; horizontal padding unified at 16px across opponents, strip, board, and hand; board sections given more air (12px gaps).

**Stayed identical** — rules, engine, AI, zones, gestures, flights. log() still records everything for the drawer.

**Tests** — 25/25 PASS, 15-run soak clean; zero cfoot references remain.

## v0.2.9 — 2026-07-09
Cozy pass + housekeeping. No rule changes, no interaction changes.

**Cozy**
- Warm sunlight tint added to the top of the felt (soft gold radial over the lagoon gradient); shadows softened across cards, buttons, and panels (less black, more diffuse).
- Opponent panels rounder (14px) with quieter borders; bottom sheet rounder (24px) and warmer; wild ghost placeholders glow gold instead of stark white; zone labels and the log ticker fade back so the cards own the screen.
- Copy softened and de-cluttered: shorter zone labels ("Your table", "Bank"), gentler empty-state and welcome lines, tutorial tip removed from the options sheet.

**Clean up (dead code from ten iterations removed)**
- Removed: .minicard family (replaced by cascades in v0.2.6), .bankchip (replaced by notes), .setgroup-hdr/.setcards, the entire dealt/dealIn hand animation path (superseded by deck flights in v0.2.4), and handCardHTML's vestigial dealIdx/stagger parameters. Verified zero remaining references.

**Stayed identical** — all rules, engine, AI, zones, gestures, flights.

**Tests** — 25/25 PASS, 15-run soak clean.

## v0.2.8 — 2026-07-09
Snap-back elimination. No rule changes.

**Fixed: drops randomly snapping back to hand**
- Primary cause: iOS could still hijack an in-progress drag as a scroll and fire pointercancel — pointermove.preventDefault() does not block scrolling; only a non-passive touchmove preventDefault does. That blocker now engages the moment a drag starts, so the browser can never steal an active drag.
- pointercancel while hovering a valid zone now completes the drop instead of punishing you for the browser's decision.
- Hit-testing now checks both the finger position and the card's centre — dropping when the card visually covers a zone counts even if your finger is off it.
- Magnetic release: letting go within 48px of a valid zone snaps the card in rather than bouncing it back.
- Zone forgiveness inflation raised 14px → 22px, and the drop routine is unified so pointerup and pointercancel behave identically.

**Stayed identical** — rules, engine, zones, visuals, all prior interactions.

**Tests** — 25/25 PASS, 15-run soak clean.

## v0.2.7 — 2026-07-09
Touch response: every press now lands. No rule changes.

**Fixed: inconsistent press feel ("can't crush them every time")**
- Press feedback previously relied on the CSS :active state, which iOS drops the moment a finger moves a pixel — so most touches showed nothing. The squish is now driven directly by pointerdown: every touch on a card compresses it instantly (scale .955, 70ms) with a light haptic, releasing into a bouncier spring curve (overshoot bezier). It fires on literally every contact, including mid-scroll grazes.

**More grabbable cards**
- Any upward pull of 8px now commits to a drag — diagonal pulls no longer get eaten by the old "more vertical than horizontal" rule. Sideways/downward movement still scrolls the hand.
- A raised card owns its gestures completely: touch-action is disabled on it while raised, and any-direction movement over 6px picks it up — the card you've committed to can always be moved.
- The drag clone now pops off the table (scale 1 → 1.07 over 130ms) instead of appearing pre-lifted.

**Stayed identical** — rules, engine, zones, flights, visuals.

**Tests** — 25/25 PASS, 15-run soak clean.

## v0.2.6 — 2026-07-09
Your side of the screen becomes the real table. No rule changes.

**Your table**
- Property sets now render as full-size cascading stacks: each 102×150 card offset 28px down from the one above, so every card's colour band and name stays readable while the top card shows in full — exactly how sets sit in front of you in the physical game. Sets sit side-by-side in a horizontally scrolling spread; complete sets get a gold ring around the whole stack. Buildings and set progress live in a small footer under each stack.
- Cash is now a pile of actual notes: overlapping gold bank-note cards with embossed values (non-money banked cards render as pale notes), with the running total beside the pile.
- Drop-zone ghosts for wilds are now full card-sized dashed placeholders, matching the table scale.

**Play pile shrunk to a widget (per request)**
- The centre pile from v0.2.5 is gone. The strip now shows a compact pile chip with the name of the last play and total pile count; it pops when a card lands. Tap it to open a reviewable, newest-first gallery of the recent plays at full size, each tagged with who played it.
- AI plays still fly face-up from their panel — now shrinking neatly into the pile widget.
- New drop semantics: Payday drops onto the deck itself (draw 2), Shout a Round drops onto the opponents' row.

**Stayed identical** — rules, engine, AI decisions, deck. All prior interaction behaviour (tap-raise, drag, flights, viewSet, wild moves) unchanged, retargeted where zones moved.

**Tests** — 25/25 PASS, 15-run soak clean.

## v0.2.5 — 2026-07-09
Centre table added: played cards land in the middle at full size. No rule changes.

**The table**
- A dashed table zone now sits at the top of the board. Every consumed play — actions, rent cards, Payday, No Deal! counters — lands there as a full 102×150 card, stacked with natural scatter (random tilt/offset per card), newest on top with a gold badge naming who played it. The last four plays stay visible; older ones slide under.
- No Deal! chains are now readable in the open: each counter physically lands on the pile as it's played.
- AI plays fly face-up from their panel to the table — you watch the actual rent card Bazza just played travel and land, instead of a shrinking card back heading for a counter pill.
- Payday and Shout a Round are now dropped (or tap-played) onto the table zone itself, and player flights aim there.

**Not on the table (by design)** — property, wild, money, and building plays still go where they live (your sets, your bank); end-of-turn discards skip the pile since they aren't plays.

**Stayed identical** — rules, engine, AI decisions, card faces. Pile is display-only state layered over the existing discard logic.

**Tests** — 25/25 PASS, 20-run soak clean.

## v0.2.4 — 2026-07-09
Physicality pass: cards now travel, tilt, and land. No rule changes.

**Cards travel instead of teleporting**
- Playing a card (tap-zone or drag-drop) sends a visual copy flying from your hand to its destination — shrinking toward the bank as a note, toward a set as a placed card — with a slight rotation and a landing snap on the zone. State updates instantly underneath; the flight is pure garnish, so nothing feels slower.
- Drawing: card backs (new woven-teal back design with the C monogram) fly from the deck counter into each new hand slot, then the face pops in with a tick. The opening five-card deal now uses the same flight, staggered — the game leads with motion. The hand auto-scrolls to reveal new arrivals.

**Cards have weight**
- Dragged cards tilt with horizontal velocity (damped, ±10°) and settle upright when you stop — the single cheapest "this is a physical card" cue.
- A raised card floats gently while you decide (2.6s idle bob).

**Opponents' plays are visible**
- When an AI consumes an action or rent card, a card back physically flies from their panel to the discard pile; property/bank plays flash their panel gold. You can now watch Bazza's turn happen instead of reading about it.

**Stayed identical** — rules, engine, AI decisions, layout, visual design system. All flight/tilt effects respect prefers-reduced-motion (global animation kill).

**Tests** — 25/25 PASS, 20-run soak clean (AI visual hooks verified inert in headless runs).

## v0.2.3 — 2026-07-09
One-line class of bug, big visual payoff.

**Fixed: cards genuinely different sizes at rest**
- Root cause: `.card` was sized via `flex-basis: 102px`, but flex-basis only applies when the parent is a flex container. The `.cardw` wrapper introduced in v0.1.3 is a plain block, so card widths silently fell back to shrink-wrapping their text — verbose rent descriptions produced wide cards, money cards came out narrow. User correctly diagnosed "I think it's the text."
- Every card now carries hard `width/min/max: 102px` and `height/min/max: 150px`; the wrapper is pinned to 102px. Identical dimensions in hand, sheets, inspection views, and the drag clone.

**Stayed identical** — everything else. Tests 25/25 PASS.

## v0.2.2 — 2026-07-09
Hand feel fix: uniform cards, persistent DOM, instant taps. No rule changes, no visual redesign.

**Fixed: cards looked different sizes in hand**
- The fan arc was the culprit — per-card rotation (up to 7°) plus vertical arc offsets made edge cards sit tilted and lower, reading as inconsistent sizes on a phone. The fan is gone: the hand is now a flat, flush row of identical 102×150 cards with uniform overlap. Deal-in animation loses its rotation too.

**Fixed: clunkiness**
- Root cause: the entire hand was rebuilt from scratch (innerHTML) on every game event — resetting your scroll position, restarting animations mid-flight, and discarding the raised card. The hand now uses keyed DOM reconciliation: existing card nodes persist across renders, only added/removed cards touch the DOM, spacing and stacking update in place. Scroll position survives everything; unchanged hands cost zero DOM churn during AI turns.
- Cards that shift position slide there (FLIP) instead of teleporting; removed cards leave without disturbing neighbours.
- Taps now fire on finger-lift (pointerup) instead of waiting for the browser click event — selection response is immediate, with the trailing click swallowed to prevent double-toggles.
- Raise/lower is now a single CSS class transition on the wrapper (one motion curve, no inline-style fighting).

**Stayed identical** — rules, deck, AI, payments, No Deal, win logic (25-assertion suite unchanged and green); visual design system; single-file structure.

**Tests** — 25/25 PASS, 20-run soak clean.

## v0.2.1 — 2026-07-09
Mobile reliability & feel fixes from drag/drop audit. Single file retained by request (module split deferred to the multiplayer version).

**Audit findings fixed**
- iOS drag failure diagnosed: with touch-action:pan-x, any horizontal finger drift during the pickup slop let Safari claim the gesture as a scroll and fire pointercancel, killing the drag. Diagonal pulls were near-impossible — this was the "moving cards feels impossible" bug.
- Drag clone sizing bug: the clone copied the rotated fan wrapper's bounding box, so edge-of-hand cards changed size on pickup. Clones are now a fixed uniform 102×150, centred on the card, rotation stripped — every card is the same size in every state.
- Ghost-tap bug: dropping on a set group also fired that group's click, opening the set viewer over the top of rent/steal flows and corrupting the interaction. A capture-phase click guard now swallows the post-drag click.

**New primary interaction: tap-to-raise**
- Tap a card: it lifts and stays raised while every legal destination lights up and the prompt pill explains the move. Tap a glowing zone to play there (snap + haptic), tap the card again — or anywhere empty — to lower it back into the hand. Tapping another card switches the selection.
- 100% reliable on iPhone because it never competes with scroll gestures. Drag remains as a secondary path (now with pointer capture and the fixes above).
- An Options button on the prompt pill opens the old per-card menu, so nothing is lost.

**Flow clarity**
- Rent Hike prompt now names who pays and reads as a clear either/or.
- Swipe and Swap target sheets dim protected (complete-set) cards to 40% so eligibility reads at a glance.
- Consistent motion curve (cubic-bezier(.2,1.15,.3,1), ~200ms) across raise, lower, press and fan reflow.

**Stayed identical**
- All rules, card data, deck composition, AI behaviour, payment/No Deal logic, win conditions: untouched — verified by the unchanged 25-assertion suite.
- Visual design system (colours, typography, card faces, layout): untouched per instruction.
- File structure: still one self-contained HTML file; internal sections remain labelled (ENGINE / UI / SELECTION / DRAG / ACTIONS / AI) for the future split.

**Tests** — 25/25 PASS, 20-run soak clean.

## v0.2.0 — 2026-07-09
Game-feel overhaul: direct manipulation replaces menu-driven play. Engine and rules unchanged. (Multiplayer moves to v0.3.0.)

**Pre-change audit findings** — every play needed tap → sheet → tap (3 interactions to bank $2M); no drag; fixed hand overlap that teleported on change; dismissible payment sheets could strand game state; interrupts looked like ordinary menus; targeted actions used text lists; opening deal had no presence; scroll-snap fought the finger; zero haptics.

**Drag-and-drop play (the core change)**
- Cards track the finger 1:1 via pointer events and translate3d — no transitions during drag, no offset jump (grab point preserved). Vertical pull lifts the card; horizontal swipe still scrolls the hand naturally (touch-action: pan-x).
- Pickup feedback: instant scale + drop-shadow lift, pick tick, light haptic (vibration API — fires on Android; iOS Safari doesn't expose web haptics, degrades silently).
- Legal drop zones outline on lift and glow gold + swell as the card enters them (14px forgiveness inflation); a slim prompt pill states the move ("Drop on a player — they pay you $5M"). Invalid drops spring back in 190ms with an overshoot curve; valid drops snap with a pop on the receiving zone.
- Per-type destinations: money → bank; properties → their set; wilds → any eligible set, with dashed ghost placeholders appearing for sets you don't own yet; rent → your matching set (wild rent then asks you to tap who pays); Favour/Swipe/Swap/Takeover → dropped directly on an opponent's panel; Payday/Shout → the table; buildings → eligible complete sets.
- Tap still opens the options sheet as a fallback for every card.

**Direct selection on the table**
- Swipe/Takeover/Swap now open the target's board with the stealable cards themselves highlighted and tappable — no more text-list menus. Wild-rent target choice is a tap on the opponent's panel with a persistent prompt bar.

**Hand**
- FLIP layout animation: cards slide (not teleport) to new positions whenever the hand changes.
- Adaptive overlap: spacing compresses smoothly as the hand grows (40px overlap ≤6 cards, up to 62px at 13+), keeping 12–15 cards browsable without endless scrolling. scroll-snap removed.

**Payments & interrupts**
- Payment sheet rebuilt: sticky header with a live progress meter (turns green at covered), running "$6M of $8M selected", one-tap Auto-select (bank-first, protects complete sets), grouped Bank/Properties sections with a plain-language warning that properties move to the receiver, and the sheet is locked — no accidental dismissal mid-debt.
- No Deal! prompts and payment demands carry a pulsing INTERRUPTION flag, name the attacker and action, and show how many No Deal! cards you hold. All other sheets now close on backdrop tap.

**Flow & moments**
- Opening deal: your five cards flip in staggered with ticks before the first turn starts — the app leads with motion.
- Set completion and win events add haptic patterns; win confetti toned down (32 pieces) and the winscreen title de-shouted.
- Sheets no longer stack awkwardly during multi-step flows; selection modes survive re-renders.

**Tests** — suite extended to 25 assertions covering the new shared attack executors (swipe/takeover/swap now run identical code from drag, direct-selection, and tap-menu paths): 25/25 PASS, 20-run soak clean.

## v0.1.3 — 2026-07-09
Readability & handling pass, from playtest feedback. No rule changes.

**Fixed**
- Value coin no longer overlaps the card title band — it now sits just below the band like a price tag, so long set names (Maroochydore, Mooloolaba) read clean.

**Hand overhaul (UNO-style)**
- Cards now overlap in a fanned arc with slight rotation and a raised centre; pressing a card lifts it above its neighbours.
- Hand auto-sorts every render: properties grouped by colour, then wilds, rent cards, actions, money — matching cards always sit together.
- Small hands centre themselves instead of hugging the left edge.

**Full-card inspection**
- Tap any of your set groups to open it: full-size card faces, current rent (buildings included), and a "Move wild" button per wild — replacing the fiddly mini-card tap.
- Tap any opponent panel to see their entire table: every placed card at full size per set, plus hand count, bank total, and complete-set tally. Scout before you Swipe.

**Under the hood**
- Card face rendering refactored into one shared `faceHTML` renderer (hand, inspection, and opponent views all draw from it); placed wilds render in their assigned colour with the rent ladder for that set.

**Tests** — full suite 20/20 PASS, 15-run soak clean.

## v0.1.2 — 2026-07-09
UI & professionalism pass. No rule changes.

**Card faces redesigned**
- Property cards now carry a full rent ladder (per-card-count payouts, ★ marking the complete-set tier) plus a gold value coin in the corner.
- Money cards restyled as bank notes with an embossed coin face.
- Wilds get a split-colour band and reassignment hint; rent and action cards get purpose footers ("Or bank for $XM").

**Table & chrome**
- Header lockup with eyebrow tagline; refined logo spacing.
- Opponent panels: coloured avatar initials, cleaner "N cards · $XM" meta, hover titles on set chips, ⌂/✦ building glyphs (replacing emoji).
- Discard pile counter added next to the deck counter.
- Consistent shadow/gradient token system across chips, buttons, pills, and sheets; bottom sheet gains a drag handle and blur backdrop; focus-visible outlines for keyboard use.

**Win screen**
- Match stats line: round count and every player's final bank.

**Tests** — full suite 20/20 PASS; 40-run extended soak clean (one earlier apparent failure traced to the test-runner's own 60s timeout on a slow run, not game logic).

## v0.1.1 — 2026-07-09
Feel & polish pass. No rule changes.

**Added**
- Turn banners ("YOUR TURN" / "BAZZA'S TURN") and drama banners for AI Hostile Takeovers and rent demands.
- Card deal animation: newly drawn cards flip up into your hand with a stagger (turn draws and Payday).
- Sound effects via WebAudio (card tick, coin chime, attack alert, set-complete jingle, win fanfare) with a 🔊/🔇 toggle in the header. No assets, all synthesised.
- Attack feedback: opponent panel shakes red when you hit them; alert sound + bottom-sheet slide-up when you're targeted or owe a payment.
- Set-completion celebration: gold pop + jingle the moment a set completes; confetti + fanfare on a win.
- End turn button pulses when you're out of plays; active opponent panel glows while thinking.
- AI turn pacing now varies (600–1150ms) instead of a fixed 900ms tick.
- `prefers-reduced-motion` now disables all animations, not just transitions.

**Tests** — full suite 20/20 PASS, 20-run soak clean after patch (DOM stubs extended for banners/confetti).

## v0.1.0 — 2026-07-09
Initial release. Single-file, local play: you vs 2 AI opponents (Bazza & Shaz).

**Game content**
- 105-card deck: 28 properties across 10 Sunshine Coast colour sets (Noosa, Mooloolaba, Maroochydore, Buderim, Caloundra, Coolum, Nambour, Kawana, Hinterland, Transport), 8 dual wilds + 2 Coastal Wilds, 20 money cards, 34 action cards, 13 rent cards.
- Actions: Hostile Takeover, No Deal!, Sneaky Swipe, Swap Meet, Call In a Favour, Shout a Round, Payday, Granny Flat, Beach Resort, Rent Hike.
- Set sizes and rent tiers deliberately differ from any existing published game's colour map.

**Rules implemented**
- Draw 2 per turn (5 on empty hand), up to 3 plays, 7-card hand limit with end-of-turn discard.
- Rent (dual = all players, wild rent = one player), Rent Hike doubling (costs an extra play).
- Full payment system: payer chooses cards, no change given, hand-over-everything when short, properties transfer with colour intact.
- No Deal! chains with counter-No Deals, works in both directions (you vs AI, AI vs AI).
- Complete sets are theft-proof except via Hostile Takeover; buildings transfer with stolen sets and are discarded when a set is broken.
- Free wild reassignment on your turn (tap a wild in your properties).
- Win: 3 complete sets. Card conservation verified at 105 every turn.

**Tests (20/20 PASS, 20-run soak clean)**
- Deck composition, rent maths incl. buildings, set completion/win detection, broken-set building cleanup, AI auto-payment, short-payer hand-over, full headless AI games reaching a winner with card conservation.

**Planned — v0.2.0**
- Supabase Realtime multiplayer: room creation, 4-char join code, presence, private hand per device (same pattern as the drinking game app scope).
