/* حرب الجيوش — شاشة العرض (البروجكتور): الجزيرة ثلاثية الأبعاد وفوقها طبقة نظيفة، عنصر رئيس واحد في كل لحظة.
   المشاهد «أفضل ما يُعرض»، والمطابقة مضمونة: بعد كل مشهد (أو عند فواته) تُطابَق الخريطة والمعارك المفتوحة بما يبثه المشرف (reconcile). */
const ADisplay = {
  SCENES: ['intro', 'month', 'reveal', 'march', 'answer', 'retreat', 'roundEnd'], NEUC: '#b9b2a3',
  init(code, opt = {}) {
    this.local = !!opt.local; this.root = opt.root || $('#app'); this.host = opt.host || null; this.code = code || LS.get('juyush.displayCode', '') || '';
    Object.assign(this, { P: null, W: null, A: null, kit: null, vis: null, visTag: null, q: Promise.resolve(), ready: Promise.resolve(), wantKey: '', sub: null, slot: {}, cnt: {}, info: null, endAt: 0, dur: 1, skipSeq: 0, running: false, worldKey: '', sky: '' });
    this.root.innerHTML = `<canvas id="world"></canvas><div class="dsp" id="hud"><div class="shade t"></div><div class="shade b"></div><div id="dtop"></div><div id="dchip"></div><div id="dtimer"></div><div id="dcard"></div><div id="drow"></div><div id="dpause"></div></div><div class="d-status" id="dstat"></div>`;
    this.hud = $('#hud', this.root); this.fit();
    if (this.local) this.net = { label: () => ({ cls: 'on', t: 'العرض في نافذة المشرف' }), heartbeat() { }, presence() { }, joinRoom() { } };
    else {
      this.net = new Net('display');
      this.sync = new RayatSync.In({ out: P => this.onState(P), ask: n => this.net.presence({ rs: n }), accept: P => !!P.teams && P.mode === 'armies' && !(this.code && P.code !== this.code && this.P) });
      this.net.on('state', P => this.sync.full(P)); this.net.on('delta', D => this.sync.delta(D));
      this.net.on('caps', () => { if (this.code) this.join(this.code); }); this.net.on('status', () => this.badge());
      this.net.init(); this.net.presence({ r: 'd' }); this.sync.start(); Wake.start(); SFX.prefetch(); setInterval(() => this.net.heartbeat(), 3000);
      this.overlay(); setTimeout(() => { if (!this.P) this.askCode(); }, 4000);
    }
    setInterval(() => this.tickUI(), 200); KX.ready().then(() => { this.slot = {}; this.render(); });
    window.addEventListener('resize', () => { this.fit(); if (this.W) this.W.resize(innerWidth, innerHeight); this.slot = {}; this.render(); });
  },
  fit() { this.u = Math.max(.42, Math.min(innerWidth / 1920, innerHeight / 1080)); this.hud.style.setProperty('--u', this.u + 'px'); },
  px(n) { return n * this.u; },
  async join(code) { this.code = code; LS.set('juyush.displayCode', code); if (this.sync) this.sync.room(code); await this.net.joinRoom(code); this.net.presence({ r: 'd', c: code }); this.badge(); },
  overlay() { const o = document.createElement('div'); o.className = 'tapov'; o.innerHTML = `<div>${AU.H('حرب الجيوش', 'display', 96)}<div class="t-lead mut" style="font-size:20px">اضغط في أي مكان لتفعيل الصوت وملء الشاشة</div></div>`;
    o.onclick = () => { SFX.unlock(); setTimeout(() => SFX.ambient(), 800); try { document.documentElement.requestFullscreen().catch(() => { }); } catch (e) { } o.remove(); this.root.classList.remove('tapping'); }; this.root.appendChild(o); this.root.classList.add('tapping'); /* ما تحت الغطاء لا يُرى حتى يُضغط: لا كتابة فوق كتابة */
    const c = document.createElement('div'); c.className = 'd-ctl'; c.innerHTML = `<button class="btn sm" id="dmute" title="الصوت">${AU.IC.sound}</button>`; this.root.appendChild(c);
    $('#dmute', c).onclick = () => { SFX.unlock(); SFX.setOn(!SFX.on); $('#dmute', c).innerHTML = SFX.on ? AU.IC.sound : AU.IC.mute; }; document.addEventListener('mousemove', () => { c.classList.add('show'); clearTimeout(this.ctlT); this.ctlT = setTimeout(() => c.classList.remove('show'), 2500); }); },
  badge() { const b = $('#dstat', this.root); if (b) { const l = this.net.label(); b.innerHTML = `<span class="dot ${l.cls}"></span> ${AU.E(l.t)}${this.code ? ' — ' + AU.E(this.code) : ''}`; } },
  askCode() { if ($('#askcode') || this.P) return; const d = document.createElement('div'); d.id = 'askcode'; d.className = 'modal-bg';
    d.innerHTML = `<div class="modal col"><div class="t-h3" style="font-size:20px">لم تصل المسابقة بعد</div><div class="t-body mut" style="font-size:15px">إن كانت لوحة المشرف مفتوحة في هذا المتصفح فستظهر وحدها. وعلى جهاز آخر أدخل رمز الغرفة:</div><div class="row" style="flex-wrap:nowrap"><input class="in" id="dcode" maxlength="4" inputmode="numeric" style="text-align:center;font-size:22px"><button class="btn pri" id="dgo">ربط</button></div></div>`;
    document.body.appendChild(d); $('#dgo', d).onclick = () => { const c = AU.digits($('#dcode', d).value); if (c.length === 4) { this.join(c); d.remove(); } }; },
  // ---------- العالم ----------
  ensureWorld(P) { const B = AU.base(P), key = B.key + ':' + P.teams.map(t => t.color + t.name).join();
    if (this.worldKey === key) return; this.worldKey = key; this.vis = null; this.visTag = null;
    if (this.W) { try { this.W.stop && this.W.stop(); this.W.renderer.dispose(); } catch (e) { } const c = $('#world', this.root), n = c.cloneNode(); c.replaceWith(n); this.W = this.A = null; }
    const gl = (() => { try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch (e) { return false; } })();
    try { if (!gl) throw new Error('no webgl');
      const W = RayatWorld($('#world', this.root), B.M, AU.wteams(P.teams), { seed: 91, capture: !!window.JUYUSH_CAPTURE, lite: Math.min(innerWidth, innerHeight) < 600 || (navigator.hardwareConcurrency || 8) <= 4, landmarks: B.S0.regions.map(r => r.landmark), yardInside: true, seatFlagH: .55 });
      this.W = W; this.A = RayatArmiesWorld(W); this.kit = W.kit; W.on('sfx', e => SFX.play(e.k, e.at || 0, e.dur || 0, e)); W.resize(innerWidth, innerHeight); W.start();
      this.ready = Promise.resolve(W.fontsReady()).then(() => { if (this.A) this.A.refresh(); }).catch(() => { });
    } catch (e) { console.warn('لا عرض ثلاثي الأبعاد', e && e.message); this.W = this.A = null; this.noGL = true; this.ready = Promise.resolve(); } },
  onState(P) {
    if (!P || !P.teams || P.mode !== 'armies') return; if (this.code && P.code !== this.code && this.P) return; if (!this.code && P.code) this.join(P.code);
    const prev = this.P; this.P = P; this.at = performance.now(); if (P.tm) { this.endAt = this.at + P.tm.r; this.dur = P.tm.d; } else this.endAt = 0;
    if (P.stage === 'crown') Wake.stop(); else if (!this.local && !Wake.want) Wake.start(); const a = $('#askcode'); if (a) a.remove();
    this.ensureWorld(P);
    if (this.skipSeq !== P.skip) { this.skipSeq = P.skip; if (this.W && this.running) this.W.skipping = true; }
    const key = this.keyOf(P);
    if (key !== this.wantKey) { this.wantKey = key; if (this.running && this.W) this.W.skipping = true; this.sfxFor(P, prev); this.q = this.q.then(() => this.enter(P, key)).catch(e => console.error(e)); }
    else if (!this.running && !this.SCENES.includes(P.stage)) this.q = this.q.then(() => { if (this.P === P && !this.running) return this.light(P); }).catch(e => console.error(e));
    this.tieSfx(P, prev); this.render();
  },
  keyOf(P) { return [P.stage, P.ev ? P.ev.id : '', P.q ? P.q.id : '', P.week == null ? '' : P.week, P.bini ? 'b' : ''].join(':'); },
  sfxFor(P, prev) { if (!prev) return; const st = P.stage; if (st === 'question') SFX.play('question'); else if (st === 'answer') { SFX.play('reveal'); if (P.res && P.res.gold.some(g => g > 0)) SFX.play('harvest', .9); } else if (st === 'month' || st === 'intro') SFX.play('phase', .2); else if (st === 'crown') SFX.play('crown', .6); else if (st === 'tie' && prev.stage !== 'tie') SFX.play('phase'); },
  tieSfx(P, prev) { const a = P.tie, b = prev && prev.tie; if (a && b) { if (a.buzz && !b.buzz) SFX.play('buzz'); if (a.res && !b.res) SFX.play(a.res.ok ? 'right' : 'wrong'); else if (a.tried.length > b.tried.length) SFX.play('wrong'); } if (P.bini && P.bini.winner != null && !(prev && prev.bini && prev.bini.winner != null)) SFX.play('right'); },
  ack(key) { if (!key) return; if (this.local) { if (this.host && this.host.mapOn) { try { this.host.g.sceneAck(key); } catch (e) { } } return; } this.ackSeq = (this.ackSeq || 0) + 1; this.net.presence({ sd: { n: Date.now() * 10 + (this.ackSeq % 10), k: key } }); },
  wait(s) { return this.kit ? this.kit.wait(s) : new Promise(r => setTimeout(r, s * 1000)); },
  // ---------- حالة الخريطة ----------
  /* حالة الرسم: ما يبثه المشرف، ومعه «المهاجمون ما زالوا في أرضهم» للمعارك التي لم يخرج جيشها بعد (except = ما خرج) */
  homeVis(P, except) { const S = AU.state(P); if (P.rd && (P.stage === 'reveal' || P.stage === 'march')) P.rd.b.forEach(b => { if (b.done || (except && except.includes(b.id))) return; b.sides.forEach(s => { if (s.n > 0 && !s.out && S.regions[s.from].owner === s.team) S.regions[s.from].army += s.n; }); }); return S; },
  prim(b) { return b.sides.filter(s => s.n > 0 && !s.out).sort((x, y) => y.n - x.n)[0] || b.sides[0]; },
  specOf(b, P) { if (b.kind === 'field') { const [x, y] = b.sides; return { from: x.from, to: y.from, atk: x.team, def: y.team, wall: false, nA: x.n, nD: y.n, field: true }; }
    const s = this.prim(b), g = P.rg[b.to]; return { from: s.from, to: b.to, atk: s.team, def: b.def < 0 ? null : b.def, wall: !!(g[2] & 1), nA: s.n, nD: g[1], sea: !!s.sea }; },
  async open(b, P, extra) { const spec = Object.assign(this.specOf(b, P), extra), B = await this.A.battleOpen(spec); B.key = this.rk(P) + ':' + b.id; B.id = b.id; B.shown = spec.atk; B.kind = b.kind; B.show = b.show; return B; },
  rk(P) { return P.stage === 'roundEnd' ? P.week - 1 : P.week; },
  find(id, P) { return this.A.open.find(B => B.key === this.rk(P) + ':' + id); },
  /* المطابقة بلا مشهد: الأراضي والأعداد والمعارك المفتوحة كما هي عند المشرف الآن */
  async reconcile(P) { const W = this.W, A = this.A; if (!W) return; const st = P.stage, want = P.rd && ['march', 'question', 'answer', 'retreat'].includes(st) ? P.rd.b.filter(b => !b.done) : [];
    A.clearReveal(0); A.showNames([]); A.open.slice().forEach(B => { const b = want.find(x => this.rk(P) + ':' + x.id === B.key), s = b && b.kind === 'land' && b.sides.find(x => x.team === B.shown); if (!b || (b.kind === 'land' && (!s || s.out || s.n <= 0))) A.battleDrop(B, true); });
    const S = st === 'reveal' ? this.homeVis(P) : AU.state(P); A.sync(S, A.openHide()); this.vis = S; this.visTag = null;
    for (const b of want) if (!this.find(b.id, P)) { W.skipping = true; try { await this.open(b, P, { noCam: true }); } catch (e) { console.error(e); } }
    this.kit.sceneDone(); const sky = AU.SKY[st === 'crown' ? 'crown' : RayatArmies.CFG.MONTHS[Math.min(4, P.month || 0)].key]; if (sky !== this.sky) { this.sky = sky; W.setSky(sky, 2); }
    A.open.forEach(B => { const b = want.find(x => this.rk(P) + ':' + x.id === B.key); if (b) this.count(B, b, P); }); },
  count(B, b, P) { this.cnt[B.key] = b.kind === 'field' ? { a: b.sides[0].n, d: b.sides[1].n, a0: b.sides[0].start, d0: b.sides[1].start } : { a: (b.sides.find(s => s.team === B.shown) || {}).n || 0, d: P.rg[b.to][1], a0: (b.sides.find(s => s.team === B.shown) || {}).start || 1, d0: b.def0 || 1 }; },
  patch(P, ids, caps) { const F = AU.state(P), S = this.vis ? JSON.parse(JSON.stringify(this.vis)) : F; S.cfg = F.cfg; ids.forEach(i => { if (i != null && F.regions[i]) S.regions[i] = F.regions[i]; }); if (caps) S.teams.forEach((T, i) => { T.cap = F.teams[i].cap; }); this.vis = S; return S; },
  // ---------- المشاهد ----------
  async enter(P, key) { await this.ready; const stale = () => key !== this.wantKey; if (stale()) return; const st = P.stage, isScene = this.SCENES.includes(st);
    if (!this.W) { if (isScene) { await new Promise(r => setTimeout(r, 1800)); if (!stale()) this.ack(P.ack); } return; }
    this.running = true; this.runKey = key; this.W.skipping = false; this.sub = null; this.info = null; const step = async f => { if (stale()) this.W.skipping = true; const r = await f(); if (stale()) this.W.skipping = true; return r; };
    try { if (st === 'intro') await this.scIntro(P, step); else if (st === 'month') await this.scMonth(P, step); else if (st === 'reveal') await this.scReveal(P, step); else if (st === 'march') await this.scMarch(P, step); else if (st === 'answer') await this.scAnswer(P, step); else if (st === 'retreat') await this.scRetreat(P, step); else if (st === 'roundEnd') await this.scRoundEnd(P, step); else if (st === 'crown') await this.scCrown(P, step); else await this.settle(P); } catch (e) { console.error(e); }
    try { if (isScene && st !== 'reveal') await this.reconcile(P); } catch (e) { console.error(e); } this.kit.sceneDone(); this.running = false;
    if (!stale()) { if (isScene) this.ack(P.ack); if (st !== 'crown' && st !== 'roundEnd') { this.sub = null; this.info = null; } this.render(); } },
  /* مرحلة بلا مشهد (قرار، سؤال، بيني، فاصلة): الخريطة كاملة ومطابقة */
  async settle(P) { await this.reconcile(P); if (P.stage === 'decide') this.visTag = 'pre:' + P.week; this.W.overview(1.2); },
  async light(P) { if (!this.W || this.running) return; const S = AU.state(P); if (P.stage === 'lobby' || P.stage === 'decide') { this.A.sync(S, this.A.openHide()); this.vis = S; if (P.stage === 'decide') this.visTag = 'pre:' + P.week; }
    /* البيني: الكاميرا تذهب إلى عاصمة الفائز وجنود الجائزة يدخلونها واحدًا بعد واحد */
    if (P.stage === 'bini' && P.bini && P.bini.winner != null && this.biniWon !== this.wantKey) { const key = this.biniWon = this.wantKey, cap = P.teams[P.bini.winner].cap, ok = () => key === this.wantKey && this.P && this.P.stage === 'bini'; this.biniBusy = true;
      try { await this.wait(1.6); if (ok()) { this.biniCam = key; this.render(); this.A.landShot(cap, 1.3); await this.wait(1.5); } if (ok()) { const S2 = AU.state(this.P); this.A.syncGrow(S2, this.A.openHide()); this.vis = S2; SFX.play('harvest', .2); await this.wait(1.8); } } finally { this.biniBusy = false; } } },
  async scIntro(P, step) { this.sub = 'intro'; this.render(); this.A.sync(AU.state(P), {}); this.sky = 'opening'; this.W.setSky('opening', 5); this.A.titleShot(2.6, { top: .31 }); await step(() => this.wait(5.6)); this.W.overview(1.6); },
  async scMonth(P, step) { const ev = P.ev, W = this.W, A = this.A; this.sub = 'month'; this.render(); const sky = AU.SKY[ev.key] || 'opening'; this.sky = sky;
    const add = (async () => { await this.wait(2.5); const S = AU.state(P); A.syncGrow(S, {}); this.vis = S; })();
    await step(() => Promise.all([W.phase({ key: sky, hold: ev.i > 0 ? 8 : 6.5 }), add])); },
  async scReveal(P, step) { const ev = P.ev, W = this.W, A = this.A, pre = this.visTag === 'pre:' + P.week ? this.vis : null, post = this.homeVis(P);
    if (!pre) { await this.reconcile(P); this.sub = 'rev'; this.render(); await step(() => this.wait(2.5)); this.visTag = 'rev:' + P.week; return; }
    this.sub = 'rev'; this.render(); W.overview(.8); A.sync(pre, {}); A.showNames([...new Set(ev.acts.filter(a => a.k !== 'charge').map(a => a.to))]);
    const d = A.reveal(ev.acts.map(a => Object.assign({}, a))); await step(() => this.wait(d + 1.7));
    const occ = ev.acts.filter(a => a.k === 'expand' && pre.regions[a.to].owner !== a.team && post.regions[a.to].owner === a.team).map(a => ({ k: 'occupy', team: a.team, r: a.to, from: a.from }));
    const walls = post.regions.filter((r, i) => r.wall && !pre.regions[i].wall && r.owner != null && !occ.some(o => o.r === r.id)).map(r => ({ k: 'walls', r: r.id, team: r.owner }));
    const mid = JSON.parse(JSON.stringify(post)); mid.cfg = post.cfg; occ.forEach(o => { mid.regions[o.r] = JSON.parse(JSON.stringify(pre.regions[o.r])); });
    A.clearReveal(.5); A.syncGrow(mid, {}); A.pop(mid.regions.filter((r, i) => r.army !== pre.regions[i].army || r.cat !== pre.regions[i].cat).map(r => r.id));
    if (occ.length || walls.length) await step(() => W.batch([...occ, ...walls])); else await step(() => this.wait(.9));
    A.sync(post, {}); A.pop(occ.map(o => o.r)); A.showNames([]); this.vis = post; this.visTag = 'rev:' + P.week; await step(() => this.wait(.6)); },
  async scMarch(P, step) { const W = this.W, A = this.A, list = P.rd.b.filter(b => !b.done); if (this.visTag !== 'rev:' + P.week || !list.length) return; const out = [];
    if (list.length <= 2) { for (const b of list) { out.push(b.id); A.sync(this.homeVis(P, out), A.openHide()); this.sub = 'march:' + b.id; this.render(); const B = await step(() => this.open(b, P)); this.count(B, b, P); this.render(); await step(() => this.wait(.8)); } W.overview(1.2); }
    else { this.sub = 'march:all'; this.render(); W.overview(.8); A.sync(AU.state(P), A.openHide()); await step(() => Promise.all(list.map(b => this.open(b, P, { noCam: true }).then(B => this.count(B, b, P))))); await step(() => this.wait(.6)); } },
  /* سهام السؤال لمعركة واحدة: ما انطلق وما أصاب ومن ارتبك */
  volleyOf(B, o) { if (o.kind === 'field') { const [a, b] = o.atk; return { a: { fly: Math.max(a.hit, b.lost), kill: b.lost - (b.panic ? 1 : 0), panic: b.panic }, d: { fly: Math.max(b.hit, a.lost), kill: a.lost - (a.panic ? 1 : 0), panic: a.panic } }; }
    const me = o.atk.find(a => a.team === B.shown), hit = o.atk.reduce((s, a) => s + a.hit, 0), kill = Math.max(0, o.defLost - (o.defPanic ? 1 : 0)), lost = me ? me.lost : 0;
    return { a: { fly: Math.max(o.wall ? hit * 2 : hit, kill), kill, panic: !!o.defPanic }, d: { fly: Math.max(o.defHit, lost), kill: Math.max(0, lost - (me && me.panic ? 1 : 0)), panic: !!(me && me.panic) } }; },
  async scAnswer(P, step) { const W = this.W, A = this.A, res = P.res; this.sub = 'key'; this.render(); if (!res) return; const steps = res.battles.filter(o => this.find(o.id, P));
    await step(() => this.wait(steps.length ? 2.6 : 3.4)); if (!steps.length) return;
    const far = steps.filter(o => !this.find(o.id, P).show), near = steps.filter(o => this.find(o.id, P).show);
    const one = async (o, cam, last) => { const B = this.find(o.id, P); if (!B) return; this.info = { o, B }; if (cam) { this.sub = 'battle:' + o.id; this.render(); A.battleFocus(B, .9); await step(() => this.wait(.9)); }
      const upd = () => { const c = this.cnt[B.key] || (this.cnt[B.key] = {}); if (o.kind === 'field') { c.a = o.atk[0].n; c.d = o.atk[1].n; } else { const me = o.atk.find(a => a.team === B.shown); c.a = me ? me.n : 0; c.d = o.defN; } if (cam && this.info && this.info.B === B) { this.slot.drow = null; this.render(); } };
      B.onCount = (a, d) => { const c = this.cnt[B.key] || (this.cnt[B.key] = {}); c.a = a; c.d = d; if (!(cam && this.info && this.info.B === B)) return; [['a', a, c.a0], ['d', d, c.d0]].forEach(([k, n, n0]) => { const e = this.root.querySelector(`[data-cnt="${k}"]`), u = this.root.querySelector(`[data-bar="${k}"]`); if (e) e.textContent = AU.N(n); if (u) u.style.width = Math.max(0, Math.min(100, n / Math.max(1, n0 || 1) * 100)) + '%'; }); }; /* رقم البطاقة يتغيّر مع رقم الخريطة في اللحظة نفسها */
      const vol = A.battleVolley(B, this.volleyOf(B, o)); await step(() => vol); B.onCount = null; upd();
      if (o.out) await this.endBattle(B, o, P, step, { noCam: !cam, stay: cam && !last }); else if (cam) await step(() => this.wait(.5)); };
    const bg = Promise.all(far.map(o => one(o, false))); for (let i = 0; i < near.length; i++) await one(near[i], true, i === near.length - 1); await bg; this.sub = 'key2'; this.info = null; this.render(); W.overview(1.2); },
  /* ختام معركة: فتح (ومعه سقوط العاصمة)، أو صمود، أو فناء المهاجم. إن فتحها جيش غير المعروض يُبدَّل الجيش المعروض ثم يدخل */
  async endBattle(B, o, P, step, opt = {}) { const A = this.A, out = o.out, b = P.rd.b.find(x => x.id === o.id) || { sides: [] }, froms = b.sides.map(s => s.from), to = B.spec.to, cam = !opt.noCam;
    let cur = B; const show = t => { if (cam) { this.sub = 'end:' + o.id; this.info = { o, B: cur, end: t }; this.render(); } };
    const conquer = async (BB, land) => { show({ t: 'conquer', team: out.team, land, cap: out.capital, conceded: out.conceded }); if (out.capital) SFX.play('loot', 2.2); await step(() => A.battleEnd(BB, 'conquer', this.patch(P, [land, ...froms], true), opt)); if (out.capital && cam) await step(() => this.wait(1.6)); };
    const swap = async (from, land, def, endT) => { const wn = (o.atk || []).find(a => a.team === out.team), nA = wn ? Math.max(1, wn.n) : P.rg[land][1]; A.battleDrop(B, true); A.sync(this.vis, A.openHide()); this.W.skipping = true; const BB = await A.battleOpen({ from, to: land, atk: out.team, def, wall: false, nA, nD: 0, noCam: true }); this.kit.sceneDone(); BB.key = B.key + 's'; BB.shown = out.team; /* البطاقة تنتقل إلى الجيش الفاتح: اسمه وعدده */ const ws = b.sides.find(s => s.team === out.team) || {}; this.cnt[BB.key] = { a: nA, a0: Math.max(nA, ws.start || nA), d: 0, d0: (this.cnt[B.key] || {}).d0 || 1 }; if (cam) { /* الكاميرا تصل إلى الجيش الفاتح أولًا، ثم يتبدّل العنوان والبطاقتان معًا وهو في الصورة */ const dF = A.battleFocus(BB, .8, true) || .8; await step(() => this.wait(Math.max(.6, dF - .2))); } cur = BB; if (cam && endT) show(endT); else if (cam && this.info) { this.info = Object.assign({}, this.info, { B: BB }); this.render(); } return BB; };
    if (o.kind === 'field') { const [x, y] = b.sides;
      if (out.t === 'conquer') { if (out.team === x.team) await conquer(B, y.from); else { const BB = await swap(y.from, x.from, x.team, { t: 'conquer', team: out.team, land: x.from, cap: out.capital }); await conquer(BB, x.from); } }
      else { show({ t: out.t, team: out.team }); await step(() => A.battleEnd(B, out.t === 'both' || (out.t === 'fieldWin' && out.team !== x.team) ? 'repelled' : 'held', this.patch(P, froms), opt)); } return; }
    if (out.t === 'conquer') { if (out.conceded) { show({ t: 'concede', team: B.spec.def, land: to }); await step(() => A.battleFlee(B)); }
      if (out.team === B.shown) await conquer(B, to); else { const w = b.sides.find(s => s.team === out.team) || { from: B.spec.from }, alive = (this.cnt[B.key] || {}).a > 0; show({ t: 'beaten', team: B.shown, by: out.team, land: to, alive }); /* الجيش المعروض لم يفتحها: يُرى عائدًا (أو فانيًا) وبطاقته باقية، ثم يتبدّل العنوان والبطاقتان معًا إلى الجيش الفاتح */ await step(() => A.battleEnd(B, alive ? 'held' : 'repelled', null, { noCam: opt.noCam, stay: true })); const BB = await swap(w.from, to, B.spec.def, { t: 'conquer', team: out.team, land: to, cap: out.capital }); await conquer(BB, to); } return; }
    show({ t: out.t, land: to, last: out.last, team: out.team }); await step(() => A.battleEnd(B, out.t === 'repelled' ? 'repelled' : 'held', this.patch(P, [to, ...froms]), opt)); },
  async scRetreat(P, step) { const A = this.A; for (const e of P.ev.list) { const b = P.rd.b.find(x => x.id === e.b), B = b && this.find(b.id, P); if (!b || !B) continue;
      if (b.done && b.out) { A.battleFocus(B, .8); if (e.k !== 'c') { this.sub = 'end:' + b.id; this.info = { B, end: { t: 'withdraw', team: e.team, land: B.spec.to } }; this.render(); } await step(() => this.wait(.6)); await this.endBattle(B, { id: b.id, kind: b.kind, out: e.k === 'c' ? Object.assign({ conceded: true }, b.out) : { t: 'withdraw', team: e.team } }, P, step, {}); }
      else { this.sub = 'end:' + b.id; this.info = { B, end: { t: 'withdraw', team: e.team, land: B.spec.to } }; this.render();
        /* انسحب الجيش المعروض وبقي غيره يقاتل: يُرى عائدًا إلى أرضه، ثم تُفتح المعركة لمن بقي */
        if (B.shown === e.team && b.kind === 'land') { A.battleFocus(B, .8); await step(() => A.battleEnd(B, 'held', this.patch(P, [B.spec.from]), {})); } else await step(() => this.wait(1.4)); } } this.W.overview(1); },
  async scRoundEnd(P, step) { const A = this.A, W = this.W, ev = P.ev, held = (ev.held || []).map(id => this.find(id, P)).filter(Boolean), sum = ev.battles || [];
    const near = held.filter(B => B.show), far = held.filter(B => !B.show), fin = B => { const b = sum.find(x => x.id === B.id) || {}, froms = (b.sides || []).map(s => s.from); return this.patch(P, [B.spec.to, B.spec.from, ...froms]); };
    const bg = Promise.all(far.map(B => step(() => A.battleEnd(B, 'held', fin(B), { noCam: true }))));
    for (let i = 0; i < near.length; i++) { const B = near[i]; this.sub = 'end:' + B.id; this.info = { B, end: { t: B.kind === 'field' ? 'draw' : 'held', land: B.spec.to, time: true } }; this.render(); A.battleFocus(B, .8); await step(() => this.wait(.7)); await step(() => A.battleEnd(B, 'held', fin(B), { stay: i < near.length - 1 })); }
    await bg; this.sub = 'sum'; this.info = null; this.render(); W.overview(1.2); await step(() => this.wait(1)); },
  async scCrown(P, step) { const W = this.W; await this.reconcile(P); this.sub = 'win'; this.render(); const cap = P.teams[P.winner] && P.teams[P.winner].cap; if (cap != null) this.A.landShot(cap, 2.4, { band: .29 }); await step(() => this.wait(6)); this.sub = 'rank'; this.render(); W.overview(3); },
  // ---------- الطبقة المكتوبة ----------
  set(id, html, cls = '') { const el = $('#' + id, this.root); if (!el) return; const k = cls + '|' + html; if (this.slot[id] === k) return; this.slot[id] = k; el.className = html ? cls : 'hide'; el.innerHTML = html; this.dirty = true; if (id === 'drow') this.rowFit = false; },
  team(P, t) { return t == null || t < 0 ? { name: 'الأهالي', color: this.NEUC } : P.teams[t]; },
  title(t, s, px = 52) { return AU.H(t, px >= 72 ? 'display' : 'h1', this.px(px), 't') + (s ? `<div class="s">${AU.E(s)}</div>` : ''); },
  chips(P, f, order) { return (order || P.teams.map((_, i) => i)).map(i => { const t = P.teams[i], c = f(t, i); return c == null ? '' : `<div class="chip ${c.cls || ''}"><span class="bar" style="--c:${esc(t.color)}"></span><div><div class="n">${esc(t.name)}</div><div class="a">${c.a}</div></div>${c.tick ? `<span class="tick">${AU.IC.check}</span>` : ''}</div>`; }).join(''); },
  hitsTxt(n) { return n <= 0 ? 'بلا ضربات' : AU.plural(n, 'ضربة واحدة', 'ضربتان', 'ضربات', 'ضربة'); },
  /* صفّ بطاقات الفرق إن زاد عن عرض الشاشة: تتقاسم البطاقات العرض ويصير كلامها سطرين، فلا يخرج حرف من بطاقته */
  fitRow() { const el = $('#drow', this.root); if (!el || this.rowFit) return; this.rowFit = true; el.classList.remove('stack'); const par = el.offsetParent; if (!par || !el.firstElementChild || !el.firstElementChild.classList.contains('chip')) return; if (el.offsetWidth > par.clientWidth * .96 + 1) el.classList.add('stack'); },
  okTxt(P, t) { const on = P.teams[t].on, r = P.res ? P.res.ratios[t] : 0; return on ? `أصاب <b>${AU.N(Math.round(r * on))} من ${AU.N(on)}</b>` : 'لا أحد حاضر'; },
  qcard(q, o = {}) { const long = q.text.length > 110 || q.c.some(c => c.length > 34);
    return `<div class="kick">${AU.E(o.kick || '')}</div><div class="qt ${long ? 'long' : ''}">${AU.E(q.text)}</div><div class="opts">${q.c.map((c, i) => `<div class="opt ${q.a === i ? 'ok' : q.a != null || (o.wrong || []).includes(i) ? 'dim' : ''}"><span class="l">${AU.LET[i]}</span><span>${AU.E(c)}</span></div>`).join('')}</div>${o.foot || ''}`; },
  render() { const P = this.P; if (!P) return; const st = P.stage, sub = this.sub || '', u = n => this.px(n), M = RayatArmies.CFG.MONTHS; let top = '', topC = 'd-top', card = '', cardC = 'd-card', row = '', chip = '', timer = false;
    if (st !== 'lobby' && st !== 'intro' && st !== 'crown' && P.month != null) { const m = M[Math.min(4, P.month)]; chip = `<span>الشهر ${AU.ORD[Math.min(4, P.month)]}: <span class="gold">${esc(m.name)}</span></span><span class="sep"></span><span>باقٍ <span id="dclock">${AU.clock(P.clock ? P.clock.rem : 0)}</span></span>`; }
    const score = (t, i) => ({ a: `<b>${AU.pts(t.sc || 0)}</b> — ${AU.sol(t.so || 0)}` });
    if (st === 'lobby') { const url = joinUrl(P.code, P.fp), qr = url ? qrSvg(url) : ''; cardC = 'd-card';
      card = `<div class="lob">${qr ? `<div class="qr">${qr}</div>` : ''}<div>${AU.H('حرب الجيوش', 'display', u(84))}<div class="t-lead" style="font-size:${u(30)}px">صوّروا الرمز بجوالاتكم وادخلوا فرقكم</div><div class="code">${AU.E(P.code)}</div></div></div><div class="lteams" style="--n:${P.teams.length}">${P.teams.map((t, i) => { const m = Object.values(P.players).filter(p => p.t === i); return `<div class="lteam" style="--c:${esc(t.color)}"><b>${esc(t.name)}</b><span>${m.length ? esc(m.slice(0, 4).map(p => p.n).join('، ')) + (m.length > 4 ? ' و' + AU.N(m.length - 4) + ' غيرهم' : '') : 'بانتظار أعضائه'}</span></div>`; }).join('')}</div>`; }
    else if (st === 'intro') top = this.title('حرب الجيوش', 'خمسة شهور على الجزيرة، وجيش في كل أرض', 120);
    else if (st === 'month' && P.ev) { const ev = P.ev, U = AU.UNL(), o = ev.offer; cardC = 'd-card';
      card = `<div class="kick">الشهر ${AU.ORD[ev.i]}</div>${AU.H(ev.name, 'display', u(96))}${ev.unlock.length ? `<div class="unl">${ev.unlock.filter(k => U[k]).map(k => `<div class="u1">${AU.IC[U[k][0]]}<b>${esc(U[k][1])}</b><span>${AU.E(U[k][2])}</span></div>`).join('')}</div>` : ''}${ev.i > 0 ? `<div class="note">وصل المدد إلى أراضيكم${o ? ` — سفينة التاجر: <b>${AU.GOODS[o.cheap]}</b> أرخص، و${AU.GOODS[o.dear]} أغلى` : ''}</div><div class="note">تبدّلت الأدوار في الفرق: انظروا جوالاتكم</div>` : '<div class="note">لكل فريق عاصمة وأرض بجانبها. القائد يقرّر، وأمين الخزينة يشتري، وقائد الجيش ينقل</div>'}`; }
    else if (st === 'decide') { top = this.title('قرار هذا الأسبوع', 'القادة يقرّرون سرًّا، ثم تنكشف القرارات معًا'); timer = true; row = this.chips(P, (t, i) => { const d = P.dr && P.dr[i]; return Object.assign(score(t, i), { tick: d && d.ok, cls: d && d.ok ? 'ok' : t.on ? '' : 'dim' }); }); }
    else if (st === 'reveal' && P.ev) { top = this.title('انكشفت القرارات', 'هذه تحرّكات الفرق كلها'); row = this.chips(P, (t, i) => { const a = P.ev.acts.find(x => x.team === i); return { a: a ? (a.k === 'attack' ? (a.sea ? 'إنزال بحري على ' : 'هجوم على ') + `<b>${esc(AU.rname(P, a.to))}</b>` : a.k === 'expand' ? `توسّع إلى <b>${esc(AU.rname(P, a.to))}</b>` : 'حصاد: <span class="gold">ذهب مضاعف</span>') : '' }; }); }
    else if (st === 'march') { const b = P.rd && P.rd.b.find(x => 'march:' + x.id === sub); if (b) { const s = b.kind === 'field' ? null : this.prim(b); top = b.kind === 'field' ? this.title(`${P.teams[b.sides[0].team].name} و${P.teams[b.sides[1].team].name} يلتقيان`, 'زحف كلٌّ منهما على أرض الآخر، فالمعركة على الحد') : this.title(`جيش ${P.teams[s.team].name} ${s.sea ? 'يبحر' : 'يزحف'} إلى ${AU.rname(P, b.to)}`, b.sides.length > 1 ? 'ومعه في الهجوم: ' + b.sides.filter(x => x !== s).map(x => P.teams[x.team].name).join('، ') : ''); } else top = this.title('الجيوش تزحف', 'كل جيش إلى هدفه'); topC = 'd-top'; }
    else if ((st === 'question' || (st === 'answer' && (sub === 'key' || sub === ''))) && P.q) { const q = P.q, nA = P.ad ? Object.keys(P.ad).length : 0, nOn = Object.values(P.players).filter(p => p.on).length; cardC = 'd-card q top'; timer = st === 'question';
      card = this.qcard(q, { kick: `السؤال ${(P.rd ? P.rd.q : 0) + (st === 'answer' ? 0 : 1)} من ${P.rd ? P.rd.nQ : ''}${q.topic ? ' — ' + q.topic : ''}`, foot: st === 'question' ? `<div class="pbar"><u id="dbar" style="width:100%"></u></div><div class="qfoot"><span>أجاب ${AU.N(nA)} من ${AU.N(nOn)}</span><span>${P.rd && P.rd.b.some(b => !b.done) ? 'إجاباتكم ضربات في المعركة' : 'إجاباتكم ذهب'}</span></div>` : q.f ? `<div class="fact">${AU.E(q.f)}</div>` : '' });
      if (st === 'answer' && P.res) row = this.chips(P, (t, i) => ({ a: this.okTxt(P, i) + (P.res.gold[i] > 0 ? ` <span class="dash">—</span> <span class="gold">${AU.golds(P.res.gold[i])}</span>` : '') })); }
    else if (st === 'answer' && this.info && this.info.B && (sub.startsWith('battle:') || sub.startsWith('end:'))) { const { o, B, end } = this.info, c = this.cnt[B.key] || {}, land = AU.rname(P, B.spec.to), aT = this.team(P, B.spec.atk), dT = this.team(P, B.spec.def);
      const mA = o.kind === 'field' ? o.atk[0] : o.atk.find(a => a.team === B.shown), hitA = o.kind === 'field' ? o.atk[0].hit : o.atk.reduce((s, a) => s + a.hit, 0), hitD = o.kind === 'field' ? o.atk[1].hit : o.defHit;
      const side = (T, n, n0, m, k) => `<div class="side" style="--c:${esc(T.color)}"><div class="h"><span class="tc"></span>${esc(T.name)}<span class="cnt" data-cnt="${k}">${AU.N(Math.max(0, n || 0))}</span></div><div class="hb"><u data-bar="${k}" style="width:${Math.max(0, Math.min(100, (n || 0) / Math.max(1, n0) * 100))}%"></u></div><div class="m">${m}</div></div>`;
      const sa = side(aT, c.a, c.a0, `${this.okTxt(P, B.spec.atk)}: ${this.hitsTxt(hitA)}${o.wall ? ' (السور يصدّ نصفها)' : ''}`, 'a'), sd = side(dT, c.d, c.d0, B.spec.def == null ? `حامية الأرض: ${this.hitsTxt(hitD)}` : `${this.okTxt(P, B.spec.def)}: ${this.hitsTxt(hitD)}`, 'd');
      const right = (() => { try { const cam = this.W.camera, a = B.posA.clone().project(cam), d = B.posD.clone().project(cam); return a.x > d.x; } catch (e) { return true; } })();
      row = `<div class="duel">${right ? sa : sd}<div class="vs">${o.kind === 'field' ? (end && end.t === 'conquer' && end.land != null ? esc(AU.rname(P, end.land)) : 'على الحد') : esc(land)}</div>${right ? sd : sa}</div>`; top = end ? this.endTitle(P, end) : this.title(o.kind === 'field' ? 'معركة على الحد' : `معركة ${land}`, mA && o.atk.length > 1 && o.kind !== 'field' ? 'يهاجمها معه: ' + o.atk.filter(a => a !== mA).map(a => P.teams[a.team].name).join('، ') : ''); }
    else if (st === 'answer' && sub === 'key2' && P.res) { top = this.title('نتيجة السؤال'); row = this.chips(P, (t, i) => ({ a: this.okTxt(P, i) + (P.res.gold[i] > 0 ? ` <span class="dash">—</span> <span class="gold">${AU.golds(P.res.gold[i])}</span>` : '') })); }
    else if ((st === 'retreat' || st === 'roundEnd') && this.info && this.info.end && sub.startsWith('end:')) top = this.endTitle(P, this.info.end);
    else if (st === 'roundEnd') { const order = P.teams.map((_, i) => i).sort((a, b) => (P.teams[b].sc || 0) - (P.teams[a].sc || 0)); top = this.title(`ختام الأسبوع ${AU.N(P.week || 1)}`, 'الترتيب الآن'); row = this.chips(P, (t, i) => ({ a: `<b>${AU.pts(t.sc || 0)}</b> — <span class="gold">${AU.golds(t.g || 0)}</span>` }), order); }
    else if (st === 'bini' && P.bini) { const b = P.bini; timer = !!b.running; cardC = 'd-card';
      if (b.winner != null && this.biniCam === this.wantKey) top = this.title(`فريق ${P.teams[b.winner].name} يفوز بالبيني`, `جائزته: ${AU.sol(b.sol)} إلى عاصمته و${AU.golds(b.gold)}`); else card = b.winner != null ? `<div class="kick">فاز بالبيني</div>${AU.H(P.teams[b.winner].name, 'display', u(110))}<div class="note">جائزته: <b>${AU.sol(b.sol)}</b> إلى عاصمته و<b>${AU.golds(b.gold)}</b></div>` : `<div class="kick">بيني — الجائزة ×${AU.N(b.mult)}</div>${AU.H(b.name, 'display', u(88))}<div class="t-lead" style="font-size:${u(32)}px;max-width:${u(1100)}px;margin:${u(10)}px auto 0">${AU.E(b.desc || '')}</div><div class="note">${b.n ? `يشارك ${AU.N(b.n)} من كل فريق — ` : ''}للفائز: <b>${AU.sol(b.sol)}</b> و<b>${AU.golds(b.gold)}</b></div>`; }
    else if (st === 'tie' && P.tie) { const T = P.tie, q = T.q; cardC = 'd-card q top'; timer = !T.res && !(T.lock > 0);
      const line = T.res ? (T.res.ok ? `أصاب فريق ${P.teams[T.res.team].name}` : 'لم يُصب أحد') : T.buzz ? `${T.buzz.name} من ${P.teams[T.buzz.team].name} يختار` : T.lock > 0 ? 'اقرؤوا السؤال… الجرس يفتح الآن' : T.tried.length ? `أخطأ ${T.tried.length > 1 ? 'فرق' : 'فريق'} ${T.tried.map(t => P.teams[t].name).join('، ')}: الجرس للباقين` : 'اضغطوا الجرس';
      if (q) card = this.qcard(q, { kick: 'المواجهة الفاصلة — أول من يفوز مرتين', wrong: T.wrong, foot: `<div class="buzzer gold" id="dbuzz">${AU.E(line)}</div>` }); row = this.chips(P, (t, i) => ({ a: `<b>${AU.N((T.pts && T.pts[i]) || 0)}</b> من ٢` }), T.teams); }
    else if (st === 'crown' && P.winner != null) { const w = P.teams[P.winner]; if (sub !== 'rank') top = this.title(`${w.name} أبطال الجزيرة`, 'انتهت الحرب', 110);
      if (sub === 'rank' && P.rank) { cardC = 'd-card'; const aw = P.awards || { teams: [], players: [] };
        card = `<div class="kick">انتهت الحرب</div>${AU.H(w.name + ' أبطال الجزيرة', 'h1', u(68))}<div class="rank">${P.rank.map((r, k) => { const t = P.teams[r.team]; return `<div class="rk ${k === 0 ? 'first' : ''}"><span class="o">${AU.N(k + 1)}</span><span class="tc" style="--c:${esc(t.color)}"></span><span>${esc(t.name)}</span><span class="x">${AU.lands(r.lands != null ? r.lands : t.ld || 0)} — ${AU.sol(r.soldiers != null ? r.soldiers : t.so || 0)}</span><span class="p">${AU.pts(r.score != null ? r.score : t.sc || 0)}</span></div>`; }).join('')}</div>${(() => { /* الألقاب صفّان متوازنان إن زادت على أربعة: لا لقب وحده في صف */ const it = aw.teams.map(a => `<div class="a1"><b>${esc(a.name)}</b>${esc(P.teams[a.team].name)}</div>`).concat(aw.players.slice(0, 1).map(p => `<div class="a1"><b>أكثر المتسابقين إصابة</b>${esc(p.name)} — ${AU.N(p.ok)} إجابة</div>`)), h = Math.ceil(it.length / 2); return (it.length > 4 ? [it.slice(0, h), it.slice(h)] : it.length ? [it] : []).map((L, i) => `<div class="aw${i ? ' r2' : ''}">${L.join('')}</div>`).join(''); })()}`; cardC = 'd-card top'; } }
    this.dirty = false; this.set('dtop', top, topC); this.set('dchip', chip, 'd-chip'); this.set('dcard', card, cardC); this.set('drow', row, 'd-row'); this.fitRow(); this.set('dtimer', timer ? '<span id="dtm"></span>' : '', 'd-timer');
    this.set('dpause', P.paused ? `${AU.IC.pause}<span>المسابقة موقوفة مؤقتًا</span>` : '', 'paused'); this.hud.classList.toggle('hasTop', !!top); this.hud.classList.toggle('hasRow', !!row);
    if (this.dirty) { this.rects(); this.tickUI(); } },
  endTitle(P, e) { const land = e.land != null ? AU.rname(P, e.land) : '', tn = t => this.team(P, t).name;
    if (e.t === 'conquer') return e.cap ? this.title(`سقطت عاصمة ${tn(e.cap.of)}`, `فتحها جيش ${tn(e.team)}${e.cap.loot ? ' ونهب ' + AU.golds(e.cap.loot) : ''}، وصارت عاصمتهم ${AU.rname(P, e.cap.to)}`, 64) : this.title(`جيش ${tn(e.team)} ${e.conceded ? 'يدخل' : 'يفتح'} ${land}`, e.conceded ? 'تركها أهلها ونجوا بجيشهم' : 'الناجون يدخلون الأرض وينضم إليهم أهلها');
    if (e.t === 'beaten') return this.title(e.alive ? `جيش ${tn(e.team)} يعود` : `فني جيش ${tn(e.team)}`, `والأرض يفتحها جيش ${tn(e.by)}`);
    if (e.t === 'concede') return this.title(`${tn(e.team)} يتركون ${land}`, 'ينجو جيشهم إلى أرض مجاورة');
    if (e.t === 'held') return this.title(`صمدت ${land}`, e.time ? 'انتهت أسئلة الأسبوع والمدافع واقف' : e.last ? 'آخر معقل لا يسقط' : 'فني الطرفان، وبقيت الأرض لصاحبها بحارس واحد');
    if (e.t === 'repelled') return this.title(`صمدت ${land}`, 'فني الجيش المهاجم');
    if (e.t === 'withdraw') return this.title(`جيش ${tn(e.team)} ينسحب`, 'عاد بمن بقي من جنوده');
    if (e.t === 'fieldWin') return this.title(`جيش ${tn(e.team)} يكسب الميدان`, 'وأرض خصمه لا تسقط الآن');
    if (e.t === 'both') return this.title('فني الجيشان', 'لم يبقَ في الميدان أحد');
    return this.title('افترق الجيشان', 'انتهت أسئلة الأسبوع ولم يُحسم الميدان'); },
  rects() { if (!this.A) return; this.A.hudRects = ['dtop', 'dchip', 'dtimer', 'dcard', 'drow'].map(id => $('#' + id, this.root)).filter(el => el && !el.classList.contains('hide')).map(el => { const r = el.getBoundingClientRect(); return { x0: r.left, y0: r.top, x1: r.right, y1: r.bottom }; }).filter(r => r.x1 > r.x0); },
  tickUI() { const P = this.P; if (!P) return; if (this.running && this.W && this.runKey !== this.wantKey) this.W.skipping = true; const now = performance.now(), left = this.endAt ? Math.max(0, P.paused ? P.tm.r : this.endAt - now) : 0, tm = $('#dtm', this.root);
    if (tm) { const s = Math.ceil(left / 1000); tm.textContent = AU.N(s); tm.parentNode.classList.toggle('low', s <= 5); } const bar = $('#dbar', this.root); if (bar) bar.style.width = Math.max(0, Math.min(100, left / Math.max(1, this.dur) * 100)) + '%';
    const ck = $('#dclock', this.root); if (ck && P.clock) ck.textContent = AU.clock(P.clock.rem - (P.paused ? 0 : (now - this.at) / 1000)); }
};
