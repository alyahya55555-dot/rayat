// المرحلة الأولى من التطوير (ديسمبر): اختبار في متصفح حقيقي عبر خوادم بث محلية.
//  (1) إرسال التغيير فقط: الجوال يستقبل فروقًا صغيرة وحالته تطابق حالة المشرف حرفيًا، ومن فاتته رسالة يتعافى وحده، وطلبه لا يثقل على غيره.
//  (2) الجرس العادل: من ضغط أسرع يفوز ولو كانت شبكته أبطأ، والزر ينفتح في لحظته.
//  (3) الشاشة لا تنطفئ أثناء المسابقة.
//  (4) النسخة الخفيفة: الجوال لا يحمّل ملف الأصوات، وشاشة العرض تحمّله وتعمل أصواتها.
// الاستعمال: node test/rayat.phase1.test.js      (V=1 لطباعة كل فحص)
const { chromium } = require('../testenv/pw.js');
const http = require('http'), fs = require('fs'), path = require('path'), { spawn } = require('child_process');
const ROOT = path.join(__dirname, '..'), PORT = 8760 + Math.floor(Math.random() * 30), BP = [9311, 9341, 9371].map(p => p + Math.floor(Math.random() * 25));
const hits = []; // ما طُلب من الخادم (لنعرف من حمّل ملف الأصوات)
const MIME = { '.html': 'text/html; charset=utf-8', '.json': 'application/json' };
http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0].split('#')[0]); const who = q.headers['x-who'] || ''; hits.push({ u, ua: q.headers['user-agent'] || '', who }); fs.readFile(path.join(ROOT, u), (e, d) => { if (e) { r.writeHead(404); return r.end(); } setTimeout(() => { r.writeHead(200, { 'content-type': MIME[path.extname(u)] || 'application/octet-stream' }); r.end(d); }, who === 'display-slow' && u.endsWith('sfx.json') ? 15000 : 0); }); }).listen(PORT);
const FULL = `http://localhost:${PORT}/dist/rayat.html`, LITE = `http://localhost:${PORT}/${process.env.RAYAT_SITE || 'dist/site'}/index.html`; // RAYAT_SITE: لتجربة نسخة معدّلة عمدًا والتأكد أن الاختبار يكشفها
let pass = 0, fail = 0; const ok = (c, m) => { if (c) { pass++; if (process.env.V) console.log('✓', m); } else { fail++; console.log('✗', m); } };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const until = async (fn, ms = 15000, step = 100) => { const t = Date.now(); let v; while (Date.now() - t < ms) { try { v = await fn(); } catch (e) { v = null; } if (v) return v; await sleep(step); } return v; };
(async () => {
  const brokers = BP.map(p => spawn('node', [path.join(ROOT, 'testenv/broker.js'), String(p)], { cwd: path.join(ROOT, 'testenv'), stdio: 'ignore' })); await sleep(1500);
  const list = BP.map((p, i) => `{h:'localhost',p:${p},path:'/',ssl:false,n:'${'ABC'[i]}'}`).join(',');
  // قفل الشاشة: بديل يسجّل الطلبات (المتصفح بلا واجهة قد لا يمنح القفل الحقيقي)
  const wakeMock = `(()=>{const W={req:0,rel:0,held:0};window.__wake=W;const mk=()=>{const l=new EventTarget();l.released=false;l.release=async()=>{if(l.released)return;l.released=true;W.rel++;W.held--;l.dispatchEvent(new Event('release'));};W.last=l;return l;};try{Object.defineProperty(navigator,'wakeLock',{value:{request:async t=>{W.req++;W.held++;W.type=t;return mk();}},configurable:true});}catch(e){W.fail=String(e);}})();`;
  const init = `window.RAYAT_BROKERS=[${list}];try{Object.defineProperty(window,'BroadcastChannel',{value:undefined,configurable:true});}catch(e){}` + wakeMock;
  const br = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] }); const errs = [];
  const dev = async (url, hash, tag, w = 390, h = 844, extra = '') => { const ctx = await br.newContext({ extraHTTPHeaders: { 'x-who': tag } }); await ctx.addInitScript(init + extra); const p = await ctx.newPage(); await p.setViewportSize({ width: w, height: h }); p.on('pageerror', e => errs.push(tag + ': ' + e.message)); await p.goto(url + '#' + hash, { timeout: 90000 }); return p; };
  const joinAs = async (p, name, team) => { await until(() => p.evaluate(() => !!document.getElementById('nm')), 30000); await p.fill('#nm', name); await p.click(`[data-tw="${team}"]`); await p.click('#go'); };
  const same = async (p, who = 'Phone') => { const h = await host.evaluate(() => ({ sq: Host.sync.sq, str: Host.sync.prevStr })); return p.evaluate(([h, who]) => { const S = (who === 'Display' ? Display : Phone).sync; return S.sq === h.sq && S.str === h.str; }, [h, who]); };

  // ===== الإعداد: مشرف + جوالان + شاشة عرض، على النسخة الخفيفة =====
  const host = await dev(LITE, 'host', 'host', 1280, 800); await host.waitForSelector('#start', { timeout: 60000 });
  ok(await until(() => host.evaluate(() => Host.net.mq && Host.net.mq.upCount() === 3)), 'المشرف متصل بالخوادم الثلاثة');
  const hash = (await host.evaluate(() => joinUrl(Host.g.s.code, Host.fp))).split('#')[1];
  const p1 = await dev(LITE, hash, 'p1'), p2 = await dev(LITE, hash, 'p2'); await joinAs(p1, 'سعد', 0); await joinAs(p2, 'فهد', 1);
  const disp = await dev(LITE, 'display-' + (await host.evaluate(() => Host.g.s.code)), 'display', 1280, 720);
  ok(await until(() => host.evaluate(() => Object.keys(Host.g.s.players).length === 2)), 'المشرف يرى الجوالين');
  ok(await until(() => disp.evaluate(() => !!(Display.P && Display.P.teams))), 'شاشة العرض وصلتها الحالة');
  const pid1 = await p1.evaluate(() => Phone.pid), pid2 = await p2.evaluate(() => Phone.pid);

  // ===== (1) إرسال التغيير فقط =====
  await sleep(6000); // نبضات هادئة
  const tx0 = await host.evaluate(() => Object.assign({}, Host.sync.stats));
  ok(tx0.delta >= 3 && tx0.full <= 3 && tx0.fallback === 0, `المشرف يرسل فروقًا (فروق ${tx0.delta}، كاملة ${tx0.full}، فشل تحقق ${tx0.fallback})`);
  ok(await until(() => same(p1)) && await until(() => same(p2)), 'حالة الجوالين تطابق حالة المشرف حرفًا بحرف');
  ok(await until(() => same(disp, 'Display')), 'وحالة شاشة العرض كذلك');
  const r1 = await p1.evaluate(() => Object.assign({}, Phone.sync.stats)); ok(r1.delta >= 2 && r1.bad === 0 && r1.gap === 0, `الجوال ركّب الفروق بلا خطأ (${JSON.stringify(r1)})`);
  ok(await p1.evaluate(() => Phone.P.sq === undefined && !!Phone.P.players && !!Phone.P.teams), 'الجوال يرى حالة كاملة عادية');
  // تغيير إعداد قبل البدء: المشرف يبني المسابقة من جديد وعدّادها يبدأ من أول؛ الجوال يجب أن يرى الجديد فورًا
  { await host.evaluate(() => { for (let i = 0; i < 25; i++) Host.g.changed(); }); await until(() => p1.evaluate(() => Phone.P.v >= 25)); const v0 = await p1.evaluate(() => Phone.P.v);
    const lv = await host.evaluate(() => { const b = [...document.querySelectorAll('[data-lv]')].find(b => b.dataset.lv !== Host.cfg.level); b.click(); return b.dataset.lv; });
    ok(await until(() => host.evaluate(lv => Host.cfg.level === lv && Object.keys(Host.g.s.players).length === 2, lv)), 'المشرف غيّر المستوى قبل البدء (' + lv + ')');
    const hv = await host.evaluate(() => Host.g.s.v); ok(hv < v0, `عدّاد المسابقة بدأ من جديد (${hv} بعد ${v0})`);
    ok(await until(async () => (await p1.evaluate(() => Phone.P.v)) === (await host.evaluate(() => Host.g.s.v)), 6000), 'والجوال رأى الحالة الجديدة فورًا (كانت تُهمل حتى يلحق العدّاد)');
    ok(await until(async () => (await disp.evaluate(() => Display.P.v)) === (await host.evaluate(() => Host.g.s.v)), 6000), 'وشاشة العرض كذلك'); }
  // أثناء اللعب: سؤال وإجابات
  await host.click('#start'); ok(await until(() => host.evaluate(() => { if (Host.g.s.stage !== 'question') Host.g.skip(); return Host.g.s.stage === 'question'; }), 30000, 150), 'وصلنا السؤال');
  ok(await until(() => p1.evaluate(() => !!document.querySelector('[data-ans]'))) && await until(() => p2.evaluate(() => !!document.querySelector('[data-ans]'))), 'السؤال ظهر على الجوالين');
  const f1 = (await p2.evaluate(() => Phone.sync.stats.full));
  await p1.evaluate(() => document.querySelector('[data-ans]').click());
  ok(await until(() => host.evaluate(pid => !!Host.g.s.answers[pid], pid1)), 'إجابة الجوال الأول وصلت المشرف');
  ok(await until(() => p2.evaluate(pid => (Phone.P.answered || []).includes(pid), pid1)), 'والجوال الثاني عرف بها (بفرق صغير)');
  ok((await p2.evaluate(() => Phone.sync.stats.full)) === f1, 'بلا حالة كاملة جديدة');
  // جوال يدخل متأخرًا: يأخذ الحالة كاملة له وحده
  const fullB = await p1.evaluate(() => Phone.sync.stats.full), tx1 = await host.evaluate(() => Host.sync.stats.full);
  const p3 = await dev(LITE, hash, 'p3'); ok(await until(() => p3.evaluate(() => !!(Phone.P && Phone.P.stage === 'question')), 15000), 'جوال دخل في منتصف السؤال وصلته الحالة'); await joinAs(p3, 'ماجد', 0);
  ok(await until(() => host.evaluate(() => Object.keys(Host.g.s.players).length === 3)), 'ودخل المسابقة');
  ok(await until(() => same(p3)), 'وحالته تطابق المشرف');
  ok((await p1.evaluate(() => Phone.sync.stats.full)) === fullB && (await host.evaluate(() => Host.sync.stats.full)) === tx1, 'دخوله لم يُرسل الحالة كاملة للباقين (نسخته له وحده)');
  // ضياع رسائل: نُسقط فرقين عن الجوال الأول من كل الخوادم
  await p1.evaluate(() => { const mq = Phone.net.mq, o = mq.onMsg.bind(mq); window.__drop = 2; window.__seenSq = new Set(); mq.onMsg = (t, pl, l) => { if (t.endsWith('/h/d') && window.__drop > 0) { try { const sq = JSON.parse(JSON.parse(pl).d).sq; if (window.__seenSq.has(sq) || window.__seenSq.size < window.__drop) { window.__seenSq.add(sq); return; } } catch (e) { } } return o(t, pl, l); }; });
  await p2.evaluate(() => document.querySelector('[data-ans]').click()); await sleep(300); await host.evaluate(() => Host.changed());
  ok(await until(() => p1.evaluate(() => Phone.sync.stats.ask >= 2 && Phone.sync.synced), 12000), 'جوال فاتته رسائل: اكتشف الفجوة وطلب الحالة كاملة');
  ok(await until(() => same(p1), 12000), 'وتعافى: حالته تطابق المشرف من جديد');
  ok(await p1.evaluate(pid => (Phone.P.answered || []).includes(pid), pid2), 'ورأى الإجابة التي فاتته');
  ok((await p1.evaluate(() => Phone.sync.stats.bad)) === 0, 'بلا بصمة خاطئة');
  // فرق تالف (بصمة لا تطابق): لا يُعرض ويُطلب التصحيح
  await p2.evaluate(() => { const S = Phone.sync, o = S.delta.bind(S); window.__tamper = 1; S.delta = D => { if (window.__tamper-- > 0 && D && D.p) { D = JSON.parse(JSON.stringify(D)); D.p.v = [123456789]; } return o(D); }; });
  await host.evaluate(() => Host.changed());
  ok(await until(() => p2.evaluate(() => Phone.sync.stats.bad === 1), 8000), 'فرق تالف اكتُشف ببصمته');
  ok(await p2.evaluate(() => Phone.P.v !== 123456789), 'ولم يُعرض على الجوال');
  ok(await until(() => same(p2), 12000), 'وتعافى الجوال بالحالة الكاملة');
  // إعادة فتح المشرف: جلسة جديدة والجوالات تلحق
  await host.evaluate(() => Host.save()); await host.reload(); await host.waitForSelector('[data-r]', { timeout: 60000 }); await host.click('[data-r]');
  ok(await until(() => host.evaluate(() => Host.net.mq && Host.net.mq.upCount() === 3 && Host.sync.sq > 2), 20000), 'أُعيد فتح المشرف واستؤنفت المسابقة');
  ok(await until(() => same(p1), 15000) && await until(() => same(p2), 15000) && await until(() => same(p3), 15000), 'الجوالات الثلاثة لحقت بجلسة المشرف الجديدة');
  ok(await until(() => same(disp, 'Display'), 15000), 'وشاشة العرض كذلك');

  // ===== (2) الجرس العادل =====
  // نجهّز مواجهة: الفريق 0 يهاجم أرضًا للفريق 1
  const toBuzz = () => host.evaluate(async () => { const g = Host.g, RR = RayatRules, wait = ms => new Promise(r => setTimeout(r, ms));
    if (g.s.paused) g.pause(false);
    for (let i = 0; i < 400 && g.s.stage !== 'orders'; i++) { if (g.s.stage === 'buzz' || g.s.stage === 'judge') { const D = g.s.duel; if (g.s.stage === 'buzz') g.buzz(g.members(D.a)[0], D.id); g.pick(g.s.duel.buzz.pid, D.id, D.q.a); } else g.skip(); await wait(60); }
    const S = g.S; RR.setPhase(S, 1); g.s.phase = 1; const cap = g.M.caps[0], nb = S.regions[cap].nb.find(j => S.regions[j].type !== 'castle' && S.regions[j].type !== 'capital' && S.regions[j].owner !== 0); S.regions[nb].owner = 1; S.regions[nb].walls = false; S.regions[nb].garrison = null;
    S.teams[0].res.gold = 40; if (!S.turn) S.turn = { orders: S.teams.map(() => 0), order: [0], left: S.teams.map(() => 0) }; S.turn.left = S.teams.map((_, i) => i === 0 ? 1 : 0); g.s.orderTeams = [0]; g.s.stage = 'orders'; g.s.ready = {}; g.s.orders = {}; const att = g.options(0).attack.find(o => o.r === nb && o.unit === 'inf'); if (!att) return 'no-attack'; g.setOrders(g.captain(0), [att]); g.setReady(g.captain(0));
    for (let i = 0; i < 300 && g.s.stage !== 'buzz'; i++) { g.skip(); await wait(60); } return g.s.stage; });
  // شبكة أبطأ للجوال الأول: 150 م.ث في كل اتجاه
  const slow = (p, ms) => p.evaluate(ms => { const mq = Phone.net.mq; if (!mq.__om) { mq.__om = mq.onMsg.bind(mq); mq.__op = mq.pubNow.bind(mq); } mq.onMsg = (...a) => { setTimeout(() => mq.__om(...a), ms); }; mq.pubNow = (...a) => new Promise(r => setTimeout(() => r(mq.__op(...a)), ms)); }, ms);
  const press = (p, afterUnlock) => p.evaluate(x => { window.__b = null; const l = Phone.lockLeft(); setTimeout(() => { const b = document.querySelector('[data-buzz]'); window.__b = { t: performance.now(), unlock: Phone.lockUntil, had: !!b, dis: b ? b.disabled : null }; if (b) b.click(); }, l + x); return l; }, afterUnlock);
  const round = async (d1, d2, label) => { const st = await toBuzz(); if (st !== 'buzz') { ok(false, label + ': لم نصل مرحلة الجرس (' + st + ')'); return null; }
    const seen = await until(async () => (await p1.evaluate(() => Phone.P.stage === 'buzz' && !!document.querySelector('[data-buzz]') && Phone.lockLeft() > 700)) && (await p2.evaluate(() => Phone.P.stage === 'buzz' && !!document.querySelector('[data-buzz]') && Phone.lockLeft() > 700)), 6000, 40);
    if (!seen) { ok(false, label + ': الجرس لم يظهر مقفلًا على الجوالين'); return null; }
    await Promise.all([press(p1, d1), press(p2, d2)]);
    const won = await until(() => host.evaluate(() => Host.g.s.duel && Host.g.s.duel.buzz ? Object.assign({}, Host.g.s.duel.buzz) : null), 8000, 40);
    return { won, b1: await p1.evaluate(() => window.__b), b2: await p2.evaluate(() => window.__b) }; };
  await slow(p1, 150);
  // الجوال الأول أبطأ شبكةً وأسرع ضغطًا (100 م.ث بعد انفتاح زره)، والثاني أسرع شبكةً وأبطأ ضغطًا (260 م.ث)
  const R1 = await round(100, 260, 'جولة 1');
  if (R1) { ok(R1.b1 && R1.b1.had && R1.b1.dis === false && R1.b2.dis === false, 'الزر كان مفتوحًا عند الجوالين بعد لحظة الانفتاح مباشرة (لا ينتظر دورة التحديث)');
    ok(R1.won && R1.won.pid === pid1, `الأسرع ضغطًا فاز مع أن شبكته أبطأ (الفائز ${R1.won && R1.won.name}، زمن ضغطه ${R1.won && R1.won.rt} م.ث، من ${R1.won && R1.won.of})`);
    ok(R1.won && R1.won.of === 2 && R1.won.rt >= 80 && R1.won.rt <= 160, 'وزمن ضغطه المسجّل قريب من الحقيقي (100 م.ث)'); }
  // العكس: الأبطأ شبكةً يضغط أبطأ فعلًا: يخسر
  const R2 = await round(420, 150, 'جولة 2');
  if (R2) ok(R2.won && R2.won.pid === pid2, `من ضغط أبطأ فعلًا لا يفوز (الفائز ${R2.won && R2.won.name}، ${R2.won && R2.won.rt} م.ث)`);
  await slow(p1, 0);
  // لحظة انفتاح الزر: يُفتح خلال أجزاء من الثانية من لحظته، لا بعد ربع ثانية
  { const st = await toBuzz(); if (st === 'buzz') { await until(() => p3.evaluate(() => Phone.P.stage === 'buzz' && !!document.querySelector('[data-buzz]') && Phone.lockLeft() > 500), 6000, 40);
      const late = await p3.evaluate(() => new Promise(res => { const t0 = Phone.lockUntil, iv = setInterval(() => { const b = document.querySelector('[data-buzz]'); if (b && !b.disabled) { clearInterval(iv); res(performance.now() - t0); } }, 2); setTimeout(() => { clearInterval(iv); res(9999); }, 6000); }));
      ok(late >= -5 && late < 60, `الزر انفتح بعد ${late.toFixed(0)} م.ث من لحظته (كان يتأخر حتى 250)`); } else ok(false, 'جولة 3: لم نصل مرحلة الجرس'); }

  ok(await host.evaluate(() => [null, '', false, [], '5', NaN, -1, undefined].every(x => Host.rtOf({ rt: x }) === Infinity) && Host.rtOf({ rt: 0 }) === 0 && Host.rtOf({ rt: 180 }) === 180), 'زمن الضغط يُقبل رقمًا حقيقيًا فقط (غيره يُعامل بزمن الوصول)');
  // لحظة الانفتاح على الجوال: ثابتة مع الرسائل المتأخرة، لا تتحرك بعد الانفتاح، وتتأخر إن فات الجوالَ إيقاف مؤقت
  { const r = await p3.evaluate(async () => { const wait = ms => new Promise(r => setTimeout(r, ms)), real = Phone.sync.out; Phone.sync.out = () => { }; const base = JSON.parse(JSON.stringify(Phone.P)); let v = base.v || 0;
      const feed = lock => { const P = JSON.parse(JSON.stringify(base)); P.stage = 'buzz'; P.paused = null; P.duel.lock = lock; P.duel.buzz = null; P.duel.q = Object.assign({}, P.duel.q, { id: 'q-test' }); P.v = ++v; Phone.onState(P); };
      try { feed(1200); const a = Phone.lockLeft(); await wait(300); feed(1150); const b = Phone.lockLeft(); /* رسالة تأخرت ربع ثانية: لا تؤخّر الانفتاح */
        await wait(300); feed(2600); const c = Phone.lockLeft(); /* المشرف أوقف المسابقة ثانيتين ولم يصلنا الإيقاف: الجرس ما زال مقفلًا عنده */
        await wait(2700); feed(0); const open = Phone.lockLeft() === 0, u = Phone.lockUntil; await wait(1700); feed(0); return { a, b, c, open, fixed: Phone.lockUntil === u, rt: Phone.pressRt() }; } finally { Phone.sync.out = real; } });
    ok(r.a > 1100 && r.a <= 1200 && r.b > 800 && r.b <= 910, `رسالة متأخرة لا تؤخّر لحظة الانفتاح (${Math.round(r.a)} ثم ${Math.round(r.b)})`);
    ok(r.c > 2400 && r.c <= 2600, `جوال فاته الإيقاف المؤقت: الزر لا ينفتح قبل أوانه (بقي ${Math.round(r.c)})`);
    ok(r.open && r.fixed && r.rt >= 1700 && r.rt < 2400, `وبعد الانفتاح لا تتحرك لحظته مهما وصلت رسائل (زمن الضغط ${r.rt})`); }

  // ===== (3) الشاشة لا تنطفئ =====
  const w1 = await p1.evaluate(() => ({ req: window.__wake.req, held: window.__wake.held, type: window.__wake.type, ok: Wake.ok, has: !!Wake.lock }));
  ok(w1.ok && w1.req >= 1 && w1.held === 1 && w1.type === 'screen' && w1.has, `الجوال طلب إبقاء الشاشة مضاءة (${JSON.stringify(w1)})`);
  // النظام يلغي القفل عند إخفاء الصفحة: نعيد طلبه عند العودة
  await p1.evaluate(() => { window.__wake.last.release(); }); ok(await p1.evaluate(() => !Wake.lock && window.__wake.held === 0), 'أُلغي القفل (كما يفعل النظام عند إخفاء الصفحة)');
  await p1.evaluate(() => document.dispatchEvent(new Event('visibilitychange'))); ok(await until(() => p1.evaluate(() => !!Wake.lock && window.__wake.held === 1), 3000), 'وعند العودة للصفحة طُلب من جديد');
  ok(await host.evaluate(() => !!Wake.lock) && await disp.evaluate(() => !!Wake.lock), 'حاسوب المشرف وشاشة العرض كذلك لا ينامان');
  // قفل حقيقي من المتصفح (إن منحه هذا المتصفح بلا واجهة)
  { const ctx = await br.newContext(); const p = await ctx.newPage(); await p.goto(LITE + '#' + hash, { timeout: 90000 }); await until(() => p.evaluate(() => typeof Wake === 'object'), 20000); await p.mouse.click(10, 10); await sleep(600);
    const real = await p.evaluate(() => ({ ok: Wake.ok, has: !!Wake.lock, err: Wake.err, n: Wake.n })); console.log('  قفل الشاشة الحقيقي في هذا المتصفح:', JSON.stringify(real)); ok(real.ok && (real.has || !!real.err), 'الطلب الحقيقي نُفّذ بلا خطأ في الصفحة (مُنح أو رُفض من المتصفح)'); await ctx.close(); }

  // ===== (4) النسخة الخفيفة =====
  const who = f => [...new Set(hits.filter(h => h.u.endsWith(f)).map(h => h.who))];
  ok(who('sfx.json').includes('host') && who('sfx.json').includes('display'), 'لوحة المشرف وشاشة العرض حمّلتا ملف الأصوات: ' + who('sfx.json').join('، '));
  ok(!who('sfx.json').some(w => /^p\d/.test(w)), 'الجوالات لم تحمّل ملف الأصوات');
  const lite = fs.statSync(path.join(ROOT, 'dist/site/index.html')).size, full = fs.statSync(path.join(ROOT, 'dist/rayat.html')).size; ok(lite < full * 0.72, `صفحة الجوال ${(lite / 1e6).toFixed(2)} ميغا بدل ${(full / 1e6).toFixed(2)}`);
  await disp.mouse.click(640, 360); await disp.evaluate(() => { SFX.unlock(); });
  ok(await until(() => disp.evaluate(() => { const s = SFX.status(); return s.total > 30 && s.loaded === s.total && s.failed.length === 0; }), 30000, 300), 'شاشة العرض: كل الأصوات حُمّلت من الملف المستقل وفُك ترميزها: ' + JSON.stringify(await disp.evaluate(() => { const s = SFX.status(); return { total: s.total, loaded: s.loaded, failed: s.failed }; })));
  ok(await p1.evaluate(() => { const s = SFX.status(); return s.total === 0 && s.failed.length === 0; }), 'الجوال: لا أصوات ولا أخطاء صوت');
  // الملف الواحد الكامل ما زال يعمل وحده (لرابط Claude)
  { const h2 = await dev(FULL, 'host', 'host-full', 1280, 800); await h2.waitForSelector('#start', { timeout: 60000 }); await h2.mouse.click(600, 400); await h2.evaluate(() => SFX.unlock());
    ok(await until(() => h2.evaluate(() => { const s = SFX.status(); return s.total > 30 && s.loaded === s.total && s.failed.length === 0; }), 30000, 300), 'الملف الواحد الكامل: أصواته مضمّنة وتعمل'); ok(!hits.some(h => h.who === 'host-full' && h.u.endsWith('sfx.json')), 'ولا يطلب ملفًا خارجيًا'); await h2.close(); }
  // شاشة ضُغطت قبل وصول ملف الأصوات (نت بطيء): صوت الطبيعة يبدأ حين يصل الملف
  { const d3 = await dev(LITE, 'display-' + (await host.evaluate(() => Host.g.s.code)), 'display-slow', 1280, 720); await until(() => d3.evaluate(() => !!(Display.P && Display.P.teams)), 20000);
    await d3.mouse.click(640, 360); await d3.evaluate(() => { SFX.unlock(); SFX.ambient(); });
    ok(await d3.evaluate(() => !(typeof SFX_DATA === 'object' && SFX_DATA) && !SFX.amb && !!SFX.ctx), 'ملف الأصوات لم يصل بعد والشاشة ضُغطت');
    ok(await until(() => d3.evaluate(() => !!SFX.amb), 30000, 200), 'ولما وصل الملف بدأ صوت الطبيعة وحده'); await d3.close(); }
  // ملف الأصوات مفقود (نُشرت الصفحة وحدها بالخطأ): الصفحة تعمل بلا صوت، وتعيد المحاولة، ولا تنكسر
  { const dir = path.join(ROOT, 'dist/site-nosfx'); fs.mkdirSync(dir, { recursive: true }); fs.copyFileSync(path.join(ROOT, 'dist/site/index.html'), path.join(dir, 'index.html'));
    const d2 = await dev(`http://localhost:${PORT}/dist/site-nosfx/index.html`, 'display-' + (await host.evaluate(() => Host.g.s.code)), 'display-nosfx', 1280, 720);
    ok(await until(() => d2.evaluate(() => !!(Display.P && Display.P.teams)), 20000), 'بلا ملف أصوات: شاشة العرض تعمل وتصلها الحالة');
    ok(await until(() => d2.evaluate(() => !!SFX.fileErr && SFX.status().failed.length === 1 && SFX.tries >= 2), 9000), 'والخلل مسجَّل بوضوح وتُعاد المحاولة: ' + (await d2.evaluate(() => SFX.fileErr)));
    await d2.evaluate(() => { SFX.unlock(); SFX.play && SFX.play('buzz'); }); await d2.close(); fs.rmSync(dir, { recursive: true, force: true }); }
  // النبض الخفيف في الغرف الكبيرة
  ok(await p1.evaluate(() => typeof BIG_ROOM === 'number' && BIG_ROOM >= 20), 'حدّ الغرفة الكبيرة معرّف');
  { const cid = await p1.evaluate(() => Phone.net.mq.cid); // نعدّ ما يصل المشرف من هذا الجوال بالذات (بقية الأجهزة ترسل هي أيضًا)
    await host.evaluate(cid => { const mq = Host.net.mq, o = mq.onMsg.bind(mq); window.__from = 0; mq.onMsg = (t, ...a) => { if (String(t).endsWith('/p/' + cid)) window.__from++; return o(t, ...a); }; }, cid);
    const beats = one => p1.evaluate(async one => { const N = Phone.net, h = N.heartbeat; N.heartbeat = () => { }; /* النبض الدوري يُكتم أثناء القياس */ await new Promise(r => setTimeout(r, 500)); for (let i = 0; i < 6; i++) h.call(N, one); await new Promise(r => setTimeout(r, 1300)); N.heartbeat = h; }, one);
    const count = async one => { await sleep(300); const n = await host.evaluate(() => window.__from); await beats(one); return (await host.evaluate(() => window.__from)) - n; };
    const one = await count(true), all = await count(false);
    ok(one === 6 && all === 18, `النبض الخفيف يصل المشرف بثلث الرسائل (${one} مقابل ${all} لست نبضات)`);
    // المشرف لا يبث إلا عبر خادم واحد (كأن الآخرَين انقطعا عنده): النبض الخفيف يذهب كله عبر ذلك الخادم، فلا يظنه المشرف منقطعًا
    await host.evaluate(() => { const mq = Host.net.mq, o = mq.pubNow.bind(mq), L0 = mq.links.find(l => l && l.up); mq.pubNow = async (sub, d, qos) => { const keep = mq.links; mq.links = keep.map(l => l === L0 ? l : null); try { return await o(sub, d, qos, false); } finally { mq.links = keep; } };
      const om = mq.onMsg; window.__via0 = 0; window.__cidWatch = null; mq.onMsg = (t, pl, l) => { if (window.__cidWatch && String(t).endsWith('/p/' + window.__cidWatch) && l === L0) window.__via0++; return om(t, pl, l); }; });
    await sleep(9500); await host.evaluate(cid => { window.__cidWatch = cid; window.__via0 = 0; }, cid);
    await sleep(600); await host.evaluate(() => { window.__via0 = 0; }); await beats(true);
    const via = await host.evaluate(() => window.__via0); ok(via === 6, `مشرف على خادم واحد: النبضات الست وصلته كلها عبره (${via} من 6)`); }

  ok(errs.length === 0, 'لا أخطاء في الصفحات: ' + errs.slice(0, 3).join(' | '));
  console.log(`المرحلة الأولى (تحمّل، جرس عادل، شاشة، نسخة خفيفة): ${pass} نجح، ${fail} فشل`);
  await br.close(); brokers.forEach(b => b.kill()); process.exit(fail ? 1 : 0);
})().catch(e => { console.error('FAILED', e); process.exit(1); });
