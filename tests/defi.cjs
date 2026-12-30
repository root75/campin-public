/* Le défi du jour du portail : les défis tiennent debout, le défi change chaque jour d'école, la correction est juste. */
const fs = require('node:fs'), vm = require('node:vm'), assert = require('node:assert/strict');
const t = JSON.parse(fs.readFileSync(require.resolve('../defi/defis.json'), 'utf8'));
const script = fs.readFileSync(require.resolve('../portail/portail.js'), 'utf8');

// Les défis : un titre, un énoncé, une réponse ; un choix contient toujours sa réponse ; identifiants uniques.
assert.ok(t.defis.length >= 20, 'une vingtaine de défis');
const ids = new Set();
for (const d of t.defis) {
  assert.ok(d.id && !ids.has(d.id), 'identifiant unique : ' + d.id); ids.add(d.id);
  assert.ok(d.titre && Array.isArray(d.enonce) && d.enonce.length && d.explication && d.indice, d.id);
  assert.ok(['nombre', 'mot', 'choix'].includes(d.type), d.id);
  if (d.type === 'choix') assert.ok(d.choix.includes(d.reponse), d.id);
  if (d.type === 'nombre') assert.ok(Number.isFinite(Number(d.reponse)), d.id);
}
// Deux listes : chaque id existe, sans doublon, et chaque énigme sert à quelqu'un.
for (const n of ['1re', '2e-3e']) {
  const l = t.listes[n]; assert.ok(l.length >= 40, n);
  assert.equal(new Set(l).size, l.length, 'pas de doublon : ' + n);
  for (const id of l) assert.ok(ids.has(id), n + ' : ' + id);
}
for (const id of ids) assert.ok(t.listes['1re'].includes(id) || t.listes['2e-3e'].includes(id), 'énigme oubliée : ' + id);
for (const id of ['parite', 'variables', 'chemins', 'menteurs', 'billes', 'chemin']) assert.ok(!t.listes['1re'].includes(id), 'trop dure en 1re : ' + id);
// beOI : des liens vers le lab seulement, rien de recopié.
assert.ok(t.beoi.length >= 1);
for (const b of t.beoi) { assert.match(b.url, /^https:\/\/lab\.be-oi\.be\/fr\/a\/\d+;p=[\d,]+;pa=0$/); assert.ok(b.titre); }
assert.equal(new Set(t.beoi.map(b => b.url)).size, t.beoi.length, 'pas de tâche en double');

// Les fonctions du portail.
const noeud = id => ({ id, hidden: false, textContent: '', href: '', addEventListener(){}, replaceChildren(){} });
const els = new Map(), $ = id => { if(!els.has(id)) els.set(id, noeud(id)); return els.get(id); };
const ctx = { document: { documentElement: { dataset: {} }, getElementById: $, addEventListener(){}, createElement: () => ({}), head: { append(){} } },
  location: { protocol: 'file:', search: '' }, localStorage: { getItem(){ return null; }, setItem(){} } };
ctx.window = ctx; ctx.globalThis = ctx;
vm.runInNewContext(script, ctx);
const P = ctx.PortailEssai;

// Le rang avance d'un par jour d'école ; le week-end garde le défi du vendredi.
const j = s => P.jourDefi(new Date(s + 'T10:00:00'));
assert.equal(j('2026-08-31').rang, 0);
assert.equal(j('2026-09-04').rang, 4);
assert.equal(j('2026-09-05').rang, 4); assert.equal(j('2026-09-06').rang, 4);
assert.equal(j('2026-09-06').cle, 'defi:20260904');
assert.equal(j('2026-09-07').rang, 5);
assert.equal(j('2026-11-25').cle, 'defi:20261125');
// Deux jours d'école qui se suivent n'ont jamais le même défi.
for (const an of ['', '1', '2', '3']) for (let k = 0; k < 200; k++) {
  const l = P.defisDe(t, an), a = P.aTour(l, k), b = P.aTour(l, k + 1);
  assert.notEqual(a.id, b.id);
}
assert.equal(P.defisDe(t, '1').length, t.listes['1re'].length); assert.equal(P.defisDe(t, '')[0].id, t.listes['1re'][0]);
assert.equal(P.defisDe(t, '2')[0].id, t.listes['2e-3e'][0]); assert.equal(P.defisDe(t, '3').length, t.listes['2e-3e'].length);
assert.equal(P.defisDe({}, '1').length, 0);
// « Une autre énigme » : deux par jour, jamais celle du jour ni celles des dix jours d'école autour, jamais deux fois en dix jours.
for (const an of ['1', '2']) { const l = P.defisDe(t, an);
  for (let k = 0; k < 120; k++) {
    const a = P.autresDefis(l, k); assert.equal(a.length, 2); assert.notEqual(a[0].id, a[1].id);
    for (let j = -10; j <= 10; j++) for (const x of a) assert.notEqual(x.id, P.aTour(l, k + j).id, 'trop près du jour');
    for (let j = 1; j <= 10; j++) for (const x of a) assert.ok(!P.autresDefis(l, k + j).some(y => y.id === x.id), 'déjà donnée ces dix jours');
  } }
