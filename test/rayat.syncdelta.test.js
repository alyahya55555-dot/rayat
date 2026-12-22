// اختبار «إرسال التغيير فقط»: الفرق يعيد الحالة نفسها حرفًا بحرف، والجوال يصل للحالة الصحيحة حتى مع ضياع الرسائل وتكرارها وتأخرها.
// الاستعمال: node test/rayat.syncdelta.test.js [عدد-المسابقات]
const path = require('path');
const { play, RayatGame, rng } = require('./rayat.play.js');
const Sync = require('../app/sync.js');
let pass = 0, fail = 0; const ok = (c, m) => { if (c) pass++; else { fail++; console.log('  ✗ ' + m); } };
const clone = x => JSON.parse(JSON.stringify(x));
const rt = (a, b) => { const d = Sync.diff(a, b); if (d === undefined) return JSON.stringify(a) === JSON.stringify(b); return JSON.stringify(Sync.patch(clone(a), clone(d))) === JSON.stringify(b); };

// ساعة افتراضية للمؤقتات (حتى يكون الاختبار ثابتًا لا يعتمد على الوقت الحقيقي)
const T = { now: 0, q: [], id: 0 };
global.setTimeout = (f, ms) => { T.q.push({ at: T.now + (ms || 0), f, id: ++T.id }); return T.id; };
global.setInterval = (f, ms) => { T.q.push({ at: T.now + ms, f, id: ++T.id, every: ms }); return T.id; };
global.clearTimeout = global.clearInterval = id => { T.q = T.q.filter(x => x.id !== id); };
const advance = ms => { T.now += ms; for (let k = 0; k < 1e5; k++) { const due = T.q.filter(x => x.at <= T.now).sort((a, b) => a.at - b.at)[0]; if (!due) break; if (due.every) due.at += due.every; else T.q = T.q.filter(x => x !== due); due.f(); } };

// ---------- 1) حالات مرسومة باليد ----------
console.log('1) الفرق والتركيب: حالات محددة');
const cases = [
  [{ a: 1 }, { a: 1 }], [{ a: 1 }, { a: 2 }], [{ a: 1, b: 2 }, { a: 1 }], [{ a: 1 }, { a: 1, b: 2 }], [{ a: 1, b: 2 }, { b: 2, a: 1 }],
  [{ a: 1, c: 3 }, { a: 1, b: 2, c: 3 }], [{ x: 1 }, { 1: 'a', x: 1 }], [{ 2: 'b', x: 1 }, { 1: 'a', 2: 'b', x: 1, y: 2 }], [{ a: null }, { a: {} }], [{ a: {} }, { a: null }],
  [{ a: [] }, { a: [1] }], [{ a: [1, 2, 3] }, { a: [1, 2, 3, 4, 5] }], [{ a: [1, 2, 3] }, { a: [1] }], [{ a: [1, 2, 3] }, { a: [] }], [{ a: [1, 2, 3] }, { a: [1, 9, 3] }],
  [{ a: [{ x: 1 }, { x: 2 }] }, { a: [{ x: 1 }, { x: 3 }, { x: 4 }] }], [{ a: [1, 2] }, { a: { 0: 1, 1: 2 } }], [{ a: { 0: 1 } }, { a: [1] }], [{ a: 'x' }, { a: ['x'] }], [{ a: [0] }, { a: 0 }],
  [{ a: [[1], [2]] }, { a: [[1], [2, 3]] }], [{ a: { b: { c: { d: 1 } } } }, { a: { b: { c: { d: 2, e: [0] } } } }], [{ a: 0, b: [0], c: [[0]] }, { a: [0], b: 0, c: [0, [], {}] }],
  [{ answered: ['p1', 'p2'] }, { answered: ['p1', 'p2', 'p3'] }], [{ log: [1, 2, 3, 4, 5, 6, 7, 8] }, { log: [2, 3, 4, 5, 6, 7, 8, 9] }], [{}, {}], [{}, { a: { b: [] } }], [{ a: true }, { a: false }], [{ a: '' }, { a: 0 }]
];
cases.forEach(([a, b], i) => ok(rt(a, b), 'حالة ' + i + ': ' + JSON.stringify(a) + ' ← ' + JSON.stringify(b)));
// الفرق صغير حين يكون التغيير صغيرًا
{ const a = { players: Object.fromEntries(Array.from({ length: 200 }, (_, i) => ['p' + i, { n: 'لاعب ' + i, t: i % 4, on: true }])), answered: Array.from({ length: 100 }, (_, i) => 'p' + i), q: { answered: 100 }, tm: { r: 9000, d: 20000 } };
  const b = clone(a); b.answered.push('p100'); b.q.answered = 101; b.tm.r = 8800; const d = JSON.stringify(Sync.diff(a, b));
  ok(d.length < 90, 'إجابة لاعب واحد بين 200: الفرق ' + d.length + ' حرفًا (الحالة ' + JSON.stringify(b).length + ')'); ok(rt(a, b), 'ويعيد الحالة نفسها'); }
{ const a = { log: ['أ', 'ب', 'ج', 'د', 'هـ', 'و', 'ز', 'ح'] }, b = { log: ['ب', 'ج', 'د', 'هـ', 'و', 'ز', 'ح', 'سطر جديد'] }, d = JSON.stringify(Sync.diff(a, b)); ok(d.length < 40 && rt(a, b), 'السجل المنزاح يُرسل سطره الجديد فقط (' + d.length + ' حرفًا)'); ok(rt({ a: [1, 2, 3, 4] }, { a: [3, 4] }) && rt({ a: [1, 2, 3] }, { a: [2, 3, 2, 3] }) && rt({ a: [1, 1, 1] }, { a: [1, 1] }), 'انزياحات متنوعة'); }
// التركيب يرفض فرقًا لا يطابق بدل أن يخرّب الحالة بصمت
{ const bad = [[{ a: 1 }, { a: { b: [1] } }], [{ a: [1] }, { a: [5, []] }], [{ a: [1] }, { a: { 3: [1] } }], [{ a: [1] }, { a: { 0: 0 } }], [{ a: 1 }, { a: 7 }], [{ a: 1 }, { a: 'x' }], [{ a: [1, 2] }, { a: [1, [], {}, 4] }], [{ a: [1, 2] }, { a: [-3, []] }], [{ a: [1, 2] }, { a: [-1, [], {}] }]];
  bad.forEach(([t, p], i) => { let threw = false; try { Sync.patch(clone(t), p); } catch (e) { threw = true; } ok(threw, 'فرق لا يطابق يُرفض (' + i + ')'); }); }

