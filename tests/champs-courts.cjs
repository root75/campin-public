// Champs à remplir des pas à pas (preuve « enquete ») : une réponse courte juste ne doit jamais être refusée.
// Le moteur (pas-a-pas/blocs.js) exige 3 caractères par défaut ; un champ qui attend une lettre, un numéro, un nombre
// ou une case (« AV », « 2 », « B5 ») porte son propre « minimum ». Né le 06/12/2026 : au Labo 08, « AV » était refusé
// (« ✗ encore vide · 2 / 4 caractères »).
// Pour chaque champ de chaque fiche.js : minimum effectif ≤ longueur de l'exemple, ≤ max, et un nom qui annonce une
// réponse courte (sans unité à écrire) déclare son « minimum ».
const fs = require('fs'), path = require('path'), vm = require('vm');
const racine = path.join(__dirname, '..');
const erreurs = [];

// La règle du moteur, lue dans blocs.js : si elle change, ce test doit être relu.
const moteur = fs.readFileSync(path.join(racine, 'pas-a-pas', 'blocs.js'), 'utf8');
const m = moteur.match(/const MIN=(\d+)/);
if (!m) erreurs.push('blocs.js : « const MIN=… » introuvable dans la preuve à champs');
if (!/minDe=c=>Number\.isInteger\(c\.minimum\)/.test(moteur)) erreurs.push('blocs.js : le « minimum » par champ n’est plus lu');
const MIN = m ? Number(m[1]) : 3;
const minDe = c => Number.isInteger(c.minimum) && c.minimum >= 1 ? c.minimum : Math.min(MIN, c.max || MIN);
const COURT = /lettre|numéro|nombre de|combien|\bcase\b|chiffre/i;

const fiches = [];
(function cherche(d) {
  for (const n of fs.readdirSync(d, { withFileTypes: true })) {
    if (n.name.startsWith('.') || n.name === 'node_modules') continue;
    const p = path.join(d, n.name);
    if (n.isDirectory()) cherche(p); else if (n.name === 'fiche.js') fiches.push(p);
  }
})(racine);

let vus = 0;
for (const f of fiches) {
  const src = fs.readFileSync(f, 'utf8'), rel = path.relative(racine, f);
  const re = /"?champs"?\s*:\s*\[/g; let r;
  while ((r = re.exec(src))) {
    let i = r.index + r[0].length - 1, d = 0, j = i;
    for (; j < src.length; j++) { if (src[j] === '[') d++; else if (src[j] === ']' && !--d) break; }
    let champs; try { champs = vm.runInNewContext('(' + src.slice(i, j + 1) + ')'); } catch (e) { continue; }
    if (!Array.isArray(champs)) continue;
    for (const c of champs) {
      if (!c || typeof c !== 'object' || !c.nom || c.pourcent) continue;
      vus++;
      const ou = rel + ' ▸ ' + (c.cle || c.nom), min = minDe(c);
      if (c.minimum !== undefined && (!Number.isInteger(c.minimum) || c.minimum < 1)) erreurs.push(ou + ' : « minimum » doit être un entier ≥ 1');
      if (c.max && min > c.max) erreurs.push(ou + ' : minimum ' + min + ' > max ' + c.max);
      if (c.exemple && String(c.exemple).trim().replace(/\s+/g, ' ').length < min) erreurs.push(ou + ' : l’exemple « ' + c.exemple + ' » serait refusé (minimum ' + min + ')');
      const nom = String(c.nom).replace(/<[^>]+>/g, '');
      if (COURT.test(nom) && c.minimum === undefined && !/avec (le mot|l’unité|l'unité)/i.test(nom))
        erreurs.push(ou + ' : « ' + nom + ' » attend une réponse courte, déclarer « minimum » (1 pour une lettre ou un numéro)');
    }
  }
}
if (vus < 20) erreurs.push('seulement ' + vus + ' champs lus : la lecture des fiche.js est cassée');

// Le cas qui a fait naître ce test.
const labo = fs.readFileSync(path.join(racine, 'labo-08', 'pas-a-pas', 'fiche.js'), 'utf8');
const derniere = labo.match(/\{[^{}]*"cle": "DERNIERE"[^{}]*\}/);
if (!derniere) erreurs.push('labo-08 : champ DERNIERE introuvable');
else if ('AV'.length < minDe(JSON.parse(derniere[0]))) erreurs.push('labo-08 : « AV » serait encore refusé');

if (erreurs.length) { console.error('✗ champs-courts\n  ' + erreurs.join('\n  ')); process.exit(1); }
console.log('✓ champs-courts : ' + vus + ' champs relus dans ' + fiches.length + ' fiches, aucune réponse courte refusée');
