/* L'île du clan (16/12/2026) : les règles de construction, sans navigateur.
   Lancer : node tests/iles.cjs */
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert/strict');
const lis = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const ctx = vm.createContext({ Math, String, Array, Object }); ctx.window = ctx;
vm.runInContext(lis('jeux/iles/iles.js'), ctx);
const I = ctx.Iles, ile = I.ileNeuve(3, 8);
assert.equal(I.poses(ile), 0, 'une île neuve : aucun bloc posé, seulement le sol');
let terre = [7, 9], eau = null;
for (let x = 0; x < I.N; x++) for (let y = 0; y < I.N; y++) { if (!ile[x][y].length && !eau) eau = [x, y]; }
assert.ok(terre && eau, 'de la terre et de l\'eau');
assert.equal(I.poser(ile, eau[0], eau[1], 'herbe', 'moi').pourquoi, 'eau', 'rien ne se pose sur l\'eau');
assert.equal(I.poser(ile, terre[0], terre[1], 'cristal', 'moi').pourquoi, 'cache', 'un bloc pas encore découvert ne se pose pas');
// Pas de colonne : deux étages au-dessus des voisins, puis il faut élargir ; un carré de 2 × 2 monte jusqu'en haut.
for (let i = 0; i < 2; i++) assert.ok(I.poser(ile, 7, 9, 'pierre', i % 2 ? 'moi' : 'Léa').ok);
assert.equal(I.poser(ile, 7, 9, 'bois', 'moi').pourquoi, 'seul');
// Le phare de la 1re manche : quatre cases, seize blocs ; fini, il ne se compte qu'une fois plein.
const ph = I.CHANTIERS[0].cases;
for (let h = 1; h < I.HMAX; h++) { ph.forEach(c => assert.ok(I.poser(ile, c[0], c[1], 'pierre', 'moi').ok)); assert.equal(I.chantiers(ile, 1)[0].fini, h >= 4); }
assert.equal(I.poser(ile, ph[0][0], ph[0][1], 'bois', 'moi').pourquoi, 'haut', 'pas plus haut que HMAX');
assert.equal(I.enCours(I.chantiers(ile, 1)), null); assert.equal(I.enCours(I.chantiers(ile, 2)).ch.id, 'maison');
// L'île grandit avec les blocs posés, la terre ne disparaît jamais, chaque chantier tient sur la plus petite île.
assert.deepEqual([0, 29, 30, 69, 70].map(I.cote), [8, 8, 12, 12, 16]);
for (let k = 3; k < 7; k++) { const [a, b, c] = [8, 12, 16].map(t => I.ileNeuve(k, t)), nb = i => i.flat().filter(p => p.length).length;
  a.forEach((col, x) => col.forEach((p, y) => { if (p.length) assert.ok(b[x][y].length && c[x][y].length); }));
  assert.ok(nb(b) > nb(a) * 1.7 && nb(c) > nb(a) * 3);
  I.CHANTIERS.forEach(h => h.cases.forEach(q => assert.ok(a[q[0]][q[1]].length, h.id + ' sur la terre'))); }
// Un serveur d'avant envoie 100 cases : l'ancienne île se dessine encore.
assert.equal(I.ileDe(0, Array(100).fill('')).length, 10); assert.equal(I.ileDe(0, Array(256).fill(''), 8).length, 16);
// On ne retire que son bloc, celui du dessus.
const dessus = ile[terre[0]][terre[1]].slice(-1)[0].o;
assert.equal(I.retirer(ile, terre[0], terre[1], dessus === 'moi' ? 'Léa' : 'moi').ok, false, 'pas le bloc d\'un camarade');
assert.equal(I.retirer(ile, terre[0], terre[1], dessus).ok, true);
// Les blocs se découvrent au fil des blocs posés ; l'objectif commun avance par paliers.
assert.equal(I.posables(0).length, 4); assert.ok(I.posables(100).length === I.BLOCS.length);
assert.equal(I.objectif(0), 30); assert.equal(I.objectif(30), 60); assert.equal(I.objectif(170), 200);
// Les réponses : accents, majuscules, articles tolérés comme au plateau ; chaque défi a sa réponse attendue.
assert.ok(I.juste(0, 'Une Horloge')); assert.ok(!I.juste(0, 'chat'));
assert.ok(I.DEFIS.every(d => d[2].every(r => r === I.norm(r))), 'les réponses attendues sont déjà normalisées');
// La page est gardée comme les autres pages de jeu.
const h = lis('jeux/iles/index.html');
assert.match(h, /<script src="\.\.\/garde\.js/); assert.match(h, /if\(!Garde\.ouvert\(\)\)\{ Garde\.ferme\(/);
console.log('L\'île du clan : eau, hauteur, blocs à découvrir, retrait de ses seuls blocs, réponses, garde.');