// ---------- 2) آلاف الأزواج العشوائية ----------
console.log('2) الفرق والتركيب: أزواج عشوائية');
{ const r = rng(77), pick = a => a[Math.floor(r() * a.length)], KEYS = ['a', 'b', 'c', 'd', '0', '1', '2', '10', 'x-y', 'ن'];
  const gen = d => { const k = r(); if (d > 3 || k < .3) return pick([0, 1, -1, 2.5, '', 'x', 'نص', true, false, null, 0, [], {}].map(clone)); if (k < .6) return Array.from({ length: Math.floor(r() * 5) }, () => gen(d + 1)); const o = {}; const n = Math.floor(r() * 5); for (let i = 0; i < n; i++) o[pick(KEYS)] = gen(d + 1); return o; };
  const mut = (v, d) => { const k = r(); if (k < .15 || v === null || typeof v !== 'object') return k < .5 ? gen(d) : v; if (Array.isArray(v)) { const a = v.map(x => r() < .3 ? mut(x, d + 1) : clone(x)); const m = r(); if (m < .25) a.push(gen(d + 1)); else if (m < .4) a.pop(); else if (m < .5) a.shift(); else if (m < .55) a.reverse(); return a; }
    let ks = Object.keys(v); if (r() < .1) ks = ks.reverse(); const o = {}; ks.forEach(key => { if (r() < .12) return; o[key] = r() < .3 ? mut(v[key], d + 1) : clone(v[key]); }); if (r() < .25) o[pick(KEYS)] = gen(d + 1); return o; };
  let bad = 0, first = null; const N = 30000; for (let i = 0; i < N; i++) { const a = clone({ root: gen(0) }), b = clone({ root: mut(a.root, 0) }); if (!rt(a, b)) { bad++; first = first || [a, b]; } }
  ok(bad === 0, N + ' زوجًا عشوائيًا: فشل ' + bad + (first ? ' مثال: ' + JSON.stringify(first) : '')); }

