/* dealladder — grades Deal's bot ladder by letting the bots play each other.
   Same shape as tools/botladder.js (Settlers): every rung is a skill on the
   ONE Deal brain (coastline/index.html, botSkill/aiStepWeak); thousands of
   seeded three-seat games are played headless, the real page code running in
   a sandbox on a virtual clock, and the results are fitted to Elo (the winner
   beats each loser), anchored so the full brain (skill 1) is 2000.

   Usage: node tools/dealladder.js [games=3000] [seed=1] [mc=1]  → prints JSON rungs
     mc=0 turns the Monte Carlo search off for every seat (fast smoke runs).

   Also a library: tests/dealbotsim.js uses makeTable/playGame. */
const vm = require('vm');
const fs = require('fs');
const path = require('path');
const { sourceFor, BRIDGE } = require('../tests/_document');

/* 30 rungs, spaced from a first measured run so each step is ~60 Elo:
   the bottom of the curve is steeper, so the steps there are finer */
const SKILLS = [1, 0.88, 0.76, 0.64, 0.52, 0.4, 0.28, 0.16, 0.04, -0.07, -0.17, -0.27, -0.38, -0.48, -0.58,
  -0.69, -0.79, -0.89, -1, -1.07, -1.14, -1.21, -1.28, -1.35, -1.42, -1.49, -1.56, -1.63, -1.7, -1.77];

