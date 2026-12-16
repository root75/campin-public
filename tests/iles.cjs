/* L'île du clan (16/12/2026) : les règles de construction, sans navigateur.
   Lancer : node tests/iles.cjs */
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert/strict');
const lis = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const ctx = vm.createContext({ Math, String, Array, Object }); ctx.window = ctx;
vm.runInContext(lis('jeux/iles/iles.js'), ctx);
const I = ctx.Iles, ile = I.ileNeuve(3);
assert.equal(I.poses(ile), 0, 'une île neuve : aucun bloc posé, seulement le sol');
let terre = null, eau = null;
for (let x = 0; x < I.N; x++) for (let y = 0; y < I.N; y++) { if (ile[x][y].length && !terre) terre = [x, y]; if (!ile[x][y].length && !eau) eau = [x, y]; }
assert.ok(terre && eau, 'de la terre et de l\'eau');
assert.equal(I.poser(ile, eau[0], eau[1], 'herbe', 'moi').pourquoi, 'eau', 'rien ne se pose sur l\'eau');
assert.equal(I.poser(ile, terre[0], terre[1], 'cristal', 'moi').pourquoi, 'cache', 'un bloc pas encore découvert ne se pose pas');
for (let i = 1; i < I.HMAX; i++) assert.ok(I.poser(ile, terre[0], terre[1], 'pierre', i % 2 ? 'moi' : 'Léa').ok);
assert.equal(I.poser(ile, terre[0], terre[1], 'bois', 'moi').pourquoi, 'haut', 'pas plus haut que HMAX');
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
