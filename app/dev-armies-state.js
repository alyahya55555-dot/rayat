// حالة مسابقة «حرب الجيوش» في منتصفها، بالمحرك الحقيقي والقادة الآليين، لتصوير نموذج الشكل ومشاهده
const path = require('path');
global.d3 = require(path.join(__dirname, '../r3d/node_modules/d3-delaunay')); require('../proto/rayat-map.js');
const A = require('../game/armies.js'), sim = require('../game/armies-sim.js');
const TEAMS = [{ name: 'الصقور', color: '#2f6fdb', mark: 'ص', tint: '#3b47e0' }, { name: 'السهم', color: '#1f9d55', mark: 'س' }, { name: 'الروّاد', color: '#e07a2e', mark: 'ر' }, { name: 'الهمّة', color: '#8e4fb8', mark: 'هـ', tint: '#a64dff' }, { name: 'النخبة', color: '#c43d5a', mark: 'ن' }, { name: 'الأفق', color: '#16a0a0', mark: 'أ', tint: '#0a6375' }];
// يلعب حتى الشهر month ثم rounds جولة منه، ويعيد الحالة ومعها أدوات القرار
function midGame({ n = 4, seed = 7, month = 2, rounds = 3, mapSeed = 7 } = {}) {
  const rnd = sim.rng(seed), M = RayatMap.build(n, mapSeed), teams = TEAMS.slice(0, n), S = A.setup(M, teams.map(t => ({ name: t.name, color: t.color })), { seed });
  const brain = { teams: teams.map(() => ({ q: .62, style: 'balanced', smart: .7, m: 4 })), left: 14 }, per = [4, 6, 8, 8, 4];
  const round = () => { A.startRound(S); for (let t = 0; t < n; t++) A.plan(S, t, sim.decide(S, brain, t, rnd)); const R = A.reveal(S); for (let q = 0; q < R.nQ; q++) A.ask(S, brain.teams.map(tm => sim.ratio(tm, S.month, rnd))); A.endRound(S); };
  for (let mo = 0; mo <= month; mo++) { if (mo) A.setMonth(S, mo); const k = mo < month ? per[mo] : rounds; for (let i = 0; i < k; i++) round(); }
  return { A, S, M, teams, brain, rnd, n, mapSeed };
}
module.exports = { midGame, TEAMS, A, sim };
if (require.main === module) { const g = midGame(), S = g.S; console.log('أسبوع', S.week, 'شهر', S.month, '| نقاط', S.teams.map(T => A.score(S, T.id)).join('/'), '| ذهب', S.teams.map(T => T.gold).join('/'));
  S.regions.forEach(r => console.log(String(r.id).padStart(2), (r.owner == null ? '-' : r.owner), 'جيش', String(r.army).padStart(2), r.wall ? 'سور' : '   ', r.cat ? 'منجنيق' : '      ', r.type.padEnd(8), r.landmark || '', r.name)); }
