// اختبار المواجهة بالخيارات (طلب المستخدم 10 نوفمبر): الضاغط يختار من جواله، والتصحيح آلي، ولا تعادل
const path = require('path');
global.d3 = require(path.join(__dirname, '../r3d/node_modules/d3-delaunay'));
require('../proto/rayat-map.js'); require('../game/rules.js'); require('../app/bank-more.js'); require('../app/bank-adab.js'); require('../app/data.js');
const RayatGame = require('../app/game.js'), RR = globalThis.RayatRules;
let pass = 0, fail = 0; const ok = (c, m) => { if (c) pass++; else { fail++; console.log('✗', m); } };
const NAMES = ['الصقور', 'السهم', 'الرواد', 'الهمّة'], COLORS = ['#2f6fdb', '#1f9d55', '#e07a2e', '#8e4fb8'];
function mk(n = 3, per = 3) { let clock = 1e12; const g = new RayatGame({ now: () => clock, bank: globalThis.RAYAT_BANK, binis: [], level: 'med', teams: NAMES.slice(0, n).map((x, i) => ({ name: x, color: COLORS[i], mark: x[0] })), mapSeed: 7 });
  for (let t = 0; t < n; t++) for (let k = 0; k < per; k++) g.join('p' + t + '-' + k, 'لاعب' + t + k, t); g.adv = ms => { clock += ms; g.tick(); };
  // الجرس مقفل 3 ثوانٍ للقراءة: الاختبارات القديمة تقفز فوق القفل، واختبارات القفل تستعمل buzzRaw
  g.buzzRaw = g.buzz.bind(g); g.tieBuzzRaw = g.tieBuzz.bind(g);
  const skipLock = o => { if (o && o.openAt > g.t()) clock += o.openAt - g.t(); };
  g.buzz = (pid, id) => { skipLock(g.s.duel); return g.buzzRaw(pid, id); }; g.tieBuzz = pid => { skipLock(g.s.tie); return g.tieBuzzRaw(pid); }; return g; }
const toStage = (g, st, max = 400) => { let i = 0; while (g.s.stage !== st && i++ < max) g.adv(500); return g.s.stage === st; };
// يجهّز هجوم الفريق 0 على أرض للفريق 1 ويصل إلى مرحلة الجرس
function duel(walls = false) { const g = mk(); g.start(); toStage(g, 'question'); g.reveal(); toStage(g, 'orders', 40); const S = g.S; RR.setPhase(S, 1); g.s.phase = 1; const cap = g.M.caps[0], nb = S.regions[cap].nb.find(j => S.regions[j].owner == null && S.regions[j].type !== 'castle'); S.regions[nb].owner = 1; S.regions[nb].walls = walls;
  S.teams[0].res.gold = 40; if (!S.turn) S.turn = { orders: S.teams.map(() => 0), order: [0], left: S.teams.map(() => 0) }; S.turn.left = S.teams.map((_, i) => i === 0 ? 1 : 0); g.s.orderTeams = [0]; g.s.stage = 'orders'; g.s.ready = {}; g.s.orders = {}; const att = g.options(0).attack.find(o => o.r === nb && o.unit === 'inf'); g.setOrders(g.captain(0), [att]); g.setReady(g.captain(0)); const okk = toStage(g, 'buzz'); return { g, nb, okk }; }
const wrongOf = D => D.q.c.map((_, k) => k).filter(k => k !== D.q.a && !(D.wrong || []).includes(k))[0];
const A = 'p0-1', A2 = 'p0-2', Dp = 'p1-0', D2 = 'p1-2', X = 'p2-0';

