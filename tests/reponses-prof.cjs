// node tests/reponses-prof.cjs — le volet « 🔑 Réponses attendues » du tableau professeur (Vincent, 06/12/2026).
// La fiche est lue comme dans le cadre isolé du tableau (serialiseFiche, dans le contexte de fiche.js), puis attendu()
// dit ce que chaque version attend. Contrôles : chaque bloc à question a une réponse lisible, sur les leçons de 3e.
const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const R = require('../pas-a-pas/reponses-prof.js');

function lis(dossier) {
  const src = fs.readFileSync(dossier + '/pas-a-pas/fiche.js', 'utf8');
  const vide = () => {};
  const ctx = vm.createContext({ affiche: vide, editeur: vide, ordre: vide, trace: vide, ligneFautive: vide,
    addEventListener: vide, document: { createElement: () => ({ addEventListener: vide }), head: { append: vide } } });
  vm.runInContext(src + '\n;globalThis.__d = (' + R.serialiseFiche.toString() + ')();', ctx);
  return JSON.parse(JSON.stringify(ctx.__d));
}
const ok = a => !!(a.mot || a.code || (a.champs && a.champs.length) || a.note);

/* Python 03 : chaque version a sa réponse ; les questions de code donnent un programme modèle. */
const p3 = lis('python-3');
assert.equal(p3.blocs.length, 16);
p3.blocs.forEach(b => b.versions.forEach((v, k) => {
  const a = R.attendu(v.q);
  assert.ok(ok(a), `Python 03 bloc ${b.n} V${k + 1} : rien à montrer`);
  if (v.q.type === 'code') assert.ok(a.code && !/\{[DKR]\}/.test(a.code), `Python 03 bloc ${b.n} V${k + 1} : programme modèle`);
  if (v.q.type === 'qcm') assert.equal(a.mot, v.q.c[0]);
}));
assert.equal(R.attendu(p3.blocs[1].versions[0].q).mot, '52');
assert.match(R.attendu(p3.blocs[6].versions[1].q).code, /print\("Salut", prenom\)/);
assert.match(R.attendu(p3.blocs[15].versions[2].q).code, /^vies = 6\n/, 'Les vies V3 : départ 6 (VIES_V)');
assert.equal(p3.blocs[0].versions[1].programmes[0], 'score = 10\nprint(Score)', 'même énoncé : le programme distingue les versions');
console.log('OK Python 03 : ' + p3.blocs.reduce((n, b) => n + b.versions.length, 0) + ' versions, chacune avec sa réponse.');

/* Labo 08 : saisies, QCM et relevés. */
const l8 = lis('labo-08');
l8.blocs.forEach(b => b.versions.forEach((v, k) => assert.ok(ok(R.attendu(v.q)), `Labo 08 bloc ${b.n} V${k + 1}`)));
assert.deepEqual(l8.blocs[1].versions.map(v => R.attendu(v.q).mot), ['480', '360', '120']);
assert.deepEqual(R.attendu(l8.blocs[0].versions[0].q).champs.length, 2);
console.log('OK Labo 08 : ' + l8.blocs.length + ' blocs, saisies 480 / 360 / 120.');

/* Questions du serveur : preuves.json remplace la question du bloc, version par version. */
const m2 = lis('messagerie-2');
const p = JSON.parse(fs.readFileSync('messagerie-2/pas-a-pas/preuves.json', 'utf8'));
const i = p.blocs.findIndex((l, j) => l && l.length === 3 && m2.blocs[j] && m2.blocs[j].versions[0].q && m2.blocs[j].versions[0].q.serveur);
const avec = R.avecPreuves(m2, p);
if (i >= 0) { assert.equal(avec.blocs[i].versions.length, 3); assert.ok(avec.blocs[i].versions.every(v => ok(R.attendu(v.q)))); }
console.log('OK preuves.json : ' + (i >= 0 ? 'bloc ' + (i + 1) + ', trois versions du serveur.' : 'aucune question du serveur à trois versions.'));

/* Jamais côté élève : aucune page de cours ne charge ce fichier ; le tableau seul, au premier dépliage. */
for (const f of fs.readdirSync('.', { withFileTypes: true }).filter(d => d.isDirectory() && !d.name.startsWith('.'))) {
  const html = f.name + '/pas-a-pas/index.html';
  if (fs.existsSync(html)) assert.ok(!fs.readFileSync(html, 'utf8').includes('reponses-prof'), html + ' charge les réponses');
}
assert.ok(!fs.readFileSync('pas-a-pas/blocs.js', 'utf8').includes('reponses-prof'));
assert.ok(!/\.solution/.test(fs.readFileSync('pas-a-pas/blocs.js', 'utf8') + fs.readFileSync('pas-a-pas/python-editeur.js', 'utf8')), 'le moteur n\'affiche jamais q.solution');
const t = fs.readFileSync('pas-a-pas/tableau.js', 'utf8');
assert.match(t, /d\.id = "pli-reponses"/); assert.ok(!/pli-reponses[^\n]*open\s*=\s*true/.test(t), 'replié par défaut');
console.log('OK jamais côté élève : seul le tableau charge reponses-prof.js, replié par défaut.');
assert.equal(R.attendu(lis('python-3').blocs[11].versions[1].q).mot, '70 (ou Score : 70)', 'Python 03 bloc 12 V2 : q.pourProf');
console.log('OK q.pourProf : la saisie corrigée par une fonction montre sa réponse.');
