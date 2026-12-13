/* homesim — the home screen, driven through its own buttons, and the two
   games as they are launched from it.

   A real DOM (jsdom) with the page's scripts in document order and a small
   in-memory Supabase behind it. Pins: the Hub (Play · Review · Profile)
   offers only Deal and Settlers, each with your rating and league; a game
   opens its own world (Play · Leaderboard · Wardrobe · Profile) with a Hub
   button back; every way of playing builds the right launch link; Deal's
   tables ask a guest to sign in and then carry on; leagues are named right;
   the leaderboard, recent games, friends, challenges and room codes; the
   wardrobe shows that game's items and equipping survives the database
   saying no; and a database that has not been updated yet degrades instead
   of lying. Then Settlers: launched
   from home it skips its menu, wears what is equipped, and reports a rated
   result when — and only when — someone is signed in. Then Deal: launched
   from home it hides its own menu and wears the equipped table. */
const { JSDOM, VirtualConsole } = require('jsdom');
const { htmlFor } = require('./_document');
const Pass = require('../shared/pass.js');

let fails = 0, finished = false;
process.on('exit', () => { if (!finished) { console.log('FAIL — homesim never finished: something hung'); process.exitCode = 1; } });
const T = (n, c, d) => { console.log((c ? 'PASS' : 'FAIL') + ' — ' + n + (c || d == null ? '' : '  [' + d + ']')); if (!c) fails++; };
const tick = (ms) => new Promise(r => setTimeout(r, ms || 0));
const NOW = Date.UTC(2026, 11, 10, 2, 0);            /* 10 December 2026, midday in Brisbane */
const SEASON = Pass.seasonOf(NOW);
const ME = '11111111-1111-4111-8111-111111111111', F1 = '22222222-2222-4222-8222-222222222222', F2 = '33333333-3333-4333-8333-333333333333';

/* ---------- an in-memory Supabase ---------- */
function fakeSupabase(db) {
  const session = () => (db.session ? { user: { id: ME, email: 'josh@coastline.game' } } : null);
  function table(name) {
    const q = { _f: [] };
    const run = () => {
      if (db.missing && (name === 'ratings' || name === 'pass_progress')) return { data: null, error: { code: '42P01', message: 'relation "' + name + '" does not exist' } };
      let rows = (db[name] || []).slice();
      q._f.forEach(f => { rows = rows.filter(f); });
      if (q._sort) { const [k, d] = q._sort; rows.sort((a, b) => (a[k] > b[k] ? 1 : a[k] < b[k] ? -1 : 0) * d); }
      if (name === 'profiles' && db.missing) rows = rows.map(r => { const c = Object.assign({}, r); delete c.loadout; return c; });
      return { data: rows, error: null };
    };
    q.select = () => q;
    q.eq = (k, v) => { q._f.push(r => r[k] === v); return q; };
    q.in = (k, vs) => { q._f.push(r => vs.indexOf(r[k]) >= 0); return q; };
    q.or = () => { q._f.push(r => r.a === ME || r.b === ME); return q; };
    q.order = (k, o) => { q._sort = [k, o && o.ascending === false ? -1 : 1]; return q; };
    q.limit = () => q;
    q.contains = (k, vs) => { q._f.push(r => vs.every(v => (r[k] || []).indexOf(v) >= 0)); return q; };
    q.maybeSingle = async () => { const r = run(); return { data: r.data ? r.data[0] || null : null, error: r.error }; };
    q.update = (patch) => ({ eq: async (k, v) => { (db[name] || []).forEach(r => { if (r[k] === v) Object.assign(r, patch); }); return { error: null }; } });
    q.insert = async (row) => { (db[name] = db[name] || []).push(row); return { error: null }; };
    q.then = (res, rej) => Promise.resolve(run()).then(res, rej);
    return q;
  }
  return {
    auth: {
      getSession: async () => ({ data: { session: session() } }),
      signInWithPassword: async ({ email, password }) => {
        if (email === 'josh@coastline.game' && password === 'secret1') { db.session = true; return { data: { user: session().user, session: session() }, error: null }; }
        return { data: {}, error: { message: 'Invalid login credentials' } };
      },
      signOut: async () => { db.session = false; return {}; },
    },
    from: table,
    rpc: async (fn, args) => {
      db.rpcs.push([fn, args]);
      if (fn === 'my_friend_code') return { data: 'K7Q2MX', error: null };
      if (fn === 'set_loadout') {
        if (db.refuseLoadout) return { data: { ok: false, err: 'locked' }, error: null };
        db.profiles.filter(p => p.id === ME)[0].loadout = args.p; return { data: { ok: true }, error: null };
      }
      if (fn === 'remove_friend') { db.friends = db.friends.filter(f => f.b !== args.p_id); return { data: null, error: null }; }
      if (fn === 'add_friend') return { data: { ok: false, err: 'not_found' }, error: null };
      return { data: null, error: null };
    },
    channel: () => { const ch = { on: () => ch, subscribe: (cb) => { if (cb) cb('SUBSCRIBED'); return ch; }, send: () => {} }; return ch; },
    removeChannel: () => {},
  };
}
function freshDb(over) {
  return Object.assign({
    session: false, missing: false, refuseLoadout: false, rpcs: [],
    profiles: [
      { id: ME, name: 'Josh', elo: 1240, games: 31, wins: 17, loadout: {} },
      { id: F1, name: 'Sam', elo: 1180, games: 9, wins: 4, loadout: { avatar: SEASON + ':10' } },
      { id: F2, name: 'Kat', elo: 1090, games: 3, wins: 1, loadout: {} },
      { id: Pass.BOTS.bazza.id, name: 'Bazza', elo: 1100, games: 0, wins: 0, loadout: {} },
    ],
    friends: [{ a: ME, b: F1 }, { a: ME, b: F2 }],
    ratings: [
      { user_id: ME, game: 'deal', elo: 1240, games: 31, wins: 17, fixed: false },
      { user_id: ME, game: 'settlers', elo: 1105, games: 14, wins: 6, fixed: false },
      { user_id: F1, game: 'settlers', elo: 1166, games: 5, wins: 2, fixed: false },
      { user_id: F1, game: 'deal', elo: 1180, games: 9, wins: 4, fixed: false },
      { user_id: Pass.BOTS.bazza.id, game: 'deal', elo: 1100, games: 0, wins: 0, fixed: true },
    ],
    pass_progress: [{ user_id: ME, season: SEASON, xp: 1260 }],
    matches: [{ played_at: '2026-12-09T08:00:00Z', player_ids: [ME, F1], player_names: ['Josh', 'Sam'], winner: ME, game: 'deal', rounds: 40 }],
  }, over || {});
}

