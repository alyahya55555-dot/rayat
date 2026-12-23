// نموذج شكل «حرب الجيوش»: يصوّر الجزيرة بمعسكراتها، وكشف القرارات، ومعركة استنزاف، من حالة لعب حقيقية
// الاستعمال: node app/dev-armies-shot.js [overview|reveal|battle|phone|all]    SIZE=1600x900 DPR=1 OUT=مجلد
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
  // حالة واحدة لكل اللقطات: منتصف لعب حقيقي، وفيه حصار مُعدّ للتوضيح (11 جنديًا بجوار أرض مسوّرة فيها 6). الأرقام بعدها كلها من محرك القواعد
  const mk = () => { const g = midGame({ month: +process.env.MONTH || 2, rounds: +process.env.ROUNDS || 2 }), S = g.S; let pick = null;
    S.regions.forEach(F => { if (pick || F.owner == null || F.type === 'capital' || F.type === 'castle') return; F.nb.forEach(j => { const X = S.regions[j]; if (!pick && X.owner != null && X.owner !== F.owner && X.type !== 'capital' && X.type !== 'castle' && !X.land && !F.land && A.lands(S, X.owner).length > 2 && !/حائط/.test(X.name)) pick = [F, X]; }); });
    const [F, X] = pick; F.army = 11; F.wall = false; X.army = 6; X.wall = true; X.cat = false; F.cat = false; return { g, S, F, X, at: F.owner, df: X.owner }; };
  const { g, S, F, X, at, df } = mk(), C = A.CFG, nm = id => S.regions[id].name, tn = t => t == null ? 'الأهالي' : g.teams[t].name, sol = n => n === 1 ? 'جندي واحد' : n === 2 ? 'جنديان' : n <= 10 ? n + ' جنود' : n + ' جنديًّا';
  await p.goto(`http://localhost:${PORT}/app/dev-armies.html`); await p.waitForFunction(() => window.DEV, null, { timeout: 60000 });
  await p.evaluate(a => DEV.load(a), { n: g.n, mapSeed: g.mapSeed, teams: g.teams, state: snap(S), sky: process.env.SKY || 'friction' });
  const step = async (sec, dt = 1 / 30) => { let left = Math.round(sec / dt); while (left > 0) { const n = Math.min(left, 45); await p.evaluate(([dt, n]) => { for (let i = 0; i < n; i++) DEV.W.step(dt, false); }, [dt, n]); left -= n; } };
  const settle = () => { DEV.W.step(.12); Object.values(DEV.W.kit.labels).forEach(l => { const on = l.material.opacity > .4; l.material.opacity = on ? 1 : 0; l.visible = on; }); DEV.W.kit.renderer.render(DEV.W.kit.scene, DEV.W.kit.camera); };
  const shot = async name => { await p.evaluate(`(${settle})()`); await p.screenshot({ path: path.join(OUT, name + '.png'), timeout: 240000 }); console.log('لقطة', name); };
  const wk = () => { const ev = S.events.filter(e => e.t === 'month'), m0 = ev.length ? ev[ev.length - 1].week : 0; return S.week - m0 + 1; }, chip = () => `<div class="month">الشهر <b>${S.month + 1}</b> · الأسبوع <b>${wk()}</b></div>`, hudMonth = chip();
  await step(6.5); console.log('المعروض', JSON.stringify(await p.evaluate(() => DEV.A.shown)), 'layout', JSON.stringify(await p.evaluate(() => DEV.W.layout().n)));
  if (scen === 'all' || scen === 'overview') {
    await p.evaluate(h => DEV.hud(h), hudMonth); await shot('a1-island');
    // عن قرب: أرض مسوّرة بجيشها، وأرض بلا سور، والعاصمة، والقلعة. الراية والرقم داخل اللقطة، ولا اسم إلا اسم الأرض نفسها
    const near = async (id, name, d = 1, hi = false) => { await p.evaluate(([id, d, hi]) => { const k = DEV.W.kit, C = DEV.A.campOf(id), [x, z] = C.c, y = k.groundY(x, z), s = C.big === 2 ? 2.1 : C.big ? 1.45 : 1; DEV.A.showNames([id]); const bp = DEV.A.badgePos(id), cam = k.camera.clone(), v = k.V(0, 0, 0), lo = C.slots.reduce((a, q) => q[1] > a[1] ? q : a, C.slots[0]); let dd = d, lift = 0, pos, look;
      // اللقطة تجمع الصفوف والراية والرقم فوقها
      for (let i = 0; i < 16; i++) { pos = hi ? k.V(x + .25 * s * dd, y + 2.55 * s * dd, z + 1.93 * s * dd) : k.V(x + .35 * s * dd, y + 1.75 * s * dd, z + 2.5 * s * dd); /* hi: بزاوية اللقطة العامة نفسها */ look = k.V(x, y + .3 * s + lift, z + .12 * s); cam.position.copy(pos); cam.lookAt(look); cam.updateMatrixWorld(true); const ty = bp ? v.copy(bp).project(cam).y : 0, by = v.set(lo[0], k.groundY(lo[0], lo[1]), lo[1]).project(cam).y; if (ty < .74 && by > -.72) break; if (ty >= .74 && by > -.6) lift += .07 * s; else dd *= 1.06; }
      k.camTo({ pos, look }, .01); }, [id, d, hi]); await step(.4); await shot(name); };
    await p.evaluate(() => DEV.hud(''));
    const walled = S.regions.filter(r => r.owner != null && r.type !== 'capital' && r.type !== 'castle' && r.wall && r.army >= 10)[+process.env.PICK || 0]; if (walled) await near(walled.id, 'a2-camp');
    await near(F.id, 'a2b-camp-open'); await near(S.teams[+process.env.CAP || 1].cap, 'a3-capital'); await near(S.regions.find(r => r.type === 'castle').id, 'a4-castle', 1, true);
    await p.evaluate(() => { DEV.A.showNames([]); DEV.W.overview(.01); }); await step(.5);
  }
  // جولة حقيقية: صاحب الحصار يهاجم، والقادة الآليون يقررون للباقين، ثم تنكشف القرارات
  A.startRound(S); const plans = []; for (let t = 0; t < g.n; t++) { const P = t === at ? { act: { k: 'attack', from: F.id, to: X.id }, buys: [], moves: [] } : require('../game/armies-sim.js').decide(S, g.brain, t, g.rnd); A.plan(S, t, P); plans.push(P); }
  const acts = plans.map((P, t) => { const a = P.act; if (a.k === 'attack') return { team: t, k: 'attack', from: a.from, to: a.to, sea: !!a.sea };
    if (a.k === 'expand') { const from = S.regions[a.r].nb.map(j => S.regions[j]).filter(x => x.owner === t).sort((x, y) => y.army - x.army)[0]; return { team: t, k: 'expand', from: from ? from.id : S.teams[t].cap, to: a.r }; } return { team: t, k: 'charge', at: S.teams[t].cap }; });
  console.log('القرارات', JSON.stringify(acts));
  if (scen === 'all' || scen === 'reveal') {
    const txt = a => a.k === 'attack' ? (a.sea ? 'إنزال بحري على' : 'هجوم على') + ` <b>${nm(a.to)}</b>` : a.k === 'expand' ? `توسّع إلى <b>${nm(a.to)}</b>` : `حصاد: ذهب <b>مضاعف</b>`;
    const hud = `<div class="top corner"><div class="t">انكشفـت القرارات</div><div class="s">قرّرت الفرق سرًّا، وهذه تحرّكاتها</div></div><div class="row">${acts.map(a => `<div class="chip"><div class="dot" style="background:${g.teams[a.team].color}"></div><div><div class="n">${g.teams[a.team].name}</div><div class="a">${txt(a)}</div></div></div>`).join('')}</div>`;
    await p.evaluate(([acts, hud]) => { DEV.hud(hud); DEV.A.reveal(acts); }, [acts, hud]); await step(3.1); await shot('b2-reveal');
    await p.evaluate(() => { DEV.A.clearReveal(); DEV.A.showNames([]); DEV.hud(''); }); await step(.8);
  }
  if (scen === 'all' || scen === 'battle') {
    const R = A.reveal(S), B0 = R.battles.find(x => x.to === X.id), nA = B0.sides[0].n, nD = X.army; console.log('معركة', nm(F.id), '←', nm(X.id), nA, 'ضد', nD, 'سور');
    let atkRight = true; const side = (t, role, r) => `<div class="side"><div class="h"><i style="background:${g.teams[t].color}"></i>${tn(t)} · ${role}</div><div class="bar"><u style="width:${r == null ? 0 : r * 100}%;background:${g.teams[t].color}"></u></div><div class="m">${r == null ? 'بانتظار الإجابات' : `أجاب صحيحًا <b>${Math.round(r * 4)} من 4</b>`}</div></div>`;
    const title = (t, s2) => `<div class="top corner"><div class="t">${t}</div><div class="s">${s2}</div></div>`, card = (qn, ra, rd, note) => { const a = side(at, 'مهاجِم', ra), d = side(df, 'مدافِع خلف السور', rd); return title('حصار ' + nm(X.id), note) + `<div class="duel">${atkRight ? a : d}<div class="vs">${qn}</div>${atkRight ? d : a}</div>`; };
    const hide = {}; S.regions.forEach(r => { hide[r.id] = r.army; }); await p.evaluate(([s, to]) => { DEV.hud(''); DEV.A.sync(s); DEV.A.showNames([]); }, [snap(S), X.id]);
    await p.evaluate(spec => { window.__d = false; DEV.A.battleOpen(spec).then(B => { window.__B = B; window.__d = true; }); }, { from: F.id, to: X.id, atk: at, def: df, nA, nD, wall: true });
    await step(1.4); await p.evaluate(h => DEV.hud(h), title(`جيش ${tn(at)} يزحـف إلى ${nm(X.id)}`, `${sol(nA)} يهاجمون ${nD} خلف السور`)); await step(2.7); await shot('c1-march'); let k = 0; while (!(await p.evaluate(() => window.__d)) && k++ < 80) await step(.25); await step(.4);
    atkRight = await p.evaluate(() => DEV.atkRight()); await p.evaluate(h => DEV.hud(h), card('السؤال 1', null, null, 'السور يصدّ نصف السهام')); await step(.2); await shot('c2-faceoff'); // البطاقتان بترتيب الجيشين على الشاشة
    const ratios = [[.75, .5], [1, .5], [1, .25]]; let out = null, q = 0;
    for (; q < R.nQ && !out; q++) { const rs = S.teams.map(T => T.id === at ? ratios[q][0] : T.id === df ? ratios[q][1] : .5), o = A.ask(S, rs), bb = o.battles.find(x => x.to === X.id), a = bb.atk[0];
      const v = { a: { fly: Math.max(a.hit, Math.round(C.POW * ratios[q][0])), kill: bb.defLost - (bb.defPanic ? 1 : 0), panic: !!bb.defPanic }, d: { fly: bb.defHit, kill: a.lost - (a.panic ? 1 : 0), panic: !!a.panic } }; console.log('سؤال', q + 1, JSON.stringify(v), 'بقي', a.n, 'ضد', bb.defN, bb.out ? bb.out.t : '');
      await p.evaluate(([v, h]) => { DEV.hud(h); window.__d = false; DEV.A.battleVolley(window.__B, v).then(() => { window.__d = true; }); }, [v, card('السؤال ' + (q + 1), ratios[q][0], ratios[q][1], 'السور يصدّ نصف السهام')]);
      await step(.78); await shot(`c${3 + q * 2}-volley${q + 1}`); await step(.75); await shot(`c${4 + q * 2}-fall${q + 1}`); k = 0; while (!(await p.evaluate(() => window.__d)) && k++ < 40) await step(.25); if (bb.out) out = bb.out.t; }
    out = out === 'conquer' ? 'conquer' : out === 'held' || !out ? 'held' : 'repelled';
    await p.evaluate(([out, after, h]) => { DEV.hud(h); window.__d = false; DEV.A.battleEnd(window.__B, out, after).then(() => { window.__d = true; }); }, [out, snap(S), title(out === 'conquer' ? `جيش ${tn(at)} يفتـح ${nm(X.id)}` : `صمـدت ${nm(X.id)}`, out === 'conquer' ? 'ينهدم السور وترتفع الراية، وينضمّ اثنان من أهلها إلى الجيش' : 'يرتدّ المهاجم وخسائره باقية')]);
    await step(.85); await shot('c9-end1'); await step(1.5); await shot('c9-end2'); k = 0; while (!(await p.evaluate(() => DEV.A.stage === 'won')) && k++ < 60) await step(.1); await step(.9); await shot('c9-end3'); k = 0; while (!(await p.evaluate(() => window.__d)) && k++ < 60) await step(.25);
    for (; q < R.nQ; q++) A.ask(S, S.teams.map(() => .5)); A.endRound(S); await p.evaluate(([s, h]) => { DEV.A.showNames([]); DEV.hud(h); DEV.A.sync(s); }, [snap(S), chip()]); await step(1); await shot('c9-after');
  }
  if (scen === 'all' || scen === 'phone') {
    // جوال القائد: خريطته على أرضه، والأهداف الممكنة محلّقة، وثلاثة أزرار كبيرة. الخيارات من محرك القواعد نفسه
    const M2 = mk(), S3 = M2.S, t = M2.at; A.startRound(S3); const o = A.options(S3, t, { buys: [], moves: [] });
    const tg = [...new Set(o.attack.filter(a => !a.sea && a.from === M2.F.id).map(a => a.to))], Fp = M2.F, Xp = M2.X;
    const ph = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: +process.env.PDPR || 2 }); ph.on('pageerror', e => errs.push(e.message));
    await ph.goto(`http://localhost:${PORT}/app/dev-armies.html`); await ph.waitForFunction(() => window.DEV); await ph.evaluate(a => DEV.load(a), { n: M2.g.n, mapSeed: M2.g.mapSeed, teams: M2.g.teams, state: snap(S3), sky: 'friction' });
    const stp = async sec => { let left = Math.round(sec * 30); while (left > 0) { const n = Math.min(left, 45); await ph.evaluate(n => { for (let i = 0; i < n; i++) DEV.W.step(1 / 30, false); }, n); left -= n; } };
    await stp(6.5);
    await ph.evaluate(([ids, tg, act]) => { const k = DEV.W.kit, P = ids.map(id => DEV.A.campOf(id).c), x0 = Math.min(...P.map(p => p[0])), x1 = Math.max(...P.map(p => p[0])), z0 = Math.min(...P.map(p => p[1])), z1 = Math.max(...P.map(p => p[1])), asp = innerWidth / innerHeight, d = Math.max((x1 - x0 + 1.3) / (2 * .268 * asp), (z1 - z0 + 2.2) / (2 * .268 * .5)), dirv = k.V(0, 15.6, 11.8).normalize(), fx = (x0 + x1) / 2, fz = (z0 + z1) / 2, cam = k.camera.clone(), v = k.V(0, 0, 0); let look, pos;
      // الخريطة تُرى فوق لوحة القرار: مركز الأهداف في منتصف الجزء الظاهر
      for (let dz = 0; dz < 9; dz += .12) { look = k.V(fx, 0, fz + dz); pos = look.clone().addScaledVector(dirv, d); cam.position.copy(pos); cam.lookAt(look); cam.updateMatrixWorld(true); if (v.set(fx, 0, fz).project(cam).y >= .4) break; }
      k.camTo({ pos, look }, .01); DEV.A.reveal([act]); DEV.A.mark(tg, act.team, act.to); }, [[Fp.id, ...tg], tg, { team: t, k: 'attack', from: Fp.id, to: Xp.id, noRing: true }]);
    const tgs = n => n === 1 ? 'هدف واحد ممكن' : n === 2 ? 'هدفان ممكنان' : n + ' أهداف ممكنة';
    const ic = { expand: '<svg viewBox="0 0 36 36"><path d="M10 32V5"/><path d="M10 7h16l-4 6 4 6H10"/></svg>', attack: '<svg viewBox="0 0 36 36"><path d="M9 27L28 6"/><path d="M27 27L8 6"/><path d="M6 23l7 7"/><path d="M30 23l-7 7"/></svg>', charge: '<svg viewBox="0 0 36 36"><circle cx="18" cy="18" r="12.5"/><text x="18" y="23.5" text-anchor="middle" font-size="14" font-weight="700" stroke="none" fill="currentColor" font-family="TSans" style="direction:ltr;unicode-bidi:bidi-override">×2</text></svg>' };
    const hud = `<div class="ph-top"><div class="ph-team"><i style="background:${M2.g.teams[t].color}"></i><div>${M2.g.teams[t].name}<small>أنت القائد</small></div></div><div class="ph-pill gold"><b></b>${S3.teams[t].gold}</div><div class="ph-pill time">0:28</div></div>
      <div class="ph-sheet"><h3>قرار هذا الأسبـوع</h3><div class="ph-acts"><div class="ph-act${o.expand.length ? '' : ' off'}">${ic.expand}<div class="n">توسّع</div><div class="d">${o.expand.length ? 'أرض خالية مجاورة' : 'لا أرض خالية الآن'}</div></div><div class="ph-act on">${ic.attack}<div class="n">هجوم</div><div class="d">${tgs(tg.length)}</div></div><div class="ph-act">${ic.charge}<div class="n">حصاد</div><div class="d">ذهب مضاعف</div></div></div>
      <div class="ph-sum">هجوم من <b>${Fp.name}</b> (${sol(Fp.army)}) على <b>${Xp.name}</b> (${sol(Xp.army)}${Xp.wall ? ' وسور' : ''}). يخرج الجيش كلّه إلّا حارسًا.</div>
      <div class="ph-mates"><div class="ph-mate"><b>أمين الخزينة</b>اشترى جنديين</div><div class="ph-mate"><b>قائد الجيش</b>لم ينقل جنودًا بعد</div></div><div class="ph-go">اعتمد القرار</div></div>`;
    await ph.evaluate(h => DEV.hud(h), hud); await stp(2.2); await ph.evaluate(`(${settle})()`); await ph.screenshot({ path: path.join(OUT, 'd1-phone.png'), timeout: 240000 }); console.log('لقطة d1-phone', JSON.stringify({ from: Fp.name, to: Xp.name, targets: tg.length })); await ph.close();
  }
  console.log('hits', JSON.stringify(await p.evaluate(() => DEV.W.hits.length)), 'stats', JSON.stringify(await p.evaluate(() => ({ calls: DEV.W.kit.renderer.info.render.calls, tris: DEV.W.kit.renderer.info.render.triangles }))), 'errors', JSON.stringify(errs.slice(0, 5)));
  await b.close(); srv.close();
})();
