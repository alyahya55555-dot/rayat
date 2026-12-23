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
const TIME = { decide: 40, reveal: 10, q: 15, show: 8, end: 8, month: 25 };
const PLAN = { 40: [5, 8, 10, 10, 5], 50: [6, 10, 12, 13, 7], 60: [7, 12, 15, 16, 8], 90: [10, 18, 23, 25, 12] }; // دقائق كل شهر (والتتويج خارجها)

const ratio = (t, month, rnd) => { const p = clamp(t.q + DIFF[month], .03, .97); let c = 0; for (let i = 0; i < t.m; i++) if (rnd() < p) c++; return c / t.m; };

// ---------- عقل القائد ----------
const landValue = (S, r) => (r.type === 'castle' ? C.POINTS.castle : r.city ? C.POINTS.capital : 1) * 3 + (r.landmark === 'goldmine' ? 3 : r.landmark === 'port' ? 1.5 : r.landmark ? 1.2 : 0);
const enemiesNear = (S, r, t) => r.nb.map(j => S.regions[j]).filter(x => x.owner != null && x.owner !== t);
const threat = (S, r, t) => Math.max(0, ...enemiesNear(S, r, t).map(x => x.army - 1));
// تقدير نتيجة الهجوم بالقيم المتوقعة: كم سؤالًا يلزم، وكم يبقى من الجيش
function estimate(S, sim, t, from, to, army, hasCat) {
  const X = S.regions[to], me = sim.teams[t], fin = A.unlocked(S, 'final') ? C.FINAL_MULT : 1, pm = clamp(me.q + DIFF[Math.min(4, S.month)], .05, .95);
  const pd = X.owner == null ? (X.type === 'castle' ? C.CASTLE_P : C.NEUTRAL_P) : (me.smart > .5 ? clamp(sim.teams[X.owner].q + DIFF[Math.min(4, S.month)], .05, .95) : .6);
  const a = (C.POW + (hasCat ? C.CAT_POW : 0)) * fin * pm * (X.wall ? C.WALL : 1), d = (C.POW + (X.cat ? C.CAT_POW : 0)) * fin * pd;
  let n = army, def = X.army, k = 0; while (k < C.QUESTIONS && def > 0 && n > 0) { def -= a; n -= d; k++; }
  const win = def <= 0 && n > 0, margin = win ? n : -def;
  return { win, k, left: Math.max(0, n), def: Math.max(0, def), p: win ? clamp(.55 + .1 * (C.QUESTIONS - k) + .04 * n, .3, .95) : clamp(.25 - .05 * def, .02, .3), dmg: X.army - Math.max(0, def), margin };
}
function decide(S, sim, t, rnd) {
  const T = S.teams[t], me = sim.teams[t], st = me.style, P = { act: { k: 'charge' }, buys: [], moves: [] };
  const mine = A.lands(S, t), border = mine.filter(r => enemiesNear(S, r, t).length), seat = S.regions[T.cap];
  const W = { attack: 1, build: 1, grow: 1, save: 0 }; if (st === 'aggressive') { W.attack = 1.6; W.build = .5; } if (st === 'builder') { W.attack = .6; W.build = 1.6; W.grow = 1.3; } if (st === 'turtle') { W.attack = .3; W.build = 1.5; W.save = 1; }
  let gold = T.gold; const price = k => A.priceOf(S, t, k), army = {}; const Ar = id => army[id] != null ? army[id] : S.regions[id].army;
  // 1) النقل: من الداخل الآمن إلى أضعف حد
  if (border.length) { let moves = 0; const inner = mine.filter(r => !enemiesNear(S, r, t).length && r.army > 1).sort((a, b) => b.army - a.army);
    for (const r of inner) { if (moves >= C.MOVES) break; const dst = r.nb.map(j => S.regions[j]).filter(x => x.owner === t && enemiesNear(S, x, t).length).sort((a, b) => (threat(S, b, t) - Ar(b.id)) - (threat(S, a, t) - Ar(a.id)))[0] || (r.id !== seat.id ? null : null);
      if (!dst) continue; const n = Ar(r.id) - 1; if (n < 1) continue; P.moves.push({ from: r.id, to: dst.id, n }); army[r.id] = 1; army[dst.id] = Ar(dst.id) + n; moves++; } }
  // 2) اختيار العمل (يُحسب مع ما يمكن تجنيده على أرض الانطلاق)
  const solP = price('sol'), canBuy = Math.min(C.BUY_MAX, Math.floor(gold / solP)), opt = A.options(S, t, { moves: P.moves });
  const cand = [];
  opt.expand.forEach(id => cand.push({ v: (8 + landValue(S, S.regions[id])) * W.grow, act: { k: 'expand', r: id } }));
  const srcs = mine.filter(r => Ar(r.id) + canBuy >= C.MIN_ATTACK), wantCap = A.unlocked(S, 'capital');
  srcs.forEach(F => { const tg = F.nb.map(j => S.regions[j]).filter(X => X.owner !== t && (X.owner != null || X.army > 0));
    const seaT = F.landmark === 'port' && A.unlocked(S, 'sea') ? S.regions.filter(X => X.coast && X.owner !== t && (X.owner != null || X.army > 0) && !F.nb.includes(X.id)) : [];
    [...tg.map(X => [X, false]), ...seaT.map(X => [X, true])].forEach(([X, sea]) => {
      if (!A.unlocked(S, 'attack')) return; if (X.owner != null && (A.lands(S, X.owner).length === 1 || (A.isSeat(S, X) && !wantCap))) return;
      const needCat = (X.wall || X.type === 'castle') && A.unlocked(S, 'cat') && !F.cat && gold >= price('cat'), g2 = gold - (needCat ? price('cat') : 0), add = Math.min(C.BUY_MAX, Math.floor(g2 / solP));
      for (const extra of [0, add]) { const n = Ar(F.id) + extra - 1; if (n + 1 < C.MIN_ATTACK) continue; const e = estimate(S, sim, t, F.id, X.id, n, F.cat || needCat);
        const exposed = F.id === seat.id && wantCap ? threat(S, F, t) * .8 : threat(S, F, t) * .25;
        let v = (e.p * landValue(S, X) * 2.2 + (e.win ? 0 : e.dmg * .25) - (1 - e.p) * n * .35 - exposed - extra * .2) * W.attack + (X.owner != null && A.isSeat(S, X) ? S.teams[X.owner].gold * .25 * e.p : 0);
        if (!e.win && e.dmg < 1) v = -5;
        cand.push({ v, act: { k: 'attack', from: F.id, to: X.id, sea }, extra, cat: needCat }); if (!add) break; } }); });
  const pm = clamp(me.q + DIFF[Math.min(4, S.month)], .05, .95), danger = Math.max(0, ...border.map(r => threat(S, r, t) - Ar(r.id) * 1.2));
  cand.push({ v: C.GOLD_Q * pm * C.QUESTIONS * (C.CHARGE_MULT - 1) * .6 + danger * .5 + W.save * 2 + (gold < solP * 2 ? 1 : 0), act: { k: 'charge' } });
  cand.forEach(c => { c.v += (rnd() - .5) * 3 * (1 - me.smart); });
  const best = cand.sort((a, b) => b.v - a.v)[0]; P.act = best.act;
  // 3) الشراء
  if (best.act.k === 'attack') { if (best.cat) { P.buys.push({ k: 'cat', r: best.act.from }); gold -= price('cat'); } if (best.extra) { P.buys.push({ k: 'sol', r: best.act.from, n: best.extra }); gold -= best.extra * solP; } }
  let sol = P.buys.filter(b => b.k === 'sol').reduce((a, b) => a + b.n, 0);
  const weak = border.slice().sort((a, b) => (threat(S, b, t) - Ar(b.id)) * (1 + landValue(S, b) * .1) - (threat(S, a, t) - Ar(a.id)) * (1 + landValue(S, a) * .1));
  for (const r of weak) { const gap = threat(S, r, t) - Ar(r.id); if (gap < -1) continue;
    if (A.unlocked(S, 'wall') && !r.wall && gold >= price('wall') && (r.id === seat.id || landValue(S, r) >= 4 || W.build > 1.2) && gap > -1 && rnd() < .5 * W.build) { P.buys.push({ k: 'wall', r: r.id }); gold -= price('wall'); continue; }
    const n = Math.min(C.BUY_MAX - sol, Math.floor(gold / solP), Math.max(1, Math.ceil(gap + 1))); if (n > 0 && best.act.from !== r.id) { P.buys.push({ k: 'sol', r: r.id, n }); gold -= n * solP; sol += n; } }
  const reserve = st === 'turtle' ? 0 : st === 'builder' ? 2 : 4; // ما زاد يُجنَّد في العاصمة أو على الحد
  { const n = Math.min(C.BUY_MAX - sol, Math.floor((gold - reserve) / solP)); if (n > 0 && S.week > 0) { const r = (weak[0] && rnd() < .6 ? weak[0] : seat); P.buys.push({ k: 'sol', r: r.id, n }); gold -= n * solP; } }
  // دمج شراء الجنود على الأرض نفسها
  const m = {}; P.buys = P.buys.filter(b => { if (b.k !== 'sol') return true; if (m[b.r]) { m[b.r].n += b.n; return false; } m[b.r] = b; return true; });
  if (A.validate(S, t, P)) { const Q = { act: P.act, buys: [], moves: P.moves }; if (!A.validate(S, t, Q)) return Q; const Z = { act: { k: 'charge' }, buys: [], moves: [] }; return Z; }
  return P;
}

