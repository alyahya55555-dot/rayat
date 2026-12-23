// «حرب الجيوش»: لاعبون آليون بساعة افتراضية يلعبون مسابقة كاملة من الانتظار حتى التتويج، عبر الأبواب نفسها التي تستعملها الجوالات
// (edit / confirm / answer / wd / tieBuzz / tiePick). يستعمله اختبار التدفق واختبار المزامنة.
const path = require('path');
global.d3 = require(path.join(__dirname, '../r3d/node_modules/d3-delaunay'));
require('../proto/rayat-map.js'); require('../app/bank-more.js'); require('../app/bank-adab.js'); require('../app/data.js');
const A = require('../game/armies.js'), ArmiesGame = require('../app/armies-game.js');
const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const COLORS = ['#2f6fdb', '#1f9d55', '#e07a2e', '#8e4fb8', '#c43d5a', '#16a0a0'], NAMES = ['الصقور', 'السهم', 'الرواد', 'الهمّة', 'النخبة', 'الأفق'];

/* opts: total المدة، skill[t] احتمال الصواب لكل فريق، binis، wd (القادة يسحبون ويتركون أحيانًا)، onStep(g) بعد كل خطوة، stopAt(g) للتوقف المبكر، tieForce لفرض تعادل */
function play(seed, nTeams, perTeam, opts = {}) {
  const r = rng(seed); let clock = 1e12; const now = () => clock;
  const g = new ArmiesGame({ now, rnd: rng(seed * 7 + 1), bank: globalThis.RAYAT_BANK, binis: globalThis.RAYAT_BINIS, level: ['easy', 'med', 'hard'][seed % 3], teams: NAMES.slice(0, nTeams).map((n, i) => ({ name: n, color: COLORS[i] })), mapSeed: seed, total: opts.total || 60, binisOn: opts.binis !== false });
  const errs = [], stages = {}, s0 = g.s, skill = t => (opts.skill ? opts.skill[t] : .55 + (t % 3) * .08);
  for (let t = 0; t < nTeams; t++) for (let k = 0; k < perTeam; k++) g.join(`p${t}_${k}`, `لاعب ${t + 1}-${k + 1}`, t);
  g.start(); let guard = 0, lastStage = '', acted = '', binisDone = 0, lastMonth = -1;
  const step = ms => { clock += ms; g.tick(); };
  while (g.s.stage !== 'crown' && guard++ < 400000) {
    const s = g.s, S = g.S, key = s.stage + ':' + (s.ev ? s.ev.id : '') + ':' + (S ? S.week : '') + ':' + (s.q ? s.q.id : '') + ':' + (s.tie && s.tie.q ? s.tie.q.id + '/' + s.tie.tried.length + (s.tie.buzz ? 'b' : '') + (s.tie.wait ? 'w' : '') : '');
    if (s.stage !== lastStage) { stages[s.stage] = (stages[s.stage] || 0) + 1; lastStage = s.stage; }
    if (S) { const e = A.check(S); if (e.length) { errs.push(s.stage + ': ' + e[0]); break; } }
    if (opts.onStep) opts.onStep(g, key);
    if (opts.stopAt && opts.stopAt(g)) break;
    if (key !== acted) { acted = key;
      if (s.stage === 'decide') { S.teams.forEach(T => { const R = s.roles[T.id]; if (!R || !R.lead) return; const P = ArmiesGame.botPlan(S, T.id, r);
          if (P.buys.length && !g.edit(R.gold, S.week, 'buys', P.buys)) errs.push('رُفض شراء صحيح: ' + (s.draft[T.id].err && s.draft[T.id].err.msg));
          if (P.act.k !== 'charge' && !g.edit(R.lead, S.week, 'act', P.act)) errs.push('رُفض عمل صحيح: ' + (s.draft[T.id].err && s.draft[T.id].err.msg));
          if (r() < .9) g.confirm(R.lead, S.week); }); }
      else if (s.stage === 'question') { Object.keys(s.players).forEach(pid => { if (s.players[pid].online === false || r() < .06) return; const ok = r() < skill(s.players[pid].team); g.answer(pid, s.q.id, ok ? s.q.a : (s.q.a + 1 + Math.floor(r() * 3)) % 4); }); }
      else if (s.stage === 'answer' && opts.wd) { S.teams.forEach(T => { const c = g.canWd(T.id), R = s.roles[T.id]; if (!R) return; if (c.w && r() < .15) g.wd(R.lead, 'w'); else if (c.c && r() < .15) g.wd(R.lead, 'c'); }); }
      else if (s.stage === 'bini') { g.biniTimer(30); }
      else if (s.stage === 'tie') { const T = s.tie; if (T.buzz) { const ok = r() < .6, left = T.q.c.map((_, i) => i).filter(i => i !== T.q.a && !T.wrong.includes(i)); g.tiePick(T.buzz.pid, ok ? T.q.a : left[Math.floor(r() * left.length)]); }
        else if (!T.wait) { clock += 3050; const c = Object.keys(s.players).filter(pid => T.teams.includes(s.players[pid].team) && !T.tried.includes(s.players[pid].team)); if (c.length && r() < .9) { g.tieBuzz(c[Math.floor(r() * c.length)], 100 + Math.floor(r() * 300)); clock += 450; g.tick(); } } }
    }
    if (s.stage === 'bini' && s.bini && s.bini.running && g.left() < 25000 && s.bini.winner == null) { g.biniWinner(Math.floor(r() * nTeams)); binisDone++; }
    if (opts.binis && S && S.month !== lastMonth && s.stage === 'roundEnd') { lastMonth = S.month; g.biniAsk(Math.floor(r() * g.binis.length), 1 + Math.floor(r() * 3)); }
    step(250);
  }
  if (guard >= 400000) errs.push('لم تنتهِ المسابقة');
  return { g, errs, stages, binisDone, clock: () => clock, step };
}
module.exports = { play, ArmiesGame, A, rng, COLORS, NAMES };
