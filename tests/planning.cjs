/* Le journal de classe prévu (Vincent, 07/12/2026) : « quand l'évaluation du labo 7, quand la révision du labo 7 ».
   Les textes ci-dessous sont ceux des séances Notion de la 3F et de la 1C, tels qu'écrits début décembre 2026. */
const assert = require('node:assert/strict');
const P = require('../pas-a-pas/planning.js');
const seances = [
  { date: '2026-12-04T08:10:00.000+01:00', titre: '💻 Informatique et laboratoire — 3F · 04/12', sujet: 'Labo 07, fin et révision', aFaire: '' },
  { date: '2026-12-07T08:10:00.000+01:00', titre: '💻 Logique et Programmation — 3F · 07/12', sujet: 'Python 03',
    aFaire: 'Mardi 8 décembre — H2\nLog. & Prog. - A faire - Python 03 - Rends ton programme « Le score » (pour le mardi 8 décembre, fin de la 2e heure).\n\nVendredi 11 décembre — H1\nInfo & Labo - Évaluation - Labo 07 - Étudier la feuille de révision distribuée le 4/12.\n\nLundi 14 décembre — H6\nInfo & Labo - A faire - Labo 08 - « Mon niveau » et « Preuve » à remettre dans Classroom.\n\nMardi 15 décembre — H2\nLog. & Prog. - Évaluation - Python 03 - Seconde épreuve Python : texte et nombre, input(), int() et la chasse aux bugs.' },
  { date: '2026-12-11T08:10:00.000+01:00', titre: '💻 Informatique et laboratoire — 3F · 11/12', sujet: null, aFaire: null }
];
const a = P.annonces(seances);
assert.equal(a.length, 4, 'les quatre dates de la 3F');
const eval7 = a.find(x => x.rubrique === 'Évaluation' && /Labo 07/.test(x.sequence));
assert.equal(eval7.jour, '2026-12-11'); assert.equal(eval7.heure, 'H1'); assert.equal(eval7.cours, 'Info & Labo');
// La ligne Python 03 porte sa propre date (« pour le mardi 8 décembre ») : même jour que la rubrique.
assert.equal(a[0].jour, '2026-12-08'); assert.equal(a[0].heure, 'H2');
assert.deepEqual(a.map(x => x.jour), ['2026-12-08', '2026-12-11', '2026-12-14', '2026-12-15']);
// « labo 7 » trouve « Labo 07 », sans accents ni majuscules.
assert.ok(P.cherche(eval7.ligne, 'labo 7')); assert.ok(P.cherche(eval7.ligne, 'EVALUATION labo 7'));
assert.ok(!P.cherche(eval7.ligne, 'labo 8'));
assert.ok(P.cherche(seances[0].sujet, 'révision labo 7'));
// Une ligne seule, date à la fin, et un report (1C, 02/12) : la DERNIÈRE date de la ligne compte.
const c = P.annonces([{ date: '2026-12-02T09:50:00.000+01:00', titre: '1C', aFaire:
  'Form. Num. - A faire - Bilan mise en forme - Compléter la feuille de révision reçue au cours le 2/12. Pour le lundi 7 décembre — H5.\nForm. Num. - Évaluation - Bilan mise en forme - L\'évaluation prévue le mercredi 9 décembre est reportée au lundi 14 décembre. Elle se fait au cours. Étudie ta feuille de révision. Lundi 14 décembre — H5.' }]);
assert.deepEqual(c.map(x => [x.jour, x.heure, x.rubrique]), [['2026-12-07', 'H5', 'A faire'], ['2026-12-14', 'H5', 'Évaluation']]);
// Une annonce recopiée et retouchée à la séance suivante : la dernière écrite l'emporte, une seule fois.
const d = P.annonces([
  { date: '2026-12-01', aFaire: 'Vendredi 11 décembre — H1\nInfo & Labo - Évaluation - Labo 07 - Ancien texte.' },
  { date: '2026-12-04', aFaire: 'Vendredi 11 décembre — H1\nInfo & Labo - Évaluation - Labo 07 - Nouveau texte.' }]);
assert.equal(d.length, 1); assert.match(d[0].texte, /Nouveau/); assert.equal(d[0].ecrit, '2026-12-04');
// L'année : une annonce de décembre pour janvier passe à l'année suivante ; « 1er » se lit.
assert.equal(P.dates('Mardi 12 janvier — H2', '2026-12-15')[0].jour, '2027-01-12');
assert.equal(P.dates('reportée (initialement le 1er décembre)', '2026-12-01')[0].jour, '2026-12-01');
assert.equal(P.joli('2026-12-11'), 'vendredi 11/12');
// Une ligne sans date ni rubrique : gardée, sans date.
assert.equal(P.annonces([{ date: '2026-12-04', aFaire: 'Apporter des écouteurs.' }])[0].jour, '');
console.log('planning : ok');
