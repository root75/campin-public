/* Le coin des enseignants : une page statique et publique. Elle ne parle à aucun serveur, ne porte aucune adresse de
   personne, et tout son contenu vient de liens.json (une ligne = un lien). */
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const dossier = path.join(__dirname, '..', 'enseignants');
const html = fs.readFileSync(path.join(dossier, 'index.html'), 'utf8');
const js = fs.readFileSync(path.join(dossier, 'enseignants.js'), 'utf8');
const brut = fs.readFileSync(path.join(dossier, 'liens.json'), 'utf8');
const donnees = JSON.parse(brut);

// Publique mais pas une vitrine : hors des moteurs de recherche, sans serveur, sans adresse de personne.
assert.match(html, /<meta name="robots" content="noindex,nofollow">/);
for (const [nom, texte] of [['index.html', html], ['enseignants.js', js], ['liens.json', brut]]) {
  assert.doesNotMatch(texte, /script\.google\.com/, `${nom} n'appelle pas le serveur des cours`);
  assert.doesNotMatch(texte, /[a-z0-9._-]+@[a-z0-9-]+\.[a-z]{2,}/i, `${nom} ne porte aucune adresse de courrier`);
}
assert.doesNotMatch(js, /innerHTML|insertAdjacentHTML|document\.write/, 'le contenu de liens.json est écrit par textContent');
assert.match(html, /<script src="enseignants\.js"><\/script>/);
// Le menu gaufre des applis, comme sur le portail des élèves (Vincent, 06/12/2026).
assert.match(html, /<div data-lanceur-applis data-premier="portail-eleve"><\/div>/, "« Portail élève » à la place de « Mes cours »");
assert.match(html, /<script src="https:\/\/root75\.github\.io\/campin-public\/assets\/lanceur\.js"><\/script>/);
assert.match(html, /id="panne" hidden>[\s\S]*arcampin\.be\/secondaire/, 'sans liens.json, la page renvoie au site de l\'école');

// Les trois blocs décidés le 28/11/2026, et « Au tableau (TBI) » demandé par Vincent le 02/12/2026 (les outils didactiques
// regroupés pour le tableau interactif : « beaucoup de classes ont un TBI »), dans cet ordre.
// Un bloc à contenu réservé n'a pas sa place sur une page publique.
assert.deepEqual(donnees.blocs.map(b => b.titre), ['Mes outils', 'Au tableau (TBI)', 'Documents de référence', 'Vie de l\'école']);
const vus = new Set();
let total = 0;
for (const b of donnees.blocs) {
  assert.ok(b.liens.length >= 1, `${b.titre} a au moins un lien`);
  for (const l of b.liens) {
    total++;
    assert.ok(l.nom && l.nom.length <= 34, `${l.nom} : un nom court`);
    assert.ok(l.quoi && l.quoi.length <= 90, `${l.nom} : une ligne qui dit à quoi il sert`);
    assert.match(l.adresse, /^https?:\/\/[^\s]+$/, `${l.nom} : une adresse http(s)`);
    assert.ok(!vus.has(l.adresse), `${l.adresse} n'apparaît qu'une fois`); vus.add(l.adresse);
    assert.ok(Boolean(l.ico) !== Boolean(l.signe), `${l.nom} : une icône ou un signe, pas les deux`);
    if (l.ico) assert.ok(fs.existsSync(path.join(__dirname, '..', 'assets', 'applis', l.ico)), `${l.ico} est dans assets/applis/`);
  }
}
// Deux des trois portes de l'ancien « Coin des enseignants » du site de l'école y sont. La troisième, l'administration
// du site (« Publier une actualité »), est retirée : « ça fait un peu bizarre » (Vincent, 02/12/2026). Un lien simple
// vers le site de l'école reste, lui, toujours là.
for (const a of ['https://v4.duplidoc.be/login', 'https://www.office.com/login?es=Click&ru=%2F'])
  assert.ok(vus.has(a), `${a} est repris`);
assert.ok(![...vus].some(a => /wp-admin/.test(a)), 'pas de bouton vers l\'administration du site de l\'école');
const site = donnees.blocs.flatMap(b => b.liens).filter(l => l.adresse === 'https://arcampin.be/secondaire/');
assert.equal(site.length, 1, 'un lien, et un seul, vers l\'accueil du site de l\'école'); assert.equal(site[0].nom, 'Site de l\'école');
// Les outils pour le tableau gardés par Vincent le 02/12/2026 : son tableau blanc, GeoGebra, les simulations PhET. Mon Espace aussi.
// L'écran de classe : Digiscreen, libre et sans compte, choisi par Vincent plutôt que Classroomscreen (02/12/2026).
// Canva, demandé par les collègues (Vincent, 06/12/2026), dans « Mes outils ».
assert.ok(donnees.blocs[0].liens.some(l => l.adresse === 'https://www.canva.com/'), 'Canva dans Mes outils');
for (const a of ['https://excalidraw.com/', 'https://ladigitale.dev/digiscreen/', 'https://www.geogebra.org/', 'https://phet.colorado.edu/fr/', 'https://monespace.fw-b.be/'])
  assert.ok(vus.has(a), `${a} est là`);
// Les enseignants rangent leurs fichiers dans OneDrive, pas dans Google Drive (Vincent, 28/11/2026).
assert.ok(vus.has('https://arcampinbe-my.sharepoint.com/'), 'OneDrive de l\'école');
assert.ok(![...vus].some(a => /drive\.google\.com/.test(a)), 'pas de Google Drive');
// Les cours partagés entre collègues vivent dans les fichiers de l'équipe Teams « Professeurs », à quatre clics de OneDrive :
// un lien direct vers le dossier General, où chaque classe a son dossier (choix de Vincent, 02/12/2026). Sans connexion à
// l'école, l'adresse renvoie à la page de connexion Microsoft : elle peut figurer sur cette page publique.
assert.ok(vus.has('https://arcampinbe.sharepoint.com/sites/professeurs/Documents%20partages/General'), 'les cours partagés par classe');
assert.ok(fs.existsSync(path.join(__dirname, '..', 'assets', 'logo-campin.png')));
console.log(`Le coin des enseignants : ${donnees.blocs.length} blocs, ${total} liens, aucun serveur, aucune adresse de personne.`);
