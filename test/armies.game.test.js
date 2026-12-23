// «حرب الجيوش»: اختبار تسلسل المسابقة عند المشرف بساعة افتراضية ولاعبين آليين، من الانتظار حتى التتويج.
// المدد الأربع، الأدوار الثلاثة ودورانها، القرار السرّي وصحته، الأسئلة والضربات، الانسحاب والتنازل، البيني، الفاصلة بالجرس، الإيقاف، الحفظ والاستئناف، وما يُبث للجوالات.
const { play, ArmiesGame, A, rng, COLORS, NAMES } = require('./armies.play.js');
const Sync = require('../app/sync.js');
let pass = 0, fail = 0; const ok = (c, m) => { if (c) pass++; else { fail++; console.log('✗', m); } };
const avg = a => a.reduce((x, y) => x + y, 0) / Math.max(1, a.length), mk = (n, o = {}) => { let clock = 1e12; const g = new ArmiesGame(Object.assign({ now: () => clock, rnd: rng(5), bank: globalThis.RAYAT_BANK, binis: globalThis.RAYAT_BINIS, teams: NAMES.slice(0, n).map((x, i) => ({ name: x, color: COLORS[i] })), mapSeed: 9, total: 60 }, o)); return { g, adv: ms => { clock += ms; g.tick(); }, now: () => clock }; };
const until = (X, f, max = 200000) => { let k = 0; while (!f(X.g) && k++ < max) X.adv(250); return f(X.g); };

// ===== ١) مسابقات كاملة بالمدد الأربع =====
console.log('المدة | الفعلية (د) | الجولات | الأسئلة | المعارك | فتوح | زمن الجولة (ث)');
for (const total of [40, 50, 60, 90]) {
  const st = { mins: [], rounds: [], qs: [], battles: [], conq: [] };
  for (let seed = 1; seed <= 8; seed++) { const n = 2 + (seed % 5), res = play(seed * 13 + total, n, 1 + (seed % 4), { total, binis: seed % 2 === 0, wd: seed % 3 === 0 }), g = res.g, s = g.s, S = g.S, c = g.timeInfo(), mins = c.el / 60000, tag = `${total}د/${seed}`;
    ok(!res.errs.length, `${tag}: لا خلل (${res.errs.slice(0, 2).join(' | ')})`); ok(s.stage === 'crown' && s.winner != null && S.done, `${tag}: انتهت بتتويج`);
    const play0 = ArmiesGame.PLANS[total].reduce((x, y) => x + y, 0); /* دقائق اللعب، وما بقي من المدة للتتويج */ ok(mins <= total + 1.5, `${tag}: لم تتجاوز المدة (${mins.toFixed(1)})`); ok(mins >= play0 - 1.2, `${tag}: لم تنتهِ مبكرًا (${mins.toFixed(1)} من ${play0})`);
    const months = S.events.filter(e => e.t === 'month').map(e => e.key); ok(['settle', 'march', 'siege', 'capitals', 'final'].every(k => months.includes(k)), `${tag}: مرّت بالشهور الخمسة (${months.join(',')})`);
    ok(!A.check(S).length, `${tag}: الحالة سليمة في النهاية`); ok(s.awards && Array.isArray(s.awards.teams), `${tag}: ألقاب الختام`);
    const P = g.pub(); ok(P.rank && P.rank.length === n && P.rank[0].team === s.winner, `${tag}: الترتيب يبدأ بالفائز`);
    if (seed % 2 === 0) ok(res.binisDone >= 1 && S.events.some(e => e.t === 'bonus'), `${tag}: جرى بيني وأُعطيت جائزته (${res.binisDone})`);
    st.mins.push(mins); st.rounds.push(S.week); st.qs.push(s.qN); st.battles.push(S.events.filter(e => e.t === 'reveal').reduce((a, e) => a + e.battles.length, 0)); st.conq.push(S.events.filter(e => e.t === 'conquer').length); }
  console.log(`${total} | ${avg(st.mins).toFixed(1)} | ${avg(st.rounds).toFixed(1)} | ${avg(st.qs).toFixed(1)} | ${avg(st.battles).toFixed(1)} | ${avg(st.conq).toFixed(1)} | ${(avg(st.mins) * 60 / avg(st.rounds)).toFixed(0)}`);
  ok(avg(st.rounds) >= total * .33 && avg(st.rounds) <= total * .75, `${total}د: عدد الجولات معقول (${avg(st.rounds).toFixed(1)})`);
}

