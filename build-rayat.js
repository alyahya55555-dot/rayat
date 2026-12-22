// يجمع «رايات» في ملف HTML واحد: dist/rayat.html  —  node build-rayat.js "<رابط الصفحة المنشورة>"
const fs = require('fs'), path = require('path'), R = p => fs.readFileSync(path.join(__dirname, p), 'utf8');
const url = process.argv[2] || '%%ARTIFACT_URL%%';
const fonts = [['TDisplay', 'thmanyahserifdisplay', [['Bold', 700], ['Black', 900]]], ['TText', 'thmanyahseriftext', [['Regular', 400], ['Bold', 700]]], ['TSans', 'thmanyahsans', [['Regular', 400], ['Medium', 500], ['Bold', 700], ['Black', 900]]]]
  .flatMap(([fam, dir, ws]) => ws.map(([w, n]) => `@font-face{font-family:'${fam}';src:url(data:font/woff2;base64,${fs.readFileSync(path.join(__dirname, 'fonts', dir, 'woff2', dir + '-' + w + '.woff2')).toString('base64')}) format('woff2');font-weight:${n};font-display:block}`)).join('\n');
// تُضمَّن العينات المستعملة فعلًا في sfx.js فقط (غير المستعملة تبقى في المستودع ولا تُحمَّل)
const sfxUsed = new Set((fs.readFileSync(path.join(__dirname, 'app/sfx.js'), 'utf8').match(/'[\w-]+'/g) || []).map(x => x.slice(1, -1)));
const sfx = {}; fs.readdirSync(path.join(__dirname, 'assets/sfx')).filter(f => f.endsWith('.mp3') && sfxUsed.has(f.replace('.mp3', ''))).forEach(f => { sfx[f.replace('.mp3', '')] = fs.readFileSync(path.join(__dirname, 'assets/sfx', f)).toString('base64'); });
const libs = [R('vendor/package/qrcode.js'), R('vendor/paho/package/paho-mqtt-min.js'), R('proto/rayat-map.js'), R('game/rules.js'), R('app/bank-more.js'), R('app/bank-adab.js'), R('app/bank-plus.js'), R('app/bank-xhard.js'), R('app/data.js'), R('app/game.js'), R('app/world.js')].join('\n;\n');
let app = ['app/sync.js', 'app/net.js', 'app/sfx.js', 'app/guide.js', 'app/manual.js', 'app/ui-display.js', 'app/ui-phone.js', 'app/ui-host.js', 'app/main.js'].map(R).join('\n;\n');
app = app.replace("'%%ARTIFACT_URL%%'", JSON.stringify(url));
const page = (sfxData, sfxUrl) => { const a = app.replace("'%%SFX%%'", sfxData).replace("'%%SFX_URL%%'", JSON.stringify(sfxUrl));
  const parts = { '/*FONTS*/': fonts, '/*CSS*/': R('app/ui.css'), '/*VENDOR*/': R('app/vendor.min.js'), '/*LIBS*/': libs, '/*APP*/': a };
  let h = R('app/index.tpl.html'); for (const k in parts) { const i = h.indexOf(k); h = h.slice(0, i) + parts[k].replace(/<\/script/gi, '<\\/script') + h.slice(i + k.length); } return h; };
const mb = x => (Buffer.byteLength(x) / 1e6).toFixed(2) + ' MB';
// (1) الملف الواحد الكامل (كل شيء مضمَّن): لرابط Claude ولمن يريد ملفًا واحدًا
const h = page(JSON.stringify(sfx), ''); fs.mkdirSync(path.join(__dirname, 'dist/site'), { recursive: true }); fs.writeFileSync(path.join(__dirname, 'dist/rayat.html'), h); console.log('built dist/rayat.html', mb(h));
// (2) نسخة الرابط الثابت: الصفحة بلا أصوات + ملف الأصوات بجانبها. الجوال يحمّل الصفحة فقط، وشاشة العرض ولوحة المشرف تحمّلان الأصوات. يُنشر الملفان معًا في فرع gh-pages
const lite = page('null', 'sfx.json'), sj = JSON.stringify(sfx); fs.writeFileSync(path.join(__dirname, 'dist/site/index.html'), lite); fs.writeFileSync(path.join(__dirname, 'dist/site/sfx.json'), sj); console.log('built dist/site/index.html', mb(lite), '+ dist/site/sfx.json', mb(sj));
