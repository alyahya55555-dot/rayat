// رايات — «حرب الجيوش»: محرك القواعد (المشرف هو المرجع). نقي وحتمي: لا عشوائية فيه، وكل تغيير يُسجَّل حدثًا للعرض.
// يعمل في المتصفح وفي node. المرجع: docs/harb-aljuyush-spec.md
// الجولة: قرار (كل الفرق معًا وسرًّا) ← كشف (شراء، نقل، توسّع، زحف) ← أسئلة للجميع (ضربات وذهب) ← حسم.
(function (G) {
  'use strict';

  // ---------- الأرقام (تُضبط بالمحاكاة: game/armies-sim.js) ----------
  const CFG = {
    START_GOLD: 6, CAP_ARMY: 8, START_LANDS: 2, START_ARMY: 3, SETTLE_ARMY: 3,
    POW: 4,                 // قوة الضربة: ما يسقط من الخصم إذا أجاب الفريق كله صحيحًا
    CAT_POW: 2,             // المنجنيق يزيد ضربة جيش أرضه (هجومًا ودفاعًا)
    WALL: .5,               // السور ينصّف الضربة على أرضه
    OBS_POW: 1,             // المرصد: ضربة دفاع أقوى في أرضه وما جاورها من أراضي صاحبه
    FINAL_MULT: 2,          // الشهر الأخير: الضربة مضاعفة
    PANIC: .5, PANIC_LOSS: 1, // الخطأ له ثمن: من أصاب أقل من نصفه خسر جنديًا من عنده
    GOLD_Q: 3,              // ذهب السؤال إذا أجاب الفريق كله صحيحًا
    CHARGE_MULT: 2,         // الشاحن ذهبه مضاعف
    ATTACK_GOLD: 0,         // نصيب المحارب من ذهب السؤال (إجاباته ضربات)
    PRICE: { sol: 2, wall: 4, cat: 8 }, DELTA: { sol: 1, wall: 1, cat: 2 }, // السعر الأساسي، ومقدار ما يغيّره التاجر
    QUARRY_WALL: .5,        // صاحب المحجر الكبير يبني السور بنصف ثمنه
    BUY_MAX: 6,             // أقصى ما يُجنَّد في الجولة
    CAP: { land: 12, city: 16, castle: 16 }, // سعة الأرض من الجنود (لا شراء ولا نقل ولا مدد فوقها)
    MIN_ATTACK: 3,          // الهجوم من أرض فيها 3 جنود فأكثر، ويبقى فيها حارس
    MOVES: 2,               // نقلتان في الجولة بين أرضين متجاورتين
    REINF_BASE: 2, REINF_PER: 1, REINF_AID: 2, // المدد الشهري: 2 + جندي عن كل أرض، وأقل الفرق أرضًا يُزاد
    NEUTRAL: { landmark: 3, port: 0, isle: 2, castle: 8 }, NEUTRAL_P: .5, CASTLE_P: .6, // الحاميات المحايدة وإصابتها الثابتة
    SPOILS: 2,              // غنيمة الفتح ذهبًا
    RECRUIT: 2,             // أهل الأرض المفتوحة ينضمون للفاتح جنودًا فيها
    POINTS: { castle: 4, capital: 2 },
    INCOME: { goldmine: 2, castle: 2 }, // ذهب كل جولة لصاحب المنجم وصاحب القلعة
    LOOT: .5,               // من يأخذ عاصمة يغنم نصف خزينة صاحبها
    SALVAGE: 2,             // السور ينهدم عند الفتح، وللفاتح من حجارته ذهب
    QUESTIONS: 3, QUIET_QUESTIONS: 2, // أسئلة الجولة، وأقل منها إذا لم تقع معركة
    TIE_WINS: 2,
    MONTHS: [
      { key: 'settle', name: 'الاستيطان', min: 8, unlock: ['expand', 'sol', 'charge', 'move'] },
      { key: 'march', name: 'الزحف', min: 12, unlock: ['attack', 'wall'] },
      { key: 'siege', name: 'الحصار', min: 14, unlock: ['cat', 'sea', 'castle'] },
      { key: 'capitals', name: 'سقوط العواصم', min: 14, unlock: ['capital'] },
      { key: 'final', name: 'الحسم', min: 8, unlock: ['final'] },
      { key: 'crown', name: 'التتويج', min: 4, unlock: [] }
    ],
    OFFERS: [['sol', 'cat'], ['wall', 'sol'], ['cat', 'wall'], ['sol', 'wall'], ['cat', 'sol'], ['wall', 'cat']] // [الأرخص، الأغلى] لكل شهر بالتناوب
  };

  const clone = S => JSON.parse(JSON.stringify(S));
  const clamp01 = v => Math.max(0, Math.min(1, +v || 0));
  const log = (S, e) => { e.week = S.week; e.month = S.month; S.events.push(e); return e; };
  const unlocked = (S, what) => CFG.MONTHS.slice(0, S.month + 1).some(m => m.unlock.includes(what));
  const lands = (S, t) => S.regions.filter(r => r.owner === t);
  const ownsLm = (S, t, lm) => S.regions.some(r => r.owner === t && r.landmark === lm);
  const isSeat = (S, r) => r.owner != null && S.teams[r.owner].cap === r.id;
  const pts = r => r.type === 'castle' ? CFG.POINTS.castle : r.city ? CFG.POINTS.capital : 1;
  const score = (S, t) => S.regions.reduce((a, r) => a + (r.owner === t ? pts(r) : 0), 0);
  const soldiers = (S, t) => lands(S, t).reduce((a, r) => a + r.army, 0);
  const capOf = r => r.type === 'castle' ? CFG.CAP.castle : r.city ? CFG.CAP.city : CFG.CAP.land;
  function hop(S, a, b) { if (a === b) return 0; const seen = new Set([a]); let fr = [a], d = 0; while (fr.length) { d++; const nx = []; for (const x of fr) for (const y of S.regions[x].nb) { if (y === b) return d; if (!seen.has(y)) { seen.add(y); nx.push(y); } } fr = nx; } return 99; }

  // ---------- البداية ----------
  function setup(map, teams, opts = {}) {
    const regions = map.regions.map(r => ({ id: r.id, name: r.name, type: r.type, land: r.land, coast: !!(r.coast || r.land), nb: r.nb.slice(), at: r.at,
      owner: null, army: 0, wall: false, cat: false, city: r.type === 'capital', landmark: r.treasure || null, oldCap: null }));
    const S = { mode: 'armies', cfg: CFG, seed: opts.seed | 0, week: 0, month: 0, regions, events: [], round: null, offer: null, done: false, winner: null, tie: null,
      teams: teams.map((t, i) => ({ id: i, name: t.name, color: t.color, cap: map.caps[i], gold: CFG.START_GOLD,
        stats: { wins: 0, lost: 0, holds: 0, attacks: 0, expands: 0, charges: 0, gold: 0, struck: 0, fell: 0, capLost: 0, capTaken: 0, bought: 0 } })) };
    const capOf = new Set(map.caps);
    teams.forEach((_, i) => { const c = regions[map.caps[i]]; c.owner = i; c.army = CFG.CAP_ARMY; });
    // العاصمة + أرضان ملاصقتان (بالدور، فلا يأخذ فريق نصيب جاره)
    for (let k = 0; k < CFG.START_LANDS; k++) teams.forEach((_, i) => {
      const c = regions[map.caps[i]], free = c.nb.map(j => regions[j]).filter(r => r.owner == null && !r.land && r.type !== 'castle' && !capOf.has(r.id) && r.type !== 'port');
      const pick = free.sort((a, b) => a.nb.filter(j => capOf.has(j)).length - b.nb.filter(j => capOf.has(j)).length || a.id - b.id)[0];
      if (pick) { pick.owner = i; pick.army = CFG.START_ARMY; }
    });
    // المعالم: المنجم والمحجر في الجزيرتين (أو في الوسط إن لم توجدا)، والمرصد أبعد ما يكون عن العواصم، والموانئ
    const distCap = r => Math.min(...map.caps.map(c => hop(S, c, r.id)));
    const pickLm = (types, lm) => { const c = regions.filter(r => types.includes(r.type) && r.owner == null && !r.land && !r.landmark).sort((a, b) => distCap(b) - distCap(a) || a.id - b.id)[0]; if (c) c.landmark = lm; };
    if (!regions.some(r => r.landmark === 'goldmine')) pickLm(['mine'], 'goldmine');
    if (!regions.some(r => r.landmark === 'bigquarry')) pickLm(['quarry'], 'bigquarry');
    pickLm(['quarry', 'mine', 'village'], 'observatory');
    regions.filter(r => r.type === 'port' && r.owner == null).forEach(r => { r.landmark = 'port'; });
    // الحاميات المحايدة: القلعة بسورها، والمعالم
    regions.forEach(r => { if (r.owner != null) return; if (r.type === 'castle') { r.army = CFG.NEUTRAL.castle; r.wall = true; } else if (r.landmark === 'port') r.army = CFG.NEUTRAL.port; else if (r.landmark) r.army = CFG.NEUTRAL.landmark; else if (r.land) r.army = CFG.NEUTRAL.isle; });
    log(S, { t: 'start', teams: S.teams.length });
    return S;
  }

  // ---------- الأسعار ----------
  function priceOf(S, t, k) {
    let p = CFG.PRICE[k]; const o = S.offer;
    if (o && o.cheap === k) p -= CFG.DELTA[k]; if (o && o.dear === k) p += CFG.DELTA[k];
    if (k === 'wall' && ownsLm(S, t, 'bigquarry')) p = Math.ceil(p * CFG.QUARRY_WALL);
    if (o && o.cheap === k && ownsLm(S, t, 'port')) p -= 1; // صاحب الميناء يشتري من التاجر بسعر أفضل
    return Math.max(1, p);
  }

  // ---------- ما يصير إليه حال الفريق بعد شرائه ونقله (قبل الكشف) ----------
  function project(S, t, P = {}) {
    const T = S.teams[t], st = { gold: T.gold, army: {}, wall: {}, cat: {}, sol: 0, moves: 0, err: null };
    const A = id => st.army[id] != null ? st.army[id] : S.regions[id].army, own = id => S.regions[id] && S.regions[id].owner === t;
    const fail = m => { st.err = m; return st; };
    for (const b of P.buys || []) {
      if (!own(b.r)) return fail('الشراء على أرضك فقط');
      const r = S.regions[b.r];
      if (b.k === 'sol') {
        const n = b.n | 0; if (n < 1) return fail('عدد غير صحيح'); if (!unlocked(S, 'sol')) return fail('التجنيد لم ينفتح');
        if (st.sol + n > CFG.BUY_MAX) return fail('أقصى التجنيد في الأسبوع ' + CFG.BUY_MAX);
        if (A(b.r) + n > capOf(r)) return fail('الأرض لا تسع أكثر من ' + capOf(r));
        const c = priceOf(S, t, 'sol') * n; if (c > st.gold) return fail('الذهب لا يكفي'); st.gold -= c; st.sol += n; st.army[b.r] = A(b.r) + n;
      } else if (b.k === 'wall' || b.k === 'cat') {
        if (!unlocked(S, b.k)) return fail(b.k === 'wall' ? 'الأسوار لم تنفتح' : 'المنجنيق لم ينفتح');
        if (r[b.k] || st[b.k][b.r]) return fail(b.k === 'wall' ? 'فيها سور' : 'فيها منجنيق');
        const c = priceOf(S, t, b.k); if (c > st.gold) return fail('الذهب لا يكفي'); st.gold -= c; st[b.k][b.r] = true;
      } else return fail('شراء غير معروف');
    }
    for (const m of P.moves || []) {
      const n = m.n | 0; if (!unlocked(S, 'move')) return fail('النقل لم ينفتح');
      if (++st.moves > CFG.MOVES) return fail('نقلتان في الأسبوع فقط');
      if (!own(m.from) || !own(m.to) || m.from === m.to) return fail('النقل بين أراضيك');
      if (!S.regions[m.from].nb.includes(m.to)) return fail('النقل إلى أرض مجاورة');
      if (n < 1 || A(m.from) - n < 1) return fail('يبقى في الأرض حارس');
      if (A(m.to) + n > capOf(S.regions[m.to])) return fail('الأرض لا تسع أكثر من ' + capOf(S.regions[m.to]));
      st.army[m.from] = A(m.from) - n; st.army[m.to] = A(m.to) + n;
    }
    st.A = A; return st;
  }
  const canExpand = (S, t, id) => { const r = S.regions[id]; return !!r && r.owner == null && r.army === 0 && unlocked(S, 'expand') && r.nb.some(j => S.regions[j].owner === t); };
  // سبب منع الهجوم، أو null إن جاز
  function attackBlock(S, t, from, to, sea, A) {
    const F = S.regions[from], X = S.regions[to]; if (!F || !X) return 'أرض غير معروفة';
    if (!unlocked(S, 'attack')) return 'الهجوم لم ينفتح'; if (F.owner !== t) return 'تهاجم من أرضك'; if (X.owner === t) return 'هذه أرضك';
    if (X.owner == null && X.army === 0) return 'أرض خالية: خذها بالتوسّع';
    if ((A ? A(from) : F.army) < CFG.MIN_ATTACK) return 'الهجوم من أرض فيها ' + CFG.MIN_ATTACK + ' جنود فأكثر';
    if (sea) { if (!unlocked(S, 'sea')) return 'الإنزال البحري لم ينفتح'; if (F.landmark !== 'port') return 'الإبحار من الميناء'; if (!X.coast) return 'ليست على الساحل'; }
    else if (!F.nb.includes(to)) return 'ليست مجاورة';
    if (X.type === 'castle' && !unlocked(S, 'castle')) return 'القلعة تنفتح في شهر الحصار';
    if (X.owner != null) { if (lands(S, X.owner).length === 1) return 'المعقل الأخير لا يسقط'; if (isSeat(S, X) && !unlocked(S, 'capital')) return 'العواصم لم تنفتح'; }
    return null;
  }
  function validate(S, t, P = {}) {
    const st = project(S, t, P); if (st.err) return st.err; const a = P.act || { k: 'charge' };
    if (a.k === 'charge') return null;
    if (a.k === 'expand') return canExpand(S, t, a.r) ? null : 'لا تصل إليها';
    if (a.k === 'attack') return attackBlock(S, t, a.from, a.to, !!a.sea, st.A);
    return 'عمل غير معروف';
  }
  // كل ما يجوز للفريق الآن (للجوال وللمحاكاة)، بعد احتساب ما اختاره من شراء ونقل
  function options(S, t, P = {}) {
    const st = project(S, t, P), A = st.A || (id => S.regions[id].army), mine = lands(S, t), out = { gold: st.gold, err: st.err, expand: [], attack: [], price: { sol: priceOf(S, t, 'sol'), wall: priceOf(S, t, 'wall'), cat: priceOf(S, t, 'cat') },
      solLeft: CFG.BUY_MAX - st.sol, movesLeft: CFG.MOVES - st.moves, can: { sol: unlocked(S, 'sol'), wall: unlocked(S, 'wall'), cat: unlocked(S, 'cat'), move: unlocked(S, 'move'), attack: unlocked(S, 'attack'), sea: unlocked(S, 'sea'), castle: unlocked(S, 'castle'), capital: unlocked(S, 'capital') } };
    S.regions.forEach(r => { if (canExpand(S, t, r.id)) out.expand.push(r.id); });
    mine.forEach(F => { if (A(F.id) < CFG.MIN_ATTACK) return;
      F.nb.forEach(j => { if (!attackBlock(S, t, F.id, j, false, A)) out.attack.push({ from: F.id, to: j }); });
      if (F.landmark === 'port' && unlocked(S, 'sea')) S.regions.forEach(X => { if (X.coast && !F.nb.includes(X.id) && !attackBlock(S, t, F.id, X.id, true, A)) out.attack.push({ from: F.id, to: X.id, sea: true }); }); });
    return out;
  }

  // ---------- الجولة ----------
  function startRound(S) { if (S.done) throw new Error('انتهت المسابقة'); if (S.round) throw new Error('الجولة جارية'); S.round = { stage: 'decide', plans: {}, battles: [], q: 0, nQ: 0 }; log(S, { t: 'round' }); return S.round; }
  function plan(S, t, P) {
    const R = S.round; if (!R || R.stage !== 'decide') throw new Error('ليس وقت القرار');
    const e = validate(S, t, P); if (e) throw new Error(e);
    const a = P.act || { k: 'charge' };
    R.plans[t] = { act: a.k === 'attack' ? { k: 'attack', from: a.from, to: a.to, sea: !!a.sea } : a.k === 'expand' ? { k: 'expand', r: a.r } : { k: 'charge' },
      buys: (P.buys || []).map(b => b.k === 'sol' ? { k: 'sol', r: b.r, n: b.n | 0 } : { k: b.k, r: b.r }), moves: (P.moves || []).map(m => ({ from: m.from, to: m.to, n: m.n | 0 })) };
    return R.plans[t];
  }
  const nearestOwn = (S, t, from) => { const L = lands(S, t); if (!L.length) return null; return L.map(r => [hop(S, from, r.id), -r.army, r.id]).sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2])[0][2]; };
  function retreat(S, s, why) { if (s.n <= 0 || s.out) { s.out = true; return; } const home = S.regions[s.from].owner === s.team ? s.from : nearestOwn(S, s.team, s.from); S.regions[home].army += s.n; log(S, { t: 'retreat', team: s.team, to: home, n: s.n, why: why || 'held' }); s.n = 0; s.out = true; }

  // الكشف: تُطبَّق القرارات كلها دفعة واحدة. الشراء ثم النقل ثم التوسّع ثم الزحف
  function reveal(S) {
    const R = S.round; if (!R || R.stage !== 'decide') throw new Error('ليس وقت الكشف');
    const n = S.teams.length;
    S.teams.forEach(T => { const P = R.plans[T.id]; if (!P || validate(S, T.id, P)) { R.plans[T.id] = { act: { k: 'charge' }, buys: [], moves: [], auto: true }; } });
    S.teams.forEach(T => { const P = R.plans[T.id], t = T.id;
      P.buys.forEach(b => { const r = S.regions[b.r], c = priceOf(S, t, b.k) * (b.k === 'sol' ? b.n : 1); T.gold -= c; if (b.k === 'sol') { r.army += b.n; T.stats.bought += b.n; } else r[b.k] = true; log(S, { t: 'buy', team: t, k: b.k, r: b.r, n: b.k === 'sol' ? b.n : 1, cost: c }); });
      P.moves.forEach(m => { S.regions[m.from].army -= m.n; S.regions[m.to].army += m.n; log(S, { t: 'move', team: t, from: m.from, to: m.to, n: m.n }); }); });
    // التوسّع: إن أراد الأرضَ أكثر من فريق أخذها أقلّهم أرضًا، ومن سُبق صار عمله شحنًا
    const cnt = S.teams.map(T => lands(S, T.id).length), sc = S.teams.map(T => score(S, T.id)), rot = t => (t - S.week % n + n) % n, want = {};
    S.teams.forEach(T => { const a = R.plans[T.id].act; if (a.k === 'expand') (want[a.r] = want[a.r] || []).push(T.id); });
    Object.keys(want).map(Number).sort((a, b) => a - b).forEach(id => { const c = want[id].slice().sort((a, b) => cnt[a] - cnt[b] || sc[a] - sc[b] || rot(a) - rot(b)), w = c[0], r = S.regions[id];
      r.owner = w; r.army = CFG.SETTLE_ARMY; S.teams[w].stats.expands++; log(S, { t: 'expand', team: w, r: id });
      c.slice(1).forEach(l => { R.plans[l].act = { k: 'charge', lost: id }; log(S, { t: 'expandLost', team: l, r: id, to: w }); }); });
    // الزحف: يخرج الجيش كله إلا حارسًا
    const atks = []; S.teams.forEach(T => { const a = R.plans[T.id].act; if (a.k !== 'attack') return; const F = S.regions[a.from], s = { team: T.id, from: a.from, to: a.to, sea: !!a.sea, n: F.army - 1, start: F.army - 1, cat: !!F.cat, lost: 0, hit: 0, out: false }; F.army = 1; T.stats.attacks++; atks.push(s); });
    const used = new Set(); let id = 0;
    atks.forEach((a, i) => { if (used.has(i)) return; const j = atks.findIndex((b, k) => k !== i && !used.has(k) && b.from === a.to && b.to === a.from); if (j < 0) return; used.add(i); used.add(j); R.battles.push({ id: id++, kind: 'field', at: [a.from, a.to], sides: [a, atks[j]], done: false, out: null }); });
    const byTo = {}; atks.forEach((a, i) => { if (!used.has(i)) (byTo[a.to] = byTo[a.to] || []).push(a); });
    Object.keys(byTo).map(Number).sort((a, b) => a - b).forEach(to => R.battles.push({ id: id++, kind: 'land', to, def: S.regions[to].owner, def0: S.regions[to].army, sides: byTo[to], done: false, out: null }));
    S.teams.forEach(T => { const a = R.plans[T.id].act; if (a.k === 'charge') T.stats.charges++; });
    R.stage = R.battles.length ? 'battle' : 'quiet'; R.nQ = R.battles.length ? CFG.QUESTIONS : CFG.QUIET_QUESTIONS; R.q = 0;
    log(S, { t: 'reveal', acts: S.teams.map(T => R.plans[T.id].act), battles: R.battles.map(B => ({ id: B.id, kind: B.kind, to: B.to, at: B.at, sides: B.sides.map(s => ({ team: s.team, from: s.from, n: s.n, sea: s.sea })) })) });
    return R;
  }

  const canFall = (S, r) => r.owner != null && lands(S, r.owner).length > 1 && !(isSeat(S, r) && !unlocked(S, 'capital'));
  function conquer(S, t, r, n) {
    const d = r.owner, T = S.teams[t], e = { t: 'conquer', team: t, from: d, r: r.id, army: n };
    const seat = d != null && S.teams[d].cap === r.id;
    if (r.army > 0) { e.guard = r.army; if (d != null) S.teams[d].stats.fell += r.army; } // حرّاس أرضٍ فني جيشها في الميدان يسقطون معها
    if (r.wall) { r.wall = false; T.gold += CFG.SALVAGE; e.salvage = CFG.SALVAGE; }
    if (r.cat) e.cat = true;
    r.owner = t; r.army = Math.max(n, Math.min(capOf(r), n + CFG.RECRUIT)); if (CFG.RECRUIT) e.recruit = r.army - n; T.stats.wins++; if (CFG.SPOILS) { T.gold += CFG.SPOILS; T.stats.gold += CFG.SPOILS; e.spoils = CFG.SPOILS; }
    if (d != null) { const D = S.teams[d]; D.stats.lost++;
      if (seat) { const c = lands(S, d).sort((x, y) => y.army - x.army || x.id - y.id)[0], loot = Math.floor(D.gold * CFG.LOOT); D.gold -= loot; T.gold += loot; D.cap = c.id; r.oldCap = d; D.stats.capLost++; T.stats.capTaken++; e.capital = { of: d, to: c.id, loot }; } }
    log(S, e); return e;
  }
  const powOf = (S, cat, extra, fin) => (CFG.POW + (cat ? CFG.CAT_POW : 0) + (extra || 0)) * fin;
  const hitOf = (pow, p, wall) => Math.round(pow * p * (wall ? CFG.WALL : 1)); // الضربة بالمعرفة لا بعدد الجيش

  // معركة على أرض: مهاجم أو أكثر على حامية الأرض
  function stepLand(S, B, p, fin) {
    const r = S.regions[B.to], d = r.owner, live = B.sides.filter(s => s.n > 0 && !s.out), o = { id: B.id, kind: 'land', to: B.to, def: d };
    const obs = d != null && (r.landmark === 'observatory' || r.nb.some(j => S.regions[j].owner === d && S.regions[j].landmark === 'observatory')) ? CFG.OBS_POW : 0;
    const pD = d == null ? (r.type === 'castle' ? CFG.CASTLE_P : CFG.NEUTRAL_P) : p(d), sD = hitOf(powOf(S, r.cat, obs, fin), pD);
    const hits = live.map(s => hitOf(powOf(S, s.cat, 0, fin), p(s.team), r.wall));
    const ord = live.map((_, i) => i).sort((a, b) => live[b].n - live[a].n || a - b), share = live.map(() => Math.floor(sD / live.length)); for (let k = 0; k < sD % live.length; k++) share[ord[k]]++;
    const panD = d != null && pD < CFG.PANIC ? CFG.PANIC_LOSS : 0, defBefore = r.army;
    o.atk = live.map((s, i) => { const pan = p(s.team) < CFG.PANIC ? CFG.PANIC_LOSS : 0, before = s.n; s.lost = Math.min(s.n, share[i] + pan); s.n -= s.lost; s.hit = hits[i]; S.teams[s.team].stats.fell += s.lost; return { team: s.team, before, lost: s.lost, n: s.n, hit: hits[i], panic: pan > 0 }; });
    const tot = hits.reduce((a, b) => a + b, 0), dl = Math.min(r.army, tot + panD); r.army -= dl;
    live.forEach((s, i) => { S.teams[s.team].stats.struck += Math.min(defBefore, hits[i]); }); if (d != null) { S.teams[d].stats.fell += dl; S.teams[d].stats.struck += live.reduce((a, s) => a + s.lost, 0); }
    Object.assign(o, { defBefore, defLost: dl, defN: r.army, defHit: sD, wall: !!r.wall, defPanic: panD > 0 });
    const alive = live.filter(s => s.n > 0);
    if (r.army <= 0) {
      const last = d != null && !canFall(S, r);
      if (!alive.length || last) { r.army = 1; o.defN = 1; o.defLost = dl - 1; if (d != null) S.teams[d].stats.fell--; alive.forEach(s => retreat(S, s, 'held')); if (d != null) S.teams[d].stats.holds++; B.done = true; B.out = { t: 'held', last }; }
      else { const cnt = t => lands(S, t).length, w = alive.slice().sort((a, b) => b.n - a.n || b.hit - a.hit || cnt(a.team) - cnt(b.team) || a.team - b.team)[0]; alive.forEach(s => { if (s !== w) retreat(S, s, 'beaten'); });
        const e = conquer(S, w.team, r, w.n); w.n = 0; w.out = true; B.done = true; B.out = { t: 'conquer', team: w.team, capital: e.capital || null }; }
    } else if (!alive.length) { if (d != null) S.teams[d].stats.holds++; B.done = true; B.out = { t: 'repelled' }; }
    o.out = B.out; return o;
  }
  // التقاء جيشين زحف كلٌّ منهما على أرض الآخر: معركة واحدة على الحد، ومن فني جيشه سقطت أرضه
  function stepField(S, B, p, fin) {
    const [a, b] = B.sides, sa = hitOf(powOf(S, a.cat, 0, fin), p(a.team)), sb = hitOf(powOf(S, b.cat, 0, fin), p(b.team)), pa = p(a.team) < CFG.PANIC ? CFG.PANIC_LOSS : 0, pb = p(b.team) < CFG.PANIC ? CFG.PANIC_LOSS : 0;
    const o = { id: B.id, kind: 'field', at: B.at, atk: [] };
    [[a, sb + pa, sa, pa], [b, sa + pb, sb, pb]].forEach(([s, loss, hit, pan]) => { const before = s.n; s.lost = Math.min(s.n, loss); s.n -= s.lost; s.hit = hit; S.teams[s.team].stats.fell += s.lost; o.atk.push({ team: s.team, before, lost: s.lost, n: s.n, hit, panic: pan > 0 }); });
    S.teams[a.team].stats.struck += b.lost; S.teams[b.team].stats.struck += a.lost;
    if (a.n <= 0 && b.n <= 0) { a.out = b.out = true; B.done = true; B.out = { t: 'both' }; }
    else if (a.n <= 0 || b.n <= 0) { const w = a.n > 0 ? a : b, l = w === a ? b : a, land = S.regions[l.from]; l.out = true;
      if (land.owner === l.team && canFall(S, land)) { const e = conquer(S, w.team, land, w.n); w.n = 0; w.out = true; B.out = { t: 'conquer', team: w.team, r: land.id, capital: e.capital || null }; }
      else { retreat(S, w, 'won'); B.out = { t: 'fieldWin', team: w.team }; }
      B.done = true; }
    o.out = B.out; return o;
  }
  // سؤال واحد للجميع. ratios[t] = نسبة من أصاب في الفريق. المحارب إجاباته ضربات، وغيره ذهب (والشاحن ضعفه)
  function ask(S, ratios) {
    const R = S.round; if (!R || R.stage === 'decide') throw new Error('لم تُكشف القرارات'); if (R.q >= R.nQ) throw new Error('انتهت أسئلة الجولة');
    const fin = unlocked(S, 'final') ? CFG.FINAL_MULT : 1, p = t => clamp01(ratios[t]);
    const fighting = new Set(); R.battles.forEach(B => { if (!B.done) B.sides.forEach(s => { if (s.n > 0 && !s.out) fighting.add(s.team); }); });
    const out = { t: 'ask', q: R.q, ratios: S.teams.map(T => p(T.id)), battles: [], gold: [] };
    R.battles.forEach(B => { if (!B.done) out.battles.push(B.kind === 'field' ? stepField(S, B, p, fin) : stepLand(S, B, p, fin)); });
    S.teams.forEach(T => { const a = R.plans[T.id].act; let g = Math.round(CFG.GOLD_Q * p(T.id)); if (fighting.has(T.id)) g = Math.round(g * CFG.ATTACK_GOLD); else if (a.k === 'charge') g *= CFG.CHARGE_MULT; T.gold += g; T.stats.gold += g; out.gold.push(g); });
    R.q++; log(S, out); return out;
  }
  function withdraw(S, t) { // المهاجم يسحب جيشه قبل السؤال التالي
    const R = S.round, B = R && R.battles.find(x => !x.done && x.sides.some(s => s.team === t && s.n > 0 && !s.out)); if (!B) throw new Error('لا معركة لك');
    if (B.kind === 'field') { B.sides.forEach(s => retreat(S, s, 'withdraw')); B.done = true; B.out = { t: 'withdraw', team: t }; }
    else { retreat(S, B.sides.find(s => s.team === t), 'withdraw'); if (!B.sides.some(s => s.n > 0 && !s.out)) { B.done = true; B.out = { t: 'withdraw', team: t }; const d = S.regions[B.to].owner; if (d != null) S.teams[d].stats.holds++; } }
    log(S, { t: 'withdraw', team: t, battle: B.id }); return B;
  }
  function concede(S, t) { // المدافع يترك الأرض وينجو جيشه إلى أرض مجاورة له
    const R = S.round, B = R && R.battles.find(x => !x.done && x.kind === 'land' && S.regions[x.to].owner === t); if (!B) throw new Error('لا أرض لك تحت الهجوم');
    const r = S.regions[B.to]; if (isSeat(S, r)) throw new Error('العاصمة لا تُترك'); if (!canFall(S, r)) throw new Error('المعقل الأخير لا يُترك');
    const dest = r.nb.map(j => S.regions[j]).filter(x => x.owner === t).sort((a, b) => b.army - a.army || a.id - b.id)[0]; if (!dest) throw new Error('لا أرض مجاورة لك');
    const alive = B.sides.filter(s => s.n > 0 && !s.out), w = alive.slice().sort((a, b) => b.n - a.n || a.team - b.team)[0];
    dest.army += r.army; log(S, { t: 'concede', team: t, r: r.id, to: dest.id, n: r.army }); r.army = 0;
    alive.forEach(s => { if (s !== w) retreat(S, s, 'beaten'); }); conquer(S, w.team, r, w.n); w.n = 0; w.out = true; B.done = true; B.out = { t: 'conquer', team: w.team, conceded: true }; return B;
  }
  function endRound(S) {
    const R = S.round; if (!R || R.stage === 'decide') throw new Error('لم تُكشف القرارات');
    R.battles.forEach(B => { if (B.done) return; B.sides.forEach(s => retreat(S, s, 'held')); B.done = true;
      if (B.kind === 'land') { const d = S.regions[B.to].owner; if (d != null) S.teams[d].stats.holds++; B.out = { t: 'held' }; } else B.out = { t: 'draw' };
      log(S, { t: 'battleEnd', id: B.id, kind: B.kind, to: B.to, out: B.out }); });
    S.regions.forEach(r => { if (r.owner == null) return; const inc = r.landmark === 'goldmine' ? CFG.INCOME.goldmine : r.type === 'castle' ? CFG.INCOME.castle : 0; if (inc) { S.teams[r.owner].gold += inc; S.teams[r.owner].stats.gold += inc; } });
    const sum = { t: 'roundEnd', scores: S.teams.map(T => score(S, T.id)), gold: S.teams.map(T => T.gold), battles: R.battles.map(B => ({ id: B.id, kind: B.kind, to: B.to, out: B.out })) };
    S.week++; S.round = null; log(S, sum); return sum;
  }

  // ---------- الشهور: المدد وسفينة التاجر ----------
  function setMonth(S, i) {
    if (S.round) throw new Error('الجولة جارية'); S.month = i; const M = CFG.MONTHS[i], e = log(S, { t: 'month', key: M.key, name: M.name, unlock: M.unlock });
    if (i > 0 && M.key !== 'crown') {
      let o = CFG.OFFERS[(S.seed + i) % CFG.OFFERS.length]; /* التاجر لا يعرض ما لم ينفتح بعد: يُؤخذ أول عرض تالٍ كلا طرفيه متاح */ for (let k = 0; k < CFG.OFFERS.length; k++) { const c = CFG.OFFERS[(S.seed + i + k) % CFG.OFFERS.length]; if (unlocked(S, c[0]) && unlocked(S, c[1])) { o = c; break; } } S.offer = { cheap: o[0], dear: o[1] }; log(S, { t: 'merchant', cheap: o[0], dear: o[1] });
      const cnt = S.teams.map(T => lands(S, T.id).length), mn = Math.min(...cnt), mx = Math.max(...cnt);
      // المدد: كل أرض تجنّد من أهلها، والعاصمة تزيد، وأقل الفرق أرضًا يُعان
      S.teams.forEach(T => { const aid = mn < mx && cnt[T.id] === mn ? CFG.REINF_AID : 0, cap = CFG.REINF_BASE + aid; const add = (r, k) => { const x = Math.max(0, Math.min(k, capOf(r) - r.army)); r.army += x; return x; }; let got = 0; lands(S, T.id).forEach(r => { got += add(r, CFG.REINF_PER); }); got += add(S.regions[T.cap], cap); log(S, { t: 'reinf', team: T.id, r: T.cap, per: CFG.REINF_PER, lands: cnt[T.id], cap, aid, n: got }); });
    }
    return e;
  }
  // جائزة البيني تُعطى ولو فوق السعة
  function bonus(S, t, o) { const T = S.teams[t]; if (o.sol) S.regions[T.cap].army += o.sol; if (o.gold) { T.gold += o.gold; T.stats.gold += o.gold; } log(S, { t: 'bonus', team: t, sol: o.sol || 0, gold: o.gold || 0 }); }

  // ---------- النهاية ----------
  function finish(S) {
    if (S.round) throw new Error('الجولة جارية'); const sc = S.teams.map(T => score(S, T.id)), top = Math.max(...sc), tied = S.teams.filter(T => sc[T.id] === top).map(T => T.id);
    if (tied.length === 1) { S.done = true; S.winner = tied[0]; log(S, { t: 'end', winner: tied[0], scores: sc }); } else { S.tie = { teams: tied, pts: {} }; log(S, { t: 'tie', teams: tied }); }
    return S.done ? { winner: S.winner } : { tie: tied };
  }
  function tiePoint(S, team) { const T = S.tie; if (!T) throw new Error('لا تعادل'); if (!T.teams.includes(team)) throw new Error('ليس من المتعادلين'); T.pts[team] = (T.pts[team] || 0) + 1;
    if (T.pts[team] >= CFG.TIE_WINS) { S.done = true; S.winner = team; S.tiePts = T.pts; S.tie = null; log(S, { t: 'end', winner: team, tiebreak: true }); } return S.done; }
  function ranking(S) { const tp = S.tiePts || {}, win = t => (S.done && S.winner === t ? 1 : 0);
    return S.teams.map(T => ({ team: T.id, name: T.name, score: score(S, T.id), lands: lands(S, T.id).length, soldiers: soldiers(S, T.id), gold: T.gold })).sort((a, b) => win(b.team) - win(a.team) || b.score - a.score || (tp[b.team] || 0) - (tp[a.team] || 0) || b.soldiers - a.soldiers || b.gold - a.gold || a.team - b.team); }

  // ---------- فحص سلامة الحالة (للاختبار العشوائي) ----------
  function check(S) {
    const err = [], n = S.teams.length, int = v => Number.isInteger(v);
    S.regions.forEach(r => { if (!int(r.army) || r.army < 0) err.push('جيش غير صحيح في ' + r.id); if (r.owner != null && (r.owner < 0 || r.owner >= n)) err.push('مالك غير معروف ' + r.id);
      if (r.owner != null && r.army < 1) err.push('أرض مملوكة بلا حارس ' + r.id); if (r.owner == null && r.army > 0 && !r.landmark && r.type !== 'castle' && !r.land) err.push('حامية محايدة في أرض عادية ' + r.id);
      if (typeof r.wall !== 'boolean' || typeof r.cat !== 'boolean') err.push('سور أو منجنيق غير صحيح ' + r.id); });
    S.teams.forEach(T => { if (!int(T.gold) || T.gold < 0) err.push('ذهب غير صحيح للفريق ' + T.id); const L = lands(S, T.id); if (!L.length) err.push('فريق بلا أرض ' + T.id); if (S.regions[T.cap].owner !== T.id) err.push('عاصمة الفريق ليست له ' + T.id); });
    if (S.regions.filter(r => r.type === 'castle').length !== 1) err.push('القلعة');
    if (S.round) S.round.battles.forEach(B => B.sides.forEach(s => { if (!int(s.n) || s.n < 0) err.push('جيش زاحف غير صحيح'); if (B.done && s.n > 0) err.push('جيش بقي في الميدان بعد الحسم'); }));
    if (S.done && (S.winner == null || S.winner < 0 || S.winner >= n)) err.push('فائز غير معروف');
    return err;
  }

  G.RayatArmies = { CFG, setup, priceOf, project, validate, options, canExpand, capOf, attackBlock, startRound, plan, reveal, ask, withdraw, concede, endRound, setMonth, bonus, finish, tiePoint, ranking, score, soldiers, lands, check, clone, hop, unlocked, isSeat, ownsLm };
  if (typeof module !== 'undefined') module.exports = G.RayatArmies;
})(typeof window !== 'undefined' ? window : globalThis);