// ---------- مسابقة واحدة ----------
function play(sc, seed) {
  const rnd = rng(seed), n = sc.teams.length, M = RayatMap.build(n, 1 + seed % 40), S = A.setup(M, sc.teams.map((t, i) => ({ name: 'ف' + (i + 1), color: '#000' })), { seed });
  const sim = { teams: sc.teams }, mins = PLAN[sc.min || 60], st = { rounds: 0, battles: 0, bq: 0, conq: 0, held: 0, rep: 0, field: 0, acts: [0, 0, 0], actsM: mins.map(() => [0, 0, 0]), capFalls: 0, lead: 0, maxArmy: 0, quiet: 0, sec: 0, errs: [], dbl: 0, neutralConq: 0, withdraws: 0 };
  let leader = -1, half = null, tUsed = 0; const total = mins.reduce((a, b) => a + b, 0) * 60;
  for (let mo = 0; mo < 5; mo++) {
    if (mo) { A.setMonth(S, mo); tUsed += TIME.month; }
    const end = mins.slice(0, mo + 1).reduce((a, b) => a + b, 0) * 60;
    while (tUsed < end - 45) {
      A.startRound(S); for (let t = 0; t < n; t++) { try { A.plan(S, t, decide(S, sim, t, rnd)); } catch (e) { st.errs.push('plan: ' + e.message); } }
      const R = A.reveal(S); st.rounds++; R.battles.forEach(B => { st.battles++; if (B.kind === 'field') st.field++; if (B.sides.length > 1 && B.kind === 'land') st.dbl++; });
      S.teams.forEach(T => { const k = R.plans[T.id].act.k, i = k === 'expand' ? 0 : k === 'attack' ? 1 : 2; st.acts[i]++; st.actsM[mo][i]++; });
      if (!R.battles.length) st.quiet++;
      let t = TIME.decide + TIME.reveal + TIME.end;
      for (let q = 0; q < R.nQ; q++) { const open = R.battles.filter(B => !B.done).length; st.bq += open; const o = A.ask(S, sc.teams.map(tm => ratio(tm, mo, rnd))); t += TIME.q + TIME.show;
        o.battles.forEach(b => { if (!b.out) return; if (b.out.t === 'conquer') { st.conq++; if (b.def == null && b.kind === 'land') st.neutralConq++; if (b.out.capital) st.capFalls++; } else if (b.out.t === 'held') st.held++; else if (b.out.t === 'repelled') st.rep++; }); }
      const e = A.endRound(S); e.battles.forEach(b => { if (b.out && b.out.t === 'held') st.held++; });
      tUsed += t; const err = A.check(S); if (err.length) st.errs.push(...err);
      const scs = S.teams.map(T => A.score(S, T.id)), top = Math.max(...scs), li = scs.indexOf(top); if (scs.filter(x => x === top).length === 1 && li !== leader) { if (leader >= 0) st.lead++; leader = li; }
      st.maxArmy = Math.max(st.maxArmy, ...S.regions.map(r => r.army));
      if (!half && tUsed >= total / 2) half = scs.slice();
    }
  }
  const f = A.finish(S); if (f.tie) { let g = 0; while (!S.done && g++ < 20) { const c = f.tie[Math.floor(rnd() * f.tie.length)]; A.tiePoint(S, c); } }
  const scs = S.teams.map(T => A.score(S, T.id)), castle = S.regions.find(r => r.type === 'castle');
  return { S, st, scs, half: half || scs, winner: S.winner, tie: !!f.tie, castle: castle.owner, lands: S.teams.map(T => A.lands(S, T.id).length), sold: S.teams.map(T => A.soldiers(S, T.id)), gold: S.teams.map(T => T.gold), sec: tUsed };
}

