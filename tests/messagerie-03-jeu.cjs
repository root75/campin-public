// Messagerie 03 — Clic ou piège ? (Vincent, 03/12/2026) : le contenu de Messagerie 03 en jeu, pour une classe qui bute
// sur les manipulations dans le navigateur. Le jeu vit dans le cours collectif (pas-a-pas/sequences.json) : des manches
// votées, une bonne réponse expliquée par situation ; un seul passage dans Outlook, le message en copie cachée, dont la
// fiche porte les deux blocs. Ce test garde cette forme, et ce que le serveur lit (catalogue, preuves, sites permis).
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const racine = path.join(__dirname, '..'), base = path.join(racine, 'messagerie-3-jeu/pas-a-pas/');
const lit = f => fs.readFileSync(path.join(racine, f), 'utf8');
const fiche = fs.readFileSync(base + 'fiche.js', 'utf8'), page = fs.readFileSync(base + 'index.html', 'utf8');
const { COURS, BLOCS, FIN, GRILLE } = new Function(fiche + ';return {COURS,BLOCS,FIN,GRILLE};')();
const sansBalise = t => String(t).replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
const texte = x => typeof x === 'string' ? x : x.geste;

assert.equal(COURS, 'messagerie-3-jeu');

// Catalogue : deux étapes à preuves, l'auto-évaluation de fin en quatre questions.
const c = JSON.parse(lit('pas-a-pas/cours.json')).cours.find(x => x.id === COURS);
assert.ok(c, 'le cours est au catalogue');
assert.deepEqual(c, { id: COURS, titre: 'Messagerie 03 — Clic ou piège ?', chemin: 'messagerie-3-jeu/pas-a-pas/', etapes: BLOCS.length,
  preuves: 'messagerie-3-jeu/pas-a-pas/preuves.json', criteres: GRILLE.criteres.length });
assert.equal(BLOCS.length, 2, 'un seul passage dans Outlook : écrire, puis envoyer et vérifier');

// Preuves : trois variantes du même type par bloc (règle anti-recopie), chacune sa bonne réponse.
const P = JSON.parse(fs.readFileSync(base + 'preuves.json', 'utf8')).blocs;
assert.equal(P.length, BLOCS.length);
P.forEach((v, k) => { assert.equal(v.length, 3, 'bloc ' + (k+1) + ' : trois variantes'); assert.equal(new Set(v.map(x => x.type)).size, 1, 'même type');
  assert.equal(new Set(v.map(x => x.regle.motif)).size, 3, 'bloc ' + (k+1) + ' : trois bonnes réponses distinctes'); });
const motif = s => new RegExp(P[1][2].regle.motif).test(s);
assert.ok(motif('non') && !motif('oui'), 'le voisin ne voit pas l’autre adresse');

// Le message en copie cachée : le camarade tiré au sort par le serveur, puis le voisin de table, qui vérifie.
const [B1, B2] = BLOCS;
assert.ok(/data-rappel="corrNom"/.test(B1.avant) && /data-rappel="corrAdresse"/.test(B1.avant), 'le nom tiré s’affiche dans le bloc');
assert.ok(/api\.serveur\('correspondant', COURS\)/.test(fiche) && typeof B1.arrive === 'function', 'le tirage vient du serveur (Code.gs, correspondant)');
assert.ok(B1.gestes.some(g => /camarade tiré au sort/.test(texte(g)) && /voisin de table/.test(texte(g))), 'en Cci : le camarade tiré au sort et le voisin');
assert.ok(B2.gestes.some(g => /voisin de table/.test(texte(g)) && /voit-il l’adresse/.test(texte(g))), 'le voisin vérifie');
assert.ok(B1.gestes.some(g => g.attention && /N’envoie pas encore/.test(g.attention)), 'l’interdiction dans un encadré, pas dans une case');
for (const B of BLOCS) {
  assert.ok(B.gestes.length <= 6, B.titre + ' : six gestes au plus');
  B.gestes.forEach(g => assert.ok(/<b[ >]/.test(texte(g)), 'un mot-clé en gras par case : ' + sansBalise(texte(g))));
  assert.ok(B.coince.length >= 2 && B.q && B.q.serveur, B.titre + ' : « Ça coince ? » et une preuve corrigée par le serveur');
  B.ensembles.flat().forEach(n => assert.ok(n >= 1 && n <= B.gestes.length));
  B.ensembles.forEach(v => assert.ok(B.gestes[v[0] - 1].but, B.titre + ' : chaque vue a son but en titre'));
}

