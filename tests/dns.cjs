// La liste de blocage des labos (dns/blocklist.txt, syntaxe AdGuard) et la page « Je m'occupe ».
// Une carte dont le site est fermé par cette liste mène l'élève récompensé à une page blanche : on le refuse ici.
// Limite : le serveur des labos porte d'autres listes, que ce dépôt ne voit pas. Ce test ne remplace pas la mesure
// sur le serveur (dig @192.168.1.10) ; il empêche seulement la liste et la page de se contredire.
const fs = require('fs'), path = require('path'), assert = require('assert/strict');
const racine = path.resolve(__dirname, '..');
const lignes = fs.readFileSync(path.join(racine, 'dns/blocklist.txt'), 'utf8').split('\n');

// Chaque ligne est un commentaire, une règle de domaine ou une expression régulière : rien d'autre.
const regles = [];
lignes.forEach((brut, i) => {
  const l = brut.trim();
  if (!l || l.startsWith('!')) return;
  let m;
  if ((m = l.match(/^\/(.+)\/(\$important)?$/))) regles.push({ ligne: i + 1, texte: l, permet: false, important: !!m[2], re: new RegExp(m[1], 'i') });
  else if ((m = l.match(/^(@@)?\|\|((?:[a-z0-9-]+\.)+[a-z0-9-]+)\^(\$important)?$/))) regles.push({ ligne: i + 1, texte: l, permet: !!m[1], important: !!m[3], domaine: m[2] });
  else assert.fail(`dns/blocklist.txt, ligne ${i + 1} : « ${l} » n'est ni un commentaire (!), ni ||domaine^, ni @@||domaine^, ni /regex/`);
});
assert.ok(regles.length > 200, 'la liste de blocage semble tronquée : ' + regles.length + ' règles');
const doubles = regles.map((r) => r.texte).filter((t, i, tous) => tous.indexOf(t) !== i);
assert.deepEqual(doubles, [], 'règles répétées dans dns/blocklist.txt');

// Comme AdGuard : une exception $important l'emporte sur un blocage $important, qui l'emporte sur le reste.
const touche = (r, h) => (r.re ? r.re.test(h) : h === r.domaine || h.endsWith('.' + r.domaine));
const rang = (r) => (r.important ? 2 : 0) + (r.permet ? 1 : 0);
function verdict(hote) {
  const gagne = regles.filter((r) => touche(r, hote)).sort((a, b) => rang(b) - rang(a))[0];
  return { bloque: !!gagne && !gagne.permet, regle: gagne };
}

// Le lecteur de règles lui-même : trois cas connus de la liste.
assert.equal(verdict('www.tiktok.com').bloque, true, 'tiktok.com doit rester bloqué');
assert.equal(verdict('exemple.io').bloque, true, 'un domaine en .io sans exception doit rester bloqué');
assert.equal(verdict('skribbl.io').bloque, false, "l'exception de skribbl.io doit l'emporter sur la règle des .io");
assert.equal(verdict('root75.github.io').bloque, false, 'le site des cours doit rester ouvert');

// Aucune carte de « Je m'occupe » ne mène à un site que la liste ferme.
const html = fs.readFileSync(path.join(racine, 'je-m-occupe/index.html'), 'utf8');
const hotes = [...new Set([...html.matchAll(/<a class="carte[^>]*href="https?:\/\/([^/"]+)/g)].map((m) => m[1].toLowerCase()))];
assert.ok(hotes.length >= 20, '« Je m\'occupe » : cartes introuvables');
hotes.forEach((h) => {
  const v = verdict(h);
  assert.equal(v.bloque, false, `« Je m'occupe » propose ${h}, que la liste des labos bloque (ligne ${v.regle && v.regle.ligne} : ${v.regle && v.regle.texte}). Retirer la carte, ou ajouter @@||${h}^$important à dns/blocklist.txt.`);
});
// Les manuels numériques du portail (portail/index.html) et les hôtes de leur page de connexion, relevés dans Chromium
// le 02/12/2026 : la liste ne doit en fermer aucun (mesuré aussi sur le serveur des labos ce jour-là).
const portail = fs.readFileSync(path.join(racine, 'portail/index.html'), 'utf8');
const manuels = [...portail.matchAll(/<a class="manuel"[^>]*href="https:\/\/([^/"]+)/g)].map((m) => m[1]);
assert.equal(manuels.length, 2, 'portail : manuels numériques introuvables');
[...manuels, 'api.pelckmansportaal.be', 'id.pelckmans.be', 'id-api.pelckmans.be', 'www.scoodle.be', 'www.identityserver.be'].forEach((h) => {
  const v = verdict(h);
  assert.equal(v.bloque, false, `Le portail mène à ${h}, que la liste des labos bloque (ligne ${v.regle && v.regle.ligne} : ${v.regle && v.regle.texte}).`);
});
// Les outils du portail (Outlook, 06/12/2026) : ouverts eux aussi dans les labos.
const outils = [...portail.matchAll(/<a class="manuel outil"[^>]*href="https:\/\/([^/"]+)/g)].map((m) => m[1]);
assert.equal(outils.length, 1, 'portail : Outlook introuvable');
outils.forEach((h) => { const v = verdict(h); assert.equal(v.bloque, false, `Le portail mène à ${h}, que la liste des labos bloque.`); });
console.log(`OK dns : ${regles.length} règles lues, ${hotes.length} sites de « Je m'occupe » que la liste laisse passer.`);
