/* L'activité du jour du portail, jouée dans Chromium : « Deux minutes de clavier », le lendemain « Le mot du jour », le
   surlendemain « Une question d'avant » (03/12/2026).
   Une 2e tape une phrase de son cours (une faute, corrigée), le chrono finit, le bilan s'affiche ; une 3e retrouve le mot
   du jour ; la page publique ne la montre pas ; le professeur peut voir l'autre.
   node outils/essai-activite.cjs [dossier des captures]   (demande Playwright ; les calculs : tests/activite.cjs) */
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const racine = path.join(__dirname, '..'), captures = process.argv[2] || '';
const clavier = JSON.parse(fs.readFileSync(path.join(racine, 'portail/clavier.json'), 'utf8'));
const grilles = JSON.parse(fs.readFileSync(path.join(racine, 'mots-croises/grilles.json'), 'utf8')).grilles;
const SAMEDI = new Date(2026, 10, 27, 10), DIMANCHE = new Date(2026, 10, 29, 10);   // rang 88 ▸ mot, rang 90 ▸ clavier
const QUESTION = new Date(2026, 10, 28, 10);   // rang 89 ▸ une question d'avant
const questions = JSON.parse(fs.readFileSync(path.join(racine, 'portail/questions.json'), 'utf8')).cours;