// Fin : l'auto-évaluation (quatre cartes), les mots croisés de Messagerie 03, une citation réelle avec sa source.
assert.equal(GRILLE.criteres.length, 4);
const grilles = JSON.parse(lit('mots-croises/grilles.json')).grilles;
assert.ok(grilles[FIN.motsCroises], 'la grille de l’écran de fin existe');
assert.ok(FIN.citation.auteur && FIN.citation.source);

// Sans kiosque : le mode cours de l'extension laisse passer Outlook, comme pour Messagerie 03.
const sites = JSON.parse(lit('pas-a-pas/sites.json')).cours;
assert.deepEqual(sites[COURS], sites['messagerie-3']);

// La page : la fiche du jeu, les démos de Messagerie 03 (Cci, côte à côte), le moteur qui ouvre les mots croisés.
assert.ok(page.includes('https://root75.github.io/campin-public/messagerie-3-jeu/pas-a-pas/fiche.js?v='));
assert.ok(page.includes('https://root75.github.io/campin-public/messagerie-3/pas-a-pas/demos.js?v='));
assert.ok(/blocs\.js\?v=[^"]*grille-20261201/.test(page), 'un moteur qui porte FIN.motsCroises');
assert.ok(/<title>Messagerie 03 — Clic ou piège \?<\/title>/.test(page));

// Le cours collectif : le jeu lui-même.
const seq = JSON.parse(lit('pas-a-pas/sequences.json'))[COURS];
assert.ok(seq && seq.ecransSurPostes === true, 'un conducteur, ses écrans aussi sur les postes');
const M = seq.moments;
assert.equal(M[0].titre, 'Aujourd’hui'); assert.ok(M[0].lignes.some(l => /^Et après : /.test(l)), '« Aujourd’hui » dit aussi « Et après »');
assert.equal(M[M.length - 1].type, 'fin');
const ateliers = M.filter(m => m.type === 'atelier');
assert.equal(ateliers.length, 1, 'un seul passage dans Outlook'); assert.deepEqual(ateliers[0].blocs, [1, BLOCS.length]);
const manches = M.filter(m => m.type === 'vote');
assert.ok(manches.length >= 6, 'des manches votées');
manches.forEach(m => {
  assert.ok(m.question && m.choix.length >= 2 && m.choix.length <= 3, m.titre + ' : deux ou trois choix');
  assert.ok(m.situations.length >= 3 && m.situations.length <= 4, m.titre + ' : trois ou quatre situations, lisibles au tableau');
  m.situations.forEach(s => { assert.ok(Number.isInteger(s.bonne) && s.bonne >= 0 && s.bonne < m.choix.length, m.titre + ' : une bonne réponse');
    assert.ok(s.explication && s.explication.length < 160, m.titre + ' : une explication courte'); });
  assert.ok(m.situations.some(s => s.bonne !== m.situations[0].bonne), m.titre + ' : pas toujours la même réponse');
  assert.ok(/🎲/.test(m.repere), m.titre + ' : un élève tiré au sort justifie');
});
// Le contenu de Messagerie 03, tout entier : le bon outil, spam, hameçonnage, non lu, Cc et Cci, nétiquette, verrouiller.
const tout = JSON.stringify(seq);
for (const mot of ['courriel', 'chat', 'spam', 'hameçonnage', 'non lu', 'Cci', 'nétiquette', 'Verrouiller', 'Se déconnecter'])
  assert.ok(tout.includes(mot), 'le jeu couvre : ' + mot);
// Règles de la maison.
const ecrit = tout + fiche;   // la page garde le commentaire commun du modèle (« sur un téléphone ou un poste d’élève »)
assert.ok(!/photo|smartphone|t[ée]l[ée]phone|l[eè]ve la main/i.test(ecrit), 'ni photo, ni smartphone, ni main levée');
assert.ok(!/\b(Maj|Échap|Suppr|Entrée|Verr\. Maj)\b/.test(ecrit), 'noms des touches en anglais');
assert.ok(!/\b[1-6][A-Z]{1,2}\b/.test(sansBalise(tout).replace(/\bCc\b|\bCci\b/g, '')), 'pas de nom de classe dans le cours');

console.log('messagerie-03-jeu : ok (' + manches.length + ' manches, ' + BLOCS.length + ' blocs dans Outlook)');
