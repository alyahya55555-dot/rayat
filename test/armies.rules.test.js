// اختبارات قواعد «حرب الجيوش»: كل قاعدة في docs/harb-aljuyush-spec.md لها فحص هنا
const path = require('path');
global.d3 = require(path.join(__dirname, '../r3d/node_modules/d3-delaunay'));
require('../proto/rayat-map.js');
const A = require('../game/armies.js'), C = A.CFG;
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('✗', m); } };
const eq = (a, b, m) => ok(a === b, m + ' (وُجد ' + a + ' والمتوقع ' + b + ')');
const throws = (f, m) => { try { f(); fail++; console.log('✗ (لم يُرفض)', m); } catch (e) { pass++; } };
const TEAMS = n => Array.from({ length: n }, (_, i) => ({ name: 'ف' + i, color: '#000' }));

// خريطة صغيرة يدوية. عاصمتان 0 و7، قلعة 8، ميناء 9، جزيرة صغيرة (10 منجم، 11 محجر)، وأرض خالية 12
//   0 ─ 1 ─ 3 ─ 5 ─ 7        9 (ميناء) يلاصق 1     8 (القلعة) تلاصق 3 و4
//   │ ╲ │   │ ╳ │   │        12 (خالية) تلاصق 2 و4
//   └── 2 ─ 4 ─ 6 ──┘
function mini() {
  const T = ['capital', 'farm', 'village', 'mine', 'quarry', 'farm', 'village', 'capital', 'castle', 'port', 'mine', 'quarry', 'farm', 'farm'];
  const nb = [[1, 2], [0, 2, 3, 9], [0, 1, 4, 12], [1, 4, 5, 8], [2, 3, 6, 8, 12], [3, 6, 7, 13], [4, 5, 7], [5, 6], [3, 4], [1], [11], [10], [2, 4], [5]];
  return { caps: [0, 7], regions: T.map((type, id) => ({ id, type, nb: nb[id], land: id === 10 || id === 11 ? 1 : 0, coast: id === 9 || id === 6 || id === 7, treasure: id === 10 ? 'goldmine' : id === 11 ? 'bigquarry' : null, name: 'r' + id, at: [id * 10, 0] })) };
}
const fresh = (month = 0) => { const S = A.setup(mini(), TEAMS(2), { seed: 0 }); if (month) S.month = month; return S; };
const round = (S, plans) => { A.startRound(S); Object.keys(plans || {}).forEach(t => A.plan(S, +t, plans[t])); return A.reveal(S); };
const gold = (S, g) => S.teams.forEach(T => { T.gold = g; });

// 1) الإعداد على الخرائط الحقيقية لكل عدد فرق
for (let n = 2; n <= 6; n++) for (const seed of [1, 7, 42]) {
  const M = RayatMap.build(n, seed), S = A.setup(M, TEAMS(n), { seed });
  eq(A.check(S).length, 0, `إعداد سليم (${n} فرق، خريطة ${seed})`);
  ok(S.teams.every(T => A.lands(S, T.id).length === 1 + C.START_LANDS), 'لكل فريق عاصمة وأرضان');
  ok(S.teams.every(T => S.regions[T.cap].army === C.CAP_ARMY && T.gold === C.START_GOLD), 'جيش العاصمة والخزينة');
  ok(S.teams.every(T => A.lands(S, T.id).filter(r => r.id !== T.cap).every(r => r.army === C.START_ARMY && S.regions[T.cap].nb.includes(r.id))), 'أرضا البداية ملاصقتان للعاصمة بجيشيهما');
  const castle = S.regions.filter(r => r.type === 'castle'); ok(castle.length === 1 && castle[0].owner == null && castle[0].army === C.NEUTRAL.castle && castle[0].wall, 'القلعة محايدة بحاميتها وسورها');
  ok(['goldmine', 'bigquarry', 'observatory', 'port'].every(l => S.regions.some(r => r.landmark === l)), 'المعالم الأربعة موجودة');
  ok(S.regions.filter(r => r.owner == null && r.landmark && r.landmark !== 'port').every(r => r.army === C.NEUTRAL.landmark), 'المنجم والمحجر والمرصد بحامية محايدة');
  ok(S.regions.filter(r => r.owner == null && r.land && !r.landmark).every(r => r.army === C.NEUTRAL.isle), 'أراضي الجزيرتين الصغيرتين محروسة');
  ok(S.regions.filter(r => r.owner == null && !r.land && !r.landmark && r.type !== 'castle').every(r => r.army === 0), 'بقية الأراضي خالية للتوسّع');
  eq(S.teams.map(T => A.score(S, T.id)).join(), S.teams.map(() => 4).join(), 'نقاط البداية متساوية (المدينة بنقطتين)');
}

