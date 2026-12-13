/* Deal — the new table, behind ?table=2 (NIGHT-PLAN item 2, NIGHT-SPEC "Deal is tap-to-play").

   With the flag off this file returns on its first line and touches nothing: the old table
   is the old table. With it on, it layers over the page it is loaded into:

   - Your board is a fixed home for all 10 colours (5x2), always shown, each a cascade so
     every card's band shows. Card faces are the page's own staticCardHTML/faceHTML.
   - Tap a card (hand or home): it zooms up big on a near-solid dark backdrop with a soft
     spotlight; swipe (or the arrows) through the rest; 2-3 big buttons for the moves —
     gold for the main move, coral for attacks, illegal ones greyed with the reason.
     Tap outside the card closes it.
   - Choosing Place / Move / an attack closes the inspect and puts you back on the table
     where ONLY the legal homes / seats glow (gold to place, red to take), everything else
     dims, and a banner shows the held card with Cancel. Tap the glow to do it.
   - Shortcuts: swipe a card up out of the hand (the page's own drag engine, now aimed at
     the same glowing targets; one legal play just plays), and hold a placed wild ~0.3s
     anywhere on it, then drag it to a glowing home. No edge grab-tab (gone since v0.14.0).

   The legal moves are never re-implemented: every target is decided by the page's own
   predicates (wildTargets, canMoveWildFrom, buildable, completeColors, rentFor,
   stealTargetsOf, attacksAllowed, canBank) and every act is the page's own play function
   (playProp, bankCard, placeBldg, moveWildTo, doRent, doFavour, doShout, playPayday,
   viewOppSelect), which validate again on their own and go through NET.intercept online. */