// ===== ٢) ما يُبث: يصل الجوالَ بالفروق كما هو عند المشرف حرفًا بحرف، في كل خطوة من مسابقة كاملة =====
{ const out = new Sync.Out(); let got = null, n = 0, bad = 0, maxFull = 0; const inn = new Sync.In({ out: P => { got = P; } }); let hs = 'h1';
  const res = play(77, 4, 3, { total: 40, wd: true, binis: true, onStep: g => { const P = g.pub(); P.hs = hs; const m = out.next(P); if (m.t === 'state') { inn.full(JSON.parse(JSON.stringify(m.d))); maxFull = Math.max(maxFull, m.bytes); } else inn.delta(JSON.parse(JSON.stringify(m.d)));
    n++; const a = JSON.stringify(Sync.sortTop(Object.assign({}, JSON.parse(JSON.stringify(P))))), b = JSON.stringify(got); if (a !== b) bad++; } });
  ok(!res.errs.length && res.g.s.stage === 'crown', 'المزامنة: المسابقة اكتملت'); ok(bad === 0, `المزامنة: حالة الجوال تطابق المشرف في ${n} خطوة (اختلف ${bad})`);
  ok(out.stats.delta > out.stats.full * 5, `المزامنة: أغلب الرسائل فروق صغيرة (${out.stats.delta} فرقًا و${out.stats.full} كاملة)`); ok(maxFull < 12000, `المزامنة: الحالة الكاملة صغيرة (${maxFull} حرفًا)`);
  console.log(`المزامنة: ${n} خطوة، ${out.stats.delta} فرقًا بمتوسط ${Math.round(out.stats.deltaBytes / Math.max(1, out.stats.delta))} حرفًا، والكاملة حتى ${maxFull} حرفًا`); }

// ===== ٣) الأدوار =====
{ const X = mk(3), g = X.g; g.join('a1', 'أ', 0); g.join('b1', 'ب', 1); g.join('b2', 'ب٢', 1); g.join('c1', 'ج', 2); g.join('c2', 'ج٢', 2); g.join('c3', 'ج٣', 2); g.join('c4', 'ج٤', 2); g.start();
  const R = g.s.roles; ok(R[0].lead === 'a1' && R[0].gold === 'a1' && R[0].army === 'a1', 'الأدوار: العضو الواحد يتولاها كلها');
  ok(R[1].lead === 'b1' && R[1].gold === 'b2' && R[1].army === 'b1', 'الأدوار: العضوان يتقاسمانها (القائد ومعه الجيش، وزميله الخزينة)');
  ok(new Set([R[2].lead, R[2].gold, R[2].army]).size === 3 && R[2].lead === 'c1', 'الأدوار: ثلاثة أعضاء فأكثر لكلٍّ دوره');
  g.offline('c1'); ok(g.s.roles[2].lead && g.s.roles[2].lead !== 'c1' && g.s.players[g.s.roles[2].lead].online, 'الأدوار: القائد المنقطع يخلفه زميل متصل'); ok(new Set([g.s.roles[2].lead, g.s.roles[2].gold, g.s.roles[2].army]).size === 3, 'الأدوار: بعد الانقطاع بقيت الأدوار عند ثلاثة مختلفين');
  g.join('c1', 'ج', 2); const before = g.s.roles[2].lead; until(X, g => g.S.month === 1); ok(g.s.roles[2].lead !== before || g.onlineOf(2).length === 1, 'الأدوار: تدور مع الشهر الجديد'); ok(g.s.roles[1].lead === 'b2' && g.s.roles[1].gold === 'b1', 'الأدوار: دارت بين العضوين');
  g.setRole(2, 'lead', 'c4'); ok(g.s.roles[2].lead === 'c4' && new Set([g.s.roles[2].lead, g.s.roles[2].gold, g.s.roles[2].army]).size === 3, 'الأدوار: المشرف يغيّر القائد يدويًا'); }

