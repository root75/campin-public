/* Le quiz de la classe (Vincent, 14/12/2026) : chargé seulement au lancement, au tableau comme sur les postes ; le
   catalogue public contient uniquement les titres ; le jeu passe devant le journal ; le direct relit le quiz.
   Lancer : node tests/quiz.cjs */
const fs = require('fs'), path = require('path'), assert = require('assert/strict');
const lis = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const quiz = JSON.parse(lis('jeux/quiz/quiz.json')).quiz, jeux = JSON.parse(lis('pas-a-pas/jeux.json')).jeux;
const tableau = lis('pas-a-pas/tableau.js'), fiche = lis('pas-a-pas/sequence-eleve.js'), html = lis('pas-a-pas/tableau.html'), qz = lis('pas-a-pas/quiz.js');
for (const z of Object.values(quiz)) {
  assert.deepEqual(Object.keys(z), ['titre']);
  assert.ok(z.titre);
}
// Chaque jeu « quiz » de l'espace jeux existe dans la banque ; le Python reste aux 3e, la messagerie aux 2e.
jeux.filter(j => j.quiz).forEach(j => { assert.ok(quiz[j.quiz], j.id); assert.equal(j.pret, true); });
assert.deepEqual(jeux.find(j => j.quiz === 'python').niveaux, [3]); assert.deepEqual(jeux.find(j => j.quiz === 'messagerie').niveaux, [2]);
// Chargé au lancement seulement : aucune balise script vers quiz.js dans le tableau.
assert.ok(!/quiz\.js/.test(html), 'quiz.js n\'est pas dans la page du tableau');
assert.match(tableau, /x\.src = SITE_JEUX \+ "pas-a-pas\/quiz\.js\?v=/); assert.match(fiche, /pas-a-pas\/quiz\.js\?v=/);
assert.match(tableau, /serveurCl\("quizEnsemble", cl, j\.quiz\)/);
assert.match(tableau, /"quizClasse"\]\);/, 'la relecture du tableau ne fait pas relire les postes');
assert.match(fiche, /\(m\.qz && m\.qz\.id\)\)\) sansJournal/, 'le quiz passe devant le journal');
assert.match(fiche, /window\.Quiz && window\.Quiz\.relire\) window\.Quiz\.relire\(\)/);
assert.match(qz, /window\.Quiz = \{ eleve, tableau, ferme, reduit, reprend, relire, charge \}/);
// Jamais les derniers : rang seulement dans les cinq premiers (serveur), podium de cinq.
assert.match(qz, /slice\(0, 5\)/);
console.log('Quiz de la classe : ' + 'catalogue, ' + jeux.filter(j => j.quiz).length + ' jeux, chargé au lancement.');
