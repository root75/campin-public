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
  await p.evaluate(() => { const b = document.querySelector('.voile .fort') || document.querySelector('.bas .fort:not(.aider)') || document.querySelector('.rep .fort') || document.querySelector('.ecran .carte .fort'); if (b && !b.disabled && !/Créer mon jeu/.test(b.textContent)) b.click(); });
}
/** Accroche les blocs d'une étape à la souris, comme un enfant : le « si » pris par son bord, déposé sous le bloc `sous`. */
async function glisse(w, qui, sous, dedans, parDessus) {
  const pos = await w.evaluate(([q, s, dedans]) => {
    const t = vm.runtime.targets.find(x => x.sprite.name === 'Renard'), b = t.blocks._blocks, r = i => document.querySelector('.blocklyBlockCanvas [data-id="' + i + '"]').querySelector('path').getBoundingClientRect();
    const cherche = n => n === 'etape3' ? Object.values(b).find(x => x.opcode === 'data_changevariableby').id : (() => { const c = Object.values(b).find(x => n === 'etape2' ? x.opcode === 'sensing_touchingobject' : x.opcode === 'sensing_keypressed' && b[x.inputs.KEY_OPTION.block].fields.KEY_OPTION.value === n); return c.parent; })();
    const a = r(cherche(q)), z = r(cherche(s)); return { x: a.x + 5, y: a.y + 12, vx: z.x + 5 + (dedans ? 11 : 0), vy: (dedans ? z.y + 32 : z.bottom - 7) + 12 };
  }, [qui, sous, dedans]);
  await w.mouse.move(pos.x, pos.y); await w.mouse.down(); await w.mouse.move(pos.x - 20, pos.y + 10, { steps: 4 });
  // Par en dessous ; par-dessus, l'éditeur l'avale dans le « si » voisin.
  if (!parDessus && !dedans) await w.mouse.move(pos.vx, pos.vy + 60, { steps: 8 }); await w.mouse.move(pos.vx + 4, pos.vy + 4, { steps: 12 }); await w.mouse.up(); await attends(400);
}
/** Pose le programme d'une étape (4 : chrono, 5 : fantôme) sous `ou` : son drapeau resté seul, ou un bloc du renard. */
async function pose(w, etape, ou) {
  const pos = await w.evaluate(([e, ou]) => {
    const b = vm.runtime.targets.find(x => x.sprite.name === 'Renard').blocks._blocks, V = Object.values(b), r = x => document.querySelector('.blocklyBlockCanvas [data-id="' + x.id + '"]').querySelector('path').getBoundingClientRect();
    let x = V.find(x => e === 4 ? x.opcode === 'data_setvariableto' && x.fields.VARIABLE.value === 'temps' : x.opcode === 'control_wait_until'); while (b[x.parent] && b[x.parent].opcode !== 'event_whenflagclicked') x = b[x.parent];
    const a = r(x), seuls = V.filter(h => h.opcode === 'event_whenflagclicked' && !h.next).map(r).filter(h => h.y < a.y).sort((p, q) => q.y - p.y);
    const z = ou ? r(V.find(h => h.opcode === ou && h.fields.VARIABLE.value === 'score')) : seuls[0]; return { x: a.x + 8, y: a.y + 14, vx: z.x + 8, vy: z.bottom + 8 };
  }, [etape, ou]);
  await w.mouse.move(pos.x, pos.y); await w.mouse.down(); await w.mouse.move(pos.x + 15, pos.y + 10, { steps: 4 }); await w.mouse.move(pos.vx + 4, pos.vy + 4, { steps: 12 }); await w.mouse.up(); await attends(400);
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
    const c = await nav.newContext({ colorScheme: process.env.A6_SOMBRE ? 'dark' : 'light', viewport: taille || { width: 1366, height: 768 } }), p = await c.newPage();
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
      await jusqua(async () => { const d = await p.evaluate(() => document.querySelector('[data-defi]')?.dataset.defi); if (d && !vus.has(d)) { vus.add(d); await photo(p, 'defi-' + d); } await pas(p, 0.9); return (await etat(p)).c === 12 && await p.$('text=Créer mon jeu'); }, 'arriver seul au château', 300000);
      assert.equal((await etat(p)).ouv, 1);
      await p.reload(); await p.click('text=Créer mon jeu'); await p.waitForSelector('text=À toi de créer un jeu');
      // La démonstration (?demo) : aider un camarade imaginaire, puis demander à son clan.
      const m = await page('demo', 'index.html', null, '&demo=1'); await entre(m, 'Léa'); await m.click('text=C\'est parti !');
      await m.waitForSelector('.pl-aide-moi', { state: 'attached' }); await m.click('.aider'); await m.fill('input', 'Va lentement'); await m.click('text=Envoyer mon indice'); await m.waitForSelector('text=une clé de plus');
      await m.click('.bas .fort:not(.aider)'); await m.click('text=Demander un indice'); await m.waitForSelector('.indice');
      // La création, consigne à côté des blocs : les trois étapes à la souris, l'aide dans les deux sens, puis le jeu marche.
      const g = await page('creation', 'index.html', null, '&demo=creation'); await entre(g, 'Léa');
      const [w] = await Promise.all([g.context().waitForEvent('page'), g.click('text=Créer mon jeu')]); w.on('pageerror', e => erreurs.push('blocs : ' + e.message));
      await w.waitForSelector('text=Étape 1 sur 5'); await w.waitForFunction(() => window.vm && vm.runtime.targets.length === 4 && document.querySelectorAll('.blocklyBlockCanvas [data-id]').length > 15, null, { timeout: 60000 }); await attends(1000); await photo(w, 'creation-1');
      await w.click('text=🙋 Aide'); await w.waitForSelector('text=ombre grise');
      await w.click('.a6-aider'); await w.fill('#a6-bandeau input', 'Regarde sous la boucle');
      // L'éditeur suit le thème sombre du système : le champ du bandeau reste clair, texte foncé.
      assert.deepEqual(await w.evaluate(() => { const c = getComputedStyle(document.querySelector('#a6-bandeau input')); return [c.backgroundColor, c.color]; }), ['rgb(255, 255, 255)', 'rgb(29, 43, 58)'], 'champ d\'indice lisible'); await photo(w, 'creation-aider'); await w.click('text=Envoyer'); await w.waitForSelector('text=Ton indice est parti');
      await glisse(w, 'up arrow', 'left arrow', false, true); await w.waitForSelector('text=à l\'intérieur d\'un autre', { timeout: 5000 }); await photo(w, 'creation-presque');
      await glisse(w, 'up arrow', 'left arrow');   // sorti du « si », posé plus bas
      await glisse(w, 'up arrow', 'left arrow'); await glisse(w, 'down arrow', 'up arrow'); await w.click('text=Étape suivante', { timeout: 9000 });
      await glisse(w, 'etape2', 'down arrow'); await w.click('text=Étape suivante', { timeout: 9000 }); await w.waitForSelector('text=Étape 3 sur 5'); await photo(w, 'creation-3');
      await glisse(w, 'etape3', 'etape2', true); await w.click('text=Étape suivante', { timeout: 9000 }); await w.waitForSelector('text=Étape 4 sur 5'); await attends(600); await photo(w, 'creation-4');
      const points = await w.evaluate(async () => { vm.greenFlag(); await new Promise(ok => setTimeout(ok, 300)); const [f, c] = ['Renard', 'Chouette'].map(n => vm.runtime.targets.find(t => t.sprite.name === n)), avant = [c.x, c.y].join(); f.setXY(c.x, c.y); await new Promise(ok => setTimeout(ok, 600)); return [vm.runtime.getTargetForStage().variables.varScore.value, [c.x, c.y].join() !== avant]; });
      assert.deepEqual([Number(points[0]) >= 1, points[1]], [true, true], 'la chouette attrapée compte et s\'envole');
      assert.equal((await etat(g)).e, 3);
      await w.evaluate(() => vm.stopAll());
      // Le chrono glissé au milieu du programme du renard en détache la suite : c'est dit, et Ctrl + Z répare.
      await w.evaluate(() => { const ws = Blockly.getMainWorkspace(), l = ws.getAllBlocks(), c = l.find(x => x.type === 'data_showvariable' && !x.getParent()), m = l.find(x => x.type === 'data_setvariableto' && x.getFieldValue('VARIABLE') === 'varScore'); Blockly.Events.setGroup(true); c.previousConnection.connect(m.nextConnection); Blockly.Events.setGroup(false); }); await w.waitForSelector('text=coupé en deux', { timeout: 5000 }); await photo(w, 'creation-coupe');
      await w.mouse.click(800, 300); await w.keyboard.press('Control+z'); await w.waitForSelector('text=Étape 4 sur 5 >> xpath=.. >> text=Descends', { timeout: 5000 });
      await pose(w, 4); await w.click('text=Étape suivante', { timeout: 9000 }); await w.waitForSelector('text=Étape 5 sur 5'); await attends(600); await photo(w, 'creation-5');
      await pose(w, 5); await w.click('text=Étape suivante', { timeout: 9000 }); await w.waitForSelector('text=Ton jeu est complet'); await photo(w, 'creation-fin');
      const fin = await w.evaluate(async () => {
        const v = n => Object.values(vm.runtime.getTargetForStage().variables).find(x => x.name === n), [f, c, g] = ['Renard', 'Chouette', 'Fantôme'].map(n => vm.runtime.targets.find(t => t.sprite.name === n)), dort = ms => new Promise(ok => setTimeout(ok, ms));
        vm.greenFlag(); await dort(400); v('score').value = 6; const x = c.x; await dort(1300); const file = c.x !== x, t = v('temps').value; await dort(1200);
        const la = g.visible; v('temps').value = 1; await dort(1500); const record = v('record').value, arret = vm.runtime.threads.length;
        vm.greenFlag(); await dort(2500); f.setXY(g.x, g.y); await dort(500); return { file, t, la, record, arret, perdu: [v('score').value, vm.runtime.threads.length] };
      });
      assert.deepEqual([fin.file, fin.t < 30, fin.la, fin.record, fin.arret, fin.perdu.join()], [true, true, true, 6, 0, '0,0'], 'le chrono, le record, le fantôme : ' + JSON.stringify(fin));
      assert.equal((await etat(g)).e, 5);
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
      const pendant = await Promise.all(js.map(async p => { const s = await etat(p); return s.c === 12 ? 99 : s.k; })); assert.ok(pendant.every((k, i) => k > avant[i]), 'chacun continue pendant la coupure : ' + avant + ' / ' + pendant);
      await t.waitForSelector('text=ne répond pas'); lance(); await t.click('text=Reprendre la partie coupée', { timeout: 30000 }); coupe = 2;
      await jusqua(() => t.evaluate(n => document.querySelectorAll('.pl-pion').length === n, N), 'les ' + N + ' pions reviennent', 45000);
      const apres = await Promise.all(js.map(async p => (await etat(p)).cl)); assert.deepEqual(apres, clans, 'mêmes clans après la coupure');
      const noms = await Promise.all(js.map(async p => (await etat(p)).prenom)); assert.equal(new Set(noms).size, N, 'chacun garde son prénom'); 
      await jusqua(async () => (await Promise.all(js.map(async p => (await etat(p)).c))).filter(c => c === 12).length >= N / 2, 'la moitié au château', 400000);
      await photo(t, 'tableau-chateau'); coupe = 3; await Promise.all(boucle); const duree = Math.round((Date.now() - debut) / 1000);
      // Au château, on attend le groupe : pas de création avant le lancement. Le professeur montre d'abord le jeu fini.
      const arrives = []; for (const p of js) if ((await etat(p)).c === 12 && await p.$('.jeu .bas')) arrives.push(p);
      assert.ok(arrives.length, 'au moins un enfant attend au château'); await arrives[0].waitForSelector('text=Aide ton clan en attendant'); assert.equal(await arrives[0].$('text=Créer mon jeu'), null);
      const [fini] = await Promise.all([t.context().waitForEvent('page'), t.click('text=Montrer le jeu fini')]); fini.on('pageerror', e => erreurs.push('jeu fini : ' + e.message));
      await fini.waitForFunction(() => window.vm && vm.runtime.targets.length === 4, null, { timeout: 60000 }); await attends(800); await fini.click('[class*="green-flag-overlay"]'); await fini.waitForFunction(() => vm.runtime.threads.length >= 3);
      const partie = await fini.evaluate(async () => { const v = n => Object.values(vm.runtime.getTargetForStage().variables).find(x => x.name === n).value, [f, c] = ['Renard', 'Chouette'].map(n => vm.runtime.targets.find(t => t.sprite.name === n)), x = f.x;
        vm.postIOData('keyboard', { key: 'ArrowRight', isDown: true }); await new Promise(ok => setTimeout(ok, 500)); vm.postIOData('keyboard', { key: 'ArrowRight', isDown: false }); f.setXY(c.x, c.y); await new Promise(ok => setTimeout(ok, 500)); const points = v('score'); f.setXY(-200, -150); await new Promise(ok => setTimeout(ok, 1600));
        return [f.x !== x, points >= 1, v('temps') < 30, vm.runtime.targets.find(t => t.sprite.name === 'Fantôme').visible]; });
      assert.deepEqual(partie, [true, true, true, true], 'le jeu fini se joue : il bouge, compte, le chrono tourne, le fantôme arrive'); await photo(fini, 'jeu-fini'); await fini.close();
      await t.click('text=3. Créer son jeu'); await Promise.all(js.map(p => p.waitForSelector('text=À toi de créer un jeu', { timeout: 30000 })));
      // L'onglet des blocs s'ouvre, puis se referme seul, même avec un jeu modifié.
      const [blocs] = await Promise.all([js[0].context().waitForEvent('page'), js[0].click('text=Créer mon jeu')]);
      await blocs.waitForFunction(() => window.vm && vm.runtime.targets.length === 4, null, { timeout: 60000 });
      await blocs.evaluate(() => vm.runtime.emitProjectChanged()); await blocs.waitForSelector('text=Étape 1 sur 5'); await blocs.click('text=🙋 Aide'); await t.waitForSelector('text=0 sur ' + N); await photo(t, 'tableau-creation'); await blocs.mouse.click(400, 700); await attends(500);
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
  } catch (e) { if (erreurs.length) console.error('Erreurs des pages :', erreurs); throw e;
  } finally { if (py) py.kill('SIGKILL'); await nav.close(); serveur.close(); }
})().catch(e => { console.error(e); process.exit(1); });