// ===== ٤) القرار السرّي: كل جزء من صاحب دوره، ويُرفض ما يخالف القواعد بسببه =====
{ const X = mk(2), g = X.g; ['l', 'g', 'a', 'x'].forEach(k => { g.join(k + '0', k, 0); }); g.join('l1', 'خصم', 1); g.start(); until(X, g => g.s.stage === 'decide');
  const s = g.s, S = g.S, w = S.week, R = s.roles[0], D = () => g.s.draft[0], cap = S.teams[0].cap, free = A.options(S, 0, {}).expand[0], other = g.members(0).find(p => ![R.lead, R.gold, R.army].includes(p));
  ok(D().act.k === 'charge' && !D().ok, 'القرار: يبدأ بالحصاد غير معتمد');
  ok(!g.edit(R.gold, w, 'act', { k: 'expand', r: free }) && D().act.k === 'charge', 'القرار: أمين الخزينة لا يختار العمل'); ok(!g.edit(other, w, 'buys', [{ k: 'sol', r: cap, n: 1 }]), 'القرار: من لا دور له لا يشتري');
  ok(g.edit(R.lead, w, 'act', { k: 'expand', r: free }) && D().act.r === free, 'القرار: القائد يختار التوسّع'); ok(g.edit(R.gold, w, 'buys', [{ k: 'sol', r: cap, n: 2 }]) && D().buys.length === 1, 'القرار: أمين الخزينة يجنّد');
  ok(!g.edit(R.gold, w, 'buys', [{ k: 'sol', r: cap, n: 9 }]) && D().err && D().err.to === R.gold && /أقصى|الذهب/.test(D().err.msg) && D().buys[0].n === 2, 'القرار: شراء فوق الحد يُرفض بسببه ويبقى السابق');
  ok(!g.edit(R.lead, w, 'act', { k: 'attack', from: cap, to: S.teams[1].cap }) && D().act.k === 'expand' && D().err.to === R.lead, 'القرار: الهجوم قبل انفتاحه يُرفض');
  const nb = S.regions[cap].nb.find(j => S.regions[j].owner === 0); ok(g.edit(R.army, w, 'moves', [{ from: cap, to: nb, n: 2 }]) && D().moves.length === 1, 'القرار: قائد الجيش ينقل'); ok(!g.edit(R.army, w, 'moves', [{ from: cap, to: nb, n: 99 }]), 'القرار: نقل يُفرغ الأرض يُرفض');
  ok(!g.edit(R.lead, w - 1, 'act', { k: 'charge' }) && D().act.k === 'expand', 'القرار: رسالة جولة سابقة تُهمل');
  g.confirm(R.gold, w); ok(!D().ok, 'القرار: الاعتماد للقائد وحده'); g.confirm(R.lead, w); ok(D().ok, 'القرار: القائد يعتمد'); ok(!g.edit(R.gold, w, 'buys', []), 'القرار: بعد الاعتماد لا تعديل');
  g.confirm(R.lead, w, false); ok(!D().ok && g.edit(R.gold, w, 'buys', [{ k: 'sol', r: cap, n: 1 }]), 'القرار: القائد يفتح القرار فيعود التعديل');
  const left0 = g.left(); g.confirm(R.lead, w); g.confirm(s.roles[1].lead, w); ok(g.left() <= 1300 && left0 > 5000, 'القرار: إذا اعتمدت كل الفرق انتهى الانتظار'); const gold0 = S.teams[0].gold;
  until(X, g => g.s.stage === 'reveal'); ok(g.s.ev.k === 'reveal' && g.s.ev.acts[0].k === 'expand' && g.s.ev.acts[0].to === free && g.s.ev.buys[0].sol === 1, 'الكشف: يحمل عمل كل فريق وشراءه'); ok(S.regions[free].owner === 0 && S.teams[0].gold === gold0 - A.priceOf(S, 0, 'sol') && S.regions[nb].army >= 5, 'الكشف: نُفّذ التوسّع والشراء والنقل');
  until(X, g => g.s.stage === 'question'); ok(g.s.q && g.pub().q && g.pub().q.a === undefined, 'السؤال: يُبث بلا جوابه'); const q = g.s.q, t0 = g.left();
  Object.keys(g.s.players).forEach(pid => g.answer(pid, q.id, q.a)); ok(g.left() <= 800 && t0 > 5000, 'السؤال: إذا أجاب الجميع انتهى الانتظار'); const g0 = S.teams[1].gold;
  until(X, g => g.s.stage === 'answer'); const P = g.pub(); ok(P.q.a === q.a && P.res.ratios[0] === 1 && P.res.gold[1] === A.CFG.GOLD_Q * A.CFG.CHARGE_MULT && S.teams[1].gold === g0 + 6, 'النتيجة: الجواب والنِّسب والذهب (الحاصد ضعفه)'); ok(g.s.players.l0.ok === 1 && g.s.players.l0.n === 1, 'النتيجة: تُحسب لكل لاعب إجاباته');
  until(X, g => g.s.stage === 'roundEnd'); ok(g.s.ev.k === 'end' && g.s.ev.scores.length === 2 && g.s.qN === 2, 'ختام الجولة: جولة هادئة بسؤالين'); until(X, g => g.s.stage === 'decide'); ok(g.S.week === w + 1, 'جولة جديدة'); }