function mulberry(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

let CODE = null;
/* one sandboxed copy of the real page, with a seedable Math.random and a
   virtual clock: setTimeout queues, the driver pops in time order */
function makeTable() {
  if (!CODE) CODE = sourceFor('mdeal', BRIDGE + '\n;globalThis.__D = { aiStep, endTurn, finishEnd, startTurn, newGame, checkAllWin, brainCandidates, loadValueNet, setMC(v){ MC_ON = v; }, get MC(){ return MC; }, set AI_REACT_MS(v){ AI_REACT_MS = v; } };');
  const el = () => new Proxy({ classList: { add() {}, remove() {}, toggle() {}, contains() { return false; } }, style: {} }, {
    get(t, k) { if (k in t) return t[k]; return () => {}; },
    set() { return true; }
  });
  const clock = { now: 0, q: [], seq: 0 };
  const M = Object.create(Math);
  M.random = Math.random;
  const sandbox = {
    console: { log() {}, warn() {}, error() {}, info() {} },
    Math: M, JSON, Object, Array, Set, Map, Number, String, Boolean, Promise, isNaN, isFinite,
    parseInt, parseFloat, RegExp, Error, TypeError, Proxy, Symbol, Infinity, NaN,
    Date: { now: () => clock.now },
    performance: { now: () => clock.now },
    document: { querySelector: () => el(), querySelectorAll: () => [], createElement: () => el(),
      getElementById: () => el(), addEventListener: () => {}, body: { appendChild() {} },
      head: { appendChild() {} }, documentElement: el() },
    addEventListener: () => {}, removeEventListener: () => {},
    location: { reload() {}, search: '', origin: '', pathname: '', href: '' },
    setTimeout: (fn, ms) => { clock.q.push({ at: clock.now + Math.max(0, +ms || 0), seq: clock.seq++, fn }); return clock.seq; },
    clearTimeout: () => {}, setInterval: () => 0, clearInterval: () => {},
    requestAnimationFrame: () => 0, cancelAnimationFrame: () => {},
    navigator: {}, URLSearchParams,
    localStorage: { getItem() { return null; }, setItem() {}, removeItem() {} },
  };
  sandbox.window = sandbox; sandbox.globalThis = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(CODE, sandbox, { filename: 'coastline.js' });
  const D = sandbox.__D;
  try { D.loadValueNet(JSON.parse(fs.readFileSync(path.join(__dirname, '../coastline/value-net.json'), 'utf8'))); } catch (e) {}
  D.AI_REACT_MS = 0;
  return { sandbox, D, B: sandbox.__B, M, clock };
}

/* one game: skills[i] is seat i's skill (all seats are bots). Returns the
   winning seat, or -1 if it ran out of turns. `onStep` (optional) sees every
   bot decision before it runs — the test uses it to audit legality. */
function playGame(t, skills, seed, opts) {
  opts = opts || {};
  t.M.random = mulberry(seed);
  if (opts.onSeeded) opts.onSeeded();
  /* the clock only moves forward: finishEnd's double-advance guard reads it */
  t.clock.q.length = 0; t.clock.now += 3600e3;
  t.D.setMC(opts.mc !== false);
  t.D.newGame();
  const G = t.B.G;
  /* newGame dealt 5 to its three seats; a different table size is redealt */
  if (skills.length !== 3) {
    G.players.forEach(p => { p.hand.forEach(c => G.deck.push(c)); p.hand = []; });
    while (G.players.length < skills.length) G.players.push({ name: '', hand: [], bank: [], props: {}, bldg: {} });
    G.players.length = skills.length;
    for (let i = 0; i < 5; i++) G.players.forEach(p => p.hand.push(G.deck.pop()));
  }
  G.players.forEach((p, i) => { p.isAI = true; p.name = 'Bot' + i; p.skill = skills[i]; });
  G.turn = 0; G.over = false; G._advForTurn = null;
  t.D.startTurn();
  const maxTurns = opts.maxTurns || 400;
  let guard = 0;
  while (!G.over && t.clock.q.length && G.turnCount <= maxTurns && guard++ < 200000) {
    let bi = 0;
    for (let i = 1; i < t.clock.q.length; i++) {
      const a = t.clock.q[i], b = t.clock.q[bi];
      if (a.at < b.at || (a.at === b.at && a.seq < b.seq)) bi = i;
    }
    const ev = t.clock.q.splice(bi, 1)[0];
    t.clock.now = Math.max(t.clock.now, ev.at);
    ev.fn();
  }
  if (!G.over) return -1;
  return G.players.findIndex(p => t.sandbox.checkWin(p));
}

function fit(results, n, anchor) {
  /* pairwise Bradley–Terry by gradient ascent on the Elo scale (as botladder.js) */
  const R = new Array(n).fill(1500);
  for (let it = 0; it < 4000; it++) {
    const grad = R.map(() => 0);
    results.forEach(({ seats, w }) => {
      seats.forEach((l, i) => {
        if (i === w) return;
        const W = seats[w];
        const p = 1 / (1 + Math.pow(10, (R[l] - R[W]) / 400));
        grad[W] += 1 - p; grad[l] -= 1 - p;
      });
    });
    for (let i = 0; i < n; i++) R[i] += grad[i] * 2.0 / Math.max(1, results.length / 200);
    const shift = anchor - R[0];
    for (let i = 0; i < n; i++) R[i] += shift;
  }
  return R;
}

module.exports = { SKILLS, makeTable, playGame, mulberry, fit };

/* the schedule of games is fixed by the seed alone, so splitting it across
   worker processes changes the wall clock, never the result */
function schedule(N, SEED) {
  const rnd = mulberry(SEED), out = [];
  for (let i = 0; i < N; i++) {
    /* mostly neighbours on the ladder, sometimes anyone: the fit needs both */
    const seats = [];
    const centre = Math.floor(rnd() * SKILLS.length);
    while (seats.length < 3) {
      const pick = rnd() < 0.7 ? Math.max(0, Math.min(SKILLS.length - 1, centre + Math.floor(rnd() * 7) - 3)) : Math.floor(rnd() * SKILLS.length);
      if (seats.indexOf(pick) < 0) seats.push(pick);
    }
    out.push({ seats, seed: SEED * 1000003 + i });
  }
  return out;
}

if (require.main === module && process.env.DEAL_LADDER_SLICE) {
  /* worker: play games [a, b) of the schedule, send back the results */
  const [N, SEED, MCON, a, b] = JSON.parse(process.env.DEAL_LADDER_SLICE);
  const t = makeTable();
  const out = schedule(N, SEED).slice(a, b).map(g => ({ seats: g.seats, w: playGame(t, g.seats.map(s => SKILLS[s]), g.seed, { mc: MCON }) }));
  process.send(out, () => process.exit(0));
} else if (require.main === module) {
  const N = +(process.argv[2] || 3000), SEED = +(process.argv[3] || 1), MCON = (process.argv[4] || '1') !== '0';
  const JOBS = Math.max(1, +(process.argv[5] || Math.min(8, require('os').cpus().length - 1)));
  const t0 = Date.now();
  const per = Math.ceil(N / JOBS);
  const parts = [];
  for (let j = 0; j < JOBS; j++) {
    const a = j * per, b = Math.min(N, a + per);
    if (a >= b) break;
    parts.push(new Promise((res, rej) => {
      const cp = require('child_process').fork(__filename, [], { env: Object.assign({}, process.env, { DEAL_LADDER_SLICE: JSON.stringify([N, SEED, MCON, a, b]) }) });
      let got = null;
      cp.on('message', m => { got = m; });
      cp.on('exit', code => got ? res(got) : rej(new Error('worker ' + j + ' exited ' + code)));
    }));
  }
  Promise.all(parts).then(chunks => {
    const all = [].concat(...chunks);
    const results = all.filter(r => r.w >= 0);
    const wins = SKILLS.map(() => 0), seen = SKILLS.map(() => 0);
    results.forEach(r => { r.seats.forEach(s => seen[s]++); wins[r.seats[r.w]]++; });
    const R = fit(results, SKILLS.length, 2000);
    console.log(JSON.stringify({ games: results.length, undecided: all.length - results.length, mc: MCON, seed: SEED, jobs: parts.length, ms: Date.now() - t0,
      rungs: SKILLS.map((s, i) => ({ skill: s, elo: Math.round(R[i]), played: seen[i], won: wins[i] })) }));
  }).catch(e => { console.error(e); process.exit(1); });
}