// 2) الشهور تفتح الأدوات بالتدريج
{ const S = fresh(); S.regions[1].army = 6; S.regions[3].owner = 1; S.regions[3].army = 2; gold(S, 40);
  A.startRound(S);
  ok(/لم ينفتح/.test(A.validate(S, 0, { act: { k: 'attack', from: 1, to: 3 } })), 'الشهر الأول: لا هجوم');
  ok(/لم تنفتح/.test(A.validate(S, 0, { buys: [{ k: 'wall', r: 1 }] })), 'الشهر الأول: لا أسوار');
  eq(A.validate(S, 0, { buys: [{ k: 'sol', r: 1, n: 2 }], moves: [{ from: 0, to: 1, n: 3 }], act: { k: 'expand', r: 12 } }), null, 'الشهر الأول: تجنيد ونقل وتوسّع');
  S.month = 1; eq(A.validate(S, 0, { act: { k: 'attack', from: 1, to: 3 }, buys: [{ k: 'wall', r: 1 }] }), null, 'الشهر الثاني: هجوم وأسوار');
  ok(/لم ينفتح/.test(A.validate(S, 0, { buys: [{ k: 'cat', r: 1 }] })), 'الشهر الثاني: لا منجنيق');
  S.regions[4].owner = 0; S.regions[4].army = 6; ok(/القلعة/.test(A.validate(S, 0, { act: { k: 'attack', from: 4, to: 8 } })), 'الشهر الثاني: القلعة مغلقة');
  S.month = 2; eq(A.validate(S, 0, { act: { k: 'attack', from: 4, to: 8 }, buys: [{ k: 'cat', r: 4 }] }), null, 'الشهر الثالث: القلعة والمنجنيق');
  S.regions[5].army = 2; S.regions[3].army = 8; ok(/العواصم/.test(A.validate(S, 1, { act: { k: 'attack', from: 3, to: 1 } }) || '') === false, 'أرض عادية تُهاجم');
  S.regions[1].owner = 1; S.regions[1].army = 9; ok(/العواصم/.test(A.validate(S, 1, { act: { k: 'attack', from: 1, to: 0 } })), 'الشهر الثالث: العاصمة لا تُهاجم');
  S.month = 3; eq(A.validate(S, 1, { act: { k: 'attack', from: 1, to: 0 } }), null, 'الشهر الرابع: العواصم تنفتح'); }