{ const { g, nb, okk } = duel(); ok(okk, 'وصلنا مرحلة الجرس'); const P = g.pub(); ok(P.duel.q && P.duel.q.c.length === 4 && P.duel.q.a === undefined && P.duel.ans === undefined, 'السؤال يُنشر مع خياراته وبلا الإجابة');
  g.buzz(A, g.s.duel.id); ok(g.s.stage === 'judge' && g.s.duel.buzz.pid === A, 'ضغط المهاجم الجرس'); ok(g.pub().duel.q.a === undefined, 'الإجابة لا تُنشر أثناء الاختيار');
  g.pick(A2, g.s.duel.id, g.s.duel.q.a); ok(g.s.stage === 'judge', 'زميل الضاغط لا يختار عنه'); g.pick(Dp, g.s.duel.id, g.s.duel.q.a); ok(g.s.stage === 'judge', 'الفريق الآخر لا يختار قبل انتقال السؤال'); g.pick(X, g.s.duel.id, g.s.duel.q.a); ok(g.s.stage === 'judge', 'المتفرج لا يختار');
  g.pick(A, g.s.duel.id, g.s.duel.q.a); ok(g.s.stage === 'scene' && g.S.regions[nb].owner === 0, 'المهاجم أجاب صحيحًا: أخذ الأرض مباشرة (' + g.s.stage + ')'); }
{ const { g, nb } = duel(); const D = g.s.duel, w = wrongOf(D); g.buzz(A, D.id); g.pick(A, D.id, w); ok(g.s.stage === 'judge' && g.s.duel.buzz.pass && g.s.duel.buzz.side === 'd', 'المهاجم أخطأ: السؤال انتقل مباشرة للمدافع بلا جرس ثانٍ');
  ok(g.pub().duel.wrong.includes(w), 'الخيار الخاطئ مشطوب عند الجميع'); g.pick(A, D.id, D.q.a); ok(g.s.stage === 'judge', 'المهاجم لا يختار مرة ثانية'); g.pick(D2, D.id, w); ok(g.s.stage === 'judge', 'لا يُختار خيار مشطوب');
  g.pick(D2, D.id, D.q.a); ok(g.s.stage === 'scene' && g.S.regions[nb].owner === 1 && g.s.ev.result === 'hold', 'أي عضو من المدافعين اختار صحيحًا: صدّوا الهجوم'); }
{ const { g, nb } = duel(); const D = g.s.duel; g.buzz(A, D.id); g.pick(A, D.id, wrongOf(D)); g.pick(Dp, D.id, wrongOf(D)); ok(g.s.stage === 'scene' && g.S.regions[nb].owner === 0, 'أخطأ المهاجم ثم المدافع: ينفذ الهجوم ويأخذ المهاجم الأرض (لا تعادل)'); }
{ const { g, nb } = duel(); const D = g.s.duel; g.buzz(Dp, D.id); g.pick(Dp, D.id, wrongOf(D)); ok(g.s.duel.buzz.pass && g.s.duel.buzz.side === 'a', 'المدافع ضغط وأخطأ: السؤال للمهاجم'); g.pick(A2, D.id, D.q.a); ok(g.s.stage === 'scene' && g.S.regions[nb].owner === 0, 'المهاجم أجاب صحيحًا بعد خطأ المدافع: أخذ الأرض'); }
{ const { g, nb } = duel(); const D = g.s.duel, q0 = D.q.id; g.buzz(Dp, D.id); g.pick(Dp, D.id, wrongOf(D)); g.pick(A, D.id, wrongOf(D)); ok(g.s.stage === 'buzz' && g.s.duel.q.id !== q0, 'أخطأ المدافع ثم المهاجم: سؤال جديد'); ok(g.s.duel.pts.a === 0 && g.s.duel.pts.d === 0 && g.s.duel.wrong.length === 0 && !g.s.duel.tried.length && g.S.regions[nb].owner === 1, 'السؤال الجديد يبدأ نظيفًا بلا نقاط');
  g.buzz(A, D.id); g.pick(A, D.id, g.s.duel.q.a); ok(g.S.regions[nb].owner === 0, 'السؤال الجديد يحسم المواجهة'); }
{ const { g, nb } = duel(); const D = g.s.duel; g.buzz(A, D.id); g.adv(13000); ok(g.s.stage === 'judge' && g.s.duel.buzz.pass && g.s.duel.buzz.side === 'd', 'انتهى وقت الضاغط بلا اختيار: يُعدّ خطأ وينتقل السؤال'); g.adv(13000); ok(g.s.stage === 'scene' && g.S.regions[nb].owner === 0, 'لم يختر المدافع في وقته: يُعدّ خطأ وينفذ الهجوم'); }
{ const { g, nb } = duel(); g.adv(19000); ok(g.s.stage === 'scene' && g.S.regions[nb].owner === 1, 'لم يضغط أحد الجرس: يصمد المدافع'); }
{ const { g } = duel(); const D = g.s.duel; g.buzz(A, D.id); g.pause(true); g.pick(A, D.id, D.q.a); ok(g.s.stage === 'judge', 'الاختيار مرفوض أثناء الإيقاف المؤقت'); g.pause(false); g.pick(A, D.id, D.q.a); ok(g.s.stage === 'scene', 'ويُقبل بعد الاستئناف'); }
{ const { g, nb } = duel(true); const D = g.s.duel; ok(D.need.a === 2, 'أرض محصّنة: المهاجم يحتاج فوزين'); g.buzz(A, D.id); g.pick(A, D.id, D.q.a); ok(g.s.stage === 'point' && g.s.duel.pts.a === 1 && g.pub().duel.ans === D.q.a, 'نقطة أولى للمهاجم، وتُكشف الإجابة الصحيحة عند النقطة'); toStage(g, 'buzz');
  g.buzz(Dp, D.id); g.pick(Dp, D.id, g.s.duel.q.a); ok(g.s.stage === 'scene' && g.S.regions[nb].owner === 1, 'المدافع أجاب صحيحًا في السؤال الثاني: صمد خلف السور'); }
{ // الفاصلة بالخيارات
  const g = mk(3, 2); g.start(); toStage(g, 'question'); g.S.regions.forEach(r => { if (r.type !== 'capital' && r.type !== 'castle') r.owner = null; }); g.s.queue = []; g.enterPhase(RR.CFG.PHASES.length - 1); ok(g.s.stage === 'tie', 'تعادل في الصدارة: مواجهة فاصلة'); const T = g.s.tie;
  ok(g.pub().tie.q.a === undefined, 'إجابة الفاصلة لا تُنشر'); const b = 'p' + T.teams[1] + '-0', o = 'p' + T.teams[0] + '-0'; g.tieBuzz(b); g.tiePick(o, T.q.a); ok(g.s.tie.buzz && g.s.tie.pts[1] === 0, 'غير الضاغط لا يختار في الفاصلة');
  const w = T.q.c.map((_, k) => k).find(k => k !== T.q.a); g.tiePick(b, w); ok(!g.s.tie.buzz && g.s.tie.tried.includes(T.teams[1]) && g.pub().tie.wrong.includes(w), 'خطأ في الفاصلة: يُشطب الخيار والفرصة للبقية'); g.tieBuzz(b); ok(!g.s.tie.buzz, 'من أخطأ لا يضغط ثانية في السؤال نفسه');
  g.tieBuzz(o); g.tiePick(o, g.s.tie.q.a); ok(g.s.tie && g.s.tie.pts[0] === 1, 'إجابة صحيحة في الفاصلة: نقطة'); g.tieBuzz(o); g.tiePick(o, g.s.tie.q.a); ok(g.s.stage === 'crown' && g.s.winner === T.teams[0] && g.pub().rank[0].team === T.teams[0], 'نقطتان: بطل الفاصلة في المركز الأول'); }
