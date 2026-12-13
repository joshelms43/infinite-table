/* dealtable2 — Deal's new table behind ?table=2 (NIGHT-PLAN item 2).

   1. Flag off: the page is the old page. No T2, no homes grid, and every function the new
      table wraps is still the page's own.
   2. Flag on, piece by piece: ten fixed homes; tap → inspect with the moves; illegal ones
      greyed with a reason; choosing aims, ONLY legal targets glow, Cancel lets go; the
      swipe-up shortcut aims at the same targets (one legal play just plays); hold a
      placed wild then drag it home; a held property refuses.
   3. Flag on, a full solo game against the bots driven ONLY through the new table's DOM:
      tap a hand card, press a move button, tap a glowing target. Ends with a winner and
      all 106 cards accounted for. */
const { JSDOM } = require('jsdom');
const { htmlFor } = require('./_document');

const sleep = ms => new Promise(r => setTimeout(r, ms));
let fails = 0;
const T = (n, c, extra) => { console.log((c ? 'PASS' : 'FAIL') + ' — ' + n + (c || extra === undefined ? '' : '  [' + extra + ']')); if (!c) { fails++; process.exitCode = 1; } };

function boot(query) {
  const errors = [];
  const dom = new JSDOM(htmlFor('mdeal'), { runScripts: 'dangerously', pretendToBeVisual: true, url: 'https://localhost/coastline/' + query });
  const win = dom.window;
  win.addEventListener('error', e => errors.push((e.message || '?') + ':' + (e.lineno || '?')));
  return { dom, win, errors };
}
function signIn(win) {
  win.eval('if(typeof ID!=="undefined"){ ID.user={id:"test"}; ID.ready=true; ID.profile={id:"test",name:"Tester",elo:1000,friend_code:"TEST01"}; }');
}
function census(win) {
  return win.eval(`(function(){
    let n = G.deck.length + G.discard.length;
    G.players.forEach(p=>{ n += p.hand.length + p.bank.length + propList(p).length;
      Object.values(p.bldg).forEach(b=>{ if(b.granny) n++; if(b.resort) n++; }); });
    return n; })()`);
}