// ---------- 3) مسابقات كاملة: المشرف يرسل، وجوالات تستقبل بشبكات مختلفة ----------
console.log('3) مسابقات كاملة');
const NG = +process.argv[2] || 12;
function runGame(seed, nTeams, perTeam) {
  const r = rng(seed * 31 + 5), out = new Sync.Out(), hostStr = new Map(); let safeAt = 0, sent = 0, oldBytes = 0, newBytes = 0, steps = 0;
  // جوالات: «سليم» لا يضيع منه شيء، و«متقطع» يضيع 6٪ ويتكرر ويتأخر، و«رديء» يضيع 25٪، و«متأخر» يدخل في منتصف المسابقة
  const mk = (name, loss, late) => { const c = { name, loss, late, got: 0, errs: [], wire: [], asks: false, priv: 0 };
    c.In = new Sync.In({ out: P => { c.got++; const s = JSON.stringify(P); if (hostStr.get(c.In.sq) !== s) { if (c.errs.length < 3) c.errs.push('حالة لا تطابق المشرف عند ' + c.In.sq); } if (c.last != null && c.In.sq < c.last) c.errs.push('رجوع للخلف'); c.last = c.In.sq; c.str = s; },
      ask: n => { if (n != null && r() >= loss) c.asks = true; } }); return c; };
  const clients = [mk('سليم', 0, 0), mk('متقطع', .06, 0), mk('رديء', .25, 0), mk('متأخر', .03, 400)];
  const send = g => { const P = g.pub(); P.hs = 'hs-' + seed; P.fp = 'fp'; const m = out.next(P), wire = JSON.stringify(m.d); let safe = null;
    if (m.t === 'state') safeAt = T.now; else if (T.now - safeAt > 20000) { safeAt = T.now; safe = JSON.stringify(out.snapshot()); } // نسخة الاحتياط الدورية: عبر خادم واحد من الثلاثة
    hostStr.set(out.sq, JSON.stringify(Sync.sortTop(JSON.parse(JSON.stringify(P))))); oldBytes += JSON.stringify(P).length; newBytes += wire.length + (safe ? safe.length / 3 : 0); sent++;
    clients.forEach(c => { if (steps < c.late) return; if (!c.started) { c.started = true; c.In.start(); }
      const lag = () => T.now + (c.loss ? Math.floor(r() * 900) : 0);
      for (let b = 0; b < 3; b++) if (r() >= c.loss) c.wire.push({ at: lag(), t: m.t, d: wire }); // ثلاثة خوادم: نسخ مكررة بتأخير مختلف
      if (safe && r() >= c.loss) c.wire.push({ at: lag(), t: 'state', d: safe });
      if (c.asks) { c.asks = false; const snap = JSON.stringify(out.snapshot()); c.priv += snap.length; for (let b = 0; b < 3; b++) if (r() >= c.loss) c.wire.push({ at: lag(), t: 'state', d: snap }); } // طلب الحالة كاملة: له وحده
      const due = c.wire.filter(x => x.at <= T.now).sort((a, b) => a.at - b.at); c.wire = c.wire.filter(x => x.at > T.now); due.forEach(x => { const d = JSON.parse(x.d); if (x.t === 'state') c.In.full(d); else c.In.delta(d); }); }); };
  const tick = RayatGame.prototype.tick;
  RayatGame.prototype.tick = function () { const v = tick.apply(this, arguments); steps++; advance(250); send(this); return v; };
  let res; try { res = play(seed, nTeams, perTeam, { binis: true, dip: true, drop: true }); } finally { RayatGame.prototype.tick = tick; }
  // بعد النهاية: نبضات هادئة بلا ضياع حتى يلحق الجميع
  clients.forEach(c => { c.loss = 0; }); for (let i = 0; i < 12; i++) { advance(2500); steps++; send(res.g); }
  const finalStr = hostStr.get(out.sq);
  return { clients, out, finalStr, oldBytes, newBytes, sent, stage: res.g.s.stage };
}
const tot = { old: 0, neu: 0, sent: 0, fallback: 0, full: 0, delta: 0 }; const per = {};
for (let i = 0; i < NG; i++) {
  const nT = 2 + (i % 5), perTeam = [3, 5, 12, 25, 50][i % 5], R = runGame(100 + i, nT, perTeam), key = nT * perTeam;
  ok(R.stage === 'crown', `مسابقة ${i}: اكتملت`);
  R.clients.forEach(c => { ok(c.errs.length === 0, `مسابقة ${i} · ${c.name}: ${c.errs.join('، ')}`); ok(c.str === R.finalStr, `مسابقة ${i} · ${c.name}: لم يصل للحالة الأخيرة (طلب ${c.In.stats.ask}، فجوات ${c.In.stats.gap})`); });
  const good = R.clients[0]; ok(good.In.stats.ask <= 1 && good.In.stats.bad === 0 && good.In.stats.gap === 0 && good.got >= R.sent - 1, `مسابقة ${i} · السليم استلم كل رسالة (${good.got}/${R.sent}) بلا طلب إعادة ولا فجوة`);
  ok(good.priv < 60000, `مسابقة ${i} · السليم لم يُرسل له خاصةً إلا نسخة الدخول`);
  R.clients.forEach(c => ok(c.In.stats.bad === 0, `مسابقة ${i} · ${c.name}: بصمة لم تطابق ${c.In.stats.bad}`));
  tot.old += R.oldBytes; tot.neu += R.newBytes; tot.sent += R.sent; tot.fallback += R.out.stats.fallback; tot.full += R.out.stats.full; tot.delta += R.out.stats.delta;
  (per[key] = per[key] || { old: 0, neu: 0 }).old += R.oldBytes; per[key].neu += R.newBytes;
}
ok(tot.fallback === 0, 'لا فرق فشل تحققه الذاتي عند المشرف: ' + tot.fallback);
ok(tot.neu < tot.old * 0.10, 'ما يستقبله الجوال السليم أقل من عُشر ما كان (مهما كانت أحجام المسابقات في العيّنة)');
// ترتيب المستوى الأعلى لا يهم، وما تحته يُحفظ كما هو
{ const a = { z: 1, a: { y: 1, x: 2 }, m: [1] }, b = { a: { y: 1, x: 3 }, k: 5, z: 1 }; const d = Sync.diffTop(Sync.sortTop(a), Sync.sortTop(b)); const t = Sync.sortTop(Sync.patch(clone(Sync.sortTop(a)), clone(d))); ok(JSON.stringify(t) === JSON.stringify(Sync.sortTop(b)) && JSON.stringify(d).length < 30, 'حقول المستوى الأعلى تُضاف وتُحذف بفرق صغير'); ok(Object.keys(t.a).join() === 'y,x', 'وترتيب الداخل محفوظ'); }
console.log(`   رسائل ${tot.sent}: كاملة ${tot.full} وفروق ${tot.delta} · ما يستقبله الجوال السليم ${(tot.neu / 1024).toFixed(0)} ك.ب بدل ${(tot.old / 1024).toFixed(0)} ك.ب = ${(100 * tot.neu / tot.old).toFixed(1)}٪`);
Object.keys(per).sort((a, b) => a - b).forEach(k => console.log(`   ${k} لاعبًا: ${(100 * per[k].neu / per[k].old).toFixed(1)}٪ من الحجم القديم`));

