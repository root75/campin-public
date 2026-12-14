/* « Mes résultats » sur le poste (Vincent, 14/12/2026) : la fiche montre le résultat de l'élève joint par moment(),
   une fois par contenu, lu AVANT le repos (qui ne garde que le cadenas), et jamais comme du HTML. */
const fs = require('node:fs'), assert = require('node:assert/strict');
const s = fs.readFileSync(__dirname + '/../pas-a-pas/sequence-eleve.js', 'utf8');
const f = s.slice(s.indexOf('function mesResultats('), s.indexOf('const ATTENTE_JOURNAL'));
assert.ok(f.length > 500, 'la fonction existe');
assert.ok(s.indexOf('mesResultats(m && m.journal && m.resultats)') > 0 && s.indexOf('mesResultats(m && m.journal && m.resultats)') < s.indexOf('if(m && m.repos){ reposDepuis'), 'seulement avec le journal envoyé par le professeur, lu avant le repos');
assert.ok(s.indexOf('mesResultats(m && m.resultats)') < 0, 'jamais tout seul');
assert.ok(!/innerHTML|insertAdjacentHTML/.test(f), 'aucun texte lu comme du HTML');
assert.ok(/campin-resultats:/.test(f) && /J'ai noté/.test(f), 'une fois par contenu, rangé par « J’ai noté »');
assert.ok(/\(bleu\|vert\|jaune\|orange\)/.test(f), 'la couleur en pastille, la cote à côté');
