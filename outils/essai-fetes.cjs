/* La déco de fin d'année du portail (portail/fetes.js), jouée dans Chromium : elle est là le 2 décembre et le 8 janvier,
   plus là le 9 janvier ni en novembre ; elle ne recouvre aucun bouton, n'élargit pas la page sur un téléphone ; la neige se
   coupe d'un clic, ne tombe pas pendant un cours ouvert ni sur un poste réglé pour réduire les animations.
   node outils/essai-fetes.cjs [dossier des captures]   (demande Playwright ; les dates : tests/fetes.cjs) */
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const racine = path.join(__dirname, '..'), captures = process.argv[2] || '';
const DECEMBRE = new Date(2026, 11, 2, 10), HUIT = new Date(2027, 0, 8, 10), NEUF = new Date(2027, 0, 9, 10), NOVEMBRE = new Date(2026, 10, 30, 10);

(async () => {
  const { chromium } = require('playwright');
  const types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.css': 'text/css' };
  const nav = await chromium.launch();
  try {
    /** Le portail d'un jour donné ; avec une classe, vu par un élève (faux serveur) ; sinon la page publique. */
    const ouvre = async ({ jour, classe = '', seance = null, theme = 'light', largeur = 1366, hauteur = 768, calme = false }) => {
      const page = await nav.newPage({ viewport: { width: largeur, height: hauteur }, deviceScaleFactor: captures ? 2 : 1, reducedMotion: calme ? 'reduce' : 'no-preference' });
      page.erreurs = []; page.on('pageerror', e => page.erreurs.push(e.message));
      await page.clock.install({ time: jour });
      await page.route('**/*', route => {
        const u = new URL(route.request().url());
        if (/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname) && captures) return route.continue();
        if (u.hostname !== 'root75.github.io') return route.abort();
        const f = path.join(racine, decodeURIComponent(u.pathname.replace(/^\/campin-public\//, '')).replace(/\/$/, '/index.html'));
        if (!f.startsWith(racine) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) return route.fulfill({ status: 404, body: '' });
        route.fulfill({ status: 200, contentType: types[path.extname(f)] || 'application/octet-stream', body: fs.readFileSync(f) });
      });
      await page.addInitScript(([c, s, t]) => {
        try { if (!localStorage.getItem('essai-theme')) { localStorage.setItem('portail-theme', t); localStorage.setItem('essai-theme', '1'); } } catch (e) {}
        if (!c) return;
        const rep = { portail: { email: 'essai@arcampin.be', prenom: 'Essai', classe: c, prof: false, classes: [], cours: [], seance: s, mesCours: 'https://root75.github.io/campin-public/pas-a-pas/mes-cours.html' } };
        const run = () => { const o = { withSuccessHandler(f){ o.ok = f; return o; }, withFailureHandler(){ return o; } };
          for (const n of Object.keys(rep)) o[n] = () => { const ok = o.ok; setTimeout(() => ok && ok(rep[n]), 0); }; return o; };
        window.google = { script: { get run(){ return run(); } } };
      }, [classe, seance, theme]);
      await page.goto('https://root75.github.io/campin-public/portail/?public');
      await page.clock.runFor(300);
      await page.waitForSelector('#du-jour:not([hidden])');
      return page;
    };
    const capture = async (page, nom) => { if (captures) await page.screenshot({ path: path.join(captures, nom + '.png') }); };
    /** Ce qui se trouve vraiment sous le centre d'un élément : lui-même (ou un de ses enfants), jamais la déco. */
    const atteignable = (page, sel) => page.evaluate(s => {
      const e = document.querySelector(s), r = e.getBoundingClientRect(), dessus = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      return !!dessus && (dessus === e || e.contains(dessus));
    }, sel);
    const deco = page => page.evaluate(() => ({ guirlande: !!document.querySelector('.fetes-guirlande'), sapins: !!document.querySelector('.fetes-sapins'),
      neige: !!document.querySelector('.fetes-neige') && getComputedStyle(document.querySelector('.fetes-neige')).display !== 'none',
      bouton: !!document.querySelector('#fetes-bouton') && getComputedStyle(document.querySelector('#fetes-bouton')).display !== 'none' }));

    // Le 2 décembre, page publique, en clair : tout est là, rien n'est recouvert, aucune requête hors du site.
    let page = await ouvre({ jour: DECEMBRE });
    assert.deepEqual(await deco(page), { guirlande: true, sapins: true, neige: true, bouton: true });
    for (const sel of ['#theme', '#fetes-bouton', '#se-connecter', '#porte-cours', '#porte-devoirs', '[data-lanceur-applis] button'])
      assert.ok(await atteignable(page, sel), sel + ' reste cliquable sous la déco');
    // Les sapins ne touchent pas le titre ; la guirlande reste au-dessus du bandeau.
    const boites = await page.evaluate(() => { const b = s => document.querySelector(s).getBoundingClientRect().toJSON(); return { titre: b('#bonjour'), sapins: b('.fetes-sapins'), guirlande: b('.fetes-guirlande'), bandeau: b('.bandeau') }; });
    assert.ok(boites.sapins.left >= boites.titre.right, 'les sapins sont à droite du titre, sans le toucher');
    assert.ok(boites.guirlande.bottom <= boites.bandeau.top, 'la guirlande ne descend pas sur le bandeau');
    // La neige se coupe d'un clic, et le choix tient au rechargement.
    await page.click('#fetes-bouton');
    assert.equal((await deco(page)).neige, false); assert.equal(await page.textContent('#fetes-bouton'), '❄ Remettre la neige');
    await page.reload(); await page.clock.runFor(300); await page.waitForSelector('#du-jour:not([hidden])');
    assert.equal((await deco(page)).neige, false, 'neige coupée : le choix est gardé'); assert.equal((await deco(page)).guirlande, true);
    await page.click('#fetes-bouton'); assert.equal((await deco(page)).neige, true);
    assert.deepEqual(page.erreurs, []);
    await capture(page, 'fetes-public-clair'); await page.close();

    // Un élève, en clair puis en sombre ; puis sur un téléphone : la page ne s'élargit pas.
    page = await ouvre({ jour: DECEMBRE, classe: '2B' });
    assert.deepEqual(await deco(page), { guirlande: true, sapins: true, neige: true, bouton: true });
    await capture(page, 'fetes-eleve-clair'); await page.close();
    page = await ouvre({ jour: DECEMBRE, classe: '2B', theme: 'dark' });
    assert.equal(await page.evaluate(() => document.documentElement.dataset.theme), 'dark');
    await capture(page, 'fetes-eleve-sombre'); await page.close();
    for (const theme of ['light', 'dark']) {
      page = await ouvre({ jour: DECEMBRE, classe: '2B', theme, largeur: 390, hauteur: 780 });
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'téléphone : pas de défilement horizontal');
      for (const sel of ['#theme', '#fetes-bouton', '#porte-cours', '[data-lanceur-applis] button']) assert.ok(await atteignable(page, sel), sel + ' reste cliquable sur un téléphone');
      const b = await page.evaluate(() => { const r = s => document.querySelector(s).getBoundingClientRect().toJSON(); return { titre: r('#bonjour'), sapins: r('.fetes-sapins') }; });
      assert.ok(b.sapins.left >= b.titre.right - 84 && b.sapins.right <= 390, 'téléphone : les sapins tiennent dans la page');
      await capture(page, 'fetes-telephone-' + (theme === 'dark' ? 'sombre' : 'clair')); await page.close();
    }

    // Un cours ouvert pour la classe : pas de neige ni de bouton, la guirlande reste.
    page = await ouvre({ jour: DECEMBRE, classe: '2B', seance: { titre: 'Messagerie 02', url: 'https://root75.github.io/campin-public/messagerie-2/' } });
    await page.waitForSelector('#maintenant:not([hidden])');
    assert.deepEqual(await deco(page), { guirlande: true, sapins: true, neige: false, bouton: false });
    await capture(page, 'fetes-cours-ouvert'); await page.close();

    // Un poste réglé pour réduire les animations : pas de neige, pas de bouton.
    page = await ouvre({ jour: DECEMBRE, calme: true });
    assert.deepEqual(await deco(page), { guirlande: true, sapins: true, neige: false, bouton: false }); await page.close();

    // Elle s'éteint seule : encore là le 8 janvier, plus là le 9, pas là en novembre ; la page n'en garde aucune trace.
    page = await ouvre({ jour: HUIT }); assert.equal((await deco(page)).guirlande, true); await page.close();
    for (const jour of [NEUF, NOVEMBRE]) {
      page = await ouvre({ jour });
      assert.deepEqual(await deco(page), { guirlande: false, sapins: false, neige: false, bouton: false });
      assert.equal(await page.evaluate(() => document.querySelectorAll('[class*="fetes-"],#fetes-style').length), 0);
      assert.deepEqual(page.erreurs, []); await page.close();
    }
    console.log('essai-fetes : la déco de fin d\'année tient ses promesses.');
  } finally { await nav.close(); }
})().catch(e => { console.error(e); process.exit(1); });
