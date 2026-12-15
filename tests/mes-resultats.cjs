/* « Mes résultats » sur le poste (Vincent, 14/12/2026) : la fiche montre le résultat de l'élève joint par moment(),
   une fois par contenu, lu AVANT le repos (qui ne garde que le cadenas), et jamais comme du HTML. */
const fs = require('node:fs'), assert = require('node:assert/strict');
const s = fs.readFileSync(__dirname + '/../pas-a-pas/sequence-eleve.js', 'utf8');
const f = s.slice(s.indexOf('function mesResultats('), s.indexOf('const ATTENTE_JOURNAL'));
assert.ok(f.length > 500, 'la fonction existe');
// 14/12/2026, 22 h 34 (Vincent : « C'est 2 choses différentes, on peut pas les mélanger ») : plus avec le journal, au signal « Noter les points ».
assert.ok(s.indexOf('points(m && m.lien, m && m.resultats);') > 0 && s.indexOf('points(m && m.lien, m && m.resultats);') < s.indexOf('if(m && m.repos){ reposDepuis'), 'au signal du professeur, lu avant le repos');
assert.ok(s.indexOf('mesResultats(m && m.resultats)') < 0 && s.indexOf('m.journal && m.resultats') < 0, 'jamais tout seul, jamais avec le journal');
{
  const bloc = s.slice(s.indexOf('const POINTS = '), s.indexOf('function recoit(m){'));
  const essai = (cache, note) => {
    const vus = [], ext = [];
    const pts = new Function('document', 'localStorage', 'extension', 'mesResultats', bloc + '\nreturn { points, signalPoints };')(
      { hidden: cache }, { getItem: () => (note ? '5' : null) }, a => ext.push(a), r => vus.push(r.id));
    return { pts, vus, ext };
  };
  const L = { id: 5, url: 'https://louviaux.com/campin-public/points/', jusqua: Date.now() + 60000 }, R = { id: 'r1', lignes: [{}] };
  let e = essai(false, false);
  e.pts.points(L, R); assert.deepEqual([e.vus, e.ext], [['r1'], []], 'signal + résultats, onglet visible : la fenêtre, pas de retour');
  e.pts.points({ id: 6, url: 'https://docs.google.com/x' }, R); e.pts.points(null, R); e.pts.points(L, null);
  assert.equal(e.vus.length, 1, 'un autre lien, pas de lien ou pas de résultats : rien');
  assert.equal(e.pts.signalPoints({ id: 5, url: L.url, jusqua: Date.now() - 1 }), false, 'signal périmé : rien');
  assert.equal(e.pts.signalPoints({ id: 5, url: 'https://louviaux.com/campin-public/points/x' }), false);
  e = essai(true, false); e.pts.points(L, R); e.pts.points(L, R);
  assert.deepEqual(e.ext, ['revenir'], 'onglet caché : une demande de retour par signal');
  e = essai(true, true); e.pts.points(L, R); assert.deepEqual(e.ext, [], 'déjà noté : pas de retour');
  e = essai(true, true); e.pts.points(Object.assign({}, L, { id: 6 }), R); assert.deepEqual([e.vus, e.ext], [['r1'], ['revenir']], 'noté au clic précédent, nouveau clic du professeur : les points reviennent');
}
assert.ok(s.indexOf('lien(m && signalPoints(m.lien) ? null : m && m.lien);') > 0, 'le signal ne s’affiche pas comme un lien à ouvrir');
assert.ok(!/innerHTML|insertAdjacentHTML/.test(f), 'aucun texte lu comme du HTML');
assert.ok(/campin-resultats:/.test(f) && /J'ai noté/.test(f), 'une fois par contenu, rangé par « J’ai noté »');
assert.ok(/\(bleu\|vert\|jaune\|orange\)/.test(f), 'la couleur en pastille, la cote à côté');
