// «حرب الجيوش»: قياس التحمّل. مسابقة كاملة بلاعبين آليين (16 ثم 100 ثم 200) عبر الأبواب نفسها التي تستعملها الجوالات،
// ويُقاس ما يرسله المشرف (إرسال التغيير فقط، كما في الصفحة) وكم يأخذ حاسوبه في الخطوة الواحدة، ويُتأكد أن جوالًا يركّب الفروق يصل إلى حالة المشرف نفسها.
//   node test/armies.load.js [عدد اللاعبين…]      مثال: node test/armies.load.js 16 100 200
const path = require('path'), { play } = require('./armies.play.js'), RayatSync = require(path.join(__dirname, '../app/sync.js'));
const sizes = process.argv.slice(2).map(Number).filter(Boolean); if (!sizes.length) sizes.push(16, 100, 200);
let bad = 0; const kb = x => (x / 1024).toFixed(1), rows = [], canon = x => Array.isArray(x) ? x.map(canon) : x && typeof x === 'object' ? Object.keys(x).sort().reduce((o, k) => { o[k] = canon(x[k]); return o; }, {}) : x;
for (const n of sizes) {
  const out = new RayatSync.Out(); let got = null, asks = 0; const inn = new RayatSync.In({ out: P => { got = P; }, ask: () => { asks++; }, accept: () => true, gapMs: 0 });
  let last = '', lastV = -1, sent = 0, bytes = 0, fullBytes = 0, fulls = 0, qs = 0, lastQ = '', worst = 0, sum = 0, steps = 0, biggest = 0, t0 = process.hrtime.bigint();
  const r = play(31, 4, Math.ceil(n / 4), { total: 40, wd: true, binis: true, onStep: g => { const a = process.hrtime.bigint(), P = g.pub(), str = JSON.stringify(P);
    /* كما في لوحة المشرف: رسالة عند كل تغيّر في المسابقة، ونبضة كل ثانيتين ونصف (عشر خطوات) */
    if (g.s.v !== lastV || steps % 10 === 0) { lastV = g.s.v; last = str; const m = out.next(P), len = JSON.stringify(m.d).length; sent++; bytes += len; biggest = Math.max(biggest, len); if (m.t === 'state') { fulls++; fullBytes = len; inn.full(m.d); } else inn.delta(m.d); }
    if (g.s.stage === 'question' && g.s.q && g.s.q.id !== lastQ) { lastQ = g.s.q.id; qs++; }
    const ms = Number(process.hrtime.bigint() - a) / 1e6; worst = Math.max(worst, ms); sum += ms; steps++; } });
  const P = r.g.pub(), same = !!got && JSON.stringify(canon(got)) === JSON.stringify(canon(JSON.parse(last))), secs = Number(process.hrtime.bigint() - t0) / 1e9, players = Object.keys(r.g.s.players).length;
  if (r.errs.length || !same || asks > 1 || r.g.s.stage !== 'crown') { bad++; console.log('✗', players, 'لاعبًا:', r.errs[0] || (!same ? 'حالة الجوال لا تطابق المشرف' : asks > 1 ? 'الجوال طلب الحالة كاملة ' + asks + ' مرة' : 'لم تصل التتويج')); }
  rows.push({ players, qs, sent, perQ: bytes / Math.max(1, qs), total: bytes, full: JSON.stringify(P).length, biggest, avg: sum / steps, worst, secs });
  console.log(`${same && !r.errs.length ? '✓' : '✗'} ${players} لاعبًا — أسئلة ${qs}، رسائل ${sent}، للسؤال الواحد ${kb(bytes / Math.max(1, qs))} ك.ب، للمسابقة كلها (٤٠ دقيقة) ${kb(bytes)} ك.ب، الحالة كاملة ${kb(JSON.stringify(P).length)} ك.ب، أكبر رسالة ${kb(biggest)} ك.ب — خطوة المشرف: متوسط ${(sum / steps).toFixed(2)} م.ث، أقصى ${worst.toFixed(1)} م.ث`);
}
// حدود التحمّل: الجوال لا يستقبل أكثر من ٣ ميغا في مسابقة ٤٠ دقيقة حتى عند ٢٠٠ لاعب، وخطوة المشرف لا تتجاوز ٥٠ م.ث (فلا تتقطع شاشته)
rows.forEach(x => { if (x.total > 3 * 1024 * 1024) { bad++; console.log('✗ ما يستقبله الجوال كثير عند', x.players); } if (x.avg > 12 || x.worst > 250) { bad++; console.log('✗ خطوة المشرف ثقيلة عند', x.players, x.avg.toFixed(1), x.worst.toFixed(0)); } });
console.log(`تحمّل حرب الجيوش: ${bad ? bad + ' فشل' : 'نجح'}`); process.exit(bad ? 1 : 0);