// 3) ضوابط القرار: الشراء والنقل والتوسّع والهجوم
{ const S = fresh(1); gold(S, 9); A.startRound(S);
  ok(/الذهب/.test(A.validate(S, 0, { buys: [{ k: 'sol', r: 0, n: 5 }] })), 'لا شراء بلا ذهب');
  ok(/أرضك/.test(A.validate(S, 0, { buys: [{ k: 'sol', r: 5, n: 1 }] })), 'الشراء على أرضك فقط');
  gold(S, 99); ok(/أقصى/.test(A.validate(S, 0, { buys: [{ k: 'sol', r: 0, n: 4 }, { k: 'sol', r: 1, n: 3 }] })), 'أقصى التجنيد في الجولة ' + C.BUY_MAX);
  S.regions[1].army = C.CAP.land - 1; ok(/لا تسع/.test(A.validate(S, 0, { buys: [{ k: 'sol', r: 1, n: 2 }] })), 'سعة الأرض تمنع الشراء');
  ok(/لا تسع/.test(A.validate(S, 0, { moves: [{ from: 0, to: 1, n: 2 }] })), 'سعة الأرض تمنع النقل');
  eq(A.capOf(S.regions[0]), C.CAP.city, 'المدينة أوسع'); eq(A.capOf(S.regions[8]), C.CAP.castle, 'القلعة أوسع');
  S.regions[1].army = 3; S.regions[1].wall = true; ok(/فيها سور/.test(A.validate(S, 0, { buys: [{ k: 'wall', r: 1 }] })), 'سور واحد للأرض');
  ok(/حارس/.test(A.validate(S, 0, { moves: [{ from: 1, to: 2, n: 3 }] })), 'يبقى في الأرض حارس');
  ok(/بين أراضيك/.test(A.validate(S, 0, { moves: [{ from: 0, to: 0, n: 1 }] })), 'النقل بين أرضين مختلفتين'); ok(/بين أراضيك/.test(A.validate(S, 0, { moves: [{ from: 1, to: 3, n: 1 }] })), 'لا نقل إلى أرض غيرك');
  ok(/نقلتان/.test(A.validate(S, 0, { moves: [{ from: 1, to: 0, n: 1 }, { from: 0, to: 2, n: 1 }, { from: 2, to: 1, n: 1 }] })), 'نقلتان فقط في الجولة');
  S.regions[12].owner = 0; S.regions[12].army = 5; ok(/مجاورة/.test(A.validate(S, 0, { moves: [{ from: 12, to: 0, n: 1 }] })), 'النقل إلى أرض مجاورة');
  ok(/لا تصل/.test(A.validate(S, 0, { act: { k: 'expand', r: 13 } })), 'التوسّع للملاصق فقط');
  ok(/لا تصل/.test(A.validate(S, 0, { act: { k: 'expand', r: 3 } })), 'لا توسّع إلى أرض محروسة');
  S.regions[1].army = 2; ok(/3 جنود/.test(A.validate(S, 0, { act: { k: 'attack', from: 1, to: 3 } })), 'الهجوم من أرض فيها 3 فأكثر');
  eq(A.validate(S, 0, { act: { k: 'attack', from: 1, to: 3 }, buys: [{ k: 'sol', r: 1, n: 1 }] }), null, 'التجنيد في الجولة نفسها يكمل شرط الهجوم');
  ok(/خالية/.test(A.validate(S, 0, { act: { k: 'attack', from: 12, to: 4 } })), 'الأرض الخالية تؤخذ بالتوسّع لا بالهجوم');
  ok(/أرضك/.test(A.validate(S, 0, { act: { k: 'attack', from: 0, to: 1 } })), 'لا تهاجم أرضك');
  const o = A.options(S, 0); ok(o.expand.includes(4) && o.expand.includes(9) && !o.expand.includes(3), 'قائمة التوسّع'); ok(o.attack.some(a => a.from === 12 && a.to === 4) === false && o.price.sol === 2, 'قائمة الهجوم والأسعار');
  throws(() => A.plan(S, 0, { act: { k: 'expand', r: 13 } }), 'قرار مخالف يُرفض'); throws(() => A.ask(S, [1, 1]), 'لا سؤال قبل الكشف'); }

// 4) الكشف: الشراء ثم النقل ثم التوسّع، والتنازع على أرض
{ const S = fresh(); gold(S, 10); S.regions[4].owner = null;
  round(S, { 0: { act: { k: 'expand', r: 12 }, buys: [{ k: 'sol', r: 0, n: 2 }], moves: [{ from: 0, to: 1, n: 4 }] } });
  eq(S.teams[0].gold, 6, 'ثمن الجنود خُصم'); eq(S.regions[0].army, C.CAP_ARMY + 2 - 4, 'الشراء ثم النقل'); eq(S.regions[1].army, C.START_ARMY + 4, 'النقل وصل');
  ok(S.regions[12].owner === 0 && S.regions[12].army === C.SETTLE_ARMY, 'التوسّع يضع الراية وحامية المستوطنين');
  eq(S.round.plans[1].act.k, 'charge', 'من لم يقرّر عمله شحن'); eq(S.round.stage, 'quiet', 'جولة بلا معركة'); eq(S.round.nQ, C.QUIET_QUESTIONS, 'أسئلة الجولة الهادئة');
  A.ask(S, [1, .5]); A.ask(S, [0, 1]); throws(() => A.ask(S, [1, 1]), 'لا سؤال بعد اكتمال أسئلة الجولة');
  eq(S.teams[0].gold, 6 + C.GOLD_Q, 'ذهب المتوسّع بنسبة إصابته'); eq(S.teams[1].gold, 10 + Math.round(C.GOLD_Q * .5) * C.CHARGE_MULT + C.GOLD_Q * C.CHARGE_MULT, 'ذهب الشاحن مضاعف');
  A.endRound(S); eq(S.week, 1, 'الأسبوع يتقدم'); eq(A.check(S).length, 0, 'الحالة سليمة');
  // تنازع: الأرض 4 يريدها الفريقان، والأقل أرضًا يأخذها
  S.regions[6].nb.includes(4); round(S, { 0: { act: { k: 'expand', r: 4 } }, 1: { act: { k: 'expand', r: 4 } } });
  eq(S.regions[4].owner, 1, 'عند التنازع يأخذها الأقل أرضًا'); eq(S.round.plans[0].act.k, 'charge', 'من سُبق صار عمله شحنًا'); ok(S.events.some(e => e.t === 'expandLost' && e.team === 0), 'حدث السبق مسجّل'); }