// ===== ٥) المعركة والانسحاب والتنازل =====
{ const X = mk(2), g = X.g; g.join('a', 'أ', 0); g.join('b', 'ب', 1); g.start(); until(X, g => g.s.stage === 'decide'); const S = g.S; S.month = 1; /* شهر الزحف: الهجوم مفتوح */
  /* نضع للفريق الأول أرضًا تلاصق أرضًا للثاني (غير عاصمته) */ const to = S.regions.find(r => r.owner === 1 && r.id !== S.teams[1].cap), from = to && to.nb.map(j => S.regions[j]).find(r => r.owner !== 1 && r.type !== 'castle' && !r.land); if (from) { from.owner = 0; from.wall = false; }
  if (from && to) { from.army = 9; to.army = 6; ok(g.edit('a', S.week, 'act', { k: 'attack', from: from.id, to: to.id }), 'المعركة: القائد يختار الهجوم'); g.confirm('a', S.week); g.confirm('b', S.week);
    until(X, g => g.s.stage === 'march'); ok(g.s.close.length === 1 && g.pub().rd.b[0].show && g.pub().rd.b[0].sides[0].n === 8, 'الزحف: المعركة معروضة مقرَّبة وجيشها 8'); until(X, g => g.s.stage === 'question');
    g.answer('a', g.s.q.id, (g.s.q.a + 1) % 4); g.answer('b', g.s.q.id, (g.s.q.a + 1) % 4); until(X, g => g.s.stage === 'answer'); const P = g.pub();
    ok(P.res.battles.length === 1 && P.rd.can[0] === 'w' && P.rd.can[1] === 'c', 'بين سؤالين: المهاجم يقدر ينسحب والمدافع يقدر يترك'); g.wd('b', 'w'); ok(!g.s.wd[1], 'المدافع لا ينسحب انسحاب المهاجم'); g.wd('a', 'w'); ok(g.s.wd[0] === 'w', 'القائد يطلب الانسحاب');
    until(X, g => g.s.stage !== 'answer'); ok(g.s.stage === 'retreat' && g.s.ev.list[0].team === 0 && S.round.battles[0].done && S.regions[from.id].army >= 2, 'الانسحاب: يُنفَّذ قبل السؤال التالي ويعود الجيش'); until(X, g => g.s.stage === 'question'); ok(!A.check(S).length, 'الحالة سليمة بعد الانسحاب'); }
  else ok(false, 'لم أجد أرضين متجاورتين للفريقين في هذه الخريطة'); }

