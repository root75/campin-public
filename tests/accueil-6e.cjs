/* Les défis de l'accueil des 6e primaires : chacun a une solution, et une seule bonne réponse affichée.
   Lancer : node tests/accueil-6e.cjs */
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert/strict');
const lis = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const ctx = vm.createContext({}); ctx.window = ctx; vm.runInContext(lis('accueil-6e/defis.js'), ctx);
const D = ctx.DEFIS6, robot = ctx.robot6, norme = ctx.norme6;
assert.ok(D.length >= 30, 'de quoi jouer 25 minutes');
/** Le plus court programme, par largeur ; null s'il n'y en a pas. */
function plusCourt(carte) {
  let file = ['']; const vus = new Set();
  while (file.length) {
    const suite = [];
    for (const p of file) for (const o of 'HBGD') {
      const r = robot(carte, p + o), fin = r.trace[r.trace.length - 1].join();
      if (r.ok) return p + o;
      if (!r.choc && !vus.has(fin)) { vus.add(fin); suite.push(p + o); }
    }
    file = suite;
  }
  return null;
}
D.forEach((d, k) => {
  const nom = 'défi ' + (k + 1) + ' « ' + d.q + ' »';
  assert.ok(d.q && d.dit, nom + ' : question et explication');
  if (d.t === 'choix') assert.ok(d.choix.length >= 3 && new Set(d.choix).size === d.choix.length, nom);
  else if (d.t === 'mot') assert.ok(d.rep.length && d.rep.every(r => norme(r) === r), nom + ' : réponses déjà normalisées');
  else if (d.t === 'ordre') assert.equal(new Set(d.items).size, d.items.length, nom);
  else if (d.t === 'pixels') assert.ok(d.lignes.every(l => /^[01]+$/.test(l) && l.length === d.lignes[0].length), nom);
  else if (d.t === 'robot') {
    assert.ok(d.carte.every(l => /^[RB.#]+$/.test(l) && l.length === d.carte[0].length), nom);
    const p = plusCourt(d.carte); assert.ok(p && p.length <= 14, nom + ' : faisable en 14 ordres (' + p + ')');
  } else assert.fail(nom + ' : type inconnu');
});
// Le code « une lettre plus loin » donne bien le mot attendu.
const code = D.find(d => /D I B U/.test(d.img || ''));
assert.equal([...'DIBU'].map(c => String.fromCharCode(c.charCodeAt(0) - 1)).join('').toLowerCase(), code.rep[0]);
assert.equal(norme('Un Lion !'), 'lion'); assert.equal(norme('Le chat'), 'chat'); assert.equal(norme('32 '), '32');
assert.ok(!robot(['R#B'], 'D').ok && robot(['R#B'], 'D').choc); assert.ok(!robot(['R.B'], 'D').ok);
// Les pages sont gardées, et les cases des portes sont celles du service (campin-pedagogique, outils/accueil-6e).
assert.match(lis('accueil-6e/index.html'), /garde\.js/); assert.match(lis('accueil-6e/tableau.html'), /garde\.js/);
assert.match(lis('accueil-6e/commun.js'), /CASES: 30, PORTES: \[\[10, 2\], \[20, 5\]\]/);
console.log('Accueil des 6e primaires : ' + D.length + ' défis, tous faisables.');