// 5) المعركة: الضربة بنسبة الإصابة، والسور ينصّفها، والمنجنيق والمرصد يزيدانها، والخطأ له ثمن
{ const S = fresh(1); S.regions[1].army = 9; S.regions[3].owner = 1; S.regions[3].army = 20; S.regions[3].landmark = null;
  const R = round(S, { 0: { act: { k: 'attack', from: 1, to: 3 } } });
  eq(S.regions[1].army, 1, 'يبقى في أرض الانطلاق حارس'); eq(R.battles[0].sides[0].n, 8, 'الجيش كله يزحف'); eq(R.nQ, C.QUESTIONS, 'ثلاثة أسئلة عند المعركة');
  let o = A.ask(S, [1, .5]).battles[0];
  eq(o.defLost, C.POW, 'إجابة كاملة = ضربة كاملة'); eq(o.atk[0].lost, Math.round(C.POW * .5), 'ضربة المدافع بنسبة إصابته'); eq(S.teams[0].gold, C.START_GOLD, 'المحارب لا يأخذ ذهبًا'); eq(S.teams[1].gold, C.START_GOLD + Math.round(C.GOLD_Q * .5) * C.CHARGE_MULT, 'المدافع يدافع تلقائيًا وإجابته تخدم عمله أيضًا (شحن)');
  o = A.ask(S, [.25, .25]).battles[0]; eq(o.defLost, 1 + C.PANIC_LOSS, 'من أصاب أقل من نصفه خسر جنديًا زائدًا (المدافع)'); eq(o.atk[0].lost, 1 + C.PANIC_LOSS, 'وكذلك المهاجم'); ok(o.atk[0].panic && o.defPanic, 'علامة الذعر');
  o = A.ask(S, [0, 0]).battles[0]; eq(o.defLost, C.PANIC_LOSS, 'لا إصابة: لا ضربة');
  const e = A.endRound(S); eq(e.battles[0].out.t, 'held', 'ثلاثة أسئلة والمدافع واقف: صمد'); eq(S.regions[1].army, 1 + 8 - 2 - 2 - 1, 'الناجون يرجعون'); eq(S.regions[3].army, 20 - 4 - 2 - 1, 'الخسائر باقية (حصار)'); eq(S.teams[1].stats.holds, 1, 'يُحسب صمودًا'); }
{ const S = fresh(1); S.regions[1].army = 9; S.regions[3].owner = 1; S.regions[3].army = 20; S.regions[3].wall = true; S.regions[3].landmark = null;
  round(S, { 0: { act: { k: 'attack', from: 1, to: 3 } } }); eq(A.ask(S, [1, 0]).battles[0].defLost, C.POW * C.WALL + C.PANIC_LOSS, 'السور ينصّف الضربة'); A.endRound(S);
  S.regions[1].army = 9; S.regions[1].cat = true; round(S, { 0: { act: { k: 'attack', from: 1, to: 3 } } }); eq(A.ask(S, [1, 1]).battles[0].defLost, (C.POW + C.CAT_POW) * C.WALL, 'المنجنيق يزيد الضربة'); A.endRound(S);
  S.regions[1].army = 9; S.regions[3].wall = false; S.regions[3].cat = true; S.regions[3].army = 20; round(S, { 0: { act: { k: 'attack', from: 1, to: 3 } } }); eq(A.ask(S, [0, 1]).battles[0].atk[0].lost, C.POW + C.CAT_POW + C.PANIC_LOSS, 'منجنيق المدافع يزيد ضربته'); A.endRound(S);
  S.regions[1].army = 9; S.regions[3].cat = false; S.regions[3].army = 20; S.regions[5].landmark = 'observatory'; round(S, { 0: { act: { k: 'attack', from: 1, to: 3 } } }); eq(A.ask(S, [1, 1]).battles[0].atk[0].lost, C.POW + C.OBS_POW, 'المرصد المجاور يقوّي دفاع صاحبه'); A.endRound(S);
  S.month = 4; S.regions[5].landmark = null; S.regions[1].cat = false; S.regions[1].army = 12; S.regions[3].army = 20; round(S, { 0: { act: { k: 'attack', from: 1, to: 3 } } }); eq(A.ask(S, [1, 1]).battles[0].defLost, C.POW * C.FINAL_MULT, 'الشهر الأخير: الضربة مضاعفة'); }