// ---------- السيناريوهات ----------
const T = (q, style = 'balanced', smart = .7, m = 4) => ({ q, style, smart, m });
const SCEN = {
  'فريقان متكافئان': { teams: [T(.6), T(.6)] },
  'ثلاثة متكافئون': { teams: [T(.6), T(.6), T(.6)] },
  'أربعة متكافئون': { teams: [T(.6), T(.6), T(.6), T(.6)] },
  'خمسة متكافئون': { teams: [T(.6), T(.6), T(.6), T(.6), T(.6)] },
  'ستة متكافئون': { teams: [T(.6), T(.6), T(.6), T(.6), T(.6), T(.6)] },
  'أربعة: قوي ومتوسطان وضعيف': { teams: [T(.75), T(.6), T(.6), T(.42)] },
  'أربعة: أساليب مختلفة': { teams: [T(.6, 'aggressive'), T(.6, 'builder'), T(.6, 'turtle'), T(.6, 'balanced')] },
  'أربعة: هجومي عارف ضد بانين': { teams: [T(.7, 'aggressive'), T(.6, 'builder'), T(.6, 'builder'), T(.6, 'builder')] },
  'ستة: متفاوتون': { teams: [T(.75), T(.65), T(.6), T(.55), T(.5), T(.4)] },
  'أربعة: فرق كبيرة (10 أعضاء)': { teams: [T(.6, 'balanced', .7, 10), T(.6, 'balanced', .7, 10), T(.6, 'balanced', .7, 10), T(.6, 'balanced', .7, 10)] },
  'أربعة: فرق صغيرة (عضوان)': { teams: [T(.6, 'balanced', .7, 2), T(.6, 'balanced', .7, 2), T(.6, 'balanced', .7, 2), T(.6, 'balanced', .7, 2)] },
  'أربعة: 40 دقيقة': { min: 40, teams: [T(.6), T(.6), T(.6), T(.6)] },
  'أربعة: 90 دقيقة': { min: 90, teams: [T(.6), T(.6), T(.6), T(.6)] }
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
    res[name] = r; console.log('\n■ ' + name); for (const k in r) console.log('   ' + k + ': ' + r[k]);
    if (process.env.MONTHS) { const am = sc.teams.length && G[0].st.actsM.map((_, mo) => [0, 1, 2].map(i => G.reduce((a, x) => a + x.st.actsM[mo][i], 0))); console.log('   بالشهور (توسّع/هجوم/شحن): ' + am.map(a => a.map(v => pct(v, a.reduce((x, y) => x + y, 0))).join('/')).join(' · ')); }
  }
  if (process.env.OUT) require('fs').writeFileSync(process.env.OUT, JSON.stringify(res, null, 1));
  console.log('\nالأخطاء: ' + errs); process.exit(errs ? 1 : 0);
}
module.exports = { play, decide, SCEN, PLAN, TIME, ratio, rng };
