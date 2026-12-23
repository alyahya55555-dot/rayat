// مسابقة تجريبية في متصفح حقيقي بساعة افتراضية: لوحة المشرف + «اعرض الخريطة هنا» + متسابقون تجريبيون.
// المشاهد تجري بمنطقها كله (الجيوش والكاميرا والتوقيت) بلا رسم، ويُرسم إطار واحد عند كل صورة، فتمضي المسابقة أسرع من وقتها.
//   node test/armies.live.js [دقائق افتراضية=6]    OUT=مجلد  SIZE=1600x900  TOTAL=40  TEAMS=4  SHOTS=2  DPR=1  UNTIL=crown
// يفشل إن ظهر خطأ في الصفحة، أو علق مشهد حتى انتهى مؤقته، أو اختلفت خريطة شاشة العرض عن حالة المشرف بين المشاهد.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), OUT = process.env.OUT || path.join(ROOT, 'dist/live'), MINS = +process.argv[2] || 6, [VW, VH] = (process.env.SIZE || '1600x900').split('x').map(Number), SHOTS = process.env.SHOTS == null ? 2 : +process.env.SHOTS, UNTIL = process.env.UNTIL || '';
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css' };
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const srv = http.createServer((q, s) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); fs.readFile(f, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); s.end(d); }); }).listen(0);
  const port = srv.address().port, b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: VW, height: VH }, deviceScaleFactor: +process.env.DPR || 1 }), errs = [];
  p.on('pageerror', e => { errs.push('PAGE ' + e.message + '\n' + (e.stack || '').split('\n').slice(0, 4).join('\n')); }); p.on('console', m => { if (m.type() === 'error' && !/WebSocket|ERR_CONNECTION|Failed to load resource/.test(m.text())) errs.push('CONSOLE ' + m.text()); });
  await p.addInitScript(() => { window.JUYUSH_CAPTURE = true; });
  await p.clock.install({ time: new Date('2026-12-23T16:00:00') });
  await p.goto(`http://localhost:${port}/dist/juyush.html#host`); await p.waitForSelector('#start'); await p.clock.pauseAt(new Date('2026-12-23T16:00:05'));
  const run = ms => p.clock.runFor(ms);
  if (process.env.TEAMS) { await p.click(`[data-set="n"][data-v="${process.env.TEAMS}"]`); await run(100); }
  if (process.env.TOTAL) { await p.click(`[data-set="total"][data-v="${process.env.TOTAL}"]`); await run(100); }
  await p.click('#bots'); await run(300); await p.screenshot({ path: path.join(OUT, '00-lobby.png') });
  await p.click('#start'); await run(200); await p.click('#maphere'); await run(600);
  // العالم بلا حلقة رسم: يتقدم بخطوات ثابتة من الساعة الافتراضية
  await p.evaluate(() => { const W = ADisplay.W; W.stop(); W.start = () => { }; window.__stepper = setInterval(() => { W.step(1 / 30, false); }, 33); window.__late = []; window.__bad = [];
    const g = AHost.g, tk = g.tick.bind(g), ak = g.sceneAck.bind(g), acked = {};
    g.sceneAck = key => { if (key === g.ackKey()) acked[key] = 1; return ak(key); };
    g.tick = () => { const s = g.s, key = g.ackKey();
      /* مشهد لم تؤكّد شاشة العرض انتهاءه قبل مؤقته = علق */ if (key && s.deadline && !s.paused && g.left() <= 0 && !acked[key]) window.__late.push(key + ' w' + g.S.week + ' (' + (ADisplay.sub || '') + ')'); return tk(); }; });
  let last = '', n = 0, due = [], steps = 0; const seen = {}, t0 = Date.now(), stages = {};
  const shot = async name => { await p.evaluate(() => { ADisplay.W.step(0, true); }); await p.screenshot({ path: path.join(OUT, name) }); };
  /* بين المشاهد: خريطة العرض = حالة المشرف (المالك والعدد والسور لكل أرض) */
  const check = () => p.evaluate(() => { const D = ADisplay, g = AHost.g, S = g.S, st = g.s.stage; if (!D.A || !S || D.running || !['decide', 'question', 'bini', 'tie'].includes(st) || D.wantKey !== D.keyOf(D.P) || D.P.stage !== st) return null; const V = D.A.state, bad = []; if (!V) return ['لا حالة']; const hid = D.A.openHide();
    S.regions.forEach((r, i) => { const v = V.regions[i]; if ((v.owner == null ? null : v.owner) !== r.owner || v.army !== r.army || !!v.wall !== !!r.wall) bad.push(`${st} w${S.week} ${r.name}: العرض ${v.owner}/${v.army}/${+!!v.wall} والمشرف ${r.owner}/${r.army}/${+!!r.wall}`); });
    const want = S.round ? S.round.battles.filter(B => !B.done).length : 0; if (D.A.open.length !== want) bad.push(`${st} w${S.week}: معارك مفتوحة في العرض ${D.A.open.length} وعند المشرف ${want}`); return bad; });
  const bad = [];
  while (steps * 100 < MINS * 60000) {
    await run(100); steps++;
    const k = await p.evaluate(() => { const D = ADisplay, P = D.P; return P ? [P.stage, D.sub || '', P.week || 0, P.month || 0].join('|') : ''; });
    const [st, sub] = k.split('|'), key = st + '|' + sub.replace(/:\d+/, '');
    if (key !== last) { last = key; stages[st] = (stages[st] || 0) + 1; seen[key] = (seen[key] || 0) + 1; due = seen[key] <= SHOTS ? (st === 'reveal' ? [26, 75] : st === 'march' ? [34, 62] : sub.startsWith('battle') ? [22] : sub.startsWith('end') ? [16, 34] : st === 'month' ? [45] : st === 'crown' ? [30] : [14]).map(d => ({ at: steps + d, key, k })) : []; }
    for (const d of due.filter(d => d.at === steps && d.key === last)) { const name = String(++n).padStart(3, '0') + '-' + d.key.replace(/[|:]/g, '_') + '-w' + k.split('|')[2] + '.png'; await shot(name); console.log(`${(steps / 10).toFixed(0)}ث`, k, name); }
    if (steps % 5 === 0) { const c = await check(); if (c && c.length) { c.forEach(x => { if (!bad.includes(x)) bad.push(x); }); } }
    if (UNTIL && st === UNTIL && !due.some(d => d.at >= steps)) break;
    if (st === 'crown' && sub === 'rank' && !due.some(d => d.at >= steps)) break;
  }
  const fin = await p.evaluate(() => ({ stage: AHost.g.s.stage, week: AHost.g.S.week, month: AHost.g.S.month, late: window.__late, log: AHost.g.s.log.slice(-5).map(x => x.text), open: ADisplay.A ? ADisplay.A.open.length : -1, rank: AHost.g.s.stage === 'crown' ? AHost.g.pub().rank.map(r => r.name + ' ' + r.score) : null }));
  const late = [...new Set(fin.late)];
  console.log(JSON.stringify({ stage: fin.stage, week: fin.week, month: fin.month, open: fin.open, rank: fin.rank, log: fin.log }));
  console.log(`مضى ${(steps / 600).toFixed(1)} دقيقة افتراضية في ${((Date.now() - t0) / 1000).toFixed(0)} ثانية — المراحل:`, JSON.stringify(stages));
  console.log('أخطاء الصفحة:', errs.length); errs.slice(0, 10).forEach(e => console.log('  ' + e));
  console.log('مشاهد علقت حتى انتهى مؤقتها:', late.length); late.slice(0, 12).forEach(e => console.log('  ' + e));
  console.log('اختلاف بين العرض والمشرف:', bad.length); bad.slice(0, 12).forEach(e => console.log('  ' + e));
  await b.close(); srv.close(); process.exit(errs.length || late.length || bad.length ? 1 : 0);
})();
