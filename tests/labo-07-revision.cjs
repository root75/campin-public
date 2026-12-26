// node tests/labo-07-revision.cjs — Labo 07, la révision avant l'interro, en cours commun (Vincent, 01/12/2026).
// Le cours collectif (pas-a-pas/sequences.json) : l'écran « Aujourd'hui », les douze questions de la feuille de
// révision, une à la fois, avec un élève tiré au sort, puis « Place à l'interro ». Le contrôle vient d'ailleurs : les
// questions, les choix, leur ordre a b c d et la bonne réponse sont relus dans labo-07/revision-papier.html.
// La fiche (labo-07-revision/pas-a-pas/) : un mini-cours d'une étape, ce que le poste affiche hors du cours collectif.
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const racine = path.join(__dirname, '..'), lis = f => fs.readFileSync(path.join(racine, f), 'utf8');
const ID = 'labo-07-revision';
const brut = lis('pas-a-pas/sequences.json'), tous = JSON.parse(brut), S = tous[ID];
assert.ok(S && S.objectif && S.preparation.length && S.competences.length === 2, 'conducteur : objectif, compétences, préparation');
assert.equal(S.ecransSurPostes, true, 'les écrans collectifs partent aussi sur les postes');
const reference = tous['labo-07'].competences;
S.competences.forEach(c => assert.ok(reference.includes(c), 'compétence citée mot pour mot, comme dans le Labo 07 : ' + c));

// Bloc 0 « Aujourd'hui » : un titre et trois temps, chacun avec sa durée.
const [jour, regles] = S.moments, fin = S.moments[S.moments.length - 1];
assert.equal(jour.type, 'ecran'); assert.equal(jour.titre, 'Aujourd’hui');
assert.equal(jour.lignes.length, 4, 'un titre et trois lignes : le déroulé tient en trois temps');
jour.lignes.slice(1).forEach(l => assert.ok(/^\d+ min · /.test(l), 'chaque temps commence par sa durée : ' + l));
assert.equal(regles.type, 'ecran'); assert.ok(/tiré au sort/.test(regles.lignes.join(' ')) && /🎲/.test(regles.repere), 'la règle du jeu : un élève tiré au sort');
assert.ok(/corriges toi-même/.test(regles.lignes.join(' ')), 'chacun corrige son raisonnement');

// Les douze votes sont le quiz de la feuille de révision : même question, mêmes réponses dans le même ordre, même corrigé.
const page = lis('labo-07/revision-papier.html');
const QUIZ = new Function(page.slice(page.indexOf('const QUIZ = ['), page.indexOf('const L = ')) + ';return QUIZ;')();
const votes = S.moments.filter(m => m.type === 'vote');
assert.equal(QUIZ.length, 12); assert.equal(votes.length, 12, 'douze questions');
assert.deepEqual(S.moments.map(m => m.type), ['ecran', 'ecran', ...votes.map(() => 'vote'), 'ecran'], 'deux écrans, douze votes, un écran : jamais la fiche pendant la révision');
votes.forEach((m, i) => {
  const [question, rep, ordre] = QUIZ[i], s = m.situations[0];
  assert.equal(m.question, question, 'question ' + (i + 1) + ' : celle de la feuille');
  assert.deepEqual(m.choix, ordre.map(k => rep[k]), 'question ' + (i + 1) + ' : les réponses a, b, c, d de la feuille, dans l’ordre');
  assert.equal(m.situations.length, 1, 'une question à la fois'); assert.equal(s.texte, '', 'la question suffit : pas de situation en plus');
  assert.equal(m.choix[s.bonne], rep[0], 'question ' + (i + 1) + ' : la bonne réponse est celle du corrigé de la feuille');
  assert.ok(m.titre.startsWith('Question ' + (i + 1) + ' — ') && m.min > 0, m.titre);
  assert.ok(s.explication && s.explication.length <= 170, 'question ' + (i + 1) + ' : une explication courte, projetée à la correction');
  assert.ok(/🎲/.test(m.repere) && /« [^»]+ \? »/.test(m.repere), 'question ' + (i + 1) + ' : le repère dit de tirer un élève et donne une relance');
});
assert.ok(new Set(votes.map(m => m.situations[0].bonne)).size >= 3, 'la bonne réponse change de place');
const total = S.moments.reduce((a, m) => a + m.min, 0);
assert.ok(total <= 45, 'la révision tient avant l’interro : ' + total + ' min');
assert.equal(fin.titre, 'Place à l’interro'); assert.ok(/seul, en silence/.test(fin.lignes.join(' ')));
const texte = JSON.stringify(S);
assert.ok(!/\b(Maj|Échap|Suppr|Entrée|Verr)\b/.test(texte), 'noms des touches en anglais');
assert.ok(!/l[eè]ve la main|photo|smartphone/i.test(texte), 'ni main levée, ni photo');
assert.ok(!/\b[1-6] ?[A-H]\b|20\d\d|lundi|mardi|mercredi|jeudi|vendredi/.test(texte.replace(/Alt \+ Tab|Ctrl \+ L/g, '')), 'ni classe, ni date, ni jour : le cours sert tel quel l’an prochain');

