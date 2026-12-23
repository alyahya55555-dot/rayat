// فحص آلي لنموذج شكل «حرب الجيوش»: على خرائط من 2 إلى 6 فرق، وكل أرض بأقصى جيشها،
// لا جندي فوق جندي، ولا جندي أو خيمة فوق بيت أو شجرة أو خارج أرضه، وكل جندي له مكان يُرى.
const { chromium } = require('../testenv/pw.js'); const http = require('http'), fs = require('fs'), path = require('path');
const { midGame } = require('../app/dev-armies-state.js'), A = require('../game/armies.js'); const ROOT = path.join(__dirname, '..'), PORT = 8291;
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.woff2': 'font/woff2', '.otf': 'font/otf' };
const srv = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); r.end(d); }); }).listen(PORT);
let ok = 0, bad = 0; const t = (c, m) => { if (c) ok++; else { bad++; console.log('  ✗', m); } };
(async () => { const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), errs = [];
  for (const [n, ms] of [[2, 3], [3, 5], [4, 7], [5, 9], [6, 11], [4, 21]]) { const p = await b.newPage({ viewport: { width: 960, height: 540 } }); p.on('pageerror', e => errs.push(e.message));
    await p.goto(`http://localhost:${PORT}/app/dev-armies.html`); await p.waitForFunction(() => window.DEV);
    const g = midGame({ n, mapSeed: ms, month: 2, rounds: 3 }), S = g.S; S.regions.forEach(r => { r.army = A.capOf(S, r.id); }); // كل أرض بأقصى ما تسع
    const st = { round: S.round, month: S.month, regions: S.regions.map(r => ({ id: r.id, name: r.name, type: r.type, owner: r.owner, army: r.army, wall: r.wall, cat: r.cat, landmark: r.landmark })), teams: S.teams.map(T => ({ id: T.id, cap: T.cap, gold: T.gold })) };
    await p.evaluate(a => DEV.load(a), { n, mapSeed: ms, teams: g.teams, state: st, sky: 'friction' }); await p.evaluate(() => { for (let i = 0; i < 30; i++) DEV.W.step(1 / 30, false); });
    const res = await p.evaluate(st => { const W = DEV.W, k = W.kit, AW = DEV.A, out = { short: [], solSol: [], solObst: [], solOut: [], tentObst: [], tentSol: [], tentTent: [], shown: AW.shown, badges: 0, fortObst: [], solEdge: [] }, all = [], tents = [], FT = AW.FORT;
      st.regions.forEach(r => { const C = AW.campOf(r.id), need = r.army; if (C.slots.length < need) out.short.push([r.name, C.slots.length, need]);
        if (!C.big) { const ro = FT.rx + FT.tw; [...k.OBST.filter(o => !o.soft && o.k !== 'ساحة' && o.k !== 'طريق'), ...k.TREES.filter(o => o.s > .3)].forEach(o => { const d = Math.hypot(o.x - C.c[0], o.z - C.c[1]); if (d - o.r < ro - .01 && d + o.r > FT.rx - FT.tw) out.fortObst.push(r.name + ':' + (o.k || 'شجرة')); }); }
        if (C.grid) AW.pick(r.id, need).forEach(s => { if ([[.1, 0], [-.1, 0], [0, .1], [0, -.1]].some(d => W.regionAtW(s[0] + d[0], s[1] + d[1]) !== r.id)) out.solEdge.push(r.name); });
        AW.pick(r.id, need).forEach(s => { all.push([s[0], s[1], r.id, r.name]); if (W.regionAtW(s[0], s[1]) !== r.id) out.solOut.push(r.name); if (k.hitObst(s[0], s[1], .03)) out.solObst.push(r.name); });
        C.tents.slice(0, Math.min(C.tents.length, Math.ceil(need / 6))).forEach(q => { tents.push([q[0], q[1], r.name]); if (k.OBST.some(o => !o.soft && o.k !== 'ساحة' && Math.hypot(o.x - q[0], o.z - q[1]) < o.r + .06)) out.tentObst.push(r.name); }); });
      for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) if (Math.hypot(all[i][0] - all[j][0], all[i][1] - all[j][1]) < .05) out.solSol.push(all[i][3] + '/' + all[j][3]);
      tents.forEach(q => { if (all.some(s => Math.hypot(s[0] - q[0], s[1] - q[1]) < .1)) out.tentSol.push(q[2]); }); for (let i = 0; i < tents.length; i++) for (let j = i + 1; j < tents.length; j++) if (Math.hypot(tents[i][0] - tents[j][0], tents[i][1] - tents[j][1]) < .2) out.tentTent.push(tents[i][2] + '/' + tents[j][2]);
      const R = AW.badgeRects(); out.badges = R.length; out.badgeOver = 0; for (let i = 0; i < R.length; i++) for (let j = i + 1; j < R.length; j++) { const a = R[i], c = R[j], ax = (a.x0 + a.x1) / 2, ay = (a.y0 + a.y1) / 2, cx = (c.x0 + c.x1) / 2, cy = (c.y0 + c.y1) / 2; if (Math.hypot(ax - cx, ay - cy) < ((a.x1 - a.x0) + (c.x1 - c.x0)) / 2 * .9) out.badgeOver++; } return out; }, st);
    const tot = S.regions.reduce((s, r) => s + r.army, 0), tag = `${n} فرق (خريطة ${ms})`;
    t(res.short.length === 0, `${tag}: أراضٍ لا تسع جيشها ${JSON.stringify(res.short.slice(0, 4))}`); t(res.shown.figs === tot, `${tag}: المعروض ${res.shown.figs} والجنود ${tot}`);
    t(res.solSol.length === 0, `${tag}: جندي فوق جندي ${res.solSol.length} ${res.solSol.slice(0, 3)}`); t(res.solObst.length === 0, `${tag}: جندي فوق بيت أو شجرة ${res.solObst.length} ${[...new Set(res.solObst)].slice(0, 4)}`);
    t(res.solOut.length === 0, `${tag}: جندي خارج أرضه ${res.solOut.length} ${[...new Set(res.solOut)].slice(0, 4)}`); t(res.tentObst.length === 0, `${tag}: خيمة فوق مجسّم ${res.tentObst.length} ${res.tentObst.slice(0, 4)}`);
    t(res.tentSol.length === 0, `${tag}: خيمة فوق جندي ${res.tentSol.length} ${res.tentSol.slice(0, 4)}`); t(res.tentTent.length === 0, `${tag}: خيمة فوق خيمة ${res.tentTent.length} ${res.tentTent.slice(0, 3)}`); t(res.badgeOver === 0, `${tag}: أرقام متراكبة على الشاشة ${res.badgeOver}`);
    t(res.fortObst.length === 0, `${tag}: بيت أو شجرة في جدار السور ${res.fortObst.length} ${[...new Set(res.fortObst)].slice(0, 5)}`); t(res.solEdge.length === 0, `${tag}: صف على حد الأرض ${[...new Set(res.solEdge)].slice(0, 5)}`);
    console.log(tag, '| جنود', tot, '| خيام', res.shown.tents, '| أرقام', res.badges); await p.close(); }
  t(errs.length === 0, 'أخطاء الصفحة ' + errs.slice(0, 3)); console.log(`شكل حرب الجيوش: ${ok} نجح، ${bad} فشل`); await b.close(); srv.close(); process.exit(bad ? 1 : 0); })();
