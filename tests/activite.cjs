/* L'activité du jour du portail (portail/activite.js) : un jour le clavier, le lendemain une question d'avant ; le mot du
   jour, lui, chaque jour d'école sous l'énigme (31/12/2026) ; les phrases et
   les mots suivent l'année et les cours de la classe ; la frappe se compare caractère par caractère. */
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm'), assert = require('node:assert/strict');
const racine = path.join(__dirname, '..');
const ctx = vm.createContext({ globalThis: null }); ctx.globalThis = ctx;
vm.runInContext(fs.readFileSync(path.join(racine, 'portail/activite.js'), 'utf8'), ctx);   // sans page : seuls les calculs sont chargés
const { rangJour, rangEcole, activiteDuJour, suivante, melange, normalise, phrasesPour, motsPour, motDu, questionsPour, questionDu, compare, bilan } = ctx.ActiviteEssai;
const liste = l => Array.from(l);

// Clavier, question d'avant (03/12/2026), week-end compris ; le rang compte les jours depuis le lundi 31/08/2026.
assert.equal(rangJour(new Date(2026, 7, 31)), 0); assert.equal(rangJour(new Date(2026, 10, 28)), 89);
assert.deepEqual([0, 1, 2, 3, 89, 90, -1].map(activiteDuJour), ['clavier', 'question', 'clavier', 'question', 'question', 'clavier', 'question']);
assert.deepEqual(['clavier', 'question'].map(suivante), ['question', 'clavier']);
// Le mot du jour : un rang par jour d'école, cinq par semaine ; samedi et dimanche gardent le vendredi.
assert.deepEqual([31, 1, 4, 5, 6, 7].map(j => rangEcole(new Date(2026, j === 31 ? 7 : 8, j))), [0, 1, 4, 4, 4, 5]);
assert.equal(rangEcole(new Date(2027, 0, 4)), 90, 'lundi de la rentrée de janvier');
assert.notEqual(activiteDuJour(rangJour(new Date(2026, 10, 28))), activiteDuJour(rangJour(new Date(2026, 10, 29))), 'samedi et dimanche diffèrent');

// Le mélange : toujours le même pour une graine, différent d'un jour à l'autre, sans rien perdre.
const dix = Array.from({ length: 10 }, (x, i) => i);
assert.deepEqual(liste(melange(dix, 5)), liste(melange(dix, 5))); assert.notDeepEqual(liste(melange(dix, 5)), liste(melange(dix, 6)));
assert.deepEqual(liste(melange(dix, 5)).sort((a, b) => a - b), dix); assert.deepEqual(liste(melange(null, 1)), []);

// Les phrases : celles de l'année ; année inconnue ▸ toutes. Écriture tapable sur le clavier de l'école.
const t = JSON.parse(fs.readFileSync(path.join(racine, 'portail/clavier.json'), 'utf8'));
for (const a of ['1', '2', '3']) {
  const p = liste(phrasesPour(t, a));
  assert.ok(p.length >= 10, `année ${a} : au moins dix phrases`); assert.deepEqual(p, t.phrases[a], 'aucune phrase écartée');
  assert.equal(new Set(p).size, p.length, 'pas de doublon');
  for (const x of p) {
    assert.doesNotMatch(x, /[’‘«»…–—▸  ]|[ÀÂÉÈÊÎÔÙÛÇ]|  /, `« ${x} » : un signe absent du clavier, une majuscule accentuée ou deux espaces`);
    assert.ok(x.length <= 70, `« ${x} » tient sur une ligne`);
  }
}
assert.equal(liste(phrasesPour(t, '')).length, t.phrases['1'].length + t.phrases['2'].length + t.phrases['3'].length);
assert.equal(liste(phrasesPour({ phrases: { 1: ['court', ' espace devant la phrase', 'Une phrase correcte.'] } }, '1')).length, 1);
assert.ok(t.conseils.length >= 3 && t.duree === 120);
// Les touches portent leur nom anglais (CLAUDE.md du dépôt des cours).
assert.doesNotMatch(JSON.stringify([t.conseils, t.phrases]), /\b(Maj|Entrée|Suppr|Échap|Verr)\b/);

// Les mots du jour : ceux des cours de la classe, sinon de son année, sinon tous ; jamais deux fois le même mot.
const g = JSON.parse(fs.readFileSync(path.join(racine, 'mots-croises/grilles.json'), 'utf8'));
const cours = liste(motsPour(g, '2', ['messagerie-1', 'messagerie-2']));
assert.ok(cours.length >= 15 && cours.every(m => ['messagerie-1', 'messagerie-2'].includes(m.cours)));
const annee = liste(motsPour(g, '3', []));
assert.ok(annee.length >= 30 && annee.every(m => m.niveau === '3'));
assert.equal(new Set(annee.map(m => normalise(m.mot))).size, annee.length, 'SyntaxError, trace… une seule fois');
assert.ok(liste(motsPour(g, '', null)).length > annee.length, 'sans classe : tous les mots');
assert.ok(liste(motsPour(g, '1', ['cours-inconnu'])).every(m => m.niveau === '1'));
assert.deepEqual(liste(motsPour(null, '1', [])), []);
// D'un jour « mot » au suivant, le mot change, et tout le monde a le même ; la liste entière y passe avant de recommencer.
const suite = Array.from({ length: annee.length }, (x, i) => motDu(annee, i).mot);
assert.equal(new Set(suite).size, annee.length); assert.equal(motDu(annee, 1).mot, motDu(annee, 1 + annee.length).mot);
assert.equal(motDu([], 3), null);
for (const m of liste(motsPour(g, '', null))) { assert.ok(m.indice && m.titre && normalise(m.mot).length >= 3); assert.ok(!normalise(m.indice).includes(normalise(m.mot)) || m.mot.length <= 4, `« ${m.mot} » n'est pas dans sa définition`); }