// ===== ٦) البيني: يُطلب في أي وقت ويبدأ بين جولتين =====
{ const X = mk(3), g = X.g; [0, 1, 2].forEach(t => g.join('p' + t, 'ل' + t, t)); g.start(); until(X, g => g.s.stage === 'question'); g.biniAsk(0, 3); ok(g.s.biniNext && g.s.stage === 'question' && g.pub().biniNext === 3, 'البيني: طلبه لا يقطع السؤال');
  until(X, g => g.s.stage === 'bini'); const b = g.s.bini, S = g.S, cap = S.regions[S.teams[1].cap], a0 = cap.army, g0 = S.teams[1].gold; ok(b && b.mult === 3 && b.sol === 3 && b.gold === 6 && !S.round, 'البيني: بدأ بين جولتين وجائزته بقدر المضاعف'); ok(!g.s.deadline, 'البيني: الوقت بيد المشرف');
  g.biniTimer(60); ok(g.s.bini.running && g.left() > 59000, 'البيني: المشرف يشغّل المؤقت'); g.biniWinner(1); ok(cap.army === a0 + 3 && S.teams[1].gold === g0 + 6 && g.s.bini.winner === 1, 'البيني: الفائز يأخذ جنوده وذهبه'); until(X, g => g.s.stage === 'decide'); ok(!g.s.bini, 'البيني: تعود الجولات بعده');
  g.biniAsk(1, 9); ok(g.s.biniNext.mult === 5, 'البيني: المضاعف بين 1 و5'); g.biniDrop(); ok(!g.s.biniNext, 'البيني: إلغاء الطلب'); g.biniAsk(1, 2); until(X, g => g.s.stage === 'bini'); g.biniCancel(); ok(g.s.stage === 'decide' && !g.s.bini, 'البيني: إلغاؤه يعيد الجولات'); }

// ===== ٧) الإيقاف المؤقت، وزيادة الوقت، والتمديد، والإنهاء بعد الجولة =====
{ const X = mk(2), g = X.g; g.join('a', 'أ', 0); g.join('b', 'ب', 1); g.start(); until(X, g => g.s.stage === 'decide'); const l0 = g.left(); g.pause(true); X.adv(60000); ok(Math.abs(g.left() - l0) < 5 && g.s.stage === 'decide', 'الإيقاف: الوقت يتجمد');
  ok(g.edit('a', g.S.week, 'act', { k: 'charge' }) === undefined, 'الإيقاف: لا يُقبل شيء من الجوالات'); const el = g.timeInfo().el; g.pause(false); ok(Math.abs(g.timeInfo().el - el) < 5 && Math.abs(g.left() - l0) < 5, 'الاستئناف: من حيث وقف');
  g.addTime(); g.addTime(); g.addTime(); g.addTime(); ok(g.s.more === 3 && g.left() > l0 + 44000 && g.left() < l0 + 46000, 'زيادة الوقت: 15 ثانية حتى ثلاث مرات');
  const end0 = g.gameEnd(); g.extend(5); ok(g.gameEnd() - end0 === 5 * 60000 && g.s.extra === 5, 'التمديد: خمس دقائق على ما بقي'); g.endAfterRound(); until(X, g => g.s.stage === 'crown' || g.s.stage === 'tie'); ok(g.S.week === 1, 'الإنهاء بعد الجولة: انتهت بعد جولتها الأولى'); }

