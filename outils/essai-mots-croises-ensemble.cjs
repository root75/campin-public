/* Les mots croisés ensemble (Vincent, 07/12/2026), joués dans Chromium.
   Le poste : la grille arrive par moment() (m.mc), se monte par-dessus la fiche ; le premier mot trouvé part tout de
   suite au serveur (motsTrouves), le suivant attend le paquet de 30 s ; la grille refermée disparaît.
   Le tableau : MotsCroisesEnsemble.ouvre montre la grille de la classe, les lettres des mots trouvés et « Prénom a
   trouvé MOT ». node outils/essai-mots-croises-ensemble.cjs   (demande Playwright) */
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const racine = path.join(__dirname, '..');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css' };
const grilles = JSON.parse(fs.readFileSync(path.join(racine, 'mots-croises/grilles.json'), 'utf8')).grilles;
const ID = 'rat-de-ville-6';
const norm = m => String(m).normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().replace(/[^A-Z0-9]/g, '');

(async () => {
  const { chromium } = require('playwright');
  const nav = await chromium.launch();
  const sert = async (page, html) => page.route('**/*', route => {
    const u = new URL(route.request().url());
    if (u.hostname !== 'root75.github.io') return route.abort();
    if (u.pathname === '/campin-public/essai.html') return route.fulfill({ status: 200, contentType: 'text/html', body: html });
    const f = path.join(racine, decodeURIComponent(u.pathname.replace(/^\/campin-public\//, '')));
    if (!f.startsWith(racine) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) return route.fulfill({ status: 404, body: '' });
    route.fulfill({ status: 200, contentType: types[path.extname(f)] || 'application/octet-stream', body: fs.readFileSync(f) });
  });
  try {
    /* ----- Le poste ----- */
    const poste = await nav.newPage();
    await sert(poste, '<!doctype html><meta charset="utf-8"><div class="page"><header>Fiche</header><p>Le cours</p></div>'
      + '<script src="https://root75.github.io/campin-public/pas-a-pas/sequence-eleve.js"></script>');
    await poste.addInitScript(() => {
      window.appels = []; window.mc = { id: 'p1', grille: 'rat-de-ville-6' };
      const reponses = { moment: () => window.mc ? { type: 'atelier', plafond: null, mc: window.mc } : { type: 'atelier', plafond: null, repos: true },
        motsTrouves: (c, id, mots) => { window.appels.push({ c, id, mots }); return { n: window.appels.reduce((a, x) => a + x.mots.length, 0) }; } };
      const run = () => { let ok = () => {}; const p = new Proxy({}, { get: (_, k) => k === 'withSuccessHandler' ? f => { ok = f; return p; }
        : k === 'withFailureHandler' ? () => p : (...a) => setTimeout(() => ok(reponses[k] ? reponses[k](...a) : null), 0) }); return p; };
      window.google = { script: { get run(){ return run(); } } };
      window.PAS_A_PAS = { cours: 'rat-de-ville-6', envoie: () => {} };
    });
    await poste.goto('https://root75.github.io/campin-public/essai.html');
    await poste.waitForSelector('#sq-mc .mc-grille input');
    assert.match(await poste.locator('#sq-mc h2').textContent(), /ensemble/);
    // Remplir un mot par ses cases : cliquer son indice, taper les lettres.
    const g = poste.locator('#sq-mc');
    const remplis = async mot => {
      const indices = g.locator('.mc-indices button');
      const n = await indices.count();
      for (let i = 0; i < n; i++) {
        const b = indices.nth(i);
        if (Number((await b.locator('.mc-long').textContent()).match(/\d+/)[0]) !== mot.length) continue;
        await b.click();
        await poste.keyboard.type(mot, { delay: 5 });
        return;
      }
      throw new Error('indice introuvable : ' + mot);
    };
    // Le jeu choisit les cases par l'indice ; un mot de même longueur peut se tromper de place : on vérifie par ce qui part.
    const mots = grilles[ID].mots.map(m => norm(m.mot));
    const premier = mots.find(m => mots.filter(x => x.length === m.length).length === 1);
    await remplis(premier);
    await poste.waitForFunction(() => window.appels.length === 1, null, { timeout: 3000 });
    let appels = await poste.evaluate(() => window.appels);
    assert.deepEqual(appels[0], { c: 'rat-de-ville-6', id: 'p1', mots: [premier] }, 'le premier mot part tout de suite');
    await poste.waitForFunction(() => /1 mot au tableau/.test(document.querySelector('#sq-mc .sq-mc-note').textContent));
    const second = mots.find(m => m !== premier && mots.filter(x => x.length === m.length).length === 1);
    await remplis(second);
    await poste.waitForTimeout(1500);
    assert.equal((await poste.evaluate(() => window.appels)).length, 1, 'le second attend le paquet de 30 s');
    // La grille refermée au tableau : elle disparaît du poste au prochain moment().
    await poste.evaluate(() => { window.mc = null; });
    await poste.waitForSelector('#sq-mc', { state: 'detached', timeout: 12000 });
    console.log('poste : premier mot envoyé tout de suite, second en attente, grille refermée — OK');

    /* ----- Le tableau ----- */
    const tab = await nav.newPage();
    await sert(tab, '<!doctype html><meta charset="utf-8"><body><script src="https://root75.github.io/campin-public/pas-a-pas/mots-croises-ensemble.js"></script></body>');
    await tab.goto('https://root75.github.io/campin-public/essai.html');
    const t0 = Date.now();
    await tab.evaluate(([t0, a, b]) => {
      window.lus = 0;
      const serveur = (fn) => { if (fn === 'motsCroisesClasse') { window.lus++; return Promise.resolve({ grille: 'rat-de-ville-6', id: 'p1',
        eleves: [{ prenom: 'Ana', mots: { [a]: t0, [b]: t0 + 2000 } }, { prenom: 'Bob', mots: { [a]: t0 + 1000 } }] }); }
        return Promise.resolve(true); };
      MotsCroisesEnsemble.ouvre({ classes: ['1C'], grille: 'rat-de-ville-6', base: 'https://root75.github.io/campin-public/', serveur, erreur: e => { window.err = String(e); } });
    }, [t0, premier, second]);
    await tab.waitForFunction(() => /2 mots sur/.test(document.querySelector('#mc-ensemble .mce-compte').textContent));
    const compte = await tab.locator('#mc-ensemble .mce-compte').textContent();
    assert.match(compte, new RegExp('2 mots sur ' + mots.length + ' · 2 élèves'));
    const fil = await tab.locator('#mc-ensemble .mce-fil li').allTextContents();
    assert.deepEqual(fil, ['Ana a trouvé ' + second, 'Bob a trouvé ' + premier, 'Ana a trouvé ' + premier], 'le plus récent en haut');
    const lettres = (await tab.locator('#mc-ensemble .mce-case.mce-trouvee').allTextContents()).join('').replace(/\d/g, '');
    assert.equal(lettres.length, await tab.locator('#mc-ensemble .mce-case.mce-trouvee').count(), 'une lettre par case trouvée');
    assert.ok(lettres.length >= premier.length + second.length - 1);
    assert.equal(await tab.locator('#mc-ensemble .mce-case:not(.mce-trouvee)').evaluateAll(l => l.filter(c => /[A-Z]/.test(c.textContent)).length), 0, 'aucune lettre non trouvée affichée');
    const ok = await tab.locator('#mc-ensemble li.mce-ok').allTextContents();
    assert.equal(ok.length, 2); assert.ok(ok.some(x => x.includes('✓ ' + premier) && x.includes('Ana et 1 autre')));
    await tab.screenshot({ path: path.join(require('node:os').tmpdir(), 'mc-ensemble-tableau.png'), fullPage: true });
    await tab.getByRole('button', { name: 'Masquer' }).click();
    assert.equal(await tab.locator('#mc-ensemble').count(), 0);
    const lus = await tab.evaluate(() => window.lus); await tab.waitForTimeout(6500);
    assert.equal(await tab.evaluate(() => window.lus), lus, 'masqué : plus aucune lecture');
    assert.equal(await tab.evaluate(() => window.err || ''), '');
    console.log('tableau : grille de la classe, fil des trouvailles, masquer — OK');
  } finally { await nav.close(); }
})().catch(e => { console.error(e); process.exit(1); });
