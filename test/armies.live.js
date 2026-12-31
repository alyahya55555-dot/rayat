// مسابقة تجريبية في متصفح حقيقي بساعة افتراضية: لوحة المشرف + «اعرض الخريطة هنا» + متسابقون تجريبيون.
// المشاهد تجري بمنطقها كله (الجيوش والكاميرا والتوقيت) بلا رسم، ويُرسم إطار واحد عند كل صورة، فتمضي المسابقة أسرع من وقتها.
//   node test/armies.live.js [دقائق افتراضية=6]    OUT=مجلد  SIZE=1600x900  TOTAL=40  TEAMS=4  SHOTS=2  DPR=1  UNTIL=crown
//   TYPE=1 يفحص كتابة كل شاشة تمرّ (خط ثمانية، الأرقام، الكشيدة) ويحفظ نسخة ساكنة بجانب كل صورة · WD=1 القادة يسحبون ويتنازلون حين يجوز · BINI=أسبوع يطلب بينيًّا من أزرار المشرف · TIE=أسبوع ينهي المسابقة عنده ليُرى التعادل والفاصلة · SEED=رقم خريطة أخرى
//   CO=أسبوع من ذلك الأسبوع يهاجم فريقان الأرض نفسها متى أمكن (الفتح بجيش غير المعروض) · END=أرقام مواضع صور ختام المعركة · FAR=1 لا معركة مقرَّبة: يُفحص أن وقت المشهد يكفي ختام المعارك البعيدة (يُقرأ منه عدد مشاهد answer المتأخرة فقط؛ مشاهد march تتأخر فيه بحكم التجربة نفسها)
// يفشل إن ظهر خطأ في الصفحة، أو علق مشهد حتى انتهى مؤقته، أو اختلفت خريطة شاشة العرض عن حالة المشرف بين المشاهد.
// ومع كل مشهد متأخر سطر زمني لما سبقه، وفي الختام أطول مشاهد الجواب نسبةً إلى وقتها عند المشرف.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), OUT = process.env.OUT || path.join(ROOT, 'dist/live'), MINS = +process.argv[2] || 6, [VW, VH] = (process.env.SIZE || '1600x900').split('x').map(Number), SHOTS = process.env.SHOTS == null ? 2 : +process.env.SHOTS, UNTIL = process.env.UNTIL || '';
const TY = process.env.TYPE ? require('./armies.type') : null, tyBad = [];
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css' };
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const srv = http.createServer((q, s) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); fs.readFile(f, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); s.end(d); }); }).listen(0);
  const port = srv.address().port, b = await chromium.launch(Object.assign({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }, /^https:/.test(process.env.URL || '') && process.env.HTTPS_PROXY ? { proxy: { server: process.env.HTTPS_PROXY } } : {})), p = await b.newPage({ viewport: { width: VW, height: VH }, deviceScaleFactor: +process.env.DPR || 1 }), errs = [];
  p.on('pageerror', e => { errs.push('PAGE ' + e.message + '\n' + (e.stack || '').split('\n').slice(0, 4).join('\n')); }); p.on('console', m => { if (m.type() === 'error' && !/WebSocket|ERR_CONNECTION|Failed to load resource/.test(m.text())) errs.push('CONSOLE ' + m.text()); });
  await p.addInitScript(() => { window.JUYUSH_CAPTURE = true; });
  await p.clock.install({ time: new Date('2026-12-23T16:00:00') });
  await p.goto((process.env.URL || `http://localhost:${port}/dist/juyush.html`) + '#host'); /* URL=… لتجربة صفحة منشورة أو نسخة الرابط الثابت */ await p.waitForSelector('#start'); await p.clock.pauseAt(new Date('2026-12-23T16:00:05'));
  const run = ms => p.clock.runFor(ms);
  if (process.env.TEAMS) { await p.click(`[data-set="n"][data-v="${process.env.TEAMS}"]`); await run(100); }
  if (process.env.TOTAL) { await p.click(`[data-set="total"][data-v="${process.env.TOTAL}"]`); await run(100); }
  if (process.env.SEED) { for (let i = 0; i < +process.env.SEED; i++) { await p.click('#reseed'); await run(80); } }
  const ty = async (where, file) => { if (!TY) return; (await TY.audit(p, where)).forEach(x => { if (!tyBad.includes(x)) tyBad.push(x); }); if (file) await TY.snap(p, path.join(OUT, file.replace('.png', '.html'))); };
  await p.click('#bots'); await run(300);
  /* PER=عدد: يكمل كل فريق إلى هذا العدد من المتسابقين التجريبيين (25 = مئة لاعب في أربع فرق) ليُرى الازدحام والتحمّل */
  if (process.env.PER) { await p.evaluate(per => { const g = AHost.g; g.s.teams.forEach((t, i) => { for (let k = 3; k < per; k++) g.join('bot-' + i + '-' + k, 'تجريبي ' + AU.N(100 + i * per + k), i); }); }, +process.env.PER); await run(300); }
  await p.screenshot({ path: path.join(OUT, '00-lobby.png') }); await ty('المشرف: الانتظار', '00-lobby.png');
  await p.click('#start'); await run(200); await p.click('#maphere'); await run(600);
  // العالم بلا حلقة رسم: يتقدم بخطوات ثابتة من الساعة الافتراضية
  await p.evaluate(() => { const W = ADisplay.W; W.stop(); W.start = () => { }; window.__stepper = setInterval(() => { W.step(1 / 30, false); }, 33); window.__late = []; window.__bad = [];
    const g = AHost.g, tk = g.tick.bind(g), ak = g.sceneAck.bind(g), acked = {};
    g.sceneAck = key => { if (key === g.ackKey()) acked[key] = 1; return ak(key); };
    g.tick = () => { const s = g.s, key = g.ackKey();
      /* مشهد لم تؤكّد شاشة العرض انتهاءه قبل مؤقته = علق */ if (key && s.deadline && !s.paused && g.left() <= 0 && !acked[key]) { const tag = key + ' w' + g.S.week + ' (' + (ADisplay.sub || '') + ')'; if (!window.__late.includes(tag)) { window.__late.push(tag); window.__lateLog.push(tag + ' :: ' + window.__tl.slice(-14).join(' | ')); } } return tk(); };
    /* سجلّ زمني قصير (بالثواني) لما قبل كل مشهد متأخر: متى ضُبط المؤقت وبكم، ومتى دخلت شاشة العرض المشهد ومتى خرجت */ window.__tl = []; window.__lateLog = []; const T0 = Date.now(), now = () => ((Date.now() - T0) / 1000).toFixed(1), st0 = g.sceneTimer.bind(g), en = ADisplay.enter.bind(ADisplay);
    g.sceneTimer = sec => { const r = st0(sec); window.__tl.push(now() + ' مؤقت ' + g.s.stage + ':' + g.ackKey() + '=' + (+sec).toFixed(1) + (g.s.res ? ' معارك ' + g.s.res.battles.map(x => x.id + (g.s.close.includes(x.id) ? '*' : '') + (x.out ? '!' + (x.out.t || '') : '')).join(',') : '')); return r; };
    ADisplay.enter = async (P, key) => { window.__tl.push(now() + ' دخول ' + P.stage + ':' + key); const r = await en(P, key); window.__tl.push(now() + ' خروج ' + P.stage + ':' + key); return r; }; });
  /* FAR=1: لا معركة تُعرض مقرَّبة (كلها تُحسم على الخريطة كاملة)، ليُفحص أن وقت المشهد يكفي ختام المعارك البعيدة */
  if (process.env.FAR) await p.evaluate(() => { Object.defineProperty(AHost.g.s, 'close', { get: () => [], set: () => { }, enumerable: true, configurable: true }); });
  /* CO=أسبوع: من ذلك الأسبوع يهاجم فريقان الأرض نفسها متى أمكن، ليُرى الفتح بجيش غير المعروض (تبديل الجيش والبطاقة) */
  if (process.env.CO) await p.evaluate(co => { const bp = ArmiesGame.botPlan, A = RayatArmies; window.__swaps = 0;
    ArmiesGame.botPlan = function (S, t, rnd) { const P = bp(S, t, rnd); if (S.week < co) return P; const none = { act: { k: 'charge' }, buys: [], moves: [] }, byTo = {}; S.teams.forEach(T => A.options(S, T.id, none).attack.forEach(a => { const m = byTo[a.to] = byTo[a.to] || {}; if (!m[T.id]) m[T.id] = a; })); const to = Object.keys(byTo).map(Number).filter(x => Object.keys(byTo[x]).length >= 2).sort((a, b) => a - b)[0]; if (to == null || !byTo[to][t]) return P; const a = byTo[to][t]; return { act: { k: 'attack', from: a.from, to, sea: !!a.sea }, buys: P.buys, moves: [] }; };
    const eb = ADisplay.endBattle.bind(ADisplay); ADisplay.endBattle = (B, o, ...r) => { const sw = o.out && o.out.t === 'conquer' && o.kind !== 'field' && o.out.team !== B.shown; if (sw) { window.__swaps++; window.__swapOn = true; } return eb(B, o, ...r).finally(() => { if (sw) window.__swapOn = false; }); }; }, +process.env.CO);
  let last = '', n = 0, due = [], steps = 0, biniDone = 0, biniAt = 0, tieDone = 0; const seen = {}, t0 = Date.now(), stages = {};
  const shot = async name => { await p.evaluate(() => { ADisplay.W.step(0, true); }); await p.screenshot({ path: path.join(OUT, name) }); await ty('العرض: ' + name.replace(/^\d+-|-w\d+\.png$/g, ''), name); };
  /* بين المشاهد: خريطة العرض = حالة المشرف (المالك والعدد والسور لكل أرض) */
  const check = () => p.evaluate(() => { const D = ADisplay, g = AHost.g, S = g.S, st = g.s.stage; if (!D.A || !S || D.running || !['decide', 'question', 'bini', 'tie'].includes(st) || D.wantKey !== D.keyOf(D.P) || D.P.stage !== st) return null; if (st === 'bini' && g.s.bini && g.s.bini.winner != null && (D.biniBusy || D.biniWon !== D.wantKey)) return null; const V = D.A.state, bad = []; if (!V) return ['لا حالة']; const hid = D.A.openHide();
    S.regions.forEach((r, i) => { const v = V.regions[i]; if ((v.owner == null ? null : v.owner) !== r.owner || v.army !== r.army || !!v.wall !== !!r.wall) bad.push(`${st} w${S.week} ${r.name}: العرض ${v.owner}/${v.army}/${+!!v.wall} والمشرف ${r.owner}/${r.army}/${+!!r.wall}`); });
    /* في كل معركة مفتوحة: الواقفون في المشهد = الرقم المكتوب، لا جندي زائد ولا ناقص */ D.A.open.forEach(B => { const up = L => L.filter(u => u.visible && !u.userData.dead && !u.userData.fled).length, ua = up(B.units), ud = up(B.defs); if (ua !== Math.max(0, B.nA) || ud !== Math.max(0, B.nD)) bad.push(`${st} w${S.week} معركة ${S.regions[B.spec.to].name}: واقفون ${ua}/${ud} والرقم ${B.nA}/${B.nD}`); });
    const want = S.round ? S.round.battles.filter(B => !B.done).length : 0; if (D.A.open.length !== want) bad.push(`${st} w${S.week}: معارك مفتوحة في العرض ${D.A.open.length} وعند المشرف ${want}`); return bad; });
  const bad = [];
  while (steps * 100 < MINS * 60000) {
    await run(100); steps++;
    const k = await p.evaluate(() => { const D = ADisplay, P = D.P, B = D.info && D.info.B, sp = B && B.spec, S = AHost.g.S; let tag = ''; if (sp && /^(march|battle|end)/.test(D.sub || '')) { const r = S.regions[sp.to]; tag = (sp.sea ? 'sea' : sp.field ? 'field' : '') + (sp.wall ? 'wall' : '') + (r && r.type === 'castle' ? 'castle' : r && r.type === 'capital' ? 'cap' : ''); } if (window.__swapOn && /^end/.test(D.sub || '')) tag += 'swap'; if (P && P.stage === 'bini' && P.bini) tag = P.bini.winner != null ? 'won' : P.bini.running ? 'run' : 'card'; if (P && P.stage === 'tie' && P.tie) tag = P.tie.res ? 'res' : P.tie.buzz ? 'buzz' : 'open'; return P ? [P.stage, D.sub || '', P.week || 0, P.month || 0, tag].join('|') : ''; });
    const [st, sub, , , tag] = k.split('|'), key = st + '|' + sub.replace(/:\d+/, '') + (tag ? '|' + tag : '');
    if (process.env.WD && st === 'answer') await p.evaluate(() => { const g = AHost.g, s = g.s; s.teams.forEach((T, t) => { if (s.wd[t]) return; const can = g.canWd(t), lead = s.roles[t] && s.roles[t].lead; if (!lead) return; window.__wd = window.__wd || { w: 0, c: 0 }; if (can.c && window.__wd.c < 2) { g.wd(lead, 'c'); if (s.wd[t]) window.__wd.c++; } else if (can.w && window.__wd.w < 3 && g.S.round.q >= 1) { g.wd(lead, 'w'); if (s.wd[t]) window.__wd.w++; } }); });
    if (process.env.BINI && !biniDone && st === 'decide' && +k.split('|')[2] >= +process.env.BINI) { biniDone = 1; await p.evaluate(() => { AHost.showMap(false); }); await run(200); await p.screenshot({ path: path.join(OUT, 'host-run.png') }); await ty('المشرف: أثناء المسابقة', 'host-run.png'); await p.evaluate(() => { document.querySelector('#bpick').click(); }); await run(200); await p.evaluate(() => { const m = document.querySelector('[data-bm="3"]'); if (m) m.click(); }); await run(100); await p.screenshot({ path: path.join(OUT, 'host-bini-pick.png') }); await ty('المشرف: اختيار بيني', 'host-bini-pick.png'); await p.evaluate(() => { document.querySelector('[data-bini]').click(); }); await run(200); await p.screenshot({ path: path.join(OUT, 'host-bini-asked.png') }); await ty('المشرف: بيني مطلوب', 'host-bini-asked.png'); await p.evaluate(() => { AHost.showMap(true); }); }
    if (st === 'bini' && biniDone === 1 && tag === 'card' && steps - (biniAt || (biniAt = steps)) > 60) { biniDone = 2; await p.evaluate(() => { AHost.showMap(false); }); await run(200); await p.screenshot({ path: path.join(OUT, 'host-bini.png') }); await ty('المشرف: البيني', 'host-bini.png'); await p.evaluate(() => { AHost.showMap(true); const b = document.querySelector('[data-bt]'); if (b) b.click(); }); }
    if (st === 'bini' && biniDone === 2 && tag === 'run' && steps - biniAt > 140) { biniDone = 3; await p.evaluate(() => { const b = document.querySelector('[data-bw="1"]') || document.querySelector('[data-bw]'); if (b) b.click(); }); }
    if (process.env.TIE && !tieDone && st === 'decide' && +k.split('|')[2] >= +process.env.TIE) { tieDone = 1; await p.evaluate(() => { const g = AHost.g, S = g.S; g.endAfterRound(); /* صدارة متعادلة قسرًا بين الأول والثاني، ليُرى مشهد الفاصلة */ const A = RayatArmies; A.finish = S2 => { const rk = A.ranking(S2), tied = [rk[0].team, rk[1].team]; S2.tie = { teams: tied, pts: {} }; return { tie: tied }; }; }); }
    if (key !== last) { last = key; stages[st] = (stages[st] || 0) + 1; seen[key] = (seen[key] || 0) + 1; due = seen[key] <= SHOTS ? (st === 'reveal' ? [26, 75] : st === 'march' ? [34, 62] : sub.startsWith('battle') ? [22] : sub.startsWith('end') ? (process.env.END ? process.env.END.split(',').map(Number) : [16, 34]) : st === 'month' ? [45] : st === 'crown' ? [30] : st === 'retreat' ? [12, 30] : st === 'bini' ? [20] : st === 'tie' ? [18] : [14]).map(d => ({ at: steps + d, key, k })) : []; }
    for (const d of due.filter(d => d.at === steps && d.key === last)) { const name = String(++n).padStart(3, '0') + '-' + d.key.replace(/[|:]/g, '_').replace(/_+/g, '_') + '-w' + k.split('|')[2] + '.png'; await shot(name); console.log(`${(steps / 10).toFixed(0)}ث`, k, name); }
    if (TY && steps % 4 === 0) await ty('العرض: ' + key);
    if (steps % 5 === 0) { const c = await check(); if (c && c.length) { c.forEach(x => { if (!bad.includes(x)) bad.push(x); }); } }
    if (UNTIL && st === UNTIL && !due.some(d => d.at >= steps)) break;
    if (st === 'crown' && sub === 'rank' && !due.some(d => d.at >= steps)) break;
  }
  /* أطول مشاهد الجواب نسبةً إلى وقتها الاسمي: تبيّن هل الوقت المحسوب عند المشرف يطابق طول المشهد فعلًا */
  const ratio = await p.evaluate(() => { const T = {}, out = []; window.__tl.forEach(x => { let m = /^([\d.]+) مؤقت answer:answer:(\d+)=([\d.]+) معارك (.*)$/.exec(x); if (m) { T[m[2]] = { t: +m[1], d: +m[3], b: m[4] }; return; } m = /^([\d.]+) خروج answer:answer:(\d+):/.exec(x); if (m && T[m[2]] && !T[m[2]].e) { T[m[2]].e = +m[1]; out.push([+((+m[1] - T[m[2]].t) / T[m[2]].d).toFixed(2), +(+m[1] - T[m[2]].t).toFixed(1), T[m[2]].d, T[m[2]].b]); } }); out.sort((a, b) => b[0] - a[0]); return { n: out.length, top: out.slice(0, 4) }; });
  console.log('مشاهد الجواب:', ratio.n, '— أطولها نسبةً إلى وقتها [النسبة، الطول، الوقت الاسمي، المعارك]:', JSON.stringify(ratio.top));
  const fin = await p.evaluate(() => ({ lateLog: window.__lateLog, stage: AHost.g.s.stage, week: AHost.g.S.week, month: AHost.g.S.month, late: window.__late, log: AHost.g.s.log.slice(-5).map(x => x.text), open: ADisplay.A ? ADisplay.A.open.length : -1, rank: AHost.g.s.stage === 'crown' ? AHost.g.pub().rank.map(r => r.name + ' ' + r.score) : null }));
  const late = [...new Set(fin.late)];
  console.log(JSON.stringify({ stage: fin.stage, week: fin.week, month: fin.month, open: fin.open, rank: fin.rank, log: fin.log }));
  console.log(`مضى ${(steps / 600).toFixed(1)} دقيقة افتراضية في ${((Date.now() - t0) / 1000).toFixed(0)} ثانية — المراحل:`, JSON.stringify(stages));
  console.log('أخطاء الصفحة:', errs.length); errs.slice(0, 10).forEach(e => console.log('  ' + e));
  if (process.env.CO) console.log('فتح بجيش غير المعروض (تبديل):', await p.evaluate(() => window.__swaps));
  console.log('مشاهد علقت حتى انتهى مؤقتها:', late.length); late.slice(0, 12).forEach(e => console.log('  ' + e)); (fin.lateLog || []).slice(0, 6).forEach(e => console.log('    ↳ ' + e));
  console.log('اختلاف بين العرض والمشرف:', bad.length); bad.slice(0, 12).forEach(e => console.log('  ' + e));
  if (TY) { console.log('عيوب الكتابة:', tyBad.length, `(نصوص فُحصت: ${p.__tyCount || 0})`); tyBad.slice(0, 60).forEach(e => console.log('  ' + e)); }
  await b.close(); srv.close(); process.exit(errs.length || late.length || bad.length || tyBad.length ? 1 : 0);
})();