// Le serveur garde en cache le conducteur d'UN cours (Code.gs, sequence_) : chacun reste loin du plafond de 90 000.
for (const [id, c] of Object.entries(tous)) assert.ok(JSON.stringify(c).length < 90000, 'conducteur ' + id + ' : ' + JSON.stringify(c).length + ' caractères');

// Un vote à une seule situation ne la numérote pas, et une situation sans texte ne s'affiche pas (tableau et poste).
const tableau = lis('pas-a-pas/tableau.js'), poste = lis('pas-a-pas/sequence-eleve.js');
assert.ok(tableau.includes('situationVote(s.texte,k+1,m.situations.length===1)') && tableau.includes('p.hidden = !texte'), 'tableau : une seule situation, pas de numéro ; sans texte, rien');
assert.equal((poste.match(/if\(s\) d\.append\(el\("p", null, \(m\.situations\.length > 1 \? \(k\+1\) \+ "\. " : ""\) \+ s\)\)/g) || []).length, 2, 'poste : même règle, pendant le vote et à la mise en commun');

// La fiche : un mini-cours déclaratif d'une étape ; le catalogue compte les mêmes cases.
const base = 'labo-07-revision/pas-a-pas/', fiche = lis(base + 'fiche.js'), html = lis(base + 'index.html');
const { COURS, BLOCS, FIN, MODE, ECRAN_LEGER, NOTE_ETAPE } = new Function(fiche + ';return {COURS,BLOCS,FIN,MODE,ECRAN_LEGER,NOTE_ETAPE};')();
assert.equal(COURS, ID); assert.equal(MODE, 'declaratif'); assert.equal(ECRAN_LEGER, true); assert.equal(BLOCS.length, 1);
assert.ok(!/google\.script|addEventListener/.test(fiche), 'fiche.js : des données, pas de moteur');
const c = JSON.parse(lis('pas-a-pas/cours.json')).cours.find(x => x.id === ID);
assert.ok(c, 'le cours est au catalogue : le tableau peut le lancer');
assert.equal(c.chemin, base); assert.equal(c.etapes, 1);
assert.deepEqual(c.cases, { 1: BLOCS[0].gestes.length }, 'cours.json « cases » = cases de fiche.js');
assert.ok(c.preuves === undefined && c.criteres === undefined, 'ni preuves ni auto-évaluation : une révision');
assert.deepEqual(BLOCS[0].ensembles, [BLOCS[0].gestes.map((g, k) => k + 1)], 'les cases sur une seule vue');
BLOCS[0].gestes.forEach(g => assert.ok(/<b>[^<]+<\/b>/.test(g) && !/(^|[.:] )(Je|J’)\b/.test(g.replace(/<[^>]+>/g, '')), 'un mot-clé en gras, à l’impératif : ' + g));
assert.doesNotMatch(JSON.stringify(BLOCS), /href=|\.pdf|feuille de révision/i, 'révision sur le poste, sans support externe');
assert.match(S.preparation.join(' '), /Imprimer uniquement la feuille de révision/);
assert.match(regles.lignes.join(' '), /Vote seul sur le site/);
assert.match(fin.lignes.join(' '), /Range ta feuille de révision/);
assert.doesNotMatch(texte, /\.pdf/i, 'aucun PDF à ouvrir pendant la séance');
assert.ok(NOTE_ETAPE && /Rien n’est coté/.test(NOTE_ETAPE));
const grilles = JSON.parse(lis('mots-croises/grilles.json')).grilles;
assert.ok(FIN.motsCroises === 'labo-07' && grilles[FIN.motsCroises], 'la grille de l’écran de fin existe');
assert.ok(FIN.titre && FIN.bouton && FIN.texte && FIN.citation.auteur && FIN.citation.source, 'écran de fin complet');
assert.deepEqual(JSON.parse(lis('pas-a-pas/sites.json')).cours[ID], [], 'aucun site extérieur : tout est sur le site des cours');
assert.ok(!/À REMPLACER|Messagerie|mail/i.test(html), 'la page ne garde rien de son modèle');
for (const f of ['pas-a-pas/blocs.js?v=', 'pas-a-pas/sequence-eleve.js', 'pas-a-pas/cloche.js', 'pas-a-pas/recompense.js', base + 'fiche.js?v='])
  assert.ok(html.includes('https://root75.github.io/campin-public/' + f), 'index.html charge ' + f);
const modele = lis('messagerie-eval/pas-a-pas/index.html'), moteur = h => h.match(/pas-a-pas\/blocs\.js\?v=[^"]+/)[0];
assert.equal(moteur(html), moteur(modele), 'la page charge le même moteur que son modèle');
console.log('labo-07-revision : ok (' + votes.length + ' votes relus dans la feuille de révision, ' + total + ' min)');
