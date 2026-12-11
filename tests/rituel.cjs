/* Le rituel de fin de cours (Vincent, 03/12/2026) : l'heure de fin lue dans l'horaire, 10 minutes pour un bloc de deux
   heures et 5 pour une heure seule, le prochain cours pour la ligne « pour le … » du journal ; et le branchement au
   tableau (un seul onglet : « Où est la classe » par-dessus, pas de compte à rebours projeté). */
const fs = require('node:fs'), assert = require('node:assert/strict');
const R = require('../pas-a-pas/rituel.js');
const t = (j, h, m) => Date.UTC(2026, 11, j, h - 1, m);   // décembre 2026, heure d'hiver : Bruxelles = UTC + 1
const hm = ms => new Date(ms).toLocaleTimeString('fr-BE', { timeZone: 'Europe/Brussels', hour: '2-digit', minute: '2-digit' });
// Jeudi 03/12, 2F en H6-H7 : bloc de deux heures, sonnerie à 15 h 05, 4 minutes (11/12/2026 : 4 minutes pour tous, blocs compris).
let f = R.finDuCours(['2F'], t(3, 13, 40));
assert.equal(hm(f.fin), '15:05'); assert.equal(f.minutes, 4); assert.ok(f.bloc && f.horaire);
// Mardi 01/12, 3F en H2 seule : 9 h 50, 4 minutes ; 1B en H1 : 9 h 00.
f = R.finDuCours(['3F'], t(1, 9, 10)); assert.equal(hm(f.fin), '09:50'); assert.equal(f.minutes, 4);
f = R.finDuCours(['1B'], t(1, 8, 20)); assert.equal(hm(f.fin), '09:00'); assert.equal(f.minutes, 4);
// Lundi 30/11, 3F en H1-H2 : 9 h 50 dès 8 h 05 (le bloc commence dans les 15 minutes).
f = R.finDuCours(['3F'], Date.UTC(2026, 10, 30, 7, 5)); assert.equal(hm(f.fin), '09:50'); assert.equal(f.minutes, 4);
// Deux classes ensemble : celle qui a cours décide.
f = R.finDuCours(['2E', '2F'], t(3, 14, 30)); assert.equal(hm(f.fin), '15:05');
// Hors de l'horaire de la classe : la fin de la période en cours, 4 minutes ; hors des heures de l'école : rien.
f = R.finDuCours(['1C'], t(3, 10, 0)); assert.equal(hm(f.fin), '10:40'); assert.equal(f.minutes, 4); assert.equal(f.horaire, false);
assert.equal(R.finDuCours(['1C'], t(3, 18, 0)), null);
// Heure d'été : la même grille à Bruxelles (UTC + 2), mardi 06/04/2027, 2B H6-H7.
f = R.finDuCours(['2B'], Date.UTC(2027, 3, 6, 12, 0)); assert.equal(hm(f.fin), '15:05');
// Le prochain cours : 2F jeudi → jeudi suivant ; 1D vendredi → mercredi ; 3F lundi → mardi.
assert.equal(R.prochainCours('2F', t(3, 15, 0)).texte, 'jeudi 10/12');
// Le journal lu au tableau : celui du prochain cours de la classe, dès la veille (Vincent, 03/12/2026, 20 h 40).
assert.equal(R.jourDuCours('3F', Date.UTC(2026, 11, 3, 19, 40)), '2026-12-04', 'jeudi soir : le journal de vendredi');
assert.equal(R.jourDuCours('3F', Date.UTC(2026, 11, 4, 7, 30)), '2026-12-04', 'vendredi pendant le cours : celui du jour');
assert.equal(R.jourDuCours('3F', Date.UTC(2026, 11, 4, 9, 0)), '2026-12-04', 'vendredi après le bloc : encore celui du jour');
assert.equal(R.jourDuCours('3F', Date.UTC(2026, 11, 4, 16, 30)), '2026-12-07', 'vendredi après 17 h : lundi');
assert.equal(R.jourDuCours('1D', Date.UTC(2026, 11, 4, 8, 50)), '2026-12-04', '1D vendredi H3 pas encore finie');
assert.equal(R.prochainCours('1D', t(4, 10, 0)).texte, 'mercredi 09/12');
assert.equal(R.prochainCours('3F', Date.UTC(2026, 10, 30, 8, 0)).texte, 'mardi 01/12');
assert.equal(R.prochainCours('9Z', t(3, 9, 0)), null);
// Les mots croisés de la leçon (Vincent, 03/12 : pas un jeu de plus) : même identifiant, sinon le plus proche.
const ids = ['rat-de-ville-6', 'messagerie-1', 'messagerie-2', 'python-1', 'labo-07'];
assert.equal(R.grilleDe('messagerie-2', ids), 'messagerie-2');
assert.equal(R.grilleDe('messagerie-1-eval', ids), 'messagerie-1');
assert.equal(R.grilleDe('rat-de-ville', ids), 'rat-de-ville-6');
assert.equal(R.grilleDe('labo-07-revision', ids), 'labo-07');
assert.equal(R.grilleDe('vie-en-ligne-1', ids), '', 'pas de grille : pas d’écran de jeu');
assert.equal(R.grilleDe('python-10', ids), '', 'python-10 n’est pas python-1');
// Sans grille, une révision de la leçon (le quiz d'abord) ; sans rien, pas d'activité.
const rev = { 'vie-en-ligne-1': { activites: [{ genre: 'Cartes', chemin: 'v/#cartes' }, { genre: 'Quiz', chemin: 'v/#quiz' }] } };
assert.equal(R.activiteFin('messagerie-1-eval', ids, rev).chemin, 'mots-croises/?cours=messagerie-1');
assert.equal(R.activiteFin('vie-en-ligne-1', ids, rev).chemin, 'v/#quiz');
assert.equal(R.activiteFin('labo-99', ids, rev), null);
// Le branchement : chargé par le tableau, journal sous l'écran « Aujourd'hui », pas d'heure de sonnerie projetée.
const html = fs.readFileSync(require.resolve('../pas-a-pas/tableau.html'), 'utf8'), js = fs.readFileSync(require.resolve('../pas-a-pas/tableau.js'), 'utf8');
const src = fs.readFileSync(require.resolve('../pas-a-pas/rituel.js'), 'utf8');
assert.match(html, /pas-a-pas\/rituel\.js\?v=/);
assert.ok(html.indexOf('rituel.js') > html.indexOf('tableau.js'), 'rituel.js après tableau.js');
assert.match(js, /Rituel\.surScene\(box, SEQ\.etat\.i, m\);[^\n]*\n  \$\("scene"\)\.replaceChildren\(box\);/, 'le journal rejoint l’écran avant qu’il soit projeté');
const plein = src.slice(src.indexOf('function ouvreFin'), src.indexOf('function fermeFin'));
assert.doesNotMatch(plein, /hm\(|sonnerie à/, 'l’écran de fin projeté ne montre pas l’heure de sortie');
assert.match(plein, /Jusqu’à la sonnerie\. Fini \? Tu reprends ton travail\./);
assert.match(plein, /f\.src = BASE \+ act\.chemin/, 'la révision de la leçon, pas defi-classe');
assert.doesNotMatch(src, /defi-classe/);
assert.match(src, /e\.key === "e" \|\| e\.key === "E"/, '« Où est la classe » : touche E');
assert.match(src, /src\.cloneNode\(true\)/, '« Où est la classe » en grand reprend la vue du tableau, noms compris');
console.log('Rituel de fin de cours : fin lue dans l’horaire (5 ou 10 min), prochain cours, journal et « Où est la classe » au tableau.');
// Le journal comme le JDC papier (Vincent, 07/12/2026) : un bloc par jour, l'heure et le cours, Évaluation dans
// « J'étudie », A faire dans « Je prépare – Je réalise » ; une ligne libre se range sous la case précédente.
{
  const j = R.jdcPapier('Mardi 8 décembre — H6\nAct. Info - A faire - Messagerie 03 - Terminer le bloc 4.\n\nJeudi 10 décembre — H6\nAct. Info - **Évaluation** - Messagerie 01 - Étudier la feuille.\nFeuille distribuée le 3/12.');
  assert.equal(j.length, 2); assert.equal(j[0].date, 'Mardi 8 décembre');
  assert.deepEqual([j[0].lignes[0].heure, j[0].lignes[0].cours, j[0].lignes[0].etudie, j[0].lignes[0].prepare], ['H6', 'Act. Info', '', 'Messagerie 03 – Terminer le bloc 4.']);
  assert.equal(j[1].lignes[0].etudie, '**Évaluation** : Messagerie 01 – Étudier la feuille.\nFeuille distribuée le 3/12.');
  assert.equal(R.jdcPapier('Date limite : vendredi 11 décembre — H1-H2\nInfo & Labo - Évaluation - Labo 07 - Réviser.')[0].lignes[0].heure, 'H1-H2');
  assert.deepEqual(R.jdcPapier(''), []);
}

/* La classe du moment (10/12/2026) : le bloc qui tourne, sinon le prochain du jour ; rien après le dernier cours, le
   week-end ni un jour sans cours. Le tableau entoure sa puce quand aucune classe n'est choisie. */
{
  let c = R.classeDuMoment(t(10, 12, 50));   // jeudi midi : la 2F de 13 h 25
  assert.deepEqual(c, { classe: '2F', matiere: 'Act. Info', de: '13:25', a: '15:05', enCours: false });
  c = R.classeDuMoment(t(10, 14, 30)); assert.equal(c.classe, '2F'); assert.equal(c.enCours, true);
  assert.equal(R.classeDuMoment(t(10, 15, 5)), null);                 // la sonnerie passée
  c = R.classeDuMoment(t(7, 7, 30)); assert.equal(c.classe, '3F'); assert.equal(c.matiere, 'Log. & Prog.'); assert.equal(c.de, '08:10'); assert.equal(c.a, '09:50');
  c = R.classeDuMoment(t(7, 10, 0)); assert.equal(c.classe, '1B'); assert.equal(c.enCours, false);   // lundi H3 libre : la 1B de 11 h
  c = R.classeDuMoment(t(7, 11, 50)); assert.equal(c.classe, '1C'); assert.equal(c.enCours, true);    // à la sonnerie, la suivante
  c = R.classeDuMoment(t(7, 13, 30)); assert.equal(c.matiere, 'Info & Labo');
  assert.equal(R.classeDuMoment(t(12, 10, 0)), null);                 // samedi
  c = R.classeDuMoment(Date.UTC(2027, 3, 6, 11, 0)); assert.equal(c.classe, '2B'); assert.equal(c.enCours, false);   // heure d'été, mardi 13 h
  const js = fs.readFileSync(__dirname + '/../pas-a-pas/tableau.js', 'utf8'), html = fs.readFileSync(__dirname + '/../pas-a-pas/tableau.html', 'utf8');
  assert.ok(/classList\.toggle\("sans-classe", sansClasse\(\)\)/.test(js), 'le tableau sans classe choisie se replie');
  assert.ok(/body\.sans-classe:not\(\.vue-onglet\) \.page> :not\(header\)/.test(html) && /\.go-classe\.suggere/.test(html));
  assert.ok(!/sans-classe[^{]*#bande/.test(html), 'sans classe choisie, les cases du haut (chat) restent comme avant');
}
// La page du JDC papier (Vincent, 10/12/2026 : jeudi 17/12 = p. 55) : seulement les semaines relevées, rien de déduit.
assert.equal(R.pageJdc('Jeudi 17 décembre', false), 'p. 55'); assert.equal(R.pageJdc('lundi 14/12', false), 'p. 54');
assert.equal(R.pageJdc('Mercredi 9 décembre', false), 'p. 52'); assert.equal(R.pageJdc('Vendredi 11 décembre', false), 'p. 53');
assert.equal(R.pageJdc('Vendredi 11 décembre', true), 'p. 50-51');
assert.equal(R.pageJdc('Lundi 4 janvier', false), '', 'semaine non relevée : pas de page'); assert.equal(R.pageJdc('Lundi 14 décembre', true), '');
