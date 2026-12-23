/* La page des parents : publique, statique, sans adresse de personne ni date, et chaque lien interne existe. */
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const dossier = path.join(__dirname, '..', 'parents');
const html = fs.readFileSync(path.join(dossier, 'index.html'), 'utf8');
const js = fs.readFileSync(path.join(dossier, 'parents.js'), 'utf8');

assert.match(html, /<meta name="robots" content="noindex,nofollow">/);
for (const [nom, texte] of [['index.html', html], ['parents.js', js]]) {
  assert.doesNotMatch(texte, /script\.google\.com/, `${nom} n'appelle pas le serveur des cours`);
  assert.doesNotMatch(texte, /[a-z0-9._-]+@[a-z0-9-]+\.[a-z]{2,}/i, `${nom} ne porte aucune adresse de courrier`);
}
// Elle sert d'une année à l'autre : aucune année écrite dans le texte affiché.
assert.doesNotMatch(html.slice(html.indexOf('<body>')), /\b20[2-9]\d\b/, 'aucune année dans la page');

for (const [, lien] of html.matchAll(/(?:href|src)="(?!https?:|#)([^"]+)"/g)) {
  const cible = path.join(dossier, lien.split(/[?#]/)[0]);
  assert.ok(fs.existsSync(lien.endsWith('/') ? path.join(cible, 'index.html') : cible), `${lien} existe`);
}
for (const [, ancre] of html.matchAll(/href="#([^"]+)"/g)) assert.ok(html.includes(`id="${ancre}"`), `#${ancre} existe`);
for (const f of ['labo-08/squelette-niveau.sb3', 'turbowarp/embed.html']) assert.ok(fs.existsSync(path.join(__dirname, '..', f)), `${f} : le jeu de la page en a besoin`);
console.log('parents : ok');
