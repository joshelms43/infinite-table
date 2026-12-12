/* botladder — grades the Settlers bot ladder by letting the bots play each
   other. Every rung is a (personality, skill) pair; thousands of seeded
   four-seat games are played in real time with each bot reacting at its own
   pace, and the results are fitted to Elo (the winner beats each loser),
   anchored so the full-strength Builder is 2000.
   Usage: node tools/botladder.js [games] [seed] [rollMs=5000]  → prints JSON rungs */
const S = require('../shared/settlers-rules.js');
const KINDS = ['builder', 'trader', 'expander'];
const SKILLS = [1, 0.7, 0.45, 0.25, 0.05, -0.2, -0.45, -0.7, -0.95, -1.2, -1.45];
const RUNGS = [];
KINDS.forEach(k => SKILLS.forEach(sk => RUNGS.push({ kind: k, skill: sk })));

function mulberry(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

function play(seats, seed, interval) {
  const rnd = mulberry(seed * 7919 + 13);
  const n = seats.length;
  const g = S.newGame(seats.map((_, i) => 'B' + i), seed, { interval, now: 0 });
  let t = 0;
  const nextAt = seats.map((_, s) => 900 + s * 300);
  while (!g.over && t < 8 * 3600e3) {
    t += 250;
    S.act(g, -1, { t: 'clock', now: t }, t);
    for (let s = 0; s < n && !g.over; s++) {
      if (t < nextAt[s]) continue;
      const r = RUNGS[seats[s]];
      const base = g.phase === 'setup' ? 250 + rnd() * 300 : (g.phase === 'discard' || g.phase === 'robber') ? 1100 + rnd() * 1100 : 2000 + rnd() * 3000;
      nextAt[s] = t + (g.phase === 'setup' ? base : base * S.botDelayScale(r.skill));
      const mv = S.botMoveAt(g, s, r.kind, r.skill, rnd);
      if (mv) S.act(g, s, mv, t);
    }
  }
  return g.over ? g.winner : -1;
}

function fit(results, anchor) {
  /* pairwise Bradley–Terry by gradient ascent on Elo scale */
  const R = RUNGS.map(() => 1500);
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
    for (let i = 0; i < R.length; i++) R[i] += grad[i] * 2.0 / Math.max(1, results.length / 200);
    const shift = anchor - R[0];
    for (let i = 0; i < R.length; i++) R[i] += shift;
  }
  return R;
}

const N = +(process.argv[2] || 600), SEED = +(process.argv[3] || 1), IV = +(process.argv[4] || 5000);
const rnd = mulberry(SEED);
const results = [];
const wins = RUNGS.map(() => 0), seen = RUNGS.map(() => 0);
const t0 = Date.now();
for (let i = 0; i < N; i++) {
  /* mostly neighbours on the ladder, sometimes anyone: the fit needs both */
  const seats = [];
  const centre = Math.floor(rnd() * RUNGS.length);
  while (seats.length < 4) {
    const near = rnd() < 0.7;
    const pick = near ? (Math.floor(rnd() * 3) * SKILLS.length + Math.max(0, Math.min(SKILLS.length - 1, (centre % SKILLS.length) + Math.floor(rnd() * 5) - 2))) : Math.floor(rnd() * RUNGS.length);
    if (seats.indexOf(pick) < 0) seats.push(pick);
  }
  const w = play(seats, SEED * 100000 + i, IV);
  if (w < 0) continue;
  results.push({ seats, w });
  seats.forEach(s => seen[s]++); wins[seats[w]]++;
}
const R = fit(results, 2000);
console.log(JSON.stringify({ games: results.length, ms: Date.now() - t0, rungs: RUNGS.map((r, i) => ({ kind: r.kind, skill: r.skill, elo: Math.round(R[i]), played: seen[i], won: wins[i] })) }));
