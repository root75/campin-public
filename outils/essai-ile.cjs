/* L'île du clan sur le poste (23/12/2026), dans un vrai navigateur, sur la page d'essai du plateau :
     node outils/essai-ile.cjs [dossier de captures]
   Les blocs se voient tout de suite et partent par paquets ; un serveur d'avant les reçoit un par un ; un refus est rendu ;
   l'île est seule à l'écran avec le chat du clan ; elle se ferme avec son moment et devant un duel. */
const { chromium } = require('playwright'), assert = require('assert/strict'), fs = require('fs'), path = require('path');
const racine = path.join(__dirname, '..'), captures = process.argv[2];
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json' };
async function ouvre(nav, avant) {
  const p = await nav.newPage({ viewport: { width: 1366, height: 768 } }); p.erreurs = []; p.on('pageerror', e => p.erreurs.push(e.message));
  await p.route('**/*', r => { const u = new URL(r.request().url()); if (u.hostname !== 'root75.github.io') return r.abort();
    const f = path.join(racine, decodeURIComponent(u.pathname.replace(/^\/campin-public\//, ''))); if (!fs.existsSync(f)) return r.fulfill({ status: 404, body: '' });
    r.fulfill({ status: 200, contentType: types[path.extname(f)] || 'application/octet-stream', body: fs.readFileSync(f) }); });
  await p.addInitScript(() => { localStorage.setItem('plateau-essai-prof', '1'); window.PL_CLAN_MS = 1; });
  await p.goto('https://root75.github.io/campin-public/plateau/index.html?vue=eleve&zero&ile');
  await p.waitForSelector('#sq-pl .pl-persos button');
  // Un journal des envois ; « avant » : le serveur en place jusqu'à la prochaine publication, sans paquets.
  await p.evaluate(avant => { const s = plEssaiServeur, vrai = s.plateauIle; window.envois = [];
    if (avant) Object.keys(s).filter(k => k !== 'plateauIle').forEach(k => { const f = s[k]; s[k] = (...a) => { const e = f(...a), x = e && (e.etat || e); if (x && x.ile) delete x.ile.lot; return e; }; });
    s.plateauIle = (c, id, x, y, l) => { envois.push(Array.isArray(x) ? x.length : 0); if (avant && Array.isArray(x)) throw new Error('Hors de l\'île.');
      const r = vrai(c, id, x, y, l); if (avant) delete r.ile.lot; return r; }; }, avant);
  await p.locator('#sq-pl .pl-persos button:not(:disabled)').first().click();
  for (let i = 0; i < 30 && !await p.locator('.pl-ile-btn').count(); i++) {
    const c = p.locator('.pl-choix-clan button:not(:disabled):visible, .pl-emblemes button:visible').first(); if (await c.count()) await c.click({ force: true }).catch(() => {});
    const b = p.locator('button:visible', { hasText: /C'est parti|J'ai compris/ }).first(); if (await b.count()) await b.click({ force: true }).catch(() => {}); await p.waitForTimeout(400); }
  await p.waitForSelector('.pl-chut', { state: 'detached', timeout: 15000 }).catch(() => {});
  return p;
}
const moment = (p, ms, genre) => p.evaluate(([ms, g]) => plEssaiPause(ms, g), [ms, genre]);
const reserve = async p => parseInt((await p.locator('.il-res').textContent()).replace(/\D+/, ''), 10) || 0;
// Clique des cases où l'on peut poser, choisies par les règles d'iles.js elles-mêmes.
async function pose(p, n) {
  const cv = await p.locator('.il-ed canvas').boundingBox();
  for (let i = 0, faits = 0; i < 300 && faits < n; i++) { const av = await reserve(p); await p.mouse.click(cv.x + cv.width * (.3 + .4 * ((i * 37) % 100) / 100), cv.y + cv.height * (.45 + .3 * ((i * 61) % 100) / 100)); if (await reserve(p) < av) faits++; }
}
(async () => {
  const nav = await chromium.launch();
  await Promise.all([
    (async () => { const p = await ouvre(nav, false);
      await p.evaluate(() => document.querySelector('.pl-ile-btn').click()); await p.waitForSelector('.il-ed canvas');
      assert.ok(await p.locator('.pl-ile-fen .pl-chat').isVisible(), 'le chat du clan est à côté de l\'île');
      assert.equal(await p.evaluate(() => getComputedStyle(document.querySelector('.pl-corps-tout')).visibility), 'hidden', 'l\'île est seule à l\'écran');
      const r0 = await reserve(p); await pose(p, 6); assert.equal(await reserve(p), r0 - 6, 'mes blocs se voient tout de suite');
      if (captures) await p.screenshot({ path: path.join(captures, 'Plateau - poste - ile.png') });
      await p.waitForFunction(() => envois.length, null, { timeout: 8000 }); await p.waitForTimeout(500);
      const e1 = await p.evaluate(() => envois); assert.ok(e1.length <= 2 && e1.some(x => x > 1), 'par paquets : ' + e1); assert.equal(await reserve(p), r0 - 6, 'le serveur est d\'accord');
      await pose(p, 2); await p.locator('.pl-ile-fermer').click(); await p.waitForTimeout(400);
      assert.equal(await p.evaluate(() => plEssaiServeur.plateauMoi().ile.ib), r0 - 8, 'fermer l\'île envoie ce qui reste');
      assert.ok(await p.evaluate(() => !!document.querySelector('.pl-corps-tout .pl-chat')), 'le chat revient au plateau');
      await p.evaluate(() => document.querySelector('.pl-ile-btn').click()); await p.waitForSelector('.il-ed canvas'); assert.equal(await reserve(p), r0 - 8, 'rouverte, elle ne revient pas en arrière');
      // Un refus du serveur (un camarade a joué avant) : le bloc est rendu, avec la raison.
      await p.evaluate(() => { const s = plEssaiServeur, v = s.plateauIle; s.plateauIle = (...a) => { s.plateauIle = v; return { ok: false, pourquoi: 'haut', faits: 0, ile: s.plateauMoi().ile }; }; });
      await pose(p, 1); await p.waitForFunction(() => /Trop haut/.test(document.querySelector('.il-msg').textContent), null, { timeout: 8000 }); assert.equal(await reserve(p), r0 - 8);
      assert.deepEqual(p.erreurs, []); console.log('île : paquets, refus, fermeture, OK'); })(),
    (async () => { const p = await ouvre(nav, true);
      await p.evaluate(() => document.querySelector('.pl-ile-btn').click()); await p.waitForSelector('.il-ed canvas');
      const r0 = await reserve(p); await pose(p, 4); await p.waitForTimeout(1500);
      assert.deepEqual(await p.evaluate(() => envois), [0, 0, 0, 0], 'un serveur d\'avant : bloc par bloc'); assert.equal(await reserve(p), r0 - 4);
      assert.deepEqual(p.erreurs, []); console.log('île : serveur d\'avant, OK'); })(),
    (async () => { const p = await ouvre(nav, false);
      await moment(p, 9000, 'ile'); await p.evaluate(() => Plateau.relire());
      await p.waitForSelector('.pl-ile-temps', { timeout: 12000 }); assert.match(await p.locator('.pl-ile-temps').textContent(), /0:0\d pour construire/);
      if (captures) await p.screenshot({ path: path.join(captures, 'Plateau - poste - moment ile.png') });
      await p.waitForSelector('.pl-ile-fen', { state: 'detached', timeout: 15000 }); assert.equal(await p.evaluate(() => getComputedStyle(document.querySelector('.pl-corps-tout')).visibility), 'visible', 'le moment fini, on revient au plateau');
      assert.deepEqual(p.erreurs, []); console.log('île : elle se ferme avec son moment, OK'); })()
  ]);
  await nav.close(); console.log('essai-ile : OK');
})().catch(e => { console.error(e); process.exit(1); });
