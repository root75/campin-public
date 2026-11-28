/* Quelques nouvelles pour « Mon portail » : lit le flux RSS d'un journal pour les jeunes et écrit portail/actus.json.
   Lancé la veille au soir de chaque jour d'école par .github/workflows/actus.yml ; chaque titre porte sa date de parution,
   le fichier va du plus récent au plus ancien, et la page montre le plus récent d'abord (« Une autre » remonte le temps).
   Aucune dépendance. Un flux en panne garde ses titres de la veille ; le fichier n'est jamais vidé.
   node outils/actus.cjs            écrit portail/actus.json
   Ajouter une source = une ligne dans SOURCES (son flux RSS, et le domaine où ses liens ont le droit de mener) ;
   en retirer une retire aussi ses titres du fichier au passage suivant.
   1jour1actu a été retiré le 29/11/2026 (Vincent : « Garder Le JDE seul ») : son site répond 403 à tout lecteur de flux
   qui dit qui il est, et on ne se déguise pas en navigateur pour passer. */
const fs = require('node:fs'), path = require('node:path');
const SOURCES = [
  { nom: 'Le JDE', flux: 'https://www.lejde.be/feed/', domaine: 'www.lejde.be', sauf: /\/jeux\// }
];
const PAR_SOURCE = 8;
const SORTIE = path.join(__dirname, '..', 'portail', 'actus.json');

const ENTITES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', rsquo: '’', lsquo: '‘', laquo: '«', raquo: '»', hellip: '…', ndash: '–', mdash: '—' };
function texte(s) {
  return String(s || '').replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').replace(/<[^>]*>/g, '')
    .replace(/&#(\d+);/g, (m, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (m, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&([a-z]+);/gi, (m, n) => ENTITES[n.toLowerCase()] ?? m)
    .replace(/\s+/g, ' ').trim();
}
/** Les titres d'un flux RSS : [{ titre, lien, source }], liens https du domaine de la source uniquement. */
function lire(xml, source) {
  const vus = new Set(), sortie = [];
  for (const item of String(xml).match(/<item\b[\s\S]*?<\/item>/gi) || []) {
    const titre = texte((item.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i) || [])[1]);
    let lien = texte((item.match(/<link\b[^>]*>([\s\S]*?)<\/link>/i) || [])[1]);
    if (!lien) lien = (item.replace(/<title\b[\s\S]*?<\/title>/i, '').match(/https:\/\/[^\s<>"']+/) || [''])[0];
    let adresse; try { adresse = new URL(lien); } catch (e) { continue; }
    if (adresse.protocol !== 'https:' || adresse.hostname !== source.domaine) continue;
    if (source.sauf && source.sauf.test(adresse.pathname)) continue;
    if (titre.length < 8 || titre.length > 160 || vus.has(adresse.href)) continue;
    vus.add(adresse.href);
    // La date de parution (pubDate), au jour près : la page montre d'abord le titre le plus récent.
    const paru = new Date(texte((item.match(/<pubDate\b[^>]*>([\s\S]*?)<\/pubDate>/i) || [])[1]));
    const actu = { titre, lien: adresse.href, source: source.nom };
    if (!Number.isNaN(paru.getTime())) actu.date = paru.toISOString().slice(0, 10);
    sortie.push(actu);
    if (sortie.length >= PAR_SOURCE) break;
  }
  return sortie;
}
/** Garde les titres de la veille pour une source dont le flux n'a rien donné ; ceux d'une source retirée de la liste s'en vont. */
function assemble(parSource, ancien, sources = SOURCES) {
  const actus = [];
  for (const s of sources) {
    const neuf = parSource[s.nom] || [];
    actus.push(...(neuf.length ? neuf : (ancien.actus || []).filter(a => a.source === s.nom)));
  }
  return parDate(actus);
}
/** Du plus récent au plus ancien ; à date égale (ou sans date), l'ordre des flux est gardé. Un titre sans date va à la fin. */
function parDate(actus) {
  return actus.map((a, i) => [a, i]).sort((x, y) => String(y[0].date || '').localeCompare(String(x[0].date || '')) || x[1] - y[1]).map(x => x[0]);
}
async function principal() {
  let ancien = {}; try { ancien = JSON.parse(fs.readFileSync(SORTIE, 'utf8')); } catch (e) {}
  const parSource = {};
  for (const s of SOURCES) {
    try {
      // Le lecteur dit qui il est et d'où il vient, comme un lecteur de flux : jamais déguisé en navigateur.
      const r = await fetch(s.flux, { headers: { 'user-agent': 'CampinPortail/1.0 (+https://root75.github.io/campin-public/portail/ ; lecteur de flux RSS, une lecture par jour)',
        accept: 'application/rss+xml, application/xml;q=0.9, text/xml;q=0.8, */*;q=0.5' }, signal: AbortSignal.timeout(20000) });
      if (!r.ok) throw Error('HTTP ' + r.status);
      parSource[s.nom] = lire(await r.text(), s);
      console.log(s.nom + ' : ' + parSource[s.nom].length + ' titres');
    } catch (e) { console.log(s.nom + ' : flux illisible (' + e.message + '), titres de la veille gardés'); }
  }
  const actus = assemble(parSource, ancien);
  if (!actus.length) { console.log('Aucun titre : fichier laissé tel quel.'); return; }
  if (JSON.stringify(actus) === JSON.stringify(ancien.actus)) { console.log('Rien de neuf.'); return; }
  fs.writeFileSync(SORTIE, JSON.stringify({ maj: new Date().toISOString().slice(0, 10), actus }, null, 1) + '\n');
  console.log(actus.length + ' titres écrits.');
}
module.exports = { lire, assemble, parDate, texte, SOURCES };
if (require.main === module) principal();