(async () => {
  /* ---------------- 1. flag off ---------------- */
  {
    const { win, errors, dom } = boot('');
    await sleep(500);
    signIn(win);
    win.playSolo();
    await sleep(900);
    const d = win.document;
    T('flag off: no new-table layer', typeof win.T2 === 'undefined' && !d.getElementById('t2insp') && !d.getElementById('t2bar'));
    T('flag off: html carries no t2 class', !d.documentElement.classList.contains('t2'));
    T('flag off: board is the old set row (no homes)', d.querySelectorAll('#myprops .t2home').length === 0);
    const own = ['renderAll', 'tapCard', 'notYourTurn', 'openInspect', 'buildZones', 'nearestZone', 'finishDrag', 'hudShow']
      .every(f => typeof win[f] === 'function' && !/T2/.test(String(win[f])));
    T('flag off: every function the new table wraps is still the page\'s own', own);
    T('flag off: no page errors', errors.length === 0, errors.join(' | '));
    dom.window.close();
  }

  /* ---------------- 2. flag on: the pieces ---------------- */
  const { win, errors, dom } = boot('?table=2');
  const d = win.document;
  await sleep(500);
  signIn(win);
  win.eval('AI_REACT_MS = 0;');
  win.playSolo();
  await sleep(900);
  win.eval('window.__G=G; window.__MODE=MODE; window.__DRAG=DRAG;');
  const G = win.__G, MODE = win.__MODE, T2 = win.T2;
  T('flag on: T2 is live', !!T2 && d.documentElement.classList.contains('t2'));

  // freeze the table on my turn so nothing moves under the checks
  const reset = (hand) => win.eval(`(function(){
    G.over=false; G.turn=MYSEAT; G.playsLeft=3; MODE.type=null;
    G.players.forEach(p=>{ p.props={}; p.bldg={}; });
    me().hand = ${JSON.stringify(hand)};
    renderAll();
  })()`);
  reset([{ id: 70001, t: 'prop', color: 'coral', v: 3 }, { id: 70002, t: 'wildall', v: 0 }, { id: 70003, t: 'money', v: 2 }]);
  const homes = [...d.querySelectorAll('#myprops .t2home')].map(h => h.getAttribute('data-home'));
  T('ten fixed homes, always shown, in colour order', homes.length === 10 && homes.join() === win.eval('COLOR_ORDER.join()'));
  T('empty homes are still there', d.querySelectorAll('#myprops .t2home.has').length === 0);

  // tap the property in hand → the inspect, big buttons, the gold Place
  d.querySelector('#hand .cardw[data-cid="70001"] .card').click();
  T('tap a hand card: inspect opens', d.getElementById('t2insp').classList.contains('show'));
  T('the card is drawn with the page\'s own face', !!d.querySelector('#t2insp .t2big .card .band'));
  let btns = [...d.querySelectorAll('#t2insp .t2mv')];
  T('Place is the gold main move', btns[0] && /Place/.test(btns[0].textContent) && btns[0].classList.contains('gold') && !btns[0].disabled);
  // swipe through the hand
  d.querySelector('#t2insp .t2nav[data-step="1"]').click();
  T('swipe/arrow steps to the next card', d.querySelector('#t2insp .t2big').getAttribute('data-cid') === '70002');
  btns = [...d.querySelectorAll('#t2insp .t2mv')];
  T('a rainbow with no set started: Place greyed with the reason', btns[0].disabled && /already started/.test(btns[0].textContent));
  d.querySelector('#t2insp .t2nav[data-step="-1"]').click();
  // choose Place → aiming
  d.querySelector('#t2insp .t2mv[data-mv="0"]').click();
  T('choosing Place closes the inspect', !d.getElementById('t2insp').classList.contains('show'));
  T('aiming: the banner shows the held card with Cancel', d.getElementById('t2bar').classList.contains('show') && !!d.querySelector('#t2bar .card') && !!d.getElementById('t2cancel'));
  const glowing = [...d.querySelectorAll('.t2glow')];
  T('ONLY the legal home glows (Red), gold', glowing.length === 1 && glowing[0].getAttribute('data-home') === 'coral' && glowing[0].classList.contains('t2gold'));
  // a tap on a dark home does nothing
  d.querySelector('#myprops .t2home[data-home="gold"]').click();
  T('a tap elsewhere keeps the card held', !!T2.aim && G.players[0].hand.some(c => c.id === 70001));
  d.getElementById('t2cancel').click();
  T('Cancel lets go: nothing played', !T2.aim && G.playsLeft === 3 && G.players[0].hand.length === 3 && d.querySelectorAll('.t2glow').length === 0);
  // do it for real: tap the glowing home
  d.querySelector('#hand .cardw[data-cid="70001"] .card').click();
  d.querySelector('#t2insp .t2mv[data-mv="0"]').click();
  d.querySelector('#myprops .t2home[data-home="coral"]').click();
  T('tap the glow: the property is placed', win.eval('countIn(me(),"coral")') === 1 && G.playsLeft === 2);
  T('it shows in its home as a cascade card', !!d.querySelector('#myprops .t2home[data-home="coral"] .t2c[data-cid="70001"] .card'));
  // bank is instant
  d.querySelector('#hand .cardw[data-cid="70003"] .card').click();
  d.querySelector('#t2insp .t2mv[data-mv="0"]').click();
  T('Bank it banks at once', win.eval('bankTotal(me())') === 2 && G.playsLeft === 1);
  // tap outside the card closes
  d.querySelector('#hand .cardw[data-cid="70002"] .card').click();
  d.getElementById('t2insp').click();
  T('tap outside the card closes the inspect', !d.getElementById('t2insp').classList.contains('show'));

  // attacks are coral and aim at the right seats
  win.eval('RULES.firstTurnAttack = true;');
  reset([{ id: 70010, t: 'action', kind: 'swipe', v: 3 }, { id: 70011, t: 'action', kind: 'nodeal', v: 4 }]);
  win.eval('addProp(G.players[2], {id:70012,t:"prop",color:"sky",v:1}, "sky"); renderAll();');
  d.querySelector('#hand .cardw[data-cid="70010"] .card').click();
  btns = [...d.querySelectorAll('#t2insp .t2mv')];
  T('an attack is a coral button', btns[0].classList.contains('coral') && !btns[0].disabled, btns[0] && btns[0].className + ' ' + btns[0].textContent);
  d.querySelector('#t2insp .t2mv[data-mv="0"]').click();
  const reds = [...d.querySelectorAll('.t2glow')];
  T('only the seat with a loose property glows, red', reds.length === 1 && reds[0].getAttribute('data-idx') === '2' && reds[0].classList.contains('t2red'));
  d.getElementById('t2cancel').click();
  d.querySelector('#hand .cardw[data-cid="70011"] .card').click();
  btns = [...d.querySelectorAll('#t2insp .t2mv')];
  T('No Deal!: greyed with why, Bank still offered', btns[0].disabled && /attacked/.test(btns[0].textContent) && /Bank/.test(btns[1].textContent) && !btns[1].disabled);
  d.getElementById('t2insp').click();

  // not my turn: look, but every button says why not
  win.eval('G.turn = 1; renderAll();');
  d.querySelector('#hand .cardw[data-cid="70010"] .card').click();
  btns = [...d.querySelectorAll('#t2insp .t2mv')];
  T('off-turn tap still inspects; buttons greyed "Wait for your turn"', d.getElementById('t2insp').classList.contains('show') && btns.every(b => b.disabled) && /Wait for your turn/.test(btns[0].textContent));
  d.getElementById('t2insp').click();

  // shortcut 1: swipe up — the drag engine aims at the same targets
  reset([{ id: 70020, t: 'prop', color: 'sage', v: 3 }, { id: 70021, t: 'wild', colors: ['coral', 'sage'], v: 3 }]);
  win.eval('buildZones(findInHand(me(),70020))');
  const DRAG = win.__DRAG;
  T('swipe-up zones = the legal targets (one home)', DRAG.zones.length === 1 && DRAG.zones[0].el.getAttribute('data-home') === 'sage');
  win.eval('DRAG.active = true; DRAG.dy = -120;');
  const z = win.eval('nearestZone(-999,-999,48)');
  T('one legal play + an upward swipe: it just plays', z === DRAG.zones[0]);
  win.eval('DRAG.active = false; finishDrag(false);');
  T('the glow clears when the drag ends', d.querySelectorAll('.t2glow').length === 0);
  win.eval('buildZones(findInHand(me(),70021))');
  T('a 50/50 aims at both of its homes', DRAG.zones.length === 2);
  win.eval('DRAG.active = true; DRAG.dy = -120;');
  T('two legal plays: an empty-air swipe does NOT guess', win.eval('nearestZone(-999,-999,48)') === null);
  win.eval('DRAG.active = false; finishDrag(false);');

  // shortcut 2: hold a placed wild, drag it to a glowing home
  reset([]);
  win.eval('addProp(me(), {id:70030,t:"prop",color:"coral",v:3}, "coral"); addProp(me(), {id:70031,t:"prop",color:"sage",v:3}, "sage"); addProp(me(), {id:70032,t:"wild",colors:["coral","sage"],v:3}, "coral"); renderAll();');
  const src = d.querySelector('#myprops .t2c[data-cid="70032"]');
  T2.holdStart(70032, 10, 10, src);
  T2.holdArm();
  const hg = [...d.querySelectorAll('.t2glow')].map(e => e.getAttribute('data-home'));
  T('hold 0.3s on a placed wild: only its other home glows', hg.length === 1 && hg[0] === 'sage');
  T('a flying copy follows the finger', !!d.querySelector('.t2fly .card'));
  const sageHome = d.querySelector('#myprops .t2home[data-home="sage"]');
  d.elementFromPoint = () => sageHome;
  T2.holdUp({ clientX: 50, clientY: 50 });
  T('let go on the glowing home: the wild moved (free)', win.eval('countIn(me(),"sage")') === 2 && win.eval('countIn(me(),"coral")') === 1 && G.playsLeft === 3);
  T('nothing left lifted or glowing', !d.querySelector('.t2fly') && d.querySelectorAll('.t2glow').length === 0);
  T2.holdStart(70030, 10, 10, d.querySelector('#myprops .t2c[data-cid="70030"]'));
  T2.holdArm();
  T('hold a plain property: it refuses, nothing glows', !!(T2.hold && T2.hold.dead) && d.querySelectorAll('.t2glow').length === 0);
  T2.holdUp({ clientX: 0, clientY: 0 });
  // tap a placed card: inspect the set, Move for wilds
  d.querySelector('#myprops .t2home[data-home="sage"] .t2c[data-cid="70032"]').click();
  await sleep(0);
  T2.swallowUntil = 0;
  d.querySelector('#myprops .t2home[data-home="sage"] .t2c[data-cid="70032"]').click();
  btns = [...d.querySelectorAll('#t2insp .t2mv')];
  T('tap a placed wild: inspect its set, Move is offered', d.getElementById('t2insp').classList.contains('show') && /Move/.test(btns[0].textContent) && !btns[0].disabled);
  d.querySelector('#t2insp .t2nav[data-step="-1"]').click();
  btns = [...d.querySelectorAll('#t2insp .t2mv')];
  T('a property in the set: Move greyed, says why', btns[0].disabled && /Only wild/.test(btns[0].textContent));
  d.getElementById('t2insp').click();

  T('no page errors so far', errors.length === 0, errors.join(' | '));
  dom.window.close();

  /* ---------------- 3. a full game, played through the new table ---------------- */
  for (const seed of [1, 2]) {
    const g = await fullGame(seed);
    console.log(`  game ${seed}: ${g.inspects} cards inspected, ${g.moves} moves chosen, ${g.aims} glowing targets tapped, ${g.ends} turns ended, winner seat ${g.winner}`);
    T(`full game ${seed}: ends with a winner`, g.over && g.winners >= 1, JSON.stringify(g));
    T(`full game ${seed}: the human played through the new table (taps → moves → glows)`, g.inspects > 5 && g.moves > 3 && g.aims > 1, JSON.stringify(g));
    T(`full game ${seed}: 106 cards accounted for`, g.census === 106, g.census);
    T(`full game ${seed}: no page errors`, g.errors.length === 0, g.errors.join(' | '));
  }
  console.log(fails ? `\n${fails} FAILED` : '\nall dealtable2 checks passed');
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });

