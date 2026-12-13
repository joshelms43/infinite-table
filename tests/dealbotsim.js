/* dealbotsim — Deal's bot ladder (NIGHT-PLAN item 1).

   One brain, one skill number, like Settlers' botMoveAt. Pinned here:
     1. skill 1 IS the certified brain: a game with skill 1 on every seat is
        the same game, card for card and random draw for random draw, as a
        game with no skill set at all — and the weak path is never entered.
     2. weaker bots never make an illegal move: every decision a bot runs is
        audited against the table it runs on (its turn, a play left, the card
        really in its hand, attacks only when the rules allow them, banking
        only bankable cards), 106 cards conserved after every move, never
        more than 3 plays a turn, never more than 7 cards at the end of one.
     3. the knob bites: the full brain beats the bottom of the ladder.
   The real page code runs headless through tools/dealladder.js's table. */
const L = require('../tools/dealladder.js');

let fails = 0;
const T = (n, c, d) => { console.log((c ? 'PASS' : 'FAIL') + ' — ' + n + (c || d == null ? '' : '  [' + d + ']')); if (!c) fails++; };

const t = L.makeTable();
const S = t.sandbox;
const G = () => t.B.G;

/* ---------- 1. skill 1 is the full brain, untouched ---------- */
{
  let weakCalls = 0;
  const realWeak = S.aiStepWeak;
  S.aiStepWeak = function () { weakCalls++; return realWeak.apply(this, arguments); };

  const snap = (skills, seed, mc) => {
    let draws = 0;
    /* count every random draw the game makes, from the moment it is seeded */
    const wrapRnd = () => { const r = t.M.random; t.M.random = function () { draws++; return r(); }; };
    const w = L.playGame(t, skills, seed, { mc, onSeeded: wrapRnd });
    return { w, draws, state: JSON.stringify(G().players.map(p => ({ h: p.hand.map(c => c.id), b: p.bank.map(c => c.id), p: p.props, x: p.bldg }))) + '|' + G().turnCount + '|' + G().deck.length };
  };
  const a = snap([undefined, undefined, undefined], 4242, true);
  const b = snap([1, 1, 1], 4242, true);
  T('skill 1 plays the same game as no skill at all (search on)', a.state === b.state && a.w === b.w, a.w + ' vs ' + b.w);
  T('…drawing exactly the same random numbers', a.draws === b.draws && a.draws > 0, a.draws + ' vs ' + b.draws);
  T('…and never enters the weak path', weakCalls === 0, weakCalls + ' calls');
  T('botSkill: absent, junk and out-of-range read sanely',
    S.botSkill({}) === 1 && S.botSkill({ skill: NaN }) === 1 && S.botSkill({ skill: 'x' }) === 1 &&
    S.botSkill({ skill: 5 }) === 1 && S.botSkill({ skill: -9 }) === -2 && S.botSkill({ skill: 0.3 }) === 0.3);
  snap([0.5, 1, -1], 4242, false);
  T('a weaker seat does take the weak path', weakCalls > 0, weakCalls + ' calls');
  S.aiStepWeak = realWeak;
}

/* ---------- 2. weaker bots never make an illegal move ---------- */
{
  const ATTACK = { takeover: 1, favour: 1, shout: 1 };
  let decisions = 0, bad = [], conserved = true, overHand = 0, overPlays = 0, games = 0, decided = 0;
  let playsThisTurn = 0, turnOwner = -1;
  const count = () => {
    let n = G().deck.length + G().discard.length;
    G().players.forEach(p => { n += p.hand.length + p.bank.length + S.propList(p).length; Object.values(p.bldg).forEach(b => { if (b.granny) n++; if (b.resort) n++; }); });
    return n;
  };
  const realBC = S.brainCandidates;
  S.brainCandidates = function (p, idx, next) {
    const C = realBC.apply(this, arguments);
    C.forEach(cand => {
      const run = cand.run;
      cand.run = function () {
        decisions++;
        const g = G();
        if (turnOwner !== g.turn) { turnOwner = g.turn; playsThisTurn = 0; }
        const card = p.hand.find(x => x.id === cand.cardId);
        const hike = /\+ Hike/.test(cand.label || '');
        const why = g.over ? 'game over' : g.turn !== idx ? 'not its turn' : g.players[idx] !== p ? 'wrong seat'
          : g.playsLeft < (hike ? 2 : 1) ? 'no play left' : !card ? 'card not in hand'
          : cand.mode === 'bank' && (!S.canBank(card) || card.t === 'prop' || card.t === 'wild' || card.t === 'wildall') ? 'unbankable card banked'
          : cand.mode === 'play' && card.t === 'action' && ATTACK[card.kind] && !S.attacksAllowed() ? 'attack before attacks are allowed'
          : hike && !S.attacksAllowed() ? 'hike before attacks are allowed' : null;
        if (why && bad.length < 5) bad.push(why + ' (' + cand.label + ', skill ' + p.skill + ')');
        const r = run.apply(this, arguments);
        playsThisTurn += hike ? 2 : 1;
        if (playsThisTurn > 3) overPlays++;
        if (count() !== 106) conserved = false;
        return r;
      };
    });
    return C;
  };
  const realFE = S.finishEnd;
  S.finishEnd = function () {
    const p = G().players[G().turn];
    if (p && p.hand.length > 7) overHand++;
    if (count() !== 106) conserved = false;
    turnOwner = -1;
    return realFE.apply(this, arguments);
  };
  const rnd = L.mulberry(77);
  for (let i = 0; i < 40; i++) {
    const n = i % 4 === 3 ? 4 : i % 4 === 2 ? 2 : 3;
    const skills = [];
    for (let s = 0; s < n; s++) skills.push(+(1 - rnd() * 3).toFixed(2));
    if (i % 5 === 0) skills[0] = 1;   // the full brain sits at some weak tables too
    turnOwner = -1; playsThisTurn = 0;   // a game can end mid-turn; the next one starts fresh
    const w = L.playGame(t, skills, 9000 + i, { mc: i % 8 === 0 });
    games++; if (w >= 0) decided++;
  }
  S.brainCandidates = realBC; S.finishEnd = realFE;
  T('weak bots: no illegal move in ' + decisions + ' decisions over ' + games + ' mixed tables', bad.length === 0, bad.join('; '));
  T('weak bots: 106 cards conserved after every move and turn', conserved);
  T('weak bots: never more than 3 plays in a turn', overPlays === 0, overPlays + ' turns');
  T('weak bots: never more than 7 cards at the end of a turn', overHand === 0, overHand + ' turns');
  T('weak bots: the games still end with a winner', decided >= games - 2, decided + '/' + games);
}

/* ---------- 3. the knob bites ---------- */
{
  const wins = [0, 0, 0];
  for (let i = 0; i < 30; i++) {
    /* rotate seats so going first is nobody's edge */
    const skills = [[1, 0, -1.7], [-1.7, 1, 0], [0, -1.7, 1]][i % 3];
    const w = L.playGame(t, skills, 300 + i, { mc: false });
    if (w >= 0) wins[[1, 0, -1.7].indexOf(skills[w])]++;
  }
  T('the full brain beats skill 0, which beats skill -1.7 (30 games, no search)', wins[0] > wins[1] && wins[1] > wins[2] && wins[0] >= 18, wins.join('/'));
}

console.log(fails === 0 ? 'ALL DEAL BOT LADDER TESTS PASS' : 'FAILURES: ' + fails);
process.exit(fails === 0 ? 0 : 1);