// 6) الفتح: الناجون يدخلون، وأهل الأرض ينضمون، والغنيمة، والسور ينهدم، والمنجنيق يُغنم
{ const S = fresh(1); S.regions[1].army = 9; S.regions[3].owner = 1; S.regions[3].army = 3; S.regions[3].wall = true; S.regions[3].cat = true; S.regions[3].landmark = null; gold(S, 0);
  round(S, { 0: { act: { k: 'attack', from: 1, to: 3 } } }); let o = A.ask(S, [1, .5]).battles[0]; eq(o.defN, 1, 'السور أبقى حارسًا'); ok(!o.out, 'المعركة مستمرة');
  o = A.ask(S, [1, .5]).battles[0]; eq(o.out.t, 'conquer', 'سقطت الأرض'); eq(S.regions[3].owner, 0, 'المالك الجديد');
  eq(S.regions[3].army, 8 - 2 * Math.round((C.POW + C.CAT_POW) * .5) + C.RECRUIT, 'الناجون يدخلون ومعهم من انضم من أهلها'); ok(!S.regions[3].wall && S.regions[3].cat, 'السور انهدم والمنجنيق غُنم');
  eq(S.teams[0].gold, C.SPOILS + C.SALVAGE, 'غنيمة الفتح وحجارة السور'); eq(S.regions[1].army, 1, 'أرض الانطلاق بحارسها'); eq(S.teams[0].stats.wins, 1, 'فتح محسوب'); eq(S.teams[1].stats.lost, 1, 'خسارة محسوبة');
  A.ask(S, [1, 1]); eq(S.teams[0].gold, C.SPOILS + C.SALVAGE + C.GOLD_Q, 'بعد انتهاء معركته يأخذ ذهب السؤال'); A.endRound(S); eq(A.check(S).length, 0, 'الحالة سليمة بعد الفتح'); }

// 6b) فني الطرفان معًا: الأرض لصاحبها بحارس واحد
{ const S = fresh(1); S.regions[1].army = 5; S.regions[3].owner = 1; S.regions[3].army = 4; S.regions[3].landmark = null;
  round(S, { 0: { act: { k: 'attack', from: 1, to: 3 } } }); const o = A.ask(S, [1, 1]).battles[0]; eq(o.out.t, 'held', 'فني الطرفان: صمدت'); eq(S.regions[3].owner, 1, 'الأرض لصاحبها'); eq(S.regions[3].army, 1, 'بحارس واحد'); eq(S.regions[1].army, 1, 'ولم يرجع من المهاجمين أحد'); }

// 7) الاندحار: المهاجم يفنى
{ const S = fresh(1); S.regions[1].army = 4; S.regions[3].owner = 1; S.regions[3].army = 10; S.regions[3].landmark = null;
  round(S, { 0: { act: { k: 'attack', from: 1, to: 3 } } }); const o = A.ask(S, [0, 1]).battles[0]; eq(o.out.t, 'repelled', 'اندحر المهاجم'); eq(S.regions[1].army, 1, 'لم يبقَ إلا الحارس'); eq(S.regions[3].owner, 1, 'الأرض لصاحبها'); A.ask(S, [1, 1]); A.ask(S, [1, 1]); A.endRound(S); eq(A.check(S).length, 0, 'سليمة'); }