// قفل القراءة: لا جرس قبل 3 ثوانٍ، والإيقاف المؤقت يجمّده (اعتمده المستخدم 11 نوفمبر)
{ const { g } = duel(); const D = g.s.duel; ok(Math.abs(g.pub().duel.lock - 3000) < 5, 'القفل يُنشر للجوالات (3 ثوانٍ)');
  g.buzzRaw(A, D.id); ok(g.s.stage === 'buzz' && !g.s.duel.buzz, 'ضغطة قبل انتهاء القراءة مرفوضة');
  g.adv(1500); g.pause(true); g.adv(5000); g.buzzRaw(A, D.id); ok(!g.s.duel.buzz, 'الإيقاف المؤقت يجمّد القفل'); g.pause(false);
  g.adv(1000); g.buzzRaw(A, D.id); ok(!g.s.duel.buzz, 'بعد 2.5 ثانية لعب ما زال مقفلًا'); g.adv(600); g.buzzRaw(A, D.id); ok(g.s.stage === 'judge' && g.s.duel.buzz.pid === A, 'بعد 3 ثوانٍ يعمل الجرس'); }
{ const { g } = duel(); const D = g.s.duel; ok(D.q && g.bank.find(q => q.id === D.q.id).d === 3, 'سؤال المواجهة من أصعب درجة في المستوى'); }
// ---------- الجرس العادل: يفوز من ضغط أولًا، لا من وصلت ضغطته أولًا ----------
// rt = زمن الضغط الذي يرسله الجوال (من انفتاح زره هو حتى ضغطه). «وصلت عند» = كم مضى عند المشرف منذ انفتاح الجرس.
const WIN = RayatGame.BUZZ_WIN, toOpen = g => { const H = g.s.duel || g.s.tie; g.adv(H.openAt - g.t()); };
{ const { g } = duel(); const D = g.s.duel; toOpen(g);
  g.adv(400); g.buzzRaw(Dp, D.id, 350); ok(g.s.stage === 'buzz' && !g.s.duel.buzz, 'أول ضغطة تصل لا تحسم فورًا: تبدأ مهلة قصيرة');
  ok(JSON.stringify(g.pub()).indexOf('cand') < 0, 'الضغطات المنتظرة لا تُنشر للجوالات');
  g.adv(200); g.buzzRaw(A, D.id, 180); g.adv(WIN - 201); ok(g.s.stage === 'buzz', 'قبل نهاية المهلة: لا حسم');
  g.adv(2); ok(g.s.stage === 'judge' && g.s.duel.buzz.pid === A, 'ضغط أسرع (0.18 ث) وشبكته أبطأ: يفوز على من ضغط أبطأ (0.35 ث) ووصل أولًا');
  ok(g.s.duel.buzz.rt === 180 && g.s.duel.buzz.of === 2, 'يُسجَّل زمن ضغط الفائز وعدد المتسابقين على الجرس'); }
{ const { g } = duel(); const D = g.s.duel; toOpen(g); g.adv(400); g.buzzRaw(Dp, D.id, 350); g.adv(WIN + 1); ok(g.s.stage === 'judge' && g.s.duel.buzz.pid === Dp, 'لم يصل غيره في المهلة: يفوز');
  g.buzzRaw(A, D.id, 10); ok(g.s.duel.buzz.pid === Dp, 'ضغطة وصلت بعد المهلة لا تغيّر الفائز مهما ادّعت'); }
{ const { g } = duel(); const D = g.s.duel; toOpen(g); g.adv(1350); g.buzzRaw(Dp, D.id, 300); g.adv(150); g.buzzRaw(A, D.id, 0); g.adv(WIN);
  ok(g.s.duel.buzz.pid === Dp, 'من يدّعي زمنًا غير معقول (صفر، وقد وصل بعد ثانية ونصف) لا يسبق الصادق'); }
{ const { g } = duel(); const D = g.s.duel; toOpen(g); g.adv(300); g.buzzRaw(A, D.id, 5000); g.adv(100); g.buzzRaw(Dp, D.id, 380); g.adv(WIN); ok(g.s.duel.buzz.pid === A && g.s.duel.buzz.rt === 300, 'زمن الضغط لا يُحسب أكبر من زمن الوصول عند المشرف'); }
{ const { g } = duel(); const D = g.s.duel; toOpen(g); g.adv(300); g.buzzRaw(A, D.id, 200); g.buzzRaw(A, D.id, 1); g.adv(100); g.buzzRaw(Dp, D.id, 150); g.adv(WIN); ok(g.s.duel.buzz.pid === Dp, 'ضغطة ثانية من الجوال نفسه لا تُحسب'); }
{ const { g } = duel(); const D = g.s.duel; toOpen(g); g.adv(300); g.buzzRaw(A, D.id, 250); g.adv(100); g.buzzRaw(Dp, D.id, 250); g.adv(WIN); ok(g.s.duel.buzz.pid === A, 'تساوى زمن الضغط: يفوز الأسبق وصولًا'); }
{ const { g } = duel(); const D = g.s.duel; toOpen(g); g.adv(300); g.buzzRaw(Dp, D.id, 100); g.buzzRaw(A, D.id); ok(g.s.stage === 'judge' && g.s.duel.buzz.pid === A, 'زر المشرف (بلا زمن ضغط) يحسم فورًا'); }
{ const { g } = duel(); const D = g.s.duel; toOpen(g); g.adv(200); g.buzzRaw(X, D.id, 50); g.adv(WIN + 1); ok(g.s.stage === 'buzz' && !g.s.duel.buzz, 'فريق متفرج لا يدخل السباق على الجرس'); }
{ const { g } = duel(); const D = g.s.duel; toOpen(g); const left = g.left(); g.adv(left - 100); g.buzzRaw(A, D.id, 14000); g.adv(101); ok(g.s.stage === 'judge' && g.s.duel.buzz.pid === A, 'ضغط في آخر لحظة وانتهى وقت الجرس أثناء المهلة: تُحتسب ضغطته ولا يُقال «لم يضغط أحد»'); }
{ const { g } = duel(); const D = g.s.duel; toOpen(g); g.adv(300); g.buzzRaw(A, D.id, 200); g.pause(true); g.adv(5000); ok(g.s.stage === 'buzz', 'الإيقاف المؤقت أثناء المهلة: لا حسم'); g.pause(false); g.adv(WIN + 1); ok(g.s.stage === 'judge' && g.s.duel.buzz.pid === A, 'وبعد الاستئناف يُحسم'); }
{ const { g } = duel(); const D = g.s.duel, q0 = D.q.id; toOpen(g); g.adv(300); g.buzzRaw(Dp, D.id, 200); g.adv(WIN + 1); g.pick(Dp, D.id, wrongOf(D)); g.pick(A, D.id, wrongOf(D)); ok(g.s.stage === 'buzz' && g.s.duel.q.id !== q0 && !g.s.duel.cand, 'سؤال جديد يبدأ بلا ضغطات معلّقة');
  toOpen(g); g.adv(250); g.buzzRaw(A, D.id, 200); g.adv(WIN + 1); ok(g.s.duel.buzz.pid === A, 'والجرس العادل يعمل في السؤال الجديد'); }