async function fullGame(seed) {
  const { win, errors, dom } = boot('?table=2');
  const d = win.document;
  await sleep(400);
  signIn(win);
  // seeded so a failure can be replayed; fast so the gate stays quick
  win.eval(`(function(){ let s=${seed}*2654435761>>>0; Math.random=function(){ s=(s+0x6D2B79F5)>>>0; let t=s; t=Math.imul(t^t>>>15,t|1); t^=t+Math.imul(t^t>>>7,t|61); return ((t^t>>>14)>>>0)/4294967296; }; })()`);
  win.eval('AI_REACT_MS = 0; MC_ON = false;');
  const st = win.setTimeout.bind(win);
  win.setTimeout = (f, ms, ...a) => st(f, Math.min(ms || 0, 4), ...a);
  win.playSolo();
  win.eval('window.__G=G; window.__MODE=MODE; window.__SELECT=SELECT;');
  const G = win.__G, MODE = win.__MODE, SELECT = win.__SELECT, T2 = win.T2;
  const stats = { inspects: 0, moves: 0, aims: 0, ends: 0 };
  let tried = new Set(), turnKey = '', started = false;
  const t0 = Date.now();
  while (Date.now() - t0 < 150000) {
    await sleep(6);
    if (G.over) break;
    if (process.argv.includes('--trace')) console.log(win.eval('JSON.stringify({t:G.turn,my:isMyTurn(),busy:netBusy(),mode:MODE.type,sel:SELECT.active,pl:G.playsLeft,h:me().hand.length,pov:POVIDX,sheet:!!document.querySelector("#overlay.show"),insp:document.getElementById("t2insp").className,aim:!!T2.aim})'));
    const sheet = d.querySelector('#overlay.show');
    if (sheet) {   // a rent-hike question or a colour pick: take the first real answer
      const b = d.querySelector('#overlay.show .colorpick') || d.querySelector('#overlay.show .optbtn.primary') || d.querySelector('#overlay.show .optbtn:not([disabled])');
      if (b) b.click();
      continue;
    }
    if (MODE.type === 'pay') { win.payAutoM(); win.hudGo(); continue; }
    if (MODE.type === 'discard') {
      const need = MODE.need - MODE.sel.size;
      const cards = [...d.querySelectorAll('#hand .cardw')].filter(w => !MODE.sel.has(+w.getAttribute('data-cid')));
      if (need > 0 && cards[0]) cards[0].querySelector('.card').click();
      else win.hudGo();
      continue;
    }
    if (MODE.type === 'react') continue;   // the window runs out on its own
    if (MODE.type === 'povpick') { const p = d.querySelector('#pov .pickable'); if (p) p.click(); else win.cancelTargeting(); continue; }
    if (MODE.type === 'minepick') { const p = d.querySelector('#myprops .t2c.pickable'); if (p) p.click(); else win.cancelTargeting(); continue; }
    if (SELECT.active) { const o = d.querySelector('#opponents .opp.selectable'); if (o) o.click(); continue; }
    if (T2.aim) { const gl = d.querySelector('.t2glow'); if (gl) { gl.click(); stats.aims++; } else T2.cancel(); continue; }
    const insp = d.getElementById('t2insp');
    if (insp.classList.contains('show')) {
      const b = d.querySelector('#t2insp .t2mv:not([disabled])');
      if (b) { b.click(); stats.moves++; } else insp.click();
      continue;
    }
    if (!win.eval('isMyTurn() && !netBusy()')) { started = false; continue; }
    // a turn is ours once it has started (dealt, plays reset) — not in the beat before startTurn runs
    if (!started) { if (G.playsLeft === 3) started = true; else continue; }
    const key = win.eval('G.turn') + ':' + stats.ends + ':' + G.playsLeft;
    if (key !== turnKey) { turnKey = key; tried = new Set(); }
    const w = [...d.querySelectorAll('#hand .cardw')].find(x => !tried.has(x.getAttribute('data-cid')));
    if (G.playsLeft > 0 && w) { tried.add(w.getAttribute('data-cid')); w.querySelector('.card').click(); stats.inspects++; continue; }
    // nothing more to do this turn
    const end = d.getElementById('endturn');
    if (!end.disabled) { end.click(); stats.ends++; started = false; }
  }
  await sleep(50);
  const out = Object.assign(stats, {
    over: !!G.over,
    winners: win.eval('G.players.filter(p=>checkWin(p)).length'),
    winner: win.eval('G.players.findIndex(p=>checkWin(p))'),
    census: census(win),
    errors: errors.slice(),
  });
  dom.window.close();
  return out;
}
