// رايات — «حرب الجيوش»: محاكاة المسابقات الآلية لضبط الأرقام. فرق بمستويات معرفة وأساليب مختلفة، وزمن واقعي لكل خطوة.
// الاستعمال: node game/armies-sim.js [عدد المسابقات لكل سيناريو] [اسم سيناريو]   ·   CFG_PATCH='{"POW":5}' لتجربة رقم
const path = require('path');
global.d3 = require(path.join(__dirname, '../r3d/node_modules/d3-delaunay'));
require('../proto/rayat-map.js');
const A = require('./armies.js'), C = A.CFG;
if (process.env.CFG_PATCH) { const P = JSON.parse(process.env.CFG_PATCH); for (const k in P) { if (P[k] && typeof P[k] === 'object' && !Array.isArray(P[k])) Object.assign(C[k], P[k]); else C[k] = P[k]; } }

const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const DIFF = [.12, .08, 0, -.05, -.08]; // الأسئلة تصعب مع الشهور
// زمن الجولة بالثواني (تقدير يُقاس لاحقًا في مسابقة تجريبية)
const TIME = { decide: 40, reveal: 8, march: 2, q: 15, show: 4, strike: 4, end: 6, month: 25 }; // march و strike لكل معركة
const PLAN = { 40: [5, 8, 10, 10, 5], 50: [6, 10, 12, 13, 7], 60: [7, 12, 15, 16, 8], 90: [10, 18, 23, 25, 12] }; // دقائق كل شهر (والتتويج خارجها)

const ratio = (t, month, rnd) => { const p = clamp(t.q + DIFF[month], .03, .97); let c = 0; for (let i = 0; i < t.m; i++) if (rnd() < p) c++; return c / t.m; };

