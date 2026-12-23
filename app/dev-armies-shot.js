// نموذج شكل «حرب الجيوش»: يصوّر الجزيرة بمعسكراتها، وكشف القرارات، ومعركة استنزاف، من حالة لعب حقيقية
// الاستعمال: node app/dev-armies-shot.js [overview|reveal|battle|all]    SIZE=1600x900 DPR=1 OUT=مجلد
const { chromium } = require('../testenv/pw.js');
const http = require('http'), fs = require('fs'), path = require('path');
const { midGame, A } = require('./dev-armies-state.js');
const ROOT = path.join(__dirname, '..'), OUT = process.env.OUT || path.join(__dirname, 'out'); fs.mkdirSync(OUT, { recursive: true });
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.woff2': 'font/woff2', '.json': 'application/json', '.png': 'image/png' };
const PORT = 8200 + Math.floor(Math.random() * 40);
const srv = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); r.end(d); }); }).listen(PORT);
const [Wd, Hd] = (process.env.SIZE || '1600x900').split('x').map(Number), DPR = +process.env.DPR || 1, scen = process.argv[2] || 'all';
const snap = S => JSON.parse(JSON.stringify({ regions: S.regions, teams: S.teams.map(T => ({ id: T.id, cap: T.cap })), month: S.month, week: S.week }));
(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: Wd, height: Hd }, deviceScaleFactor: DPR }); const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  const g = midGame({ month: +process.env.MONTH || 2, rounds: +process.env.ROUNDS || 2 }), S = g.S, C = A.CFG, nm = id => S.regions[id].name, tn = t => t == null ? 'الأهالي' : g.teams[t].name;
  await p.goto(`http://localhost:${PORT}/app/dev-armies.html`); await p.waitForFunction(() => window.DEV, null, { timeout: 60000 });
  await p.evaluate(a => DEV.load(a), { n: g.n, mapSeed: g.mapSeed, teams: g.teams, state: snap(S), sky: process.env.SKY || 'friction' });
  const step = async (sec, dt = 1 / 30) => { let left = Math.round(sec / dt); while (left > 0) { const n = Math.min(left, 45); await p.evaluate(([dt, n]) => { for (let i = 0; i < n; i++) DEV.W.step(dt, false); }, [dt, n]); left -= n; } };
  const shot = async name => { await p.evaluate(() => { DEV.W.step(.12); DEV.W.step(0); }); await p.screenshot({ path: path.join(OUT, name + '.png'), timeout: 240000 }); console.log('لقطة', name); };
  const cam = async (id, dist, h, az = .6) => { await p.evaluate(([id, dist, h, az]) => { const k = DEV.W.kit, I = k.R[id], y = k.groundY(I.x, I.z); k.camTo({ pos: k.V(I.x + Math.sin(az) * dist, y + h, I.z + Math.cos(az) * dist), look: k.V(I.x, y + .08, I.z) }, .01); }, [id, dist, h, az]); await step(.3); };
  const hudMonth = `<div class="month">الشهر <b>${['الأول', 'الثاني', 'الثالث', 'الرابع', 'الأخير'][S.month]}</b> · الأسبوع <b>${S.week}</b></div>`;
  await step(6.5); console.log('المعروض', JSON.stringify(await p.evaluate(() => DEV.A.shown)), 'layout', JSON.stringify(await p.evaluate(() => DEV.W.layout().n)));
  if (scen === 'all' || scen === 'overview') {
    await p.evaluate(h => DEV.hud(h), hudMonth); await shot('a1-island');
    // أرض مسوّرة بجيشها عن قرب، ثم العاصمة والقلعة
    const big = S.regions.filter(r => r.owner != null && r.type !== 'capital' && r.type !== 'castle' && r.wall && r.army >= 8)[+process.env.PICK || 0] || S.regions.find(r => r.owner != null && r.army >= 6);
    await p.evaluate(() => DEV.hud('')); await p.evaluate(id => { const k = DEV.W.kit, I = k.R[id], [x, z] = I.yard, y = k.groundY(x, z); k.camTo({ pos: k.V(x + .25, y + 1.25, z + 1.75), look: k.V(x, y + .1, z - .1) }, .01); }, big.id); await step(.3); await shot('a2-camp');
    const open = S.regions.filter(r => r.owner != null && r.type !== 'capital' && r.type !== 'castle' && !r.wall && r.army >= 4 && r.army <= 9)[0]; if (open) { await p.evaluate(id => { const k = DEV.W.kit, I = k.R[id], [x, z] = I.yard, y = k.groundY(x, z); k.camTo({ pos: k.V(x + .2, y + 1.1, z + 1.55), look: k.V(x, y + .1, z - .1) }, .01); }, open.id); await step(.3); await shot('a2b-camp-open'); }
    const cap = S.regions[S.teams[+process.env.CAP || 1].cap]; await p.evaluate(id => { const k = DEV.W.kit, I = k.R[id], y = k.groundY(I.x, I.z); k.camTo({ pos: k.V(I.x + .3, y + 2.0, I.z + 2.9), look: k.V(I.x, y + .15, I.z + .2) }, .01); }, cap.id); await step(.3); await shot('a3-capital');
    const cas = S.regions.find(r => r.type === 'castle'); await p.evaluate(id => { const k = DEV.W.kit, I = k.R[id], y = k.groundY(I.x, I.z); k.camTo({ pos: k.V(I.x + .4, y + 2.7, I.z + 3.9), look: k.V(I.x, y + .2, I.z + .35) }, .01); }, cas.id); await step(.3); await shot('a4-castle');
    await p.evaluate(() => DEV.W.overview(.01)); await step(.3);
  }
  // جولة حقيقية: القادة الآليون يقررون، ثم تنكشف القرارات
  const before = snap(S); A.startRound(S); const plans = []; for (let t = 0; t < g.n; t++) { const P = g.sim ? null : require('../game/armies-sim.js').decide(S, g.brain, t, g.rnd); A.plan(S, t, P); plans.push(P); }
  const acts = plans.map((P, t) => { const a = P.act; if (a.k === 'attack') return { team: t, k: 'attack', from: a.from, to: a.to, sea: !!a.sea };
    if (a.k === 'expand') { const from = S.regions[a.r].nb.map(j => S.regions[j]).filter(x => x.owner === t).sort((x, y) => y.army - x.army)[0]; return { team: t, k: 'expand', from: from ? from.id : S.teams[t].cap, to: a.r }; } return { team: t, k: 'charge', at: S.teams[t].cap }; });
  console.log('القرارات', JSON.stringify(acts));
  if (scen === 'all' || scen === 'reveal') {
    const txt = a => a.k === 'attack' ? `يهاجم <b>${nm(a.to)}</b>` : a.k === 'expand' ? `يتوسّع إلى <b>${nm(a.to)}</b>` : `يشحن: ذهبه <b>مضاعف</b>`;
    const hud = `<div class="top corner"><div class="t">انكشفـت القرارات</div><div class="s">قرّرت الفرق سرًّا، وهذه حركاتها</div></div>${hudMonth}<div class="row">${acts.map(a => `<div class="chip"><div class="dot" style="background:${g.teams[a.team].color}"></div><div><div class="n">${g.teams[a.team].name}</div><div class="a">${txt(a)}</div></div></div>`).join('')}</div>`;
    await p.evaluate(([acts, hud]) => { DEV.hud(hud); DEV.A.reveal(acts); }, [acts, hud]); await step(.9); await shot('b1-reveal-mid'); await step(2.2); await shot('b2-reveal');
    await p.evaluate(() => { DEV.A.clearReveal(); DEV.hud(''); }); await step(.8);
  }
  if (scen === 'all' || scen === 'battle') {
    // معركة مُعدّة للتوضيح: 10 جنود يحاصرون أرضًا مسوّرة فيها 6، والأرقام كلها من محرك القواعد
    const g2 = midGame({ month: +process.env.MONTH || 2, rounds: +process.env.ROUNDS || 2 }), S2 = g2.S; let pick = null;
    S2.regions.forEach(F => { if (pick || F.owner == null || F.type === 'capital' || F.type === 'castle') return; F.nb.forEach(j => { const X = S2.regions[j]; if (!pick && X.owner != null && X.owner !== F.owner && X.type !== 'capital' && X.type !== 'castle' && !X.land && !F.land && A.lands(S2, X.owner).length > 2 && !/حائط/.test(X.name)) pick = [F, X]; }); });
    const [F, X] = pick; F.army = 11; F.wall = false; X.army = 6; X.wall = true; X.cat = false; F.cat = false; const at = F.owner, df = X.owner;
    await p.evaluate(s => { DEV.hud(''); DEV.A.sync(s); }, snap(S2)); await step(.5);
    A.startRound(S2); for (let t = 0; t < g2.n; t++) A.plan(S2, t, t === at ? { act: { k: 'attack', from: F.id, to: X.id }, buys: [], moves: [] } : { act: { k: 'charge' }, buys: [], moves: [] });
    const R = A.reveal(S2), B = R.battles[0], nA = B.sides[0].n, nD = X.army; console.log('معركة', nm(F.id), '←', nm(X.id), nA, 'ضد', nD, 'سور');
    let atkRight = true; const side = (t, role, r) => `<div class="side"><div class="h"><i style="background:${g2.teams[t].color}"></i>${tn(t)} · ${role}</div><div class="bar"><u style="width:${r == null ? 0 : r * 100}%;background:${g2.teams[t].color}"></u></div><div class="m">${r == null ? 'ينتظر السؤال' : `أجاب صحيحًا <b>${Math.round(r * 4)} من 4</b>`}</div></div>`;
    const card = (qn, ra, rd, note) => { const a = side(at, 'يهاجم', ra), d = side(df, 'خلف السور', rd); return `<div class="top"><div class="t">حصار ${nm(X.id)}</div><div class="s">${note}</div></div><div class="duel">${atkRight ? a : d}<div class="vs">${qn}</div>${atkRight ? d : a}</div>`; };
    await p.evaluate(s => DEV.A.sync(s), snap(S2));
    await p.evaluate(spec => { window.__d = false; DEV.A.battleOpen(spec).then(B => { window.__B = B; window.__d = true; }); }, { from: F.id, to: X.id, atk: at, def: df, nA, nD, wall: true });
    await step(1.4); atkRight = await p.evaluate(() => DEV.atkRight()); await p.evaluate(h => DEV.hud(h), card('الزحف', null, null, 'الجيش يزحف إلى السور')); await step(.5); await shot('c1-march'); let k = 0; while (!(await p.evaluate(() => window.__d)) && k++ < 80) await step(.25); await step(.4); await shot('c2-faceoff');
    const ratios = [[.75, .5], [1, .5], [1, .25]]; let out = null;
    for (let q = 0; q < R.nQ && !out; q++) { const rs = S2.teams.map(T => T.id === at ? ratios[q][0] : T.id === df ? ratios[q][1] : .5), o = A.ask(S2, rs), bb = o.battles[0], a = bb.atk[0];
      const v = { a: { fly: Math.max(a.hit, Math.round(C.POW * ratios[q][0])), kill: bb.defLost - (bb.defPanic ? 1 : 0), panic: !!bb.defPanic }, d: { fly: bb.defHit, kill: a.lost - (a.panic ? 1 : 0), panic: !!a.panic } }; console.log('سؤال', q + 1, JSON.stringify(v), 'بقي', a.n, 'ضد', bb.defN, bb.out ? bb.out.t : '');
      await p.evaluate(([v, h]) => { DEV.hud(h); window.__d = false; DEV.A.battleVolley(window.__B, v).then(() => { window.__d = true; }); }, [v, card('السؤال ' + (q + 1), ratios[q][0], ratios[q][1], 'السور يصدّ نصف السهام')]);
      await step(.78); await shot(`c${3 + q * 2}-volley${q + 1}`); await step(.75); await shot(`c${4 + q * 2}-fall${q + 1}`); k = 0; while (!(await p.evaluate(() => window.__d)) && k++ < 40) await step(.25); if (bb.out) out = bb.out.t; }
    if (!out) { A.endRound(S2); out = 'held'; }
    await p.evaluate(([out, after, h]) => { DEV.hud(h); window.__d = false; DEV.A.battleEnd(window.__B, out, after).then(() => { window.__d = true; }); }, [out, snap(S2), `<div class="top"><div class="t">${out === 'conquer' ? tn(at) + ' يفتـح ' + nm(X.id) : 'صمـدت ' + nm(X.id)}</div><div class="s">${out === 'conquer' ? 'ترتفع رايته، وينضم اثنان من أهلها إلى جيشه' : 'يرتدّ المهاجم وخسائره باقية'}</div></div>`]);
    await step(1.0); await shot('c9-end1'); await step(1.2); await shot('c9-end2'); await step(1.4); await shot('c9-end3'); k = 0; while (!(await p.evaluate(() => window.__d)) && k++ < 60) await step(.25); await p.evaluate(() => DEV.hud('')); await shot('c9-after');
  }
  if (scen === 'all' || scen === 'phone') {
    // جوال القائد: خريطته على أرضه، والأهداف الممكنة محلّقة، وثلاثة أزرار كبيرة. الخيارات من محرك القواعد نفسه
    const g3 = midGame({ month: +process.env.MONTH || 2, rounds: +process.env.ROUNDS || 2 }), S3 = g3.S, t = +process.env.TEAM || 0; A.startRound(S3); const o = A.options(S3, t, { buys: [], moves: [] });
    const land = o.attack.filter(a => !a.sea), pick = land.sort((a, b) => S3.regions[b.from].army - S3.regions[a.from].army)[0], tg = [...new Set(land.filter(a => a.from === pick.from).map(a => a.to))], F = S3.regions[pick.from], X = S3.regions[pick.to];
    const ph = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: +process.env.PDPR || 2 }); ph.on('pageerror', e => errs.push(e.message));
    await ph.goto(`http://localhost:${PORT}/app/dev-armies.html`); await ph.waitForFunction(() => window.DEV); await ph.evaluate(a => DEV.load(a), { n: g3.n, mapSeed: g3.mapSeed, teams: g3.teams, state: snap(S3), sky: 'friction' });
    const stp = async sec => { let left = Math.round(sec * 30); while (left > 0) { const n = Math.min(left, 45); await ph.evaluate(n => { for (let i = 0; i < n; i++) DEV.W.step(1 / 30, false); }, n); left -= n; } };
    await stp(6.5);
    await ph.evaluate(([ids, tg, act]) => { const k = DEV.W.kit, P = ids.map(id => DEV.A.campOf(id).c), x0 = Math.min(...P.map(p => p[0])), x1 = Math.max(...P.map(p => p[0])), z0 = Math.min(...P.map(p => p[1])), z1 = Math.max(...P.map(p => p[1])), asp = innerWidth / innerHeight, d = Math.max((x1 - x0 + 1.6) / (2 * .268 * asp), (z1 - z0 + 1.6) / (2 * .268 * .62) * .8), dirv = k.V(0, 15.6, 11.8).normalize(), look = k.V((x0 + x1) / 2, 0, (z0 + z1) / 2 + d * .1);
      k.camTo({ pos: look.clone().addScaledVector(dirv, d), look }, .01); DEV.W.labelFilter = () => true; DEV.A.mark(tg, act.team); DEV.A.reveal([act]); }, [[pick.from, ...tg], tg, { team: t, k: 'attack', from: pick.from, to: pick.to }]);
    const sol = n => n === 1 ? 'جندي واحد' : n === 2 ? 'جنديان' : n <= 10 ? n + ' جنود' : n + ' جنديًا', tgs = n => n === 1 ? 'هدف واحد ممكن' : n === 2 ? 'هدفان ممكنان' : n + ' أهداف ممكنة';
    const ic = { expand: '<svg viewBox="0 0 36 36"><path d="M10 32V5"/><path d="M10 7h16l-4 6 4 6H10"/></svg>', attack: '<svg viewBox="0 0 36 36"><path d="M7 29L27 9"/><path d="M27 9h-7M27 9v7"/><path d="M29 29L20 20"/><path d="M9 9l5 5"/></svg>', charge: '<svg viewBox="0 0 36 36"><ellipse cx="18" cy="25" rx="10" ry="4"/><path d="M8 25v-6M28 25v-6"/><ellipse cx="18" cy="19" rx="10" ry="4"/><path d="M8 19v-6M28 19v-6"/><ellipse cx="18" cy="13" rx="10" ry="4"/></svg>' };
    const hud = `<div class="ph-top"><div class="ph-team"><i style="background:${g3.teams[t].color}"></i><div>${g3.teams[t].name}<small>أنت القائد</small></div></div><div class="ph-pill gold"><b></b>${S3.teams[t].gold}</div><div class="ph-pill time">0:28</div></div>
      <div class="ph-sheet"><h3>قرار هذه الجولـة</h3><div class="ph-acts"><div class="ph-act">${ic.expand}<div class="n">توسّع</div><div class="d">${o.expand.length ? 'أرض خالية مجاورة' : 'لا أرض خالية'}</div></div><div class="ph-act on">${ic.attack}<div class="n">هجوم</div><div class="d">${tgs(tg.length)}</div></div><div class="ph-act">${ic.charge}<div class="n">شحن</div><div class="d">ذهب مضاعف</div></div></div>
      <div class="ph-sum">من <b>${F.name}</b> (${sol(F.army)}) على <b>${X.name}</b> (${sol(X.army)}${X.wall ? ' وسور' : ''}). يخرج الجيش كله إلا حارسًا.</div>
      <div class="ph-mates"><div class="ph-mate"><b>أمين الخزينة</b>اشترى جنديين</div><div class="ph-mate"><b>قائد الجيش</b>لم ينقل بعد</div></div><div class="ph-go">اعتمد القرار</div></div>`;
    await ph.evaluate(h => DEV.hud(h), hud); await stp(2.2); await ph.evaluate(() => { DEV.W.step(.12); DEV.W.step(0); }); await ph.screenshot({ path: path.join(OUT, 'd1-phone.png'), timeout: 240000 }); console.log('لقطة d1-phone', JSON.stringify({ from: F.name, to: X.name, targets: tg.length })); await ph.close();
  }
  console.log('hits', JSON.stringify(await p.evaluate(() => DEV.W.hits.length)), 'stats', JSON.stringify(await p.evaluate(() => DEV.W.stats())), 'errors', errs.slice(0, 8));
  await b.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
