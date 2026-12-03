// Le tableau garde « vue=prof » dans l'adresse : un F5 ne doit jamais rouvrir l'accueil élève (Vincent, 03/12/2026).
const assert = require('assert'), fs = require('fs'), path = require('path');
const js = fs.readFileSync(path.join(__dirname, '..', 'pas-a-pas', 'tableau.js'), 'utf8');
const appels = js.match(/google\.script\.history\.replace\([^;]*\)/g) || [];
assert.ok(appels.length > 0, 'le tableau réécrit l’adresse par google.script.history');
for (const a of appels) assert.ok((a.match(/\{[^}]*\}/g) || []).filter(o => /vue\s*:\s*'prof'/.test(o)).length === 2, 'chaque réécriture garde vue=prof : ' + a);
console.log('Tableau : « vue=prof » reste dans l’adresse après un changement d’onglet.');
