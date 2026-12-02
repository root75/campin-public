/* La déco de fin d'année du portail (portail/fetes.js) : elle s'allume le 1er décembre, s'éteint seule après le 8 janvier,
   chaque année ; elle ne dépend d'aucun fichier venu d'ailleurs. Jouée dans Chromium : outils/essai-fetes.cjs. */
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm'), assert = require('node:assert/strict');
const racine = path.join(__dirname, '..');
const source = fs.readFileSync(path.join(racine, 'portail/fetes.js'), 'utf8');
const html = fs.readFileSync(path.join(racine, 'portail/index.html'), 'utf8');
const ctx = vm.createContext({ globalThis: null }); ctx.globalThis = ctx;
vm.runInContext(source, ctx);   // sans page : seuls les calculs sont chargés
const { enFete, flocons } = ctx.FetesEssai;

// Du 1er décembre au 8 janvier compris, quelle que soit l'année ; rien avant, rien après.
const jour = (a, m, j, h = 10) => new Date(a, m - 1, j, h);
for (const d of [jour(2026, 12, 1, 0), jour(2026, 12, 2), jour(2026, 12, 25), jour(2026, 12, 31, 23), jour(2027, 1, 1), jour(2027, 1, 8, 23), jour(2027, 12, 1), jour(2028, 1, 8)])
  assert.equal(enFete(d), true, d.toDateString() + ' : la déco est là');
for (const d of [jour(2026, 11, 30, 23), jour(2027, 1, 9, 0), jour(2027, 2, 1), jour(2027, 6, 30), jour(2027, 9, 1), jour(2027, 11, 30)])
  assert.equal(enFete(d), false, d.toDateString() + ' : pas de déco');

// Les flocons : peu nombreux, petits, lents, tous dans la largeur de la page ; toujours les mêmes.
const f = Array.from(flocons(14));
assert.equal(f.length, 14);
for (const x of f) { assert.ok(x.x >= 0 && x.x < 100); assert.ok(x.taille >= 4 && x.taille <= 7); assert.ok(x.duree >= 18 && x.avance < x.duree); assert.ok(Math.abs(x.derive) <= 30); }
assert.equal(JSON.stringify(f), JSON.stringify(Array.from(flocons(14))));
assert.ok(new Set(f.map(x => x.x)).size >= 12, 'les flocons sont répartis, pas empilés');

// La page charge la déco par son adresse absolue (elle est aussi servie par Apps Script), une seule fois, en dernier.
assert.equal(html.split('<script src="https://root75.github.io/campin-public/portail/fetes.js"></script>').length, 2);
assert.match(html, /lanceur\.js"><\/script>\s*<!--[^>]*-->\s*<script src="[^"]*fetes\.js"><\/script>\s*<\/body>/);
// Tout est dessiné dans le script : ni image, ni police, ni adresse extérieure (seul l'espace de noms SVG est une adresse).
const adresses = source.match(/https?:\/\/[^\s"'`)]+/g) || [];
assert.deepEqual(adresses, ['http://www.w3.org/2000/svg']);
assert.doesNotMatch(source, /\bfetch\(|XMLHttpRequest|@import|url\((?!#)/);
// Elle ne prend aucun clic, se tait pour qui réduit les animations, ne s'imprime pas ; la neige passe derrière les cartes.
assert.match(source, /\.fetes-guirlande\{[^}]*pointer-events:none/); assert.match(source, /\.fetes-sapins\{[^}]*pointer-events:none/);
assert.match(source, /\.fetes-neige\{[^}]*z-index:-1[^}]*pointer-events:none/);
assert.match(source, /prefers-reduced-motion:reduce\)\{\.fetes-neige,#fetes-bouton\{display:none!important\}/);
assert.match(source, /@media print\{/);
console.log('fetes : la déco de fin d\'année s\'allume et s\'éteint seule.');