// الفاصلة بالجرس العادل نفسه
{ const g = mk(3, 2); g.start(); toStage(g, 'orders'); const S = g.S; RR.setPhase(S, RR.CFG.PHASES.length - 1); g.s.queue = []; g.crown(); ok(g.s.stage === 'tie', 'تعادل في الصدارة: مواجهة فاصلة'); const T = g.s.tie, b = 'p' + T.teams[1] + '-0', o = 'p' + T.teams[0] + '-0'; toOpen(g);
  g.adv(350); g.tieBuzzRaw(o, 300); ok(!g.s.tie.buzz, 'الفاصلة: أول ضغطة تنتظر المهلة'); g.adv(150); g.tieBuzzRaw(b, 120); g.adv(WIN); ok(g.s.tie.buzz && g.s.tie.buzz.pid === b, 'الفاصلة: يفوز الأسرع ضغطًا');
  const w = T.q.c.map((_, k) => k).find(k => k !== T.q.a); g.tiePick(b, w); ok(!g.s.tie.buzz && !g.s.tie.cand, 'أخطأ: يعود الجرس للفريق الآخر بلا ضغطات قديمة'); g.tieBuzzRaw(o, 9000); g.adv(WIN + 1); ok(g.s.tie.buzz && g.s.tie.buzz.pid === o, 'والفريق الآخر يضغط ويفوز بالجرس'); }
console.log(`المواجهة بالخيارات: ${pass} نجح، ${fail} فشل`); process.exit(fail ? 1 : 0);
