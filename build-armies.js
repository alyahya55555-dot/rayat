// يجمع «حرب الجيوش» في صفحة مستقلة بجانب رايات (لا يمسّ ملفاتها):  node build-armies.js "<رابط الصفحة المنشورة>"
//   dist/juyush.html             الملف الواحد الكامل (كل شيء مضمَّن)
//   dist/site/juyush/index.html  نسخة الرابط الثابت: بلا أصوات، وتأخذها من ملف رايات نفسه (../sfx.json)
const fs = require('fs'), path = require('path'), R = p => fs.readFileSync(path.join(__dirname, p), 'utf8');
const url = process.argv[2] || '%%ARTIFACT_URL%%';
// خط ثمانية وحده، بالأوزان المستعملة فعلًا في app/armies.css
const fonts = [['TDisplay', 'thmanyahserifdisplay', [['Bold', 700], ['Black', 900]]], ['TText', 'thmanyahseriftext', [['Regular', 400], ['Medium', 500], ['Bold', 700]]], ['TSans', 'thmanyahsans', [['Regular', 400], ['Medium', 500], ['Bold', 700]]]]
  .flatMap(([fam, dir, ws]) => ws.map(([w, n]) => `@font-face{font-family:'${fam}';src:url(data:font/woff2;base64,${fs.readFileSync(path.join(__dirname, 'fonts', dir, 'woff2', dir + '-' + w + '.woff2')).toString('base64')}) format('woff2');font-weight:${n};font-display:block}`)).join('\n');
const sfxUsed = new Set((R('app/sfx.js').match(/'[\w-]+'/g) || []).map(x => x.slice(1, -1)));
const sfx = {}; fs.readdirSync(path.join(__dirname, 'assets/sfx')).filter(f => f.endsWith('.mp3') && sfxUsed.has(f.replace('.mp3', ''))).forEach(f => { sfx[f.replace('.mp3', '')] = fs.readFileSync(path.join(__dirname, 'assets/sfx', f)).toString('base64'); });
// الاتصال هو اتصال رايات نفسه بأسماء غرف وقنوات ومفاتيح حفظ مستقلة، فلا تختلط مسابقة من هذا النمط بمسابقة من ذاك
const swap = (s, list) => { list.forEach(([a, b, n]) => { const c = s.split(a).length - 1; if (c !== n) throw new Error(`build-armies: «${a}» وُجدت ${c} مرة والمتوقع ${n}`); s = s.split(a).join(b); }); return s; };
const net = swap(R('app/net.js'), [["'rayat-v2'", "'juyush-v1'", 1], ["'rayat-' + code", "'juyush-' + code", 1], ["'rayat-war/v2/'", "'juyush-war/v1/'", 1], ["'rayat.hostSign'", "'juyush.hostSign'", 1], ["'rayat.sign'", "'juyush.sign'", 1], ["'rayat.hfp.'", "'juyush.hfp.'", 2], ["'rayat.url'", "'juyush.url'", 1], ["STABLE_URL = 'https://alyahya55555-dot.github.io/rayat/'", "STABLE_URL = 'https://alyahya55555-dot.github.io/rayat/juyush/'", 1]]);
const libs = [R('vendor/package/qrcode.js'), R('vendor/paho/package/paho-mqtt-min.js'), R('proto/rayat-map.js'), R('game/armies.js'), R('app/bank-more.js'), R('app/bank-adab.js'), R('app/bank-plus.js'), R('app/bank-xhard.js'), R('app/data.js'), R('app/armies-game.js'), R('app/world.js'), R('app/armies-world.js')].join('\n;\n');
let app = [R('app/sync.js'), net, R('app/sfx.js'), R('app/kx.js'), R('app/armies-ui.js'), R('app/armies-display.js'), R('app/armies-phone.js'), R('app/armies-host.js'), R('app/armies-main.js')].join('\n;\n');
app = app.replace("'%%ARTIFACT_URL%%'", JSON.stringify(url));
const page = (sfxData, sfxUrl) => { const a = app.replace("'%%SFX%%'", sfxData).replace("'%%SFX_URL%%'", JSON.stringify(sfxUrl));
  const parts = { '/*FONTS*/': fonts, '/*CSS*/': R('app/armies.css'), '/*VENDOR*/': R('app/vendor.min.js'), '/*LIBS*/': libs, '/*APP*/': a };
  let h = R('app/armies.tpl.html'); for (const k in parts) { const i = h.indexOf(k); h = h.slice(0, i) + parts[k].replace(/<\/script/gi, '<\\/script') + h.slice(i + k.length); } return h; };
const mb = x => (Buffer.byteLength(x) / 1e6).toFixed(2) + ' MB';
const h = page(JSON.stringify(sfx), ''); fs.mkdirSync(path.join(__dirname, 'dist/site/juyush'), { recursive: true }); fs.writeFileSync(path.join(__dirname, 'dist/juyush.html'), h); console.log('built dist/juyush.html', mb(h));
const lite = page('null', '../sfx.json'); fs.writeFileSync(path.join(__dirname, 'dist/site/juyush/index.html'), lite); console.log('built dist/site/juyush/index.html', mb(lite));
