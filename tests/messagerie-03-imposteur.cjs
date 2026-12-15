// Messagerie 03 — L'imposteur (Vincent, 03/12/2026) : un vrai échange de mails entre élèves, au cours qui suit
// « Clic ou piège ? ». Le site tire le camarade (Code.gs, correspondant), donne une carte secrète honnête ou imposteur,
// et dit au destinataire s'il a vu juste (Code.gs, expediteur). Ce test garde la forme du cours, les cartes, le
// verdict, les garde-fous, et ce que le serveur lit (catalogue, preuves, sites permis, conducteur).
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const racine = path.join(__dirname, '..'), base = path.join(racine, 'messagerie-3-imposteur/pas-a-pas/');
const lit = f => fs.readFileSync(path.join(racine, f), 'utf8');
const fiche = fs.readFileSync(base + 'fiche.js', 'utf8'), page = fs.readFileSync(base + 'index.html', 'utf8');
const { COURS, BLOCS, FIN, GRILLE, carte, verdict, INDICES } =
  new Function(fiche + ';return {COURS,BLOCS,FIN,GRILLE,carte,verdict,INDICES};')();
const sansBalise = t => String(t).replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
const texte = x => typeof x === 'string' ? x : x.geste;

assert.equal(COURS, 'messagerie-3-imposteur');

// Catalogue.
const c = JSON.parse(lit('pas-a-pas/cours.json')).cours.find(x => x.id === COURS);
assert.deepEqual(c, { id: COURS, titre: 'Messagerie 03 — L’imposteur', chemin: 'messagerie-3-imposteur/pas-a-pas/', etapes: BLOCS.length,
  preuves: 'messagerie-3-imposteur/pas-a-pas/preuves.json', criteres: GRILLE.criteres.length });
assert.equal(BLOCS.length, 2, 'écrire, puis juger');

// Preuves : trois variantes du même type par bloc, chacune sa bonne réponse.
const P = JSON.parse(fs.readFileSync(base + 'preuves.json', 'utf8')).blocs;
assert.equal(P.length, BLOCS.length);
P.forEach((v, k) => { assert.equal(v.length, 3, 'bloc ' + (k+1) + ' : trois variantes'); assert.equal(new Set(v.map(x => x.type)).size, 1, 'même type'); });
assert.equal(new Set(P[0].map(x => x.regle.motif)).size, 3, 'bloc 1 : trois bonnes réponses distinctes');
assert.equal(new Set(P[1].map(x => x.c[0])).size, 3, 'bloc 2 : trois bonnes réponses distinctes');
assert.ok(new RegExp(P[0][0].regle.motif).test('feuille de revision'));

// Les cartes : la même pour un élève et un jour, environ une sur trois imposteur, deux indices distincts.
const jour = new Date(2026, 11, 15);
const cartes = Array.from({ length: 600 }, (_, i) => carte('eleve' + i + '@arcampin.be', jour));
assert.deepEqual(carte('Eleve1@arcampin.be ', jour), cartes[1], 'même carte, quelle que soit la casse de l’adresse');
const n = cartes.filter(x => x.imposteur).length;
assert.ok(n > 150 && n < 250, 'environ un imposteur sur trois : ' + n + ' / 600');
cartes.forEach(x => {
  if (x.imposteur) { assert.equal(x.indices.length, 2); assert.notEqual(x.indices[0], x.indices[1]);
    x.indices.forEach(k => assert.ok(x.texte.includes(INDICES[k].phrase), 'les indices sont dans le texte')); }
  else assert.ok(!Object.values(INDICES).some(i => x.texte.includes(i.phrase)), 'un message honnête ne porte aucun indice');
  assert.ok(!/https?:|www\.|\.(be|com|net|org|example)\b|@/i.test(x.texte), 'aucun lien ni adresse dans le texte à recopier');
});
assert.ok(cartes.some(x => x.imposteur && x.indices.includes('site')) && cartes.some(x => !x.imposteur));
assert.notDeepEqual(cartes.slice(0, 30).map(x => x.imposteur), Array.from({ length: 30 }, (_, i) => carte('eleve' + i + '@arcampin.be', new Date(2026, 11, 17)).imposteur),
  'un autre jour, d’autres cartes');

// Le verdict.
const imp = cartes.find(x => x.imposteur), hon = cartes.find(x => !x.imposteur);
assert.equal(verdict(hon, 'fiable', '', 'Ana').juste, true);
assert.equal(verdict(hon, 'piege', 'urgence', 'Ana').juste, false);
assert.equal(verdict(imp, 'fiable', '', 'Ana').juste, false);
assert.equal(verdict(imp, 'piege', imp.indices[0], 'Ana').juste, true);
assert.match(verdict(imp, 'piege', Object.keys(INDICES).find(k => !imp.indices.includes(k)), 'Ana').titre, /regarde mieux/);
assert.match(verdict(imp, 'fiable', '', 'Ana').texte, /vrai compte/, 'le piège venait d’un vrai compte');

