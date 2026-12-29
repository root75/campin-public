/* Les décos de saison (portail/saisons.js) et la couleur au choix (portail/couleur.js), jouées dans Chromium.
   - Chaque saison est là à ses dates, avec sa guirlande et son dessin ; rien hors saison ; rien n'est recouvert ; la page
     ne s'élargit pas sur un téléphone ; ce qui tombe se coupe d'un clic, ne tombe pas pendant un cours ouvert ni sur un
     poste réglé pour réduire les animations.
   - « Le coin des enseignants » a la guirlande et le dessin, jamais rien qui tombe.
   - « 🎨 Couleur » ouvre six pastilles ; la couleur choisie change les boutons, tient au rechargement, en clair et en sombre.
   - « Plus tard cette année » montre les lignes de l'année de l'élève, et rien sur la page publique.
   node outils/essai-saisons.cjs [dossier des captures]   (demande Playwright ; les dates et les contrastes : tests/) */
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const racine = path.join(__dirname, '..'), captures = process.argv[2] || '';
const JOURS = { fetes: new Date(2026, 11, 2, 10), nouvelan: new Date(2027, 0, 4, 10), carnaval: new Date(2027, 1, 9, 10), printemps: new Date(2027, 3, 12, 10), vacances: new Date(2027, 5, 21, 10), halloween: new Date(2027, 9, 25, 10) };
const HORS = [new Date(2027, 1, 1, 10), new Date(2026, 10, 30, 10), new Date(2027, 4, 17, 10), new Date(2027, 8, 6, 10)];
const PORTAIL = 'https://root75.github.io/campin-public/portail/?public', COIN = 'https://root75.github.io/campin-public/enseignants/';

