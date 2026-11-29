/* Le lecteur de flux de « Quelques nouvelles » (outils/actus.cjs), sur un flux RSS imité. */
const assert = require('node:assert/strict');
const { lire, assemble, parDate, texte, apercu, aEssayer, SOURCES } = require('../outils/actus.cjs');
const S = { nom:'Essai', domaine:'www.essai.test', sauf:/\/jeux\// };
const item = (t, l) => '<item><title>' + t + '</title><link>' + l + '</link><description><![CDATA[<p>Texte https://ailleurs.test/x</p>]]></description></item>';
const xml = '<?xml version="1.0"?><rss><channel><title>Le journal</title><link>https://www.essai.test/</link>'
  + item('<![CDATA[C&rsquo;est quoi un blocus ?]]>', 'https://www.essai.test/a')
  + item('L&#8217;eau manque &amp; la pluie arrive', 'https://www.essai.test/b')
  + item('Un lien qui sort du journal', 'https://pirate.test/c')
  + item('Un lien pas sûr du tout', 'http://www.essai.test/d')
  + item('Une page de jeux réservée', 'https://www.essai.test/jeux/e')
  + item('Court', 'https://www.essai.test/f')
  + item('Le même article une seconde fois', 'https://www.essai.test/a')
  + '</channel></rss>';
const lus = lire(xml, S);
assert.deepEqual(lus.map(a => a.lien), ['https://www.essai.test/a', 'https://www.essai.test/b']);
assert.equal(lus[1].titre, 'L’eau manque & la pluie arrive');
assert.equal(lus[0].source, 'Essai');
assert.equal(texte('<b>Gras</b>  et\n&lt;balise&gt;'), 'Gras et <balise>');
assert.equal(lire('<html>page d erreur</html>', S).length, 0);
const trente = Array.from({ length: 30 }, (x, i) => item('Un titre assez long ' + i, 'https://www.essai.test/n' + i)).join('');
assert.equal(lire(trente, S).length, 8);
// Une source qui publie peu en garde moins (« max ») : pas de sujet vieux de deux mois sous les yeux des élèves.
assert.equal(lire(trente, { ...S, max: 4 }).length, 4);
// La fin « #xtor=RSS… » d'un lien ne sert qu'à compter les lecteurs : elle n'est pas gardée, et ne fait pas un doublon.
assert.deepEqual(lire(item('Un article suivi à la trace', 'https://www.essai.test/a.html#xtor=RSS-3-%5Bjunior%5D') + item('Le même, sans la trace', 'https://www.essai.test/a.html'), S).map(a => a.lien), ['https://www.essai.test/a.html']);
// Un flux en panne garde ses titres de la veille ; un flux qui répond les remplace.
const a = 'Journal A', b = 'Journal B', DEUX = [{ nom:a }, { nom:b }];
const ancien = { actus: [{ titre:'Hier A', lien:'https://x/1', source:a }, { titre:'Hier B', lien:'https://x/2', source:b }] };
const neuf = assemble({ [a]: [{ titre:'Ce matin A', lien:'https://x/3', source:a }] }, ancien, DEUX);
assert.deepEqual(neuf.map(n => n.titre), ['Ce matin A', 'Hier B']);
assert.deepEqual(assemble({}, {}), []);
// Un journal retiré de la liste emporte ses vieux titres : ils ne restent pas dans le fichier.
assert.deepEqual(assemble({}, ancien, [{ nom:b }]).map(n => n.titre), ['Hier B']);
// Les journaux lus : un flux https par source, chacun sur son propre domaine. 1jour1actu n'en est plus (il refuse les lecteurs de flux).
assert.ok(SOURCES.length >= 1);
for (const s of SOURCES) { assert.equal(new URL(s.flux).protocol, 'https:'); assert.equal(new URL(s.flux).hostname, s.domaine); }
assert.ok(!SOURCES.some(s => /1jour1actu/i.test(s.nom + s.flux)));
assert.deepEqual(SOURCES.map(s => s.nom), ['Le JDE', 'franceinfo junior'], 'les journaux choisis par Vincent (29/11/2026)');
// La date de parution est gardée au jour près ; le fichier va du plus récent au plus ancien, les titres sans date à la fin.
const date = (t, l, d) => '<item><title>' + t + '</title><link>' + l + '</link>' + (d ? '<pubDate>' + d + '</pubDate>' : '') + '</item>';
const dates = lire(date('Un article de vendredi', 'https://www.essai.test/v', 'Fri, 27 Nov 2026 07:30:00 +0000')
  + date('Un article sans date', 'https://www.essai.test/s') + date('Un article à la date abîmée', 'https://www.essai.test/x', 'bientôt'), S);
assert.deepEqual(dates.map(a => a.date), ['2026-11-27', undefined, undefined]);
assert.deepEqual(parDate([{ lien:'1', date:'2026-11-20' }, { lien:'2' }, { lien:'3', date:'2026-11-27' }, { lien:'4', date:'2026-11-27' }]).map(a => a.lien), ['3', '4', '1', '2']);
const melange = assemble({ [a]: [{ titre:'A lundi', lien:'https://x/4', source:a, date:'2026-11-23' }], [b]: [{ titre:'B mardi', lien:'https://x/5', source:b, date:'2026-11-24' }] }, {}, DEUX);
assert.deepEqual(melange.map(n => n.titre), ['B mardi', 'A lundi'], 'les deux journaux se mêlent, le plus récent en tête');
// La lecture programmée part la veille au soir (du dimanche au jeudi) : dix heures de retard chez GitHub laissent encore de la marge.
const flux = require('node:fs').readFileSync(require('node:path').join(__dirname, '..', '.github/workflows/actus.yml'), 'utf8');
const crons = [...flux.matchAll(/- cron: '(\d+) (\d+) \* \* ([\d-]+)'/g)].map(m => m.slice(1));
assert.ok(crons.length >= 2); for (const [, h, j] of crons) { assert.ok(Number(h) >= 16 && Number(h) <= 20, 'le soir (UTC)'); assert.equal(j, '0-4'); }
// L'essai d'un flux avant de l'ajouter : ce que le lecteur en garderait, le plus récent d'abord ; et il ne publie jamais.
{ const a = apercu(date('Un article de lundi', 'https://www.essai.test/l', 'Mon, 23 Nov 2026 07:30:00 +0000') + date('Un article de vendredi', 'https://www.essai.test/v', 'Fri, 27 Nov 2026 07:30:00 +0000')
    + date('Un article venu d\'ailleurs', 'https://pirate.test/x', 'Sat, 28 Nov 2026 07:30:00 +0000'), 'https://www.essai.test/feed');
  assert.equal(a.titres, 2); assert.equal(a.dernier, '2026-11-27'); assert.equal(a.domaine, 'www.essai.test');
  assert.equal(apercu(date('Un flux qui mène ailleurs', 'https://essai.test/a', 'Fri, 27 Nov 2026 07:30:00 +0000'), 'https://www.essai.test/feed').domaine, 'essai.test'); assert.match(a.exemples[0], /^2026-11-27 · Un article de vendredi$/);
  assert.equal(apercu('<html>page d erreur</html>', 'https://www.essai.test/feed').titres, 0);
  const pas = flux.split(/\n      - /).slice(1).filter(p => /actus\.cjs|tests\/|git push/.test(p));
  assert.equal(pas.length, 4);
  const essais = pas.filter(p => /if: \$\{\{ github\.event_name == 'pull_request' \|\| inputs\.essai != '' \}\}/.test(p));
  const lectures = pas.filter(p => /if: \$\{\{ github\.event_name != 'pull_request' && inputs\.essai == '' \}\}/.test(p));
  assert.equal(essais.length, 1); assert.match(essais[0], /--essai/); assert.equal(lectures.length, 3, 'chaque pas dit s\'il vaut pour un essai ou pour une lecture');
  assert.ok(lectures.some(p => /git push/.test(p)), 'un essai ne publie rien');
  // Les adresses à essayer : la ligne de commande d'abord, puis FLUX, puis la liste du dépôt (sans ses remarques).
  assert.deepEqual(aEssayer(['https://a.test/f'], 'https://b.test/f', () => 'https://c.test/f'), ['https://a.test/f']);
  assert.deepEqual(aEssayer([], ' https://b.test/f  https://b.test/g ', () => 'https://c.test/f'), ['https://b.test/f', 'https://b.test/g']);
  assert.deepEqual(aEssayer([], '', () => '# une remarque\nhttps://c.test/f   # franceinfo\n\n'), ['https://c.test/f']);
  const liste = aEssayer([], '', () => require('node:fs').readFileSync(require('node:path').join(__dirname, '..', 'outils/flux-a-essayer.txt'), 'utf8'));
  for (const u of liste) assert.equal(new URL(u).protocol, 'https:'); }
console.log('actus : lecture du flux, dates, filtres, panne, horaire et essai d\'un flux vérifiés.');