// La frappe : caractères justes depuis le début, première faute, phrase finie ; l'apostrophe courbe vaut la droite.
assert.deepEqual({ ...compare('Bonjour', 'Bon') }, { justes: 3, faux: -1, fini: false });
assert.deepEqual({ ...compare('Bonjour', 'Bom') }, { justes: 2, faux: 2, fini: false });
assert.deepEqual({ ...compare('Bonjour', 'Bonjour') }, { justes: 7, faux: -1, fini: true });
assert.deepEqual({ ...compare('Bonjour', 'Bonjour!') }, { justes: 7, faux: 7, fini: false });
assert.equal(compare("l'ordre", 'l’ordre').fini, true); assert.equal(compare('bonjour', 'Bonjour').faux, 0, 'la majuscule compte');
assert.equal(compare('print("Vies :", vies)', 'print("Vies :", vies)').fini, true);
assert.deepEqual({ ...bilan(240, 260, 13, 120) }, { justes: 240, parMinute: 120, precision: 95 });
assert.deepEqual({ ...bilan(0, 0, 0, 120) }, { justes: 0, parMinute: 0, precision: 0 });

// Une question d'avant : portail/questions.json est à jour des quiz « je révise » (outils/questions-du-jour.cjs --controle).
const { execFileSync } = require('node:child_process');
execFileSync(process.execPath, [path.join(racine, 'outils/questions-du-jour.cjs'), '--controle'], { stdio: 'pipe' });
const qj = JSON.parse(fs.readFileSync(path.join(racine, 'portail/questions.json'), 'utf8'));
assert.ok(Object.keys(qj.cours).length >= 8, 'les quiz des cours y sont');
for (const [id, c] of Object.entries(qj.cours)) for (const q of c.questions) {
  assert.ok(q.q && q.c.length >= 2 && q.c.every(Boolean), id + ' : question complète');
  assert.ok(!q.p || q.p.length === q.c.length, id + ' : un « pourquoi non » par choix');
}
// Celles des cours de la classe, sinon de son année, sinon toutes ; une de plus à chaque jour « question », la même pour tous.
const q2 = liste(questionsPour(qj, '2', ['messagerie-1', 'messagerie-2']));
assert.ok(q2.length >= 10 && q2.every(q => ['messagerie-1', 'messagerie-2'].includes(q.cours)));
assert.ok(liste(questionsPour(qj, '3', [])).every(q => q.niveau === '3'));
assert.ok(liste(questionsPour(qj, '3', ['python-1'])).every(q => q.niveau === '3'), 'en 3e : des questions de 3e');
assert.ok(liste(questionsPour(qj, '', null)).length > q2.length); assert.deepEqual(liste(questionsPour(null, '1', [])), []);
const tours = Array.from({ length: q2.length }, (x, i) => questionDu(q2, 1 + 2 * i).q);
assert.equal(new Set(tours).size, q2.length, 'toutes les questions passent avant de revenir'); assert.equal(questionDu([], 2), null);
for (const q of liste(questionsPour(qj, '', null))) assert.ok(q.titre && q.revision, q.q + ' : son cours, pour « Revoir ce cours »');
const act = fs.readFileSync(path.join(racine, 'portail/activite.js'), 'utf8');
assert.match(act, /question: "🔁 Une question d'avant"/);
assert.match(act, /\{ clavier, question: questionDuJour \}\[quoi\]/);
assert.doesNotMatch(act.slice(act.indexOf('function motDuJour'), act.indexOf('/* ----- Une question')), /innerHTML/, 'le mot du jour non plus');
assert.doesNotMatch(act.slice(act.indexOf('function questionDuJour'), act.indexOf('/* ----- Laquelle')), /innerHTML/, 'rien n\'est lu comme du HTML');

// La page : le panneau existe, reste caché tant que le script ne l'a pas rempli, et le script est chargé par son adresse absolue.
const html = fs.readFileSync(path.join(racine, 'portail/index.html'), 'utf8');
assert.match(html, /<section class="panneau du-jour" id="du-jour" hidden aria-labelledby="du-jour-h">/);
assert.ok(html.includes('<script src="https://root75.github.io/campin-public/portail/activite.js"></script>'));
// Le mot du jour : une ligne repliée, juste sous l'énigme, cachée hors des classes du professeur comme les portes.
assert.match(html, /<\/details>\s*<!--[^>]*-->\s*<details class="defi mot-jour" id="mot-jour" hidden>/);
assert.match(html, /:root:not\(\[data-mes-cours\]\) :is\([^)]*#mot-jour[^)]*\)\{display:none!important\}/);
assert.match(fs.readFileSync(path.join(racine, 'portail/portail.js'), 'utf8'), /globalThis\.PortailJoue = joue;/);
console.log(`Activité du jour : clavier et question d'avant en alternance, un mot par jour d'école ; ${liste(questionsPour(qj, '', null)).length} questions, ${Object.values(t.phrases).flat().length} phrases, ${liste(motsPour(g, '', null)).length} mots.`);