// Les blocs.
const [B1, B2] = BLOCS;
// Une seule vue par bloc (Vincent, 15/12/2026) : le camarade tiré sous le geste « À », la carte sous le geste du texte.
assert.deepEqual(B1.ensembles, [[1,2,3,4,5,6]]); assert.deepEqual(B2.ensembles, [[1,2,3,4]]);
const gA = B1.gestes.find(g => g.sous && /<b>À<\/b>/.test(g.geste)), gT = B1.gestes.find(g => g.sous && /corps/.test(g.geste));
assert.ok(gA && /data-rappel="corrNom"/.test(gA.sous), 'le camarade tiré, sous le geste « À »');
assert.ok(gT && /data-carte/.test(gT.sous), 'la carte secrète, sous le geste du texte');
assert.ok(/grille <b>⋮⋮⋮<\/b>, en haut à droite/.test(texte(B1.gestes[0])), 'Outlook par la grille en haut à droite');
assert.ok(/api\.serveur\('correspondant', COURS\)/.test(fiche) && /api\.serveur\('expediteur', COURS\)/.test(fiche), 'tirage et expéditeur viennent du serveur');
assert.ok(B1.gestes.some(g => /camarade tiré au sort/.test(texte(g)) && /<b>À<\/b>/.test(texte(g))), 'le camarade en À, depuis son compte');
assert.ok(B1.gestes.some(g => g.attention && /Ne montre ta carte à personne/.test(g.attention)));
assert.equal(B2.exerciceAvantPreuve, '[data-juge]'); assert.ok(B2.avant.includes('data-juge'));
assert.ok(B2.gestes.some(g => g.attention && /Ne réponds pas/.test(g.attention) && /mot de passe/.test(g.attention)));
for (const B of BLOCS) {
  assert.ok(B.gestes.length <= 6, B.titre + ' : six gestes au plus');
  B.gestes.forEach(g => assert.ok(/<b[ >]/.test(texte(g)), 'un mot-clé en gras par case : ' + sansBalise(texte(g))));
  assert.ok(B.coince.length >= 2 && B.q && B.q.serveur, B.titre + ' : « Ça coince ? » et une preuve corrigée par le serveur');
  B.coince.forEach(x => assert.ok(typeof x !== 'string' || !/</.test(x), 'du gras dans « Ça coince ? » passe par {html}'));
  B.ensembles.flat().forEach(k => assert.ok(k >= 1 && k <= B.gestes.length));
  if (B.ensembles.length > 1) B.ensembles.forEach(v => assert.ok(B.gestes[v[0] - 1].but, B.titre + ' : chaque vue a son but en titre'));   // une seule vue : le titre du bloc suffit (MOTEUR.md)
}

// Fin.
assert.equal(GRILLE.criteres.length, 2);
assert.ok(JSON.parse(lit('mots-croises/grilles.json')).grilles[FIN.motsCroises], 'la grille de l’écran de fin existe');
assert.ok(FIN.citation.auteur && FIN.citation.source);

// Sans kiosque : Outlook permis, comme Messagerie 03.
const sites = JSON.parse(lit('pas-a-pas/sites.json')).cours;
assert.deepEqual(sites[COURS], sites['messagerie-3']);

// La page.
assert.ok(page.includes('https://root75.github.io/campin-public/messagerie-3-imposteur/pas-a-pas/fiche.js?v='));
assert.ok(page.includes('https://root75.github.io/campin-public/messagerie-3/pas-a-pas/demos.js?v='), 'la démo « côte à côte »');
assert.ok(/<title>Messagerie 03 — L’imposteur<\/title>/.test(page));

// Le conducteur.
const seq = JSON.parse(lit('pas-a-pas/sequences.json'))[COURS];
assert.ok(seq && seq.ecransSurPostes === true);
assert.ok(JSON.stringify(seq).length < 90000);
const M = seq.moments;
assert.equal(M[0].titre, 'Aujourd’hui'); assert.ok(M[0].lignes.some(l => /^Et après : /.test(l)));
assert.equal(M[M.length - 1].type, 'fin');
assert.deepEqual(M.filter(m => m.type === 'atelier').map(m => m.blocs), [[1, 1], [2, 2]], 'tout le monde envoie avant de juger');
assert.ok(M.some(m => /🎲/.test(m.repere || '')), 'un élève tiré au sort raconte');
assert.ok(M.reduce((s, m) => s + m.min, 0) <= 25, 'environ 25 min');

// Règles de la maison et garde-fous.
const ecrit = JSON.stringify(seq) + fiche;
assert.ok(!/photo|smartphone|t[ée]l[ée]phone|l[eè]ve la main/i.test(ecrit), 'ni photo, ni smartphone, ni main levée');
assert.ok(!/\b(Maj|Échap|Suppr|Entrée|Verr\. Maj)\b/.test(ecrit), 'noms des touches en anglais');
assert.ok(!/\b[1-6][A-Z]{1,2}\b/.test(sansBalise(JSON.stringify(seq))), 'pas de nom de classe dans le cours');
assert.ok(!/M(adame|me|\.) [A-Z]|professeur [A-Z]|directeur|directrice|secrétariat/i.test(Object.values(INDICES).map(i => i.phrase).join(' ')), 'aucun adulte imité');

console.log('messagerie-03-imposteur : ok (' + n + ' imposteurs sur 600 cartes)');
