// الكتابة في «حرب الجيوش»: كل حرف يُرى بخط ثمانية، بأرقام عربية، وكشيدة بحدود مهارة ثمانية (القواعد في test/armies.type.js).
// 1) الشاشات الساكنة: البوابة، الدليل، لوحة المشرف قبل البدء (واختيار البينيات)، شاشة العرض قبل البدء، دخول الجوال.
// 2) بنك الأسئلة كله: يُرسم بالعائلات الثلاث ويُسأل المتصفح أيّ خط رسمه.
// 3) ما يكتبه الناس: اسم فيه رمز تعبيري لا يصل الشاشة.
// 4) مسابقة كاملة على شاشة العرض وأخرى بأربعة جوالات، وكل نص يمرّ يُفحص.
//   node test/armies.type.test.js [quick]     quick = بلا المسابقتين الكاملتين
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), { spawnSync } = require('child_process');
const TY = require('./armies.type'), ROOT = path.join(__dirname, '..'), OUT = process.env.OUT || path.join(ROOT, 'dist/type'), QUICK = process.argv[2] === 'quick';
let pass = 0, fail = 0; const ok = (c, m, more) => { if (c) pass++; else { fail++; console.log('  ✗ ' + m); (more || []).slice(0, 40).forEach(x => console.log('      ' + x)); } };
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const srv = http.createServer((q, s) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); fs.readFile(f, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); s.end(d); }); }).listen(0);
  const url = `http://localhost:${srv.address().port}/dist/juyush.html`, b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const ctx = await b.newContext({ viewport: { width: 1280, height: 800 } });
  const open = async (hash, sel, vp) => { const p = await ctx.newPage(); if (vp) await p.setViewportSize(vp); await p.goto(url + hash); await p.waitForSelector(sel); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(350); return p; };
  const see = async (p, where, file) => { const bad = await TY.audit(p, where); ok(!bad.length, `${where}: كتابتها سليمة (${p.__tyCount || 0} نصًّا)`, bad); if (file) { await p.screenshot({ path: path.join(OUT, file + '.png') }); await TY.snap(p, path.join(OUT, file + '.html')); } };

  // 1) الشاشات الساكنة
  const land = await open('', '.landing'); await see(land, 'البوابة', 'landing');
  const guide = await open('#guide', '.guide'); await see(guide, 'الدليل', 'guide');
  const host = await open('#host', '#start'); await see(host, 'المشرف: قبل البدء', 'host-setup');
  if (await host.$('#bsel')) { await host.click('#bsel'); await host.waitForTimeout(300); await see(host, 'المشرف: اختيار البينيات', 'host-binis'); const c = await host.$('.modal [data-close], .modal [data-ok]'); if (c) await c.click(); }
  const code = await host.evaluate(() => AHost.g.s.code);
  const disp = await open('#display-' + code, '.tapov', { width: 1600, height: 900 }); await see(disp, 'العرض: غطاء البدء', 'display-tap'); await disp.click('.tapov'); await disp.waitForSelector('.lob'); await disp.waitForTimeout(900); await see(disp, 'العرض: قبل البدء', 'display-lobby');
  const ph = await open('#join-' + code, '#pname', { width: 390, height: 844 }); await see(ph, 'الجوال: الدخول', 'phone-join');

  // 2) بنك الأسئلة كله بالعائلات الثلاث
  const bank = await host.evaluate(() => { const B = AHost.g.bank, raw = window.RAYAT_BANK, all = B.map(q => [q.q].concat(q.c, q.f || '').map(x => AU.E(x)).join(' ｜ ').replace(/ ｜ /g, ' | '));
    const box = document.createElement('div'); box.id = 'tybank'; box.style.cssText = 'position:fixed;inset:0;overflow:auto;background:#123;z-index:99999;padding:20px';
    box.innerHTML = [['TText', 500], ['TSans', 700], ['TDisplay', 900]].map(([f, w]) => `<p data-f="${f}" style="font-family:'${f}';font-weight:${w};font-size:14px;line-height:1.9">${all.join(' — ')}</p>`).join(''); document.body.appendChild(box);
    return { n: B.length, raw: raw.length, latin: all.filter(t => /[0-9%]/.test(t)).length, out: all.filter(t => AU.OUT.test(t.replace(/&\w+;/g, ''))).length, hon: all.filter(t => /ﷺ/.test(t)).length, split: all.filter(t => /صلى الله|رضي الله/.test(t)).length, sample: (all.find(t => /صلى/.test(t)) || '').slice(0, 90) }; });
  ok(bank.n > 800 && bank.raw - bank.n <= 6, `البنك: ${bank.n} سؤالًا من ${bank.raw} (المستبعد لرمز ليس في الخط ${bank.raw - bank.n})`);
  ok(bank.latin === 0, 'البنك: لا رقم لاتينيًّا بعد العرض', [bank.latin + ' سؤالًا']);
  ok(bank.out === 0 && bank.hon === 0, 'البنك: لا حرف خارج الخط ولا رمز ﷺ', [bank.out + ' / ' + bank.hon]);
  ok(bank.split === 0, 'البنك: ألفاظ التعظيم مربوطة فلا تنقسم على سطرين', [bank.sample]);
  await host.evaluate(() => document.fonts.ready); await host.waitForTimeout(400);
  const cdp = await ctx.newCDPSession(host); await cdp.send('DOM.enable'); await cdp.send('CSS.enable'); const root = (await cdp.send('DOM.getDocument', { depth: 0 })).root.nodeId;
  for (const f of ['TText', 'TSans', 'TDisplay']) { const { nodeId } = await cdp.send('DOM.querySelector', { nodeId: root, selector: `#tybank [data-f="${f}"]` }), fonts = (await cdp.send('CSS.getPlatformFontsForNode', { nodeId })).fonts;
    const other = fonts.filter(x => !/thmanyah/i.test((x.postScriptName || '') + x.familyName)); ok(fonts.length > 0 && !other.length, `البنك كله رُسم بخط ثمانية (${f}: ${fonts.reduce((a, x) => a + x.glyphCount, 0)} حرفًا)`, other.map(x => x.familyName + ' ' + x.glyphCount)); }
  await host.evaluate(() => document.getElementById('tybank').remove());

  // 3) ما يكتبه الناس
  await ph.fill('#pname', 'سالم 😀🔥 3'); await ph.waitForTimeout(150);
  ok(await ph.$eval('#pname', i => i.value) === 'سالم  3', 'الجوال: الرمز التعبيري لا يُكتب في خانة الاسم', [await ph.$eval('#pname', i => i.value)]);
  const nm = await host.evaluate(() => { AHost.g.join('ty-x', 'فهد 😀 7 ✓', 0); return AHost.g.s.players['ty-x'].name; });
  ok(nm === 'فهد ٧', 'المشرف: الاسم يُنظَّف مما ليس في الخط وأرقامه عربية', [nm]);
  await host.waitForTimeout(400); await see(host, 'المشرف: بعد دخول متسابق');
  const kx = await host.evaluate(() => ['انكشفت القرارات', 'القادة يقرّرون', 'سقطت عاصمة الروّاد', 'حرب الجيوش', 'باسم الله نبدأ', 'الشهر ٣', 'معركة الحائط'].map(t => [t, KX.kx(t, 'h1', 44), KX.kx(t, 'h1', 20)]));
  ok(kx.every(r => r[2] === r[0]), 'لا كشيدة تحت 24 بكسل', kx.filter(r => r[2] !== r[0]).map(r => r[2]));
  ok(/ـ/.test(kx[0][1]) && /ـ/.test(kx[3][1]) && kx[4][1].includes('الله') && !/ـ/.test(kx[4][1].split(' ')[1]) && !/ـ/.test(kx[5][1].split(' ')[1]), 'الكشيدة أصل في العنوان، ولا تقع على لفظ الجلالة ولا على رقم', kx.map(r => r[1]));
  await b.close(); srv.close();

  // 4) مسابقة كاملة على شاشة العرض، وأخرى بالجوالات
  if (!QUICK) { const runIt = (file, args, env) => { const r = spawnSync('node', [path.join(__dirname, file), ...args], { env: Object.assign({}, process.env, env, { TYPE: '1' }), encoding: 'utf8', maxBuffer: 1 << 26, timeout: 900000 }), out = (r.stdout || '') + (r.stderr || ''), m = out.match(/عيوب الكتابة: (\d+) \(نصوص فُحصت: (\d+)\)/); return { code: r.status, n: m ? +m[1] : -1, seen: m ? +m[2] : 0, lines: out.split('\n').filter(l => /^\s+(خ|ك)\d/.test(l)), tail: out.split('\n').filter(l => !/agent-proxy|ws_closed/.test(l)).slice(-8) }; };
    const d = runIt('armies.live.js', ['46'], { OUT: path.join(OUT, 'display'), SIZE: '1600x900', SHOTS: '1', TOTAL: '40', WD: '1', BINI: '6', TIE: '9' });
    ok(d.n === 0 && d.seen > 500 && d.code === 0, `شاشة العرض ولوحة المشرف في مسابقة كاملة: ${d.seen} نصًّا بلا عيب`, d.lines.length ? d.lines : d.tail);
    const f = runIt('armies.phone.live.js', [], { OUT: path.join(OUT, 'phone') });
    ok(f.n === 0 && f.seen > 300 && f.code === 0, `الجوالات الأربعة في مسابقة كاملة: ${f.seen} نصًّا بلا عيب`, f.lines.length ? f.lines : f.tail); }
  console.log(`كتابة حرب الجيوش: ${pass} نجح، ${fail} فشل`); process.exit(fail ? 1 : 0);
})().catch(e => { console.error('تعطّل الاختبار:', e.message); process.exit(1); });