function boot(page, url, db, store) {
  const errors = [];
  const vcon = new VirtualConsole();
  vcon.on('jsdomError', e => { if (!/Not implemented/.test(String(e && e.message))) errors.push(String(e && e.message)); });
  const dom = new JSDOM(htmlFor(page), {
    url, runScripts: 'dangerously', pretendToBeVisual: false, virtualConsole: vcon,
    beforeParse(w) {
      const RealDate = w.Date;
      w.Date.now = () => NOW;
      Object.keys(store || {}).forEach(k => w.localStorage.setItem(k, typeof store[k] === 'string' ? store[k] : JSON.stringify(store[k])));
      w.supabase = { createClient: () => fakeSupabase(db) };
      w.performance.now = () => w.__clock || 1000;
      w.requestAnimationFrame = () => 0;
      w.HTMLCanvasElement.prototype.getContext = () => null;
      w.matchMedia = () => ({ matches: false, addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {} });
      w.navigator.vibrate = () => true;
      w.Element.prototype.scrollIntoView = function () {};
      w.addEventListener('error', e => errors.push(String(e.message || e.error)));
    },
  });
  return { w: dom.window, errors };
}
const click = (w, el) => el.dispatchEvent(new w.MouseEvent('click', { bubbles: true }));
const type = (w, el, v) => { el.value = v; el.dispatchEvent(new w.Event('input', { bubbles: true })); };
const text = el => (el ? el.textContent.replace(/\s+/g, ' ').trim() : '');

