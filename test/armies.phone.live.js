// جوالات المتسابقين في متصفح حقيقي: أربع صفحات بمقاس جوال تدخل مسابقة عند مشرف في المتصفح نفسه، والكل على ساعة افتراضية واحدة.
// الأربعة في الفريق الأول (قائد، أمين خزينة، قائد جيش، عضو بلا دور)، والباقي لاعبون تجريبيون.
// كل دور يعمل عمله من جواله (توسّع، شراء، نقل، هجوم، سور، إجابة، جرس الفاصلة)، ثم يُتحقق أن المشرف نفّذه كما اختير.
//   node test/armies.phone.live.js    OUT=مجلد الصور   TYPE=1 يفحص كتابة كل شاشة (خط ثمانية، الأرقام، الكشيدة) ويحفظ نسخة ساكنة بجانب كل صورة
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), OUT = process.env.OUT || path.join(ROOT, 'dist/live-phone');
const TY = process.env.TYPE ? require('./armies.type') : null, tyBad = [];
const PSZ = (([w, h]) => ({ width: w, height: h }))((process.env.PHONE || '390x844').split('x').map(Number)); /* PHONE=844x390 للجوال بالعرض، PHONE=360x640 لجوال صغير */
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css' };
let pass = 0, fail = 0; const ok = (c, m) => { if (c) pass++; else { fail++; console.log('  ✗ ' + m); } };
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const srv = http.createServer((q, s) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); fs.readFile(f, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); s.end(d); }); }).listen(0);
  const url = process.env.URL || `http://localhost:${srv.address().port}/dist/juyush.html` /* URL=… لتجربة صفحة منشورة أو نسخة الرابط الثابت */, b = await chromium.launch(Object.assign({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }, /^https:/.test(url) && process.env.HTTPS_PROXY ? { proxy: { server: process.env.HTTPS_PROXY } } : {}));
  const ctx = await b.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: +process.env.DPR || 1 /* DPR=2 لصور أوضح */ }), errs = [];
  const watch = (p, who) => { p.on('pageerror', e => errs.push(who + ' PAGE ' + e.message + '\n' + (e.stack || '').split('\n').slice(0, 4).join('\n'))); p.on('console', m => { if (m.type() === 'error' && !/WebSocket|ERR_CONNECTION|Failed to load resource/.test(m.text())) errs.push(who + ' CONSOLE ' + m.text()); }); };
  const T0 = new Date('2026-12-23T16:00:00').getTime(); await ctx.clock.install({ time: T0 });
  const host = await ctx.newPage(); watch(host, 'المشرف'); await host.goto(url + '#host'); await host.waitForSelector('#start');
  const code = await host.evaluate(() => AHost.g.s.code), NAMES = ['سالم', 'فهد', 'ماجد', 'ناصر'], ph = [];
  for (let i = 0; i < 4; i++) { const p = await ctx.newPage(); watch(p, NAMES[i]); await p.setViewportSize(PSZ); await p.goto(url + '#join-' + code); await p.waitForSelector('#pname'); ph.push(p); await new Promise(r => setTimeout(r, 400)); }
  await ctx.clock.pauseAt(T0 + 60000); const run = ms => ctx.clock.runFor(ms);
  /* كلام مقطوع لا يُوصل إليه: كلمة يقطعها أقرب صندوق لها وهو لا يتمرّر (ما يتمرّر مقبول: يُسحب فيُرى) */
  const cutBad = [], cutWords = p => p.evaluate(() => { const out = [], tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n = tw.nextNode(); n; n = tw.nextNode()) { const el = n.parentElement; if (!el || !n.nodeValue.trim() || !el.getClientRects().length) continue; const c0 = getComputedStyle(el); if (c0.visibility === 'hidden' || c0.textOverflow === 'ellipsis') continue;
      const re = /\S+/g; let m; while ((m = re.exec(n.nodeValue))) { const rg = document.createRange(); rg.setStart(n, m.index); rg.setEnd(n, m.index + m[0].length); const q = [...rg.getClientRects()].filter(x => x.width > .3)[0]; if (!q) continue;
        if (q.bottom > innerHeight + 1 || q.top < -1 || q.right > innerWidth + 1 || q.left < -1) { let ok = false; for (let a = el; a && a !== document.documentElement; a = a.parentElement) { const cs = getComputedStyle(a); if ((/auto|scroll/.test(cs.overflowY) && a.scrollHeight > a.clientHeight + 1) || (/auto|scroll/.test(cs.overflowX) && a.scrollWidth > a.clientWidth + 1)) { ok = true; break; } } if (!ok) { out.push(m[0]); continue; } }
        for (let a = el; a && a !== document.documentElement; a = a.parentElement) { const cs = getComputedStyle(a); if (cs.overflowX === 'visible' && cs.overflowY === 'visible') continue; const c = a.getBoundingClientRect(), cy = q.top < c.top - 1 || q.bottom > c.bottom + 1, cx = q.left < c.left - 1 || q.right > c.right + 1; if (!cx && !cy) continue;
          const sy = /auto|scroll/.test(cs.overflowY) && a.scrollHeight > a.clientHeight + 1, sx = /auto|scroll/.test(cs.overflowX) && a.scrollWidth > a.clientWidth + 1; if ((cy && !sy) || (cx && !sx)) out.push(m[0]); break; } } }
    return out; });
  let n = 0; const shot = async (p, name) => { await run(700); await p.evaluate(() => { const W = APhone.MW; if (W && !W.__st) { W.__st = 1; W.stop(); W.start = () => { }; setInterval(() => { if (APhone.mapOn()) W.step(1 / 15, false); }, 66); } if (W && APhone.mapOn()) W.step(0, true); }); const f = String(++n).padStart(2, '0') + '-' + name + '.png'; await p.screenshot({ path: path.join(OUT, f) }); { const cw = await cutWords(p); if (cw.length) cutBad.push(`${name}: «${cw.slice(0, 6).join(' ')}» (${cw.length})`); } if (TY) { (await TY.audit(p, 'الجوال: ' + name)).forEach(x => { if (!tyBad.includes(x)) tyBad.push(x); }); await TY.snap(p, path.join(OUT, f.replace('.png', '.html'))); tyN += 1; } return f; };
  let tyN = 0; const tyAll = async () => { if (!TY) return; for (const p of [...ph, host]) (await TY.audit(p, p === host ? 'المشرف' : 'الجوال')).forEach(x => { if (!tyBad.includes(x)) tyBad.push(x); }); };
  const tap = async (p, sel) => { const h = await p.$(sel); if (!h) return false; if (await h.isDisabled().catch(() => false)) return false; await h.evaluate(el => el.click()); await run(250); await tyAll(); return true; };
  const H = f => host.evaluate(f), stage = () => H(() => AHost.g.s.stage);
  const until = async (st, max = 4000) => { for (let i = 0; i < max; i++) { const s = await stage(); if ((Array.isArray(st) ? st : [st]).includes(s)) return s; await run(100); } throw new Error('لم تصل المرحلة: ' + st + ' (الآن ' + await stage() + ')'); };
  /* اللاعبون التجريبيون في الخلفية يجيبون ويقرّرون عند المشرف؛ وأصحاب الجوالات نحن */
  await shot(ph[0], 'join');
  for (let i = 0; i < 4; i++) { await ph[i].fill('#pname', NAMES[i]); await run(100); await tap(ph[i], '[data-a="tw:0"]'); if (i === 0) await shot(ph[0], 'join-filled'); await tap(ph[i], '[data-a="join"]'); await run(600); }
  await run(800); await shot(ph[0], 'lobby');
  const pids = await Promise.all(ph.map(p => p.evaluate(() => APhone.pid))), by = pid => ph[pids.indexOf(pid)];
  ok(await H(() => AHost.g.members(0).length) === 4, 'الأربعة دخلوا الفريق الأول عند المشرف');
  await host.click('#bots'); await run(400); await host.screenshot({ path: path.join(OUT, '00-host-lobby.png') });
  await host.click('#start'); await run(300);
  await until('intro'); await run(1500); await shot(ph[0], 'intro');
  await until('month'); await run(1500); await shot(ph[0], 'month1-lead'); await shot(ph[3], 'month1-member');
  // ---------- الشهر الأول: توسّع + شراء جنود ----------
  await until('decide'); await run(600);
  let R = await H(() => AHost.g.s.roles[0]); const L = by(R.lead), G = by(R.gold), M = by(R.army), X = ph.find(p => ![L, G, M].includes(p));
  ok(L && G && M && X && new Set([L, G, M]).size === 3, 'الأدوار الثلاثة لثلاثة من أصحاب الجوالات، والرابع بلا دور');
  await run(1500); await shot(L, 'decide-lead'); await tap(L, '[data-a="mode:expand"]'); await run(1200); await shot(L, 'decide-lead-expand');
  const exId = await L.evaluate(() => { const el = document.querySelector('[data-a^="ex:"]'); return el ? +el.dataset.a.split(':')[1] : null; }); await tap(L, `[data-a="ex:${exId}"]`); await run(900); await shot(L, 'decide-lead-picked');
  await shot(G, 'decide-gold'); await tap(G, '[data-a="buy:sol:1"]'); await tap(G, '[data-a="buy:sol:1"]'); await run(400); await shot(G, 'decide-gold-bought');
  await shot(M, 'decide-army'); await shot(X, 'decide-member');
  /* المسودة تُقرأ قبل الاعتماد: إذا اعتمد كل القادة انكشفت القرارات فورًا */
  const D1 = await H(() => JSON.parse(JSON.stringify(AHost.g.s.draft[0])));
  await tap(L, '[data-a="ok:1"]'); D1.ok = await H(() => { const d = AHost.g.s.draft && AHost.g.s.draft[0]; return d ? d.ok === true : AHost.g.s.stage !== 'decide'; }); await shot(L, 'decide-lead-ok'); await shot(G, 'decide-gold-locked');
  ok(D1.act.k === 'expand' && D1.act.r === exId, 'المشرف سجّل توسّع القائد إلى الأرض التي اختارها'); ok(D1.buys.length === 1 && D1.buys[0].k === 'sol' && D1.buys[0].n === 2, 'المشرف سجّل شراء جنديين من أمين الخزينة'); ok(D1.ok === true, 'المشرف سجّل اعتماد القائد');
  await until('reveal'); await run(2500); await shot(X, 'reveal-watch'); await tap(X, '[data-a="map"]'); await run(1500); await shot(X, 'reveal-watch-map');
  ok(await host.evaluate(id => AHost.g.S.regions[id].owner === 0, exId), 'بعد الكشف: الأرض المختارة صارت للفريق');
  await until('question'); await run(700); await shot(L, 'question'); const qa = await H(() => AHost.g.s.q.a);
  await tap(L, `[data-a="ans:${qa}"]`); await shot(L, 'question-answered'); await tap(G, `[data-a="ans:${(qa + 1) % 4}"]`); await tap(M, `[data-a="ans:${qa}"]`);
  ok(await H(() => Object.keys(AHost.g.s.answers).length >= 3), 'المشرف استلم إجابات الجوالات');
  await until('answer'); await run(900); await shot(L, 'answer-right'); await shot(G, 'answer-wrong'); await shot(X, 'answer-none');
  await until('roundEnd'); await run(1200); await shot(L, 'roundend');
  // ---------- إلى الشهر الثاني: القادة يعتمدون الحصاد سريعًا ----------
  let guard = 0; while (await H(() => AHost.g.S.month) < 1 && guard++ < 40) { const st = await until(['decide', 'month']); if (st === 'month' && await H(() => AHost.g.S.month) >= 1) break; if (st === 'decide') { R = await H(() => AHost.g.s.roles[0]); await run(300); await tap(by(R.lead), '[data-a="ok:1"]'); await until(['question', 'reveal']); }
    for (let q = 0; q < 6; q++) { const s2 = await until(['question', 'roundEnd', 'month', 'decide']); if (s2 !== 'question') break; const a = await H(() => AHost.g.s.q.a); for (const p of ph) await tap(p, `[data-a="ans:${a}"]`); await until(['answer', 'roundEnd']); await until(['question', 'roundEnd', 'retreat', 'decide', 'month']); } }
  await until('month'); await run(1500); R = await H(() => AHost.g.s.roles[0]); await shot(by(R.lead), 'month2-newlead');
  // ---------- الشهر الثاني: هجوم + سور + نقل ----------
  await until('decide'); await run(600); R = await H(() => AHost.g.s.roles[0]); const L2 = by(R.lead), G2 = by(R.gold), M2 = by(R.army);
  ok(L2 && L2 !== L, 'القيادة دارت إلى عضو آخر في الشهر الثاني');
  if (M2) { await shot(M2, 'm2-army'); if (await tap(M2, '[data-a^="mfrom:"]')) { await shot(M2, 'm2-army-from'); if (await tap(M2, '[data-a^="mto:"]')) { await tap(M2, '[data-a="mn:1"]'); await shot(M2, 'm2-army-count'); await tap(M2, '[data-a="mgo"]'); await run(400); await shot(M2, 'm2-army-moved'); } } }
  if (G2) { await shot(G2, 'm2-gold'); await tap(G2, '[data-a="buy:wall"]'); await run(400); await shot(G2, 'm2-gold-wall'); }
  await shot(L2, 'm2-lead'); const canAtk = await tap(L2, '[data-a="mode:attack"]'); await shot(L2, 'm2-lead-attack-list');
  let atk = null; if (canAtk) { atk = await L2.evaluate(() => { const el = document.querySelector('[data-a^="at:"]'); return el ? el.dataset.a : null; }); if (atk) { await tap(L2, `[data-a="${atk}"]`); await run(900); await shot(L2, 'm2-lead-attack-picked'); } }
  const D2 = await H(() => JSON.parse(JSON.stringify(AHost.g.s.draft[0])));
  await tap(L2, '[data-a="ok:1"]'); await shot(L2, 'm2-lead-ok');
  if (atk) { const [, f, t] = atk.split(':').map(Number); ok(D2.act.k === 'attack' && D2.act.from === f && D2.act.to === t, 'المشرف سجّل هجوم القائد الجديد كما اختاره'); } else console.log('  (لا هدف هجوم متاح للفريق الأول في هذه الخريطة)');
  ok(!M2 || D2.moves.length === 1, 'المشرف سجّل نقلة قائد الجيش'); ok(!G2 || D2.buys.some(x => x.k === 'wall'), 'المشرف سجّل شراء السور');
  await until(['march', 'question']); await run(2500); await shot(X, 'm2-march-watch');
  await until('question'); await run(600); { const a = await H(() => AHost.g.s.q.a); for (const p of ph) await tap(p, `[data-a="ans:${a}"]`); }
  await until('answer'); await run(1500); R = await H(() => AHost.g.s.roles[0]); await shot(by(R.lead), 'm2-answer-lead');
  // ---------- إنهاء بتعادل قسري بين الفريق الأول وغيره: جرس الفاصلة من الجوال ----------
  await H(() => { const g = AHost.g, A = RayatArmies; g.endAfterRound(); A.finish = S2 => { const rk = A.ranking(S2), o = rk.find(x => x.team !== 0).team, tied = [0, o]; S2.tie = { teams: tied, pts: {} }; return { tie: tied }; }; });
  for (let q = 0; q < 8; q++) { const s2 = await until(['question', 'tie', 'crown']); if (s2 !== 'question') break; const a = await H(() => AHost.g.s.q.a); for (const p of ph) await tap(p, `[data-a="ans:${a}"]`); await until(['answer', 'roundEnd', 'tie']); await until(['question', 'roundEnd', 'retreat', 'tie', 'crown']); if (await stage() === 'retreat') await until(['question', 'roundEnd', 'tie']); if (await stage() === 'roundEnd') { await until(['tie', 'crown']); break; } }
  await until('tie'); await run(700); await shot(ph[0], 'tie-read'); await shot(ph[0], 'tie-read2');
  let tieShots = 0; for (let k = 0; k < 400 && await stage() === 'tie'; k++) { await run(150); const T = await H(() => { const t = AHost.g.s.tie; return t ? { buzz: t.buzz && t.buzz.pid, a: t.q ? t.q.a : null, open: AHost.g.t() >= (t.openAt || 0), wait: !!t.wait, tried: t.tried.slice() } : null; }); if (!T) break;
    if (T.buzz && pids.includes(T.buzz)) { const p = by(T.buzz); if (tieShots < 2) { await shot(p, 'tie-mine'); tieShots = 2; } await tap(p, `[data-a="tp:${T.a}"]`); await run(300); await shot(p, 'tie-result'); }
    else if (!T.buzz && !T.wait && T.open && !T.tried.includes(0)) { if (!tieShots) { await shot(ph[1], 'tie-open'); tieShots = 1; } await tap(ph[1], '[data-a="buzz"]'); await run(500); } }
  await until('crown'); await run(2500); await shot(ph[0], 'crown'); await shot(ph[3], 'crown-member');
  ok(await H(() => AHost.g.s.winner) === 0, 'الفريق الأول فاز بالفاصلة من جواله');
  /* في النهاية: كل جوال على مرحلة المشرف نفسها */
  for (let i = 0; i < 4; i++) ok(await ph[i].evaluate(() => APhone.P && APhone.P.stage) === 'crown', `جوال ${NAMES[i]} وصل التتويج`);
  console.log(`جوالات حرب الجيوش: ${pass} نجح، ${fail} فشل — أخطاء الصفحات ${errs.length}`); errs.slice(0, 10).forEach(e => console.log('  ' + e));
  if (TY) { console.log('عيوب الكتابة:', tyBad.length, `(نصوص فُحصت: ${[...ph, host].reduce((a, p) => a + (p.__tyCount || 0), 0)})`); tyBad.slice(0, 60).forEach(e => console.log('  ' + e)); }
  console.log('شاشات فيها كلام مقطوع لا يُوصل إليه:', cutBad.length); cutBad.slice(0, 40).forEach(e => console.log('  ' + e));
  await b.close(); srv.close(); process.exit(fail || errs.length || tyBad.length || cutBad.length ? 1 : 0);
})().catch(e => { console.error('تعطّل الاختبار:', e.message); process.exit(1); });