// 8) مهاجمان على أرض واحدة: ضربة المدافع تتوزع، والأرض لمن بقي له أكثر
{ const S = A.setup(mini(), TEAMS(3).slice(0, 2), {}); S.month = 1; S.teams.push({ id: 2, name: 'ف2', cap: 13, gold: 0, stats: { ...S.teams[0].stats } });
  S.regions[13].owner = 2; S.regions[13].army = 5; S.regions[12].owner = 2; S.regions[12].army = 7; S.regions[2].army = 9; S.regions[4].owner = 1; S.regions[4].army = 6; S.regions[4].landmark = null;
  const R = round(S, { 0: { act: { k: 'attack', from: 2, to: 4 } }, 2: { act: { k: 'attack', from: 12, to: 4 } } }); eq(R.battles.length, 1, 'معركة واحدة على الأرض'); eq(R.battles[0].sides.length, 2, 'بمهاجمَين');
  let o = A.ask(S, [.5, 1, .5]).battles[0]; eq(o.defLost, 4, 'ضربتا المهاجمَين تجتمعان'); eq(o.atk[0].lost + o.atk[1].lost, C.POW, 'ضربة المدافع تتوزع');
  o = A.ask(S, [.5, 0, .5]).battles[0]; eq(o.out.t, 'conquer', 'سقطت'); eq(o.out.team, 0, 'لمن بقي له أكثر'); eq(S.regions[4].owner, 0, 'المالك'); eq(S.regions[12].army, 1 + 6 - 2, 'المهاجم الآخر يرجع بمن بقي'); }

// 9) التقاء جيشين زحف كلٌّ منهما على أرض الآخر
{ const S = fresh(1); S.regions[1].army = 9; S.regions[3].owner = 1; S.regions[3].army = 6; S.regions[3].landmark = null;
  const R = round(S, { 0: { act: { k: 'attack', from: 1, to: 3 } }, 1: { act: { k: 'attack', from: 3, to: 1 } } }); eq(R.battles.length, 1, 'معركة واحدة على الحد'); eq(R.battles[0].kind, 'field', 'نوعها التقاء');
  let o = A.ask(S, [1, .5]).battles[0]; eq(o.atk[1].n, 1, 'جيش الثاني تضرر'); o = A.ask(S, [1, 1]).battles[0]; eq(o.out.t, 'conquer', 'من فني جيشه سقطت أرضه'); eq(S.regions[3].owner, 0, 'الأرض للغالب'); eq(S.regions[3].army, 8 - 2 - 4 + C.RECRUIT, 'بجيشه الباقي'); }

// 10) العاصمة: تسقط من الشهر الرابع، وصاحبها ينقل عاصمته، والفاتح يغنم نصف الخزينة
{ const S = fresh(3); S.regions[1].owner = 1; S.regions[1].army = 12; S.regions[0].army = 2; S.regions[2].army = 5; S.teams[0].gold = 9; S.teams[1].gold = 0;
  round(S, { 1: { act: { k: 'attack', from: 1, to: 0 } } }); const o = A.ask(S, [0, 1]).battles[0];
  eq(o.out.t, 'conquer', 'العاصمة سقطت'); eq(S.teams[0].cap, 2, 'العاصمة تنتقل إلى أقوى أرض باقية'); eq(S.regions[0].oldCap, 0, 'تُعلَّم عاصمة قديمة'); eq(S.teams[1].gold, 4 + C.SPOILS, 'الفاتح يغنم نصف الخزينة'); eq(S.teams[0].gold, 5, 'وصاحبها يبقى له النصف');
  eq(A.score(S, 1), 2 + 1 + 1 + 2 + 1, 'المدينة بنقطتين لمن يملكها'); eq(A.score(S, 0), 1, 'والعاصمة الجديدة أرض عادية'); ok(S.teams[0].stats.capLost === 1 && S.teams[1].stats.capTaken === 1, 'محسوبة'); A.ask(S, [1, 1]); A.ask(S, [1, 1]); A.endRound(S); eq(A.check(S).length, 0, 'سليمة');
  // المعقل الأخير لا يسقط
  S.regions[0].army = 9; ok(/المعقل الأخير/.test(A.validate(S, 1, { act: { k: 'attack', from: 0, to: 2 } }) || (A.startRound(S), A.validate(S, 1, { act: { k: 'attack', from: 0, to: 2 } }))), 'المعقل الأخير لا يُهاجم'); }
{ const S = fresh(3); S.regions[1].owner = 1; S.regions[1].army = 12; S.regions[5].army = 12; S.regions[12].owner = 1; S.regions[12].army = 9; S.regions[0].army = 1; S.regions[2].army = 1; S.regions[5].nb.push(0); S.regions[0].nb.push(5);
  S.teams.push({ id: 2, name: 'ف2', cap: 13, gold: 0, stats: { ...S.teams[0].stats } }); S.regions[13].owner = 2; S.regions[13].army = 4; S.regions[12].owner = 2;
  round(S, { 1: { act: { k: 'attack', from: 1, to: 0 } }, 2: { act: { k: 'attack', from: 12, to: 2 } } }); A.ask(S, [0, 1, 1]);
  eq(A.lands(S, 0).length, 1, 'هوجمت أرضاه معًا فبقيت له واحدة'); ok(A.lands(S, 0)[0].army >= 1, 'والمعقل الأخير صمد بحارس'); eq(A.check(S).length, 0, 'سليمة'); }

