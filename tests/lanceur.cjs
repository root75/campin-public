/* Le lanceur d'applis : sur le portail et sur chaque cours du catalogue, « Mes cours » en premier, neuf tuiles Google, puis quatre tuiles Microsoft 365. */
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const racine = path.join(__dirname, '..');
const js = fs.readFileSync(path.join(racine, 'assets/lanceur.js'), 'utf8');
const SCRIPT = '<script defer src="https://root75.github.io/campin-public/assets/lanceur.js"></script>';
const pages = JSON.parse(fs.readFileSync(path.join(racine, 'pas-a-pas/cours.json'), 'utf8')).cours.map(c => c.chemin + 'index.html');
pages.push('pas-a-pas/modele/index.html');
for (const p of new Set(pages)) assert.ok(fs.readFileSync(path.join(racine, p), 'utf8').includes(SCRIPT), `${p} charge le lanceur`);
const applis = js.match(/const APPLIS = \[([\s\S]*?)\n\];/)[1].split('\n').filter(l => l.trim().startsWith('['));
assert.equal(applis.length, 9, 'neuf tuiles : la grille reste carrée');
assert.match(applis[0], /^\s*\["Mes cours", EXEC \+ "\?vue=portail", "https:\/\/root75\.github\.io\/campin-public\/assets\/logo-campin\.png"/);
// Sous la grille Google, la rangée Microsoft 365 du compte de l'école : quatre tuiles, icônes servies par le site.
const microsoft = js.match(/const MICROSOFT = \[([\s\S]*?)\n\];/)[1].split('\n').filter(l => l.trim().startsWith('['));
assert.deepEqual(microsoft.map(l => l.match(/\["([^"]+)"/)[1]), ['Outlook', 'OneDrive', 'Word', 'Excel']);
for (const l of microsoft) {
  const [, url, ico] = l.match(/\["[^"]+", "([^"]+)", ICO \+ "([^"]+)"\]/);
  assert.match(url, /^https:\/\/((outlook|word|excel)\.cloud\.microsoft|arcampinbe-my\.sharepoint\.com)\//, `${url} : une adresse Microsoft 365 de l'école`);
  assert.ok(fs.existsSync(path.join(racine, 'assets/applis', ico)), `${ico} est dans assets/applis/`);
}
// Sous les deux grilles, l'école : École en ligne sur une ligne entière, qui dit que l'identifiant n'est pas celui de l'école.
const ecole = js.match(/const ECOLE = \[([\s\S]*?)\n\];/)[1].split('\n').filter(l => l.trim().startsWith('['));
assert.equal(ecole.length, 1);
assert.match(ecole[0], /^\s*\["École en ligne", "http:\/\/arcampin\.ecoleenligne\.be\/", ICO \+ "ecole-en-ligne\.svg", "[^"]*autre identifiant"\]/);
assert.ok(fs.existsSync(path.join(racine, 'assets/applis/ecole-en-ligne.svg')));
// Canva pour les élèves : une petite ligne tout en bas, jamais une tuile ni une porte du portail (Vincent, 06/12/2026).
{ const autres = js.match(/const AUTRES = \[([\s\S]*?)\n\];/)[1].split('\n').filter(l => l.trim().startsWith('['));
  assert.deepEqual(autres.map(l => l.match(/\["([^"]+)"/)[1]), ['Canva']);
  assert.ok(fs.existsSync(path.join(racine, 'assets/applis/canva.svg')));
  assert.ok(!applis.some(l => /canva/i.test(l)), 'Canva n\'est pas une tuile de la grille'); }
// Le haut du portail ne répète plus le lanceur : deux portes, plus de rangée d'outils. Depuis le 02/12/2026 ce sont
// « Mes cours » et « Je révise » (Vincent) ; « Mes devoirs » est la liste juste en dessous, avec son lien vers Classroom.
{ const html = fs.readFileSync(path.join(racine, 'portail/index.html'), 'utf8'), haut = html.slice(html.indexOf('<nav class="portes"'), html.indexOf('id="annonces"'));
  assert.deepEqual([...haut.matchAll(/<a class="porte" id="([^"]+)"/g)].map(m => m[1]), ['porte-cours', 'porte-revise']);
  assert.match(html, /<h2 id="devoirs-titre">Mes devoirs rendus et mes points <a class="titre-lien" id="porte-devoirs" target="_top" href="https:\/\/classroom\.google\.com\/">/, 'le lien vers Classroom est dans le titre de la liste des devoirs');
  assert.doesNotMatch(haut, /Drive|Docs|Outlook|ecoleenligne/);
  assert.doesNotMatch(html, /canva/i, 'pas de Canva sur la page du portail élève'); }
// Sur une page de cours sous cadenas, seulement les applis que pas-a-pas/sites.json permet (07/12/2026 : pas d'Outlook en Python 03).
assert.match(js, /pas-a-pas\/sites\.json/); assert.match(js, /pas-a-pas\/cours\.json/);
{ const sites = JSON.parse(fs.readFileSync(path.join(__dirname, '../pas-a-pas/sites.json'), 'utf8'));
  assert.ok(!sites.cours['python-3'].some(d => /outlook|microsoft|office/.test(d)), 'Python 03 ne permet pas Outlook'); }
assert.match(js, /target="_blank" rel="noopener"/, "les applis du menu s'ouvrent dans un nouvel onglet : le cours reste en onglet 1 (Vincent, 07/12/2026)");
console.log(`Lanceur d'applis : ${new Set(pages).size} cours et le portail, « Mes cours » en premier, neuf tuiles Google, quatre Microsoft 365 et École en ligne.`);