(async () => {
  const { chromium } = require('playwright');
  const types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.css': 'text/css' };
  const nav = await chromium.launch();
  try {
    /** Le portail d'un jour donné, vu par une classe (faux serveur) ; sans classe, la page publique. */
    const ouvre = async ({ jour, classe, cours = [], prof = false, theme = 'light' }) => {
      const page = await nav.newPage({ viewport: { width: 1366, height: 768 }, deviceScaleFactor: captures ? 2 : 1 });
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
      await page.addInitScript(([c, k, p, t]) => {
        try { localStorage.setItem('portail-theme', t); } catch (e) {}
        if (!c && !p) return;
        const rep = { portail: { email: 'essai@arcampin.be', prenom: 'Essai', classe: c, prof: p, classes: p ? ['2F'] : [], cours: k, mesCours: 'https://root75.github.io/campin-public/pas-a-pas/mes-cours.html' } };
        const run = () => { const o = { withSuccessHandler(f){ o.ok = f; return o; }, withFailureHandler(){ return o; } };
          for (const n of Object.keys(rep)) o[n] = () => { const ok = o.ok; setTimeout(() => ok && ok(rep[n]), 0); }; return o; };
        window.google = { script: { get run(){ return run(); } } };
      }, [classe || '', cours, prof, theme]);
      await page.goto('https://root75.github.io/campin-public/portail/?public');
      await page.clock.runFor(200);
      // La page publique remplit l'activité mais ne la montre pas (Vincent, 06/12/2026) : elle n'est que pour ses classes.
      await page.waitForSelector('#du-jour:not([hidden])', { state: classe || prof ? 'visible' : 'attached' });
      return page;
    };
    const photo = async (page, nom) => { if (captures) { await page.locator('#du-jour').scrollIntoViewIfNeeded(); await page.locator('#du-jour').screenshot({ path: path.join(captures, nom + '.png') }); } };

    // ----- Dimanche : le clavier, pour une 2e. Phrases de son année ; une faute se voit et se corrige ; le chrono finit.
    const p = await ouvre({ jour: DIMANCHE, classe: '2F', cours: ['messagerie-1', 'messagerie-2'] });
    assert.match(await p.locator('#du-jour-h').innerText(), /Deux minutes de clavier[\s\S]*Demain : le mot du jour/);
    const cible = () => p.locator('.dj-cible').innerText(), champ = p.locator('.dj-champ');
    const premiere = await cible();
    assert.ok(clavier.phrases['2'].includes(premiere), 'une phrase de 2e : ' + premiere);
    assert.equal((await p.locator('.dj-temps').innerText()).trim(), '2:00', 'le chrono attend la première touche');
    await champ.click(); await p.keyboard.type(premiere.slice(0, 4));
    assert.equal(await p.locator('.dj-cible .ok').count(), 4);
    await p.keyboard.type('§');   // une faute : elle se voit, la phrase n'avance plus
    assert.equal(await p.locator('.dj-cible .faux').count(), 1); assert.ok(await champ.evaluate(c => c.classList.contains('faux')));
    await p.keyboard.press('Backspace');
    assert.equal(await p.locator('.dj-cible .faux').count(), 0);
    await photo(p, 'activite-clavier-en-cours');
    await p.keyboard.type(premiere.slice(4));
    const seconde = await cible();
    assert.notEqual(seconde, premiere, 'phrase finie : la suivante arrive'); assert.equal(await champ.inputValue(), '');
    // Coller n'est pas taper.
    await champ.evaluate((c, texte) => { const e = new Event('paste', { cancelable: true, bubbles: true }); c.dispatchEvent(e); if (!e.defaultPrevented) c.value = texte; }, seconde);
    assert.equal(await champ.inputValue(), '');
    await p.keyboard.type(seconde.slice(0, 6));
    await p.clock.runFor(60000);
    assert.equal((await p.locator('.dj-temps').innerText()).trim(), '1:00', 'à mi-chemin');
    await p.clock.runFor(61000);
    assert.ok(await champ.isDisabled(), 'chrono fini : on ne tape plus');
    const justes = premiere.length + 6, frappes = premiere.length + 7;
    const bilan = await p.locator('.dj-bilan').innerText();
    assert.ok(bilan.includes(justes + ' caractères justes en 2 minutes') && bilan.includes('1 phrase entière') && bilan.includes('Précision : ' + Math.round(100 * (frappes - 1) / frappes) + ' %'), bilan);
    assert.equal(await p.evaluate(() => localStorage.getItem('portail-clavier-record')), String(justes));
    assert.match(await p.locator('#du-jour-zone').innerText(), /premier résultat ici[\s\S]*Rien n'est coté ni envoyé/);
    await photo(p, 'activite-clavier-bilan');
    await p.getByRole('button', { name: 'Recommencer' }).click();
    assert.ok(!(await p.locator('.dj-champ').isDisabled())); assert.equal(await p.locator('.dj-bilan').count(), 0);
    assert.deepEqual(p.erreurs, []); await p.close();

    // ----- Samedi : le mot du jour, pour une 3e sans cours ouvert (les mots de son année).
    const q = await ouvre({ jour: SAMEDI, classe: '3F' });
    assert.match(await q.locator('#du-jour-h').innerText(), /Le mot du jour[\s\S]*Demain : une question d'avant/);
    const indice = (await q.locator('.dj-indice').innerText()).trim();
    const mot = Object.values(grilles).filter(x => x.niveau === 3).flatMap(x => x.mots).find(m => m.indice === indice);
    assert.ok(mot, 'une définition des cours de 3e : ' + indice);
    const reponse = q.locator('.dj-mot input');
    await reponse.fill('ordinateur'); await q.getByRole('button', { name: 'Vérifier' }).click();
    assert.match(await q.locator('.dj-retour').innerText(), /Pas encore\. Indice : il commence par/);
    assert.ok(await q.getByRole('button', { name: 'Voir le mot' }).isHidden(), 'le mot ne se donne pas au premier essai');
    await photo(q, 'activite-mot-indice');
    await reponse.fill(mot.mot.toUpperCase()); await q.getByRole('button', { name: 'Vérifier' }).click();   // majuscules et accents ne comptent pas
    assert.match(await q.locator('.dj-retour').innerText(), /Bravo/); assert.ok((await q.locator('.dj-retour').innerText()).includes(mot.mot));
    const liens = await q.locator('.dj-retour a').evaluateAll(l => l.map(a => a.href));
    assert.ok(liens.length === 2 && liens.every(l => l.startsWith('https://root75.github.io/campin-public/')) && /mots-croises\/\?cours=/.test(liens[1]), liens.join(' '));
    await photo(q, 'activite-mot-trouve');
    assert.deepEqual(q.erreurs, []); await q.close();

    // ----- Trois essais manqués : « Voir le mot » apparaît et le donne.
    const r = await ouvre({ jour: SAMEDI, classe: '1B' });
    for (let i = 0; i < 3; i++) { await r.locator('.dj-mot input').fill('essai' + i); await r.getByRole('button', { name: 'Vérifier' }).click(); }
    await r.getByRole('button', { name: 'Voir le mot' }).click();
    assert.match(await r.locator('.dj-retour').innerText(), /Le mot était/); await r.close();

    // ----- Une question d'avant, pour une 2e qui a fait Messagerie 01 et 02 : une de leurs questions ; un mauvais choix
    //       montre le pourquoi, la bonne réponse, l'explication et « Revoir ce cours ».
    const qa = await ouvre({ jour: QUESTION, classe: '2F', cours: ['messagerie-1', 'messagerie-2'] });
    assert.match(await qa.locator('#du-jour-h').innerText(), /Une question d'avant[\s\S]*Demain : deux minutes de clavier/);
    const enonce = (await qa.locator('.dj-question').innerText()).trim();
    const laQ = ['messagerie-1', 'messagerie-2'].flatMap(id => questions[id].questions.map(x => Object.assign({ id }, x))).find(x => x.q === enonce);
    assert.ok(laQ, 'une question de Messagerie 01 ou 02 : ' + enonce);
    const choix = await qa.locator('.dj-choix button').allInnerTexts();
    assert.equal(choix.length, laQ.c.length);
    const mauvais = choix.findIndex(t => !t.includes(laQ.c[0]));
    await photo(qa, 'activite-question');
    await qa.locator('.dj-choix button').nth(mauvais).click();
    const dit = await qa.locator('.dj-retour').innerText();
    assert.match(dit, /Pas tout à fait/); assert.ok(dit.includes(laQ.c[0]), 'la bonne réponse est donnée');
    if (laQ.e) assert.ok(dit.includes(laQ.e), 'l\'explication suit');
    assert.equal(await qa.locator('.dj-choix button:not([disabled])').count(), 0, 'une seule réponse');
    assert.ok((await qa.locator('.dj-retour a').getAttribute('href')).startsWith('https://root75.github.io/campin-public/messagerie'));
    await photo(qa, 'activite-question-reponse');
    assert.deepEqual(qa.erreurs, []); await qa.close();

    // ----- La page publique ne montre pas l'activité (Vincent, 06/12/2026 : d'autres classes utilisent le local) ;
    // le professeur peut voir l'autre.
    const pub = await ouvre({ jour: DIMANCHE });
    assert.equal(await pub.locator('#du-jour').isVisible(), false, 'page publique : pas d\'activité du jour');
    assert.equal(await pub.locator('.portes').isVisible(), false, 'page publique : ni « Mes cours » ni « Je révise »');
    assert.deepEqual(pub.erreurs, []); await pub.close();
    const prof = await ouvre({ jour: DIMANCHE, prof: true });
    await prof.getByRole('button', { name: /Voir l'activité suivante/ }).click(); await prof.clock.runFor(200);
    await prof.waitForSelector('.dj-indice');
    assert.match(await prof.locator('#du-jour-h').innerText(), /Le mot du jour[\s\S]*Aujourd'hui : deux minutes de clavier/);
    assert.deepEqual(prof.erreurs, []); await prof.close();
    const eleve = await ouvre({ jour: DIMANCHE, classe: '2F' });
    assert.equal(await eleve.getByRole('button', { name: /Voir l'activité suivante/ }).count(), 0, "l'élève attend demain"); await eleve.close();

    if (captures) { const s = await ouvre({ jour: DIMANCHE, classe: '3F', theme: 'dark' }); await s.locator('.dj-champ').click(); await s.keyboard.type((await s.locator('.dj-cible').innerText()).slice(0, 7)); await photo(s, 'activite-clavier-3e-sombre'); await s.close(); }
    console.log('Activité du jour : clavier (faute, phrase suivante, chrono, bilan, record), mot du jour (indice, réponse, liens), question d\'avant (pourquoi, bonne réponse, explication), page publique et professeur.');
  } finally { await nav.close(); }
})().catch(e => { console.error(e); process.exit(1); });
