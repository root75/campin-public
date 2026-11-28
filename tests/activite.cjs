/* L'activité du jour du portail (portail/activite.js) : un jour le clavier, le lendemain le mot du jour ; les phrases et
   les mots suivent l'année et les cours de la classe ; la frappe se compare caractère par caractère. */
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm'), assert = require('node:assert/strict');
const racine = path.join(__dirname, '..');
const ctx = vm.createContext({ globalThis: null }); ctx.globalThis = ctx;
vm.runInContext(fs.readFileSync(path.join(racine, 'portail/activite.js'), 'utf8'), ctx);   // sans page : seuls les calculs sont chargés
const { rangJour, activiteDuJour, melange, normalise, phrasesPour, motsPour, motDu, compare, bilan } = ctx.ActiviteEssai;
const liste = l => Array.from(l);

// Un jour sur deux, week-end compris ; le rang compte les jours depuis le lundi 31/08/2026.
assert.equal(rangJour(new Date(2026, 7, 31)), 0); assert.equal(rangJour(new Date(2026, 10, 28)), 89);
assert.deepEqual([0, 1, 2, 3, 89, 90].map(activiteDuJour), ['clavier', 'mot', 'clavier', 'mot', 'mot', 'clavier']);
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
const suite = Array.from({ length: annee.length }, (x, i) => motDu(annee, 1 + 2 * i).mot);
assert.equal(new Set(suite).size, annee.length); assert.equal(motDu(annee, 1).mot, motDu(annee, 1 + 2 * annee.length).mot);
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

// La page : le panneau existe, reste caché tant que le script ne l'a pas rempli, et le script est chargé par son adresse absolue.
const html = fs.readFileSync(path.join(racine, 'portail/index.html'), 'utf8');
assert.match(html, /<section class="panneau du-jour" id="du-jour" hidden aria-labelledby="du-jour-h">/);
assert.ok(html.includes('<script src="https://root75.github.io/campin-public/portail/activite.js"></script>'));
console.log(`Activité du jour : clavier et mot en alternance ; ${Object.values(t.phrases).flat().length} phrases, ${liste(motsPour(g, '', null)).length} mots.`);
