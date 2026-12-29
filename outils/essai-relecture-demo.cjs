// La démo de la relecture entre élèves : le parcours complet, deux labos.  node outils/essai-relecture-demo.cjs [dossier de captures]
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict'), { chromium } = require('playwright');
const racine = path.join(__dirname, '..'), base = 'http://demo.test/', captures = process.argv[2];
(async () => {
  const nav = await chromium.launch(), page = await nav.newPage({ viewport: { width: 1366, height: 1000 }, deviceScaleFactor: captures ? 2 : 1 }), erreurs = []; page.setDefaultTimeout(8000);
  page.on('pageerror', e => erreurs.push(String(e)));
  await page.route('**/*', r => { const f = path.join(racine, new URL(r.request().url()).pathname.replace(/\/$/, '/index.html')); return r.request().url().startsWith(base) && fs.existsSync(f) ? r.fulfill({ body: fs.readFileSync(f), contentType: f.endsWith('.js') ? 'text/javascript' : 'text/html' }) : r.abort(); });
  const photo = n => captures && page.screenshot({ path: path.join(captures, n + '.png'), fullPage: true });
  await page.goto(base + 'relecture-demo/'); await page.getByText('réservée au professeur').waitFor(); assert.equal(await page.locator('iframe').count(), 0, 'un élève ne voit rien');
  await page.goto(base + 'relecture-demo/?prof=chouette');
  const dan = page.frameLocator('#dan'), eva = page.frameLocator('#eva'), mur = t => page.locator('#mur', { hasText: t }).waitFor(), clic = (p, n) => p.getByRole('button', { name: n }).click();
  const oui = (p, i) => p.locator('fieldset').nth(i).getByLabel('Oui').check(), pas = async (p, i, note) => { await p.locator('fieldset').nth(i).getByLabel('Pas encore').check(); await p.locator('fieldset').nth(i).locator('textarea').fill(note); };
  // Une page web. Eva ne relit qu'après avoir fini ; elle voit la page, pas le code.
  await clic(dan, /J’ai fini/); await dan.getByText('à relire dans ton groupe').waitFor(); await dan.getByText('tu continues, personne n’attend').waitFor();
  assert.equal(await eva.getByText('Relis la page de Dan').count(), 0, 'pas avant d’avoir fini son travail'); await clic(eva, /J’ai fini/);
  await eva.getByText('Relis la page de Dan').waitFor(); assert.ok(!(await eva.locator('#relis').innerText()).includes('<li>'), 'le code ne s’affiche pas'); assert.equal(await eva.locator('#relis iframe').getAttribute('sandbox'), '');
  await clic(eva, 'Envoyer ma relecture'); await eva.getByText('Réponds à chaque critère').waitFor();
  await oui(eva, 0); await oui(eva, 1); await pas(eva, 2, ''); await clic(eva, 'Envoyer ma relecture'); await eva.getByText('écris ce qui ne va pas').waitFor();
  await pas(eva, 2, 'ajoute <li>Il est rusé</li>'); await clic(eva, 'Envoyer ma relecture'); await eva.getByText('sans écrire le code').waitFor(); await photo('relecture-1-sans-code');
  await pas(eva, 2, 'Compte les lignes de ta liste : il en manque une.'); await clic(eva, 'Envoyer ma relecture');
  await dan.getByText('Eva a relu ta page').waitFor(); await dan.getByText('il en manque une').waitFor(); await mur('relu par Eva · 2 critères sur 3'); await photo('relecture-2-avis');
  await clic(dan, /J’ai corrigé/); await dan.getByText('Tu n’as rien changé').waitFor();
  await dan.locator('#texte').fill('<h1>Le renard</h1>\n<p>Le renard vit dans la forêt.</p>\n<ul><li>Il est roux</li><li>Il chasse la nuit</li><li>Il est rusé</li></ul>'); await clic(dan, /J’ai corrigé/);
  await eva.getByText('Relis la page de Dan, corrigée').waitFor(); assert.equal(await eva.getByText('Déjà validé').count(), 2, 'seul le critère manqué est relu'); await oui(eva, 2); await clic(eva, 'Envoyer ma relecture');
  await dan.getByText('Ta page est validée par Eva').waitFor(); await mur('Dan : ✓ validé par Eva après correction');
  // Dan relit Eva : tout est bon.
  await dan.getByText('Relis la page d’Eva').waitFor(); for (const i of [0, 1, 2]) await oui(dan, i); await clic(dan, 'Envoyer ma relecture'); await mur('Eva : ✓ validé par Dan'); await page.locator('#suite', { hasText: 'Les deux travaux sont validés' }).waitFor(); await photo('relecture-3-valide');
  // Un rapport, et personne pour relire : après trois minutes, il monte au tableau ; Dan a continué.
  await clic(page, 'Un labo à rapport'); await dan.getByText('Je conseille un PC').waitFor(); await clic(dan, /J’ai fini/); await clic(page, /3 minutes/);
  await dan.getByText('Personne n’a encore pu relire ton rapport').waitFor(); await mur('rapport sans relecteur depuis 3 min'); await clic(eva, /J’ai fini/); await dan.getByText('Relis le rapport d’Eva').waitFor(); assert.equal(await eva.getByText('Relis le rapport de Dan').count(), 0);
  await photo('relecture-4-rapport');
  assert.deepEqual(erreurs, []); await nav.close(); console.log('relecture-demo : ok');
})().catch(e => { console.error(e); process.exit(1); });