(function(){
  'use strict';
  var on = false;
  try{ on = new URLSearchParams((typeof location!=='undefined' && location.search) || '').get('table') === '2'; }catch(e){}
  if(!on || typeof document==='undefined' || typeof renderAll!=='function') return;

  var T2 = { list:[], idx:0, ctx:null, aim:null, hold:null, swallowUntil:0, openedByHold:false };
  window.T2 = T2;
  try{ document.documentElement.classList.add('t2'); }catch(e){}

  /* ---------------- styles (scoped under html.t2) ---------------- */
  var css = [
    'html.t2 #myprops{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:8px 6px;overflow:visible;min-height:0;padding:2px 0 6px;align-items:start}',
    '.t2home{position:relative;border-radius:10px;padding:3px 3px 5px;background:rgba(255,255,255,.04);border:1px dashed rgba(255,255,255,.13);min-height:112px;transition:opacity .18s, box-shadow .18s, transform .12s}',
    '.t2home.has{border-style:solid;border-color:rgba(255,255,255,.10)}',
    '.t2home.complete{box-shadow:0 0 0 2px var(--gold-money), 0 0 12px rgba(217,160,63,.3)}',
    '.t2lab{display:flex;align-items:center;gap:3px;font-size:8.5px;font-weight:800;letter-spacing:0;text-transform:uppercase;opacity:.85;white-space:nowrap;overflow:hidden;margin:0 0 3px 1px}',
    '.t2lab .nm{min-width:0;overflow:hidden;text-overflow:clip}',
    '.t2lab .setdot{width:8px;height:8px;border-radius:50%;flex:0 0 8px;box-shadow:0 0 0 1px rgba(0,0,0,.3)}',
    /* the count sits in the home's bottom corner, so every colour's whole name fits on top */
    '.t2home{position:relative}',
    '.t2lab b{position:absolute;right:5px;bottom:4px;z-index:3;font-size:9px;opacity:.9;font-weight:800;padding:1px 5px;border-radius:6px;background:rgba(0,0,0,.45)}',
    '.t2casc{position:relative;width:61px;margin:0 auto;min-height:90px}',
    '.t2casc:empty{border-radius:7px;background:repeating-linear-gradient(-45deg,rgba(255,255,255,.03) 0 6px,transparent 6px 12px)}',
    '.t2c{position:absolute;left:0;width:61px;height:90px;touch-action:none}',
    '.t2c .card{transform:scale(.6);transform-origin:0 0;pointer-events:none}',
    '.t2c.pickable{outline:2px solid var(--money-gold);outline-offset:-1px;border-radius:7px;cursor:pointer}',
    '.t2c.paysel{transform:translateY(-5px)}',
    '.t2c.paysel .card{outline:3px solid var(--warning-amber)}',
    '.t2c.t2lift{opacity:.25}',
    '.t2bt{display:flex;gap:2px;justify-content:center;margin-top:2px}',
    '.t2bt span{font-size:7.5px;font-weight:800;background:var(--gold-money);color:var(--table-deep);border-radius:3px;padding:0 3px}',
    '.t2home.justdone{animation:donepop .8s ease}',
    /* the inspect: near-solid dark, a soft spotlight, the card big */
    '#t2insp{position:fixed;inset:0;z-index:95;background:rgba(9,10,9,.95);display:none;flex-direction:column;align-items:center;justify-content:center;gap:14px;touch-action:none;user-select:none;-webkit-user-select:none}',
    '#t2insp.show{display:flex;animation:fadein .14s ease}',
    '#t2insp .t2spot{position:absolute;left:50%;top:38%;width:520px;height:520px;margin:-260px 0 0 -260px;border-radius:50%;background:radial-gradient(circle, rgba(255,236,190,.20) 0%, rgba(255,236,190,.07) 38%, transparent 68%);pointer-events:none}',
    '#t2insp .t2stage{position:relative;display:flex;align-items:center;gap:10px}',
    '#t2insp .t2big{width:214px;height:315px;position:relative}',
    '#t2insp .t2big .card{transform:scale(2.1);transform-origin:0 0;box-shadow:0 8px 28px rgba(0,0,0,.6);pointer-events:none;animation:t2pop .2s cubic-bezier(.2,1.3,.4,1)}',
    '@keyframes t2pop{from{opacity:.4;transform:scale(1.6)}}',
    '#t2insp .t2nav{width:34px;height:52px;border-radius:12px;border:1px solid rgba(255,255,255,.15);background:rgba(255,255,255,.06);color:#fff;font-size:24px;line-height:1}',
    '#t2insp .t2nav[disabled]{opacity:.15}',
    '#t2insp .t2count{font-size:11px;font-weight:800;letter-spacing:1px;text-transform:uppercase;opacity:.55;color:#fff}',
    '#t2insp .t2moves{display:flex;flex-direction:column;gap:9px;width:min(320px,86vw)}',
    '.t2mv{font-family:"Lilita One",cursive;font-size:19px;letter-spacing:.4px;border:none;border-radius:16px;padding:13px 14px 11px;color:#fff;box-shadow:0 4px 0 rgba(0,0,0,.35);text-align:center}',
    '.t2mv small{display:block;font-family:inherit;font-size:11px;letter-spacing:.2px;opacity:.85;margin-top:2px}',
    '.t2mv.gold{background:linear-gradient(180deg,#E3C588,var(--money-gold));color:var(--table-night)}',
    '.t2mv.coral{background:linear-gradient(180deg,var(--coral),var(--coral-deep))}',
    '.t2mv.plain{background:rgba(255,255,255,.12)}',
    '.t2mv[disabled]{background:rgba(255,255,255,.07);color:rgba(255,255,255,.45);box-shadow:none}',
    /* aiming: only the legal targets glow, everything else dims */
    'html.t2aiming #myprops .t2home, html.t2aiming #opponents .opp, html.t2aiming #mybank, html.t2aiming #handwrap, html.t2aiming #tablestrip{opacity:.26;transition:opacity .18s}',
    'html.t2aiming .t2glow{opacity:1!important;cursor:pointer}',
    '.t2glow.t2gold{box-shadow:0 0 0 2.5px var(--money-gold), 0 0 18px rgba(217,160,63,.7)!important;animation:t2pulse 1.1s ease-in-out infinite}',
    '.t2glow.t2red{box-shadow:0 0 0 2.5px #E5484D, 0 0 18px rgba(229,72,77,.7)!important;animation:t2pulse 1.1s ease-in-out infinite}',
    '@keyframes t2pulse{50%{transform:scale(1.025)}}',
    '#t2bar{position:fixed;left:50%;top:10px;transform:translateX(-50%);z-index:80;display:none;align-items:center;gap:10px;background:rgba(14,15,14,.96);border:1px solid rgba(255,255,255,.12);border-radius:14px;padding:6px 8px 6px 6px;box-shadow:0 8px 24px rgba(0,0,0,.5);max-width:94vw}',
    '#t2bar.show{display:flex}',
    '#t2bar .t2mini{width:41px;height:60px;flex:0 0 41px;position:relative}',
    '#t2bar .t2mini .card{transform:scale(.4);transform-origin:0 0;pointer-events:none}',
    '#t2bar .t2bt1{font-size:13px;font-weight:800;color:#fff}',
    '#t2bar .t2bt2{font-size:11px;opacity:.65;color:#fff}',
    '#t2bar button{margin-left:6px;font-weight:800;font-size:13px;border-radius:10px;border:1px solid rgba(255,255,255,.2);background:rgba(255,255,255,.08);color:#fff;padding:8px 12px}',
    '.t2fly{position:fixed;z-index:85;pointer-events:none;width:61px;height:90px;transform:rotate(-4deg) scale(1.1);filter:drop-shadow(0 8px 14px rgba(0,0,0,.5))}',
    '.t2fly .card{transform:scale(.6);transform-origin:0 0}'
  ].join('\n');
  try{ var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st); }catch(e){}

  var insp = document.createElement('div'); insp.id = 't2insp'; document.body.appendChild(insp);
  var bar = document.createElement('div'); bar.id = 't2bar'; document.body.appendChild(bar);

  /* ---------------- helpers ---------------- */
  function busy(){ return (typeof netBusy==='function' && netBusy()); }
  function canAct(){ return isMyTurn() && !MODE.type && !busy() && !SELECT.active && POVIDX==null; }
  function homeEl(col){ return document.querySelector('#myprops .t2home[data-home="'+col+'"]'); }
  function oppEl(seat){ return document.querySelector('#opponents .opp[data-idx="'+seat+'"]'); }
  function others(){ return othersOf(MYSEAT); }
  function placedEntry(id){ return propList(me()).find(function(x){ return x.card.id===id; }); }

  /* A move: { label, sub, tone:'gold'|'coral'|'plain', why (illegal reason, or ''),
     now (act at once) | targets:[{ kind:'home'|'bank'|'opp', key, act }] }.
     Which targets exist is decided only by the page's own rule predicates. */
  function movesFor(c, from){
    var out = [];
    var mine = canAct();
    var p = me();
    var noPlays = G.playsLeft <= 0;
    var wait = G.over ? 'The game is over' : !isMyTurn() ? 'Wait for your turn' : (MODE.type || busy() || SELECT.active || POVIDX!=null) ? 'Finish what you are doing first' : '';
    function add(m){
      if(!m.why && wait) m.why = wait;
      if(!m.why && !m.now && (!m.targets || !m.targets.length)) m.why = m.none || 'Nowhere it can go';
      out.push(m);
    }
    function home(col, act){ return { kind:'home', key:col, act:act }; }
    function opp(seat, act){ return { kind:'opp', key:seat, act:act }; }
    function bankMove(){
      if(!canBank(c)) return;
      add({ label:'Bank it', sub:'$'+c.v+'M as money', tone: (c.t==='money' ? 'gold' : 'plain'), why: noPlays ? 'No plays left this turn' : '',
            targets:[{ kind:'bank', key:'bank', act:function(){ sfx('coin'); bankCard(c); } }], instant:true });
    }
    var attackWhy = (typeof attacksAllowed==='function' && !attacksAllowed()) ? 'No attacks on the first go-round' : '';

    if(from){   // a card already on your table
      if(c.t==='prop'){ add({ label:'Move', tone:'gold', why:'Only wild cards move between sets', targets:[] }); return out; }
      var why = !canMoveWildFrom(p, from) ? 'Buildings lock the wilds in this set' : '';
      var tg = why ? [] : wildTargets(p, c, from).map(function(col){ return home(col, function(){ moveWildTo(c.id, col); renderAll(); }); });
      add({ label:'Move', sub:'free — no play used', tone:'gold', why:why, targets:tg, none:'Nowhere else it can go' });
      return out;
    }

    if(c.t==='money'){ bankMove(); return out; }
    if(c.t==='prop'){
      add({ label:'Place', sub:'into your '+COLORS[c.color].label+' home', tone:'gold', why: noPlays?'No plays left this turn':'',
            targets:[home(c.color, function(){ playProp(c, c.color); })] });
      return out;   // properties are never money (official; the old options sheet agrees)
    }
    if(c.t==='wild' || c.t==='wildall'){
      var cols = c.t==='wild' ? c.colors.slice() : COLOR_ORDER.filter(function(col){ return (p.props[col]||[]).length; });
      add({ label:'Place', sub: c.t==='wild' ? 'as '+c.colors.map(function(k){ return COLORS[k].label; }).join(' or ') : 'joins a set you have started',
            tone:'gold', why: noPlays?'No plays left this turn':'', none:'A rainbow needs a set already started',
            targets: cols.map(function(col){ return home(col, function(){ playProp(c, col); }); }) });
      return out;
    }
    if(c.t==='rent' || c.t==='rentall'){
      var owned = (c.t==='rent' ? c.colors : COLOR_ORDER).filter(function(col){ return rentFor(p,col) > 0; });
      add({ label: c.t==='rent' ? 'Charge rent' : 'Charge one player', sub: c.t==='rent' ? 'everyone pays — tap the set' : 'tap the set, then who pays',
            tone:'coral', why: noPlays?'No plays left this turn':attackWhy, none:'You own none of these colours',
            targets: owned.map(function(col){ return home(col, c.t==='rent'
              ? function(){ doRent(c, col, null); }
              : function(){ startOppSelect('Tap the player who pays $'+rentFor(me(),col)+'M '+COLORS[col].label+' rent', function(){ return true; }, function(t){ doRent(c, col, t); }); }); }) });
      bankMove();
      return out;
    }
    if(c.t==='action'){
      var k = c.kind, np = noPlays ? 'No plays left this turn' : '';
      if(k==='payday') add({ label:'Play — draw 2', tone:'gold', why:np, now:function(){ playPayday(c); } });
      if(k==='shout') add({ label:'Shout a round', sub:'everyone pays you $2M', tone:'coral', why:np||attackWhy, now:function(){ doShout(c); } });
      if(k==='favour') add({ label:'Call in a favour', sub:'tap who pays you $5M', tone:'coral', why:np||attackWhy,
            targets: others().map(function(t){ return opp(t, function(){ doFavour(c, t); }); }) });
      if(k==='swipe') add({ label:'Steal a property', sub:'tap whose table to raid', tone:'coral', why:np||attackWhy, none:'Nobody has a loose property',
            targets: others().filter(function(t){ return stealTargetsOf(t).length; }).map(function(t){ return opp(t, function(){ viewOppSelect(t,'swipe',c); }); }) });
      if(k==='takeover') add({ label:'Take a complete set', sub:'tap whose set to take', tone:'coral', why:np||attackWhy, none:'Nobody has a complete set',
            targets: others().filter(function(t){ return completeColors(G.players[t]).length; }).map(function(t){ return opp(t, function(){ viewOppSelect(t,'takeover',c); }); }) });
      if(k==='swap'){
        var haveLoose = propList(p).some(function(x){ return !isComplete(p, x.color); });
        add({ label:'Swap properties', sub:'tap who to trade with', tone:'coral', why:np||attackWhy||(haveLoose?'':'You need a property outside a complete set'), none:'Nobody has a loose property',
              targets: others().filter(function(t){ return stealTargetsOf(t).length; }).map(function(t){ return opp(t, function(){ viewOppSelect(t,'swapTheirs',c); }); }) });
      }
      if(k==='granny') add({ label:'Build a Granny Flat', sub:'+$3M rent', tone:'gold', why:np, none:'Needs a complete set (not Black or Teal)',
            targets: completeColors(p).filter(function(col){ return buildable(col) && !(p.bldg[col] && p.bldg[col].granny); }).map(function(col){ return home(col, function(){ placeBldg(c, col, 'granny'); }); }) });
      if(k==='resort') add({ label:'Build a Beach Resort', sub:'+$4M rent', tone:'gold', why:np, none:'Needs a set with a Granny Flat',
            targets: completeColors(p).filter(function(col){ return p.bldg[col] && p.bldg[col].granny && !p.bldg[col].resort; }).map(function(col){ return home(col, function(){ placeBldg(c, col, 'resort'); }); }) });
      if(k==='hike') add({ label:'Rent Hike', tone:'gold', why:'Plays together with a Rent card', targets:[] });
      if(k==='nodeal') add({ label:'No Deal!', tone:'gold', why:'Plays itself when you are attacked', targets:[] });
      bankMove();
    }
    return out;
  }
  T2.movesFor = movesFor;

  /* ---------------- the board: ten fixed homes ---------------- */
  function homesHTML(){
    var p = me();
    var pick = null, sel = null, dimDone = false;
    if(MODE.type==='pay'){ pick = function(c){ return 'payToggle('+c.id+')'; }; sel = MODE.sel; }
    else if(MODE.type==='minepick'){ dimDone = true; pick = function(c, col, done){ return done ? null : 'minePick('+c.id+')'; }; }
    return COLOR_ORDER.map(function(col){
      var cards = p.props[col] || [];
      var done = cards.length && isComplete(p, col);
      var dim = dimDone && done;
      var b = p.bldg[col];
      var tap = (!MODE.type) ? ' onclick="T2.tapHome(\''+col+'\', event)"' : '';
      var casc = cards.map(function(c, i){
        var pk = (!dim && pick) ? pick(c, col, done) : null;
        var s = sel && sel.has(c.id);
        return '<div class="tcard t2c'+(pk?' pickable':'')+(s?' paysel':'')+'" data-cid="'+c.id+'" data-from="'+col+'" style="top:'+(i*18)+'px;z-index:'+(i+1)+'"'
          + (pk ? ' onclick="event.stopPropagation();'+pk+'"' : '') + '>'
          + staticCardHTML(c, c.t!=='prop' ? col : null) + '</div>';
      }).join('');
      return '<div class="t2home'+(cards.length?' has':'')+(done?' complete':'')+'" data-home="'+col+'"'+tap+(dim?' style="opacity:.4"':'')+'>'
        + '<div class="t2lab"><span class="setdot" style="background:'+COLORS[col].hex+'"></span><span class="nm">'+COLORS[col].label+'</span><b>'+cards.length+'/'+COLORS[col].size+'</b></div>'
        + '<div class="t2casc" style="height:'+(90 + Math.max(0, cards.length-1)*18)+'px">'+casc+'</div>'
        + (b && (b.granny || b.resort) ? '<div class="t2bt">'+(b.granny?'<span>FLAT</span>':'')+(b.resort?'<span>RESORT</span>':'')+'</div>' : '')
        + '</div>';
    }).join('');
  }
  function paint(){
    var mp = document.getElementById('myprops');
    if(mp) mp.innerHTML = homesHTML();
  }

  var _renderAll = renderAll;
  renderAll = function(){
    var before = new Set(prevComplete);
    _renderAll.apply(this, arguments);
    paint();
    prevComplete.forEach(function(col){
      if(before.has(col)) return;
      var h = homeEl(col); if(h && h.classList) h.classList.add('justdone');
    });
    if(T2.aim){
      if(!aimStillValid()) endAim(true);
      else glow(T2.aim.move);
    }
    if(insp.classList.contains('show')) refreshInspect();
  };

  /* ---------------- inspect ---------------- */
  function open(list, idx, ctx){
    if(!list || !list.length) return;
    T2.list = list.slice(); T2.idx = Math.max(0, Math.min(idx, list.length-1)); T2.ctx = ctx;
    insp.classList.add('show');
    haptic(8); sfx('pick');
    drawInspect();
  }
  T2.open = open;
  function close(){
    insp.classList.remove('show');
    insp.innerHTML = '';
    T2.list = []; T2.ctx = null;
  }
  T2.close = close;
  function current(){ return T2.list[T2.idx]; }
  function refreshInspect(){
    // the world moved (an AI played, a card left the hand): keep only what is still there
    if(T2.ctx && T2.ctx.from){
      var cards = (me().props[T2.ctx.from] || []);
      if(!cards.length){ close(); return; }
      var cur = current();
      T2.list = cards.slice();
      T2.idx = Math.max(0, cur ? T2.list.findIndex(function(c){ return c.id===cur.id; }) : 0);
      if(T2.idx < 0) T2.idx = 0;
    } else {
      var cur2 = current();
      var hand = me().hand;
      if(!hand.length){ close(); return; }
      T2.list = hand.slice();
      var at = cur2 ? hand.findIndex(function(c){ return c.id===cur2.id; }) : -1;
      if(at < 0){ T2.idx = Math.min(T2.idx, hand.length-1); }
      else T2.idx = at;
    }
    drawInspect();
  }
  function drawInspect(){
    var c = current(); if(!c){ close(); return; }
    var from = T2.ctx && T2.ctx.from;
    var moves = movesFor(c, from);
    T2.moves = moves;
    var n = T2.list.length;
    insp.innerHTML = '<div class="t2spot"></div>'
      + '<div class="t2stage"><button class="t2nav" data-step="-1"'+(T2.idx>0?'':' disabled')+'>‹</button>'
      + '<div class="t2big" data-cid="'+c.id+'">'+staticCardHTML(c, (from && c.t!=='prop') ? from : null)+'</div>'
      + '<button class="t2nav" data-step="1"'+(T2.idx<n-1?'':' disabled')+'>›</button></div>'
      + '<div class="t2count">'+(T2.idx+1)+' / '+n+' · '+(from ? 'Your '+COLORS[from].label+' home' : 'Your hand')+'</div>'
      + '<div class="t2moves">'+moves.map(function(m, i){
          return '<button class="t2mv '+(m.why ? '' : (m.tone||'gold'))+'" data-mv="'+i+'"'+(m.why?' disabled':'')+'>'+esc(m.label)
            + '<small>'+esc(m.why || m.sub || '')+'</small></button>';
        }).join('')+'</div>';
  }
  function step(d){
    var j = T2.idx + d;
    if(j < 0 || j >= T2.list.length) return;
    T2.idx = j; sfx('tick'); haptic(4);
    drawInspect();
  }
  T2.step = step;
  function choose(i){
    var m = T2.moves && T2.moves[i];
    var c = current();
    if(!m || m.why || !c) return;
    close();
    if(m.now){ haptic(12); m.now(); return; }
    if(m.instant && m.targets.length===1){ haptic(12); m.targets[0].act(); return; }
    startAim(c, m, T2.ctx);
  }
  T2.choose = choose;

  var sw = null;
  insp.addEventListener('pointerdown', function(e){ sw = { x:e.clientX, y:e.clientY }; });
  insp.addEventListener('pointerup', function(e){
    if(!sw) return;
    var dx = e.clientX - sw.x, dy = e.clientY - sw.y; sw = null;
    if(Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)){
      step(dx < 0 ? 1 : -1);
      T2.swallowUntil = Date.now() + 350;   // the click that trails a swipe must not close it
    }
  });
  insp.addEventListener('click', function(e){
    e.stopPropagation();
    if(Date.now() < T2.swallowUntil) return;
    var t = e.target;
    var nav = t.closest && t.closest('.t2nav');
    if(nav){ if(!nav.disabled) step(+nav.getAttribute('data-step')); return; }
    var mv = t.closest && t.closest('.t2mv');
    if(mv){ if(!mv.disabled) choose(+mv.getAttribute('data-mv')); return; }
    if(t.closest && t.closest('.t2big')) return;   // tapping the card itself keeps it up
    sfx('back'); close();                          // tap outside the card: close
  });

  /* ---------------- aiming: only legal targets glow ---------------- */
  function targetEl(t){
    if(t.kind==='home') return homeEl(t.key);
    if(t.kind==='bank') return document.getElementById('mybank');
    if(t.kind==='opp') return oppEl(t.key);
    return null;
  }
  function clearGlow(){
    document.querySelectorAll('.t2glow').forEach(function(el){ el.classList.remove('t2glow','t2gold','t2red'); });
  }
  function glow(m){
    clearGlow();
    (m.targets||[]).forEach(function(t){
      var el = targetEl(t); if(!el || !el.classList) return;
      el.classList.add('t2glow', (m.tone==='coral' || t.kind==='opp') ? 't2red' : 't2gold');
    });
  }
  function startAim(c, m, ctx){
    T2.aim = { card:c, move:m, from: ctx && ctx.from };
    document.documentElement.classList.add('t2aiming');
    bar.innerHTML = '<div class="t2mini">'+staticCardHTML(c, (ctx && ctx.from && c.t!=='prop') ? ctx.from : null)+'</div>'
      + '<div><div class="t2bt1">'+esc(m.label)+'</div><div class="t2bt2">Tap a glowing '+(m.targets.some(function(t){ return t.kind==='opp'; }) ? 'player' : 'home')+'</div></div>'
      + '<button id="t2cancel">Cancel</button>';
    bar.classList.add('show');
    glow(m);
    sfx('pick'); haptic(8);
  }
  T2.startAim = startAim;
  function endAim(silent){
    T2.aim = null;
    document.documentElement.classList.remove('t2aiming');
    bar.classList.remove('show'); bar.innerHTML = '';
    clearGlow();
    if(!silent) sfx('back');
  }
  T2.cancel = function(){ endAim(false); };
  function aimStillValid(){
    var a = T2.aim; if(!a) return false;
    if(!canAct()) return false;
    if(a.from) return !!placedEntry(a.card.id);
    return !!findInHand(me(), a.card.id);
  }
  function hitTarget(node){
    var a = T2.aim; if(!a) return null;
    var ts = a.move.targets || [];
    for(var i=0;i<ts.length;i++){
      var el = targetEl(ts[i]);
      if(el && (el===node || (el.contains && el.contains(node)))) return ts[i];
    }
    return null;
  }
  T2.hit = function(i){   // tests and keyboards: fire target i of the held move
    var a = T2.aim; if(!a) return;
    var t = a.move.targets[i]; if(!t) return;
    endAim(true); haptic(12); t.act();
  };
  document.addEventListener('click', function(e){
    if(!T2.aim) return;
    if(typeof SUPPRESSTAP!=='undefined' && SUPPRESSTAP) return;
    var t = e.target;
    e.stopPropagation(); e.preventDefault();
    if(t.closest && t.closest('#t2cancel')){ endAim(false); return; }
    if(t.closest && t.closest('#t2bar')) return;
    var hit = hitTarget(t);
    if(hit){
      var el = targetEl(hit);
      if(el && el.classList){ el.classList.add('snapped'); setTimeout(function(){ if(el.classList) el.classList.remove('snapped'); }, 300); }
      endAim(true); haptic(12);
      hit.act();
      return;
    }
    // a tap anywhere else keeps the card held; the banner says how to let go
    if(bar.classList){ bar.classList.remove('zonepop'); void bar.offsetWidth; bar.classList.add('zonepop'); }
  }, true);

  /* ---------------- taps route to the inspect ---------------- */
  T2.tapHome = function(col, ev){
    if(T2.aim || MODE.type) return;
    if(Date.now() < T2.swallowUntil) return;
    var cards = me().props[col] || [];
    if(!cards.length) return;
    var t = ev && ev.target && ev.target.closest ? ev.target.closest('.t2c') : null;
    var id = t ? +t.getAttribute('data-cid') : cards[cards.length-1].id;
    var at = cards.findIndex(function(c){ return c.id===id; });
    open(cards, at < 0 ? cards.length-1 : at, { from: col });
  };
  function openHandAt(id){
    var hand = me().hand;
    var at = hand.findIndex(function(c){ return c.id===id; });
    if(at < 0) return;
    open(hand, at, { hand:true });
  }
  T2.tapHand = openHandAt;
  var _tapCard = tapCard;
  tapCard = function(id){
    if(MODE.type) return _tapCard.apply(this, arguments);   // discard picking and the modes stay as they were
    if(T2.aim) return;
    openHandAt(id);
  };
  var _notYourTurn = notYourTurn;
  notYourTurn = function(id){
    if(SUPPRESSTAP || MODE.type || T2.aim) return _notYourTurn.apply(this, arguments);
    openHandAt(id);   // look all you like; the buttons say why not yet
  };
  var _openInspect = openInspect;
  openInspect = function(c){
    if(!c || !findInHand(me(), c.id)) return _openInspect.apply(this, arguments);
    T2.openedByHold = true;
    openHandAt(c.id);
  };
  document.addEventListener('pointerup', function(){
    if(T2.openedByHold){ T2.openedByHold = false; T2.swallowUntil = Date.now() + 400; }
  });

  /* ---------------- shortcut 1: swipe a card up out of the hand ---------------- */
  var _buildZones = buildZones;
  buildZones = function(c){
    if(MODE.type==='pay' || MODE.type==='react') return _buildZones.apply(this, arguments);   // No Deal drags stay as they were
    DRAG.zones = [];
    var moves = movesFor(c, null).filter(function(m){ return !m.why; });
    var seen = [];
    moves.forEach(function(m){
      var ts = m.now ? [{ kind:'board', act:m.now }] : m.targets;
      ts.forEach(function(t){
        var el = t.kind==='board' ? document.getElementById('board') : targetEl(t);
        if(!el || seen.indexOf(el) > -1) return;
        seen.push(el);
        el.classList.add('droppable', 't2glow', (m.tone==='coral' || t.kind==='opp') ? 't2red' : 't2gold');
        DRAG.zones.push({ el: el, act: t.act, hint:'', rect: inflate(el.getBoundingClientRect(), 14) });
      });
    });
    if(!DRAG.zones.length){
      var all = movesFor(c, null);
      showPrompt((all[0] && all[0].why) || 'Nothing to do with this one', false);
    } else showPrompt(DRAG.zones.length===1 ? 'Let go — it plays' : 'Drop it on a glowing spot', false);
  };
  var _nearestZone = nearestZone;
  nearestZone = function(cx, cy, maxDist){
    var z = _nearestZone.apply(this, arguments);
    if(z) return z;
    // one legal play and a clear upward swipe: it just plays
    if(DRAG.active && DRAG.zones.length===1 && (DRAG.dy||0) < -50) return DRAG.zones[0];
    return null;
  };
  var _finishDrag = finishDrag;
  finishDrag = function(){
    DRAG.zones.forEach(function(z){ if(z.el && z.el.classList) z.el.classList.remove('t2glow','t2gold','t2red'); });
    var r = _finishDrag.apply(this, arguments);
    if(T2.aim) glow(T2.aim.move);
    return r;
  };

  /* ---------------- shortcut 2: hold a placed card ~0.3s, then drag ---------------- */
  var HOLD_MS = 300;
  function holdEnd(){
    var h = T2.hold; T2.hold = null;
    if(!h) return;
    clearTimeout(h.t);
    if(h.fly && h.fly.remove) h.fly.remove();
    if(h.src && h.src.classList) h.src.classList.remove('t2lift');
    if(h.live){ clearGlow(); hidePrompt(); }
    window.removeEventListener('pointermove', holdMove);
  }
  function holdArm(){
    var h = T2.hold; if(!h) return;
    var entry = placedEntry(h.id);
    if(!entry || !canAct()){ holdEnd(); return; }
    var m = movesFor(entry.card, entry.color)[0];
    T2.swallowUntil = Date.now() + 100000;   // whatever happens now, the trailing click is not a tap
    if(!m || m.why){
      haptic([6,30,6]); sfx('back');
      banner(m && m.why ? m.why.toUpperCase() : 'IT STAYS PUT', 'var(--warning-amber)');
      h.dead = true;
      return;
    }
    h.live = true; h.move = m;
    haptic(14); sfx('pick');
    var fly = document.createElement('div');
    fly.className = 't2fly';
    fly.innerHTML = staticCardHTML(entry.card, entry.card.t!=='prop' ? entry.color : null);
    fly.style.left = (h.x - 30) + 'px'; fly.style.top = (h.y - 45) + 'px';
    document.body.appendChild(fly);
    h.fly = fly;
    if(h.src && h.src.classList) h.src.classList.add('t2lift');
    glow(m);
    showPrompt('Drag it to a glowing home', false);
  }
  function holdMove(e){
    var h = T2.hold; if(!h) return;
    if(!h.live){
      if(!h.dead && Math.hypot(e.clientX-h.x, e.clientY-h.y) > 10) holdEnd();   // moving first is a scroll, not a hold
      return;
    }
    if(e.preventDefault) e.preventDefault();
    if(h.fly && h.fly.style){ h.fly.style.left = (e.clientX - 30) + 'px'; h.fly.style.top = (e.clientY - 45) + 'px'; }
  }
  function holdUp(e){
    var h = T2.hold; if(!h) return;
    if(h.dead || !h.live){
      if(h.dead) T2.swallowUntil = Date.now() + 400;
      else T2.swallowUntil = 0;
      holdEnd(); return;
    }
    var col = null;
    try{
      var under = document.elementFromPoint(e.clientX, e.clientY);
      var hm = under && under.closest && under.closest('#myprops .t2home');
      if(hm) col = hm.getAttribute('data-home');
    }catch(err){}
    var t = col && h.move.targets.find(function(x){ return x.key===col; });
    T2.swallowUntil = Date.now() + 400;
    holdEnd();
    if(t){ haptic(12); t.act(); }
    else { sfx('back'); renderAll(); }
  }
  T2.holdStart = function(id, x, y, src){
    if(!canAct() || T2.aim) return false;
    holdEnd();
    T2.hold = { id:id, x:x, y:y, src:src, live:false, t:setTimeout(holdArm, HOLD_MS) };
    window.addEventListener('pointermove', holdMove, { passive:false });
    return true;
  };
  T2.holdArm = holdArm; T2.holdUp = holdUp; T2.holdMove = holdMove;
  var mpEl = document.getElementById('myprops');
  if(mpEl) mpEl.addEventListener('pointerdown', function(e){
    var tc = e.target && e.target.closest ? e.target.closest('.t2c') : null;
    if(!tc || MODE.type) return;
    T2.swallowUntil = 0;
    T2.holdStart(+tc.getAttribute('data-cid'), e.clientX, e.clientY, tc);
  });
  document.addEventListener('pointerup', holdUp);
  document.addEventListener('pointercancel', function(){ if(T2.hold) T2.swallowUntil = 0; holdEnd(); });

  /* close the inspect when a mode takes over the screen (a payment, a No Deal window) */
  var _hudShow = hudShow;
  hudShow = function(){
    if(MODE.type && insp.classList.contains('show')) close();
    if(MODE.type && T2.aim) endAim(true);
    return _hudShow.apply(this, arguments);
  };

  try{ if(G && G.players) renderAll(); }catch(e){}
})();
