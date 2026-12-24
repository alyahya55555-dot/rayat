/* حرب الجيوش — تسلسل المسابقة عند المشرف (المشرف هو المرجع). القواعد نفسها في game/armies.js، وهذا الملف يدير الوقت والمراحل:
   انتظار ← افتتاح ← بطاقة الشهر ← [ قرار سرّي ← كشف ← زحف ← (سؤال ← نتيجته وضرباته) × أسئلة الجولة ← ختام الجولة ] … ← فاصلة بالجرس عند التعادل ← تتويج.
   يعمل في المتصفح وفي node (الاختبار: test/armies.game.test.js). */
(function (G) {
  'use strict';
  const RA = () => G.RayatArmies, SEC = 1000, MINUTE = 60000;
  // المدد بالثواني. مشاهد شاشة العرض (intro, month, reveal, march, answer, retreat, roundEnd) تنتهي بإشارة الشاشة إن وُجدت، وإلا بمدتها هذه
  const DUR = { intro: 7, month: 9, monthMore: 3.5, decide: 40, decideNew: 15, more: 15, reveal: 6.5, march: 6.5, question: 20, answer: 4.2, volley: 4.2, fall: 5.5, swap: 4.5, retreat: 3, roundEnd: 6.5, buzz: 15, buzz2: 10, pick: 12, tieRes: 3.2, biniWin: 6 };
  // دقائق كل شهر من الخمسة (والتتويج خارجها): الخطط نفسها التي قاستها المحاكاة (game/armies-sim.js)
  const PLANS = { 40: [5, 8, 10, 10, 5], 50: [6, 10, 12, 13, 7], 60: [7, 12, 15, 16, 8], 90: [10, 18, 23, 25, 12] };
  const LEVELS = { easy: 'سهل', med: 'متوسط', hard: 'صعب', xhard: 'صعب جدًا' };
  const HARD_P = [.1, .3, .5, .7, .85]; // احتمال السؤال الأصعب في كل شهر (الأسئلة تصعب مع الشهور)
  const ROUND_MIN = 45;   // لا تبدأ جولة جديدة في الشهر إن بقي منه أقل من هذا (ثوانٍ)
  const CLOSE_MAX = 3;    // أقصى ما يُعرض مقرَّبًا من معارك الجولة، والباقي يُحسم على الخريطة كاملة
  const READ_S = 3, BUZZ_WIN = 400, BUZZ_COMP = 1000; // الجرس العادل كما في رايات
  const BINI = { sol: 1, gold: 2 }; // جائزة البيني لكل درجة مضاعف: جندي إلى العاصمة وذهبتان
  const SCENES = ['intro', 'month', 'reveal', 'march', 'answer', 'retreat', 'roundEnd'];
  // ذاكرة الأسئلة المعروضة مشتركة مع رايات على حاسوب المشرف، فلا يتكرر سؤال بين المسابقتين حتى تنفد أسئلة مستواه
  const SEEN_KEY = 'rayat.seen.v1', memSeen = { ids: [] };
  const seenLoad = () => { try { const ls = G.localStorage; if (ls) { const v = JSON.parse(ls.getItem(SEEN_KEY) || '[]'); if (Array.isArray(v)) return v; } } catch (e) { } return memSeen.ids; };
  const seenSave = ids => { memSeen.ids = ids; try { const ls = G.localStorage; if (ls) ls.setItem(SEEN_KEY, JSON.stringify(ids)); } catch (e) { } };
  const int = v => Number.isInteger(v);

  class ArmiesGame {
    constructor(o = {}) {
      this.now = o.now || (() => Date.now()); this.bank = o.bank || []; this.binis = o.binis || []; this.rnd = o.rnd || Math.random;
      this.s = { v: 0, mode: 'armies', code: o.code || String(1000 + Math.floor(Math.random() * 9000)), stage: 'lobby', level: LEVELS[o.level] ? o.level : 'med',
        teams: (o.teams || []).map((t, i) => ({ id: i, name: t.name, color: t.color })), players: {}, roles: {}, mapSeed: o.mapSeed || 7, total: PLANS[o.total] ? +o.total : 60, tplan: null, extra: 0, endAfter: false,
        startedAt: 0, endedAt: 0, paused: null, pOff: 0, deadline: 0, dur: 0, used: [], q: null, qN: 0, answers: {}, res: null, ev: null, evSeq: 0, draft: {}, more: 0, wd: {}, close: [], log: [], bini: null, biniNext: null, binisOn: o.binisOn !== false, tie: null, winner: null, fresh: false, skipSeq: 0 };
      this.S = null; this.M = null; this.onChange = () => { };
    }
    // ---------- مساعدات ----------
    changed() { this.s.v++; this.onChange(); }
    /* ساعة اللعب: تتجمد أثناء الإيقاف المؤقت، فتتجمد معها كل المؤقتات والشهور */
    t() { const s = this.s, n = this.now(); return n - (s.pOff || 0) - (s.paused ? n - s.paused.at : 0); }
    setTimer(sec) { this.s.dur = sec * SEC; this.s.deadline = this.t() + sec * SEC; }
    left() { return Math.max(0, this.s.deadline - this.t()); }
    /* مشهد على شاشة العرض: إن وُجدت شاشة ننتظر إشارتها «انتهى المشهد» (ومهلة أطول احتياطًا)، وإلا فالمدة الاسمية */
    sceneTimer(d) { const wait = !!(this.hasDisplay && this.hasDisplay()); this.s.sceneNom = d; this.setTimer(wait ? d * 1.7 + 5 : d); }
    ackKey() { const s = this.s; return SCENES.includes(s.stage) && s.ev ? s.stage + ':' + s.ev.id : null; }
    sceneAck(key) { const s = this.s; if (s.paused || !key || key !== this.ackKey() || !s.deadline) return; const min = s.stage === 'roundEnd' ? 3500 : 0, done = s.dur - this.left(); s.deadline = Math.min(s.deadline, this.t() + Math.max(250, min - done)); this.changed(); }
    say(text) { const s = this.s; s.log.push({ t: this.t(), text }); if (s.log.length > 80) s.log.shift(); }
    tn(t) { return this.s.teams[t] ? this.s.teams[t].name : ''; }
    rn(id) { return this.S && this.S.regions[id] ? this.S.regions[id].name : ''; }
    members(t) { const P = this.s.players; return Object.keys(P).filter(pid => P[pid].team === t).sort((a, b) => P[a].at - P[b].at || (a < b ? -1 : 1)); }
    onlineOf(t) { return this.members(t).filter(pid => this.s.players[pid].online !== false); }

    // ---------- الدخول والأدوار ----------
    join(pid, name, want) {
      const s = this.s; name = ArmiesGame.safeName(name).slice(0, 24) || 'مشارك'; let p = s.players[pid];
      if (!p) { let team = want != null && s.teams[want] ? +want : null; if (team == null) { const c = s.teams.map(T => this.members(T.id).length); team = c.indexOf(Math.min(...c)); }
        p = s.players[pid] = { name, team, online: true, at: Object.keys(s.players).length + 1, ok: 0, n: 0 }; this.fixRoles(); this.changed(); }
      else { let ch = false; if (p.name !== name) { p.name = name; ch = true; } if (p.online === false) { p.online = true; ch = true; }
        if (s.stage === 'lobby' && want != null && s.teams[want] && p.team !== +want) { p.team = +want; ch = true; } if (ch) { this.fixRoles(); this.changed(); } }
      return p;
    }
    offline(pid) { const s = this.s, p = s.players[pid]; if (!p || p.online === false) return; p.online = false; this.fixRoles(); this.changed(); this.hurry(); }
    moveTo(pid, team) { const s = this.s, p = s.players[pid]; if (!p || !s.teams[team] || p.team === +team) return; p.team = +team; this.fixRoles(); this.changed(); }
    /* الأدوار الثلاثة تدور كل شهر بترتيب الانضمام: القائد يختار العمل، وأمين الخزينة يشتري، وقائد الجيش ينقل الجنود.
       الفريق الصغير: عضو واحد يتولاها كلها، وعضوان يتقاسمانها (القائد ومعه الجيش، وزميله الخزينة). */
    assignRoles(rot) { const s = this.s; s.rot = rot; s.teams.forEach(T => { const m = this.onlineOf(T.id), n = m.length; if (!n) return; const k = rot % n; s.roles[T.id] = { lead: m[k], gold: m[(k + 1) % n], army: m[(k + 2) % n] }; }); }
    // من انقطع أو خرج من الفريق خلفه زميل متصل (من لا دور له أولًا)
    fixRoles() { const s = this.s; s.teams.forEach(T => { const m = this.onlineOf(T.id), R = s.roles[T.id] || (s.roles[T.id] = { lead: null, gold: null, army: null }); if (!m.length) return;
      ['lead', 'gold', 'army'].forEach(k => { if (m.includes(R[k])) return; const used = [R.lead, R.gold, R.army].filter(x => m.includes(x)); R[k] = m.find(x => !used.includes(x)) || (k !== 'lead' && m.includes(R.lead) ? R.lead : m[0]); });
      if (m.length === 1) R.lead = R.gold = R.army = m[0]; }); }
    setRole(team, role, pid) { const s = this.s, R = s.roles[team], p = s.players[pid]; if (!R || !p || p.team !== +team || !['lead', 'gold', 'army'].includes(role)) return; const old = R[role], had = ['lead', 'gold', 'army'].find(k => R[k] === pid); R[role] = pid; if (had && had !== role && this.members(+team).length >= 3) R[had] = old; this.fixRoles(); this.changed(); }
    roleOf(pid) { const p = this.s.players[pid]; if (!p) return null; const r = this.s.roles[p.team] || {}; return { team: p.team, lead: r.lead === pid, gold: r.gold === pid, army: r.army === pid }; }

    // ---------- البداية وساعة المسابقة ----------
    start() { const s = this.s; if (s.stage !== 'lobby' || s.teams.length < 2) return;
      this.M = G.RayatMap.build(s.teams.length, s.mapSeed); this.S = RA().setup(this.M, s.teams, { seed: s.mapSeed });
      s.startedAt = this.t(); s.tplan = PLANS[s.total].slice(); s.extra = 0; s.endAfter = false; this.assignRoles(0); this.fixRoles();
      s.stage = 'intro'; s.ev = { id: ++s.evSeq, k: 'intro' }; this.say('بدأت المسابقة'); this.sceneTimer(DUR.intro); this.changed(); }
    setTotal(m) { const s = this.s; if (s.stage !== 'lobby' || !PLANS[m]) return; s.total = +m; this.changed(); }
    plan() { return this.s.tplan || PLANS[this.s.total]; }
    bound(i) { return this.s.startedAt + this.plan().slice(0, i + 1).reduce((a, b) => a + b, 0) * MINUTE; }
    gameEnd() { return this.bound(this.plan().length - 1); }
    timeInfo() { const s = this.s, total = this.plan().reduce((a, b) => a + b, 0); if (!s.startedAt) return { total: s.total, el: 0, rem: s.total * MINUTE, started: false };
      const t = s.stage === 'crown' && s.endedAt ? s.endedAt : this.t(), mo = this.S ? Math.min(this.S.month, this.plan().length - 1) : 0;
      return { total, el: t - s.startedAt, rem: Math.max(0, this.gameEnd() - t), mLeft: Math.max(0, this.bound(mo) - t), extra: s.extra, started: true }; }
    /* تمديد: الدقائق تُزاد على الشهر الحالي وما بعده بنسبة أطوالها، فلا يتغير الرتم */
    extend(min = 5) { const s = this.s; if (!s.tplan || !this.S || s.stage === 'crown' || s.stage === 'lobby') return; const from = Math.min(this.S.month, s.tplan.length - 1), rest = s.tplan.slice(from), sum = rest.reduce((a, b) => a + b, 0);
      let left = min; rest.forEach((v, i) => { const add = i === rest.length - 1 ? left : Math.round(min * v / sum * 2) / 2; s.tplan[from + i] = v + add; left -= add; }); s.extra += min; this.say(`مُدّدت المسابقة ${min} دقائق`); this.changed(); }
    endAfterRound(on = true) { const s = this.s; if (s.stage === 'lobby' || s.stage === 'crown') return; s.endAfter = !!on; this.say(on ? 'تنتهي المسابقة بعد هذا الأسبوع' : 'أُلغي الإنهاء بعد الأسبوع'); this.changed(); }

    // ---------- الشهر ----------
    enterMonth(i) { const s = this.s, S = this.S, C = RA().CFG, before = S.regions.map(r => r.army), e0 = S.events.length; RA().setMonth(S, i); const M = C.MONTHS[i];
      if (i > 0) { this.assignRoles(i); this.fixRoles(); }
      const reinf = S.teams.map(() => 0); S.events.slice(e0).forEach(e => { if (e.t === 'reinf') reinf[e.team] = e.n; });
      s.ev = { id: ++s.evSeq, k: 'month', i, key: M.key, name: M.name, unlock: M.unlock.slice(), offer: S.offer ? { cheap: S.offer.cheap, dear: S.offer.dear } : null, reinf: i > 0 ? reinf : null, add: i > 0 ? S.regions.map((r, j) => r.army - before[j]) : null };
      s.fresh = M.unlock.length > 0; s.stage = 'month'; this.say('بدأ شهر ' + M.name); this.sceneTimer(DUR.month + (i > 0 ? DUR.monthMore : 0)); this.changed(); }

    // ---------- القرار السرّي ----------
    startRound(noBini) { const s = this.s, S = this.S; if (!noBini && s.biniNext && s.binisOn) return this.biniBegin();
      RA().startRound(S); this.fixRoles(); s.draft = {}; S.teams.forEach(T => { s.draft[T.id] = { act: { k: 'charge' }, buys: [], moves: [], ok: false, err: null }; });
      s.more = 0; s.res = null; s.q = null; s.answers = {}; s.wd = {}; s.close = []; s.ev = null; s.stage = 'decide'; this.setTimer(DUR.decide + (s.fresh ? DUR.decideNew : 0)); s.fresh = false; this.changed(); this.hurry(); }
    clean(part, v) {
      if (part === 'act') { if (!v || typeof v !== 'object') return null; if (v.k === 'expand' && int(v.r)) return { k: 'expand', r: v.r }; if (v.k === 'attack' && int(v.from) && int(v.to)) return { k: 'attack', from: v.from, to: v.to, sea: !!v.sea }; return v.k === 'charge' ? { k: 'charge' } : null; }
      if (!Array.isArray(v)) return null;
      if (part === 'buys') { const out = []; for (const b of v.slice(0, 24)) { if (!b || !int(b.r)) return null; if (b.k === 'sol' && int(b.n) && b.n > 0 && b.n <= 99) out.push({ k: 'sol', r: b.r, n: b.n }); else if (b.k === 'wall' || b.k === 'cat') out.push({ k: b.k, r: b.r }); else return null; } return out; }
      if (part === 'moves') { const out = []; for (const m of v.slice(0, 6)) { if (!m || !int(m.from) || !int(m.to) || !int(m.n) || m.n < 1) return null; out.push({ from: m.from, to: m.to, n: m.n }); } return out; }
      return null; }
    /* تعديل جزء من قرار الفريق من صاحب دوره. يُقبل إن صحّ القرار كله معه (القواعد نفسها)، وإلا يُردّ بسببه إلى صاحبه */
    edit(pid, w, part, val) { const s = this.s, S = this.S; if (s.stage !== 'decide' || !S || w !== S.week) return false; const R = this.roleOf(pid), need = { act: 'lead', buys: 'gold', moves: 'army' }[part]; if (!R || !need || !R[need]) return false;
      const D = s.draft[R.team]; if (!D || D.ok) return false; const c = this.clean(part, val); if (c == null) return false; const next = { act: D.act, buys: D.buys, moves: D.moves }; next[part] = c;
      const err = RA().validate(S, R.team, next); if (err) { D.err = { n: (D.err ? D.err.n : 0) + 1, to: pid, msg: err }; this.changed(); return false; }
      D[part] = c; this.changed(); return true; }
    confirm(pid, w, on = true) { const s = this.s, S = this.S; if (s.stage !== 'decide' || !S || w !== S.week) return; const R = this.roleOf(pid); if (!R || !R.lead) return; const D = s.draft[R.team]; if (!D || D.ok === !!on) return; D.ok = !!on; this.changed(); this.hurry(); }
    allOk() { const s = this.s; return s.teams.some(T => this.onlineOf(T.id).length) && s.teams.every(T => (s.draft[T.id] && s.draft[T.id].ok) || !this.onlineOf(T.id).length); }
    allAnswered() { const s = this.s, on = Object.keys(s.players).filter(pid => s.players[pid].online !== false); return on.length > 0 && on.every(pid => s.answers[pid] != null); }
    // لا انتظار بعد أن يفرغ الجميع: القرار إذا اعتمدته كل الفرق، والسؤال إذا أجاب كل المتصلين
    hurry() { const s = this.s; if (s.paused || !s.deadline) return; if ((s.stage === 'decide' && this.allOk()) || (s.stage === 'question' && this.allAnswered())) { const d = this.t() + (s.stage === 'decide' ? 1200 : 700); if (d < s.deadline) { s.deadline = d; this.changed(); } } }
    addTime() { const s = this.s; if (s.stage !== 'decide' || s.more >= 3) return; s.more++; s.deadline += DUR.more * SEC; s.dur += DUR.more * SEC; this.changed(); }
    revealNow() { const s = this.s; if (s.stage === 'decide') { s.deadline = this.t(); this.tick(); } }

    // ---------- الكشف والزحف ----------
    reveal() { const s = this.s, S = this.S, A = RA();
      S.teams.forEach(T => { const D = s.draft[T.id] || { act: { k: 'charge' }, buys: [], moves: [] }; try { A.plan(S, T.id, { act: D.act, buys: D.buys, moves: D.moves }); } catch (e) { try { A.plan(S, T.id, { act: { k: 'charge' }, buys: D.buys, moves: D.moves }); } catch (e2) { } } });
      const e0 = S.events.length, R = A.reveal(S), evs = S.events.slice(e0);
      R.battles.forEach(B => { if (B.kind === 'land') B.wall0 = !!S.regions[B.to].wall; }); /* السور وقت الزحف (ينهدم عند الفتح) */
      const acts = S.teams.map(T => { const a = R.plans[T.id].act, t = T.id; if (a.k === 'attack') return { team: t, k: 'attack', from: a.from, to: a.to, sea: !!a.sea };
        if (a.k === 'expand') { const from = S.regions[a.r].nb.map(j => S.regions[j]).filter(x => x.owner === t && x.id !== a.r).sort((x, y) => y.army - x.army || x.id - y.id)[0]; return { team: t, k: 'expand', from: from ? from.id : T.cap, to: a.r }; }
        return a.lost != null ? { team: t, k: 'charge', at: T.cap, lost: a.lost } : { team: t, k: 'charge', at: T.cap }; });
      const buys = S.teams.map(T => { const b = { sol: 0, wall: 0, cat: 0 }; evs.forEach(e => { if (e.t === 'buy' && e.team === T.id) b[e.k] += e.n; }); return b; });
      // المعارك الأكبر تُعرض مقرَّبة
      s.close = R.battles.map(B => ({ id: B.id, n: B.sides.reduce((a, x) => a + x.n, 0) + (B.kind === 'land' ? B.def0 : 0) })).sort((a, b) => b.n - a.n || a.id - b.id).slice(0, CLOSE_MAX).map(x => x.id).sort((a, b) => a - b);
      s.ev = { id: ++s.evSeq, k: 'reveal', acts, buys, moves: S.teams.map(T => R.plans[T.id].moves.length) }; s.draft = {}; s.stage = 'reveal';
      acts.forEach(a => { if (a.k === 'attack') this.say(`${this.tn(a.team)}: ${a.sea ? 'إنزال بحري على' : 'هجوم على'} ${this.rn(a.to)}`); }); this.sceneTimer(DUR.reveal + S.teams.length * .25); this.changed(); }
    afterReveal() { const s = this.s, R = this.S.round; if (!R.battles.length) return this.nextQuestion(); s.ev = { id: ++s.evSeq, k: 'march' }; s.stage = 'march'; this.sceneTimer(s.close.length * DUR.march + 1); this.changed(); }
    battlesPub() { const S = this.S, R = S.round; if (!R) return []; return R.battles.map(B => { const o = { id: B.id, kind: B.kind, done: !!B.done, out: B.out || null, show: this.s.close.includes(B.id), sides: B.sides.map(x => ({ team: x.team, from: x.from, n: x.n, start: x.start, sea: !!x.sea, cat: !!x.cat, out: !!x.out })) };
      if (B.kind === 'land') { o.to = B.to; o.def = B.def == null ? -1 : B.def; o.def0 = B.def0; o.wall = !!B.wall0; } else o.at = B.at; return o; }); }

    // ---------- الأسئلة ----------
    pickQuestion(diffWant) {
      const s = this.s, ORD = ['easy', 'med', 'hard', 'xhard'], near = { easy: ['easy', 'med', 'hard', 'xhard'], med: ['med', 'easy', 'hard', 'xhard'], hard: ['hard', 'xhard', 'med', 'easy'], xhard: ['xhard', 'hard', 'med', 'easy'] }[s.level] || [s.level];
      let seen = new Set(seenLoad()), q = null; const rnd = this.rnd;
      for (const lv of near) {
        const pool = this.bank.filter(x => x.level === lv && !s.used.includes(x.id)); if (!pool.length) continue;
        const want = lv === s.level ? diffWant : ORD.indexOf(lv) < ORD.indexOf(s.level) ? 3 : 1;
        let fresh = pool.filter(x => !seen.has(x.id));
        if (!fresh.length && lv === s.level) { const keep = [...seen].filter(id => !pool.some(x => x.id === id)); seenSave(keep); seen = new Set(keep); fresh = pool; }
        const tiers = [fresh.filter(x => x.d === want), fresh.filter(x => Math.abs(x.d - want) <= 1), fresh, pool.filter(x => x.d === want), pool.filter(x => Math.abs(x.d - want) <= 1), pool], c = tiers.find(t => t.length);
        /* تنويع الأبواب: الباب الأقل ظهورًا في هذه المسابقة أولًا، ولا يتكرر الباب مرتين متتاليتين */
        const tN = s.tN || (s.tN = {}), tops = [...new Set(c.map(x => x.t))], pool2 = tops.length > 1 ? tops.filter(t => t !== s.lastT) : tops, mn = Math.min(...pool2.map(t => tN[t] || 0)), pickT = pool2.filter(t => (tN[t] || 0) === mn), T = pickT[Math.floor(rnd() * pickT.length)], c2 = c.filter(x => x.t === T);
        q = c2[Math.floor(rnd() * c2.length)]; tN[T] = (tN[T] || 0) + 1; s.lastT = T; break;
      }
      if (!q) { s.used = []; const c = this.bank.filter(x => x.level === s.level), all = c.length ? c : this.bank; q = all[Math.floor(rnd() * all.length)]; }
      s.used.push(q.id); if (!seen.has(q.id)) seenSave([...seen, q.id]); return q;
    }
    nextQuestion() { const s = this.s, S = this.S, q = this.pickQuestion(this.rnd() < HARD_P[Math.min(4, S.month)] ? 3 : 2); s.qN++;
      s.q = { id: q.id, text: q.q, c: q.c.slice(), a: q.a, topic: q.t || '', f: q.f || '' }; s.answers = {}; s.res = null; s.wd = {}; s.ev = null; s.stage = 'question'; this.setTimer(DUR.question); this.changed(); }
    answer(pid, qid, choice) { const s = this.s, p = s.players[pid]; if (!p || s.stage !== 'question' || !s.q || s.q.id !== qid || s.answers[pid] != null) return; choice = +choice; if (!(choice >= 0 && choice < s.q.c.length)) return;
      s.answers[pid] = { c: choice, t: this.t() }; this.changed(); this.hurry(); }
    /* نسبة كل فريق = من أصاب ÷ أعضاؤه الحاضرون (من لم يجب حُسب مخطئًا)، وإجاباته ضربات أو ذهب بحسب عمله */
    judge() { const s = this.s, S = this.S, A = RA(), P = s.players;
      const ratios = S.teams.map(T => { const mem = this.members(T.id).filter(pid => P[pid].online !== false || s.answers[pid]); if (!mem.length) return 0; return mem.filter(pid => s.answers[pid] && s.answers[pid].c === s.q.a).length / mem.length; });
      Object.keys(s.answers).forEach(pid => { const p = P[pid]; if (!p) return; p.n++; if (s.answers[pid].c === s.q.a) p.ok++; });
      const o = A.ask(S, ratios), R = S.round;
      s.res = { q: o.q, nQ: R.nQ, ratios: o.ratios.map(v => Math.round(v * 100) / 100), gold: o.gold, battles: o.battles };
      o.battles.forEach(b => { if (!b.out) return; const where = this.rn(b.kind === 'land' ? b.to : b.out.r != null ? b.out.r : b.at[0]);
        if (b.out.t === 'conquer') this.say(`${this.tn(b.out.team)} يفتح ${where}${b.out.capital ? ' (عاصمة ' + this.tn(b.out.capital.of) + ')' : ''}`); else if (b.out.t === 'held' || b.out.t === 'repelled') this.say(`صمدت ${where}`); });
      const shown = o.battles.filter(b => s.close.includes(b.id)); s.ev = { id: ++s.evSeq, k: 'answer' }; s.stage = 'answer';
      /* وقت المشهد: المعارك المقرَّبة تُعرض واحدة بعد الأخرى، والبعيدة تُحسم معًا على الخريطة كاملة في الوقت نفسه؛ فالمشهد بطول الأطول منهما. ولكل معركة: الرمي، ثم ختامها إن انتهت، ووقت زائد إن كان الفتح قد يقع بجيش غير المعروض (أكثر من مهاجم، أو التقاء على الحد: يعود المعروض أولًا ثم يدخل الفاتح). كان ختام البعيدة غير محسوب فيُقطع دخول الفاتحين */
      const durOf = b => DUR.volley + (b.out ? DUR.fall : 0) + (b.out && b.out.t === 'conquer' && (b.kind === 'field' || (b.atk || []).length > 1) ? DUR.swap : 0), near = shown.reduce((a, b) => a + durOf(b), 0), far = o.battles.filter(b => !s.close.includes(b.id)).reduce((a, b) => Math.max(a, durOf(b)), 0);
      this.sceneTimer(DUR.answer + Math.max(near, far)); this.changed(); }
    // ما يجوز للفريق بين سؤالين: المهاجم يسحب جيشه، والمدافع يترك الأرض وينجو جيشه
    canWd(t) { const S = this.S, R = S && S.round, A = RA(), out = { w: false, c: false }; if (!R || R.stage === 'decide' || R.q >= R.nQ) return out;
      R.battles.forEach(B => { if (B.done) return; if (B.sides.some(x => x.team === t && x.n > 0 && !x.out)) out.w = true;
        if (B.kind === 'land') { const r = S.regions[B.to]; if (r.owner === t && !A.isSeat(S, r) && A.lands(S, t).length > 1 && r.nb.some(j => S.regions[j].owner === t)) out.c = true; } }); return out; }
    wd(pid, kind) { const s = this.s; if (s.stage !== 'answer') return; const R = this.roleOf(pid); if (!R || !R.lead) return; const can = this.canWd(R.team);
      if (kind === 'w' && can.w) s.wd[R.team] = 'w'; else if (kind === 'c' && can.c) s.wd[R.team] = 'c'; else if (kind == null) delete s.wd[R.team]; else return; this.changed(); }
    afterAnswer() { const s = this.s, S = this.S, R = S.round, A = RA(); if (R.q >= R.nQ) return this.endRound();
      const list = []; Object.keys(s.wd || {}).forEach(k => { const t = +k, kind = s.wd[k]; try { const B = kind === 'c' ? A.concede(S, t) : A.withdraw(S, t); list.push({ team: t, k: kind, b: B.id }); this.say(kind === 'c' ? `${this.tn(t)} ترك ${this.rn(B.to)} ونجا بجيشه` : `${this.tn(t)} سحب جيشه`); } catch (e) { } }); s.wd = {};
      if (list.length) { s.ev = { id: ++s.evSeq, k: 'retreat', list }; s.stage = 'retreat'; /* التنازل مشهد فتح كامل، والانسحاب مسير عودة */ this.sceneTimer(1.5 + list.reduce((a, e) => a + (e.k === 'c' ? DUR.fall + 3.5 : DUR.retreat + 1.5), 0)); this.changed(); return; }
      this.nextQuestion(); }
    endRound() { const s = this.s, S = this.S, A = RA(), open = S.round.battles.filter(B => !B.done).map(B => B.id), sum = A.endRound(S);
      s.ev = { id: ++s.evSeq, k: 'end', held: open, battles: sum.battles, scores: sum.scores }; s.q = null; s.res = null; s.answers = {}; s.stage = 'roundEnd';
      this.sceneTimer(DUR.roundEnd + open.filter(id => s.close.includes(id)).length * 2.5); this.changed(); }
    afterRound() { const s = this.s, S = this.S, last = this.plan().length - 1; if (s.endAfter) return this.finish();
      if (this.t() >= this.bound(S.month) - ROUND_MIN * SEC) { if (S.month >= last) return this.finish(); return this.enterMonth(S.month + 1); }
      this.startRound(); }

    // ---------- البيني ----------
    /* يُطلب في أي وقت، ويبدأ عند أول فاصل بين جولتين (فلا يقطع قرارًا ولا معركة). الجائزة جنود وذهب بقدر المضاعف */
    biniAsk(idx, mult) { const s = this.s; if (!this.binis[idx] || s.stage === 'lobby' || s.stage === 'crown' || s.stage === 'tie' || s.bini) return; s.biniNext = { idx, mult: Math.max(1, Math.min(5, mult | 0)) }; this.changed(); }
    biniDrop() { const s = this.s; if (s.biniNext) { s.biniNext = null; this.changed(); } }
    biniBegin() { const s = this.s, n = s.biniNext, b = this.binis[n.idx]; s.biniNext = null; if (!b) return this.startRound(true);
      s.bini = { idx: n.idx, name: b.name, desc: b.desc, n: b.n || null, mult: n.mult, sol: BINI.sol * n.mult, gold: BINI.gold * n.mult, running: false, winner: null }; s.ev = null; s.stage = 'bini'; s.deadline = 0; this.say('بيني: ' + b.name); this.changed(); }
    biniTimer(sec) { const b = this.s.bini; if (!b || b.winner != null) return; b.running = true; this.setTimer(sec); this.changed(); }
    biniWinner(team) { const s = this.s, b = s.bini; if (!b || b.winner != null || !s.teams[team]) return; RA().bonus(this.S, +team, { sol: b.sol, gold: b.gold }); b.winner = +team; b.running = false; this.say(`فاز ${this.tn(team)} بالبيني`); this.setTimer(DUR.biniWin); this.changed(); }
    biniCancel() { const s = this.s; if (!s.bini || s.bini.winner != null) return; s.bini = null; this.startRound(true); }

    // ---------- النهاية: الفاصلة بالجرس ثم التتويج ----------
    finish() { const s = this.s, S = this.S, r = RA().finish(S); if (r.tie) { s.tie = { teams: r.tie.slice(), pts: {}, n: 0, q: null, buzz: null, cand: null, until: 0, tried: [], wrong: [], openAt: 0, res: null, wait: false }; s.ev = null; s.stage = 'tie'; this.say('تعادل في الصدارة: مواجهة فاصلة بالجرس'); this.tieQuestion(); return; } this.crown(); }
    tieQuestion() { const s = this.s, T = s.tie, q = this.pickQuestion(3); T.n++; T.q = { id: q.id, text: q.q, c: q.c.slice(), a: q.a }; T.buzz = null; T.cand = null; T.until = 0; T.tried = []; T.wrong = []; T.res = null; T.wait = false; T.openAt = this.t() + READ_S * SEC; this.setTimer(READ_S + DUR.buzz); this.changed(); }
    /* الجرس العادل: الجوال يرسل زمن ضغطه منذ انفتح زره؛ تُجمع الضغطات مهلة قصيرة بعد أول واحدة ثم يفوز الأسبق ضغطًا. أقصى تعويض عن بطء الشبكة ثانية واحدة */
    tieBuzz(pid, rt) { const s = this.s, T = s.tie, p = s.players[pid]; if (s.stage !== 'tie' || !T || T.buzz || T.wait || !p || this.t() < (T.openAt || 0) || !T.teams.includes(p.team) || T.tried.includes(p.team)) return;
      if (this.buzzCand(T, pid, rt, { team: p.team, name: p.name })) return; this.buzzWin({ pid, team: p.team, name: p.name }); }
    buzzCand(H, pid, rt, info) { if (typeof rt !== 'number' || !(rt >= 0)) return false; const t = this.t(), lag = Math.max(0, t - (H.openAt || t)), r = Math.max(Math.min(rt, lag), lag - BUZZ_COMP);
      H.cand = H.cand || []; if (!H.cand.some(c => c.pid === pid)) { H.cand.push(Object.assign({ pid, r, at: t }, info)); if (!H.until) H.until = t + BUZZ_WIN; } return true; }
    buzzDue(force) { const s = this.s, H = s.stage === 'tie' ? s.tie : null; if (!H || !H.cand || !H.cand.length || H.buzz) return false; if (!force && this.t() < H.until) return false; this.buzzWin(H.cand.slice().sort((a, b) => a.r - b.r || a.at - b.at)[0]); return true; }
    buzzWin(c) { const T = this.s.tie; T.buzz = { pid: c.pid, team: c.team, name: c.name }; if (c.r != null) { T.buzz.rt = Math.round(c.r); T.buzz.of = T.cand ? T.cand.length : 1; } T.cand = null; T.until = 0; this.setTimer(DUR.pick); this.changed(); }
    tiePick(pid, idx) { const s = this.s, T = s.tie; if (s.stage !== 'tie' || !T || !T.buzz || T.buzz.pid !== pid || !T.q) return; idx = +idx; if (!(idx >= 0 && idx < T.q.c.length) || T.wrong.includes(idx)) return; if (idx !== T.q.a) T.wrong.push(idx); this.tieJudge(idx === T.q.a); }
    tieJudge(ok) { const s = this.s, T = s.tie; if (!T || !T.buzz) return; const team = T.buzz.team;
      if (ok) { const done = RA().tiePoint(this.S, team); T.pts[team] = (T.pts[team] || 0) + 1; this.say(`${this.tn(team)}: إجابة صحيحة في الفاصلة`); if (done) return this.crown(); T.res = { team, ok: true }; T.buzz = null; T.wait = true; this.setTimer(DUR.tieRes); this.changed(); return; }
      T.tried.push(team); T.buzz = null; this.say(`${this.tn(team)}: لم يصب في الفاصلة`); if (T.tried.length >= T.teams.length) { T.res = { none: true }; T.wait = true; this.setTimer(DUR.tieRes); } else { T.openAt = this.t(); this.setTimer(DUR.buzz2); } this.changed(); }
    crown() { const s = this.s, S = this.S; s.winner = S.winner; s.tie = null; s.q = null; s.res = null; s.bini = null; s.stage = 'crown'; s.endedAt = this.t(); s.deadline = 0; s.ev = { id: ++s.evSeq, k: 'crown' }; s.awards = this.awards(); this.say('الفائز: ' + this.tn(s.winner)); this.changed(); }
    // ألقاب الختام: من أرقام المسابقة نفسها
    awards() { const s = this.s, S = this.S, P = s.players, top = (f, min = 1) => { const v = S.teams.map(T => f(T)), mx = Math.max(...v); return mx >= min ? { team: v.indexOf(mx), v: mx } : null; };
      const acc = T => { let ok = 0, n = 0; this.members(T.id).forEach(pid => { ok += P[pid].ok; n += P[pid].n; }); return n >= 5 ? Math.round(ok / n * 100) : 0; };
      const out = { teams: [], players: [] }, add = (k, name, r, unit) => { if (r) out.teams.push({ k, name, team: r.team, v: r.v, unit }); };
      add('wins', 'أكثر الفرق فتحًا', top(T => T.stats.wins), 'فتحًا'); add('holds', 'أمنع الحصون', top(T => T.stats.holds), 'صمودًا'); add('gold', 'أغنى الخزائن', top(T => T.stats.gold), 'ذهبة'); add('acc', 'أدقّ الإجابات', top(acc, 1), '٪');
      out.players = Object.keys(P).filter(pid => P[pid].ok > 0).sort((a, b) => P[b].ok - P[a].ok || P[a].n - P[b].n || P[a].at - P[b].at).slice(0, 3).map(pid => ({ name: P[pid].name, team: P[pid].team, ok: P[pid].ok, n: P[pid].n })); return out; }

    // ---------- النبض ----------
    tick() { const s = this.s; if (s.paused || s.stage === 'lobby' || s.stage === 'crown') return; if (this.buzzDue()) return; if (!s.deadline || this.left() > 0) return;
      switch (s.stage) {
        case 'intro': this.enterMonth(0); break;
        case 'month': this.startRound(); break;
        case 'decide': this.reveal(); break;
        case 'reveal': this.afterReveal(); break;
        case 'march': case 'retreat': this.nextQuestion(); break;
        case 'question': this.judge(); break;
        case 'answer': this.afterAnswer(); break;
        case 'roundEnd': this.afterRound(); break;
        case 'bini': if (s.bini && s.bini.winner != null) { s.bini = null; this.startRound(true); } else if (s.bini) { s.bini.running = false; s.deadline = 0; this.changed(); } break;
        case 'tie': { const T = s.tie; if (!T) break; if (T.wait) this.tieQuestion(); else if (T.buzz) this.tieJudge(false); else if (!this.buzzDue(true)) { T.res = { none: true }; T.wait = true; this.setTimer(DUR.tieRes); this.changed(); } break; }
      } }
    skip() { const s = this.s; if (SCENES.includes(s.stage)) { s.deadline = this.t(); s.skipSeq++; this.tick(); this.changed(); } }
    pause(on) { const s = this.s, n = this.now(); if (on && !s.paused) s.paused = { at: n, left: this.left() }; else if (!on && s.paused) { s.pOff = (s.pOff || 0) + (n - s.paused.at); s.paused = null; } this.changed(); }

    // ---------- الحالة العامة (تُبث للجوالات وشاشة العرض) ----------
    pub() { const s = this.s, S = this.S, st = s.stage, A = RA(), PL = s.players;
      const P = { v: s.v, mode: 'armies', code: s.code, stage: st, level: s.level, total: s.total, mapSeed: s.mapSeed, paused: !!s.paused, tm: s.deadline ? { r: Math.round(this.left()), d: s.dur } : null, skip: s.skipSeq, binisOn: !!s.binisOn,
        teams: s.teams.map(T => { const o = { name: T.name, color: T.color, n: this.members(T.id).length, on: this.onlineOf(T.id).length }; if (S) { const X = S.teams[T.id]; o.g = X.gold; o.cap = X.cap; o.sc = A.score(S, T.id); o.ld = A.lands(S, T.id).length; o.so = A.soldiers(S, T.id); } return o; }),
        players: {}, roles: s.roles };
      Object.keys(PL).forEach(pid => { const p = PL[pid]; P.players[pid] = { n: p.name, t: p.team, on: p.online === false ? 0 : 1 }; });
      if (S) { P.month = S.month; P.week = S.week; if (S.offer) P.offer = S.offer; P.rg = S.regions.map(r => [r.owner == null ? -1 : r.owner, r.army, (r.wall ? 1 : 0) | (r.cat ? 2 : 0)]);
        const c = this.timeInfo(); P.clock = { el: Math.round(c.el / 1000), rem: Math.round(c.rem / 1000), mLeft: Math.round(c.mLeft / 1000), extra: c.extra };
        if (S.round) { P.rd = { q: S.round.q, nQ: S.round.nQ, b: this.battlesPub() }; if (st === 'answer') { const can = {}; S.teams.forEach(T => { const c2 = this.canWd(T.id); if (c2.w || c2.c) can[T.id] = (c2.w ? 'w' : '') + (c2.c ? 'c' : ''); }); P.rd.can = can; P.rd.wd = s.wd; } } }
      if (st === 'decide') { P.dr = s.draft; P.more = s.more; }
      if (s.q && (st === 'question' || st === 'answer')) { P.q = { id: s.q.id, text: s.q.text, c: s.q.c, topic: s.q.topic, n: s.qN }; if (st === 'answer') { P.q.a = s.q.a; if (s.q.f) P.q.f = s.q.f; } else { const ad = {}; Object.keys(s.answers).forEach(pid => { ad[pid] = 1; }); P.ad = ad; } }
      if (st === 'answer' && s.res) P.res = s.res;
      if (s.ev) P.ev = s.ev; P.ack = this.ackKey();
      if (s.bini) P.bini = s.bini; if (s.biniNext) P.biniNext = s.biniNext.mult; if (s.endAfter) P.endAfter = true;
      if (s.tie) { const T = s.tie, show = T.wait || false; P.tie = { lock: Math.max(0, Math.round((T.openAt || 0) - this.t())), n: T.n, teams: T.teams, pts: T.pts, buzz: T.buzz, tried: T.tried, wrong: T.wrong, res: T.res, q: T.q ? Object.assign({ id: T.q.id, text: T.q.text, c: T.q.c }, show ? { a: T.q.a } : {}) : null }; }
      if (st === 'crown' && S) { P.winner = s.winner; P.rank = A.ranking(S); P.awards = s.awards; P.tiePts = S.tiePts || null; }
      return P; }
    hostView() { const s = this.s; return { key: s.stage === 'tie' && s.tie && s.tie.q ? s.tie.q.a : s.q ? s.q.a : null, log: s.log.slice(-8) }; }
    save() { return JSON.stringify({ s: this.s, S: this.S, at: this.now() }); }
    /* الاستئناف بعد إغلاق لوحة المشرف: تعود المسابقة موقوفة مؤقتًا عند لحظة حفظها، فلا يضيع وقت حتى يعود الجميع ويضغط المشرف «استئناف» */
    load(json) { const o = typeof json === 'string' ? JSON.parse(json) : json, s = o.s, n = this.now(); this.s = s; this.S = o.S || null; if (this.S) { this.S.cfg = RA().CFG; this.M = G.RayatMap.build(s.teams.length, s.mapSeed); }
      if (s.stage !== 'lobby' && s.stage !== 'crown') { const t0 = (s.paused ? s.paused.at : (o.at || n)) - (s.pOff || 0); s.pOff = n - t0; s.paused = { at: n, left: Math.max(0, s.deadline - t0) }; } this.changed(); }
  }
  // أثناء الإيقاف المؤقت لا يُقبل من الجوالات شيء
  ['answer', 'edit', 'confirm', 'wd', 'tieBuzz', 'tiePick', 'skip', 'addTime', 'revealNow', 'biniTimer'].forEach(k => { const f = ArmiesGame.prototype[k]; ArmiesGame.prototype[k] = function (...a) { if (this.s.paused) return; return f.apply(this, a); }; });

  /* قائد آلي بسيط للتجربة وللاختبار: يتوسّع ما وجد أرضًا خالية، ويهاجم الأضعف إن رجحت كفته، وإلا يحصد. ويجنّد بما معه من ذهب */
  ArmiesGame.botPlan = function (S, t, rnd) { const A = RA(), C = A.CFG, P = { act: { k: 'charge' }, buys: [], moves: [] }, T = S.teams[t], mine = A.lands(S, t);
    let o = A.options(S, t, P); const front = mine.filter(r => r.nb.some(j => S.regions[j].owner != null && S.regions[j].owner !== t)).sort((a, b) => b.army - a.army)[0] || S.regions[T.cap];
    if (o.can.sol && o.gold >= o.price.sol) { const n = Math.min(o.solLeft, Math.floor(o.gold / o.price.sol), A.capOf(front) - front.army, 1 + Math.floor(rnd() * 3)); if (n > 0) { P.buys.push({ k: 'sol', r: front.id, n }); o = A.options(S, t, P); } }
    if (o.can.wall && !S.regions[T.cap].wall && o.gold >= o.price.wall && rnd() < .35) { P.buys.push({ k: 'wall', r: T.cap }); o = A.options(S, t, P); }
    if (o.expand.length && rnd() < (S.month === 0 ? .95 : .6)) { const pts = r => r.type === 'castle' ? 4 : r.city ? 2 : 1, c = o.expand.map(id => S.regions[id]).sort((a, b) => pts(b) - pts(a) || a.id - b.id); P.act = { k: 'expand', r: c[Math.floor(rnd() * Math.min(2, c.length))].id }; return P; }
    const st = A.project(S, t, P), good = o.attack.map(a => { const X = S.regions[a.to], n = st.A(a.from) - 1, d = X.army * (X.wall ? 1.6 : 1) + (X.owner == null ? 0 : 1); return { a, v: n - d + (X.type === 'castle' ? 1 : 0) + rnd() }; }).filter(x => x.v > .5).sort((x, y) => y.v - x.v);
    if (good.length && rnd() < .8) { P.act = { k: 'attack', from: good[0].a.from, to: good[0].a.to, sea: !!good[0].a.sea }; if (A.validate(S, t, P)) P.act = { k: 'charge' }; }
    return P; };

  /* اسم يكتبه متسابق: لا يبقى فيه إلا ما في خط ثمانية (لا رموز تعبيرية)، وأرقامه عربية */
  ArmiesGame.safeName = v => String(v == null ? '' : v).replace(/[^\u0020-\u007E\u00AB\u00BB\u060C\u061B\u061F\u0621-\u063A\u0640-\u0655\u0660-\u0669\u0670\s]/g, '').replace(/[0-9]/g, d => '٠١٢٣٤٥٦٧٨٩'[d]).replace(/[<>&"'`]/g, '').replace(/\s+/g, ' ').trim();
  ArmiesGame.DUR = DUR; ArmiesGame.PLANS = PLANS; ArmiesGame.LEVELS = LEVELS; ArmiesGame.BUZZ_WIN = BUZZ_WIN; ArmiesGame.BUZZ_COMP = BUZZ_COMP; ArmiesGame.READ_S = READ_S; ArmiesGame.CLOSE_MAX = CLOSE_MAX; ArmiesGame.BINI = BINI; ArmiesGame.SCENES = SCENES;
  G.ArmiesGame = ArmiesGame; if (typeof module !== 'undefined') module.exports = ArmiesGame;
})(typeof window !== 'undefined' ? window : globalThis);