assert.equal(P.autresDefis([1, 2, 3], 0).length, 0);
const q = s => P.quandAvant(new Date(s + 'T10:00:00'));
assert.equal(q('2027-01-04'), 'de vendredi'); assert.equal(q('2027-01-05'), "d'hier"); assert.equal(q('2027-01-09'), 'de jeudi');
assert.equal(P.aTour([], 3), null);

// La correction.
const def = id => t.defis.find(d => d.id === id);
assert.ok(P.reponseJuste(def('robot-ligne'), ' 7 '));
assert.ok(!P.reponseJuste(def('robot-ligne'), '8'));
assert.ok(!P.reponseJuste(def('robot-ligne'), ''));
for (const r of ['9', '9 moutons', ' 9 ']) assert.ok(P.reponseJuste(def('dev-moutons'), r), r);
for (const r of ['19', '17', 'neuf fois 9', '9 8', '-9']) assert.ok(!P.reponseJuste(def('dev-moutons'), r), r);
// Les réponses qui se calculent sont recalculées ici, pas recopiées.
const attendu = { 'robot-ligne': 3-1+3-1+3, repete: 5*(3-1), poids: [1,2,4,8].filter(p => 13 & p).length, pattes: 2*4+3*2, 'suite-double': 16*2, ages: 12-3+5, bonbons: 12/3-1, tournoi: 16-1, pixels: 1+2+3, 'si-sinon': [0,0,0].reduce(x => x%2 ? x+1 : x/2, 5), devinette: Math.ceil(Math.log2(101)), billes: Math.ceil(Math.log(9)/Math.log(3) - 1e-9), chemin: Math.min(4+3, 2+6, 2+1+3) };
for (const [id, v] of Object.entries(attendu)) assert.equal(Number(def(id).reponse), v, id);
assert.equal(def('motif').reponse, '▲●■'[(20 - 1) % 3]);
assert.equal(def('dictionnaire').reponse, [...def('dictionnaire').choix].sort()[1]);
assert.equal([...'DIBU'].map(c => String.fromCharCode(c.charCodeAt(0) - 1)).join('').toLowerCase(), def('cesar').reponse);
assert.equal(def('dix-jours').reponse, ['lundi','mardi','mercredi','jeudi','vendredi','samedi','dimanche'][(1 + 10) % 7]);
assert.equal([...'niche'].sort().join(''), [...def('niche').reponse].sort().join(''));
assert.equal([...'ELOCE'].reverse().join('').toLowerCase(), P.normalise(def('envers').reponse));
assert.equal([3,1,6,5].map(n => String.fromCharCode(96 + n)).join(''), P.normalise(def('code-nombres').reponse));
assert.equal(['Souris','Onglet','Ligne','Écran','Icône','Lien'].map(m => P.normalise(m)[0]).join(''), def('acrostiche').reponse);
assert.ok(P.reponseJuste(def('cesar'), 'Chat'));
assert.ok(P.reponseJuste(def('cesar'), 'CHAT '));
assert.ok(P.reponseJuste(def('grille'), 'D2')); assert.ok(P.reponseJuste(def('grille'), 'd 2'));
assert.ok(P.reponseJuste(def('menteurs'), 'Bob seul'));
assert.ok(!P.reponseJuste(def('menteurs'), 'Alice seule'));
assert.equal(P.normalise('Éléphant !'), 'elephant');
// Les devinettes (16/12/2026) : article ignoré, autres réponses acceptées, une sur deux.
assert.ok(P.reponseJuste(def('dev-clavier'), 'un clavier')); assert.ok(P.reponseJuste(def('dev-clavier'), 'Le Clavier'));
assert.ok(P.reponseJuste(def('dev-avenir'), "l'avenir")); assert.ok(P.reponseJuste(def('dev-avenir'), 'le futur'));
assert.ok(P.reponseJuste(def('dev-eponge'), 'une eponge')); assert.ok(!P.reponseJuste(def('dev-eponge'), 'un'));
assert.ok(P.reponseJuste(def('dev-n'), 'la lettre N')); assert.ok(!P.reponseJuste(def('dev-trou'), 'troupeau'));
assert.ok(t.defis.filter(d => d.id.startsWith('dev-')).length >= 15, 'une quinzaine de devinettes');

// Les points : seuls les défis réussis comptent, jamais les révisions.
assert.equal(P.pointsDefis({ 'defi:20261125': 'fait', 'defi:20261124': 'fait', 'quiz:python-1': 'fait', 'defi:x': 'fait', 'defi:20261123': 'commence' }), 2);
assert.equal(P.pointsDefis(null), 0);

console.log('Défi du jour : ' + t.defis.length + ' défis, ' + t.beoi.length + ' tâches beOI, rotation et correction vérifiées.');
