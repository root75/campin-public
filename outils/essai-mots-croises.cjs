/* Mots croisés, joués dans Chromium : « Donne-moi une lettre » n'apparaît qu'après deux essais faux sur le mot, et
   chaque lettre donnée coûte une des trois étoiles (Vincent, 03/12/2026 : « quelques élèves l'utilisent trop vite »).
   Revérifier le même essai ne compte pas ; un autre mot a ses propres essais ; tout survit au rechargement.
   node outils/essai-mots-croises.cjs [dossier des captures]   (demande Playwright ; la grille : tests/mots-croises.cjs) */
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const racine = path.join(__dirname, '..'), captures = process.argv[2] || '';
const grilles = JSON.parse(fs.readFileSync(path.join(racine, 'mots-croises/grilles.json'), 'utf8')).grilles;
const ID = 'messagerie-2' in grilles ? 'messagerie-2' : Object.keys(grilles)[0];

(async () => {
  const { chromium } = require('playwright');
  const types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png' };
  const nav = await chromium.launch();
  try {
    const page = await nav.newPage({ viewport: { width: 1200, height: 900 }, deviceScaleFactor: captures ? 2 : 1 });
    const erreurs = []; page.on('pageerror', e => erreurs.push(e.message));
    await page.route('**/*', route => {
      const u = new URL(route.request().url());
      if (u.hostname !== 'root75.github.io') return route.abort();
      const f = path.join(racine, decodeURIComponent(u.pathname.replace(/^\/campin-public\//, '')).replace(/\/$/, '/index.html'));
      if (!f.startsWith(racine) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) return route.fulfill({ status: 404, body: '' });
      route.fulfill({ status: 200, contentType: types[path.extname(f)] || 'application/octet-stream', body: fs.readFileSync(f) });
    });
    const url = 'https://root75.github.io/campin-public/mots-croises/?cours=' + ID;
    await page.goto(url); await page.waitForSelector('.mc-grille input');
    const lettre = page.locator('[data-mc="lettre"]'), etoiles = () => page.locator('[data-mc="etoiles"] .mc-etoiles-nombre').getAttribute('aria-label');
    const motsAttendus = await page.evaluate(id => fetch('../mots-croises/grilles.json').then(r => r.json()).then(d => GrilleMotsCroises.construit(d.grilles[id].mots, id).mots.map(m => m.mot)), ID);
    // Un essai faux : la première et la dernière lettre décalées (une lettre donnée ne suffit pas à le finir).
    const faux = (mot, k) => [...mot].map((x, i) => i === 0 || i === mot.length - 1 ? String.fromCharCode(65 + (x.charCodeAt(0) - 65 + k) % 26) : x).join('');
    /** Les cases du mot en cours (surlignées), par leur rang dans la grille. */
    const casesDu = () => page.evaluate(() => [...document.querySelectorAll('.mc-case')].map((c, i) => c.classList.contains('mc-du-mot') ? i : -1).filter(i => i >= 0));
    assert.equal(await lettre.isHidden(), true, 'au départ, pas de « Donne-moi une lettre »');
    assert.equal(await etoiles(), '3 étoiles sur 3');
    await page.locator('.mc-indices button').first().click();
    // Le premier indice horizontal : son mot, d'après les cases surlignées et la liste calculée par grille.js.
    const longueur = await page.locator('.mc-case.mc-du-mot').count();
    const attendu = motsAttendus.find(m => m.length === longueur);
    const remplis = async mot => { const idx = await casesDu(); for (let i = 0; i < idx.length; i++) await page.locator('.mc-case').nth(idx[i]).locator('input').fill(mot[i]); await page.locator('[data-mc="verifier"]').click(); };
    await remplis(faux(attendu, 1));
    assert.equal(await lettre.isHidden(), true, 'un essai faux : toujours pas de bouton');
    await page.locator('[data-mc="verifier"]').click();
    assert.equal(await lettre.isHidden(), true, 'revérifier le même essai ne compte pas');
    await page.locator('.mc-case.mc-du-mot input').first().fill(attendu[0]);   // une case à moitié vide ne compte pas
    await page.locator('.mc-case.mc-du-mot input').last().fill('');
    await page.locator('[data-mc="verifier"]').click();
    assert.equal(await lettre.isHidden(), true, 'un mot incomplet n’est pas un essai');
    await page.locator('.mc-indices button').first().click();
    await remplis(faux(attendu, 2));
    assert.equal(await lettre.isVisible(), true, 'deux essais faux : le bouton apparaît');
    if (captures) { fs.mkdirSync(captures, { recursive: true }); await page.locator('.mc-cote').screenshot({ path: path.join(captures, 'mots-croises-lettre.png') }); }
    await lettre.click();
    assert.equal(await etoiles(), '2 étoiles sur 3', 'une lettre donnée coûte une étoile');
    assert.equal(await page.locator('.mc-case.mc-du-mot.mc-donnee').count(), 1, 'la lettre est donnée dans le mot en cours');
    // Un autre mot a ses propres essais.
    await page.locator('.mc-indices button').nth(1).click();
    assert.equal(await lettre.isHidden(), true, 'un autre mot : pas de bouton tant qu’il n’a pas été essayé deux fois');
    // Rechargé : les étoiles et les essais restent.
    await page.reload(); await page.waitForSelector('.mc-grille input');
    assert.equal(await etoiles(), '2 étoiles sur 3', 'les étoiles survivent au rechargement');
    await page.locator('.mc-indices button').first().click();
    assert.equal(await lettre.isVisible(), true, 'les essais du premier mot aussi');
    for (let k = 0; k < 4; k++) if (await lettre.isVisible()) await lettre.click();
    assert.match(await etoiles(), /^[0-9] étoile/, 'les étoiles ne descendent pas sous zéro');
    assert.ok(Number((await etoiles()).split(' ')[0]) >= 0);
    await page.locator('[data-mc="recommencer"]').click();
    assert.equal(await etoiles(), '3 étoiles sur 3', 'Recommencer rend les étoiles'); assert.equal(await lettre.isHidden(), true, 'et efface les essais');
    if (captures) await page.locator('.mc-coince').screenshot({ path: path.join(captures, 'mots-croises-coince.png') });
    assert.deepEqual(erreurs, []);
    console.log('essai-mots-croises : ok (' + ID + ' : bouton après deux essais faux sur le mot, une étoile par lettre, rechargement, Recommencer)');
  } finally { await nav.close(); }
})().catch(e => { console.error(e); process.exit(1); });
