/* « Des blocs au Python », joué dans Chromium : la première mission à la souris, toutes les autres exécutées par le vrai Python du site.
     node outils/essai-python-blocs.cjs [--captures <dossier>] */
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const RACINE = path.join(__dirname, '..'), k = process.argv.indexOf('--captures'), captures = k < 0 ? null : process.argv[k + 1];
const { MISSIONS, MISSIONS_SI } = require('../python-blocs/atelier/missions.js');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.svg': 'image/svg+xml', '.json': 'application/json', '.wasm': 'application/wasm' };
const V = n => ({ variable: n });
// Chaque mission en blocs, écrite comme `depart` dans missions.js.
const SOLUTIONS = [
  [{ afficher: 'Bonjour' }],
  [{ mettre: 'vies', a: 3 }, { afficher: V('vies') }],
  [{ mettre: 'vies', a: 3 }, { mettre: 'vies', a: { calcul: [V('vies'), '-', 1] } }, { afficher: V('vies') }],
  [{ mettre: 'vies', a: 3 }, { afficher: 'Vies :', et: V('vies') }],
  [{ mettre: 'prenom', a: { demander: 'Ton prénom ? ' } }, { afficher: 'Bonjour', et: V('prenom') }],
  [{ mettre: 'potions', a: { entier: { demander: 'Combien de potions ? ' } } }, { afficher: { calcul: [V('potions'), '*', 2] } }],
  [{ mettre: 'places', a: { entier: { demander: 'Combien de places ? ' } } }, { mettre: 'prix', a: { calcul: [V('places'), '*', 7] } }, { afficher: V('prix') }]
];
const PIECES = { mettre: 'pieces', a: { entier: { demander: 'Combien de pièces ? ' } } }, BONUS = { si: { compare: [V('pieces'), '>=', 5] }, alors: [{ afficher: 'Bonus !' }] };
const SOLUTIONS_SI = [
  [{ afficher: { compare: [7, '>', 5] } }],
  [PIECES, BONUS],
  [PIECES, BONUS, { afficher: 'Fin du tour' }],
  [{ mettre: 'cle', a: { demander: 'As-tu la clé ? ' } }, { si: { compare: [V('cle'), '==', 'oui'] }, alors: [{ afficher: 'Ouvert !' }], sinon: [{ afficher: 'Fermé.' }] }],
  [{ mettre: 'vies', a: 3 }, { mettre: 'degats', a: { entier: { demander: 'Dégâts ? ' } } }, { mettre: 'vies', a: { calcul: [V('vies'), '-', V('degats')] } },
    { si: { compare: [V('vies'), '<=', 0] }, alors: [{ afficher: 'Game over' }], sinon: [{ afficher: 'Vies :', et: V('vies') }] }],
  [{ mettre: 'age', a: { entier: { demander: 'Ton âge ? ' } } }, { si: { compare: [V('age'), '<', 12] }, alors: [{ afficher: 'Tarif enfant' }], sinon: [{ afficher: 'Tarif plein' }] }]
];
(async () => {
  const serveur = http.createServer((q, r) => fs.readFile(path.join(RACINE, decodeURIComponent(q.url.split('?')[0])), (e, d) => {
    r.writeHead(e ? 404 : 200, { 'Content-Type': TYPES[path.extname(q.url.split('?')[0])] || 'application/octet-stream' }); r.end(e ? '' : d); })).listen(0, '127.0.0.1');
  await new Promise(ok => serveur.on('listening', ok));
  const base = 'http://127.0.0.1:' + serveur.address().port, nav = await chromium.launch(), erreurs = [];
  const p = await (await nav.newContext({ viewport: { width: 1366, height: 700 } })).newPage();
  p.on('pageerror', e => erreurs.push(e.message));
  p.on('response', r => { if (r.url().startsWith(base) && r.status() > 399 && !/favicon/.test(r.url())) erreurs.push(r.status() + ' ' + r.url()); });
  const photo = async n => { if (captures) { await p.waitForTimeout(300); await p.screenshot({ path: path.join(captures, n + '.png') }); } };
  const python = () => p.evaluate(() => code);
  const pose = d => p.evaluate(d => { Blockly.serialization.workspaces.load(depart({ variables: [...new Set([...actuelle.variables, 'score'])], depart: d }), ws); }, d);
  const lance = async (...tape) => {
    await p.click('#executer');
    for (const t of tape) { await p.waitForSelector('#console input', { timeout: 60000 }); await p.fill('#console input', t); await p.press('#console input', 'Enter'); await p.waitForFunction(() => !document.querySelector('#console input')); }
    await p.waitForFunction(() => !document.querySelector('#executer').disabled, null, { timeout: 60000 });
  };
  /** Glisser à la souris, d'un point à un autre. */
  const glisse = async (a, b) => { await p.mouse.move(a.x, a.y); await p.mouse.down(); await p.mouse.move((a.x + b.x) / 2, (a.y + b.y) / 2, { steps: 8 }); await p.mouse.move(b.x, b.y, { steps: 12 }); await p.mouse.up(); await p.waitForTimeout(250); };
  /** Le coin haut gauche d'un bloc à l'écran : dans le tiroir (par son type) ou posé. */
  const coin = (type, tiroir) => p.evaluate(([type, tiroir]) => { const w = tiroir ? ws.getFlyout().getWorkspace() : ws, r = w.getBlocksByType(type)[0].getSvgRoot().querySelector('.blocklyPath').getBoundingClientRect(); return { x: r.x, y: r.y, l: r.width, h: r.height }; }, [type, tiroir]);
  try {
    await p.goto(base + '/python-blocs/atelier/index.html'); await photo('1-ouverture');
    // Mission 1, à la souris.
    let a = await coin('afficher', true), d = await coin('debut');
    await glisse({ x: a.x + 12, y: a.y + a.h / 2 }, { x: d.x + 14, y: d.y + d.h + a.h / 2 });
    assert.equal(await python(), 'print(…)', '« afficher » accroché sous « Début »');
    await p.click('#executer'); assert.match(await p.textContent('#verdict'), /Il reste un trou à la ligne 1/);
    a = await coin('texte', true); const b = await coin('afficher');
    await glisse({ x: a.x + 8, y: a.y + a.h / 2 }, { x: b.x + b.l - 30, y: b.y + b.h / 2 });
    assert.equal(await python(), 'print("écris ici")', 'le texte dans le trou');
    await lance(); assert.match(await p.textContent('#verdict'), /Il faut afficher Bonjour/);
    const ecris = async mot => { const t = await coin('texte'); await p.mouse.click(t.x + t.l / 2, t.y + t.h / 2); await p.keyboard.press('Control+A'); await p.keyboard.type(mot); await p.keyboard.press('Enter'); await p.waitForTimeout(200); };
    // L'élève qui coince : presque juste, puis les deux indices (le second après deux essais ratés).
    assert.equal(await p.textContent('#b-indice'), 'Un indice');
    await ecris('bonjour'); await lance(); assert.match(await p.textContent('#verdict'), /presque ça.*Un indice t'attend/);
    await p.click('#b-indice'); assert.match(await p.textContent('#indice'), /Accroche « afficher »/); assert.equal(await p.textContent('#b-indice'), 'Encore un indice');
    await p.click('#b-indice'); assert.equal(await p.textContent('#indice pre'), 'print("Bonjour")'); assert.ok(await p.isHidden('#b-indice')); await photo('1b-indices');
    await ecris('Bonjour');
    assert.equal(await python(), 'print("Bonjour")'); await lance(); assert.match(await p.textContent('#verdict'), /Réussi/); await photo('2-reussi');
    await p.click('#verdict .btn');
    // La mission 6 part d'un programme faux, que l'élève voit d'abord se tromper.
    for (let i = 1; i < MISSIONS.length; i++) {
      assert.equal(await p.textContent('nav [aria-current]'), String(i + 1));
      if (i === 5) { await lance('5'); assert.match(await p.textContent('#console'), /55/); assert.match(await p.textContent('#verdict'), /il faut afficher 10/); await photo('3-mission-6'); }
      await pose(SOLUTIONS[i]); await p.waitForTimeout(100);
      assert.equal(await python(), MISSIONS[i].solution, 'mission ' + (i + 1) + ' : le Python écrit par les blocs');
      await lance(...(await p.evaluate(() => actuelle.essais[0])));
      assert.match(await p.textContent('#verdict'), /Réussi/, 'mission ' + (i + 1));
      if (i === 6) await photo('4-mission-7');
      await p.click('#verdict .btn');
    }
    // Atelier libre : la ligne et le bloc se répondent, les parenthèses, l'erreur de Python sur sa ligne, une variable à soi.
    await pose([{ mettre: 'score', a: { calcul: [{ calcul: [2, '+', 3] }, '*', 4] } }, { afficher: { calcul: ['Score : ', '+', V('score')] } }]); await p.waitForTimeout(100);
    assert.equal(await python(), 'score = (2 + 3) * 4\nprint("Score : " + score)');
    await p.click('#python li:nth-child(1) button'); assert.equal(await p.evaluate(() => document.querySelector('#blocs .montre').dataset.id === ws.getBlocksByType('mettre')[0].id), true);
    await p.evaluate(() => Blockly.common.setSelected(ws.getBlocksByType('afficher')[0])); await p.waitForTimeout(100);
    assert.equal(await p.evaluate(() => [...document.querySelectorAll('#python button')].findIndex(x => x.classList.contains('montre'))), 1, 'le bloc choisi montre sa ligne');
    await lance(); assert.match(await p.textContent('#console'), /TypeError/); assert.equal(await p.locator('#python li:nth-child(2) .panne').count(), 1);
    await photo('5-atelier-libre');
    await p.locator('.blocklyFlyoutButton').click(); await p.fill('#nom', 'mon score'); await p.click('#nommer .btn'); assert.match(await p.textContent('#nom-non'), /pas d'espace/);
    await p.fill('#nom', 'bonus'); await p.press('#nom', 'Enter'); await p.waitForTimeout(300);
    assert.ok(await p.evaluate(() => ws.getVariableMap().getAllVariables().some(v => v.getName() === 'bonus')), 'la variable créée');
    // Le travail revient après un rechargement, « Recommencer » le remet à zéro.
    await p.reload(); assert.match(await python(), /^score = \(2 \+ 3\)/); assert.equal(await p.locator('nav .fait').count(), 7);
    await p.click('#b-zero'); assert.equal(await p.textContent('#b-zero'), 'Tout effacer ?'); assert.match(await python(), /^score/, 'un seul clic n\'efface rien');
    await p.click('#b-zero'); assert.equal(await python(), ''); assert.equal(await p.textContent('#b-zero'), 'Recommencer');
    await p.goto(base + '/python-blocs/atelier/index.html#m=5'); await p.reload(); assert.equal(await p.textContent('nav [aria-current]'), '✓ 5', 'l\'adresse #m=5 ouvre la mission 5');
    // La série « si… sinon » (Python 04), à son adresse.
    await p.goto(base + '/python-blocs/atelier/index.html?serie=si'); assert.match(await p.textContent('h1'), /si… sinon/); assert.equal(await p.locator('nav .fait').count(), 0);
    await p.evaluate(() => Blockly.serialization.blocks.append({ type: 'afficher', x: 300, y: 200 }, ws)); await p.click('#executer');
    assert.match(await p.textContent('#verdict'), /pas accrochés/);
    for (let i = 0; i < MISSIONS_SI.length; i++) {
      assert.equal(await p.textContent('nav [aria-current]'), String(i + 1));
      if (i === 1) { await pose([PIECES, { si: { compare: [V('pieces'), '>=', 5] }, alors: [] }]); await p.waitForTimeout(100); await p.click('#executer'); assert.match(await p.textContent('#verdict'), /« si » est vide à la ligne 3/); }
      if (i === 2) { await lance('3'); assert.match(await p.textContent('#verdict'), /Quand on tape 7, il faut afficher Bonus ! puis Fin du tour\. Ton programme affiche Bonus !\./); }
      if (i === 4) { await lance('5'); assert.match(await p.textContent('#console'), /Vies : -2/); assert.match(await p.textContent('#verdict'), /il faut afficher Game over/); await photo('6-si-reparer'); }
      await pose(SOLUTIONS_SI[i]); await p.waitForTimeout(100);
      assert.equal(await python(), MISSIONS_SI[i].solution, 'si, mission ' + (i + 1) + ' : le Python écrit par les blocs');
      await lance(...(await p.evaluate(() => actuelle.essais[0])));
      assert.match(await p.textContent('#verdict'), /Réussi/, 'si, mission ' + (i + 1));
      if (i === 3) { await p.evaluate(() => Blockly.common.setSelected(ws.getBlocksByType('si_sinon')[0])); await p.waitForTimeout(100); assert.equal(await p.locator('#python .montre').count(), 2, 'le « si » montre sa ligne if et sa ligne else'); await photo('7-si-sinon'); }
      await p.click('#verdict .btn');
    }
    await pose([{ afficher: { compare: [{ compare: [1, '<', 2] }, '==', { calcul: [1, '+', 1] }] } }]); await p.waitForTimeout(100);
    assert.equal(await python(), 'print((1 < 2) == 1 + 1)');
    assert.deepEqual(erreurs, []);
    console.log('OK : les deux séries de missions et l\'atelier libre joués dans Chromium.');
  } finally { await nav.close(); serveur.close(); }
})().catch(e => { console.error(e); process.exit(1); });
