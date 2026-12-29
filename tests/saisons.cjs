/* Les décos de saison (portail/saisons.js) : chacune s'allume et s'éteint seule à ses dates, chaque année ; deux saisons ne
   se disputent jamais un jour ; le script ne dépend d'aucun fichier venu d'ailleurs. Jouées dans Chromium :
   outils/essai-saisons.cjs. */
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm'), assert = require('node:assert/strict');
const racine = path.join(__dirname, '..');
const source = fs.readFileSync(path.join(racine, 'portail/saisons.js'), 'utf8');
const portail = fs.readFileSync(path.join(racine, 'portail/index.html'), 'utf8');
const coin = fs.readFileSync(path.join(racine, 'enseignants/index.html'), 'utf8');
const ctx = vm.createContext({ globalThis: null }); ctx.globalThis = ctx;
vm.runInContext(source, ctx);   // sans page : seuls les calculs sont chargés
const { paques, saisonDu, flocons, SAISONS } = ctx.SaisonsEssai;
const jour = (a, m, j, h = 10) => new Date(a, m - 1, j, h);
const id = d => (saisonDu(d) || {}).id || '';

// Pâques, d'où se compte le carnaval : dates connues.
for (const [a, m, j] of [[2025, 4, 20], [2026, 4, 5], [2027, 3, 28], [2028, 4, 16], [2030, 4, 21], [2038, 4, 25]])
  assert.equal(paques(a).toDateString(), jour(a, m, j).toDateString(), 'Pâques ' + a);

// Les fêtes : du 1er au 31 décembre compris, quelle que soit l'année. Puis « Bonne année », du 1er au 17 janvier.
for (const d of [jour(2026, 12, 1, 0), jour(2026, 12, 25), jour(2026, 12, 31, 23), jour(2028, 12, 31)]) assert.equal(id(d), 'fetes', d.toDateString());
for (const d of [jour(2027, 1, 1, 0), jour(2027, 1, 4), jour(2027, 1, 17, 23), jour(2028, 1, 8)]) assert.equal(id(d), 'nouvelan', d.toDateString());
for (const d of [jour(2026, 11, 30, 23), jour(2027, 1, 18, 0)]) assert.equal(id(d), '', d.toDateString());
assert.match(source, /"Bonne année"/); assert.match(source, /String\(aujourdHui\.getFullYear\(\)\)/, 'le millésime se calcule, il ne s\'écrit pas');
// Halloween : du 20 octobre au 2 novembre. Le printemps : du 20 mars au 30 avril. Bientôt les vacances : du 15 juin au 5 juillet.
assert.deepEqual([jour(2027, 10, 19), jour(2027, 10, 20), jour(2027, 11, 2), jour(2027, 11, 3)].map(id), ['', 'halloween', 'halloween', '']);
assert.deepEqual([jour(2027, 3, 19), jour(2027, 3, 20), jour(2027, 4, 30), jour(2027, 5, 1)].map(id), ['', 'printemps', 'printemps', '']);
assert.deepEqual([jour(2027, 6, 14), jour(2027, 6, 15), jour(2027, 7, 5), jour(2027, 7, 6)].map(id), ['', 'vacances', 'vacances', '']);
// Le carnaval suit Pâques : de sept jours avant le Mardi gras au dimanche de la Laetare. 2027 : Mardi gras le 9 février.
assert.deepEqual([jour(2027, 2, 1), jour(2027, 2, 2), jour(2027, 2, 9), jour(2027, 3, 7), jour(2027, 3, 8)].map(id), ['', 'carnaval', 'carnaval', 'carnaval', '']);
// 2038, Pâques au plus tard : la Laetare (4 avril) tombe dans le printemps, le carnaval passe devant puis lui rend la place.
assert.deepEqual([jour(2038, 3, 2), jour(2038, 4, 4), jour(2038, 4, 5)].map(id), ['carnaval', 'carnaval', 'printemps']);

