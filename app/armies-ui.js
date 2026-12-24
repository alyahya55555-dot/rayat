/* حرب الجيوش — ما تتشاركه الشاشات الثلاث: الأيقونات المرسومة (لا رموز تعبيرية: خط ثمانية لا يحويها)، نصوص القواعد القصيرة،
   وبناء حالة الخريطة مما يبثه المشرف. كل رقم يمر بـ KX.num (أرقام عربية) وكل عنوان بـ KX.kx (كشيدة بحدود مهارة ثمانية). */
const AU = (() => {
  const N = v => KX.num(v), E = s => esc(N(s));
  const I = (d, extra = '') => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${d}${extra}</svg>`;
  const IC = {
    expand: I('<path d="M6 21V4"/><path d="M6 5h11l-2.5 3.5L17 12H6"/><path d="M3 21h7"/>'),
    attack: I('<path d="M4 4l9 9"/><path d="M4 4v4M4 4h4"/><path d="M20 4l-9 9"/><path d="M20 4v4M20 4h-4"/><path d="M9 15l-3 3M7 13l-2.5 2.5M15 15l3 3M17 13l2.5 2.5"/>'),
    sea: I('<path d="M3 16h18l-2.5 4h-13z"/><path d="M12 15V4"/><path d="M12 5l6 8h-6"/><path d="M11 7l-4 6h4"/>'),
    charge: I('<ellipse cx="12" cy="7" rx="7" ry="3"/><path d="M5 7v5c0 1.7 3.1 3 7 3s7-1.3 7-3V7"/><path d="M5 12v5c0 1.7 3.1 3 7 3s7-1.3 7-3v-5"/>'),
    sol: I('<path d="M12 3l7 3v5c0 5-3 8.5-7 10-4-1.5-7-5-7-10V6z"/><path d="M12 8v8M9 11h6"/>'),
    wall: I('<path d="M3 20V9h3V6h3v3h6V6h3v3h3v11z"/><path d="M3 14h18M9 14v6M15 14v6M12 9v5"/>'),
    cat: I('<path d="M4 20h16"/><circle cx="7" cy="18" r="2"/><circle cx="17" cy="18" r="2"/><path d="M8 16l8-10"/><path d="M12 16V11"/><circle cx="17" cy="5" r="1.8" class="f"/>'),
    move: I('<path d="M4 8h13"/><path d="M14 5l3 3-3 3"/><path d="M20 16H7"/><path d="M10 13l-3 3 3 3"/>'),
    castle: I('<path d="M4 21V7h3V4h3v3h4V4h3v3h3v14z"/><path d="M10 21v-5a2 2 0 014 0v5"/>'),
    capital: I('<path d="M12 3l2.7 5.6 6.1.8-4.5 4.2 1.2 6-5.5-3-5.5 3 1.2-6L3.2 9.4l6.1-.8z"/>'),
    final: I('<path d="M13 2L5 13h6l-1 9 8-12h-6z"/>'),
    crown: I('<path d="M3 18l-1-10 5.5 4L12 5l4.5 7L22 8l-1 10z"/><path d="M3 21h18"/>'),
    check: I('<path d="M4 12.5l5 5L20 6.5"/>'),
    cross: I('<path d="M6 6l12 12M18 6L6 18"/>'),
    clock: I('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>'),
    phone: I('<rect x="7" y="2.5" width="10" height="19" rx="2.5"/><path d="M11 18.5h2"/>'),
    screen: I('<rect x="2.5" y="4" width="19" height="13" rx="2"/><path d="M8 21h8M12 17v4"/>'),
    panel: I('<path d="M5 4v16M12 4v16M19 4v16"/><circle cx="5" cy="9" r="2" class="f"/><circle cx="12" cy="15" r="2" class="f"/><circle cx="19" cy="8" r="2" class="f"/>'),
    book: I('<path d="M4 5a2 2 0 012-2h13v16H6a2 2 0 00-2 2z"/><path d="M4 21a2 2 0 012-2h13"/><path d="M9 8h6M9 12h6"/>'),
    pause: I('<path d="M8 5v14M16 5v14"/>'),
    play: I('<path d="M7 4.5v15l12-7.5z"/>'),
    skip: I('<path d="M5 5v14l10-7z"/><path d="M19 5v14"/>'),
    plus: I('<path d="M12 5v14M5 12h14"/>'),
    minus: I('<path d="M5 12h14"/>'),
    people: I('<circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6"/><circle cx="17" cy="9" r="2.5"/><path d="M16 14.2c2.9.3 5 2.7 5 5.8"/>'),
    map: I('<path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z"/><path d="M9 4v14M15 6v14"/>'),
    back: I('<path d="M5 12h14"/><path d="M13 6l6 6-6 6"/>'),
    flagdown: I('<path d="M6 21V4"/><path d="M6 12h10l-2.5 3 2.5 3H6"/>'),
    ship: I('<path d="M3 15h18l-3 5H6z"/><path d="M12 14V3"/><path d="M12 4c4 1 6 4 6 8h-6"/>'),
    reinf: I('<path d="M12 3l7 3v5c0 5-3 8.5-7 10-4-1.5-7-5-7-10V6z"/><path d="M12 8v6M9 11h6"/>'),
    sound: I('<path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16.5 8.5a5 5 0 010 7"/>'),
    mute: I('<path d="M4 9v6h4l5 4V5L8 9z"/><path d="M17 9l4 6M21 9l-4 6"/>'),
    bell: I('<path d="M6 17V11a6 6 0 0112 0v6l2 2H4z"/><path d="M10 21h4"/>'),
    eye: I('<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>'),
    gift: I('<path d="M4 11h16v10H4z"/><path d="M3 7h18v4H3z"/><path d="M12 7v14"/><path d="M12 7c-2-4-6-3-5 0M12 7c2-4 6-3 5 0"/>'),
    trophy: I('<path d="M7 4h10v5a5 5 0 01-10 0z"/><path d="M7 6H4c0 3 1.5 4.5 3.5 5M17 6h3c0 3-1.5 4.5-3.5 5"/><path d="M12 14v4M8 21h8M9 18h6"/>')
  };
  /* منازل أرقام المسارات داخل SVG تبقى كما هي: الدالة N لا تمرّ عليها */
  const ORD = ['الأول', 'الثاني', 'الثالث', 'الرابع', 'الخامس', 'السادس'], LET = ['أ', 'ب', 'ج', 'د'];
  // ما ينفتح في كل شهر: [الأيقونة، الاسم، سطر الشرح]
  const UNL = () => { const C = RayatArmies.CFG; return {
    expand: ['expand', 'التوسّع', 'خذوا أرضًا خالية تلاصق أرضكم'], sol: ['sol', 'التجنيد', `ثمن الجندي ${golds(C.PRICE.sol)}، ويغلو مع التكرار`], charge: ['charge', 'الحصاد', 'إجاباتكم ذهب مضاعف هذا الأسبوع'], move: ['move', 'نقل الجنود', 'بين أراضيكم المتجاورة، نقلتان في الأسبوع'],
    attack: ['attack', 'الهجوم', `من أرض فيها ${C.MIN_ATTACK} جنود فأكثر`], wall: ['wall', 'السور', 'يصدّ نصف ضربات المهاجم'], cat: ['cat', 'المنجنيق', `يزيد ضربتكم ${C.CAT_POW} مع كل سؤال`], sea: ['sea', 'الإنزال البحري', 'من الميناء إلى أي شاطئ'],
    castle: ['castle', 'القلعة', `${C.POINTS.castle} نقاط، وحاميتها ${C.NEUTRAL.castle} خلف سور`], capital: ['capital', 'سقوط العواصم', 'العاصمة تُفتح ويُنهب نصف ذهبها'], final: ['final', 'الحسم', 'كل الضربات مضاعفة'] }; };
  const GOODS = { sol: 'الجنود', wall: 'الأسوار', cat: 'المنجنيق' }, ROLE = { lead: 'القائد', gold: 'أمين الخزينة', army: 'قائد الجيش' };
  const SKY = { settle: 'opening', march: 'friction', siege: 'war', capitals: 'siege', final: 'final', crown: 'crown' };
  /* لون أرض الفريق على الجزيرة: الأزرق يُمال إلى النيلي كي لا تشبه أرضه البحر، والفيروزي يُغمَّق كي لا يشبه الأخضر ولا البحر، والبنفسجي يُزهى قليلًا */
  const TINT = { '#2f6fdb': '#3b47e0', '#16a0a0': '#0a6375', '#8e4fb8': '#a64dff' }, wteams = L => L.map(t => ({ name: t.name, color: t.color, mark: t.name.replace(/^ال/, '')[0], tint: TINT[String(t.color).toLowerCase()] }));
  const cache = {};
  /* الخريطة وثوابتها (الأسماء والأنواع والمعالم) تُحسب مرة لكل (عدد فرق، بذرة) */
  const base = P => { const k = P.teams.length + ':' + P.mapSeed; if (!cache[k]) { const M = RayatMap.build(P.teams.length, P.mapSeed), S0 = RayatArmies.setup(M, P.teams.map(t => ({ name: t.name, color: t.color })), { seed: P.mapSeed }); cache[k] = { M, S0, key: k }; } return cache[k]; };
  /* حالة قواعد كاملة من البث: للرسم (A.sync) ولحساب الممكن في الجوال (RayatArmies.options / validate) */
  const state = P => { const { S0 } = base(P), S = JSON.parse(JSON.stringify(S0)); S.cfg = RayatArmies.CFG; S.month = P.month || 0; S.week = P.week || 0; S.offer = P.offer || null; S.round = null; S.events = [];
    if (P.rg) S.regions.forEach((r, i) => { const g = P.rg[i]; if (!g) return; r.owner = g[0] < 0 ? null : g[0]; r.army = g[1]; r.wall = !!(g[2] & 1); r.cat = !!(g[2] & 2); });
    S.teams.forEach((T, i) => { const t = P.teams[i]; if (!t) return; T.name = t.name; T.color = t.color; if (t.cap != null) T.cap = t.cap; if (t.g != null) T.gold = t.g; }); return S; };
  const rname = (P, id) => { const r = base(P).S0.regions[id]; return r ? r.name : ''; };
  const actText = (P, a) => !a ? '' : a.k === 'attack' ? (a.sea ? 'إنزال بحري على ' : 'هجوم على ') + rname(P, a.to) : a.k === 'expand' ? 'توسّع إلى ' + rname(P, a.to != null ? a.to : a.r) : 'حصاد';
  const clock = sec => { sec = Math.max(0, Math.round(sec)); return N(Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0')); };
  const plural = (n, one, two, few, many, zero) => n === 0 ? 'بلا ' + (zero || few) : n === 1 ? one : n === 2 ? two : n >= 3 && n <= 10 ? N(n) + ' ' + few : N(n) + ' ' + many;
  const sol = n => plural(n, 'جندي واحد', 'جنديان', 'جنود', 'جنديًا'), golds = n => plural(n, 'ذهبة', 'ذهبتان', 'ذهبات', 'ذهبة', 'ذهب'), pts = n => plural(n, 'نقطة', 'نقطتان', 'نقاط', 'نقطة'), lands = n => plural(n, 'أرض واحدة', 'أرضان', 'أراضٍ', 'أرضًا', 'أرض');
  /* عنوان بكشيدة: يثبّت المقاس الذي قيست له الكشيدة */
  const H = (text, role, px, cls = '', tag = 'div') => `<${tag} class="t-${role} ${cls}" style="font-size:${px.toFixed(1)}px">${esc(KX.kx(N(text), role, px))}</${tag}>`;
  const tname = t => `<span class="tc" style="--c:${esc(t.color)}"></span> ${esc(t.name)}`;
  /* كل حرف يُرى من خط ثمانية: ما ليس فيه (رمز تعبيري، سهم، π…) لا يدخل الشاشة. الرمز ﷺ يُكتب كاملًا، وألفاظ التعظيم لا تنقسم على سطرين */
  const OUT = /[^\u0020-\u007E\u00A0\u00AB\u00B0\u00B7\u00BB\u00D7\u00F7\u060C\u061B\u061F\u0621-\u063A\u0640-\u0655\u0660-\u066A\u0670\u2013\u2014\u2018\u2019\u201C\u201D\u2022\u2026\u2212\s]/, OUTG = new RegExp(OUT.source, 'g');
  const HON = /(صلى الله عليه وسلم|رضي الله عن(?:هما|هم|ها|ه)|عز وجل|سبحانه وتعالى|جل جلاله|علي(?:هما|هم|ها|ه) السلام|رحم(?:هما|هم|ها|ه) الله)/g;
  const clean = s => String(s == null ? '' : s).replace(/\s*ﷺ/g, ' صلى الله عليه وسلم').replace(/\s*ﷻ/g, ' جل جلاله').replace(HON, m => m.replace(/ /g, '\u00A0')).trim();
  const safe = s => N(clean(s).replace(OUTG, '')).replace(/\s+/g, ' ').trim(); /* ما يكتبه الناس (اسم، بيني): يُحذف منه ما ليس في الخط */
  const bank = list => (list || []).map(q => Object.assign({}, q, { q: clean(q.q), c: (q.c || []).map(clean), f: q.f ? clean(q.f) : q.f })).filter(q => !OUT.test([q.q].concat(q.c, q.f || '').join(' ')));
  const digits = s => String(s || '').replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/\D/g, '');
  return { N, E, IC, ORD, LET, UNL, GOODS, ROLE, SKY, base, state, rname, actText, clock, plural, sol, golds, pts, lands, H, tname, digits, clean, safe, bank, OUT, TINT, wteams };
})();
