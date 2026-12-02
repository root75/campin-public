/* « Plus tard cette année » du portail (portail/annee.js, portail/annee.json) : quelques mots par année, écrits pour
   l'élève, sans date ni nom de classe ; rien n'est affiché sans classe. Joué dans Chromium : outils/essai-saisons.cjs. */
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm'), assert = require('node:assert/strict');
const racine = path.join(__dirname, '..');
const source = fs.readFileSync(path.join(racine, 'portail/annee.js'), 'utf8');
const html = fs.readFileSync(path.join(racine, 'portail/index.html'), 'utf8');
const t = JSON.parse(fs.readFileSync(path.join(racine, 'portail/annee.json'), 'utf8'));
const ctx = vm.createContext({ globalThis: null }); ctx.globalThis = ctx;
vm.runInContext(source, ctx);
const { lignesPour } = ctx.AnneeEssai;

assert.deepEqual(Object.keys(t.annees), ['1', '2', '3']);
for (const a of ['1', '2', '3']) {
  const l = Array.from(lignesPour(t, a));
  assert.ok(l.length >= 3 && l.length <= 5, `année ${a} : de trois à cinq lignes, pas le cahier de matières`);
  assert.equal(l.length, t.annees[a].length, `année ${a} : aucune ligne écartée`);
  for (const x of l) {
    assert.ok(x.signe, x.quoi + ' : un signe devant');
    assert.match(x.quoi, /^[a-zéèêàç]/, x.quoi + ' : à l\'infinitif, après « Tu pourras : »');
    assert.doesNotMatch(x.quoi, /[.!]$/, x.quoi + ' : pas de point final');
    // Rien qui date la ligne : ni date, ni mois, ni nom de classe, ni numéro de séquence.
    assert.doesNotMatch(x.quoi, /\d|janvier|février|mars|avril|mai\b|juin|décembre|congé|semaine|\b[123][A-F]\b|labo/i, x.quoi);
  }
  assert.equal(new Set(l.map(x => x.quoi)).size, l.length);
}
// Une année inconnue, un fichier abîmé, une ligne trop longue : rien, sans erreur ; jamais plus de cinq lignes.
assert.deepEqual(Array.from(lignesPour(t, '')), []); assert.deepEqual(Array.from(lignesPour(null, '1')), []); assert.deepEqual(Array.from(lignesPour({ annees: { 1: 'x' } }, '1')), []);
assert.equal(lignesPour({ annees: { 1: Array.from({ length: 9 }, (x, i) => ({ signe: '•', quoi: 'ligne ' + i })) } }, '1').length, 5);
assert.equal(lignesPour({ annees: { 1: [{ quoi: 'x'.repeat(91) }, { quoi: '  ' }, null, { quoi: 'bon' }] } }, '1').length, 1);
// La page : le panneau caché au repos, le script par son adresse absolue ; le contenu est écrit par textContent.
assert.match(html, /<div class="panneau plus-tard" id="cette-annee" hidden/);
assert.equal(html.split('<script src="https://root75.github.io/campin-public/portail/annee.js"></script>').length, 2);
assert.doesNotMatch(source, /innerHTML|insertAdjacentHTML/);
console.log(`annee : ${['1', '2', '3'].map(a => t.annees[a].length).join(', ')} lignes pour les 1res, 2e et 3e.`);
