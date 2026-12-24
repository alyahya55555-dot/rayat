// فحص الكتابة في «حرب الجيوش» (يُستعمل من التجارب الحية ومن armies.type.test.js):
// يسأل المتصفح أيّ خط رسم فعلًا كل نص ظاهر، ويتحقق من حدود مهارة ثمانية:
//   خ1 نص رُسم بغير خط ثمانية (خط بديل) · خ2 تباعد حروف · خ3 ربط الحروف مُطفأ · خ4 رقم لاتيني في نص عربي
//   خ5 حرف ليس في الخط (رمز تعبيري، سهم…) · خ8 أصغر من 11 بكسل · خ9 اسم خط عام في القائمة (sans-serif…)
//   ك1 كشيدة في غير آخر اتصال · ك2 كشيدتان في كلمة · ك3 أكثر من خمس تطويلات · ك4 كشيدة تحت 24 بكسل
//   ك5 أكثر من حرفين بعد الكشيدة · ك13 كشيدة على كلمة وظيفية أو لفظ الجلالة أو ما فيه رقم · ك16 كشيدة في غير عنوان
const fs = require('fs');

// يجمع من الصفحة كل نص ظاهر لم يُفحص من قبل (المفتاح: النص وحجمه وخطه)
const COLLECT = () => {
  const seen = window.__tySeen || (window.__tySeen = new Set()), out = [];
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n, i = window.__tyN || 0;
  const OK = /^[\u0020-\u007E\u00A0\u00AB\u00B0\u00B7\u00BB\u00D7\u00F7\u060C\u061B\u061F\u0621-\u063A\u0640-\u0655\u0660-\u066A\u0670\u2013\u2014\u2018\u2019\u201C\u201D\u2022\u2026\u2212\u200C-\u200F\u2066-\u2069\s]*$/; /* ما في خط ثمانية مما قد يُكتب (تُحقّق من ملفات الخط) */
  while ((n = w.nextNode())) {
    const t = n.nodeValue; if (!t || !t.trim()) continue; const el = n.parentElement; if (!el || el.closest('script,style,noscript,[data-audit]')) continue;
    const cs = getComputedStyle(el); if (cs.display === 'none' || cs.visibility === 'hidden') continue;
    const r = document.createRange(); r.selectNodeContents(n); if (![...r.getClientRects()].some(q => q.width > .3 && q.height > .3)) continue;
    let op = 1; for (let a = el; a && a !== document.body; a = a.parentElement) op *= +getComputedStyle(a).opacity; if (op < .05) continue;
    const px = parseFloat(cs.fontSize), key = t.trim() + '|' + px.toFixed(1) + '|' + cs.fontFamily + '|' + cs.fontWeight; if (seen.has(key)) continue; seen.add(key);
    const id = 'ty' + (i++); el.setAttribute('data-ty', id);
    const ltr = !!el.closest('[dir="ltr"],.ltr,.t-latin,code');
    const head = !!el.closest('.t-display,.t-h1,.t-h2,.t-h3,.t-card,.t-th,h1,h2,h3');
    const bad = []; const tx = t.trim(), sn = tx.slice(0, 44);
    if (cs.letterSpacing !== 'normal' && cs.letterSpacing !== '0px') bad.push(['خ2', `تباعد حروف ${cs.letterSpacing}`]);
    if (/no-common-ligatures|^none$/.test(cs.fontVariantLigatures)) bad.push(['خ3', 'ربط الحروف مُطفأ']);
    if (!ltr && /[0-9%]/.test(tx)) bad.push(['خ4', 'رقم لاتيني أو % في نص عربي']);
    if (!OK.test(tx)) bad.push(['خ5', 'حرف ليس في خط ثمانية: ' + [...new Set([...tx].filter(c => !OK.test(c)))].map(c => c + ' U+' + c.codePointAt(0).toString(16).toUpperCase()).join(' ')]);
    if (px < 11) bad.push(['خ8', `حجم ${px.toFixed(1)} بكسل (الحد 11)`]);
    if (!/^(['"]?T(Display|Text|Sans)['"]?)$/.test(cs.fontFamily.trim())) bad.push(['خ9', 'قائمة الخط: ' + cs.fontFamily]);
    // الكشيدة: تطويلة تصل حرفًا بما ليس حرفًا عربيًّا (بـ«…»، الـ١٥) إملاء لا كشيدة
    tx.split(/\s+/).forEach(wd => { const runs = [...wd.matchAll(/ـ+/g)].filter(m => { const nx = wd[m.index + m[0].length]; return nx && /[\u0621-\u064A\u064B-\u0652]/.test(nx); }); if (!runs.length) return;
      const plain = KX.strip(wd);
      if (px < 24) bad.push(['ك4', `كشيدة عند ${px.toFixed(0)} بكسل: ${wd}`]);
      if (!head) bad.push(['ك16', `كشيدة في غير عنوان: ${wd}`]);
      if (runs.length > 1) bad.push(['ك2', `كشيدتان في كلمة: ${wd}`]);
      if (runs.some(m => m[0].length > 5)) bad.push(['ك3', `أكثر من خمس تطويلات: ${wd}`]);
      if (KX.isFunc(plain)) bad.push(['ك13', `كشيدة على كلمة لا تُمدّ: ${wd}`]);
      const j = KX.lastJoint(plain); if (j == null || runs[0].index !== j) bad.push(['ك1', `كشيدة في غير آخر اتصال: ${wd}`]);
      else { let after = 0; for (const c of plain.slice(j)) if (/[\u0621-\u064A]/.test(c)) after++; if (after > 2) bad.push(['ك5', `أكثر من حرفين بعد الكشيدة: ${wd}`]); } });
    out.push({ id, sn, px, bad, at: (el.className && String(el.className).split(' ')[0]) || el.tagName.toLowerCase() });
  }
  window.__tyN = i; return out;
};

// يفحص صفحة: يعيد قائمة العيوب الجديدة (كل نص يُفحص مرة واحدة)
async function audit(page, where = '') {
  const nodes = await page.evaluate(COLLECT); if (!nodes.length) return [];
  const cdp = page.__tyCdp || (page.__tyCdp = await page.context().newCDPSession(page)); if (!page.__tyOn) { await cdp.send('DOM.enable'); await cdp.send('CSS.enable'); page.__tyOn = 1; }
  const root = (await cdp.send('DOM.getDocument', { depth: 0 })).root.nodeId, out = [];
  for (const nd of nodes) { let fonts = [];
    try { const { nodeId } = await cdp.send('DOM.querySelector', { nodeId: root, selector: `[data-ty="${nd.id}"]` }); if (nodeId) fonts = (await cdp.send('CSS.getPlatformFontsForNode', { nodeId })).fonts || []; } catch (e) { /* العنصر تبدّل قبل السؤال: يُفحص في المرة القادمة */ }
    for (const f of fonts) if (!/thmanyah/i.test(((f.postScriptName || '') + f.familyName).replace(/\s/g, ''))) nd.bad.push(['خ1', `رُسم بخط ${f.familyName} (${f.glyphCount} حرفًا)`]);
    nd.bad.forEach(([code, msg]) => out.push(`${code} ${where ? '[' + where + '] ' : ''}«${nd.sn}» (${nd.at}، ${nd.px.toFixed(0)}px): ${msg}`)); }
  page.__tyCount = (page.__tyCount || 0) + nodes.length; return out;
}

// نسخة ساكنة من الصفحة كما تُرى الآن (بلا برامج ولا لوحة رسم) لتُقاس بأداة المهارة typekit.py check.
// نافذة فوق الصفحة: ما تحتها مغطًّى ومموَّه فلا يُقاس معها. وقائمة تتمرّر تُفرد كاملة فلا يُحسب ما تحت حافتها مقطوعًا.
async function snap(page, file) {
  const html = await page.evaluate(() => {
    document.querySelectorAll('*').forEach(e => { if (e.scrollHeight > e.clientHeight + 2 && /auto|scroll/.test(getComputedStyle(e).overflowY)) e.setAttribute('data-tyx', '1'); });
    /* وما فوق القائمة المفرودة يتّسع معها (صفحة الجوال مثبّتة بطول الشاشة وتقطع ما زاد): فتُقاس كتابة القائمة كلها ولا تُحسب مقطوعة */
    document.querySelectorAll('[data-tyx]').forEach(e => { for (let a = e.parentElement; a && a !== document.documentElement; a = a.parentElement) if (!a.hasAttribute('data-tyg')) a.setAttribute('data-tyg', getComputedStyle(a).position === 'fixed' ? 'f' : '1'); });
    document.querySelectorAll('input,textarea').forEach(e => e.setAttribute('data-tyv', e.value));
    /* ما غطّاه شيء فوقه (لوحة المشرف تحت الخريطة، الصفحة تحت نافذة) لا يُرى فلا يُقاس */
    const st = document.createElement('style'); st.textContent = '*{pointer-events:auto!important}'; document.head.appendChild(st);
    const tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let tn; const done = new Set();
    while ((tn = tw.nextNode())) { const el = tn.parentElement; if (!el || done.has(el) || !tn.nodeValue.trim()) continue; done.add(el); const r = document.createRange(); r.selectNodeContents(tn); const q = [...r.getClientRects()].find(c => c.width > 1 && c.height > 1); if (!q) continue;
      const x = q.left + q.width / 2, y = q.top + q.height / 2; if (x < 0 || y < 0 || x >= innerWidth || y >= innerHeight) continue; const top = document.elementFromPoint(x, y); if (top && !(el.contains(top) || top.contains(el))) el.setAttribute('data-tyo', '1'); }
    /* غطاء يملأ الشاشة (خريطة العرض فوق لوحة المشرف، نافذة فوق الصفحة): كل ما ليس فيه محجوب */
    const pts = [.08, .5, .92].flatMap(a => [.08, .5, .92].map(b => document.elementFromPoint(innerWidth * a, innerHeight * b))); let cover = null;
    if (pts.every(Boolean)) { let c = pts[0]; while (c && !pts.every(q => c.contains(q))) c = c.parentElement; for (let e = c; e && e !== document.body && !cover; e = e.parentElement) { const cs = getComputedStyle(e), r = e.getBoundingClientRect(); if ((cs.position === 'fixed' || cs.position === 'absolute') && r.left <= 1 && r.top <= 1 && r.right >= innerWidth - 1 && r.bottom >= innerHeight - 1) cover = e; } }
    if (cover) done.forEach(el => { if (!cover.contains(el)) el.setAttribute('data-tyo', '1'); });
    st.remove();
    const d = document.documentElement.cloneNode(true);
    const grew = !!document.querySelector('[data-tyx]'); document.querySelectorAll('[data-tyg]').forEach(e => e.removeAttribute('data-tyg'));
    document.querySelectorAll('[data-tyx]').forEach(e => e.removeAttribute('data-tyx')); document.querySelectorAll('[data-tyv]').forEach(e => e.removeAttribute('data-tyv')); document.querySelectorAll('[data-tyo]').forEach(e => e.removeAttribute('data-tyo'));
    d.querySelectorAll('[data-tyo]').forEach(e => { e.removeAttribute('data-tyo'); e.setAttribute('data-audit', 'ignore'); });
    d.querySelectorAll('script,noscript').forEach(e => e.remove());
    d.querySelectorAll('canvas').forEach(c => { const v = document.createElement('div'); v.className = c.className; v.id = c.id; v.setAttribute('style', (c.getAttribute('style') || '') + ';background:#274b57'); c.replaceWith(v); });
    d.querySelectorAll('[data-ty]').forEach(e => e.removeAttribute('data-ty'));
    d.querySelectorAll('[data-tyv]').forEach(e => { e.setAttribute('value', e.getAttribute('data-tyv')); e.removeAttribute('data-tyv'); });
    d.querySelectorAll('[data-tyx]').forEach(e => { e.removeAttribute('data-tyx'); e.setAttribute('style', (e.getAttribute('style') || '') + ';max-height:none;height:auto;overflow:visible'); });
    d.querySelectorAll('[data-tyg]').forEach(e => { const f = e.getAttribute('data-tyg') === 'f'; e.removeAttribute('data-tyg'); e.setAttribute('style', (e.getAttribute('style') || '') + (f ? ';position:absolute;bottom:auto;height:auto;min-height:100%;max-height:none;overflow:visible' : ';height:auto;max-height:none;overflow:visible;flex:0 0 auto')); });
    if (grew) d.setAttribute('style', (d.getAttribute('style') || '') + ';height:auto;overflow:visible');
    const mb = d.querySelector('.modal-bg'); if (mb) { mb.setAttribute('style', (mb.getAttribute('style') || '') + ';position:absolute;min-height:100%;height:auto;inset:0 0 auto 0'); const m = mb.querySelector('.modal'); if (m) m.setAttribute('style', (m.getAttribute('style') || '') + ';max-height:none;overflow:visible'); }
    return '<!doctype html>\n' + d.outerHTML; });
  fs.writeFileSync(file, html);
}
module.exports = { audit, snap };
