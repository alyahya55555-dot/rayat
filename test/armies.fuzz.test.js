// اختبار عشوائي شامل لـ«حرب الجيوش»: آلاف المسابقات بقرارات عشوائية (مسموحة ومخالفة)، وانسحاب وتسليم وجوائز عشوائية،
// ويُفحص بعد كل خطوة أن الحالة سليمة وأن الجنود والذهب محسوبون بلا زيادة ولا نقص.
const path = require('path');
global.d3 = require(path.join(__dirname, '../r3d/node_modules/d3-delaunay'));
require('../proto/rayat-map.js');
const A = require('../game/armies.js'), C = A.CFG;
const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const N = +process.argv[2] || 1500;
let games = 0, rounds = 0, battles = 0, conquests = 0, rejected = 0, capFalls = 0, fields = 0, bad = [];
const pick = (a, r) => a[Math.floor(r() * a.length)];
const total = S => S.regions.reduce((a, x) => a + x.army, 0) + (S.round ? S.round.battles.reduce((a, B) => a + B.sides.reduce((b, s) => b + s.n, 0), 0) : 0);
for (let g = 1; g <= N; g++) {
  const r = rng(g * 31 + 7), n = 2 + (g % 5), M = RayatMap.build(n, g), S = A.setup(M, Array.from({ length: n }, (_, i) => ({ name: 'ف' + i })), { seed: g });
  const note = m => { if (bad.length < 12) bad.push(`مسابقة ${g} (${n} فرق) ${m}`); };
  const chk = w => { const e = A.check(S); if (e.length) note(w + ': ' + e.join('، ')); if (S.events.some(e => e.week == null || e.month == null)) note(w + ': حدث بلا تاريخ'); };
  try {
    for (let mo = 0; mo < 5; mo++) {
      if (mo) { const before = total(S), ev = S.events.length; A.setMonth(S, mo); const got = S.events.slice(ev).filter(e => e.t === 'reinf').reduce((a, e) => a + e.n, 0); if (total(S) !== before + got) note('المدد غير محسوب'); chk('شهر'); }
      const R0 = 1 + Math.floor(r() * 6);
      for (let c = 0; c < R0; c++) {
        if (r() < .08) { const before = total(S), t = Math.floor(r() * n), sol = Math.floor(r() * 4); A.bonus(S, t, { sol, gold: Math.floor(r() * 6) }); if (total(S) !== before + sol) note('جائزة غير محسوبة'); }
        A.startRound(S); const g0 = S.teams.map(T => T.gold), s0 = total(S);
        S.teams.forEach(T => { if (r() < .06) return; const t = T.id, mine = A.lands(S, t), P = { buys: [], moves: [] };
          const nb = Math.floor(r() * 3); for (let i = 0; i < nb; i++) { const k = pick(['sol', 'sol', 'wall', 'cat'], r); P.buys.push(k === 'sol' ? { k, r: pick(r() < .9 ? mine : S.regions, r).id, n: Math.floor(r() * 8) } : { k, r: pick(mine, r).id }); }
          const nm = Math.floor(r() * 3.2); for (let i = 0; i < nm; i++) { const f = pick(mine, r), to = pick(r() < .9 ? f.nb : S.regions.map(x => x.id), r); P.moves.push({ from: f.id, to, n: Math.floor(r() * (f.army + 1)) }); }
          let o; try { o = A.options(S, t, P); } catch (e) { note('الخيارات: ' + e.message); return; }
          const x = r(); P.act = x < .45 && o.attack.length ? { k: 'attack', ...pick(o.attack, r) } : x < .8 && o.expand.length ? { k: 'expand', r: pick(o.expand, r) } : x < .97 ? { k: 'charge' } : { k: 'attack', from: pick(S.regions, r).id, to: pick(S.regions, r).id, sea: r() < .3 };
          try { A.plan(S, t, P); } catch (e) { rejected++; try { A.plan(S, t, { act: A.validate(S, t, { act: P.act }) ? { k: 'charge' } : P.act }); } catch (e2) { note('قرار بسيط رُفض: ' + e2.message); } } });
        const ev0 = S.events.length, R = A.reveal(S); rounds++; chk('كشف');
        { const buys = S.events.slice(ev0).filter(e => e.t === 'buy'), sol = buys.filter(e => e.k === 'sol').reduce((a, e) => a + e.n, 0), settled = S.events.slice(ev0).filter(e => e.t === 'expand').length * C.SETTLE_ARMY;
          if (total(S) !== s0 + sol + settled) note('الكشف: جنود غير محسوبين'); S.teams.forEach(T => { const c = buys.filter(e => e.team === T.id).reduce((a, e) => a + e.cost, 0); if (T.gold !== g0[T.id] - c) note('الكشف: ذهب غير محسوب'); }); }
        battles += R.battles.length; fields += R.battles.filter(B => B.kind === 'field').length;
        for (let q = 0; q < R.nQ; q++) {
          if (r() < .12) { const B = R.battles.find(x => !x.done); if (B) { const before = total(S); try { if (r() < .5 || B.kind !== 'land') A.withdraw(S, pick(B.sides.filter(s => s.n > 0 && !s.out), r).team); else { const d = S.regions[B.to].owner; if (d != null) A.concede(S, d); } } catch (e) { if (!/لا أرض|العاصمة|المعقل|لا معركة/.test(e.message)) note('انسحاب/تسليم: ' + e.message); }
            const rec = S.events.slice(-6).filter(e => e.t === 'conquer' && e.recruit && e.week === S.week).length; if (Math.abs(total(S) - before) > C.RECRUIT * (rec || 0)) note('الانسحاب أو التسليم غيّر عدد الجنود'); chk('انسحاب/تسليم'); } }
          const before = total(S), ev = S.events.length, o = A.ask(S, S.teams.map(() => pick([0, .2, .25, .4, .5, .6, .75, .8, 1], r)));
          const lost = o.battles.reduce((a, b) => a + (b.defLost || 0) + b.atk.reduce((x, y) => x + y.lost, 0), 0), cq = S.events.slice(ev).filter(e => e.t === 'conquer'), rec = cq.reduce((a, e) => a + (e.recruit || 0), 0), killed = cq.reduce((a, e) => a + (e.guard || 0), 0);
          conquests += cq.length; capFalls += cq.filter(e => e.capital).length;
          if (total(S) !== before - lost + rec - killed) note(`سؤال: الجنود غير محسوبين (${before} − ${lost} + ${rec} − ${killed} ≠ ${total(S)})`);
          chk('سؤال');
        }
        const before = total(S); A.endRound(S); if (total(S) !== before) note('نهاية الجولة غيّرت عدد الجنود'); if (S.round) note('الجولة لم تُغلق'); chk('نهاية الجولة');
        S.teams.forEach(T => { if (!A.lands(S, T.id).length) note('فريق بلا أرض'); });
      }
    }
    const f = A.finish(S); chk('نهاية'); let k = 0; while (S.tie && k++ < 20) A.tiePoint(S, pick(S.tie.teams, r)); if (!S.done) note('لم تنتهِ'); if (A.ranking(S)[0].team !== S.winner) note('الفائز ليس أول الترتيب');
    games++;
  } catch (e) { note('انهارت: ' + e.message + ' @ ' + (e.stack || '').split('\n')[1]); }
}
console.log(`عشوائي حرب الجيوش: ${games}/${N} مسابقة سليمة، ${rounds} جولة، ${battles} معركة (${fields} التقاء)، ${conquests} فتح (${capFalls} عاصمة)، ${rejected} قرار مخالف رُفض، ${bad.length} خلل`);
bad.forEach(b => console.log('✗', b));
process.exit(bad.length ? 1 : 0);
