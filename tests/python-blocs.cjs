// node tests/python-blocs.cjs — les missions de « Des blocs au Python » : complètes, sur des blocs qui existent, et réussies par leur solution
// (jouée par le Python du poste).
const fs = require('node:fs'), assert = require('node:assert/strict'), { spawnSync } = require('node:child_process');
const D = 'python-blocs/atelier/', { MISSIONS, LIBRE } = require('../' + D + 'missions.js'), atelier = fs.readFileSync(D + 'atelier.js', 'utf8'), page = fs.readFileSync(D + 'index.html', 'utf8');
new Function(atelier);
const types = [...atelier.matchAll(/\{ type: "(\w+)", message0/g)].map(m => m[1]);
for (const m of [...MISSIONS, LIBRE]) for (const b of m.blocs) assert.ok(b === 'creer' || types.includes(b), m.titre + ' : bloc inconnu ' + b);
MISSIONS.forEach((m, i) => {
  const n = 'mission ' + (i + 1);
  for (const k of ['titre', 'consigne', 'indice', 'retenir', 'solution']) assert.ok(m[k], n + ' : ' + k + ' manque');
  assert.equal(m.essais.length, m.attendu.length, n + ' : un texte attendu par essai');
  if (m.exige) assert.match(m.solution, m.exige[0], n + ' : la solution ne passe pas exige');
  m.essais.forEach((tape, k) => {
    const r = spawnSync('python3', ['-c', m.solution], { input: tape.join('\n') + '\n', encoding: 'utf8', env: { ...process.env, PYTHONIOENCODING: 'utf-8' } });
    assert.equal(r.status, 0, n + ' : ' + r.stderr);
    assert.ok(r.stdout.trim().endsWith(m.attendu[k]), n + ', essai ' + (k + 1) + ' : ' + r.stdout);
  });
});
// Rien d'extérieur hors des polices, et tous les fichiers sont là.
for (const [, s] of page.matchAll(/<script src="([^"]+)"/g)) assert.ok(fs.existsSync(D + s), 'absent : ' + s);
assert.ok(fs.existsSync('python-blocs/blockly/LICENSE'), 'la licence de Blockly accompagne Blockly');
console.log('OK : ' + MISSIONS.length + ' missions, chacune réussie par sa solution.');