// ---------- 4) سلوك المستقبِل في المواقف الخاصة ----------
console.log('4) مواقف خاصة');
{ const outs = [], asks = []; const I = new Sync.In({ out: P => outs.push(P), ask: n => asks.push(n) }), O = new Sync.Out();
  const big = Array.from({ length: 40 }, (_, i) => 'لاعب ' + i), st = v => ({ code: '1234', hs: 'A', v, big, list: Array.from({ length: v }, (_, i) => i), tm: { r: 1000 - v } });
  I.start(); ok(asks.length === 1 && asks[0] != null, 'جوال جديد يطلب الحالة كاملة فورًا');
  advance(2600); ok(asks.length === 2 && asks[1] > asks[0], 'ويعيد الطلب برقم جديد إن لم تصله');
  const m1 = O.next(st(1)); ok(m1.t === 'state', 'أول رسالة من المشرف حالة كاملة'); I.full(clone(m1.d)); ok(outs.length === 1 && asks[asks.length - 1] === null, 'وصلت فتوقف الطلب');
  ok(outs[0].sq === undefined, 'رقم التسلسل لا يدخل في الحالة التي يراها الجوال');
  const m2 = O.next(st(2)), m3 = O.next(st(3)), m4 = O.next(st(4)); ok(m2.t === 'delta' && m3.t === 'delta', 'ثم فروق');
  I.delta(clone(m2.d)); I.delta(clone(m2.d)); ok(outs.length === 2 && I.stats.dup === 1, 'الرسالة المكررة تُهمل');
  const n0 = asks.length; I.delta(clone(m4.d)); ok(outs.length === 2, 'رسالة سبقت أختها تنتظر'); I.delta(clone(m3.d)); ok(outs.length === 4 && outs[3].v === 4 && asks.length === n0, 'ولما وصلت أختها رُكّبتا بالترتيب بلا طلب');
  const m5 = O.next(st(5)), m6 = O.next(st(6)); I.delta(clone(m6.d)); advance(200); ok(asks.length === n0, 'فجوة: ينتظر لحظة قبل الطلب'); advance(200); ok(asks.length === n0 + 1 && asks[n0] != null, 'ثم يطلب الحالة كاملة');
  const m7 = O.next(st(7), true); I.full(clone(m7.d)); ok(outs[outs.length - 1].v === 7 && asks[asks.length - 1] === null, 'وتصله فيلحق');
  I.full(clone(m1.d)); ok(outs[outs.length - 1].v === 7, 'حالة كاملة قديمة لا ترجعه للخلف');
  const m8 = O.next(st(8)); const bad = clone(m8.d); bad.p.v = [99]; const n1 = asks.length; I.delta(bad); ok(outs[outs.length - 1].v === 7 && asks.length === n1 + 1 && !I.synced, 'فرق تالف (بصمة لا تطابق): لا يُعرض، ويطلب الحالة كاملة');
  O.next(st(9)); const m9 = { d: O.snapshot() }; ok(m9.d.sq === O.sq && m9.d.v === 9, 'نسخة المشرف الكاملة تحمل رقم آخر رسالة ولا تقدّم السلسلة'); I.full(clone(m9.d)); ok(outs[outs.length - 1].v === 9 && I.synced, 'ويتعافى بالحالة الكاملة');
  { const k0 = outs.length; I.full(clone(O.snapshot())); ok(outs.length === k0, 'المواكب يهمل نسخة الاحتياط'); const mA = O.next(st(10)); I.delta(clone(mA.d)); ok(outs[outs.length - 1].v === 10, 'والفرق التالي يركّب بعدها'); }
  const other = clone(O.next(st(11)).d); other.c = '9999'; const k = outs.length; I.delta(other); ok(outs.length === k && I.synced, 'فرق من غرفة أخرى يُهمل');
  // مشرف أُعيد فتحه (هوية جلسة جديدة): فروقه لا تُركّب على حالة الجلسة القديمة
  const O2 = new Sync.Out(); const B = v => Object.assign(st(v), { hs: 'B' }); const b1 = O2.next(B(1)), b2 = O2.next(B(2)); ok(b2.t === 'delta', 'الجلسة الجديدة ترسل فروقًا أيضًا'); const n2 = asks.length; I.delta(clone(b2.d)); ok(asks.length === n2 + 1 && outs[outs.length - 1].hs === 'A', 'فرق من جلسة مشرف جديدة: يطلب الحالة كاملة ولا يركّبه');
  I.full(clone(b1.d)); ok(outs[outs.length - 1].hs === 'B' && outs[outs.length - 1].v === 2, 'تصله حالة الجلسة الجديدة ويركّب عليها الفرق المنتظر');
  // رفض حالة غرفة أخرى قبل اعتمادها
  const J = new Sync.In({ out: P => outs.push(P), ask: () => { }, accept: P => P.code === '1234' }); J.full({ code: '7777', hs: 'Z', sq: 1 }); ok(!J.synced, 'accept يرفض حالة غرفة أخرى'); J.full(clone(m9.d)); ok(J.synced, 'ويقبل غرفته');
  { const a2 = []; const K = new Sync.In({ out: () => { }, ask: n => a2.push(n) }); K.full(clone(m9.d)); K.room('1234'); ok(K.synced && !a2.length, 'دخول الغرفة نفسها لا يضيّع ما عندنا'); K.room('5555'); ok(!K.synced && a2.length === 1, 'وتغيير الغرفة يطلب حالتها'); }
  // المشرف: تغيّر كبير يُرسل حالة كاملة
  const O3 = new Sync.Out(); O3.next({ code: 'c', hs: 'h', a: 1 }); ok(O3.next({ code: 'c', hs: 'h', a: 'x'.repeat(500) }).t === 'state', 'التغيّر الكبير يُرسل كاملًا'); ok(O3.next({ code: 'c', hs: 'h', a: 'x'.repeat(500) }).t === 'delta', 'ولا تغيّر = نبضة صغيرة'); ok(O3.next({ code: 'd', hs: 'h', a: 'x'.repeat(500) }).t === 'state', 'تغيّر رمز الغرفة = حالة كاملة');
}
// ---------- 5) الكفّ عن الطلب (خلل كشفته المراجعة المستقلة: جوال يطلب الحالة كاملة بلا توقف) ----------
console.log('5) الكفّ عن الطلب');
{ const outs = [], asks = []; const I = new Sync.In({ out: P => outs.push(P), ask: n => asks.push(n) }), O = new Sync.Out();
  const big = Array.from({ length: 40 }, (_, i) => 'لاعب ' + i), st = (v, hs = 'A') => ({ code: '1234', hs, v, big, list: Array.from({ length: v }, (_, i) => i) });
  const last = () => asks[asks.length - 1];
  I.full(clone(O.next(st(1)).d));
  // (أ) رسالة تأخرت ولم تضع: يطلب، ثم تصل فيلحق، فيكفّ فورًا ولا يعود
  { const d2 = O.next(st(2)), d3 = O.next(st(3)); I.delta(clone(d3.d)); advance(400); ok(!!I.asking && last() != null, 'رسالة تأخرت: طلب الحالة كاملة');
    I.delta(clone(d2.d)); ok(outs[outs.length - 1].v === 3 && !I.asking && last() === null, 'وصلت المتأخرة فلحق: كفّ عن الطلب فورًا');
    const n = asks.length; advance(9000); ok(asks.length === n, 'ولم يعد للطلب بعدها'); }
  // (ب) كما يرد المشرف فعلًا: فرق جديد ثم نسخة كاملة برقمه. الفرق يصل أولًا فتصير النسخة «مكررة»
  { const d4 = O.next(st(4)), d5 = O.next(st(5)); I.delta(clone(d5.d)); advance(400); ok(!!I.asking, 'فجوة ثانية: يطلب');
    const d6 = O.next(st(6)), snap = O.snapshot(); I.delta(clone(d6.d)); ok(!!I.asking && outs[outs.length - 1].v === 3, 'رد المشرف (الفرق) لا يسد الفجوة وحده: ما زال يطلب');
    I.full(clone(snap)); ok(outs[outs.length - 1].v === 6 && !I.asking && last() === null, 'ثم النسخة الكاملة: لحق وكفّ');
    I.delta(clone(d4.d)); const n = asks.length; advance(9000); ok(asks.length === n && outs[outs.length - 1].v === 6, 'والمتأخرة القديمة تُهمل بلا طلب جديد'); }
  // (ج) لحق بالفروق قبل أن تصله النسخة: النسخة «مكررة»، وكان يبقى يطلب إلى الأبد
  { const d7 = O.next(st(7)), d8 = O.next(st(8)); I.delta(clone(d8.d)); advance(400); ok(!!I.asking, 'فجوة ثالثة: يطلب');
    const d9 = O.next(st(9)), snap = O.snapshot(); I.delta(clone(d9.d)); I.delta(clone(d7.d)); ok(outs[outs.length - 1].v === 9 && !I.asking, 'وصلت المتأخرة فركّب الثلاثة وكفّ');
    const k = outs.length, n = asks.length; I.full(clone(snap)); advance(9000); ok(outs.length === k && asks.length === n, 'والنسخة التي وصلت بعدها أُهملت بلا طلب'); }
  // (د) رسالة شاردة من جلسة مشرف أخرى، والمشرف الحالي حي: نسخته ليست أحدث مما عندنا فنكفّ
  { const stray = clone(new Sync.Out().next(st(1, 'Z')).d); const O9 = new Sync.Out(); O9.next(st(1, 'Z')); const zd = clone(O9.next(st(2, 'Z')).d);
    I.delta(zd); ok(!!I.asking, 'فرق من جلسة أخرى: يطلب'); I.full(clone(O.snapshot())); ok(!I.asking && last() === null && outs[outs.length - 1].hs === 'A', 'نسخة مشرفنا ليست أحدث مما عندنا: كفّ وبقي على حالته');
    const n = asks.length; advance(9000); ok(asks.length === n, 'ولم يعد للطلب'); void stray; }
  // (هـ) ما زالت الفجوة قائمة بعد نسخة قديمة: لا يكفّ
  { const old = O.snapshot(); O.next(st(10)); const d11 = O.next(st(11)); I.delta(clone(d11.d)); advance(400); ok(!!I.asking, 'فجوة رابعة: يطلب');
    I.full(clone(old)); ok(!!I.asking, 'نسخة أقدم من الفجوة لا توقف الطلب'); const n = asks.length; advance(2600); ok(asks.length === n + 1, 'ويعيد الطلب');
    I.full(clone(O.snapshot())); ok(!I.asking && outs[outs.length - 1].v === 11, 'حتى تصله نسخة تسد الفجوة'); }
}
console.log(`\n${fail ? '✗' : '✓'} نجح ${pass} وفشل ${fail}`); process.exit(fail ? 1 : 0);