// Sur dix ans, jour par jour : jamais deux saisons le même jour à part ce passage de relais, et de longues plages sans rien.
let avec = 0, total = 0;
for (let d = jour(2026, 9, 1); d < jour(2036, 9, 1); d = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1, 10)) {
  total++; const k = (d.getMonth() + 1) * 100 + d.getDate();
  const toutes = Array.from(SAISONS).filter(s => s.quand ? s.quand(d) : s.du <= s.au ? k >= s.du && k <= s.au : k >= s.du || k <= s.au).map(s => s.id);
  if (toutes.length) avec++;
  assert.ok(toutes.length <= 1 || toutes.join() === 'carnaval,printemps', d.toDateString() + ' : ' + toutes.join());
}
assert.ok(avec / total < .5, 'la page est sans déco plus de la moitié de l\'année : ' + Math.round(100 * avec / total) + ' % de jours décorés');
// Chaque saison a son nom, sa guirlande et son dessin ; seules les fêtes et le carnaval font tomber quelque chose.
assert.deepEqual(Array.from(SAISONS).map(s => s.id), ['fetes', 'nouvelan', 'halloween', 'carnaval', 'printemps', 'vacances']);
for (const s of SAISONS) { assert.ok(s.nom); assert.match(s.guirlande, /^(ampoules|fanions|fleurs)$/); assert.match(source, new RegExp(`\\n  ${s.id}\\(s\\)\\{`), s.id + ' : son dessin'); }
assert.deepEqual(Array.from(SAISONS).filter(s => s.chute).map(s => s.id + ':' + s.chute), ['fetes:neige', 'carnaval:confettis']);

// Ce qui tombe : peu nombreux, petits, lents, tous dans la largeur de la page ; toujours les mêmes.
const f = Array.from(flocons(14));
for (const x of f) { assert.ok(x.x >= 0 && x.x < 100); assert.ok(x.taille >= 4 && x.taille <= 7); assert.ok(x.duree >= 18 && x.avance < x.duree); assert.ok(Math.abs(x.derive) <= 30); }
assert.equal(JSON.stringify(f), JSON.stringify(Array.from(flocons(14)))); assert.ok(new Set(f.map(x => x.x)).size >= 12);

// Le portail charge le script par son adresse absolue (il est aussi servi par Apps Script), une fois, en dernier.
// Sans rien qui tombe (25/12/2026), et avec la mise en page d'hiver de janvier, que la déco du moment ne remplace pas.
assert.equal(portail.split('<script src="https://root75.github.io/campin-public/portail/saisons.js" data-chute="non" data-hiver="oui"></script>').length, 2);
assert.equal(portail.split('saisons.js"').length, 2);
assert.match(portail, /<script src="[^"]*saisons\.js"[^>]*><\/script>\s*<\/body>/);
assert.match(portail, /:root\[data-saison="hiver"\] \.accueil\{/);
assert.match(source, /if\(HIVER\) document\.documentElement\.dataset\.saison = "hiver";/); assert.match(source, /if\(!HIVER\) document\.documentElement\.dataset\.saison = SAISON\.id;/);
assert.doesNotMatch(portail, /fetes\.js/, 'l\'ancien script des fêtes n\'est plus chargé');
// Le coin des enseignants le charge aussi, sans rien qui tombe.
assert.match(coin, /<script src="\.\.\/portail\/saisons\.js" data-chute="non"><\/script>\s*<\/body>/);
// Tout est dessiné dans le script : ni image, ni police, ni adresse extérieure (seul l'espace de noms SVG est une adresse).
assert.deepEqual(source.match(/https?:\/\/[^\s"'`)]+/g) || [], ['http://www.w3.org/2000/svg']);
assert.doesNotMatch(source, /\bfetch\(|XMLHttpRequest|@import|url\((?!#)|innerHTML/);
// Elles ne prennent aucun clic, se taisent pour qui réduit les animations, ne s'impriment pas ; ce qui tombe passe derrière les cartes.
assert.match(source, /\.deco-guirlande\{[^}]*pointer-events:none/); assert.match(source, /\.deco-scene\{[^}]*pointer-events:none/);
assert.match(source, /\.deco-chute\{[^}]*z-index:-1[^}]*pointer-events:none/);
assert.match(source, /prefers-reduced-motion:reduce\)\{\.deco-chute,#deco-bouton\{display:none!important\}/);
assert.match(source, /@media print\{/);
console.log(`saisons : six décos, chacune à ses dates (${Math.round(100 * avec / total)} % de jours décorés sur dix ans).`);