// ---------- عقل القائد ----------
// كل شيء يُقوَّم بالنقاط: الأرض بنقاطها، والجندي بجزء من أرض (ويتلاشى في آخر الجولات)، والذهب بما يشتريه
const PTS = r => r.type === 'castle' ? C.POINTS.castle : r.city ? C.POINTS.capital : 1;
const enemiesNear = (S, r, t) => r.nb.map(j => S.regions[j]).filter(x => x.owner != null && x.owner !== t);
const share = (m, p, rnd) => { let c = 0; for (let i = 0; i < m; i++) if (rnd() < p) c++; return c / m; };
// تقدير المعركة بعيّنات سريعة: احتمال الفتح في هذه الجولة، وخسائر الطرفين
function forecast(S, sim, t, X, n, hasCat, rnd, K = 10) {
  const mo = Math.min(4, S.month), me = sim.teams[t], fin = A.unlocked(S, 'final') ? C.FINAL_MULT : 1, d = X.owner, pm = clamp(me.q + DIFF[mo], .05, .95);
  const od = d == null ? null : sim.teams[d], pd = od ? clamp((me.smart > .5 ? od.q : .6) + DIFF[mo], .05, .95) : 0;
  const obs = d != null && (X.landmark === 'observatory' || X.nb.some(j => S.regions[j].owner === d && S.regions[j].landmark === 'observatory')) ? C.OBS_POW : 0;
  const powA = (C.POW + (hasCat ? C.CAT_POW : 0)) * fin, powD = (C.POW + (X.cat ? C.CAT_POW : 0) + obs) * fin;
  let win = 0, win2 = 0, la = 0, ld = 0;
  for (let k = 0; k < K; k++) { let a = n, df = X.army, la1 = null, ld1 = null;
    for (let q = 0; q < C.QUESTIONS * 2 && a > 0 && df > 0; q++) { if (q === C.QUESTIONS) { la1 = n - a; ld1 = X.army - df; }
      const ra = share(me.m, pm, rnd), rd = od ? share(od.m, pd, rnd) : X.type === 'castle' ? C.CASTLE_P : C.NEUTRAL_P;
      const ha = Math.round(powA * ra * (X.wall ? C.WALL : 1)), hd = Math.round(powD * rd);
      a -= Math.min(a, hd + (ra < C.PANIC ? C.PANIC_LOSS : 0)); df -= Math.min(df, ha + (od && rd < C.PANIC ? C.PANIC_LOSS : 0)); }
    const won = df <= 0 && a > 0; if (la1 == null) { la1 = n - a; ld1 = X.army - Math.max(0, df); if (won) win++; } if (won) win2++; la += la1; ld += ld1; }
  return { p: win / K, p2: win2 / K, la: la / K, ld: ld / K };
}
function decide(S, sim, t, rnd) {
  const T = S.teams[t], me = sim.teams[t], st = me.style, mo = Math.min(4, S.month), left = sim.left == null ? 20 : sim.left, P = { act: { k: 'charge' }, buys: [], moves: [] };
  const mine = A.lands(S, t), seat = S.regions[T.cap], solP = A.priceOf(S, t, 'sol'), price = k => A.priceOf(S, t, k);
  const vS = .16 * Math.min(1, (left + 1) / 6), vG = vS / solP, pm = clamp(me.q + DIFF[mo], .05, .95);
  const scs = S.teams.map(x => A.score(S, x.id)), top = Math.max(...scs), army = {}; const Ar = id => army[id] != null ? army[id] : S.regions[id].army;
  const border = mine.filter(r => enemiesNear(S, r, t).length), threatOf = r => Math.max(0, ...enemiesNear(S, r, t).map(x => x.army - 1));
  const canFall = r => mine.length > 1 && !(r.id === seat.id && !A.unlocked(S, 'capital'));
  if (st === 'naive') { // قائد بلا خطة: يختار عشوائيًا مما يجوز، ويجنّد بما معه
    const at = mine[Math.floor(rnd() * mine.length)], n = Math.min(C.BUY_MAX, Math.floor(T.gold / solP), A.capOf(at) - at.army); if (n > 0 && rnd() < .7) P.buys.push({ k: 'sol', r: at.id, n });
    const o = A.options(S, t, P), pool = []; if (o.expand.length) pool.push('e', 'e'); if (o.attack.length) pool.push('a', 'a'); pool.push('c');
    const k = pool[Math.floor(rnd() * pool.length)]; if (k === 'e') P.act = { k: 'expand', r: o.expand[Math.floor(rnd() * o.expand.length)] }; if (k === 'a') { const a = o.attack[Math.floor(rnd() * o.attack.length)]; P.act = { k: 'attack', from: a.from, to: a.to, sea: !!a.sea }; }
    return P; }
  // 1) النقل: من الداخل الآمن نحو الحد
  if (border.length) { const dist = {}; let fr = border.map(r => r.id); fr.forEach(id => { dist[id] = 0; }); let d = 0; while (fr.length) { d++; const nx = []; fr.forEach(id => S.regions[id].nb.forEach(j => { if (S.regions[j].owner === t && dist[j] == null) { dist[j] = d; nx.push(j); } })); fr = nx; }
    mine.filter(r => dist[r.id] > 0 && r.army > 1).sort((a, b) => b.army - a.army).slice(0, C.MOVES).forEach(r => { const to = r.nb.map(j => S.regions[j]).filter(x => x.owner === t && dist[x.id] < dist[r.id]).sort((a, b) => threatOf(b) - Ar(b.id) - (threatOf(a) - Ar(a.id)))[0]; if (!to) return; const n = Math.min(Ar(r.id) - (r.id === seat.id && A.unlocked(S, 'capital') ? 4 : 1), A.capOf(to) - Ar(to.id)); if (n < 1) return; P.moves.push({ from: r.id, to: to.id, n }); army[r.id] = Ar(r.id) - n; army[to.id] = Ar(to.id) + n; }); }
  // 2) العمل
  const agg = me.agg != null ? me.agg : st === 'aggressive' ? 1.2 : st === 'builder' ? .55 : st === 'turtle' ? (mo >= 4 ? .7 : .35) : .7, cand = []; // المتوازن = الجرأة التي لا يغلبها أجرأ منها ولا أحذر (قِيست)
  if (A.unlocked(S, 'expand')) S.regions.forEach(r => { if (A.canExpand(S, t, r.id)) cand.push({ v: 1 + .15 * enemiesNear(S, r, t).length + .1 * r.nb.filter(j => S.regions[j].owner == null).length, act: { k: 'expand', r: r.id } }); });
  if (A.unlocked(S, 'attack')) mine.forEach(F => {
    const tg = F.nb.map(j => [S.regions[j], false]); if (F.landmark === 'port' && A.unlocked(S, 'sea')) S.regions.forEach(X => { if (X.coast && !F.nb.includes(X.id)) tg.push([X, true]); });
    tg.forEach(([X, sea]) => { if (X.owner === t || (X.owner == null && X.army === 0) || (X.type === 'castle' && !A.unlocked(S, 'castle'))) return; if (X.owner != null && (A.lands(S, X.owner).length === 1 || (A.isSeat(S, X) && !A.unlocked(S, 'capital')))) return;
      const wantCat = (X.wall || X.army >= 8) && A.unlocked(S, 'cat') && !F.cat && T.gold >= price('cat'), g2 = T.gold - (wantCat ? price('cat') : 0), add = Math.max(0, Math.min(C.BUY_MAX, Math.floor(g2 / solP), A.capOf(F) - Ar(F.id)));
      new Set([0, Math.ceil(add / 2), add]).forEach(extra => { const n = Ar(F.id) + extra - 1; if (n + 1 < C.MIN_ATTACK) return;
        const f = forecast(S, sim, t, X, n, F.cat || wantCat, rnd), d = X.owner, rival = d == null ? 0 : (scs[d] >= top && scs[t] < top ? 1 : scs[d] >= scs[t] ? .7 : .45);
        const hold = clamp(.92 - .05 * enemiesNear(S, X, t).length, .6, .92), loot = d != null && A.isSeat(S, X) ? Math.floor(S.teams[d].gold * C.LOOT) : 0;
        const perk = X.landmark === 'goldmine' || X.type === 'castle' ? Math.min(left, 12) * 2 * vG : X.landmark ? .25 : 0;
        const exposed = canFall(F) ? Math.min(.6, (F.id === seat.id ? .25 : .1) * enemiesNear(S, F, t).filter(x => x.army >= C.MIN_ATTACK).length) * (PTS(F) + (F.id === seat.id ? T.gold * C.LOOT * vG + .5 : 0)) : 0;
        const BASH = +process.env.BASH || 1, bash = d != null && scs[d] >= top && top - scs[t] >= 2 ? 1 + BASH * me.smart : 1, prize = PTS(X) * hold * bash + perk + (C.SPOILS + (X.wall ? C.SALVAGE : 0) + loot) * vG + (X.cat ? .3 : 0), siege = left >= 2 ? (f.p2 - f.p) * (d == null ? .55 : .3) : 0;
        let v = (f.p + siege) * prize + f.ld * vS * rival - f.la * vS * (1 + siege) - exposed - (wantCat ? price('cat') * vG * .3 : 0);
        cand.push({ v: v * agg, act: { k: 'attack', from: F.id, to: X.id, sea }, extra, cat: wantCat }); }); }); });
  const danger = Math.max(0, ...border.map(r => (threatOf(r) - Ar(r.id) * 1.5) * PTS(r))) * .03;
  cand.push({ v: C.GOLD_Q * pm * 2.6 * (C.CHARGE_MULT - 1) * vG + danger + (st === 'turtle' ? .15 : 0) + .02, act: { k: 'charge' } });
  cand.forEach(c => { c.v += (rnd() - .5) * .5 * (1 - me.smart); });
  const best = cand.sort((a, b) => b.v - a.v)[0]; P.act = best.act;
  // 3) الشراء
  let gold = T.gold, sol = 0; const buySol = (id, n) => { n = Math.min(n, C.BUY_MAX - sol, Math.floor(gold / solP), A.capOf(S.regions[id]) - Ar(id)); if (n < 1) return; const b = P.buys.find(x => x.k === 'sol' && x.r === id); if (b) b.n += n; else P.buys.push({ k: 'sol', r: id, n }); gold -= n * solP; sol += n; army[id] = Ar(id) + n; };
  if (best.act.k === 'attack') { if (best.cat) { P.buys.push({ k: 'cat', r: best.act.from }); gold -= price('cat'); } buySol(best.act.from, best.extra); }
  const defW = st === 'builder' || st === 'turtle' ? 1.3 : st === 'aggressive' ? .7 : 1;
  border.slice().sort((a, b) => PTS(b) - PTS(a) || threatOf(b) - threatOf(a)).forEach(r => { if (best.act.k === 'attack' && best.act.from === r.id) return; const th = threatOf(r); if (th < 2) return;
    const big = PTS(r) > 1 && canFall(r);
    if (canFall(r) && A.unlocked(S, 'wall') && !r.wall && gold >= price('wall') && th >= (big ? 3 : 5) && Ar(r.id) >= (big ? 2 : 3) && rnd() < (big ? .9 : .45) * defW) { P.buys.push({ k: 'wall', r: r.id }); gold -= price('wall'); }
    const want = Math.round(clamp(th * (big ? .7 : .4) * defW, 2, big ? 12 : 6)); if (Ar(r.id) < want) buySol(r.id, want - Ar(r.id)); });
  const keep = left <= 2 ? 0 : st === 'turtle' ? 0 : st === 'builder' ? 2 : 3; // ما زاد يُجنَّد عند أقوى جيش على الحد (أو في العاصمة)
  if (gold - keep >= solP) { const room = r => A.capOf(r) - Ar(r.id), base = border.filter(r => room(r) > 0 && !(best.act.k === 'attack' && best.act.from === r.id)).sort((a, b) => Ar(b.id) - Ar(a.id))[0] || (room(seat) > 0 ? seat : mine.filter(r => room(r) > 0)[0]); if (base) buySol(base.id, Math.floor((gold - keep) / solP)); }
  if (A.validate(S, t, P)) { const Q = { act: P.act, buys: [], moves: P.moves }; if (!A.validate(S, t, Q)) return Q; return { act: { k: 'charge' }, buys: [], moves: [] }; }
  return P;
}

