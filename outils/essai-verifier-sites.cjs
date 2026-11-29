/* « Je m'occupe : quels sites s'ouvrent ici ? » (je-m-occupe/verifier/), jouée dans Chromium : la page lit la liste des
   sites dans « Je m'occupe », essaie d'atteindre chacun et dit lesquels répondent sur le poste. Ici le « poste » est
   imité : deux sites refusés (comme par un filtre), un qui ne répond jamais, les autres ouverts.
   « s'ouvre » est sûr ; un essai manqué est seulement « à ouvrir à la main » (mesuré le 29/11/2026 : Edclub et Pixilart
   répondent mais interdisent qu'une autre page lise leur réponse, et le navigateur ne distingue pas ce cas d'un site fermé).
   node outils/essai-verifier-sites.cjs [dossier des captures]   (demande Playwright) */
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const racine = path.join(__dirname, '..'), captures = process.argv[2] || '';
const cartes = [...fs.readFileSync(path.join(racine, 'je-m-occupe/index.html'), 'utf8').matchAll(/class="carte" href="([^"]+)"/g)].map(m => m[1]);
const REFUSES = ['play2048.co', 'www.pixilart.com'], MUET = 'openguessr.com';

(async () => {
  const { chromium } = require('playwright');
  const nav = await chromium.launch();
  try {
    const page = await nav.newPage({ viewport: { width: 900, height: 1000 }, deviceScaleFactor: captures ? 2 : 1 });
    const erreurs = [], demandes = []; page.on('pageerror', e => erreurs.push(e.message));
    await page.clock.install({ time: new Date(2026, 10, 30, 8, 30) });
    await page.route('**/*', route => {
      const u = new URL(route.request().url());
      if (u.hostname === 'root75.github.io') {
        const f = path.join(racine, decodeURIComponent(u.pathname.replace(/^\/campin-public\//, '')).replace(/\/$/, '/index.html'));
        if (!f.startsWith(racine) || !fs.existsSync(f)) return route.fulfill({ status: 404, body: '' });
        return route.fulfill({ status: 200, contentType: 'text/html', body: fs.readFileSync(f) });
      }
      demandes.push(u.href);
      if (REFUSES.includes(u.hostname)) return route.abort('namenotresolved');   // ce que donne un filtre DNS
      if (u.hostname === MUET) return;                                            // jamais de réponse
      route.fulfill({ status: 200, contentType: 'text/html', body: '<p>ouvert</p>' });
    });
    await page.goto('https://root75.github.io/campin-public/je-m-occupe/verifier/');
    assert.equal(await page.locator('#copier').isHidden(), true, 'rien à copier avant l\'essai');
    await page.click('#essayer');
    await page.waitForFunction(n => document.querySelectorAll('#resultats li .etat:not(.attente)').length >= n - 1, cartes.length);
    await page.clock.runFor(10500);   // le site muet est abandonné après dix secondes
    await page.waitForFunction(() => !document.getElementById('copier').hidden);

    // Chaque carte de « Je m'occupe » a sa ligne, dans l'ordre de la page ; rien n'est recopié dans l'outil.
    assert.equal(await page.locator('#resultats li').count(), cartes.length);
    assert.deepEqual(await page.locator('#resultats li a').evaluateAll(l => l.map(a => a.getAttribute('href'))), cartes);
    // Une adresse http est essayée en https (une page https ne peut pas appeler du http) ; aucune demande en http.
    assert.ok(cartes.some(c => c.startsWith('http://')), 'la page garde au moins une carte en http : le cas est couvert');
    assert.ok(demandes.every(d => d.startsWith('https://')), 'tous les essais partent en https');
    assert.equal(demandes.length, cartes.length, 'un essai par site, pas plus');
    const etat = nom => page.locator('#resultats li', { hasText: nom }).locator('.etat').textContent();
    assert.match(await etat('2048'), /^❔ à ouvrir à la main$/); assert.match(await etat('Pixilart'), /^❔ à ouvrir à la main$/);
    assert.match(await etat('OpenGuessr'), /pas de réponse/); assert.match(await etat('Le JDE'), /s'ouvre$/);
    assert.match(await page.locator('#bilan').textContent(), new RegExp('^' + (cartes.length - 3) + ' sites sur ' + cartes.length + " s'ouvrent sur ce poste\\. 3 à ouvrir à la main\\.$"));
    assert.doesNotMatch(await page.locator('main').textContent(), /ne s'ouvre pas|bloqué/, 'la page n\'affirme jamais qu\'un site est fermé : elle ne peut pas le savoir');
    // Le texte à coller : les sites fermés d'abord, les étoiles gardées.
    const texte = await page.evaluate(() => { const l = [...document.querySelectorAll('#resultats li')].map(li => { const a = li.querySelector('a').textContent, e = li.querySelector('.etat').textContent;
      return { nom: a.replace(/^⭐\s*/, ''), etoile: /^⭐/.test(a), etat: /pas de réponse/.test(e) ? 'lent' : /à ouvrir à la main/.test(e) ? 'non' : 'ok' }; }); return VerifierEssai.rapport(l, '30/11/2026 08:30'); });
    const lignes = texte.split('\n');
    assert.equal(lignes.length, 5); assert.match(lignes[1], /^❔ à ouvrir à la main \(2\) : .*2048/); assert.match(lignes[2], /^⏳ .*\(1\) : OpenGuessr$/); assert.match(lignes[3], /⭐ 1jour1actu/); assert.match(lignes[4], /Seul un clic le dit/);
    assert.equal(await page.evaluate(() => VerifierEssai.adresse('http://www.exemple.test/a')), 'https://www.exemple.test/a');
    assert.deepEqual(erreurs, []);
    if (captures) { fs.mkdirSync(captures, { recursive: true }); await page.screenshot({ path: path.join(captures, 'je-m-occupe-verifier.png'), fullPage: false }); }
    console.log('Vérifier les sites de « Je m\'occupe » : ' + cartes.length + ' sites essayés, 2 refusés et 1 muet rangés « à ouvrir à la main », résultat prêt à coller.');
  } finally { await nav.close(); }
})().catch(e => { console.error(e); process.exit(1); });
