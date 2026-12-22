// La démo de l'aide entre élèves : le parcours complet, avec le vrai module des cours.  node outils/essai-aide-demo.cjs [dossier de captures]
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict'), { chromium } = require('playwright');
const racine = path.join(__dirname, '..'), base = 'http://demo.test/', captures = process.argv[2];
(async () => {
  const nav = await chromium.launch(), page = await nav.newPage({ viewport: { width: 1366, height: 900 }, deviceScaleFactor: captures ? 2 : 1 }), erreurs = []; page.setDefaultTimeout(8000);
  page.on('pageerror', e => erreurs.push(String(e)));
  await page.route('**/*', r => { const f = path.join(racine, new URL(r.request().url()).pathname.replace(/\/$/, '/index.html')); return r.request().url().startsWith(base) && fs.existsSync(f) ? r.fulfill({ body: fs.readFileSync(f), contentType: f.endsWith('.js') ? 'text/javascript' : 'text/html' }) : r.abort(); });
  const photo = n => captures && page.screenshot({ path: path.join(captures, n + '.png'), fullPage: true });
  await page.goto(base + 'aide-demo/'); await page.getByText('réservée au professeur').waitFor(); assert.equal(await page.locator('iframe').count(), 0, 'un élève ne voit rien');
  await page.goto(base + 'aide-demo/?prof=chouette'); assert.ok(!page.url().includes('chouette'));
  const dan = page.frameLocator('#dan'), eva = page.frameLocator('#eva'), suite = t => page.locator('#suite', { hasText: t }).waitFor(), clic = (p, n) => p.getByRole('button', { name: n }).click();
  const coup = async () => { await page.waitForFunction(() => sessionStorage.getItem('coup:demo')); await clic(page, /5 minutes/); await clic(dan, 'Oui, je veux bien'); };
  await dan.locator('.ent-pastille', { hasText: 'Eva' }).waitFor(); await coup(); await clic(eva, /Oui, j’aide/);
  await dan.getByText('Eva va t’aider').waitFor(); assert.equal(await dan.getByRole('button', { name: /venir me voir/ }).count(), 0, 'd’abord par écrit');
  await eva.locator('textarea').fill('C’est l’objet'); await clic(eva, 'Envoyer mon aide'); await eva.getByText('sans donner le mot : enlève').waitFor();
  await eva.locator('textarea').fill('C’est comme le titre d’un livre.'); await clic(eva, 'Envoyer mon aide'); await dan.getByText('le titre d’un livre').waitFor(); await photo('demo-1-indice');
  assert.equal(await eva.getByRole('button', { name: /J’y vais/ }).count(), 0, 'personne ne se lève sans y être invité');
  await clic(dan, /Eva peut venir me voir/); await page.locator('#debout').check(); await clic(eva, /J’y vais/); await eva.getByText('Deux camarades sont déjà debout').waitFor(); await photo('demo-2-deux-debout');
  await page.locator('#debout').uncheck(); await clic(eva, /J’y vais/); await eva.getByText('Va voir Dan').waitFor(); await dan.getByText('Eva vient te voir').waitFor(); await page.locator('#mur', { hasText: 'Eva aide sur place' }).waitFor(); await photo('demo-3-sur-place');
  // Une étape ensemble la rappelle ; ensuite elle peut repartir, et les cinq minutes finissent.
  await clic(page, /Étape ensemble/); await eva.getByText('regarde le tableau').waitFor(); assert.equal(await eva.locator('.ent-dock').isVisible(), false); await suite('repris la main');
  await clic(page, /Étape ensemble/); await clic(eva, /J’y vais/); await eva.getByText('Va voir Dan').waitFor(); await clic(page, /5 minutes/); await eva.getByText('Reviens à ta place').waitFor(); await clic(eva, /Je suis à ma place/); await eva.locator('textarea').waitFor();
  await dan.getByLabel('Ma réponse').fill('L’objet'); await clic(dan, 'Je vérifie'); await eva.getByText('Dan a trouvé grâce à toi').waitFor(); await page.locator('#mur', { hasText: 'Ont aidé un camarade à trouver : Eva' }).waitFor(); await photo('demo-4-trouve');
  // Eva refuse, personne d'autre : la cloche sonne chez le professeur.
  await clic(page, /Recommencer/); await dan.locator('.ent-pastille', { hasText: 'Eva' }).waitFor(); await coup(); await clic(eva, 'Pas maintenant'); await suite('Eva n’a pas pu'); await clic(page, /5 minutes/); await page.locator('#mur', { hasText: '🔔' }).waitFor();
  // Par la cloche.
  await clic(page, /Recommencer/); await dan.locator('.ent-pastille', { hasText: 'Eva' }).waitFor(); await dan.locator('#aide-btn').click(); await dan.locator('textarea').fill('Je ne trouve pas'); await clic(dan, /Demander à mon groupe/); await clic(eva, /J’aide/); await dan.getByText('Eva va t’aider').waitFor();
  assert.deepEqual(erreurs, []); await nav.close(); console.log('aide-demo : ok');
})().catch(e => { console.error(e); process.exit(1); });
