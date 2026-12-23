/* L'accueil des 6e primaires, joué dans Chromium.
     node outils/essai-accueil-6e.cjs                                   un enfant, sans srv-campin
     node outils/essai-accueil-6e.cjs --service <accueil6e.py> [n]      n enfants (24) et le tableau, avec le vrai service,
                                                                        coupé puis relancé en pleine partie
   --captures <dossier> garde des images. */
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict'), { spawn } = require('child_process');
const RACINE = path.join(__dirname, '..'), arg = n => { const i = process.argv.indexOf(n); return i < 0 ? null : process.argv[i + 1]; };
const service = arg('--service'), captures = arg('--captures'), N = Number(process.argv[process.argv.indexOf('--service') + 2]) || 24;
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.svg': 'image/svg+xml', '.json': 'application/json' };
const attends = ms => new Promise(ok => setTimeout(ok, ms));
async function jusqua(f, quoi, ms = 30000) { const fin = Date.now() + ms; while (Date.now() < fin) { if (await f()) return; await attends(200); } assert.fail('trop long : ' + quoi); }

/** Répond au défi affiché. juste=false : une réponse fausse quand le type s'y prête. */
const joue = (p, juste) => p.evaluate(async juste => {
  const c = document.querySelector('[data-defi]'); if (!c) return false;
  const d = DEFIS6[c.dataset.n], b = t => [...c.querySelectorAll('button')].find(x => x.textContent.includes(t));
  if (d.t === 'choix') [...c.querySelectorAll('.choix button')].find(x => (x.textContent === d.choix[0]) === juste).click();
  if (d.t === 'mot') { c.querySelector('input').value = juste ? d.rep[0].toUpperCase() + ' ' : 'zzz'; b('Répondre').click(); }
  if (d.t === 'ordre') { (juste ? d.items : [...d.items].reverse()).forEach(t => [...c.querySelectorAll('.choix button')].find(x => x.textContent === t && !x.hidden).click()); b('Vérifier').click(); }
  if (d.t === 'pixels') { if (juste) c.querySelectorAll('.pixels button[data-c="1"]').forEach(x => x.click()); b('Vérifier').click(); }
  if (d.t === 'robot') {
    let file = ['']; const vus = new Set(); let prog = '';
    while (!prog) { const n = []; for (const q of file) for (const o of 'HBGD') { const r = robot6(d.carte, q + o), f = r.trace.at(-1).join(); if (r.ok) prog = prog || q + o; else if (!r.choc && !vus.has(f)) { vus.add(f); n.push(q + o); } } file = n; }
    [...prog].forEach(o => c.querySelector('[data-o="' + o + '"]').click()); b('Lancer').click();
  }
  return true;
}, juste);
/** Un pas de jeu : le bouton principal, ou la réponse. */
async function pas(p, chance = 0.7) {
  if (await joue(p, Math.random() < chance)) return;
  await p.evaluate(() => { const b = document.querySelector('.voile .fort') || document.querySelector('.bas .fort:not(.aider)') || document.querySelector('.rep .fort') || document.querySelector('.ecran .carte .fort'); if (b && !b.disabled && !/petit jeu/.test(b.textContent)) b.click(); });
}
const etat = p => p.evaluate(() => JSON.parse(sessionStorage.getItem('accueil-6e') || '{}'));

