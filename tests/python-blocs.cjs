// node tests/python-blocs.cjs — les missions de « Des blocs au Python » : complètes, sur des blocs qui existent, et réussies par leur solution
// (jouée par le Python du poste).
const fs = require('node:fs'), assert = require('node:assert/strict'), { spawnSync } = require('node:child_process');
const D = 'python-blocs/atelier/', { MISSIONS, LIBRE, MISSIONS_SI, LIBRE_SI } = require('../' + D + 'missions.js'), atelier = fs.readFileSync(D + 'atelier.js', 'utf8'), page = fs.readFileSync(D + 'index.html', 'utf8');
new Function(atelier);
const types = [...atelier.matchAll(/\{ type: "(\w+)", message0/g)].map(m => m[1]);
for (const m of [...MISSIONS, LIBRE, ...MISSIONS_SI, LIBRE_SI]) for (const b of m.blocs) assert.ok(b === 'creer' || types.includes(b), m.titre + ' : bloc inconnu ' + b);
// input( ) rend les réponses de l'essai, sans rien afficher : il ne reste que les lignes de print( ).
const PRELUDE = 'import sys, json\n_t = iter(json.loads(sys.argv[1]))\ninput = lambda q="": next(_t)\n';
for (const [serie, missions] of [['', MISSIONS], ['si', MISSIONS_SI]]) missions.forEach((m, i) => {
  const n = 'série « ' + serie + ' », mission ' + (i + 1);
  for (const k of ['titre', 'consigne', 'indice', 'retenir', 'solution']) assert.ok(m[k], n + ' : ' + k + ' manque');
  assert.equal(m.essais.length, m.attendu.length, n + ' : un attendu par essai');
  if (m.exige) assert.match(m.solution, m.exige[0], n + ' : la solution ne passe pas exige');
  m.essais.forEach((tape, k) => {
    const r = spawnSync('python3', ['-c', PRELUDE + m.solution, JSON.stringify(tape)], { encoding: 'utf8', env: { ...process.env, PYTHONIOENCODING: 'utf-8' } });
    assert.equal(r.status, 0, n + ' : ' + r.stderr);
    const dit = r.stdout.split('\n').filter(Boolean), veut = m.attendu[k];
    if (Array.isArray(veut)) assert.deepEqual(dit, veut, n + ', essai ' + (k + 1)); else assert.equal(dit.at(-1), veut, n + ', essai ' + (k + 1));
  });
});
// Une mission ne s'ouvre pas déjà réussie : un essai au moins attend quelque chose.
for (const m of [...MISSIONS, ...MISSIONS_SI]) assert.ok(m.attendu.some(a => a.length), m.titre);
// Rien d'extérieur hors des polices, et tous les fichiers sont là.
for (const [, s] of page.matchAll(/<script src="([^"]+)"/g)) assert.ok(fs.existsSync(D + s), 'absent : ' + s);
assert.ok(fs.existsSync('python-blocs/blockly/LICENSE'), 'la licence de Blockly accompagne Blockly');
console.log('OK : ' + MISSIONS.length + ' + ' + MISSIONS_SI.length + ' missions, chacune réussie par sa solution.');
