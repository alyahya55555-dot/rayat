// يجد Playwright أينما ثُبّت، بدل مسار مكتوب لجهاز واحد: المثبّت عامًا أولًا، ثم مسارات الأجهزة السابقة.
const tries = ['playwright', '/opt/node-tools/node_modules/playwright', '/opt/npm-tools/node_modules/playwright'];
let pw = null;
for (const p of tries) { try { pw = require(p); break; } catch (e) { if (e.code !== 'MODULE_NOT_FOUND') throw e; } }
if (!pw) throw new Error('Playwright غير مثبّت. جُرّبت المسارات: ' + tries.join('، '));
module.exports = pw;
