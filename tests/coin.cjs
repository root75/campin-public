/* Le coin du jour du portail (portail/coin.js, 06/12/2026) : un par jour, à tour de rôle ; le jour exact d'un fait passe devant. */
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm'), assert = require('node:assert/strict');
const racine = path.join(__dirname, '..');
const ctx = vm.createContext({ globalThis: null }); ctx.globalThis = ctx;
vm.runInContext(fs.readFileSync(path.join(racine, 'portail/coin.js'), 'utf8'), ctx);
const { coinDu, jourDe, SAVAIS, CITATIONS, JOURS } = ctx.CoinEssai;
const d = (m, j, h = 10) => new Date(2026 + (m < 8 ? 1 : 0), m - 1, j, h);

// À tour de rôle, et le même toute la journée.
{ const g = [d(12, 1), d(12, 2), d(12, 3)].map(x => coinDu(x).genre);
  assert.equal(new Set(g.slice(0, 2)).size, 2, g.join()); assert.equal(g[2], g[0], g.join()); }
assert.deepEqual(JSON.parse(JSON.stringify(coinDu(d(12, 2, 8)))), JSON.parse(JSON.stringify(coinDu(d(12, 2, 17)))));
// Le jour exact passe devant : le 9 décembre, la souris (1968) ou Grace Hopper (1906).
const neuf = coinDu(d(12, 9));
assert.equal(neuf.genre, 'jour'); assert.match(neuf.titre, /^📅 Ce jour-là, il y a (58|120) ans$/); assert.match(neuf.texte, /^Le 9 décembre (1968|1906) : /);
assert.match(coinDu(d(4, 1)).texte, /^Le 1er avril/);
// Sinon le plus récent avant aujourd'hui ; avant le premier de l'année civile, on repart de la fin.
assert.equal(jourDe(d(12, 6)).fait[1], 20); assert.equal(jourDe(d(12, 6)).exact, false);
assert.equal(jourDe(new Date(2027, 0, 3)).fait[0], 12);
// Sur toute l'année scolaire, chaque genre revient et rien n'est vide.
const vus = new Set();
for (let t = new Date(2026, 7, 31); t < new Date(2027, 6, 1); t.setDate(t.getDate() + 1)) {
  const c = coinDu(t); vus.add(c.genre); assert.ok(c.titre && c.texte.length > 10, t.toDateString());
}
assert.equal(vus.size, 2); assert.ok(!vus.has('citation'), 'la citation a sa place à part');
// La phrase du jour : chaque jour, la même toute la journée, change le lendemain ; une phrase sans source le dit.
const { phraseDu } = ctx.CoinEssai;
assert.equal(phraseDu(d(12, 8, 8)).texte, phraseDu(d(12, 8, 17)).texte);
assert.notEqual(phraseDu(d(12, 8)).texte, phraseDu(d(12, 9)).texte);
// Depuis le 16/12/2026 : chaque phrase a un auteur prouvé, plus de « souvent attribué à …, sans preuve ».
for (const [c, qui, ou] of CITATIONS) { assert.doesNotMatch(qui, /attribué/i, c); assert.notEqual(ou, 'sans preuve', c); assert.ok(qui.trim(), c); }
assert.ok(CITATIONS.length >= 40, 'au moins 40 phrases : une revient toutes les huit semaines');
// Les données : pas de doublon, des dates possibles, touches en anglais, pas de photo ni de smartphone.
assert.equal(new Set(SAVAIS).size, SAVAIS.length); assert.equal(new Set(CITATIONS.map(c => c[0])).size, CITATIONS.length);
for (const [m, j, an] of JOURS) { const t = new Date(an, m - 1, j); assert.equal(t.getDate(), j, `${j}/${m}/${an}`); }
for (const s of SAVAIS) { assert.doesNotMatch(s, /\b(Maj|Échap|Suppr|Entrée)\b/); assert.doesNotMatch(s, /photo|smartphone/i); }
// La page.
const html = fs.readFileSync(path.join(racine, 'portail/index.html'), 'utf8');
assert.match(html, /<div class="panneau coin" id="coin" hidden aria-labelledby="coin-h">/);
assert.match(html, /<p class="phrase" id="phrase" hidden><span id="phrase-texte"><\/span> <span class="phrase-source" id="phrase-source"><\/span><\/p>/);
assert.match(html, /<script src="https:\/\/root75\.github\.io\/campin-public\/portail\/coin\.js"><\/script>/);
assert.doesNotMatch(fs.readFileSync(path.join(racine, 'portail/coin.js'), 'utf8'), /setInterval|setTimeout/, 'rien ne bouge tout seul');
console.log('coin : ok');
