/* حرب الجيوش — ما يُرى على الجزيرة: معسكر كل أرض بجنوده وعدده، وأسهم كشف القرارات، ومعركة الاستنزاف.
   يُبنى فوق عالم رايات نفسه (W.kit)، ولا يغيّر في رايات شيئًا. كل جندي في المعسكر = جندي في الحساب. */
(function (G) {
  'use strict';
  const NEUTRAL = '#8f8a78';
  function ArmiesWorld(W) {
    const kit = W.kit, { THREE, V, R, M, TEAMS, scene, camera, groundY, hitObst, TREES, regionAtW, coastDist, SZ, UNIT_S, lerp, clamp, ease, seg, glide } = kit;
    const A = { busy: false }, NEU = TEAMS.length; TEAMS.push({ name: 'الأهالي', color: NEUTRAL, mark: '·', neutral: true }); // حاميات الأراضي التي لا يملكها فريق
    const tix = o => o == null ? NEU : o, colOf = o => TEAMS[tix(o)].color, rnd = kit.mkRnd(4177), HP = Math.PI / 2;
    const treeHit = (x, z, c) => TREES.some(o => o.s > .3 && Math.hypot(o.x - x, o.z - z) < o.r + c);

    // ---------- هندسة مدموجة (مجسّم واحد لكل الجنود الواقفين، فلا يثقل الرسم مهما كثروا) ----------
    const mx = (x, y, z, ry = 0, rx = 0, s = 1) => new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, 0, 'YXZ')), V(s, s, s));
    const merge = parts => { const pos = [], nor = [], col = [], c = new THREE.Color();
      parts.forEach(([g0, m, cl]) => { const g = g0.index ? g0.toNonIndexed() : g0; g.applyMatrix4(m); c.set(cl); const p = g.attributes.position.array, n = g.attributes.normal.array;
        for (let i = 0; i < p.length; i += 3) { pos.push(p[i], p[i + 1], p[i + 2]); nor.push(n[i], n[i + 1], n[i + 2]); col.push(c.r, c.g, c.b); } g.dispose(); if (g !== g0) g0.dispose(); });
      const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); o.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); return o; };
    const CY = (a, b, h, n) => new THREE.CylinderGeometry(a, b, h, n);
    // الجندي الواقف: نِسب جندي رايات نفسها (جسم بلون الفريق، خوذة، ترس بحافة ذهبية، رمح)، بمضلعات أقل
    const figTeam = merge([[CY(.016, .025, .05, 8), mx(0, .055, 0), '#ffffff'], [CY(.0055, .005, .034, 5), mx(.021, .058, .004, 0, .4), '#ffffff'], [CY(.0055, .005, .034, 5), mx(-.021, .058, .006, 0, .6), '#ffffff'],
      [CY(.019, .019, .004, 10), mx(-.026, .055, .016, -.5, HP), '#ffffff'], [new THREE.BoxGeometry(.004, .016, .02), mx(0, .112, -.002), '#ffffff'], [new THREE.PlaneGeometry(.034, .05), mx(0, .06, -.021, 0, .18), '#8a8a8a']]);
    const figFix = merge([[CY(.0055, .005, .03, 5), mx(-.008, .017, 0), '#5b3f2a'], [CY(.0055, .005, .03, 5), mx(.008, .017, 0), '#5b3f2a'], [new THREE.SphereGeometry(.0125, 8, 6), mx(0, .094, 0), '#d9b48f'],
      [new THREE.SphereGeometry(.0145, 8, 5, 0, Math.PI * 2, 0, Math.PI * .55), mx(0, .096, 0), '#c9ced4'], [new THREE.TorusGeometry(.019, .0022, 4, 10), mx(-.026, .055, .017, -.5), '#e9b949'],
      [CY(.0022, .0022, .2, 4), mx(.024, .105, .008), '#6b4f35'], [new THREE.ConeGeometry(.0055, .022, 6), mx(.024, .216, .008), '#c9ced4']]);
    // الخيمة: بيت قماش بسنام وباب، وحافة السنام وراية صغيرة بلون الفريق
    const poly = (...v) => { const g = new THREE.BufferGeometry(), a = []; for (let i = 1; i < v.length - 1; i++) a.push(...v[0], ...v[i], ...v[i + 1]); g.setAttribute('position', new THREE.Float32BufferAttribute(a, 3)); g.computeVertexNormals(); return g; }, I4 = new THREE.Matrix4();
    const TR = .1, TH = .135, TK = .52, tentFix = merge([[new THREE.ConeGeometry(TR, TH, 8), mx(0, TH / 2, 0, Math.PI / 8), '#d8c8a0'], [poly([-.03, 0, 0], [.03, 0, 0], [0, .075, -.042]), mx(0, .001, TR * .924 + .003), '#3f342a'], [CY(.0028, .0028, .06, 4), mx(0, TH + .028, 0), '#6b4f35']]);
    const tentTeam = merge([[new THREE.ConeGeometry(TR * (1 - TK) + .004, TH * (1 - TK) + .004, 8), mx(0, TH * TK + TH * (1 - TK) / 2 + .002, 0, Math.PI / 8), '#ffffff'], [new THREE.PlaneGeometry(.046, .026), mx(.026, TH + .045, 0), '#ffffff']]);
    const MAXF = 900, MAXT = 200, mTeam = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .78, side: THREE.DoubleSide }), mFix = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .72, side: THREE.DoubleSide });
    const inst = (g, m, n) => { const im = new THREE.InstancedMesh(g, m, n); im.castShadow = true; im.receiveShadow = true; im.frustumCulled = false; im.count = 0; scene.add(im); return im; };
    const fT = inst(figTeam, mTeam, MAXF), fF = inst(figFix, mFix, MAXF), tT = inst(tentTeam, mTeam, MAXT), tF = inst(tentFix, mFix, MAXT);
    const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _c = new THREE.Color(), _p = V(0, 0, 0), _s = V(1, 1, 1);
    const mat4 = (x, y, z, ry, s) => { _e.set(0, ry, 0); _q.setFromEuler(_e); return _m.compose(_p.set(x, y, z), _q, _s.set(s, s, s)); };

    // ---------- مواضع المعسكر: الجنود حلقتان حول الراية (الأمامي أولًا)، والخيام خلفها في أرض خالية ----------
    const camps = {}, TENT_S = 1.25, TENT_R = .1 * TENT_S, FQ = SZ.house * (kit.opt.fortScale || 1), FORT = { rx: .15 * FQ, rz: .13 * FQ, h: .06 * FQ, tw: .026 * FQ };
    const freeFig = (x, z, id) => regionAtW(x, z) === id && coastDist(x, z) > .06 && !hitObst(x, z, .034) && !treeHit(x, z, .03);
    function camp(id) { if (camps[id]) return camps[id]; const I = R[id], r = M.regions[id], big = r.type === 'castle' ? 2 : r.type === 'capital' ? 1 : 0, slots = [];
      const [cx, cz] = big ? [I.x, I.z] : I.yard; let front = 0;
      if (!big) { [[.12, 8], [.215, 14]].forEach(([rad, n]) => { for (let i = 0; i < n; i++) { const a = HP + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * (Math.PI * 2 / n), x = cx + Math.cos(a) * rad, z = cz + Math.sin(a) * rad * .85; // حلقتان حول الراية داخل السور، من الأمام (جهة الكاميرا) إلى الخلف
            if (Math.hypot(x - I.flagSpot[0], z - I.flagSpot[1]) < .055) continue; slots.push([x, z, Math.atan2(x - cx, (z - cz) / .85)]); } }); }
      else { const RG = kit.RING(r.type), z0 = RG.rz + (big === 2 ? .2 : .14), cols = big === 2 ? 10 : 8, sp = .088, clear = (x, z) => regionAtW(x, z) === id && coastDist(x, z) > .08 && !hitObst(x, z, .075) && !treeHit(x, z, .06); // العاصمة والقلعة: الجيش صفوف أمام السور، فيُرى كله
        // يُختار للصفوف أقرب مكان خالٍ تمامًا أمام السور (لا بيت بين الجنود ولا شجرة)
        let best = null; for (const oz of [0, .1, .2, .32]) for (const ox of [0, -.15, .15, -.3, .3, -.48, .48]) { const got = []; for (let row = 0; row < 3; row++) for (let i = 0; i < cols; i++) { const x = cx + ox + ((i % 2 ? 1 : -1) * Math.ceil(i / 2) - (cols % 2 ? 0 : -.5)) * sp, z = cz + z0 + oz + row * sp; if (clear(x, z)) got.push([x, z, 0, row]); }
          const sc = Math.min(got.length, 20) - (Math.abs(ox) + oz) * 6; if (!best || sc > best.sc) best = { sc, got, oz }; }
        best.got.sort((a, b) => a[3] - b[3]).slice(0, 20).forEach(q => { slots.push([q[0], q[1], 0]); front = Math.max(front, z0 + best.oz + q[3] * sp); }); }
      const tents = [], radT = big === 2 ? [1.05, 1.22] : big === 1 ? [.62, .78] : [FORT.rx + FORT.tw + TENT_R + .05, FORT.rx + FORT.tw + TENT_R + .2], flat = (x, z) => Math.abs(groundY(x + .1, z) - groundY(x - .1, z)) < .07 && Math.abs(groundY(x, z + .1) - groundY(x, z - .1)) < .07;
      for (const rad of radT) for (let i = 0; i < 13 && tents.length < 3; i++) { const a = -HP + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * .4, x = cx + Math.cos(a) * rad, z = cz + Math.sin(a) * rad * .85; // من الخلف إلى الجانبين، فلا تحجب الخيامُ الجنود
        if (regionAtW(x, z) !== id || coastDist(x, z) < .2 || hitObst(x, z, TENT_R + .02, 0, true) || treeHit(x, z, TENT_R + .02) || !flat(x, z) || tents.some(t => Math.hypot(t[0] - x, t[1] - z) < TENT_R * 2 + .06)) continue; tents.push([x, z, Math.atan2(cx - x, cz - z)]); }
      return camps[id] = { slots, tents, c: [cx, cz], big, front }; }

    // ---------- العدد فوق كل أرض ----------
    const btex = {}, badges = {};
    const badgeTex = (o, n, big) => { const key = [o, n, big].join(); if (btex[key]) return btex[key]; const c = document.createElement('canvas'); c.width = c.height = 144; const g = c.getContext('2d'), col = o == null ? '#6d6858' : TEAMS[o].color;
      g.beginPath(); g.arc(72, 72, 66, 0, 7); g.fillStyle = 'rgba(8,22,30,.5)'; g.fill(); g.beginPath(); g.arc(72, 72, 61, 0, 7); g.fillStyle = '#fbf6ea'; g.fill();
      g.beginPath(); g.arc(72, 72, 53, 0, 7); g.fillStyle = col; g.fill(); const gr = g.createLinearGradient(0, 19, 0, 125); gr.addColorStop(0, 'rgba(255,255,255,.2)'); gr.addColorStop(1, 'rgba(0,0,0,.22)'); g.fillStyle = gr; g.fill();
      g.font = `700 ${n > 99 ? 52 : n > 9 ? 66 : 76}px TSans`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = 'rgba(0,0,0,.28)'; g.fillText(String(n), 72, 80); g.fillStyle = '#fff'; g.fillText(String(n), 72, 77);
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return btex[key] = t; };
    const mkBadge = (size) => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ depthTest: false, transparent: true, sizeAttenuation: false })); sp.scale.set(size, size, 1); sp.renderOrder = 12; sp.userData.size = size; scene.add(sp); return sp; };
    const BSZ = .0185;
    function setBadge(id, o, n) { const I = R[id], C = camp(id); let b = badges[id]; if (!b) b = badges[id] = mkBadge(BSZ); const key = o + ':' + n; if (b.userData.key !== key) { b.userData.key = key; b.material.map = badgeTex(o, n, 0); b.material.needsUpdate = true; b.userData.pop = W.time; }
      b.visible = n > 0 || o != null; const tall = I.flagY != null; if (o != null) { const [fx, fz] = I.flagSpot; b.position.set(fx, (tall ? I.flagY : groundY(fx, fz)) + I.flagH + .11, fz); } else b.position.set(C.c[0], (tall ? I.flagY + .2 : groundY(C.c[0], C.c[1]) + .42), C.c[1]); b.userData.base = b.position.clone(); b.userData.w = kit.M.regions[id].type === 'castle' ? 3 : kit.M.regions[id].type === 'capital' ? 2 : 1; }

    // ---------- المنجنيق الرابض ونار المخيم ----------
    const cats = {}, fires = {}, logGeo = merge([[CY(.008, .008, .05, 5), mx(0, .008, 0, 0, HP), '#4a3626'], [CY(.008, .008, .05, 5), mx(0, .008, 0, 1.05, HP), '#3d2c1f'], [CY(.008, .008, .05, 5), mx(0, .008, 0, 2.1, HP), '#4a3626']]);
    function setCat(id, o) { const cur = cats[id]; if ((cur ? cur.o : null) === o) return; if (cur) { scene.remove(cur.g); delete cats[id]; } if (o == null) return; const C = camp(id), sp = kit.freeNear(C.c[0] + (C.big ? .5 : .3), C.c[1] + .12, id, .08), g = kit.catapult(tix(o)); g.position.set(sp[0], groundY(sp[0], sp[1]), sp[1]); g.rotation.y = .6; cats[id] = { g, o }; }
    function setFire(id, on) { const C = camp(id); if (!!fires[id] === !!(on && C.tents.length)) return; if (fires[id]) { const f = fires[id]; scene.remove(f.logs); scene.remove(f.tc.sp); kit.torches.splice(kit.torches.indexOf(f.tc), 1); delete fires[id]; return; }
      const t = C.tents[0], x = t[0] + Math.sin(t[2]) * .17, z = t[1] + Math.cos(t[2]) * .17, y = groundY(x, z), logs = new THREE.Mesh(logGeo, mFix); logs.position.set(x, y, z); scene.add(logs); fires[id] = { logs, tc: kit.torch(x, y + .045, z, 1.5) }; }

    // ---------- مطابقة الحالة: الرايات والأسوار من عالم رايات، والمعسكرات والأعداد من هنا ----------
    let ownKey = ''; A.tint = {};
    const placeNames = () => M.regions.forEach(r => { const C = camp(r.id), L = kit.labels[r.id]; if (L && C.big && C.front) L.position.set(C.c[0], groundY(C.c[0], C.c[1] + C.front + .16) + .04, C.c[1] + C.front + .16); }); // اسم العاصمة والقلعة تحت صفوف الجيش لا فوقها
    A.sync = (st, hide = {}, soft = false) => { A.state = st; A.hide = hide; const key = st.regions.map(r => (r.owner == null ? '-' : r.owner) + (r.wall ? 'w' : '')).join('');
      if (key !== ownKey && !soft) { ownKey = key; W.setState({ regions: st.regions.map(r => ({ id: r.id, owner: r.owner, walls: !!r.wall, tower: false, garrison: null })), teams: st.teams.map(() => ({ capLevel: 1 })) }); placeNames(); }
      let nf = 0, nt = 0; st.regions.forEach(r => { const C = camp(r.id), n = Math.max(0, hide[r.id] != null ? hide[r.id] : r.army), own = A.tint[r.id] !== undefined ? A.tint[r.id] : r.owner; _c.set(colOf(own));
        for (let i = 0; i < Math.min(n, C.slots.length) && nf < MAXF; i++) { const [x, z, ry] = C.slots[i]; mat4(x, groundY(x, z), z, ry, UNIT_S); fT.setMatrixAt(nf, _m); fF.setMatrixAt(nf, _m); fT.setColorAt(nf, _c); nf++; }
        const tn = r.army > 0 ? Math.min(C.tents.length, Math.ceil(r.army / 6)) : 0; for (let i = 0; i < tn && nt < MAXT; i++) { const [x, z, ry] = C.tents[i]; mat4(x, groundY(x, z) - .004, z, ry, TENT_S); tT.setMatrixAt(nt, _m); tF.setMatrixAt(nt, _m); tT.setColorAt(nt, _c); nt++; }
        setBadge(r.id, own, r.army); setFire(r.id, tn > 0); setCat(r.id, r.cat ? own : null); });
      fT.count = fF.count = nf; tT.count = tF.count = nt; [fT, fF, tT, tF].forEach(im => { im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; }); A.shown = { figs: nf, tents: nt }; };
    // أسماء الأراضي العادية تظهر عند الاقتراب فقط؛ من بعيد يكفي العدد والراية، ولا اسم يغطي عددًا
    W.labelFilter = l => (l.userData.pri || 1) > 1 || kit.camNow.pos.distanceTo(kit.camNow.look) < 9; W.reservedFn = () => A.badgeRects();
    A.refresh = () => { Object.keys(btex).forEach(k => { btex[k].dispose(); delete btex[k]; }); Object.values(badges).forEach(b => { b.userData.key = null; }); if (A.state) A.sync(A.state, A.hide); };

    // ---------- أسهم كشف القرارات: شريط قماشي فوق الخريطة يمتد من أرض القرار إلى هدفه ----------
    const reveal = [], marks = []; let fx = [];
    function arrowPath(e) { const a = e.from, b = e.to, N = 48, pts = [], C0 = camp(a), C1 = camp(b), nav = e.sea ? W.navalPlan(e.team, null, b) : null;
      if (nav) { for (let i = 0; i <= N; i++) { const q = nav.route.getPointAt(i / N); pts.push([q.x, .3 + Math.sin(i / N * Math.PI) * .12, q.z]); } const L = pts.length, t = nav.cross; pts[L - 1] = [lerp(pts[L - 2][0], t[0], .7), .3, lerp(pts[L - 2][2], t[1], .7)]; } // السهم يسلك طريق السفن حول الساحل
      else { const [ax, az] = C0.c, [bx, bz] = C1.c, dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz) || 1, ux = dx / L, uz = dz / L, MINL = .7; let o0 = C0.big === 2 ? .75 : C0.big ? .45 : FORT.rx + .1, o1 = C1.big === 2 ? .85 : C1.big ? .55 : FORT.rx + .16; if (L - o0 - o1 < MINL) o0 = L - o1 - MINL; // أرضان متلاصقتان: يبدأ السهم من خلف المعسكر فيبقى له بدن يُرى، ولا يدخل رأسه السور
        const x0 = ax + ux * o0, z0 = az + uz * o0, x1 = bx - ux * o1, z1 = bz - uz * o1, L2 = Math.max(.2, L - o0 - o1), mxp = (x0 + x1) / 2 - uz * L2 * .16, mzp = (z0 + z1) / 2 + ux * L2 * .16;
        for (let i = 0; i <= N; i++) { const u = i / N, v = 1 - u; pts.push([v * v * x0 + 2 * v * u * mxp + u * u * x1, 0, v * v * z0 + 2 * v * u * mzp + u * u * z1]); }
        const y0 = groundY(x0, z0), y1 = groundY(x1, z1), H = .26 + .1 * L2; pts.forEach((p, i) => { const u = i / N; p[1] = Math.max(lerp(y0, y1, u) + .24 + Math.sin(u * Math.PI) * H, groundY(p[0], p[2]) + .26); });
        for (let k = 0; k < 3; k++) for (let i = 1; i < N; i++) pts[i][1] = Math.max(pts[i][1], (pts[i - 1][1] + pts[i][1] * 2 + pts[i + 1][1]) / 4); } // انحناء ناعم فوق التلال
      let len = 0; const acc = [0]; for (let i = 1; i <= N; i++) { len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][2] - pts[i - 1][2]); acc.push(len); } return { pts, acc, len, N }; }
    function ribbon(path, color, o) { const { N } = path, geo = new THREE.BufferGeometry(), pos = new Float32Array((N * 6 + 3) * 3), nor = new Float32Array((N * 6 + 3) * 3); for (let i = 1; i < nor.length; i += 3) nor[i] = 1;
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
      const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: new THREE.Color(color).multiplyScalar(o.glow ? .55 : 1), roughness: .9, side: THREE.DoubleSide, transparent: true, emissive: new THREE.Color(color).multiplyScalar(o.glow || 0) })); m.castShadow = !!o.shadow; m.frustumCulled = false; m.renderOrder = o.order || 0; scene.add(m); return m; }
    // يرسم الشريط حتى نسبة التقدم p: البدن ثم رأس السهم في المقدمة، مع تموّج قماشي خفيف
    function drawArrow(ar, p, t) { const { pts, acc, len, N } = ar.path, at = s => { s = clamp(s, 0, len); let i = 1; while (i < N && acc[i] < s) i++; const k = (s - acc[i - 1]) / ((acc[i] - acc[i - 1]) || 1), a = pts[i - 1], b = pts[i], tx = b[0] - a[0], tz = b[2] - a[2], tl = Math.hypot(tx, tz) || 1;
        return [lerp(a[0], b[0], k), lerp(a[1], b[1], k) + Math.sin(s * 9 - t * 3.2 + ar.ph) * .012, lerp(a[2], b[2], k), tx / tl, tz / tl]; };
      const tip = len * p, hl = Math.min(ar.hl, tip * .6), sB = tip - hl, seg0 = len / N;
      ar.meshes.forEach(({ m, pad, dy }) => { const P = m.geometry.attributes.position.array; let n = 0; const put = (x, y, z) => { P[n++] = x; P[n++] = y + dy; P[n++] = z; };
        const nS = Math.max(1, Math.ceil(sB / seg0)); let prev = null;
        for (let i = 0; i <= nS; i++) { const s = sB * i / nS, [x, y, z, tx, tz] = at(s), w = lerp(ar.w0, ar.w1, s / len) + pad, cur = [x - tz * w, y, z + tx * w, x + tz * w, y, z - tx * w];
          if (prev && !(ar.dash && Math.floor((s - seg0 * .5) / ar.dash) % 2)) { put(prev[0], prev[1], prev[2]); put(prev[3], prev[4], prev[5]); put(cur[0], cur[1], cur[2]); put(prev[3], prev[4], prev[5]); put(cur[3], cur[4], cur[5]); put(cur[0], cur[1], cur[2]); } prev = cur; }
        if (hl > .01) { const [x, y, z, tx, tz] = at(sB), [x2, y2, z2] = at(tip), wh = (ar.wh + pad * 1.6) * Math.min(1, hl / ar.hl); put(x - tz * wh - tx * pad, y, z + tx * wh - tz * pad); put(x + tz * wh - tx * pad, y, z - tx * wh - tz * pad); put(x2 + tx * pad * 2, y2 - .03, z2 + tz * pad * 2); }
        m.geometry.setDrawRange(0, n / 3); m.geometry.attributes.position.needsUpdate = true; }); }
    function addArrow(e, t0) { const path = arrowPath(e), atk = e.k === 'attack', col = colOf(e.team), dark = '#' + new THREE.Color(col).multiplyScalar(.34).getHexString();
      const ar = { e, path, t0, ph: rnd() * 6, w0: atk ? .085 : .05, w1: atk ? .115 : .06, wh: atk ? .27 : .16, hl: atk ? .46 : .3, dash: atk ? (e.sea ? .3 : 0) : .2, dur: clamp(path.len / 2.6, .7, 1.5), meshes: [] };
      ar.meshes.push({ m: ribbon(path, dark, { order: 1 }), pad: .026, dy: -.012 }, { m: ribbon(path, col, { shadow: true, glow: .62, order: 2 }), pad: 0, dy: 0 }); reveal.push(ar); return ar; }
    // الشحن: حلقات ذهبية تتسع حول العاصمة وذهب يتصاعد منها
    function addCharge(e, t0) { const C = camp(e.at), y = groundY(C.c[0], C.c[1]) + .03, rings = [0, 1].map(i => { const m = new THREE.Mesh(new THREE.RingGeometry(.84, 1, 56), new THREE.MeshBasicMaterial({ color: '#f6cf63', transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false })); m.rotation.x = -HP; m.position.set(C.c[0], y + i * .004, C.c[1]); m.visible = false; scene.add(m); return m; });
      fx.push({ k: 'charge', rings, t0, rad: C.big ? .85 : .55, c: C.c, y, next: 0 }); }
    A.mark = (ids, team) => { A.unmark(); ids.forEach(id => { const C = camp(id), m = new THREE.Mesh(new THREE.RingGeometry(.84, 1, 48), new THREE.MeshBasicMaterial({ color: '#ffe08a', transparent: true, opacity: .9, side: THREE.DoubleSide, depthWrite: false, depthTest: false })); m.renderOrder = 6; m.rotation.x = -HP; m.position.set(C.c[0], groundY(C.c[0], C.c[1]) + .035, C.c[1]); m.userData.rad = C.big === 2 ? .95 : C.big ? .62 : FORT.rx + .14; m.scale.setScalar(m.userData.rad); scene.add(m); marks.push(m); }); };
    A.unmark = () => { marks.forEach(m => { scene.remove(m); m.geometry.dispose(); m.material.dispose(); }); marks.length = 0; };
    A.reveal = (acts) => { A.clearReveal(0); acts.forEach((e, i) => { const t0 = W.time + .25 + i * .16; if (e.k === 'charge') addCharge(e, t0); else addArrow(e, t0); }); W.emit('sfx', { k: 'reveal', at: .25 }); return .25 + acts.length * .16 + 1.2; };
    A.clearReveal = (d = .45) => { const t = W.time; reveal.forEach(ar => { ar.out = t; ar.outD = d; }); fx.forEach(f => { f.out = t; f.outD = d; }); if (!d) tick(); };
    const _sv = V(0, 0, 0);
    function spreadBadges() { const el = kit.renderer.domElement, Wp = el.clientWidth || 1280, Hp = el.clientHeight || 720, P5 = camera.projectionMatrix.elements[5], L = Object.values(badges).filter(b => b.visible && b.userData.base); if (L.length < 2) return;
      L.forEach(b => { _sv.copy(b.userData.base).project(camera); const u = b.userData; u.px = (_sv.x * .5 + .5) * Wp; u.py = (-_sv.y * .5 + .5) * Hp; u.pz = _sv.z; u.x0 = u.px; u.y0 = u.py; u.hp = u.size * P5 * .5 * Hp; });
      for (let it = 0; it < 4; it++) for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const a = L[i].userData, b = L[j].userData; if (Math.abs(a.pz) > 1 || Math.abs(b.pz) > 1) continue; let dx = b.px - a.px, dy = b.py - a.py, d = Math.hypot(dx, dy); const min = (a.hp + b.hp) * .5; if (d >= min) continue; if (d < .01) { dx = 1; dy = 0; d = 1; } const push = min - d, ka = b.w / (a.w + b.w), kb = 1 - ka; a.px -= dx / d * push * ka; a.py -= dy / d * push * ka; b.px += dx / d * push * kb; b.py += dy / d * push * kb; }
      L.forEach(b => { const u = b.userData; if (Math.abs(u.px - u.x0) < .2 && Math.abs(u.py - u.y0) < .2) { b.position.copy(u.base); return; } _sv.set(u.px / Wp * 2 - 1, -(u.py / Hp * 2 - 1), u.pz).unproject(camera); b.position.copy(_sv); }); }
    function tick() { const t = W.time; spreadBadges();
      for (let i = reveal.length - 1; i >= 0; i--) { const ar = reveal[i], gone = ar.out != null ? (ar.outD ? clamp((t - ar.out) / ar.outD) : 1) : 0; if (gone >= 1) { ar.meshes.forEach(({ m }) => { scene.remove(m); m.geometry.dispose(); m.material.dispose(); }); reveal.splice(i, 1); continue; }
        const p = ease(clamp((t - ar.t0) / ar.dur)); ar.meshes.forEach(({ m }) => { m.visible = p > .02; m.material.opacity = 1 - gone; }); if (p > .02) drawArrow(ar, p, t); }
      for (let i = fx.length - 1; i >= 0; i--) { const f = fx[i], gone = f.out != null ? (f.outD ? clamp((t - f.out) / f.outD) : 1) : 0; if (gone >= 1) { f.rings.forEach(m => { scene.remove(m); m.geometry.dispose(); m.material.dispose(); }); fx.splice(i, 1); continue; }
        const lt = t - f.t0; f.rings.forEach((m, k) => { const q = ((lt - k * .7) % 1.6) / 1.6; m.visible = lt > k * .7; m.scale.setScalar(lerp(.25, 1, ease(clamp(q))) * f.rad); m.material.opacity = (1 - gone) * .8 * Math.sin(clamp(q) * Math.PI); }); if (lt > 0 && !gone && t > f.next) { f.next = t + .09; const a = rnd() * 6.28, d = rnd() * .22; kit.puff(f.c[0] + Math.cos(a) * d, f.y + .25 + rnd() * .2, f.c[1] + Math.sin(a) * d, t, { col: '#ffd24a', size: .06, life: .9, vy: .32, spread: .25, additive: true, op: 1 }); } }
      marks.forEach((m, i) => { const q = .5 + .5 * Math.sin(t * 4 + i); m.scale.setScalar(m.userData.rad * (1 + .06 * q)); m.material.opacity = .55 + .4 * q; });
      Object.values(badges).forEach(b => { const k = clamp((t - (b.userData.pop || -9)) / .35), s = b.userData.size * (1 + .35 * Math.sin(k * Math.PI)); b.scale.set(s, s, 1); }); }
    const step0 = W.step; W.step = (dt, draw) => { tick(); step0(dt, draw); };
    A.badgeRects = () => { const el = kit.renderer.domElement, Wp = el.clientWidth || 1280, Hp = el.clientHeight || 720, P5 = camera.projectionMatrix.elements[5], v = V(0, 0, 0); return Object.values(badges).filter(b => b.visible).map(b => { v.copy(b.position).project(camera); const x = (v.x * .5 + .5) * Wp, y = (-v.y * .5 + .5) * Hp, h = b.userData.size * P5 * .5 * Hp; return { x0: x - h / 2, x1: x + h / 2, y0: y - h / 2, y1: y + h / 2 }; }); };

    // ---------- معركة الاستنزاف: جيشان متقابلان بعددهما، وبعد كل سؤال تنطلق السهام فيتساقط الجنود ----------
    const shaftGeo = merge([[CY(.0016, .0016, .048, 5), mx(0, 0, 0), '#4a3a2a'], [new THREE.ConeGeometry(.0038, .011, 5), mx(0, .029, 0), '#d5d9dd'], [new THREE.PlaneGeometry(.01, .013), mx(0, -.019, 0), '#f3eee2'], [new THREE.PlaneGeometry(.01, .013), mx(0, -.019, 0, HP), '#f3eee2']]), shaftMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8, side: THREE.DoubleSide });
    const freeStand = (x, z) => kit.onLand(x, z) && coastDist(x, z) > .05 && !hitObst(x, z, .03) && !treeHit(x, z, .03);
    // صفوف متراصة خلف نقطة المقدمة: خمسة في الصف، وما حجبه بيت أو شجرة يُترك
    function ranks(c, dir, n, wide = 5) { const out = [], sp = .092; for (let row = 0; row < 9 && out.length < n; row++) { const left = n - out.length, cnt = Math.min(wide, left); for (let i = 0; i < wide && out.length < n; i++) { const off = (i - (Math.min(wide, cnt) - 1) / 2) * sp; if (i >= cnt) break; const x = c[0] - dir[0] * row * sp - dir[1] * off, z = c[1] - dir[1] * row * sp + dir[0] * off; if (freeStand(x, z)) out.push([x, z]); } } return out; }
    const fortPoly = id => { const I = R[id], t = M.regions[id].type, big = t === 'castle' || t === 'capital', RG = big ? kit.RING(t) : FORT, c = big ? [I.x, I.z] : I.yard, n = big ? (t === 'castle' ? 8 : 6) : 6; return { c, RG, v: Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2 + Math.PI / n; return [c[0] + Math.cos(a) * RG.rx, c[1] + Math.sin(a) * RG.rz]; }) }; };
    function bigBadge() { return mkBadge(.05); }
    // نصف الجيش رماة: قوس في اليد بدل الرمح، فالسهام تخرج من أقواس تُرى
    const bowGeo = merge([[new THREE.TorusGeometry(.032, .0017, 4, 10, Math.PI), new THREE.Matrix4().makeRotationZ(-HP).multiply(new THREE.Matrix4().makeRotationX(HP)), '#5a4028'], [CY(.0006, .0006, .064, 3), I4, '#efe9da']]);
    const archer = u => { u.userData.spear.visible = false; const b = new THREE.Mesh(bowGeo, shaftMat); b.position.set(.02, .066, .03); b.castShadow = true; u.userData.g.add(b); u.userData.archer = true; return u; };
    function setBig(b, o, n) { if (b.userData.key === o + ':' + n) return; b.userData.key = o + ':' + n; b.material.map = badgeTex(o, n, 1); b.material.needsUpdate = true; b.userData.pop = W.time; }
    const fallOf = (u, t) => { const d = u.userData.dead; if (!d) return; const f = clamp((t - d.t) / .45), g = clamp((t - d.t - .9) / .6); u.rotation.order = 'YXZ'; u.rotation.x = -1.42 * ease(f); u.position.y = d.y + Math.sin(f * Math.PI) * .012 - g * .03; u.scale.setScalar(UNIT_S * (1 - ease(g))); u.visible = g < .98; };

    /* فتح المعركة: الجيش يزحف من أرضه ويصطفّ، والمدافعون في صفّهم (أو على سورهم)، والعدد فوق كل جيش.
       spec = { from, to, atk, def(null=أهالي), nA, nD, wall } */
    A.battleOpen = async (spec) => { A.busy = W.busy = true; const { from, to, atk, def, wall } = spec, I = R[to], tgt = M.regions[to], B = { spec, units: [], defs: [], arrows: [], nA: spec.nA, nD: spec.nD }; A.B = B;
      const c0 = kit.crossing(from, to), [fx0, fz0] = kit.P(...M.regions[from].at), d0 = [c0[0] - fx0, c0[1] - fz0], dl = Math.hypot(...d0) || 1; let dir = [d0[0] / dl, d0[1] / dl], front, defFront = null; B.c0 = c0;
      if (wall) { const F = fortPoly(to), a0 = Math.atan2(c0[1] - F.c[1], c0[0] - F.c[0]); B.fort = F; let spot = null;
        for (let k = 0; k < 19 && !spot; k++) { const aa = a0 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * .16; for (const o of [.4, .5, .6]) { const x = F.c[0] + Math.cos(aa) * (F.RG.rx + o), z = F.c[1] + Math.sin(aa) * (F.RG.rz + o); if (!hitObst(x, z, .13) && coastDist(x, z) > .2 && !treeHit(x, z, .1)) { spot = [x, z, aa]; break; } } }
        if (!spot) spot = [F.c[0] + Math.cos(a0) * (F.RG.rx + .45), F.c[1] + Math.sin(a0) * (F.RG.rz + .45), a0]; const dd = Math.hypot(F.c[0] - spot[0], F.c[1] - spot[1]) || 1; dir = [(F.c[0] - spot[0]) / dd, (F.c[1] - spot[1]) / dd]; front = [spot[0], spot[1]]; B.wallA = spot[2]; }
      else { front = [c0[0] - dir[0] * .2, c0[1] - dir[1] * .2]; defFront = [c0[0] + dir[0] * .22, c0[1] + dir[1] * .22]; }
      B.dir = dir; B.front = front;
      // المهاجمون: يزحفون صفًّا على الطريق ثم يصطفون
      const nShow = Math.min(spec.nA, 20); for (let i = 0; i < nShow; i++) { const u = kit.soldier(tix(atk)); B.units.push(i % 2 ? archer(u) : u); } const slotsA = ranks(front, dir, nShow); while (slotsA.length < nShow) slotsA.push(slotsA[slotsA.length - 1] || front);
      const colLen = B.units.reduce((s, u, i) => s + (i % 2 === 0 ? kit.spacing(u) : 0), 0), endP = [front[0] - dir[0] * .02, front[1] - dir[1] * .02], start = kit.muster(wall ? c0 : front, wall ? [d0[0] / dl, d0[1] / dl] : dir, colLen + .45, from);
      const full = kit.findPath(start, endP, .08, null, false, [from, to]) || kit.findPath(start, endP, .05) || [start, endP], crv = kit.curve(full), len = crv.getLength(), s0 = Math.min(colLen + .02, len * .9); B.crv = crv; B.len = len; B.s0 = s0;
      // المدافعون: على السور من جهة الهجوم، والباقون خلفه في الساحة؛ أو صفوف عند الحد
      const nD = Math.min(spec.nD, 20), dslots = [];
      if (wall) { const F = B.fort, onWall = [], v = F.v, n = v.length; for (let i = 0; i < n; i++) { const p = v[i], q = v[(i + 1) % n], L = Math.hypot(q[0] - p[0], q[1] - p[1]), k = Math.max(1, Math.floor(L / .08)); for (let j = 0; j < k; j++) { const u = (j + .5) / k, x = lerp(p[0], q[0], u), z = lerp(p[1], q[1], u); onWall.push([x, z, (x - front[0]) ** 2 + (z - front[1]) ** 2]); } }
        onWall.sort((a, b) => a[2] - b[2]); const cap = Math.min(onWall.length, 7); for (let i = 0; i < Math.min(nD, cap); i++) dslots.push([onWall[i][0], onWall[i][1], F.RG.h]); const C = camp(to); for (let i = 0; dslots.length < nD && i < C.slots.length; i++) dslots.push([C.slots[i][0], C.slots[i][1], 0]); while (dslots.length < nD) dslots.push(dslots[dslots.length - 1]); }
      else { const rk = ranks(defFront, [-dir[0], -dir[1]], nD); while (rk.length < nD) rk.push(rk[rk.length - 1] || defFront); rk.forEach(p => dslots.push([p[0], p[1], 0])); }
      for (let i = 0; i < nD; i++) { const u = kit.soldier(tix(def)), [x, z, h] = dslots[i]; if (i % 2 === 0) archer(u); u.position.set(x, groundY(x, z) + h, z); u.rotation.y = Math.atan2(front[0] - x, front[1] - z); u.userData.home = [x, z, h]; B.defs.push(u); }
      const hide = Object.assign({}, A.hide); hide[to] = 0; A.sync(A.state, hide); if (badges[to]) badges[to].visible = false;
      // اللقطة: جانبية تجمع الجيشين
      const mid = wall ? [lerp(front[0], B.fort.c[0], .45), lerp(front[1], B.fort.c[1], .45)] : c0, focus = V(mid[0], groundY(mid[0], mid[1]) + .05, mid[1]); B.focus = focus; kit.labelsOpacity(0, to);
      const ex = [...slotsA.map(p => V(p[0], groundY(p[0], p[1]) + .08, p[1])), ...dslots.map(p => V(p[0], groundY(p[0], p[1]) + p[2] + .08, p[1]))]; kit.camTo(kit.sideView(focus, dir, 1.95, 1.5, ex), 1.2);
      const speed = kit.SPEED.inf, md = clamp((len - s0) / speed, 1.8, 4.2), T = { march: [.9, .9 + md], deploy: [.9 + md, 1.6 + md], end: 1.9 + md }, tw = W.time; W.emit('sfx', { k: 'march', at: T.march[0], dur: md });
      B.bA = bigBadge(); B.bD = bigBadge(); B.bA.visible = B.bD.visible = false; let p0 = null;
      const dC = dslots.slice(0, Math.min(nD, 7)).reduce((s, p) => [s[0] + p[0], s[1] + p[1], Math.max(s[2], p[2])], [0, 0, 0]), dn = Math.min(nD, 7) || 1; B.posD = V(dC[0] / dn, groundY(dC[0] / dn, dC[1] / dn) + dC[2] + .4, dC[1] / dn);
      const aC = slotsA.reduce((s, p) => [s[0] + p[0], s[1] + p[1]], [0, 0]); B.posA = V(aC[0] / nShow, groundY(aC[0] / nShow, aC[1] / nShow) + .4, aC[1] / nShow);
      await kit.run(t => { const lt = t - tw, k = glide(seg(lt, ...T.march));
        if (lt < T.deploy[0]) kit.placeColumn(B.units, crv, len, lerp(s0, len, k), k > 0 && k < 1, lt, false, false);
        else { if (!p0) p0 = B.units.map(u => [u.position.x, u.position.z]); const q = ease(seg(lt, ...T.deploy)); B.units.forEach((u, i) => { const [x1, z1] = slotsA[i], x = lerp(p0[i][0], x1, q), z = lerp(p0[i][1], z1, q); u.position.set(x, groundY(x, z), z); u.rotation.y = Math.atan2(dir[0], dir[1]); kit.animUnit(u, lt, q < 1, i, false); u.userData.home = [x1, z1, 0]; }); }
        if (lt > T.deploy[0] + .3 && !B.bA.visible) { B.bA.visible = B.bD.visible = true; setBig(B.bA, atk, B.nA); setBig(B.bD, def, B.nD); B.bA.position.copy(B.posA); B.bD.position.copy(B.posD); }
        return lt >= T.end || W.skipping; });
      B.units.forEach((u, i) => { const [x, z] = slotsA[i]; u.position.set(x, groundY(x, z), z); u.rotation.y = Math.atan2(dir[0], dir[1]); u.userData.home = [x, z, 0]; }); B.bA.visible = B.bD.visible = true; setBig(B.bA, atk, B.nA); setBig(B.bD, def, B.nD); B.bA.position.copy(B.posA); B.bD.position.copy(B.posD);
      A.B = B; return B; };

    /* ضربة السؤال: v = { a: { fly, kill, panic }, d: { fly, kill, panic } } — a سهام المهاجم على المدافع، وd سهام المدافع على المهاجم.
       fly عدد السهام المنطلقة، وkill ما يصيب (الفرق يصدّه السور أمام العين)، وpanic جندي يفرّ من صاحب الإجابات الضعيفة. */
    A.battleVolley = async (B, v) => { const tw = W.time, alive = L => L.filter(u => !u.userData.dead && !u.userData.fled), shots = [], evs = [], wallHit = () => { const F = B.fort, a = B.wallA + (rnd() - .5) * .9, k = .9; return V(F.c[0] + Math.cos(a) * F.RG.rx * k + (-B.dir[0]) * .03, groundY(F.c[0], F.c[1]) + F.RG.h * (.35 + rnd() * .5), F.c[1] + Math.sin(a) * F.RG.rz * k + (-B.dir[1]) * .03); };
      const plan = (S0, T0, o, tgtWall, side) => { const al = alive(S0), sh = al.filter(u => u.userData.archer).concat(al.filter(u => !u.userData.archer)), tg = alive(T0); if (!sh.length) return; for (let i = 0; i < o.fly; i++) { const from = sh[i % Math.min(sh.length, Math.max(1, al.filter(u => u.userData.archer).length || sh.length))], hit = i < o.kill && tg[i], t0 = .3 + (o.fly > 1 ? i * (.55 / (o.fly - 1)) : 0) + rnd() * .05;
          const p0 = from.position.clone().add(V(0, .14, 0)), p1 = hit ? tg[i].position.clone().add(V(0, .09, 0)) : tgtWall ? wallHit() : (() => { const b = (tg[0] || T0[0]).position; return V(b.x + (rnd() - .5) * .3 + B.dir[0] * side * .12, groundY(b.x, b.z) + .01, b.z + (rnd() - .5) * .3 + B.dir[1] * side * .12); })();
          shots.push({ t0, p0, p1, dur: .5 + p0.distanceTo(p1) * .12, victim: hit ? tg[i] : null, wall: !hit && tgtWall, side }); }
        if (o.panic) { const left = alive(T0).filter(u => !shots.some(s => s.victim === u)); /* لا شيء */ } };
      plan(B.units, B.defs, v.a, !!B.fort, 1); plan(B.defs, B.units, v.d, false, -1);
      const runner = (L, on, side) => { if (!on) return; const left = alive(L).filter(u => !shots.some(s => s.victim === u)); const u = left[left.length - 1]; if (u) evs.push({ t: 1.15, u, side }); }; runner(B.defs, v.a.panic, 1); runner(B.units, v.d.panic, -1);
      W.emit('sfx', { k: 'arrows', at: .3, dur: 1.2 }); let shook = false, slow = false;
      const willA = B.nA - v.d.kill - (v.d.panic ? 1 : 0), willD = B.nD - v.a.kill - (v.a.panic ? 1 : 0), ends = willA <= 0 || willD <= 0;
      await kit.run(t => { const lt = t - tw;
        [...B.units, ...B.defs].forEach((u, i) => { if (u.userData.dead) return fallOf(u, t); if (u.userData.fled) { const f = u.userData.fled, q = clamp((t - f.t) / 1.3), x = f.x + B.dir[0] * f.side * q * .6, z = f.z + B.dir[1] * f.side * q * .6; u.position.set(x, groundY(x, z) + f.h * (1 - clamp(q * 4)), z); u.rotation.y = Math.atan2(B.dir[0] * f.side, B.dir[1] * f.side); kit.animUnit(u, lt, q < 1, i, false); u.scale.setScalar(UNIT_S * (1 - ease(clamp((q - .6) / .4)))); u.visible = q < .99; return; }
          const [hx, hz, hh] = u.userData.home; u.position.set(hx, groundY(hx, hz) + hh, hz); kit.animUnit(u, lt, false, i, lt > .1 && lt < 1.5); });
        shots.forEach(s => { const q = (lt - s.t0) / s.dur; if (q < 0) return; if (!s.m) { s.m = new THREE.Mesh(shaftGeo, shaftMat); s.m.castShadow = true; scene.add(s.m); B.arrows.push(s); }
          if (q >= 1) { if (!s.done) { s.done = true; s.tDone = t; if (s.victim && !s.victim.userData.dead) { const u = s.victim; u.userData.dead = { t, y: u.position.y }; kit.puff(u.position.x, u.position.y + .06, u.position.z, t, { col: '#d9c49a', size: .16, life: .9, op: .55 }); if (s.side > 0) { B.nD--; setBig(B.bD, B.spec.def, Math.max(0, B.nD)); } else { B.nA--; setBig(B.bA, B.spec.atk, Math.max(0, B.nA)); } scene.remove(s.m); s.m = null; s.gone = true; if (!shook) { shook = true; W.shake(.006, .3); } }
              else if (s.wall) kit.puff(s.p1.x, s.p1.y, s.p1.z, t, { col: '#cfc7b3', size: .11, life: .7, op: .7, vy: .05 }); } if (s.m && t - s.tDone > 1.5) { scene.remove(s.m); s.m = null; s.gone = true; } return; }
          const h = .09 + s.p0.distanceTo(s.p1) * .2, a = s.p0.clone().lerp(s.p1, q), b = s.p0.clone().lerp(s.p1, Math.min(1, q + .03)); a.y += Math.sin(q * Math.PI) * h; b.y += Math.sin(Math.min(1, q + .03) * Math.PI) * h; s.m.position.copy(a); s.m.quaternion.setFromUnitVectors(V(0, 1, 0), b.sub(a).normalize()); });
        evs.forEach(e => { if (!e.done && lt >= e.t) { e.done = true; const u = e.u; u.userData.fled = { t, x: u.position.x, z: u.position.z, h: u.userData.home[2], side: e.side }; if (e.side > 0) { B.nD--; setBig(B.bD, B.spec.def, Math.max(0, B.nD)); } else { B.nA--; setBig(B.bA, B.spec.atk, Math.max(0, B.nA)); } } });
        if (ends && !slow && (B.nA <= 0 || B.nD <= 0)) { slow = true; W.slowUntil = W.time + .7; }
        return lt >= 2.9 || W.skipping; });
      B.arrows.forEach(s => { if (s.m) scene.remove(s.m); }); B.arrows = []; B.nA = Math.max(0, willA); B.nD = Math.max(0, willD); setBig(B.bA, B.spec.atk, B.nA); setBig(B.bD, B.spec.def, B.nD);
      [...B.units, ...B.defs].forEach(u => { if (u.userData.dead || u.userData.fled) u.visible = false; }); };

    /* ختام المعركة: 'conquer' تنزل راية المدافع وينهدم السور وترتفع راية الفاتح ويسري لونه، 'held' يرتدّ المهاجم، 'repelled' فني المهاجم.
       after = حالة اللعبة بعد الحسم (تُطابَق في النهاية). */
    A.battleEnd = async (B, out, after) => { const { to, atk, def } = B.spec, I = R[to], tw = W.time, aliveA = B.units.filter(u => u.visible && !u.userData.dead && !u.userData.fled), aliveD = B.defs.filter(u => u.visible && !u.userData.dead && !u.userData.fled); B.bA.visible = B.bD.visible = false;
      if (out === 'conquer') { const C = camp(to), goal = kit.freeNear(C.c[0] - B.dir[0] * (C.big ? .5 : .12), C.c[1] - B.dir[1] * (C.big ? .5 : .12), to, .06), from = [B.front[0], B.front[1]], pth = kit.findPath(from, goal, .05) || [from, goal], crv = kit.curve(pth), len = crv.getLength(), col = kit.spacing(aliveA[0] || B.units[0]) * Math.ceil(aliveA.length / 2);
        const oldFlag = I.flag, SP = kit.spreadSlot(), fort = I.fort; let flagNew = null, top = false; if (fort) W.emit('sfx', { k: 'fall', at: .2 });
        await kit.run(t => { const lt = t - tw; if (fort) { const f = ease(seg(lt, .1, .9)); fort.scale.y = Math.max(.001, 1 - f); fort.position.y = -f * .01; if (lt > .15 && lt < .8 && rnd() < .5) { const a = rnd() * 6.28; kit.puff(B.fort.c[0] + Math.cos(a) * B.fort.RG.rx, groundY(B.fort.c[0], B.fort.c[1]) + .04, B.fort.c[1] + Math.sin(a) * B.fort.RG.rz, t, { col: '#cfc7b3', size: .2, life: 1.1, op: .7 }); } }
          const k = glide(seg(lt, .7, 2.6)); if (aliveA.length && lt > .7) kit.placeColumn(aliveA, crv, len, lerp(Math.min(col, len * .5), len, k), k > 0 && k < 1, lt, false, false);
          if (oldFlag) oldFlag.lift = 1 - ease(seg(lt, .3, 1.1));
          if (lt > 1.1 && !flagNew) { if (oldFlag) { kit.dropFlag(oldFlag); I.flag = null; } if (fort) kit.setFort(to, false); flagNew = kit.placeFlag(to, atk, 0); W.emit('sfx', { k: 'raise', at: 0 }); W.slowUntil = W.time + .5; A.tint[to] = atk; A.sync(A.state, A.hide, true); badges[to].visible = false; }
          if (flagNew) flagNew.lift = ease(seg(lt, 1.1, 2.1)); const sp = ease(seg(lt, 1.5, 3.3)); SP.set(to, C.c[0], C.c[1], colOf(def), def != null ? 1 : 0, colOf(atk), sp < 1 ? sp * 2.4 : 0);
          if (sp >= 1 && W.owner[to] !== atk) { W.owner[to] = atk; I.owner = atk; kit.setTint(to); kit.buildBorders(); kit.makeLabel(M.regions[to]); }
          if (lt > 1.3 && !top) { top = true; const cn = kit.camNow, lk = cn.look.clone().lerp(V(C.c[0], groundY(C.c[0], C.c[1]), C.c[1]), .5); kit.camTo({ pos: cn.pos.clone().add(V(0, .8, 0)).lerp(lk, .05), look: lk, ov: true }, 1.8); }
          return lt >= 3.7 || W.skipping; });
        SP.free(); if (flagNew) flagNew.lift = 1; if (W.owner[to] !== atk) { W.owner[to] = atk; I.owner = atk; kit.setTint(to); kit.buildBorders(); kit.makeLabel(M.regions[to]); } }
      else { W.emit('sfx', { k: 'hold', at: 0 }); const col = kit.spacing(B.units[0]) * Math.ceil(aliveA.length / 2), p0 = aliveA.map(u => [u.position.x, u.position.z]);
        await kit.run(t => { const lt = t - tw; aliveD.forEach((u, i) => { u.userData.spear.rotation.x = -.3 + Math.sin(lt * 7 + i) * .22; u.position.y = groundY(u.userData.home[0], u.userData.home[1]) + u.userData.home[2] + Math.abs(Math.sin(lt * 7 + i)) * .008; });
          if (out === 'held' && aliveA.length) { const k = glide(seg(lt, .5, 2.6)), s = lerp(B.len, Math.max(B.s0, B.len - 1.1), k); if (lt < .5) aliveA.forEach((u, i) => { u.rotation.y = Math.atan2(B.dir[0], B.dir[1]) + Math.PI * ease(seg(lt, .1, .5)); }); else kit.placeColumn(aliveA, B.crv, B.len, s, k < 1, lt, true, false); aliveA.forEach(u => { u.scale.setScalar(UNIT_S * (1 - ease(seg(lt, 2.2, 2.8)))); }); }
          return lt >= (out === 'held' ? 2.9 : 1.6) || W.skipping; }); }
      [...B.units, ...B.defs].forEach(kit.disposeUnit); scene.remove(B.bA); scene.remove(B.bD); A.B = null; delete A.tint[to]; if (after) A.sync(after, {}); else { const hide = Object.assign({}, A.hide); delete hide[to]; A.sync(A.state, hide); } if (badges[to]) badges[to].visible = true;
      kit.labelsOpacity(1); kit.camTo(kit.overview(), 1.6); await kit.wait(1.2); kit.sceneDone(); A.busy = W.busy = false; };
    A.campOf = camp; W.A = A; return A;
  }
  G.RayatArmiesWorld = ArmiesWorld;
})(typeof window !== 'undefined' ? window : globalThis);