// ===== ٨) الفاصلة بالجرس العادل =====
{ const X = mk(3), g = X.g; ['a', 'a2'].forEach(p => g.join(p, p, 0)); g.join('b', 'ب', 1); g.join('c', 'ج', 2); g.start(); until(X, g => g.s.stage === 'decide'); const S = g.S; g.endAfterRound(); until(X, g => g.s.stage === 'roundEnd');
  const sc = S.teams.map(T => A.score(S, T.id)); ok(sc[0] === sc[1], 'الفاصلة: فريقان متعادلان في الصدارة قبلها'); S.regions.filter(r => r.owner === 2).forEach((r, i) => { if (i && r.id !== S.teams[2].cap) { r.owner = null; r.army = 0; } });
  until(X, g => g.s.stage === 'tie'); let T = g.s.tie; ok(T && T.teams.length === 2 && !T.teams.includes(2) && T.q && g.pub().tie.q.a === undefined && g.pub().tie.lock > 2500, 'الفاصلة: المتعادلان فقط، وسؤال بلا جوابه، والجرس مقفل للقراءة');
  g.tieBuzz('a', 50); ok(!T.buzz && !T.cand, 'الفاصلة: الضغط قبل انفتاح الجرس لا يُحسب'); X.adv(3100); g.tieBuzz('c', 10); ok(!T.cand, 'الفاصلة: غير المتعادل لا يضغط');
  g.tieBuzz('b', 320); X.adv(100); g.tieBuzz('a', 90); ok(!T.buzz && T.cand.length === 2, 'الجرس العادل: تُجمع الضغطات مهلة قصيرة'); X.adv(400); ok(T.buzz && T.buzz.pid === 'a', 'الجرس العادل: يفوز الأسبق ضغطًا لا الأسبق وصولًا');
  g.tiePick('b', T.q.a); ok(T.buzz && !T.pts[1], 'الفاصلة: لا يختار إلا صاحب الجرس'); const wrong = (T.q.a + 1) % 4; g.tiePick('a', wrong); ok(!T.buzz && T.tried.includes(0) && T.wrong.includes(wrong) && !T.wait, 'الفاصلة: الخطأ يفتح الجرس للفريق الآخر');
  g.tieBuzz('a2', 10); ok(!T.cand, 'الفاصلة: من أخطأ فريقه لا يضغط ثانية'); g.tieBuzz('b', 10); X.adv(450); g.tiePick('b', T.q.a); ok(T.pts[1] === 1 && T.wait && g.pub().tie.q.a === T.q.a, 'الفاصلة: الصواب نقطة، ويُعرض الجواب'); const n0 = T.n; until(X, g => g.s.tie && g.s.tie.n > n0); T = g.s.tie;
  X.adv(3100); g.tieBuzz('b', 5); X.adv(450); g.tiePick('b', T.q.a); ok(g.s.stage === 'crown' && g.s.winner === 1 && g.pub().tiePts[1] === 2, 'الفاصلة: أول من يفوز مرتين يُتوَّج');
  const X2 = mk(2), g2 = X2.g; g2.join('a', 'أ', 0); g2.join('b', 'ب', 1); g2.start(); until(X2, g => g.s.stage === 'decide'); g2.endAfterRound(); until(X2, g => g.s.stage === 'tie'); const n1 = g2.s.tie.n; X2.adv(20000); ok(g2.s.tie.wait && g2.s.tie.res.none, 'الفاصلة: إن لم يضغط أحد عُرض الجواب'); until(X2, g => g.s.tie.n > n1); ok(g2.s.tie.n === n1 + 1, 'الفاصلة: ثم سؤال جديد'); }

// ===== ٩) شاشة العرض: المشهد ينتهي بإشارتها، والتخطي =====
{ const X = mk(2), g = X.g; g.hasDisplay = () => true; g.join('a', 'أ', 0); g.join('b', 'ب', 1); g.start(); ok(g.s.stage === 'intro' && g.left() > 12000 && g.pub().ack === 'intro:' + g.s.ev.id, 'العرض: مع الشاشة مهلة أطول وإشارة منتظرة');
  g.sceneAck('intro:999'); ok(g.left() > 12000, 'العرض: إشارة مشهد آخر تُهمل'); g.sceneAck(g.ackKey()); ok(g.left() <= 300, 'العرض: إشارة الشاشة تنهي المشهد'); until(X, g => g.s.stage === 'month'); const sk = g.s.skipSeq; g.skip(); ok(g.s.stage === 'decide' && g.s.skipSeq === sk + 1, 'التخطي: ينقل للمرحلة التالية ويُبلَّغ للشاشة'); g.skip(); ok(g.s.stage === 'decide', 'التخطي: لا يقطع وقت القرار'); }

