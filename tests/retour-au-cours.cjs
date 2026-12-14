// « Journal de classe » au tableau : l'onglet caché du cours demande à l'extension de revenir devant (14/12/2026).
const assert = require('assert'), fs = require('fs'), path = require('path');
const seq = fs.readFileSync(path.join(__dirname, '..', 'pas-a-pas', 'sequence-eleve.js'), 'utf8');
const m = seq.match(/let retourDemande = "";\n\s+function retourAuCours\(j\)\{[\s\S]*?\n    \}/);
assert.ok(m, 'retourAuCours introuvable');
function essai(cache, dejaNote){
  const appels = [], document = { hidden: cache }, localStorage = { getItem: () => (dejaNote ? '1' : null) };
  const journalAffiche = '';
  const extension = a => appels.push(a);
  const f = new Function('document', 'localStorage', 'journalAffiche', 'extension', m[0] + '\nreturn retourAuCours;')(document, localStorage, journalAffiche, extension);
  return { f, appels };
}
let e = essai(true, false);
e.f({ id: 7, texte: 'x' }); e.f({ id: 7, texte: 'x' });
assert.deepStrictEqual(e.appels, ['revenir'], 'onglet caché, journal neuf : une seule demande');
e.f({ id: 8, texte: 'y' }); assert.strictEqual(e.appels.length, 2, 'un nouveau journal redemande');
e = essai(false, false); e.f({ id: 7, texte: 'x' }); assert.deepStrictEqual(e.appels, [], 'onglet visible : rien');
e = essai(true, true); e.f({ id: 7, texte: 'x' }); assert.deepStrictEqual(e.appels, [], 'journal déjà noté : rien');
e = essai(true, false); e.f(null); e.f({ id: 1 }); assert.deepStrictEqual(e.appels, [], 'pas de journal : rien');
// L'onglet caché lit le serveur au signal du tableau, et une fois par minute sans srv-campin.
assert.match(seq, /const demande = force => \{ if\(document\.hidden && force !== true\) return;/);
assert.match(seq, /demande\(document\.hidden && !direct\.branche\)/);
// Un jeu lancé au tableau passe devant le journal : pas de retour forcé.
assert.match(seq, /if\(m && m\.journal && !\(\(m\.mc && m\.mc\.id\) \|\| \(m\.pl && m\.pl\.id\) \|\| \(m\.qz && m\.qz\.id\)\)\) retourAuCours\(m\.journal\);/);
console.log('retour-au-cours : ok');