// 11) الانسحاب والتسليم
{ const S = fresh(1); S.regions[1].army = 9; S.regions[3].owner = 1; S.regions[3].army = 20; S.regions[3].landmark = null;
  round(S, { 0: { act: { k: 'attack', from: 1, to: 3 } } }); A.ask(S, [.5, .5]); A.withdraw(S, 0); eq(S.regions[1].army, 1 + 8 - 2, 'المنسحب يرجع بجيشه'); ok(S.round.battles[0].done, 'المعركة انتهت'); throws(() => A.withdraw(S, 0), 'لا انسحاب بلا معركة');
  const g = S.teams[0].gold; A.ask(S, [1, 1]); eq(S.teams[0].gold, g + C.GOLD_Q, 'بعد الانسحاب يأخذ ذهب السؤال'); A.ask(S, [1, 1]); A.endRound(S);
  S.regions[1].army = 9; S.regions[3].army = 6; round(S, { 0: { act: { k: 'attack', from: 1, to: 3 } } }); A.ask(S, [.5, .5]); A.concede(S, 1);
  eq(S.regions[3].owner, 0, 'الأرض المسلَّمة للمهاجم'); eq(S.regions[5].army, C.START_ARMY + 4, 'وجيش المدافع نجا إلى أرض مجاورة'); throws(() => A.concede(S, 1), 'لا تسليم بلا هجوم'); A.ask(S, [1, 1]); A.ask(S, [1, 1]); A.endRound(S); eq(A.check(S).length, 0, 'سليمة'); }

// 12) الشهر الجديد: المدد وسفينة التاجر
{ let bad = 0; for (let sd = 0; sd < 12; sd++) { const S = fresh(); S.seed = sd; A.setMonth(S, 1); if ([S.offer.cheap, S.offer.dear].includes('cat')) bad++; } eq(bad, 0, 'التاجر لا يعرض المنجنيق قبل أن ينفتح'); }
{ const S = fresh(); S.regions[12].owner = 0; S.regions[12].army = 3; S.regions[1].army = C.CAP.land;
  A.setMonth(S, 1); eq(S.regions[2].army, C.START_ARMY + C.REINF_PER, 'كل أرض تجنّد من أهلها'); eq(S.regions[0].army, C.CAP_ARMY + C.REINF_PER + C.REINF_BASE, 'والعاصمة تزيد'); eq(S.regions[1].army, C.CAP.land, 'ولا مدد فوق السعة');
  eq(S.regions[7].army, C.CAP_ARMY + C.REINF_PER + C.REINF_BASE + C.REINF_AID, 'أقل الفرق أرضًا يُعان'); ok(S.offer && S.offer.cheap !== S.offer.dear, 'التاجر يعلن سعر الشهر');
  eq(A.priceOf(S, 0, S.offer.cheap), C.PRICE[S.offer.cheap] - C.DELTA[S.offer.cheap], 'الأرخص'); eq(A.priceOf(S, 0, S.offer.dear), C.PRICE[S.offer.dear] + C.DELTA[S.offer.dear], 'الأغلى');
  S.regions[9].owner = 0; S.regions[9].army = 1; eq(A.priceOf(S, 0, S.offer.cheap), Math.max(1, C.PRICE[S.offer.cheap] - C.DELTA[S.offer.cheap] - 1), 'صاحب الميناء يشتري من التاجر بأرخص');
  S.offer = null; S.regions[11].owner = 0; S.regions[11].army = 1; eq(A.priceOf(S, 0, 'wall'), Math.ceil(C.PRICE.wall * C.QUARRY_WALL), 'صاحب المحجر الكبير يبني بنصف الثمن'); eq(A.priceOf(S, 1, 'wall'), C.PRICE.wall, 'وغيره بالثمن كاملًا');
  throws(() => { A.startRound(S); A.setMonth(S, 2); }, 'لا شهر جديد والجولة جارية'); }