// ===== ١٠) الحفظ والاستئناف في منتصف المسابقة =====
{ let saved = null; const res = play(31, 4, 2, { total: 40, stopAt: g => g.S && g.S.month === 2 && g.s.stage === 'question' }), g = res.g; saved = g.save(); const snap = JSON.stringify(g.S), st = g.s.stage, left = g.left(), el = g.timeInfo().el;
  let clock = res.clock() + 3600e3; const g2 = new ArmiesGame({ now: () => clock, rnd: rng(3), bank: globalThis.RAYAT_BANK, binis: [], teams: g.s.teams }); g2.load(saved);
  ok(g2.s.stage === st && g2.s.paused && JSON.stringify(g2.S) === snap, 'الاستئناف: تعود الحالة كما حُفظت، موقوفة مؤقتًا'); ok(Math.abs(g2.left() - left) < 5 && Math.abs(g2.timeInfo().el - el) < 5, 'الاستئناف: لا يضيع وقت ولو فُتحت اللوحة بعد ساعة'); ok(g2.M && g2.M.regions.length === g2.S.regions.length, 'الاستئناف: الخريطة نفسها');
  g2.pause(false); let k = 0; const r = rng(8); while (g2.s.stage !== 'crown' && k++ < 200000) { const s = g2.s; if (s.stage === 'question') Object.keys(s.players).forEach(pid => { if (!s.answers[pid]) g2.answer(pid, s.q.id, r() < .6 ? s.q.a : 0); }); if (s.stage === 'tie' && s.tie.buzz) g2.tiePick(s.tie.buzz.pid, s.tie.q.a); else if (s.stage === 'tie' && !s.tie.wait && g2.t() > s.tie.openAt) g2.tieBuzz(Object.keys(s.players).find(p => s.tie.teams.includes(s.players[p].team) && !s.tie.tried.includes(s.players[p].team)), 100); clock += 250; g2.tick(); }
  ok(g2.s.stage === 'crown' && !A.check(g2.S).length, 'الاستئناف: تكتمل المسابقة بعده حتى التتويج'); }

// ===== ١١) دخول متأخر وانقطاع فريق كامل =====
{ const X = mk(3), g = X.g; g.join('a', 'أ', 0); g.join('b', 'ب', 1); g.start(); until(X, g => g.s.stage === 'decide'); ok(g.s.roles[2].lead == null, 'فريق بلا أعضاء: لا قائد له'); g.confirm('a', g.S.week); g.confirm('b', g.S.week); ok(g.left() <= 1300, 'فريق بلا أعضاء لا يُنتظر');
  g.join('d', 'د'); ok(g.s.players.d.team === 2, 'الداخل بلا اختيار يوضع في أقل الفرق عددًا'); ok(g.s.roles[2].lead === 'd', 'الداخل المتأخر يتولى قيادة فريقه الخالي'); g.join('c', 'ج', 2); g.offline('a'); until(X, g => g.s.stage === 'question'); g.answer('b', g.s.q.id, 0); g.answer('c', g.s.q.id, 0); g.answer('d', g.s.q.id, 0); ok(g.left() <= 800, 'المنقطع لا يُنتظر جوابه');
  until(X, g => g.s.stage === 'answer'); ok(g.pub().res.ratios[0] === 0, 'الفريق المنقطع كله نسبته صفر'); const p = g.pub(); ok(p.players.a.on === 0 && p.teams[0].on === 0 && p.teams[0].n === 1, 'البث يحمل من المتصل ومن المنقطع'); }

console.log(`\nحرب الجيوش — تسلسل المسابقة: ${pass} ناجح، ${fail} فاشل`); process.exit(fail ? 1 : 0);