(async () => {
  const serveur = http.createServer((q, r) => {
    const f = path.join(RACINE, decodeURIComponent(q.url.split('?')[0]));
    fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); r.end(e ? '' : d); });
  }).listen(0, '127.0.0.1');
  await new Promise(ok => serveur.on('listening', ok));
  const base = 'http://127.0.0.1:' + serveur.address().port, nav = await chromium.launch(), erreurs = [];
  let py = null; const PORT = 18444, CLE = 'essai';
  const lance = () => { py = spawn('python3', [service], { env: { ...process.env, ACCUEIL_PORT: PORT, ACCUEIL_ORIGINES: base, ACCUEIL_CLE_PROF: CLE }, stdio: ['ignore', 'ignore', 'inherit'] }); };
  const suite = '?prof=chouette&service=http://127.0.0.1:' + (service ? PORT : 1);
  async function page(nom, f, taille, plus = '') {
    const c = await nav.newContext({ viewport: taille || { width: 1366, height: 768 } }), p = await c.newPage();
    p.on('pageerror', e => erreurs.push(nom + ' : ' + e.message));
    await p.addInitScript(cle => { window.A6_VITE = 1; try { localStorage.setItem('accueil-6e-cle', cle); } catch (e) {} }, CLE);
    await p.goto(base + '/accueil-6e/' + f + suite + plus); return p;
  }
  // Les animations finies, et rien d'illisible à l'écran.
  const photo = async (p, n) => { assert.doesNotMatch(await p.evaluate(() => document.body.innerText), /\[object|undefined|NaN/, n); if (captures) { await attends(700); await p.screenshot({ path: path.join(captures, n + '.png') }); } };
  const entre = async (p, n) => { await p.click('text=Je joue !', { timeout: 20000 }); await p.fill('input', n); await p.click('text=C\'est moi !'); };
  try {
    const ferme = await (await nav.newContext()).newPage(); await ferme.goto(base + '/accueil-6e/index.html');
    assert.match(await ferme.textContent('body'), /quand le professeur le lance/, 'fermée sans la clé du jour');
    if (!service) {
      const p = await page('seul', 'index.html'); await photo(p, 'presentation'); await p.click('text=Je joue !', { timeout: 20000 });
      await p.fill('input', '<b>'); await p.click('text=C\'est moi !'); assert.match(await p.textContent('.alerte'), /prénom/);
      await p.fill('input', 'Léa'); await p.click('text=C\'est moi !'); await p.waitForSelector('.pl-pion.pl-moi');
      const vus = new Set();
      await jusqua(async () => { const d = await p.evaluate(() => document.querySelector('[data-defi]')?.dataset.defi); if (d && !vus.has(d)) { vus.add(d); await photo(p, 'defi-' + d); } await pas(p, 0.9); return (await etat(p)).c === 30 && await p.$('text=Ouvrir mon petit jeu'); }, 'arriver seul au château', 300000);
      assert.equal((await etat(p)).ouv, 2);
      await p.reload(); await p.click('text=Ouvrir mon petit jeu'); await p.waitForSelector('text=Ouvrir mon jeu');
      // La démonstration (?demo) : aider un camarade imaginaire, puis demander à son clan.
      const m = await page('demo', 'index.html', null, '&demo=1'); await entre(m, 'Léa'); await m.click('text=C\'est parti !');
      await m.waitForSelector('.pl-aide-moi', { state: 'attached' }); await m.click('.aider'); await m.fill('input', 'Va lentement'); await m.click('text=Envoyer mon indice'); await m.waitForSelector('text=une clé de plus');
      await m.click('.bas .fort:not(.aider)'); await m.click('text=Demander un indice'); await m.waitForSelector('.indice');
      console.log('Accueil 6e, sans serveur : ' + (await etat(p)).k + ' défis jusqu\'au château, types vus : ' + [...vus].join(', '));
    } else {
      lance(); await attends(800);
      const t = await page('tableau', 'tableau.html', { width: 1920, height: 1080 });
      await t.click('text=1. Ouvrir aux enfants'); await t.waitForSelector('text=Je joue');
      const js = []; for (let i = 0; i < N; i++) js.push(await page('enfant ' + i, 'index.html'));
      await Promise.all(js.map((p, i) => entre(p, 'Prénom' + String.fromCharCode(65 + i % 24))));
      await t.waitForFunction(n => document.querySelectorAll('.noms button').length === n, N); await photo(t, 'tableau-arrivee');
      await t.click('text=2. Lancer le plateau');
      await Promise.all(js.map(p => p.waitForSelector('.clan'))); await photo(js[0], 'clan');
      const clans = await Promise.all(js.map(async p => (await etat(p)).cl)); assert.equal(new Set(clans).size, Math.max(1, Math.floor((N + 1) / 4)));
      await Promise.all(js.map(p => p.click('text=C\'est parti !')));
      // L'aide : le premier demande, un membre de son clan répond, lui seul reçoit l'indice.
      const a = js[0], b = js[clans.findIndex((c, i) => i && c === clans[0])]; await a.click('text=Mon premier défi'); await a.click('text=Demander un indice');
      await b.click('.aider'); await photo(b, 'aider'); await b.fill('input', 'putain'); await b.click('text=Envoyer mon indice'); await b.waitForSelector('text=indice gentil');
      await b.fill('input', 'Va lentement'); await b.click('text=Envoyer mon indice');
      await a.waitForSelector('.indice'); assert.match(await a.textContent('.indice'), /Va lentement/); await photo(a, 'indice');
      await joue(a, true); await b.waitForSelector('text=une clé de plus', { timeout: 15000 });
      let coupe = 0; const debut = Date.now();
      const boucle = js.map(async (p, i) => { while (Date.now() - debut < 600000) { try { await pas(p); } catch (e) { return; } await attends(500 + Math.random() * 900); if (coupe === 3) return; } });
      await attends(15000); await photo(t, 'tableau-plateau'); await photo(js[3], 'plateau');
      // Le service tombe : chacun continue. Il revient, le professeur reprend, les pions reviennent avec leur avance.
      const avant = await Promise.all(js.map(async p => (await etat(p)).k)); py.kill('SIGKILL'); coupe = 1; await attends(22000);
      const pendant = await Promise.all(js.map(async p => (await etat(p)).k)); assert.ok(pendant.every((k, i) => k > avant[i]), 'chacun continue pendant la coupure : ' + avant + ' / ' + pendant);
      await t.waitForSelector('text=ne répond pas'); lance(); await t.click('text=Reprendre la partie coupée', { timeout: 30000 }); coupe = 2;
      await jusqua(() => t.evaluate(n => document.querySelectorAll('.pl-pion').length === n, N), 'les ' + N + ' pions reviennent', 45000);
      const apres = await Promise.all(js.map(async p => (await etat(p)).cl)); assert.deepEqual(apres, clans, 'mêmes clans après la coupure'); 
      await jusqua(async () => (await Promise.all(js.map(async p => (await etat(p)).c))).filter(c => c === 30).length >= N / 2, 'la moitié au château', 400000);
      await photo(t, 'tableau-chateau'); coupe = 3; await Promise.all(boucle); const duree = Math.round((Date.now() - debut) / 1000);
      await t.click('text=3. Passer aux blocs'); await Promise.all(js.map(p => p.waitForSelector('text=Ouvrir mon jeu', { timeout: 30000 })));
      // L'onglet des blocs s'ouvre, puis se referme seul, même avec un jeu modifié.
      const [blocs] = await Promise.all([js[0].context().waitForEvent('page'), js[0].click('text=Ouvrir mon jeu')]);
      await blocs.waitForFunction(() => window.vm && vm.runtime.targets.length === 3, null, { timeout: 60000 });
      await blocs.evaluate(() => vm.runtime.emitProjectChanged()); await blocs.mouse.click(400, 740); await attends(500);
      await t.click('text=4. Au revoir');
      await jusqua(() => blocs.isClosed(), 'l\'onglet des blocs se referme'); await Promise.all(js.map(p => p.waitForSelector('text=C\'était comment ?')));
      await photo(js[0], 'avis');
      await Promise.all(js.map(async (p, i) => { for (let k = 0; k < 3; k++) await p.click('.humeurs button >> nth=' + i % 3); await p.fill('input', i ? '' : 'Le robot était super'); await p.click('text=Terminer'); await p.waitForSelector('text=À bientôt'); }));
      await t.click('text=Le bilan'); await t.waitForSelector('.bilan'); await photo(t, 'bilan');
      const bilan = await t.textContent('.bilan'); assert.match(bilan, /Le robot était super/); assert.doesNotMatch(bilan, /Prénom[A-Z]/); console.log(bilan);
      await t.mouse.click(5, 5); await t.click('text=effacer les prénoms');
      await Promise.all(js.map(p => p.waitForFunction(() => !sessionStorage.getItem('accueil-6e') && /Campin|écran|documents|mail|programmeur|ensemble/.test(document.body.textContent))));
      await t.waitForSelector('text=Bilans gardés (1)');
      console.log('Accueil 6e : ' + N + ' enfants, coupure et reprise, ' + duree + ' s de plateau accéléré.');
    }
    assert.deepEqual(erreurs, []);
  } finally { if (py) py.kill('SIGKILL'); await nav.close(); serveur.close(); }
})().catch(e => { console.error(e); process.exit(1); });