(async () => {
  /* ================= leagues ================= */
  {
    const { w } = boot('home', 'https://infinite-table.test/home/', freshDb());
    await tick(20);
    const L = e => w.eval('league(' + e + ')');
    T('leagues: Bronze V at 0, Silver at 500, Gold III at 1240, Platinum I at 1999, Diamond from 2000',
      L(0).full === 'Bronze V' && L(499).full === 'Bronze I' && L(500).full === 'Silver V' && L(1240).full === 'Gold III' && L(1240).toNext === 60 &&
      L(1240).next === 'Gold II' && L(1499).next === 'Platinum V' && L(1999).full === 'Platinum I' && L(1999).next === 'Diamond' && L(2000).full === 'Diamond' && L(2600).next === null);
  }

  /* ================= 5-second games are the default ================= */
  {
    const { w } = boot('home', 'https://infinite-table.test/home/?game=settlers', freshDb(), { it_home: { game: 'settlers', bots: 3, interval: 30000, custom: 45 } });
    const went = []; w.__went = went; w.eval('NAV = function (u) { window.__went.push(u); }');
    await tick(20);
    w.eval("openWorldSheet('bots')");
    const sel = w.document.querySelector('.pickroll.on');
    w.document.getElementById('sheetstart').dispatchEvent(new w.MouseEvent('click', { bubbles: true }));
    T('a 30s clock saved before 5-second games does not come back: Play Bots starts on 5s', sel && sel.dataset.v === '5000' && went[0] === '../settlers/?bots=3&interval=5000&from=home', went[0]);
  }
  {
    const { w } = boot('settlers', 'https://infinite-table.test/settlers/?bots=3&interval=5000&seat=kez,nat_j,brett_w&from=home', freshDb(), { it_settlers: { bots: 2, interval: 30000 } });
    await tick(30);
    T('Settlers keeps the 5s clock it was launched with, whatever its own menu saved', w.eval('G.interval') === 5000 && w.eval('SETTINGS.interval') === 5000);
    w.eval('G.over = true; G.winner = 0;');
    w.eval("startBot(SETTINGS.bots, SETTINGS.interval, SETTINGS.keys)");
    T('Play Again keeps the 5s clock and the same table', w.eval('G.interval') === 5000 && w.eval('NAMES.slice(1).join()') === 'kez,nat.j,brett_w');
    const d = [];
    w.eval('G.phase = "setup"');
    for (let i = 0; i < 40; i++) d.push(w.eval('botDelay()'));
    T('the draft moves: every bot picks within about half a second', Math.max.apply(null, d) <= 550 && /G\.phase === 'setup' \? botDelay\(\) :/.test(w.document.documentElement.innerHTML));
  }

  /* ================= Simulate ================= */
  {
    const db = freshDb({ session: true });
    const { w, errors } = boot('home', 'https://infinite-table.test/home/?game=settlers', db);
    const $ = s => w.document.querySelector(s);
    const went = []; w.__went = went; w.eval('NAV = function (u) { window.__went.push(u); }');
    await tick(80);
    click(w, $('[data-act="sim"]'));
    T('Simulate opens the real Settlers table from your rating', went[0] === '../settlers/?sim=1&simr=1105&from=home', went[0]);
    click(w, $('[data-act="hub"]')); click(w, $('.gcard.deal'));
    T('Deal has no Simulate', !$('[data-act="sim"]') && errors.length === 0, errors.join(' | '));
  }
  {
    const db = freshDb({ session: true });
    const { w, errors } = boot('settlers', 'https://infinite-table.test/settlers/?sim=1&simr=1105&from=home', db, { it_name: 'Josh' });
    await tick(40);
    const ev = c => w.eval(c), $ = id => w.document.getElementById(id);
    const seats = ev('[1105].concat(SETTINGS.keys.map(k => Pass.BOTS[k].rating.settlers))');
    T('one simulated game plays to the end on the real table, against a quick-match table', ev('G.over') && ev('SETTINGS.keys.length') === 3 && ev('G.interval') === 5000 &&
      seats.slice(1).every(r => Math.abs(r - 1105) <= 450));
    T('and ends on the real victory screen: the standings, what everyone collected, the dice', !$('victory').classList.contains('hidden') && /Collected/.test($('vcard').textContent) && /Rolls/.test($('vcard').textContent));
    const want = ev('Pass.eloResult(' + JSON.stringify(seats.map((e, i) => ({ elo: e, fixed: i > 0 }))) + ', G.winner)[0]');
    T('the rating line moves the way the database would, and says Simulated', ev('RESULT.before') === 1105 && ev('RESULT.after') === want && /Simulated/.test($('vrated').textContent) &&
      !$('vrated').classList.contains('hidden'), $('vrated').textContent);
    T('nothing is sent: a simulated game is practice', db.rpcs.filter(r => r[0] === 'record_result').length === 0);
    T('the button says Simulate Again', $('vagain').textContent === 'Simulate Again');
    $('vagain').dispatchEvent(new w.MouseEvent('click', { bubbles: true }));
    await tick(20);
    T('Simulate Again plays the next game from the new number', ev('G.over') && ev('RESULT.before') === want && db.rpcs.filter(r => r[0] === 'record_result').length === 0 && errors.length === 0, errors.join(' | '));
  }

  /* ================= a guest ================= */
  {
    const db = freshDb();
    const { w, errors } = boot('home', 'https://infinite-table.test/home/', db);
    const $ = s => w.document.querySelector(s), $$ = s => Array.from(w.document.querySelectorAll(s));
    const went = []; w.eval('NAV = function (u) { window.__went.push(u); }'); w.__went = went;
    await tick(30);
    T('the Hub boots for a guest with no errors', errors.length === 0 && !!$('#me'), errors.join(' | '));
    T('the Hub has three tabs: Play, Review, Profile', $$('#tabs button').map(text).join() === 'Play,Review,Profile' && $('#tabs button.on').dataset.tab === 'play');
    T('it offers exactly two games: Settlers and Deal', $$('.gcard').length === 2 && $$('.gcard .gn').map(text).join('|') === 'Settlers|Deal');
    T('no other game is linked from anywhere on it', !/pool|duel|lastcard|headlands|mafia|penalty/i.test($('#view').innerHTML + $('#tabs').innerHTML));
    T('each game wears its art: the island and the card fan', !!$('.gcard.settlers svg.hexart') && $$('.gcard.deal .fcard').length === 4);
    T('a guest sees no ratings, no pass and no friends — and a way to sign in', $$('.rt').length === 0 && !$('.passbar') && !/Friends/.test(text($('#wrap'))) && !!$('[data-act="signin"]'));
    w.tab('review');
    T('Review says what is coming rather than showing an empty screen', /Coming next/.test(text($('.soon'))));
    w.tab('play');

    /* Settlers' world */
    click(w, $('.gcard.settlers'));
    T('tapping a game opens its world: its own tabs, its title and a Hub button', $$('#tabs button').map(text).join() === 'Play,Leaderboard,Wardrobe,Profile' &&
      text($('.whero h1')) === 'Settlers' && !!$('.whero [data-act="hub"]') && w.document.body.classList.contains('w-settlers'));
    T('a guest’s rating card says unrated and offers sign-in', /Unrated/.test(text($('.rcard'))) && !!$('.rcard [data-act="signin"]'));
    click(w, $('[data-sheet="bots"]'));
    T('Play Bots shows the table with each bot’s rating beside its name', $$('#sheet .row .n1').slice(1).map(text).join('|') === 'Bazza2000|Shazza1990' && text($('#sheet .lbl .pill')) === 'Unrated');
    click(w, $('.pickbots[data-v="3"]'));
    T('three bots seats Davo too', $$('#sheet .row .n1').map(text).join('|').endsWith('Davo1980'));
    click(w, $('#sheetstart'));
    T('Start launches Settlers with the choices made here', went[0] === '../settlers/?bots=3&interval=5000&from=home' && !$('#sheetwrap').classList.contains('show'), went[0]);
    click(w, $('[data-sheet="bots"]'));
    click(w, $('.pickroll[data-v="custom"]'));
    type(w, $('#customin'), '3');
    const tooFast = $('#sheetstart').classList.contains('off') && $('#customin').classList.contains('bad');
    type(w, $('#customin'), '45');
    click(w, $('#sheetstart'));
    T('a custom roll clock is carried through, and a bad one can’t start', tooFast && went[1] === '../settlers/?bots=3&interval=45000&from=home', went[1]);
    T('the lobby remembers your choices', JSON.parse(w.localStorage.getItem('it_home')).bots === 3 && JSON.parse(w.localStorage.getItem('it_home')).custom === 45);
    const qm = w.eval('H.match.slice()'), qmr = qm.map(k => Pass.BOTS[k].rating.settlers);
    T('Quick Match names the three bots it matched, near your rating (a guest counts as 1000)', qm.length === 3 && new Set(qm).size === 3 &&
      qmr.every(r => Math.abs(r - 1000) <= 250) && text($('#startbtn')).indexOf('Unrated · 5s rolls · vs ' + qm.map(k => Pass.BOTS[k].name + ' ' + Pass.BOTS[k].rating.settlers).join(', ')) >= 0, text($('#startbtn')));
    click(w, $('#startbtn'));
    T('Quick Match seats exactly those bots, always on 5-second rolls (the rated clock)', went[2] === '../settlers/?bots=3&interval=5000&seat=' + qm.join(',') + '&from=home', went[2]);
    click(w, $('[data-sheet="friend"]'));
    T('Settlers with friends says Coming Soon rather than pretending', /Coming Soon/.test(text($('#sheet .soon'))) && !$('#sheetstart'));
    click(w, $('#sheetwrap'));

    /* back to the Hub, into Deal: rated, so a guest is asked to sign in and then carries on */
    click(w, $('.whero [data-act="hub"]'));
    T('the Hub button goes back to the Hub', $$('#tabs button').map(text).join() === 'Play,Review,Profile' && $$('.gcard').length === 2);
    click(w, $('.gcard.deal'));
    click(w, $('[data-sheet="bots"]'));
    T('Deal’s table seats Bazza and Shazza at their ratings', $$('#sheet .row .n1').slice(1).map(text).join('|') === 'Bazza1100|Shazza1100');
    click(w, $('#sheetwrap'));
    const before = went.length;
    click(w, $('#startbtn'));
    T('Quick Match in Deal as a guest opens sign-in instead of the table', went.length === before && $('#sheetwrap').classList.contains('show') && !!$('#acctuser'));
    $('#acctuser').value = 'josh'; $('#acctpass').value = 'wrong';
    click(w, $('[data-act="dosignin"]')); await tick(30);
    T('a wrong password says so and keeps what you typed', /wrong username or password/i.test(text($('#sheet .err'))) && $('#acctuser').value === 'josh' && went.length === before);
    $('#acctpass').value = 'secret1';
    click(w, $('[data-act="dosignin"]')); await tick(60);
    T('signing in carries on to the table you asked for', went[before] === '../coastline/?solo=1&table=2&from=home' && !$('#sheetwrap').classList.contains('show'), went[before]);
    T('no page errors as a guest', errors.length === 0, errors.join(' | '));
  }

  /* ================= signed in ================= */
  {
    const db = freshDb({ session: true });
    const { w, errors } = boot('home', 'https://infinite-table.test/home/', db, { it_room: { code: '7KQ2', ts: NOW } });
    const $ = s => w.document.querySelector(s), $$ = s => Array.from(w.document.querySelectorAll(s));
    const went = []; w.__went = went; w.eval('NAV = function (u) { window.__went.push(u); }');
    await tick(80);
    T('signed in: your name, and the month’s pass with its tier', text($('#me .nm')) === 'Josh' && text($('.passbar')) === 'December Pass · Tier 12' && $('.passbar .bar i').style.width === '60%', text($('#me')));
    T('your rating and league sit with each game', text($('.gcard.settlers .gn')) === 'Settlers1105' && text($('.gcard.deal .gn')) === 'Deal1240' &&
      text($('.gcard.settlers .gem')) === 'Gold IV' && text($('.gcard.deal .gem')) === 'Gold III');
    T('Jump Back In lists a table you can walk back to', /Deal · Room 7KQ2/.test(text($('#wrap'))) && $('[data-act="nav"]').dataset.url === '../coastline/?join=7KQ2&table=2&from=home');

    /* Deal's world */
    click(w, $('.gcard.deal'));
    T('the rating card: your number, your league and how far to the next', text($('.rcard .rnum')) === '1240' && text($('.rcard .gem')) === 'Gold III' && text($('.rcard .rsub')) === '60 to Gold II');
    T('Ranked is locked until Diamond, and says so', /Ranked · locked/.test(text($('.ranked'))) && /Unlocks at Diamond \(2000\)/.test(text($('.ranked'))));
    T('Quick Match in Deal is rated against Bazza and Shazza', /Rated · you vs Bazza and Shazza/.test(text($('#startbtn'))));
    click(w, $('[data-sheet="friend"]'));
    T('Play A Friend lists friends with their Deal rating to challenge', $$('#sheet .row .n1').map(text).join('|') === 'Sam1180|Kat1000');
    click(w, $('#sheet [data-act="host"]'));
    click(w, $('[data-sheet="friend"]'));
    type(w, $('#joinin'), 'ab'); click(w, $('[data-act="join"]'));
    const n = went.length;
    type(w, $('#joinin'), 'abcd'); click(w, $('[data-act="join"]'));
    T('Host A Room and Join both go straight to the table', went[0] === '../coastline/?host=1&table=2&from=home' && n === 1 && went[1] === '../coastline/?join=ABCD&table=2&from=home', went.join(' '));
    click(w, $('[data-sheet="friend"]'));
    click(w, $$('#sheet [data-act="challenge"]')[0]);
    T('Challenge asks which game, and Settlers is honest about not being ready', /Challenge Sam/.test(text($('#sheet h3'))) && !!$('#sheet .btn.off'));
    click(w, $('[data-act="challengedeal"]'));
    T('challenging to Deal hosts a room and invites them', went[2] === '../coastline/?invite=' + F1 + '&table=2&from=home', went[2]);

    w.tab('board'); await tick(40);
    T('the leaderboard ranks everyone best first, you highlighted, bots labelled as bots', $$('.row.lb').map(r => text(r.querySelector('.n1'))).join('|') === 'Josh (you)|Sam|BazzaBot' &&
      !!$('.row.lb.you') && $$('.row.lb .elo').map(text).join() === '1240,1180,1100' && $$('.row.lb.bot').length === 1 && !!$('.row.lb.bot .bottag'));
    click(w, $('.boardtab[data-v="friends"]'));
    T('Friends shows you and your friends by rating', $$('.row.lb').map(r => text(r.querySelector('.n1'))).join('|') === 'Josh (you)|Sam|Kat');
    w.tab('me'); await tick(40);
    T('your Deal profile: rating, league, record and recent games', text($('.bigrate .rnum')) === '1240' && text($('.bigrate .gem')) === 'Gold III' &&
      $$('.statgrid b').map(text).join() === '31,17,14,55%' && $$('.res.w').length === 1 && /vs Sam/.test(text($('#wrap'))));
    w.tab('wardrobe');
    const slots = $$('.tile').map(t => w.eval('Pass.item(' + JSON.stringify(t.dataset.id) + ').slot'));
    T('Deal’s wardrobe holds Deal’s tables and card backs plus your look, and nothing from Settlers', slots.length > 0 && slots.indexOf('d_felt') >= 0 && slots.indexOf('d_back') >= 0 &&
      slots.every(sl => ['d_felt', 'd_back', 'avatar', 'frame', 'banner', 'title'].indexOf(sl) >= 0));
    T('and says nothing in it is random', /Nothing is random, ever/.test(text($('.passhead'))));

    /* equipping, in Settlers' wardrobe */
    click(w, $('[data-act="hub"]'));
    click(w, $('.gcard.settlers')); w.tab('wardrobe');
    const tile = id => $('.tile[data-id="' + SEASON + ':' + id + '"]');
    click(w, tile(5)); await tick(20);
    T('tapping an unlocked item equips it: on screen, on this device, in the database',
      tile(5).classList.contains('worn') && JSON.parse(w.localStorage.getItem('it_loadout')).s_color === SEASON + ':5' &&
      db.profiles[0].loadout.s_color === SEASON + ':5');
    click(w, tile(1)); await tick(20);
    T('equipping an avatar changes the one you wear', db.profiles[0].loadout.avatar === SEASON + ':1' && (w.tab('play'), /<svg/.test($('.rcard .av').innerHTML)));
    w.tab('wardrobe');
    click(w, tile(5)); await tick(20);
    T('tapping it again takes it off', !tile(5).classList.contains('worn') && db.profiles[0].loadout.s_color === undefined && db.profiles[0].loadout.avatar === SEASON + ':1');
    const calls = db.rpcs.filter(r => r[0] === 'set_loadout').length;
    click(w, tile(20)); await tick(20);
    T('a locked item can’t be equipped and nothing is sent', !tile(20).classList.contains('worn') && db.rpcs.filter(r => r[0] === 'set_loadout').length === calls && /Unlocks At Tier 20/.test(text($('#toasts'))));
    db.refuseLoadout = true;
    click(w, tile(8)); await tick(30);
    T('if the database refuses, the screen goes back to the truth', !tile(8).classList.contains('worn') && JSON.parse(w.localStorage.getItem('it_loadout')).s_robber === undefined && /Could Not Save/.test(text($('#toasts'))));
    db.refuseLoadout = false;

    /* the Hub's profile */
    click(w, $('[data-act="hub"]')); w.tab('profile');
    T('Profile lists a rating, league and record per game', $$('.stat').map(text).join('|') === 'Settlers1105Gold IV6 W · 8 L|Deal1240Gold III17 W · 14 L', $$('.stat').map(text).join('|'));
    T('Profile shows your friend code and everyone with a Challenge button', text($('.codebox b')) === 'K7Q2MX' && $$('[data-act="challenge"]').length === 2 && !!$('#friendcode'));
    const pslots = $$('.tile').map(t => w.eval('Pass.item(' + JSON.stringify(t.dataset.id) + ').slot'));
    T('the Hub’s pass holds what follows you everywhere: avatar, frame, banner, title', pslots.length > 0 && pslots.every(sl => ['avatar', 'frame', 'banner', 'title'].indexOf(sl) >= 0));
    click(w, $$('[data-act="unfriend"]')[1]); await tick(40);
    T('removing a friend removes them', $$('[data-act="challenge"]').length === 1 && db.rpcs.some(r => r[0] === 'remove_friend' && r[1].p_id === F2));
    click(w, $('[data-act="signout"]')); await tick(60);
    T('signing out clears what this device was wearing', w.localStorage.getItem('it_loadout') === '{}' && !!$('[data-act="signin"]') && $$('.rt').length === 0);
    T('no page errors signed in', errors.length === 0, errors.join(' | '));
  }

  /* ================= the database has not been updated yet ================= */
  {
    const db = freshDb({ session: true, missing: true });
    const { w, errors } = boot('home', 'https://infinite-table.test/home/?game=deal', db);
    const $ = s => w.document.querySelector(s);
    await tick(80);
    T('Deal’s way back lands in Deal’s world; before home.sql the rating still shows, from where Deal keeps it',
      text($('.whero h1')) === 'Deal' && text($('.rcard .rnum')) === '1240');
    T('and the pass stays out of sight rather than showing a made-up zero', (w.tab('wardrobe'), !$('.tile')) && (w.hub(), w.tab('profile'), !$('.tile') && !$('.passbar')) && errors.length === 0, errors.join(' | '));
  }

  /* ================= Settlers, launched from home ================= */
  const wearing = { s_color: SEASON + ':5', s_dice: SEASON + ':19', s_island: SEASON + ':30', s_robber: SEASON + ':8' };
  async function settlers(db, store, url) {
    const b = boot('settlers', url || 'https://infinite-table.test/settlers/?bots=3&interval=45000&from=home', db, store);
    await tick(30);
    return b;
  }
  function playOut(w) {
    w.eval('var __n = 0; while (!G.over && __n++ < 400000) { GAMEMS += 250; tickLogic(); var __m = Settlers.botMove(G, 0, "builder"); if (__m && !G.over) sendMove(__m); }');
    for (let i = 0; i < 80; i++) { w.__clock = (w.__clock || 1000) + 100; w.frame(w.__clock); }
  }
  {
    const db = freshDb({ session: true });
    const { w, errors } = await settlers(db, { it_loadout: wearing, it_name: 'Josh' });
    const $ = id => w.document.getElementById(id), ev = c => w.eval(c);
    T('from home, Settlers skips its menu and deals the table that was chosen',
      ev('!!G') && ev('G.players.length') === 4 && ev('G.interval') === 45000 && $('menu').classList.contains('hidden') && !$('hud').classList.contains('hidden'));
    T('the bots sit strongest first, as the lobby showed', ev('KINDS.slice(1).join()') === 'builder,trader,expander' && ev('NAMES.join()') === 'Josh,Bazza,Shazza,Davo');
    T('you wear your colour, dice, island and robber', ev('PCOL[0]') === '#18B3A4' && ev('SKIN.dice.a.pip') === '#5CF2C8' && ev('TERR.timber.fill') === '#2FA36B' &&
      ev('SKIN.ocean[0]') === '#3FD3D8' && ev('SKIN.robber') === 'gull' && ev('PCOL[1]') === '#2F6FE0');
    playOut(w);
    await tick(30);
    const rec = db.rpcs.filter(r => r[0] === 'record_result');
    const bots = ['bazza', 'shazza', 'davo'].map(k => Pass.BOTS[k].id);
    T('a finished game is reported once: Settlers, you and the three bots, the winner, the rolls',
      rec.length === 1 && rec[0][1].p_game === 'settlers' && rec[0][1].p_players.join() === [ME].concat(bots).join() &&
      rec[0][1].p_winner === [ME].concat(bots)[ev('G.winner')] && rec[0][1].p_rounds === ev('G.rollN'), JSON.stringify(rec));
    T('the victory screen offers Home, not the old menu', !$('victory').classList.contains('hidden') && $('vmenu').textContent === 'Home' && $('vagain').textContent === 'Play Again');
    ev('RESULT = { ok: true, before: 1105, after: 1167, delta: 62, xp: 30, bonus: 60 }; drawRated();');
    T('and shows what the database said changed: the rating and the XP', /Rating\s*1167\s*\+62\s*\+90 XP/.test($('vrated').textContent) && !$('vrated').classList.contains('hidden'), $('vrated').textContent);
    ev('RESULT = { ok: true, before: 1105, after: 1095, delta: -10, xp: 15, bonus: 0 }; drawRated();');
    T('a loss reads as a loss', /1095\s*−10\s*\+15 XP/.test($('vrated').textContent) && !!w.document.querySelector('#vrated i.down'));
    T('no page errors in Settlers from home', errors.length === 0, errors.join(' | '));
  }
  {
    const db = freshDb({ session: true });
    const { w, errors } = await settlers(db, { it_name: 'Josh' }, 'https://infinite-table.test/settlers/?bots=3&interval=30000&seat=kez,nat_j,brett_w&from=home');
    const ev = c => w.eval(c);
    T('a quick match seats the matched bots by name, personality and skill', ev('NAMES.join()') === 'Josh,kez,nat.j,brett_w' &&
      ev('KINDS.slice(1).join()') === [Pass.BOTS.kez.kind, Pass.BOTS.nat_j.kind, Pass.BOTS.brett_w.kind].join() &&
      ev('SKILLS.slice(1).join()') === [Pass.BOTS.kez.skill, Pass.BOTS.nat_j.skill, Pass.BOTS.brett_w.skill].join());
    playOut(w);
    await tick(30);
    const rec = db.rpcs.filter(r => r[0] === 'record_result');
    const ids = [ME, Pass.BOTS.kez.id, Pass.BOTS.nat_j.id, Pass.BOTS.brett_w.id];
    T('and reports the game against their own accounts, so the rating moves against their ratings', rec.length === 1 && rec[0][1].p_players.join() === ids.join() && errors.length === 0, JSON.stringify(rec) + errors.join(' | '));
    const bad = await settlers(freshDb(), {}, 'https://infinite-table.test/settlers/?bots=3&interval=30000&seat=kez,nobody,kez&from=home');
    T('a seat list that names no real bot, or one twice, falls back to the graded three', bad.w.eval('NAMES.slice(1).join()') === 'Bazza,Shazza,Davo');
  }
  {
    const db = freshDb({ session: false });
    const { w, errors } = await settlers(db, {});
    playOut(w);
    await tick(30);
    T('a guest’s game is unrated: nothing is sent, nothing is claimed', db.rpcs.filter(r => r[0] === 'record_result').length === 0 && w.document.getElementById('vrated').classList.contains('hidden') &&
      w.eval('PCOL[0]') === '#E2483D' && w.eval('SKIN.robber') === 'pawn' && errors.length === 0, errors.join(' | '));
  }
  {
    const { w } = await settlers(freshDb(), {}, 'https://infinite-table.test/settlers/');
    T('opened directly, Settlers still shows its own menu (until the home screen takes over the front door)', w.eval('G === null') && !w.document.getElementById('menu').classList.contains('hidden'));
    const bad = await settlers(freshDb(), {}, 'https://infinite-table.test/settlers/?bots=9&interval=1&from=home');
    T('a nonsense launch link starts nothing', bad.w.eval('G === null'));
  }

  /* ================= Deal, launched from home ================= */
  {
    const fs = require('fs'), path = require('path');
    const src = fs.readFileSync(path.join(__dirname, '..', 'coastline', 'index.html'), 'utf8');
    T('Deal is called Deal', /<title>Deal — Infinite Table<\/title>/.test(src) && !/>M <span class="wave">DEAL/.test(src) && /title:'Deal'/.test(src));
    T('from home, Deal hides its own menu and keeps only the table', /classList\.add\('fromhome'\)/.test(src) &&
      /\.fromhome #homemain > \.homebtn:not\(#homeprimary\):not\(#rejoinbtn\), \.fromhome #onlinepanel, \.fromhome #profmini\{display:none!important\}/.test(src));
    T('and its way back is the home screen', /bl\.href = '\.\.\/home\/\?game=deal'/.test(src));
    T('Deal wears the equipped table and card back', /Pass\.equipped\('d_felt'\)/.test(src) && /setProperty\('--felt-green', felt\.felt\)/.test(src) && /\.cardback\{background:' \+ back\.css/.test(src) &&
      /shared\/pass\.js/.test(src));
    T('Deal still takes the launch links the lobby sends', ["q.get('solo')", "q.get('host')", "qp.get('join')", "qp.get('invite')"].every(s => src.indexOf(s) >= 0));
  }

  finished = true;
  console.log(fails === 0 ? 'HOMESIM: ALL PASS' : 'HOMESIM FAILURES: ' + fails);
  process.exit(fails ? 1 : 0);
})().catch(e => { console.log('FAIL — homesim threw: ' + (e && e.stack || e)); process.exit(1); });
