/* رايات — مزامنة الحالة بالفروق.
   المشرف كان يرسل حالة المسابقة كاملة مع كل إجابة، فيتضخم ما تستقبله الجوالات مع كثرة اللاعبين.
   الآن يرسل «ما تغيّر فقط» (فرق)، والجوال يركّبه على ما عنده. والحالة الكاملة تُرسل عند الحاجة فقط:
   لمن دخل للتو، ولمن فاتته رسالة، ومرة كل ربع دقيقة للاحتياط.
   الضمانات:
   - المشرف لا يرسل فرقًا إلا بعد أن يركّبه بنفسه ويتأكد أنه يعطي الحالة نفسها حرفًا بحرف، وإلا أرسل الحالة كاملة.
   - كل فرق يحمل رقمه ورقم ما قبله وبصمة الحالة الناتجة. إن فات الجوال رقم أو اختلفت البصمة طلب الحالة كاملة ولم يخمّن.
   يعمل في المتصفح وفي node (للاختبار). */
(function (G) {
  const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  const isObj = x => x !== null && typeof x === 'object' && !Array.isArray(x);
  // بصمة قصيرة لنص الحالة (FNV-1a 32)
  function hash(s) { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); } return h >>> 0; }

  /* صيغة الفرق (شجرة تماثل شكل الحالة):
     [قيمة]                  = ضع هذه القيمة مكان القديمة
     0                       = احذف هذا المفتاح
     { مفتاح: فرق، … }        = ادخل وطبّق على الداخل (للكائنات، وللمصفوفات إن بقي طولها)
     [عدد، [ذيل]، {فروق}؟]    = مصفوفة تغيّر طولها: أبقِ أول «عدد» عنصر (وطبّق فروقها إن وُجدت) ثم ألحق الذيل
     [-عدد، [ذيل]]            = مصفوفة تنزاح (كالسجل: آخر 8 أسطر): احذف أول «عدد» عنصر ثم ألحق الذيل */
  // مفاتيح المستوى الأعلى تُرتَّب أبجديًا عند الطرفين: الحالة تضيف حقولًا وتحذفها مع كل مرحلة (سؤال، مواجهة، حصاد…)،
  // ولو اشترطنا ترتيب ورودها لاستُبدلت الحالة كلها عند كل تبدّل مرحلة. ما تحت ذلك يبقى بترتيبه كما هو (كترتيب دخول اللاعبين).
  const sortTop = o => { const t = {}; for (const k of Object.keys(o).sort()) t[k] = o[k]; return t; };
  const diffTop = (a, b) => diffObj(a, b, true);
  function diff(a, b) {
    if (a === b) return undefined;
    if (Array.isArray(a) && Array.isArray(b)) return diffArr(a, b);
    if (isObj(a) && isObj(b)) return diffObj(a, b);
    return [b];
  }
  function diffObj(a, b, loose) {
    const ka = Object.keys(a), kb = Object.keys(b);
    // ترتيب المفاتيح بعد التركيب: الباقي بترتيبه القديم ثم الجديد بترتيب وروده. إن خالف ترتيب الحالة الجديدة نستبدل الكائن كله ليبقى الناتج مطابقًا حرفيًا
    const t = {}; let add = 0; for (const k of ka) if (has(b, k)) t[k] = 1; for (const k of kb) if (!has(a, k)) { t[k] = 1; add++; }
    if (loose) { /* المستوى الأعلى: الترتيب يُوحَّد بعد التركيب */ }
    else if (add || ka.length !== kb.length) { const kt = Object.keys(t); if (kt.length !== kb.length) return [b]; for (let i = 0; i < kb.length; i++) if (kt[i] !== kb[i]) return [b]; }
    else for (let i = 0; i < kb.length; i++) if (ka[i] !== kb[i]) return [b];
    const p = {}; let n = 0;
    for (const k of ka) if (!has(b, k)) { p[k] = 0; n++; }
    for (const k of kb) { if (!has(a, k)) { p[k] = [b[k]]; n++; } else { const d = diff(a[k], b[k]); if (d !== undefined) { p[k] = d; n++; } } }
    return n ? p : undefined;
  }
  function diffArr(a, b) {
    const n = Math.min(a.length, b.length); let ep = null, cnt = 0;
    for (let i = 0; i < n; i++) { const d = diff(a[i], b[i]); if (d !== undefined) { (ep = ep || {})[i] = d; cnt++; } }
    const out = a.length === b.length ? ep : ep ? [n, b.slice(n), ep] : [n, b.slice(n)];
    if (!out) return undefined;
    if (cnt === n && n > 0) {
      // تغيّرت كل العناصر: ربما انزاحت المصفوفة (حُذف من أولها وأُلحق بآخرها)
      const sa = a.map(x => JSON.stringify(x)), sb = b.map(x => JSON.stringify(x));
      for (let k = 1; k < a.length && k <= 8; k++) { const m = a.length - k; if (m > b.length) continue; let eq = true; for (let i = 0; i < m && eq; i++) eq = sa[i + k] === sb[i]; if (eq) return [-k, b.slice(m)]; }
      // وإلا فقد يكون استبدالها كلها أقصر
      if (JSON.stringify(out).length >= sb.join(',').length + 4) return [b];
    }
    return out;
  }
  // يركّب الفرق على القيمة (يغيّرها في مكانها) ويعيد الناتج. يرمي خطأ إن لم يطابق الفرقُ الهدف
  function patch(t, p) {
    if (Array.isArray(p)) {
      if (p.length === 1) return p[0];
      if (!Array.isArray(t) || typeof p[0] !== 'number' || !Array.isArray(p[1]) || p[0] > t.length || p.length > 3) throw new Error('sync: فرق مصفوفة لا يطابق');
      if (p[0] < 0) { if (-p[0] > t.length || p.length !== 2) throw new Error('sync: انزياح لا يطابق'); t.splice(0, -p[0]); for (let i = 0; i < p[1].length; i++) t.push(p[1][i]); return t; }
      t.length = p[0]; if (p[2]) for (const k of Object.keys(p[2])) { if (!(+k < t.length)) throw new Error('sync: موضع خارج المصفوفة'); t[k] = patch(t[k], p[2][k]); }
      for (let i = 0; i < p[1].length; i++) t.push(p[1][i]); return t;
    }
    if (isObj(p)) {
      if (t === null || typeof t !== 'object') throw new Error('sync: الهدف ليس كائنًا');
      const arr = Array.isArray(t);
      for (const k of Object.keys(p)) { const q = p[k]; if (q === 0) { if (arr) throw new Error('sync: حذف من مصفوفة'); delete t[k]; } else { if (arr && !(+k < t.length)) throw new Error('sync: موضع خارج المصفوفة'); t[k] = patch(t[k], q); } }
      return t;
    }
    throw new Error('sync: فرق غير مفهوم');
  }

  /* ---------- جهة المشرف ---------- */
  class Out {
    constructor(o) { o = o || {}; this.ratio = o.ratio || 0.6; this.sq = 0; this.prev = null; this.prevStr = null; this.stats = { full: 0, delta: 0, fullBytes: 0, deltaBytes: 0, fallback: 0 }; }
    // يعيد { t: 'state' | 'delta', d: الرسالة, bytes }. full=true يفرض الحالة كاملة
    next(P, full) {
      const str = JSON.stringify(sortTop(P)), N = JSON.parse(str), sq = ++this.sq; let out = null;
      if (!full && this.prev && this.prev.hs === N.hs && this.prev.code === N.code) {
        try {
          const d = diffTop(this.prev, N) || {}, ds = JSON.stringify(d);
          if (ds.length < str.length * this.ratio) {
            // تحقق ذاتي: نركّب الفرق كما سيركّبه الجوال تمامًا، ولا نرسله إلا إذا أعاد الحالة نفسها حرفيًا
            if (JSON.stringify(sortTop(patch(JSON.parse(this.prevStr), JSON.parse(ds)))) === str) out = { t: 'delta', d: { c: N.code, hs: N.hs, b: sq - 1, sq, h: hash(str), p: d }, bytes: ds.length + 60 };
            else this.stats.fallback++;
          }
        } catch (e) { this.stats.fallback++; }
      }
      if (!out) { const d = Object.assign({}, N, { sq }); out = { t: 'state', d, bytes: str.length + 12 }; }
      this.prev = N; this.prevStr = str;
      if (out.t === 'state') { this.stats.full++; this.stats.fullBytes += out.bytes; } else { this.stats.delta++; this.stats.deltaBytes += out.bytes; }
      return out;
    }    // نسخة كاملة من آخر ما أُرسل، برقمه نفسه (لا تتقدم بها السلسلة): لمن دخل للتو أو فاتته رسالة، وللاحتياط الدوري. من هو مواكب يهملها.
    snapshot() { if (!this.prev) return null; this.stats.snap = (this.stats.snap || 0) + 1; this.stats.snapBytes = (this.stats.snapBytes || 0) + this.prevStr.length; return Object.assign({}, this.prev, { sq: this.sq }); }
  }

  /* ---------- جهة الجوال وشاشة العرض ----------
     out(P): تُستدعى بحالة كاملة جديدة (نسخة خاصة بالمستلم) بعد كل رسالة مقبولة.
     ask(n): اطلب من المشرف الحالة كاملة (n رقم الطلب)، وask(null) حين لا حاجة.
     accept(P): اختياري، لرفض حالة غرفة أخرى قبل اعتمادها. */
  class In {
    constructor(o) { this.out = o.out; this.ask = o.ask || (() => { }); this.accept = o.accept || (() => true); this.gapMs = o.gapMs == null ? 350 : o.gapMs; this.retryMs = o.retryMs || 2500;
      this.str = null; this.sq = -1; this.hs = null; this.code = null; this.buf = []; this.asking = 0; this.stats = { full: 0, delta: 0, dup: 0, gap: 0, bad: 0, ask: 0 }; }
    get synced() { return this.str != null; }
    // بداية: لا حالة عندنا بعد، فنطلبها
    start() { if (!this.synced) this.want(); }
    // دخلنا غرفة (أو غيّرناها): ما عندنا من غرفة أخرى لا يصلح أساسًا
    room(code) { if (this.synced && this.code === code) return; this.str = null; this.code = null; this.hs = null; this.sq = -1; this.buf = []; this.want(); }
    full(P) {
      if (!P || typeof P !== 'object' || !this.accept(P)) return;
      const sq = typeof P.sq === 'number' ? P.sq : -1;
      if (this.synced && P.hs === this.hs && P.code === this.code && sq <= this.sq) { this.stats.dup++; this.settle(); return; } // قديمة أو مكررة
      const c = sortTop(P); delete c.sq;
      this.str = JSON.stringify(c); this.hs = P.hs; this.code = P.code; this.sq = sq; this.stats.full++; this.calm();
      this.out(c); this.drain();
    }
    delta(D) {
      if (!D || typeof D !== 'object' || typeof D.sq !== 'number' || typeof D.b !== 'number') return;
      if (this.code != null && D.c !== this.code) return; // غرفة أخرى
      if (this.synced && D.hs === this.hs) {
        if (D.sq <= this.sq) { this.stats.dup++; return; }
        if (D.b === this.sq) { if (this.apply(D)) this.drain(); return; }
        // فاتتنا رسالة: قد تصل بعد لحظة من خادم آخر، فننتظر قليلًا قبل طلب الحالة كاملة
        this.hold(D); this.stats.gap++; if (!this.gapT && !this.asking) this.gapT = setTimeout(() => { this.gapT = null; if (this.buf.some(x => x.hs === this.hs && x.sq > this.sq)) this.want(); }, this.gapMs);
        return;
      }
      // لا حالة عندنا، أو مشرف أُعيد فتحه: نحتاج الحالة كاملة
      this.hold(D); this.want();
    }
    hold(D) { if (this.buf.some(x => x.sq === D.sq && x.hs === D.hs)) return; this.buf.push(D); if (this.buf.length > 40) this.buf.shift(); }
    drain() { for (;;) { this.buf = this.buf.filter(x => x.hs === this.hs && x.sq > this.sq); const D = this.buf.find(x => x.b === this.sq); if (!D || !this.synced) break; if (!this.apply(D)) break; }
      if (!this.buf.length && this.gapT) { clearTimeout(this.gapT); this.gapT = null; } this.settle(); }
    /* لم يعد ينقصنا شيء (وصلت الرسالة المتأخرة، أو النسخة الواصلة ليست أحدث مما عندنا): نكفّ عن الطلب.
       بدونها يبقى الجوال يطلب الحالة كاملة كل ثانيتين ونصف إلى الأبد، لأن رد المشرف يصله «مكررًا» فلا يُعتمد. */
    settle() { if (this.asking && this.synced && !this.buf.some(x => x.hs === this.hs && x.sq > this.sq)) this.calm(); }
    apply(D) {
      let t, s; try { t = sortTop(patch(JSON.parse(this.str), D.p)); s = JSON.stringify(t); } catch (e) { s = null; }
      if (s == null || hash(s) !== D.h) { this.stats.bad++; this.str = null; this.want(); return false; } // لا نخمّن: نطلب الحالة كاملة
      this.str = s; this.sq = D.sq; this.stats.delta++; this.out(t); return true;
    }
    want() { if (this.asking) return; const go = () => { this.asking = Math.max(Date.now(), (this.lastAsk || 0) + 1); this.lastAsk = this.asking; this.stats.ask++; try { this.ask(this.asking); } catch (e) { } }; go(); this.askT = setInterval(go, this.retryMs); }
    calm() { if (this.gapT) { clearTimeout(this.gapT); this.gapT = null; } if (!this.asking) return; clearInterval(this.askT); this.askT = null; this.asking = 0; try { this.ask(null); } catch (e) { } }
  }

  const RayatSync = { diff, diffTop, sortTop, patch, hash, Out, In };
  G.RayatSync = RayatSync;
  if (typeof module !== 'undefined') module.exports = RayatSync;
})(typeof window !== 'undefined' ? window : globalThis);