// ---------- مسابقة واحدة ----------
function play(sc, seed) {
  const rnd = rng(seed), n = sc.teams.length, order = sc.teams.map((_, i) => i); if (sc.shuffle) for (let i = n - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
  sc = { min: sc.min, teams: order.map(i => sc.teams[i]) }; const M = RayatMap.build(n, 1 + seed % 40), S = A.setup(M, sc.teams.map((t, i) => ({ name: 'ف' + (i + 1), color: '#000' })), { seed });
  const sim = { teams: sc.teams }, mins = PLAN[sc.min || 60], st = { rounds: 0, battles: 0, bq: 0, conq: 0, held: 0, rep: 0, field: 0, acts: [0, 0, 0], actsM: mins.map(() => [0, 0, 0]), capFalls: 0, lead: 0, maxArmy: 0, quiet: 0, sec: 0, errs: [], dbl: 0, neutralConq: 0, withdraws: 0, long: 0, def0: 0, atk0: 0, castleAt: null, big: 0, snap: [], lost: sc.teams.map(() => 0), won: sc.teams.map(() => 0), atkOn: sc.teams.map(() => 0) };
  let leader = -1, half = null, tUsed = 0; const total = mins.reduce((a, b) => a + b, 0) * 60;
  for (let mo = 0; mo < 5; mo++) {
    if (mo) { st.snap.push(S.teams.map(T => A.score(S, T.id))); A.setMonth(S, mo); tUsed += TIME.month; }
    const end = mins.slice(0, mo + 1).reduce((a, b) => a + b, 0) * 60;
    while (tUsed < end - 45) {
      sim.left = Math.round((total - tUsed) / 115);
      A.startRound(S); for (let t = 0; t < n; t++) { try { A.plan(S, t, decide(S, sim, t, rnd)); } catch (e) { st.errs.push('plan: ' + e.message); } }
      const R = A.reveal(S); st.rounds++; R.battles.forEach(B => { st.battles++; if (B.kind === 'land' && B.def != null) st.atkOn[B.def]++; if (B.kind === 'land') { st.def0 += B.def0; st.atk0 += B.sides.reduce((a, x) => a + x.n, 0); if (B.def0 >= 4) st.big++; } if (B.kind === 'field') st.field++; if (B.sides.length > 1 && B.kind === 'land') st.dbl++; });
      S.teams.forEach(T => { const k = R.plans[T.id].act.k, i = k === 'expand' ? 0 : k === 'attack' ? 1 : 2; st.acts[i]++; st.actsM[mo][i]++; });
      if (!R.battles.length) st.quiet++;
      let t = TIME.decide + TIME.reveal + TIME.march * R.battles.length + TIME.end;
      for (let q = 0; q < R.nQ; q++) { const open = R.battles.filter(B => !B.done).length; st.bq += open; if (q === 1) st.long += open; const o = A.ask(S, sc.teams.map(tm => ratio(tm, mo, rnd))); t += TIME.q + TIME.show + TIME.strike * open;
        o.battles.forEach(b => { if (!b.out) return; if (b.out.t === 'conquer') { st.conq++; if (b.def == null && b.kind === 'land') st.neutralConq++; if (b.out.capital) st.capFalls++; } else if (b.out.t === 'held') st.held++; else if (b.out.t === 'repelled') st.rep++; }); }
      R.battles.forEach(B => { B._q = 0; });
      const e = A.endRound(S); e.battles.forEach(b => { if (b.out && b.out.t === 'held') st.held++; });
      if (st.castleAt == null && S.regions.find(r => r.type === 'castle').owner != null) st.castleAt = mo;
      tUsed += t; const err = A.check(S); if (err.length) st.errs.push(...err);
      const scs = S.teams.map(T => A.score(S, T.id)), top = Math.max(...scs), li = scs.indexOf(top); if (scs.filter(x => x === top).length === 1 && li !== leader) { if (leader >= 0) st.lead++; leader = li; }
      st.maxArmy = Math.max(st.maxArmy, ...S.regions.map(r => r.army));
      if (!half && tUsed >= total / 2) half = scs.slice();
    }
  }
  const f = A.finish(S); if (f.tie) { let g = 0; while (!S.done && g++ < 20) { const c = f.tie[Math.floor(rnd() * f.tie.length)]; A.tiePoint(S, c); } }
  const scs = S.teams.map(T => A.score(S, T.id)), castle = S.regions.find(r => r.type === 'castle');
  const back = a => { const o = []; a.forEach((v, seat) => { o[order[seat]] = v; }); return o; };
  return { S, st, order, seatWin: S.winner, scs: back(scs), half: back(half || scs), winner: order[S.winner], lands0: 0, tie: !!f.tie, castle: castle.owner, lands: back(S.teams.map(T => A.lands(S, T.id).length)), sold: S.teams.map(T => A.soldiers(S, T.id)), gold: S.teams.map(T => T.gold), sec: tUsed };
}

// ---------- السيناريوهات ----------
const T = (q, style = 'balanced', smart = .7, m = 4) => ({ q, style, smart, m });
const E = () => T(.6);
const SCEN = {
  'فريقان متكافئان': { teams: [E(), E()] },
  'ثلاثة متكافئون': { teams: [E(), E(), E()] },
  'أربعة متكافئون': { teams: [E(), E(), E(), E()] },
  'خمسة متكافئون': { teams: [E(), E(), E(), E(), E()] },
  'ستة متكافئون': { teams: [E(), E(), E(), E(), E(), E()] },
  'معرفة متفاوتة': { shuffle: true, teams: [T(.45), T(.55), T(.65), T(.75)] },
  'قوي ومتوسطان وضعيف': { shuffle: true, teams: [T(.75), T(.6), T(.6), T(.42)] },
  'حنكة ضد معرفة': { shuffle: true, teams: [T(.52, 'balanced', 1), T(.64, 'balanced', .2), T(.64, 'balanced', .2), T(.64, 'balanced', .2)] },
  'أساليب مختلفة': { shuffle: true, teams: [T(.6, 'aggressive'), T(.6, 'builder'), T(.6, 'turtle'), T(.6, 'balanced')] },
  'أحجام الفرق': { shuffle: true, teams: [T(.6, 'balanced', .7, 2), T(.6, 'balanced', .7, 4), T(.6, 'balanced', .7, 7), T(.6, 'balanced', .7, 12)] },
  'فريق لا يجاوب': { shuffle: true, teams: [T(.03), E(), E(), E()] },
  'قادة بلا خطة': { teams: [T(.6, 'naive'), T(.6, 'naive'), T(.6, 'naive'), T(.6, 'naive')] },
  'قائد بلا خطة بين حاذقين': { shuffle: true, teams: [T(.6, 'naive'), E(), E(), E()] },
  'ستة متفاوتون': { shuffle: true, teams: [T(.75), T(.65), T(.6), T(.55), T(.5), T(.4)] },
  'أربعة: 40 دقيقة': { min: 40, teams: [E(), E(), E(), E()] },
  'أربعة: 90 دقيقة': { min: 90, teams: [E(), E(), E(), E()] }
};

if (require.main === module) {
  const N = +process.argv[2] || 100, only = process.argv[3], pct = (a, b) => b ? Math.round(a / b * 100) + '٪' : '–', avg = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0, f1 = v => (Math.round(v * 10) / 10).toString();
  let errs = 0; const res = {};
  for (const name in SCEN) { if (only && !name.includes(only)) continue; const sc = SCEN[name], n = sc.teams.length, G = [];
    for (let g = 0; g < N; g++) G.push(play(sc, 1000 + g * 7919 + n));
    const wins = sc.teams.map((_, i) => G.filter(x => x.winner === i).length), sum = k => G.reduce((a, x) => a + x.st[k], 0), acts = [0, 1, 2].map(i => G.reduce((a, x) => a + x.st.acts[i], 0)), at = acts.reduce((a, b) => a + b, 0);
    const halfLead = G.filter(x => { const m = Math.max(...x.half); return x.half.filter(v => v === m).length === 1 && x.half.indexOf(m) === x.winner; }).length;
    const lastUp = G.filter(x => { const m = Math.min(...x.half), i = x.half.indexOf(m), rank = x.scs.filter(v => v > x.scs[i]).length; return rank < n - 1; }).length;
    const one = G.reduce((a, x) => a + x.lands.filter(v => v === 1).length, 0), e = G.reduce((a, x) => a + x.st.errs.length, 0); errs += e;
    const r = { فوز: wins.map(w => pct(w, N)).join(' '), جولات: f1(avg(G.map(x => x.st.rounds))), معارك: f1(sum('battles') / N), 'أسئلة/معركة': f1(sum('bq') / Math.max(1, sum('battles'))), 'فتح/صمود/اندحار': [sum('conq'), sum('held'), sum('rep')].map(v => pct(v, sum('battles'))).join(' '),
      'توسّع/هجوم/شحن': acts.map(v => pct(v, at)).join(' '), 'جولات هادئة': pct(sum('quiet'), sum('rounds')), 'سقوط عواصم': f1(sum('capFalls') / N), 'القلعة أُخذت': pct(G.filter(x => x.castle != null).length, N), 'تبدّل الصدارة': f1(sum('lead') / N),
      'متصدر المنتصف يفوز': pct(halfLead, N), 'أخير المنتصف يتقدم': pct(lastUp, N), 'فرق بأرض واحدة': f1(one / N), 'نقاط النهاية': f1(avg(G.map(x => Math.max(...x.scs)))) + '/' + f1(avg(G.map(x => Math.min(...x.scs)))), 'أكبر جيش': Math.max(...G.map(x => x.st.maxArmy)), تعادل: pct(G.filter(x => x.tie).length, N), أخطاء: e };
    r['معارك تطول'] = pct(sum('long'), sum('battles')); r['حامية/مهاجم'] = f1(sum('def0') / Math.max(1, sum('battles') - sum('field'))) + '/' + f1(sum('atk0') / Math.max(1, sum('battles') - sum('field'))); r['جنود النهاية'] = f1(avg(G.map(x => avg(x.sold)))); r['ذهب النهاية'] = f1(avg(G.map(x => avg(x.gold)))); r['شهر القلعة'] = f1(avg(G.filter(x => x.st.castleAt != null).map(x => x.st.castleAt + 1)));
    res[name] = r;
    if (process.env.BRIEF) { console.log(name.padEnd(30) + ' فوز ' + r['فوز'] + ' | جولات ' + r['جولات'] + ' معارك ' + r['معارك'] + ' تطول ' + r['معارك تطول'] + ' فتح ' + r['فتح/صمود/اندحار'].split(' ')[0] + ' | ت/هـ/ش ' + r['توسّع/هجوم/شحن'] + ' | قلعة ' + r['القلعة أُخذت'] + '@' + r['شهر القلعة'] + ' عواصم ' + r['سقوط عواصم'] + ' | صدارة ' + r['تبدّل الصدارة'] + ' منتصف ' + r['متصدر المنتصف يفوز'] + ' | جيش ' + r['أكبر جيش'] + ' جنود ' + r['جنود النهاية'] + ' ذهب ' + r['ذهب النهاية'] + ' ح/م ' + r['حامية/مهاجم'] + ' | نقاط ' + r['نقاط النهاية'] + ' تعادل ' + r['تعادل'] + (e ? ' أخطاء ' + e : '')); continue; }
    console.log('\n■ ' + name); for (const k in r) console.log('   ' + k + ': ' + r[k]);
    if (process.env.MONTHS) { const am = sc.teams.length && G[0].st.actsM.map((_, mo) => [0, 1, 2].map(i => G.reduce((a, x) => a + x.st.actsM[mo][i], 0))); console.log('   بالشهور (توسّع/هجوم/شحن): ' + am.map(a => a.map(v => pct(v, a.reduce((x, y) => x + y, 0))).join('/')).join(' · ')); }
  }
  if (process.env.OUT) require('fs').writeFileSync(process.env.OUT, JSON.stringify(res, null, 1));
  console.log('\nالأخطاء: ' + errs); process.exit(errs ? 1 : 0);
}
module.exports = { play, decide, SCEN, PLAN, TIME, ratio, rng };