(async () => {
  const { chromium } = require('playwright');
  const types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.css': 'text/css' };
  const nav = await chromium.launch();
  try {
    /** Une page d'un jour donné ; avec une classe, le portail vu par un élève (faux serveur) ; sinon la page publique. */
    const ouvre = async ({ jour, adresse = PORTAIL, classe = '', seance = null, theme = 'light', largeur = 1366, hauteur = 768, calme = false }) => {
      const page = await nav.newPage({ viewport: { width: largeur, height: hauteur }, deviceScaleFactor: captures ? 2 : 1, reducedMotion: calme ? 'reduce' : 'no-preference', colorScheme: theme });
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
      await page.goto(adresse);
      await page.clock.runFor(300);
      await page.waitForSelector(adresse === PORTAIL ? '#du-jour:not([hidden])' : '#blocs > *', { state: 'attached' });
      return page;
    };
    const recharge = async page => { await page.reload(); await page.clock.runFor(300); await page.waitForSelector('#du-jour:not([hidden])', { state: 'attached' }); };
    const capture = async (page, nom, clip) => { if (captures) await page.screenshot({ path: path.join(captures, nom + '.png'), ...(clip ? { clip } : {}) }); };
    /** Ce qui se trouve vraiment sous le centre d'un élément : lui-même (ou un de ses enfants), jamais la déco. */
    const atteignable = (page, sel) => page.evaluate(s => {
      const e = document.querySelector(s), r = e.getBoundingClientRect(), dessus = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      return !!dessus && (dessus === e || e.contains(dessus));
    }, sel);
    const deco = page => page.evaluate(() => { const vu = s => { const e = document.querySelector(s); return !!e && getComputedStyle(e).display !== 'none'; };
      return { saison: document.documentElement.dataset.saison || '', guirlande: vu('.deco-guirlande'), scene: vu('.deco-scene'), chute: vu('.deco-chute'), bouton: vu('#deco-bouton') }; });
    const boites = page => page.evaluate(() => { const b = s => document.querySelector(s).getBoundingClientRect().toJSON();
      return { titre: b('.page h1'), scene: b('.deco-scene'), guirlande: b('.deco-guirlande'), bandeau: b('.bandeau'), dessin: document.querySelector('.deco-scene').childElementCount, accroches: document.querySelector('#deco-feston').childElementCount }; });

    // ----- Chaque saison, sur le portail d'un élève : sa guirlande, son dessin, rien de recouvert. -----
    for (const [id, jour] of Object.entries(JOURS)) {
      // Plus rien ne tombe sur le portail (25/12/2026) ; en janvier, sa mise en page d'hiver garde le repère « hiver ».
      const page = await ouvre({ jour, classe: '2B' });
      assert.deepEqual(await deco(page), { saison: id === 'nouvelan' ? 'hiver' : id, guirlande: true, scene: true, chute: false, bouton: false }, id);
      if (id === 'nouvelan') assert.deepEqual(await page.evaluate(() => Array.from(document.querySelectorAll('.deco-scene text'), t => t.textContent)), ['Bonne année', '2027']);
      const b = await boites(page);
      assert.ok(b.scene.left >= b.titre.right, id + ' : le dessin est à droite du titre, sans le toucher');
      assert.ok(b.guirlande.bottom <= b.bandeau.top, id + ' : la guirlande ne descend pas sur le bandeau');
      assert.ok(b.dessin >= 5 && b.accroches >= 5, id + ' : la guirlande et le dessin sont tracés');
      for (const sel of ['#theme', '#couleur-bouton', '#porte-cours', '#porte-revise', '[data-lanceur-applis] button']) assert.ok(await atteignable(page, sel), `${id} : ${sel} reste cliquable`);
      assert.deepEqual(page.erreurs, [], id);
      await capture(page, 'saison-' + id, { x: 0, y: 0, width: 1366, height: 330 });
      if (id === 'fetes') await capture(page, 'fetes-eleve-clair');
      await page.close();
      // La même, en sombre et sur un téléphone : la page ne s'élargit pas.
      const tel = await ouvre({ jour, classe: '2B', theme: 'dark', largeur: 390, hauteur: 780 });
      assert.ok(await tel.evaluate(() => document.documentElement.scrollWidth <= innerWidth), id + ' : téléphone, pas de défilement horizontal');
      const t = await boites(tel); assert.ok(t.scene.right <= 390 && t.scene.left >= t.titre.right - 84, id + ' : téléphone, le dessin tient dans la page');
      await capture(tel, 'saison-' + id + '-telephone-sombre', { x: 0, y: 0, width: 390, height: 420 }); await tel.close();
    }

    // ----- Hors saison : la page ne garde aucune trace des décos (la couleur, elle, reste proposée). -----
    for (const jour of HORS) {
      const page = await ouvre({ jour });
      assert.deepEqual(await deco(page), { saison: '', guirlande: false, scene: false, chute: false, bouton: false }, jour.toDateString());
      assert.equal(await page.evaluate(() => document.querySelectorAll('[class*="deco-"],#deco-style').length), 0);
      assert.deepEqual(page.erreurs, []); await page.close();
    }

    // ----- Janvier après « Bonne année » : la mise en page d'hiver du portail reste, sans guirlande ni dessin. -----
    let page = await ouvre({ jour: new Date(2027, 0, 20, 10) });
    assert.deepEqual(await deco(page), { saison: 'hiver', guirlande: false, scene: false, chute: false, bouton: false });
    assert.deepEqual(page.erreurs, []); await page.close();

    // ----- Rien ne tombe sur le portail : ni page publique, ni cours ouvert, ni animations réduites. -----
    page = await ouvre({ jour: JOURS.fetes });
    assert.deepEqual(await deco(page), { saison: 'fetes', guirlande: true, scene: true, chute: false, bouton: false }); await page.close();
    page = await ouvre({ jour: JOURS.fetes, classe: '2B', seance: { titre: 'Messagerie 02', url: 'https://root75.github.io/campin-public/messagerie-2/' } });
    await page.waitForSelector('#maintenant:not([hidden])');
    assert.deepEqual(await deco(page), { saison: 'fetes', guirlande: true, scene: true, chute: false, bouton: false }); await page.close();
    page = await ouvre({ jour: JOURS.carnaval, calme: true });
    assert.deepEqual(await deco(page), { saison: 'carnaval', guirlande: true, scene: true, chute: false, bouton: false }); await page.close();

    // ----- Le coin des enseignants : la guirlande et le dessin, jamais rien qui tombe ; en clair et en sombre. -----
    for (const theme of ['light', 'dark']) {
      page = await ouvre({ jour: JOURS.fetes, adresse: COIN, theme });
      assert.deepEqual(await deco(page), { saison: 'fetes', guirlande: true, scene: true, chute: false, bouton: false }, 'coin des enseignants');
      const b = await boites(page);
      assert.ok(b.scene.left >= b.titre.right && b.guirlande.bottom <= b.bandeau.top, 'coin des enseignants : rien n\'est recouvert');
      assert.ok(await atteignable(page, '#blocs a'), 'coin des enseignants : les liens restent cliquables');
      // En sombre, les couleurs de la déco suivent le réglage de l'ordinateur (la page n'a pas de thème écrit).
      assert.equal(await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--deco-flocon').trim()), theme === 'dark' ? '#ffffff' : '#8ea6cf');
      assert.deepEqual(page.erreurs, []);
      await capture(page, 'coin-fetes-' + (theme === 'dark' ? 'sombre' : 'clair'), { x: 0, y: 0, width: 1366, height: 420 }); await page.close();
    }
    page = await ouvre({ jour: JOURS.fetes, adresse: COIN, largeur: 390, hauteur: 780 });
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'coin des enseignants : téléphone, pas de défilement horizontal'); await page.close();

    // ----- La couleur au choix : six pastilles, le choix colore les boutons, tient au rechargement, en clair et en sombre. -----
    const accent = p => p.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--accent').trim());
    const fondBouton = p => p.evaluate(() => getComputedStyle(document.querySelector('#se-connecter, #porte-revise')).backgroundColor);
    page = await ouvre({ jour: HORS[2] });
    assert.equal(await page.isVisible('#couleurs'), false, 'les pastilles sont repliées');
    assert.equal(await accent(page), '#1f4e79');
    await page.click('#couleur-bouton');
    assert.equal(await page.locator('#couleurs .couleur-choix').count(), 6);
    assert.equal(await page.getAttribute('.couleur-choix[data-c=ecole]', 'aria-pressed'), 'true');
    for (const c of await page.locator('.couleur-choix').all()) assert.ok((await c.getAttribute('aria-label')).length >= 4, 'chaque pastille a son nom');
    await page.click('.couleur-choix[data-c=vert]');
    assert.equal(await accent(page), '#17694c'); assert.equal(await fondBouton(page), 'rgb(23, 105, 76)');
    assert.equal(await page.getAttribute('.couleur-choix[data-c=vert]', 'aria-pressed'), 'true');
    // La couleur se voit dès le haut de la page, sans défiler : le titre, « Mon portail » et les ronds des deux portes.
    const haute = p => p.evaluate(() => { const c = (s, q = 'color') => getComputedStyle(document.querySelector(s))[q];
      return [c('.page h1'), c('.marque b'), c('.porte .rond', 'backgroundColor'), c('.porte .rond svg', 'stroke')]; });
    assert.deepEqual(await haute(page), ['rgb(23, 105, 76)', 'rgb(23, 105, 76)', 'rgb(23, 105, 76)', 'rgb(255, 255, 255)'], 'la couleur choisie se voit en haut de la page');
    await capture(page, 'couleur-vert-clair', { x: 0, y: 0, width: 1366, height: 330 });
    await recharge(page);
    assert.equal(await accent(page), '#17694c', 'la couleur choisie tient au rechargement');
    await page.click('#theme'); assert.equal(await accent(page), '#6fdc9f', 'en sombre, la version sombre de la même couleur');
    // Les pastilles s'ouvrent par-dessus la page : le bandeau ne bouge pas ; un clic ailleurs ou Esc les referme.
    const haut = () => page.evaluate(() => document.querySelector('.bandeau').getBoundingClientRect().height);
    const avant = await haut(); await page.click('#couleur-bouton'); assert.equal(await haut(), avant, 'pastilles ouvertes : le bandeau garde sa hauteur');
    await page.keyboard.press('Escape'); assert.equal(await page.isVisible('#couleurs'), false, 'Esc referme les pastilles');
    await page.click('#couleur-bouton'); await page.click('h1'); assert.equal(await page.isVisible('#couleurs'), false, 'un clic ailleurs referme les pastilles');
    await page.click('#couleur-bouton'); await page.click('.couleur-choix[data-c=ecole]');
    assert.equal(await accent(page), '#ffbe2e', 'retour aux couleurs de l\'école'); assert.equal(await page.evaluate(() => 'couleur' in document.documentElement.dataset), false);
    assert.deepEqual((await haute(page)).slice(0, 3), ['rgb(241, 245, 252)', 'rgb(241, 245, 252)', 'rgb(21, 36, 69)'], 'les couleurs de l\'école : le haut de la page redevient celui d\'origine');
    assert.deepEqual(page.erreurs, []); await page.close();
    // Sur un téléphone, pastilles ouvertes, en pleine saison : rien ne déborde, tout reste cliquable.
    page = await ouvre({ jour: JOURS.fetes, classe: '2B', largeur: 390, hauteur: 780 });
    await page.click('#couleur-bouton'); await page.click('.couleur-choix[data-c=framboise]');
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'téléphone, pastilles ouvertes : pas de défilement horizontal');
    for (const sel of ['#theme', '#couleur-bouton', '.couleur-choix[data-c=orange]', '[data-lanceur-applis] button']) assert.ok(await atteignable(page, sel), 'téléphone : ' + sel + ' reste cliquable');
    await capture(page, 'couleur-framboise-telephone', { x: 0, y: 0, width: 390, height: 780 }); await page.close();
    if (captures) for (const [c, theme] of [['violet', 'light'], ['turquoise', 'dark'], ['orange', 'light'], ['framboise', 'dark']]) {
      page = await ouvre({ jour: JOURS.fetes, classe: '2B', theme });
      await page.click('#couleur-bouton'); await page.click(`.couleur-choix[data-c=${c}]`);
      await capture(page, `couleur-${c}-${theme === 'dark' ? 'sombre' : 'clair'}`, { x: 0, y: 0, width: 1366, height: 460 }); await page.close();
    }
    // ----- « Plus tard cette année » : quelques lignes pour la classe de l'élève ; rien sur la page publique. -----
    const annee = JSON.parse(fs.readFileSync(path.join(racine, 'portail/annee.json'), 'utf8')).annees;
    for (const classe of ['1B', '2F', '3F']) {
      page = await ouvre({ jour: JOURS.fetes, classe });
      await page.waitForSelector('#cette-annee:not([hidden])');
      assert.deepEqual(await page.locator('#cette-annee-liste li span:last-child').allTextContents(), annee[classe[0]].map(x => x.quoi), classe);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      if (captures) await page.locator('#cette-annee').screenshot({ path: path.join(captures, 'plus-tard-' + classe + '.png') });
      assert.deepEqual(page.erreurs, []); await page.close();
    }
    page = await ouvre({ jour: JOURS.fetes });
    assert.equal(await page.isVisible('#cette-annee'), false, 'page publique : pas de « Plus tard cette année »'); await page.close();
    console.log('essai-saisons : six décos de saison, le coin des enseignants, la couleur au choix et « Plus tard cette année » tiennent leurs promesses.');
  } finally { await nav.close(); }
})().catch(e => { console.error(e); process.exit(1); });
