/* حرب الجيوش — الكتابة بخط ثمانية: الأرقام العربية والكشيدة الآلية.
   القواعد منقولة عن «مهارة ثمانية» (thmanyah-kashida): الكشيدة عند آخر اتصال في الكلمة فقط، ولا تدخل «لا»، ولا تقع على كلمة
   وظيفية ولا على لفظ الجلالة ولا على ما فيه رقم أو حرف لاتيني، ولا إن تبعها أكثر من حرفين، وأقصاها خمس تطويلات، ولا كشيدة تحت 24 بكسل.
   الطول يُختار بقياس الامتداد الفعلي في الخط نفسه (لا بعدد ثابت)، وأطول كشيدة في آخر السطر. الفحص: test/armies.type.test.js */
(function (G) {
  'use strict';
  const TASH = 'ًٌٍَُِّْ', PUN = '.،؛؟!»«,:', NJ = 'اأإآدذرزوؤءة', TAT = 'ـ', SW = 'بتثسشصضفقكنيىئ';
  const FUNC = new Set(('غير سوى ليس ما الذي التي اللي حين عن في من على إلى مع لا لم لن هل قد كل بين أن إن كان و أو ثم يا هو هي ' +
    'الله لله بالله والله فالله تالله اللهم صلى عليه وسلم').split(' '));
  const T_END = { 300: 460, 400: 500, 500: 540, 700: 580, 900: 640 }; // الامتداد المطلوب في آخر السطر (وحدات الخط) لكل وزن
  // أدوار العناوين: الخط والوزن، ونوع الكشيدة (headline = الكشيدة أصل، one = واحدة قصيرة في آخر كلمة تحتملها)، ومقياس طولها
  const ROLES = { display: ['TDisplay', 900, 'headline', 1], h1: ['TDisplay', 900, 'headline', 1], h2: ['TDisplay', 700, 'one', .7], h3: ['TDisplay', 700, 'one', .6], card: ['TDisplay', 700, 'one', .6], th: ['TSans', 700, 'one', .6] };
  const MIN_PX = 24;
  const isAr = c => (c >= '\u0620' && c <= '\u064A') || (c >= '\u0671' && c <= '\u06D3');
  const bare = w => w.replace(/[^\u0621-\u064A]/g, '');
  const mixed = w => /[0-9\u0660-\u0669\u06F0-\u06F9A-Za-z\u200D]/.test(w);
  const isFunc = w => { if (mixed(w)) return true; const c = bare(w); return FUNC.has(c) || (c.length > 2 && 'وفبلك'.includes(c[0]) && FUNC.has(c.slice(1))); };
  const core = w => Array.from(w).filter(c => !TASH.includes(c) && !PUN.includes(c));
  const letters = w => core(w).length;
  const lastLetter = w => { const s = core(w); return s.length > 1 && s[s.length - 1] === 'ء' ? s[s.length - 2] : s[s.length - 1] || ''; };
  // موضع الكشيدة: بعد آخر حرف يتصل بما بعده (ولا يُفكّ ربط «لا»)
  function lastJoint(word) { const L = []; for (let i = 0; i < word.length; i++) if (isAr(word[i])) L.push(i); let best = null;
    for (let q = 0; q + 1 < L.length; q++) { const c = word[L[q]], d = word[L[q + 1]]; if (NJ.includes(c) || d === 'ء' || (c === 'ل' && 'اأإآ'.includes(d))) continue; let k = L[q] + 1; while (k < word.length && TASH.includes(word[k])) k++; best = k; }
    return best; }
  const trailing = w => { const p = lastJoint(w); if (p == null) return 99; let n = 0; for (let i = p; i < w.length; i++) if (!TASH.includes(w[i]) && !PUN.includes(w[i])) n++; return n; };
  const kashable = (w, minl = 3) => !isFunc(w) && trailing(w) <= 2 && letters(w) >= minl;
  const swashable = w => !isFunc(w) && SW.includes(lastLetter(w));
  const endPun = w => PUN.includes(w.slice(-1));

  // ---------- قياس الامتداد في الخط نفسه ----------
  let ctx = null; const wc = new Map();
  const FALLBACK = { 900: [310, 430, 560, 685, 810], 700: [270, 417, 555, 682, 820], 500: [232, 380, 525, 662, 808] }; // وسيط المقاس من جداول المهارة، حين لا يتوفر الرسم (الاختبار في node)
  function width(text, fam, wt) { const key = fam + wt + text; let v = wc.get(key); if (v != null) return v;
    if (ctx === null) { try { ctx = document.createElement('canvas').getContext('2d'); } catch (e) { ctx = false; } }
    if (!ctx) return null; ctx.font = `${wt} 1000px '${fam}'`; v = ctx.measureText(text).width; if (KX.loaded) wc.set(key, v); return v; }
  // يمدّ الكلمة عند آخر اتصال بالعدد الذي يقرّب امتدادها من المطلوب (1 إلى 5)
  function stretch(w, target, fam, wt) { const pos = lastJoint(w); if (pos == null) return w; const base = width(w, fam, wt); let bk = 1, bd = 1e9;
    for (let k = 1; k <= 5; k++) { const e = base == null ? (FALLBACK[wt] || FALLBACK[700])[k - 1] : width(w.slice(0, pos) + TAT.repeat(k) + w.slice(pos), fam, wt) - base, d = Math.abs(e - target); if (d < bd) { bd = d; bk = k; } }
    return w.slice(0, pos) + TAT.repeat(bk) + w.slice(pos); }

  // ---------- أيّ الكلمات تُمدّ (سطر واحد) ----------
  function decideHeadline(ws, heavy) { const n = ws.length, d = ws.map(() => '-'), ends = ws.map((w, i) => i === n - 1 || '؛.!؟،'.includes(w.slice(-1)));
    const done = () => d;
    if (n && ws[n - 1].endsWith('؟') && swashable(ws[0]) && core(ws[0]).length <= 3) d[0] = 'S';
    else { let plist = false;
      ws.forEach((w, i) => { if (ends[i]) d[i] = swashable(w) ? 'S' : kashable(w) ? 'K' : '-'; });
      if (ends.every(Boolean) && n >= 4) { d[1] = '-'; plist = true; }
      const short = n <= 2;
      if (!(n <= 2 && d.includes('S'))) { const minl = short ? 3 : 4, cand = []; for (let i = short ? 0 : 1; i < n; i++) if (d[i] === '-' && !ends[i] && kashable(ws[i], minl) && (short || i === 0 || d[i - 1] === '-')) cand.push(i);
        cand.sort((a, b) => letters(ws[b]) - letters(ws[a])).slice(0, short ? cand.length : 1).forEach(i => { d[i] = 'K'; }); }
      if (!plist) { let used = d.filter(x => x !== '-').length; const budget = Math.ceil(n * .5); for (let i = n - 1; i >= 0; i--) if (used > budget && d[i] !== '-') { d[i] = '-'; used--; } } }
    // الكشيدة أصل: آخر السطر أولًا، وسطر بلا كشيدة يأخذ واحدة، ثم ما يحتمله السطر (نصف كلماته، وبلا تجاور في الأوزان الثقيلة)
    const short3 = n <= 3, isEnd = i => i === n - 1 || endPun(ws[i]);
    ws.forEach((w, i) => { if (isEnd(i) && d[i] !== 'K' && kashable(w)) d[i] = 'K'; });
    const free = i => !heavy || short3 || [i - 1, i + 1].every(j => !(j >= 0 && j < n && d[j] !== '-' && !endPun(ws[Math.min(i, j)])));
    if (!d.includes('K')) { const c = ws.map((w, i) => i).filter(i => kashable(ws[i], 3)).sort((a, b) => ((b === n - 1) - (a === n - 1)) || letters(ws[b]) - letters(ws[a])); const f = c.find(free);
      if (f != null) d[f] = 'K'; else if (c.length) { const i = c[0]; [i - 1, i + 1].forEach(j => { if (j >= 0 && j < n && d[j] === 'S') d[j] = '-'; }); d[i] = 'K'; } }
    if (heavy && n > 3) for (let i = n - 1; i > 0; i--) if (d[i] !== '-' && d[i - 1] !== '-' && !endPun(ws[i - 1])) d[d.filter(x => x === 'K').length > 1 || d[i] === 'K' ? i - 1 : i] = '-';
    const cap = Math.ceil(n / 2); ws.map((w, i) => i).sort((a, b) => letters(ws[b]) - letters(ws[a])).forEach(i => { if (d.filter(x => x !== '-').length >= cap) return; if (d[i] === '-' && kashable(ws[i], 4) && free(i)) d[i] = 'K'; });
    return done().map((x, i) => x === 'S' ? (kashable(ws[i]) ? 'K' : '-') : x); } // الحرف المرسل لا يُستعمل داخل الصفحة: يحلّ محله كشيدة إن احتملتها الكلمة
  const decideOne = ws => { const d = ws.map(() => '-'); for (let i = ws.length - 1; i >= 0; i--) if (kashable(ws[i])) { d[i] = 'K'; break; } return d; };

  const strip = t => String(t).replace(/([\u0621-\u064A\u064B-\u0652])ـ+(?=[\u0621-\u064A])/g, '$1');
  /* العنوان بكشيدته. role: display | h1 | h2 | h3 | card | th، و px حجمه الفعلي على الشاشة (تحت 24 يبقى بلا كشيدة). */
  function kx(text, role = 'h1', px = 36) { const R = ROLES[role] || ROLES.h1, [fam, wt, mode, scale] = R, plain = strip(text == null ? '' : text); if (px < MIN_PX) return plain;
    const ws = plain.split(/\s+/).filter(Boolean); if (!ws.length) return plain; const n = ws.length, d = mode === 'one' ? decideOne(ws) : decideHeadline(ws, wt >= 500), tend = (T_END[wt] || 580) * scale;
    return ws.map((w, i) => d[i] !== 'K' ? w : stretch(w, i === n - 1 || endPun(w) ? tend + 90 : tend * .62, fam, wt)).join(' '); }

  // ---------- الأرقام العربية ----------
  const DIG = '٠١٢٣٤٥٦٧٨٩';
  const num = v => String(v).replace(/[0-9]/g, c => DIG[c]).replace(/%/g, '٪');
  const lat = v => String(v).replace(/[٠-٩]/g, c => DIG.indexOf(c)); // ما يكتبه المتسابق برقم عربي يُفهم كما هو
  const KX = { kx, num, lat, strip, kashable, lastJoint, isFunc, loaded: false, ROLES,
    // الخطوط المطلوبة للقياس: بعدها يثبت القياس ويُحفظ
    ready() { if (KX.loaded || typeof document === 'undefined' || !document.fonts) return Promise.resolve(); return Promise.all([[900, 'TDisplay'], [700, 'TDisplay'], [700, 'TSans']].map(([w, f]) => document.fonts.load(`${w} 40px '${f}'`, 'جيش'))).then(() => { KX.loaded = true; wc.clear(); }, () => { }); } };
  G.KX = KX; if (typeof module !== 'undefined') module.exports = KX;
})(typeof window !== 'undefined' ? window : globalThis);