// 13) دخل المنجم والقلعة كل جولة، والإنزال البحري من الميناء
{ const S = fresh(2); S.regions[10].owner = 0; S.regions[10].army = 1; S.regions[8].owner = 1; S.regions[8].army = 2; gold(S, 0);
  round(S, {}); A.ask(S, [0, 0]); A.ask(S, [0, 0]); A.endRound(S); eq(S.teams[0].gold, C.INCOME.goldmine, 'دخل المنجم'); eq(S.teams[1].gold, C.INCOME.castle, 'خراج القلعة'); eq(A.score(S, 1), 4 + C.POINTS.castle, 'القلعة بأربع أراضٍ');
  S.regions[9].owner = 0; S.regions[9].army = 6; A.startRound(S);
  eq(A.validate(S, 0, { act: { k: 'attack', from: 9, to: 6, sea: true } }), null, 'إنزال بحري على ساحل بعيد'); ok(/الساحل/.test(A.validate(S, 0, { act: { k: 'attack', from: 9, to: 5, sea: true } })), 'ليس على الساحل'); ok(/الميناء/.test(A.validate(S, 0, { act: { k: 'attack', from: 1, to: 6, sea: true } })), 'الإبحار من الميناء فقط');
  ok(A.options(S, 0).attack.some(a => a.sea && a.to === 6), 'الإنزال في قائمة الخيارات'); S.month = 1; ok(/لم ينفتح/.test(A.validate(S, 0, { act: { k: 'attack', from: 9, to: 6, sea: true } })), 'الإنزال من الشهر الثالث'); }

// 14) النهاية: الأكثر أرضًا، والتعادل بفاصلة
{ const S = fresh(4); S.regions[12].owner = 0; S.regions[12].army = 1; const f = A.finish(S); eq(f.winner, 0, 'الأكثر أرضًا يفوز'); ok(S.done, 'انتهت'); eq(A.ranking(S)[0].team, 0, 'الترتيب'); throws(() => A.startRound(S), 'لا جولة بعد النهاية'); }
{ const S = fresh(4); const f = A.finish(S); ok(f.tie && f.tie.length === 2 && !S.done, 'تعادل: فاصلة'); throws(() => A.tiePoint(S, 5), 'ليس من المتعادلين'); A.tiePoint(S, 1); ok(!S.done, 'نقطة لا تكفي'); A.tiePoint(S, 0); A.tiePoint(S, 1); ok(S.done && S.winner === 1, 'أول من يبلغ نقطتين يفوز'); eq(A.ranking(S)[0].team, 1, 'الفائز بالفاصلة أول الترتيب'); }

// 15) الحتمية والفحص
{ const run = () => { const S = A.setup(RayatMap.build(4, 5), TEAMS(4), { seed: 3 }); for (let m = 0; m < 5; m++) { if (m) A.setMonth(S, m); for (let k = 0; k < 3; k++) { A.startRound(S); S.teams.forEach(T => { const o = A.options(S, T.id); A.plan(S, T.id, { act: o.attack[0] ? { k: 'attack', ...o.attack[0] } : o.expand[0] != null ? { k: 'expand', r: o.expand[0] } : { k: 'charge' } }); }); const R = A.reveal(S); for (let q = 0; q < R.nQ; q++) A.ask(S, S.teams.map(T => ((T.id + q + k) % 5) / 4)); A.endRound(S); } } A.finish(S); return JSON.stringify(S); };
  ok(run() === run(), 'المدخلات نفسها تعطي الحالة نفسها'); const S = fresh(); const K = A.clone(S); K.regions[0].army = -1; K.teams[0].gold = 1.5; ok(A.check(K).length >= 2 && A.check(S).length === 0, 'الفحص يكشف الحالة المعوجّة'); }

console.log(`قواعد حرب الجيوش: ${pass} نجح، ${fail} فشل`); process.exit(fail ? 1 : 0);
