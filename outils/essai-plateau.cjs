/* Le plateau de la classe (Vincent, 13/12/2026), joué dans Chromium.
   Le poste : la partie arrive par moment() (m.pl), plateau.js se charge, l'élève choisit son personnage (ceux qui sont
   pris sont grisés), répond à ses défis (un essai chacun) et voit son pion avancer ; la partie refermée disparaît.
   Le tableau : Plateau.tableau montre les personnages sans les noms, la porte et « Prénom a trouvé ».
   node outils/essai-plateau.cjs [dossier des captures]   (demande Playwright) */
// Après une réponse, le défi suivant attend « 🎯 Je suis prêt » (20 s pour souffler) : l'essai passe la pause.
const pret = async (pg) => { await pg.waitForSelector('#sq-pl .pl-pret, #sq-pl .pl-defi input:not([style*="none"]), #sq-pl .pl-mises', { state: 'attached' });
  await pg.evaluate(() => { const b = document.querySelector('#sq-pl .pl-pret'); if (b) { b.disabled = false; b.click(); } }); };
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const racine = path.join(__dirname, '..'), captures = process.argv[2] || '';
const types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css' };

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
    const poste = await nav.newPage({ viewport: { width: 1280, height: 800 } });
    const erreurs = []; poste.on('pageerror', e => erreurs.push(String(e)));
    await sert(poste, '<!doctype html><meta charset="utf-8"><div class="page"><header>Fiche</header><p>Le cours</p></div>'
      + '<script src="https://root75.github.io/campin-public/pas-a-pas/sequence-eleve.js"></script>');
    await poste.addInitScript(() => {
      // Un petit serveur : mêmes réponses que Code.gs (plEtat_), deux défis, la réponse attendue est « feu » puis « 32 ».
      window.appels = []; window.pl = { id: 'p1' };
      const S = { perso: '', bonnes: 0, n: 0 }, autres = [{ p: '🐼', c: 4 }, { p: '🦉', c: 10 }, { p: '🐙', c: 2 }];
      window.autrePoste = () => { S.n++; };
      const defis = [{ genre: 'Énigme', q: 'Je grandis quand on me nourrit. Qui suis-je ?', r: 'feu' }, { genre: 'Suite', q: 'Quel nombre vient ensuite ? 2, 4, 8, 16, …', r: '32' }];
      const etat = () => ({ id: 'p1', perso: S.perso, persos: ['🦊', '🐼', '🦉', '🐙', '🦖'], pris: autres.map(x => x.p), cases: 30, portes: [10, 20], case: S.bonnes,
        bonnes: S.bonnes, cles: 16 + S.bonnes, porte: { c: 10, besoin: 28 }, carte: 'voisin', double: false,
        pions: autres.concat(S.perso ? [{ p: S.perso, c: S.bonnes }] : []), reste: defis.length - S.n,
        defi: S.perso && S.n < defis.length ? { k: S.n + 1, total: defis.length, genre: defis[S.n].genre, q: defis[S.n].q } : null });
      const reponses = { moment: () => window.pl ? { type: 'atelier', plafond: null, pl: window.pl } : { type: 'atelier', plafond: null, repos: true },
        plateauMoi: () => etat(),
        plateauPerso: (c, p) => { window.appels.push(['perso', p]); S.perso = p; return etat(); },
        plateauReponse: (c, id, k, rep) => { window.appels.push(['reponse', id, k, rep]); const d = defis[S.n], juste = rep.toLowerCase() === d.r; S.n++; if (juste) S.bonnes++;
          return { juste, attendu: juste ? '' : d.r, avance: juste ? 1 : 0, etat: etat() }; } };
      const run = () => { let ok = () => {}, non = () => {}; const p = new Proxy({}, { get: (_, k) => k === 'withSuccessHandler' ? f => { ok = f; return p; }
        : k === 'withFailureHandler' ? f => { non = f; return p; } : (...a) => setTimeout(() => {
          if (window.coupure === k) return non(new Error('Hors connexion'));
          const r = reponses[k] ? reponses[k](...a) : null;
          if (window.coupure === 'après' && k === 'plateauReponse') return non(new Error('Retour perdu'));
          ok(r);
        }, 0) }); return p; };
      window.google = { script: { get run(){ return run(); } } };
      window.PAS_A_PAS = { cours: 'rat-de-ville-6', envoie: () => {} };
    });
    await poste.goto('https://root75.github.io/campin-public/essai.html');
    await poste.waitForSelector('#sq-pl .pl-persos button');
    assert.equal(await poste.locator('#sq-pl .pl-persos button').count(), 5);
    assert.equal(await poste.locator('#sq-pl .pl-persos button:disabled').count(), 3, 'les personnages pris sont grisés');
    assert.equal(await poste.locator('#sq-pl .pl-defi').count(), 0, 'pas de défi avant le personnage');
    if (captures) await poste.screenshot({ path: path.join(captures, 'Plateau - poste - choix du personnage.png') });
    await poste.locator('#sq-pl .pl-persos button', { hasText: '🦊' }).click();
    await poste.waitForSelector('#sq-pl .pl-defi input');
    assert.match(await poste.locator('#sq-pl .pl-note').textContent(), /🦊 Tu es à la case 0 sur 30/);
    assert.equal(await poste.locator('#sq-pl .pl-case').count(), 31, 'départ + 30 cases');
    assert.equal(await poste.locator('#sq-pl .pl-pion').count(), 4); assert.equal(await poste.locator('#sq-pl .pl-pion.pl-moi').count(), 1);
    assert.match(await poste.locator('#sq-pl .pl-genre').textContent(), /Énigme/);
    assert.match(await poste.locator('#sq-pl .pl-cote').textContent(), /entraide/);
    assert.match(await poste.locator('#sq-pl .pl-cote').textContent(), /16 clés sur 28/);
    // Le plateau se découvre : au-delà du personnage le plus avancé de la classe (case 10), les cases sont cachées,
    // les cases cadeau se devinent ; les portes et l'arrivée restent visibles.
    assert.equal(await poste.locator('#sq-pl .pl-case.pl-cachee').count(), 18, 'cases 11 à 29, sans la porte de la case 20');
    assert.equal(await poste.locator('#sq-pl .pl-case.pl-cadeau-ferme').count(), 6);
    assert.equal(await poste.locator('#sq-pl .pl-case.pl-cachee .pl-pion').count(), 0);
    if (captures) await poste.screenshot({ path: path.join(captures, 'Plateau - poste - un defi.png') });
    // Un champ vide ne part pas ; une bonne réponse fait avancer ; la mauvaise montre la réponse attendue.
    await poste.locator('#sq-pl .pl-defi button').click();
    assert.equal((await poste.evaluate(() => window.appels)).length, 1);
    await pret(poste); await poste.fill('#sq-pl .pl-defi input', 'Feu'); await poste.keyboard.press('Enter');
    // Le dé roule d'abord (suspense), puis tombe sur le vrai nombre de cases donné par le serveur.
    await poste.waitForSelector('.pl-des .pl-de');
    await poste.waitForFunction(() => /Tu avances de 1 case !/.test((document.querySelector('.pl-des') || {}).textContent || ''));
    assert.equal(await poste.locator('.pl-des .pl-de-chiffre').first().textContent(), '1', 'le dé posé montre 1');
    if (captures) await poste.screenshot({ path: path.join(captures, 'Plateau - poste - le de.png') });
    await poste.waitForSelector('#sq-pl .pl-retour.pl-ok:not(.pl-dans)', { state: 'attached' });
    assert.equal(await poste.locator('.pl-des').count(), 0, 'le dé s\'efface tout seul');
    assert.match(await poste.locator('#sq-pl .pl-retour.pl-ok:not(.pl-dans)').textContent(), /avances de 1 case/);
    assert.equal(await poste.locator('.pl-confettis').count(), 1, 'une bonne réponse : des confettis');
    assert.equal(await poste.locator('#sq-pl .pl-pion.pl-moi.pl-arrive').count(), 1, 'le pion saute sur sa nouvelle case');
    assert.match(await poste.locator('#sq-pl .pl-note').textContent(), /case 1 sur 30/);
    assert.match(await poste.locator('#sq-pl .pl-genre').textContent(), /Suite/);
    await pret(poste); await poste.fill('#sq-pl .pl-defi input', '31'); await poste.keyboard.press('Enter');
    await poste.waitForSelector('#sq-pl .pl-retour.pl-non:not(.pl-dans)', { state: 'attached' });
    assert.match(await poste.locator('#sq-pl .pl-retour.pl-non:not(.pl-dans)').textContent(), /La réponse était : 32/);
    assert.equal(await poste.locator('#sq-pl .pl-defi').count(), 0);
    assert.match(await poste.locator('#sq-pl .pl-cote').textContent(), /Tous tes défis sont joués/);
    assert.deepEqual(await poste.evaluate(() => window.appels), [['perso', '🦊'], ['reponse', 'p1', 1, 'Feu'], ['reponse', 'p1', 2, '31']]);
    // Fini, il reste dans le jeu (pas de bouton pour en sortir) ; le professeur referme : le plateau disparaît.
    assert.equal(await poste.locator('#sq-pl .pl-cote .pl-b').count(), 0);
    await poste.evaluate(() => { window.pl = null; });
    await poste.waitForSelector('#sq-pl', { state: 'detached', timeout: 15000 });
    assert.deepEqual(erreurs, []);

    // Coupure avant l'enregistrement, puis perte du retour après l'enregistrement.
    await poste.reload();
    await poste.locator('#sq-pl .pl-persos button', { hasText: '🦊' }).click();
    const champ = poste.locator('#sq-pl .pl-defi input'), reprendre = poste.locator('#sq-pl .pl-reprendre');
    await champ.fill('Feu');
    await poste.evaluate(() => { window.coupure = 'plateauReponse'; });
    await champ.press('Enter');
    await poste.waitForSelector('#sq-pl .pl-erreur');
    assert.equal(await reprendre.count(), 1, 'on peut reprendre sans recharger la fiche');
    await poste.evaluate(() => { window.coupure = 'plateauMoi'; });
    await reprendre.click();
    await poste.waitForSelector('#sq-pl .pl-reprendre:enabled');
    await poste.evaluate(() => { window.coupure = 'après'; });
    await reprendre.click();
    assert.equal(await champ.inputValue(), 'Feu', 'le même défi conserve le brouillon');
    await champ.press('Enter');
    await reprendre.click();
    await poste.waitForSelector('#sq-pl .pl-genre');
    assert.match(await poste.locator('#sq-pl .pl-genre').textContent(), /Suite/);
    await pret(poste);
    assert.equal(await champ.inputValue(), '', 'le défi suivant est vierge');
    assert.deepEqual(await poste.evaluate(() => window.appels), [['perso', '🦊'], ['reponse', 'p1', 1, 'Feu']]);
    assert.deepEqual(erreurs, []);
    // Même case, mais défi déjà joué ailleurs. Le poste doit rattraper le serveur.
    await poste.reload();
    await poste.locator('#sq-pl .pl-persos button', { hasText: '🦊' }).click();
    await champ.fill('brouillon');
    await poste.evaluate(() => { window.autrePoste(); window.Plateau.relire(); });
    await poste.locator('#sq-pl .pl-genre', { hasText: 'Suite' }).waitFor({ timeout: 5000 });
    assert.equal(await champ.inputValue(), '');
    assert.deepEqual(erreurs, []);
    await poste.close();

    /* ----- Le tableau ----- */
    const tableau = await nav.newPage({ viewport: { width: 1600, height: 900 } });
    await sert(tableau, '<!doctype html><meta charset="utf-8"><script src="https://root75.github.io/campin-public/pas-a-pas/plateau.js"></script>');
    await tableau.goto('https://root75.github.io/campin-public/essai.html');
    await tableau.evaluate(() => {
      window.appels = []; window.ouvert = true;
      const persos = ['🦊', '🐼', '🦉', '🐙', '🦖', '🐝', '🐢', '🦄', '🐧', '🦁', '🐸', '🦋', '🐬', '🦔', '🦜', '🐞', '🦀', '🦩', '🐳', '🦥'];
      const serveur = (fn, ...a) => { window.appels.push([fn, ...a]);
        if (fn === 'arreterPlateau') { window.ouvert = false; return Promise.resolve(true); }
        return Promise.resolve(window.ouvert ? { id: 'p1', cases: 30, portes: [10, 20], cles: 131, porte: { c: 10, besoin: 140 }, joueurs: 20, presents: 18, carte: 'tire', tire: 'Martin',
          pions: persos.map((p, k) => ({ p, c: Math.min(10, 3 + (k * 7) % 9) })), fil: [{ prenom: 'Martin', n: 2, t: 2 }, { prenom: 'Lina', n: 1, t: 1 }] } : { ferme: true }); };
      Plateau.tableau({ classes: ['1C'], serveur, erreur: e => { window.erreurVue = String(e); } });
    });
    await tableau.waitForSelector('#pl-ensemble .pl-bandeau span');
    assert.equal(await tableau.locator('#pl-ensemble .pl-pion').count(), 20);
    assert.equal(await tableau.locator('#pl-ensemble .pl-pion.pl-moi').count(), 0);
    assert.match(await tableau.locator('#pl-ensemble .pl-note').textContent(), /18 joueurs aujourd'hui/);
    assert.ok(!/clés/.test(await tableau.locator('#pl-ensemble .pl-note').textContent()), 'plus de total de clés');
    assert.match(await tableau.locator('#pl-ensemble .pl-cote').textContent(), /Tiré au sort : Martin/);
    assert.match(await tableau.locator('#pl-ensemble .pl-porte-cles').textContent(), /🔑 131 sur 140/, 'les clés sur la porte');
    assert.equal(await tableau.locator('#pl-ensemble .pl-bandeau span').textContent(), '✅ Martin a trouvé 2 défis', 'une info à la fois dans le bandeau');
    assert.match(await tableau.locator('#pl-ensemble .pl-bandeau').getAttribute('data-tout'), /Lina a trouvé/);
    assert.ok(!/@/.test(await tableau.locator('#pl-ensemble .pl-plateau').textContent()), 'aucun nom ni adresse sur le plateau');
    assert.equal(await tableau.locator('#pl-ensemble .pl-case.pl-porte').count(), 2);
    assert.equal(await tableau.locator('#pl-ensemble .pl-case.pl-porte.pl-ouverte').count(), 0);
    // Rien ne déborde de l'écran projeté.
    assert.ok(await tableau.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'pas de défilement horizontal');
    if (captures) await tableau.screenshot({ path: path.join(captures, 'Plateau - tableau.png') });
    await tableau.locator('#pl-ensemble .pl-b', { hasText: 'Arrêter sur les postes' }).click();
    await tableau.waitForSelector('#pl-ensemble', { state: 'detached' });
    assert.deepEqual((await tableau.evaluate(() => window.appels)).pop(), ['arreterPlateau', ['1C']]);

    /* ----- La page d'essai (plateau/) : trois bonnes réponses mènent à la case cadeau n° 3, qui s'ouvre au clic ; puis la fusée et le trou ----- */
    const essai = await nav.newPage({ viewport: { width: 1280, height: 800 } });
    const erreursEssai = []; essai.on('pageerror', e => erreursEssai.push(String(e)));
    await sert(essai, '');
    await essai.addInitScript(() => { try { localStorage.setItem('plateau-essai-prof', '1'); } catch (e) {} });   // la page d'essai est réservée au poste du professeur
    await essai.addInitScript(() => { window.PL_DES = [1, 1, 1, 5, 4, ...Array(54).fill(1)]; window.PL_CLAN_MS = 1; });   // le clan placé tout de suite : les défis d'abord, les clans plus bas   // des dés à 1 : les cases attendues restent sûres
    await essai.goto('https://root75.github.io/campin-public/plateau/index.html?mise6=1&vue=eleve');
    await essai.locator('#sq-pl .pl-persos button:not(:disabled)').first().click();
    for (const r of ['soleil', '50', '21']) {
      await pret(essai); await essai.waitForSelector('#sq-pl .pl-defi input:not(:disabled)');
      await pret(essai); await essai.fill('#sq-pl .pl-defi input', r); await essai.keyboard.press('Enter');
      await essai.waitForSelector('#sq-pl .pl-retour.pl-ok:not(.pl-dans)', { state: 'attached' });
    }
    await essai.waitForSelector('#sq-pl .pl-cadeau button');
    assert.match(await essai.locator('#sq-pl .pl-note').textContent(), /case 3 sur 60/);
    assert.match(await essai.locator('#sq-pl .pl-note').textContent(), /🎒 Ton sac : 1 accessoire/, 'un accessoire à la 3e bonne réponse');
    assert.ok(await essai.locator('#sq-pl .pl-pion.pl-moi .pl-acc').count() === 1, 'il se voit sur le personnage');
    if (captures) await essai.screenshot({ path: path.join(captures, 'Plateau - poste - case cadeau.png') });
    await essai.locator('#sq-pl .pl-cadeau button').click({ force: true });   // le cadeau se balance : jamais « stable »
    assert.match(await essai.locator('#sq-pl .pl-cadeau .pl-fait').textContent(), /pieuvre/);
    // Un petit mot à un camarade : un clic sur son personnage, un mot tout fait ; pas de champ de texte libre.
    await essai.locator('#sq-pl .pl-pion:not(.pl-moi)').first().click({ force: true });
    await essai.waitForSelector('.pl-mots-bulle button:not(.pl-mots-x)');
    assert.match(await essai.locator('.pl-mots-bulle .pl-mots-nom').textContent(), /^\S+ [A-ZÉ][a-zé]+$/, 'son prénom en grand (Vincent, 16/12)');
    assert.equal(await essai.locator('.pl-mots-bulle button:not(.pl-mots-x)').count(), 6);
    assert.equal(await essai.locator('.pl-mots-bulle input, .pl-mots-bulle textarea').count(), 0);
    await essai.locator('.pl-mots-bulle button:not(.pl-mots-x)').nth(1).click();
    await essai.waitForFunction(() => /Envoyé à/.test((document.querySelector('.pl-mots-bulle') || {}).textContent || ''));
    await essai.waitForSelector('.pl-mots-bulle', { state: 'detached' });
    // La suite de la partie : la fusée de la case 8 (deux cases de plus), puis le trou de la case 14 (deux en arrière).
    // Un défi à image (Vincent, 21/12/2026) : le drapeau s'affiche sous la question.
    await pret(essai); await essai.waitForSelector('#sq-pl .pl-defi .pl-fig-drapeau img');
    assert.match(await essai.locator('#sq-pl .pl-defi .pl-fig-drapeau img').getAttribute('src'), /jeux\/drapeaux\/img\/belgique\.png$/);
    if (captures) await essai.screenshot({ path: path.join(captures, 'Plateau - poste - defi a image.png') });
    await essai.fill('#sq-pl .pl-defi input', 'Belgique'); await essai.keyboard.press('Enter');
    await essai.waitForSelector('#sq-pl .pl-effet');
    assert.match(await essai.locator('#sq-pl .pl-effet').textContent(), /fusée/);
    assert.match(await essai.locator('#sq-pl .pl-note').textContent(), /case 10 sur 60/);
    // Un camarade (imaginaire) m'a écrit : le mot glisse en bas de l'écran, signé de son personnage.
    await essai.waitForSelector('#sq-pl .pl-toast:not(.pl-bulle)');
    assert.match(await essai.locator('#sq-pl .pl-toast:not(.pl-bulle)').first().textContent(), /^💌 \S+ [A-ZÉ][a-zé]+ t'envoie : /, 'le personnage et le prénom');
    assert.equal(await essai.locator('#sq-pl .pl-case.pl-speciale').count() >= 1, true, 'la fusée découverte se voit sur sa case');
    await pret(essai); await essai.waitForSelector('#sq-pl .pl-defi input:not(:disabled)');
    await pret(essai); await essai.fill('#sq-pl .pl-defi input', 'pomme'); await essai.keyboard.press('Enter');
    await essai.waitForFunction(() => /trou/.test((document.querySelector('#sq-pl .pl-effet') || {}).textContent || ''));
    assert.match(await essai.locator('#sq-pl .pl-note').textContent(), /case 12 sur 60/);
    if (captures) await essai.screenshot({ path: path.join(captures, 'Plateau - poste - case speciale.png') });
    // « Combien tu mises ? » : le genre d'abord, trois mises, la question seulement après ; 🔥 = le dé + 2 cases.
    await pret(essai); await essai.waitForSelector('#sq-pl .pl-mises button');
    assert.equal(await essai.locator('#sq-pl .pl-mises button').count(), 3);
    assert.equal(await essai.locator('#sq-pl .pl-defi input').count(), 0, 'pas de question avant la mise');
    if (captures) await essai.screenshot({ path: path.join(captures, 'Plateau - poste - combien tu mises.png') });
    await essai.locator('#sq-pl .pl-mises button', { hasText: 'Corsé' }).click();
    await pret(essai); await essai.waitForSelector('#sq-pl .pl-defi input:not(:disabled)');
    assert.match(await essai.locator('#sq-pl .pl-defi').textContent(), /ta mise : 🔥 Corsé/);
    const q6 = await essai.locator('#sq-pl .pl-defi .pl-q').textContent();
    await pret(essai); await essai.fill('#sq-pl .pl-defi input', /angles/.test(q6) ? '180' : /Canada/.test(q6) ? 'Ottawa' : 'faites'); await essai.keyboard.press('Enter');
    await essai.waitForSelector('#sq-pl .pl-retour.pl-ok:not(.pl-dans)', { state: 'attached' });
    assert.match(await essai.locator('#sq-pl .pl-retour.pl-ok:not(.pl-dans)').textContent(), /Ta mise 🔥 Corsé rapporte \+2/);
    assert.match(await essai.locator('#sq-pl .pl-note').textContent(), /case 15 sur 60/);
    // Le prénom d'un camarade au survol de son personnage (sur le poste seulement).
    assert.match(await essai.locator('#sq-pl .pl-pion:not(.pl-moi)').first().getAttribute('title'), /^\S+ [A-ZÉ][a-zé]+$/);
    assert.match(await essai.locator('#sq-pl .pl-note').textContent(), /Monde de la semaine : /);
    // Les mini-jeux : la mini-grille corrigée (trois mots), puis la course (sans sauter, on perd ses trois vies).
    await essai.goto('https://root75.github.io/campin-public/plateau/index.html?mise6=1&vue=eleve&jeu=grille');
    await essai.waitForSelector('#sq-pl .pl-jeu button');
    const caseAvant = Number((await essai.locator('#sq-pl .pl-note').textContent()).match(/case (\d+)/)[1]);
    await essai.locator('#sq-pl .pl-jeu button').click({ force: true });   // le bouton palpite : jamais « stable »
    await essai.waitForSelector('.pl-mini .pl-lettres input');
    assert.equal(await essai.locator('.pl-mini .pl-ligne').count(), 3);
    await essai.waitForTimeout(700);   // la boîte entre en s'agrandissant (0,45 s) : un clic pendant l'entrée tombe à côté de la case
    for (const [i, mot] of ['chat', 'lune', 'cle'].entries())
      { await essai.locator('.pl-mini .pl-ligne').nth(i).locator('input').nth(1).click({ force: true }); await essai.keyboard.type(mot.slice(1), { delay: 30 }); }   // comme un élève : la case suivante prend le focus
    if (captures) await essai.screenshot({ path: path.join(captures, 'Plateau - poste - mini-grille.png') });
    const valeurs = await essai.$$eval('.pl-mini .pl-lettres input', l => l.map(x => x.value).join(''));
    assert.equal(valeurs.toLowerCase(), 'chatlunecle', 'les lettres sont dans la grille');
    await essai.locator('.pl-mini .pl-b').click();
    await essai.waitForSelector('#sq-pl .pl-retour:not(.pl-dans)', { state: 'attached' });
    assert.match(await essai.locator('#sq-pl .pl-retour.pl-ok:not(.pl-dans)').textContent(), /Mini-jeu réussi/);
    assert.match(await essai.locator('#sq-pl .pl-note').textContent(), new RegExp('case ' + (caseAvant + 1) + ' '));
    assert.equal(await essai.locator('#sq-pl .pl-jeu').count(), 0, 'un seul essai');
    // Crée ton perso (15/12/2026) : l'atelier, un choix, « C'est moi ! » : le perso dessiné remplace l'émoji sur le plateau.
    await essai.locator('#sq-pl .pl-btn-atelier').click();
    await essai.waitForSelector('.pl-atelier .pl-at-ligne');
    assert.equal(await essai.locator('.pl-atelier .pl-at-ligne').count(), 8, 'huit couches');
    await essai.locator('.pl-atelier .pl-at-ligne').nth(7).locator('button').nth(1).click();   // les lunettes
    await essai.locator('.pl-atelier .pl-at-actions button', { hasText: "C'est moi" }).click();
    await essai.waitForSelector('#sq-pl .pl-pion.pl-moi.pl-a-av svg.pl-av', { state: 'attached' });
    assert.equal(await essai.locator('.pl-atelier').count(), 0);
    // La pause d'aide (16/12/2026) : pas de défi ; « Aider » les camarades du clan d'abord, puis l'île et le personnage.
    await essai.goto('https://root75.github.io/campin-public/plateau/index.html?mise6=1&vue=eleve&aide=1');
    await essai.waitForSelector('#sq-pl .pl-pause-aide');
    assert.match(await essai.locator('#sq-pl .pl-pause-aide').textContent(), /Pause d'aide · encore 3 min.*Aider .*Mon personnage/s);
    assert.equal(await essai.locator('#sq-pl .pl-defi.pl-action').count(), 0, 'pas de défi pendant la pause d\'aide');
    if (captures) await essai.screenshot({ path: path.join(captures, 'Plateau - poste - pause d aide.png') });
    await essai.evaluate(() => Object.keys(localStorage).forEach(k => { try { const v = JSON.parse(localStorage.getItem(k)); if (v && 'pa' in v) { v.pa = 0; localStorage.setItem(k, JSON.stringify(v)); } } catch (_) {} }));   // la pause finie pour la suite
    // La porte-énigme du clan (15/12/2026) : la porte dessinée avec son cadenas, le pion qui attend devant, mon indice ;
    // le mot de passe ouvre la porte pour tout le clan.
    await essai.goto('https://root75.github.io/campin-public/plateau/index.html?mise6=1&vue=eleve&porte=1');
    await essai.waitForSelector('#sq-pl .pl-gauche .pl-enigme .pl-en-porte');
    await essai.waitForSelector('#sq-pl .pl-cote .pl-en-va');   // le raccourci vers l'énigme, en haut à droite
    // Une seule carte, tout le clan (16/12/2026) : mon indice, celui du camarade arrivé, et « pas encore là » pour qui manque.
    assert.match(await essai.locator('#sq-pl .pl-enigme').textContent(), /La porte du clan.*🔐 Le mot de passe est un fruit\..*Toi : « Je suis jaune\. ».*« Je suis courbé\. ».*pas encore là \(case 6\/20\)/s);
    assert.ok(!/en commun/.test(await essai.locator('#sq-pl .pl-enigme').textContent()), 'plus de « mettre en commun »');
    assert.equal(await essai.locator('#sq-pl .pl-case.pl-porte .pl-cadenas').count(), 1, 'la porte fermée a son cadenas');
    assert.equal(await essai.locator('#sq-pl .pl-pion.pl-moi.pl-devant').count(), 1, 'mon pion attend devant la porte');
    await essai.fill('#sq-pl .pl-enigme input', 'Banane'); await essai.locator('#sq-pl .pl-enigme form button').click();
    await essai.waitForFunction(() => !document.querySelector('#sq-pl .pl-enigme'));
    // La conquête : la porte ouverte colore une zone de plus aux couleurs du clan (deux zones au départ dans l'essai).
    await essai.waitForFunction(() => document.querySelectorAll('#sq-pl .pl-plateau .pl-case.pl-terr').length >= 15);
    assert.ok(await essai.locator('#sq-pl .pl-terr-dr').count() >= 3, 'un drapeau par zone conquise');
    // Le mini-jeu réussi donne un costume : le personnage le porte, et la garde-robe le propose.
    await essai.waitForSelector('#sq-pl .pl-pion.pl-moi.pl-skin', { state: 'attached' });
    await essai.locator('#sq-pl .pl-btn-atelier').click();   // « 🎨 Mon personnage » : l'apparence, le sac, les costumes
    await essai.waitForSelector('.pl-atelier .pl-at-extras');
    assert.ok(await essai.locator('.pl-atelier .pl-sac').filter({ hasText: 'Tes costumes' }).count() >= 1, 'la garde-robe');
    // L'éditeur de pixels : on part de son personnage, on peint, on remplit, on change de costume, on enregistre.
    await essai.locator('.pl-atelier .pl-px-ouvre').click();
    await essai.waitForSelector('.pl-px-grille');
    assert.equal(await essai.locator('.pl-px-grille > div').count(), 256, '16 × 16 pixels');
    assert.ok(await essai.evaluate(() => [...document.querySelectorAll('.pl-px-grille > div')].filter(c => c.style.background).length > 60), 'on part de son personnage');
    await essai.locator('.pl-px-pal button').nth(17).click();
    for (const i of [0, 1, 2, 16, 32]) await essai.locator('.pl-px-grille > div').nth(i).click();
    await essai.locator('.pl-px-outils button', { hasText: 'Remplir' }).click(); await essai.locator('.pl-px-pal button').nth(20).click();
    await essai.locator('.pl-px-outils button', { hasText: 'Remplir' }).click(); await essai.locator('.pl-px-grille > div').nth(255).click();
    if (captures) await essai.screenshot({ path: path.join(captures, 'Plateau - poste - editeur de pixels.png') });
    await essai.locator('.pl-px-cost button').nth(1).click(); await essai.locator('.pl-px-cost button').nth(0).click();
    await essai.locator('.pl-px-ed .pl-b', { hasText: 'Enregistrer' }).click();
    await essai.waitForFunction(() => !document.querySelector('.pl-px-ed'));
    assert.match(await essai.evaluate(() => JSON.stringify(localStorage)), /px:/, 'le dessin est gardé');
    await essai.goto('https://root75.github.io/campin-public/plateau/index.html?mise6=1&vue=eleve&jeu=course');
    await essai.locator('#sq-pl .pl-jeu button').click({ force: true });   // le bouton palpite : jamais « stable »
    await essai.waitForSelector('.pl-mini canvas');
    if (captures) { await essai.waitForTimeout(3500); await essai.screenshot({ path: path.join(captures, 'Plateau - poste - la course.png') }); }
    await essai.waitForSelector('#sq-pl .pl-retour.pl-non:not(.pl-dans)', { timeout: 30000, state: 'attached' });
    assert.match(await essai.locator('#sq-pl .pl-retour.pl-non:not(.pl-dans)').textContent(), /Pas cette fois/);
    // Les paires : on retourne tout, paire par paire (le test lit les motifs), et le jeu se gagne.
    await essai.goto('https://root75.github.io/campin-public/plateau/index.html?mise6=1&vue=eleve&jeu=paires');
    await essai.locator('#sq-pl .pl-jeu button').click({ force: true });
    await essai.waitForSelector('.pl-paires .pl-carte-jeu');
    assert.equal(await essai.locator('.pl-paires .pl-carte-jeu').count(), 12);
    const motifs = await essai.$$eval('.pl-paires .pl-carte-jeu', l => l.map(c => c.dataset.m));
    for (const m of [...new Set(motifs)]) { const ix = motifs.map((x, i) => x === m ? i : -1).filter(i => i >= 0);
      for (const i of ix) await essai.locator('.pl-paires .pl-carte-jeu').nth(i).click(); }
    if (captures) await essai.screenshot({ path: path.join(captures, 'Plateau - poste - les paires.png') });
    await essai.waitForSelector('#sq-pl .pl-retour.pl-ok', { timeout: 20000, state: 'attached' });
    // Les trois pareils : la grille 6 × 6 s'ouvre sans alignement tout fait.
    await essai.goto('https://root75.github.io/campin-public/plateau/index.html?mise6=1&vue=eleve&jeu=trois');
    await essai.locator('#sq-pl .pl-jeu button').click({ force: true });
    await essai.waitForSelector('.pl-trois .pl-piece');
    assert.equal(await essai.locator('.pl-trois .pl-piece').count(), 36);
    // Premier clic : ses voisines brillent, les autres sont grisées (Vincent, 16/12/2026 : « ils comprenaient pas »).
    await essai.locator('.pl-trois .pl-piece').nth(7).click();
    assert.equal(await essai.locator('.pl-trois .pl-voisine').count(), 4, 'quatre voisines');
    assert.equal(await essai.locator('.pl-trois .pl-loin').count(), 31);
    await essai.locator('.pl-trois .pl-piece').nth(7).click();
    assert.equal(await essai.locator('.pl-trois .pl-voisine').count(), 0, 'second clic sur la même : annulé');
    if (captures) await essai.screenshot({ path: path.join(captures, 'Plateau - poste - les trois pareils.png') });
    // 🤫 Tant qu'on n'a pas le silence, pas de défi (Vincent, 17/12/2026) : le grand chut attend le « Continuer » du professeur.
    await essai.goto('https://root75.github.io/campin-public/plateau/index.html?mise6=1&vue=eleve&chut=1');
    await essai.waitForSelector('#sq-pl .pl-chut-carte');
    assert.equal(await essai.locator('#sq-pl .pl-defi form').count(), 0, 'pas de défi pendant le chut');
    if (captures) await essai.screenshot({ path: path.join(captures, 'Plateau - poste - chut.png') });
    // Pendant les défis, il n'y a que le défi (Vincent, 17/12/2026) : ni clan, ni chat, ni boîte à idées.
    await essai.goto('https://root75.github.io/campin-public/plateau/index.html?mise6=1&vue=eleve');
    await essai.waitForSelector('#sq-pl .pl-que-defi .pl-defi');
    assert.equal(await essai.locator('#sq-pl .pl-idee .pl-env').isVisible(), false, 'boîte à idées cachée pendant les défis');
    // La boîte à idées, au moment d'aide : l'enveloppe, une idée, merci ; une seule par partie.
    await essai.goto('https://root75.github.io/campin-public/plateau/index.html?mise6=1&vue=eleve&aide=1');
    await essai.waitForSelector('#sq-pl .pl-idee .pl-env');
    await essai.locator('#sq-pl .pl-idee .pl-env').click();
    await essai.fill('#sq-pl .pl-idee textarea', 'Plus de mini-jeux svp');
    await essai.locator('#sq-pl .pl-idee .pl-b').click();
    await essai.waitForFunction(() => /Merci pour ton idée/.test((document.querySelector('#sq-pl .pl-idee') || {}).textContent || ''));
    await essai.evaluate(() => { for (const k of Object.keys(localStorage)) { try { const v = JSON.parse(localStorage.getItem(k)); if (v && typeof v === 'object' && 'pa' in v) { v.pa = 0; localStorage.setItem(k, JSON.stringify(v)); } } catch (_) {} } });   // fin de la pause d'aide de l'essai
    // Les clans (Vincent, 15/12/2026) : on rejoint un clan ; un clan complet refuse. Puis le défi de clan : une réponse, le résultat au bout du chrono.
    await essai.addInitScript(() => { window.PL_DC_MS = 25000; window.PL_CLAN_MS = 120000; });
    await essai.goto('https://root75.github.io/campin-public/plateau/index.html?mise6=1&vue=eleve&dc=1');
    await essai.waitForSelector('#sq-pl .pl-choix-clan button');
    assert.equal(await essai.locator('#sq-pl .pl-choix-clan button').count(), 4);
    assert.match(await essai.locator('#sq-pl .pl-clan').textContent(), /Rejoins un clan.*⏱ [0-9]+ s/s);
    await essai.locator('#sq-pl .pl-choix-clan button', { hasText: 'Soleil' }).click();
    await essai.waitForFunction(() => /complet/.test((document.querySelector('#sq-pl') || {}).textContent || ''));
    await essai.waitForSelector('#sq-pl .pl-choix-clan button:not(:disabled)');
    await essai.locator('#sq-pl .pl-choix-clan button', { hasText: 'Lune' }).click();
    await essai.waitForFunction(() => /Vote pour le drapeau de ton clan.*🌙 Lune/s.test((document.querySelector('#sq-pl .pl-clan-grand .pl-clan') || {}).textContent || ''));
    // Le clan d'abord : pas de défi avant le vote du drapeau ; on vote, le drapeau est sur son pion, les défis arrivent.
    assert.equal(await essai.locator('#sq-pl .pl-defi').count(), 0, 'le clan et le drapeau d\'abord');
    assert.equal(await essai.locator('#sq-pl .pl-emblemes button').count(), 6);
    await essai.locator('#sq-pl .pl-emblemes button', { hasText: '🔥' }).click();
    // Une chose à la fois (passe simplicité) : le défi de clan en grand, le défi perso après ; le clan rangé dans « Plus d'infos ».
    // Le défi de clan, un vrai moment (15/12/2026) : en grand, par-dessus tout le plateau.
    await essai.waitForSelector('#sq-pl .pl-dc-grand .pl-dc');
    assert.match(await essai.locator('#sq-pl .pl-dc-grand').textContent(), /DÉFI DE CLAN/);
    assert.equal(await essai.locator('#sq-pl .pl-bloc-clan .pl-clan').count(), 0, 'la carte du clan est repliée');
    await essai.locator('#sq-pl .pl-bande-plus').dispatchEvent('click');
    await essai.waitForSelector('#sq-pl .pl-bloc-clan .pl-clan');
    assert.match(await essai.locator('#sq-pl .pl-bloc-clan .pl-clan').textContent(), /Ton vote est compté/);
    assert.equal(await essai.locator('#sq-pl .pl-pion.pl-moi .pl-fanion').textContent(), '🔥');
    assert.ok(await essai.locator('#sq-pl .pl-pion .pl-fanion').count() >= 10, 'un drapeau sur chaque pion');
    assert.match(await essai.locator('#sq-pl .pl-dc-grand .pl-dc').textContent(), /Défi de clan.*gardiens/s);
    // Une seule réponse par clan (15/12/2026) : chacun propose, le clan vote d'un 👍, le capitaine 🧭 envoie.
    assert.match(await essai.locator('#sq-pl .pl-dc-grand .pl-dc h3').textContent(), /Défi de clan en cours/);
    await essai.fill('#sq-pl .pl-dc-grand .pl-dc-f:not(.pl-dc-cap) input', 'Le secret'); await essai.keyboard.press('Enter');
    await essai.waitForFunction(() => document.querySelectorAll('#sq-pl .pl-dc-grand .pl-dc-prop').length === 2, null, { timeout: 8000 });
    await essai.locator('#sq-pl .pl-dc-grand .pl-dc-prop', { hasText: 'La clé' }).locator('.pl-dc-pouce').click();
    await essai.waitForFunction(() => [...document.querySelectorAll('#sq-pl .pl-dc-grand .pl-dc-prop.pl-vote')].some(x => /La clé/.test(x.textContent) && /👍 2/.test(x.textContent)));
    await essai.locator('#sq-pl .pl-dc-grand .pl-dc-prop', { hasText: 'Le secret' }).locator('.pl-dc-choisir').click();
    // Réponse partie : la carte se referme, un bandeau compte jusqu'au résultat (Vincent, 16/12/2026 : « 2 minutes où il se passe rien »).
    await essai.waitForFunction(() => /Réponse du clan envoyée « Le secret »/.test((document.querySelector('#sq-pl .pl-dc-bandeau') || {}).textContent || ''));
    assert.equal(await essai.locator('#sq-pl .pl-dc-grand').count(), 0);
    if (captures) await essai.screenshot({ path: path.join(captures, 'Plateau - poste - defi de clan.png') });
    await essai.waitForFunction(() => /Lune gagne/.test((document.querySelector('#sq-pl .pl-dc') || {}).textContent || ''), null, { timeout: 40000 });
    await essai.waitForFunction(() => [...document.querySelectorAll('#sq-pl .pl-dc')].some(x => /Ton clan avance d'une case/.test(x.textContent)));
    // Une étape à la fois (Vincent, 21/12/2026) : le résultat seul, puis « on reprend », puis le défi ; rien ne reste au-dessus.
    assert.equal(await essai.evaluate(() => document.querySelectorAll('#sq-pl .pl-dc').length), 1, 'le résultat seulement dans la grande carte');
    assert.ok(await essai.evaluate(() => document.querySelector('#sq-pl .pl-corps').closest('[inert]')), 'le jeu dort sous la carte');
    await essai.waitForFunction(() => /On reprend le jeu/.test((document.querySelector('#sq-pl .pl-dc-grand') || {}).textContent || ''), null, { timeout: 12000 });
    await essai.waitForFunction(() => !document.querySelector('#sq-pl .pl-dc-grand, #sq-pl .pl-dc') && !document.querySelector('#sq-pl [inert]'), null, { timeout: 9000 });
    await essai.waitForSelector('#sq-pl .pl-defi.pl-action');
    // L'objectif commun du clan, sous le plateau : que tout le clan finisse la manche.
    // Pendant les défis, le clan est caché (17/12/2026 : « il n'y a que ça à l'écran ») ; le résultat du défi de clan se referme seul après 7 s.
    await essai.waitForFunction(() => !document.querySelector('.pl-dc-grand'), null, { timeout: 10000 });
    assert.equal(await essai.locator('#sq-pl .pl-defi.pl-focus').count(), 0, 'plus de question par-dessus le clan');
    assert.equal(await essai.locator('#sq-pl .pl-cg-obj').isVisible(), false, 'le clan caché pendant les défis');
    // D'abord son défi (17/12/2026 : « ses propres questions, puis tu aides maintenant, sur la même carte ») : une consigne, pas encore le pool.
    await essai.waitForSelector('#sq-pl .pl-que-defi .pl-consigne');
    assert.equal(await essai.locator('#sq-pl .pl-pool').count(), 0, 'le défi d\'abord');
    // 👥 Les joueurs (Vincent, 17/12/2026) : tous les personnages d'un clic, par ordre alphabétique, Toi d'abord.
    await essai.locator('#sq-pl .pl-btn-joueurs').click();
    await essai.waitForSelector('.pl-joueurs .pl-joueur');
    assert.ok(await essai.locator('.pl-joueurs .pl-joueur').count() >= 10, 'tous les joueurs');
    assert.match(await essai.locator('.pl-joueurs .pl-joueur').first().textContent(), /Toi/);
    if (captures) await essai.screenshot({ path: path.join(captures, 'Plateau - poste - les joueurs.png') });
    await essai.keyboard.press('Escape');
    await essai.waitForFunction(() => !document.querySelector('.pl-joueurs'));
    // Le moment d'aide (17/12/2026, « deux moments séparés ») : le clan revient, la question de celui qui demande s'ouvre toute seule.
    await essai.evaluate(() => window.plEssaiPause(180000));
    await essai.waitForSelector('#sq-pl .pl-pause-aide .pl-pool .pl-pool-q', { timeout: 40000 });
    // Aider un camarade : sa question, l'indice part à lui seul.
    await essai.locator('#sq-pl .pl-pool .pl-besoin-b').first().click();
    await essai.waitForSelector('.pl-aide-boite .pl-aide-q');
    await essai.locator('.pl-aide-boite input').fill('ça se trouve dans une trousse');
    await essai.locator('.pl-aide-boite form button').click();
    // L'indice est privé : il ne passe pas par le chat du clan (Vincent, 15/12/2026).
    await essai.waitForFunction(() => /seulement/.test((document.querySelector('.pl-aide-boite .pl-petit') || {}).textContent || ''));
    assert.equal(await essai.evaluate(() => [...document.querySelectorAll('.pl-chat-m')].some(x => /trousse/.test(x.textContent))), false, 'pas dans le chat du clan');
    // Se ferme de partout (16/12/2026, 1C : « on ne sait pas fermer le message ») : Échap, grand bouton, clic à côté.
    // Envoyé : la bulle se ferme toute seule (16/12/2026).
    await essai.waitForFunction(() => !document.querySelector('.pl-aide-boite'), null, { timeout: 5000 });
    await essai.locator('#sq-pl .pl-pool .pl-besoin-b').first().click();
    await essai.waitForSelector('.pl-aide-boite .pl-aide-q');
    await essai.keyboard.press('Escape');
    await essai.waitForFunction(() => !document.querySelector('.pl-aide-boite'));
    await essai.locator('#sq-pl .pl-pool .pl-besoin-b').first().click();
    await essai.waitForSelector('.pl-aide-boite');
    await essai.locator('.pl-aide-boite .pl-aide-fin').click();
    await essai.waitForFunction(() => !document.querySelector('.pl-aide-boite'));
    // Fin du moment d'aide : « Demander à mon clan » met la question dans le pool (17/12/2026).
    await essai.evaluate(() => window.plEssaiPause(0));
    await essai.waitForSelector('#sq-pl .pl-que-defi .pl-defi', { timeout: 40000 });
    if (await essai.locator('#sq-pl .pl-demande').count()) {
      await essai.evaluate(() => document.querySelector('#sq-pl .pl-demande').click());
      await essai.waitForFunction(() => /pool/.test((document.querySelector('#sq-pl .pl-demande') || {}).textContent || ''), null, { timeout: 8000 });
      // En attendant l'aide, la même carte montre les questions du clan.
      await essai.waitForFunction(() => /«/.test((document.querySelector('#sq-pl .pl-defi .pl-pool .pl-pool-q .pl-aide-q') || {}).textContent || ''), null, { timeout: 30000 });
      if (captures) await essai.screenshot({ path: path.join(captures, 'Plateau - poste - defi et pool du clan.png') });
      console.log('  demander au clan : dans le pool, OK');
    } else console.log('  (pas de bouton « Demander à mon clan » à cette étape)');
    await essai.goto('https://root75.github.io/campin-public/plateau/index.html?vue=tableau');
    await essai.waitForSelector('#pl-ensemble .pl-clan');
    assert.match(await essai.locator('#pl-ensemble .pl-clan').textContent(), /Les clans.*Soleil.*Lune.*🏅/s);
    // Une étape à la fois (Vincent, 21/12/2026) : un résultat passé ne traîne plus à côté du plateau.
    assert.equal(await essai.locator('#pl-ensemble .pl-dc').count(), 0, 'plus de vieux résultat au tableau');
    if (captures) await essai.screenshot({ path: path.join(captures, 'Plateau - tableau - clans.png') });
    // Le verrou : une partie préparée attend « 📣 Ouvrir sur les postes ».
    await essai.goto('https://root75.github.io/campin-public/plateau/index.html?vue=tableau&pret=1');
    await essai.waitForSelector('.pl-presente');
    assert.match(await essai.locator('.pl-presente').textContent(), /Rien n'est encore ouvert sur les postes/);
    await essai.locator('.pl-presente button').click();
    await essai.waitForSelector('.pl-presente', { state: 'detached' });
    // Le point des clans au tableau, en grand, pendant la pause entre deux manches.
    await essai.goto('https://root75.github.io/campin-public/plateau/index.html?vue=tableau&pause=1');
    await essai.waitForSelector('.pl-point');
    assert.match(await essai.locator('.pl-point').textContent(), /Le podium des clans · fin de la manche 1.*Soleil/s);
    assert.match(await essai.locator('.pl-point').textContent(), /Bravo !.*Noah.*a aidé son clan.*Inès/s);
    if (captures) await essai.screenshot({ path: path.join(captures, 'Plateau - tableau - point des clans.png') });
    // Un écran à la fois, le professeur passe au suivant d'un clic.
    assert.equal(await essai.locator('.pl-point .pl-ecran:not([hidden])').count(), 1);
    await essai.locator('.pl-point .pl-b', { hasText: 'Suivant' }).click();
    await essai.waitForSelector('.pl-point .pl-ecran:not([hidden]) .pl-gestes');
    // Au tableau de l'essai : le paysage est découvert jusqu'au plus avancé, le reste est caché.
    await essai.goto('https://root75.github.io/campin-public/plateau/index.html?vue=tableau');
    await essai.waitForSelector('#pl-ensemble .pl-pion');
    await essai.waitForSelector('#pl-ensemble .pl-bandeau');
    assert.match(await essai.locator('#pl-ensemble .pl-bandeau').getAttribute('data-tout'), /La plus belle énigme.*Maya l'a trouvée \(1 sur 9\)/s);
    assert.match(await essai.locator('#pl-ensemble .pl-bandeau').getAttribute('data-tout'), /💎 Un trésor est caché/);
    assert.match(await essai.locator('#pl-ensemble h2').textContent(), /Le plateau de la classe · /, 'le monde de la semaine au tableau');
    assert.equal(await essai.locator('#pl-ensemble .pl-pion[title]').count(), 0, 'pas de prénom au tableau');
    assert.ok(await essai.locator('#pl-ensemble .pl-case.pl-cachee').count() > 5);
    assert.ok(await essai.locator('#pl-ensemble .pl-decor').count() > 5);
    // La porte de la manche : combien de clans l'ont passée ; « ⏭️ Finir la manche » amène le bilan.
    assert.match(await essai.locator('#pl-ensemble .pl-porte-cles').first().textContent(), /🚪 1 sur 4 clans/);
    assert.ok(!/clés/.test(await essai.locator('#pl-ensemble .pl-note').textContent()));
    await essai.locator('#pl-ensemble .pl-b', { hasText: 'Finir la manche' }).click();
    await essai.waitForSelector('.pl-point .pl-ecran:not([hidden])');
    assert.ok(await essai.locator('.pl-point .pl-ecran').count() <= 4, 'au plus quatre écrans');
    // La plus belle énigme en deux temps (16/12/2026) : la question seule, puis la réponse et le héros au clic du prof.
    for (let n = 0; n < 4 && !(await essai.locator('.pl-point .pl-ecran:not([hidden]) .pl-belle').count()); n++) await essai.locator('.pl-point .pl-b', { hasText: 'Suivant' }).click();
    assert.match(await essai.locator('.pl-point .pl-ecran:not([hidden]) .pl-belle').textContent(), /C'était quoi \? Trouvée par /);
    { const t = await essai.locator('.pl-point .pl-ecran:not([hidden]) .pl-belle').textContent();
      assert.ok(!/le soleil/.test(t), 'pas la réponse avant le clic'); assert.match(t, /Maya/, 'le prénom du héros dès la question (Vincent, 16/12) : on lui demande'); }
    await essai.locator('.pl-belle-rv').click();
    await essai.waitForSelector('.pl-point .pl-belle-ouverte');
    assert.match(await essai.locator('.pl-point .pl-belle-ouverte').textContent(), /💡 le soleil.*🦖.*Maya/s);
    if (captures) await essai.screenshot({ path: path.join(captures, 'Plateau - tableau - belle enigme.png') });
    await essai.locator('.pl-point .pl-b', { hasText: '◀' }).first().click();
    // Le point des clans se ferme sans arrêter la partie (16/12/2026, 1C) : ✖, puis « Revoir », puis Échap ; « Terminer » au dernier écran.
    await essai.locator('.pl-point .pl-point-x').click();
    await essai.waitForSelector('.pl-point-revoir'); assert.equal(await essai.locator('.pl-point').count(), 0);
    await essai.locator('.pl-point-revoir').click(); await essai.waitForSelector('.pl-point');
    while (await essai.locator('.pl-point .pl-b', { hasText: 'Suivant' }).count()) await essai.locator('.pl-point .pl-b', { hasText: 'Suivant' }).click();
    await essai.waitForSelector('.pl-point .pl-terminer');
    // « ✏️ Modifier les clans » au bilan (16/12/2026) : le professeur déplace un élève, puis « ✔ C'est bon ».
    await essai.locator('.pl-point .pl-mod-clans').click();
    await essai.waitForSelector('.pl-clans-forme');
    assert.match(await essai.locator('.pl-clans-forme h2').textContent(), /Modifier les clans/);
    await essai.locator('.pl-clans-forme .pl-cf-eleve', { hasText: 'Noah' }).click();
    await essai.locator('.pl-clans-forme .pl-cf-col').nth(3).click();
    await essai.waitForFunction(() => /Noah/.test((document.querySelectorAll('.pl-clans-forme .pl-cf-col')[3] || {}).textContent || ''), null, { timeout: 15000 });
    await essai.locator('.pl-clans-forme .pl-b', { hasText: "C'est bon" }).click();
    await essai.waitForFunction(() => !document.querySelector('.pl-clans-forme'));
    // On crée les clans ensemble (16/12/2026) : au tableau, les clans avec les prénoms, ceux qui n'ont pas de clan ; on lance.
    await essai.goto('https://root75.github.io/campin-public/plateau/index.html?vue=tableau&clans=1');
    await essai.waitForSelector('.pl-clans-forme .pl-cf-col');
    assert.match(await essai.locator('.pl-clans-forme').textContent(), /On crée les clans ensemble.*🤫 Ton clan se parle dans le chat.*Léa.*Pas encore de clan.*Zoé/s);
    if (captures) await essai.screenshot({ path: path.join(captures, 'Plateau - tableau - clans ensemble.png') });
    await essai.locator('.pl-clans-forme .pl-cf-sans .pl-cf-eleve', { hasText: 'Zoé' }).click();
    await essai.locator('.pl-clans-forme .pl-cf-col').first().click();
    await essai.waitForFunction(() => /Zoé/.test((document.querySelector('.pl-clans-forme .pl-cf-col') || {}).textContent || ''), null, { timeout: 15000 });
    await essai.locator('.pl-clans-forme .pl-b', { hasText: 'lancer la partie' }).click();
    await essai.waitForFunction(() => !document.querySelector('.pl-clans-forme'), null, { timeout: 15000 });
    assert.deepEqual(erreursEssai, []);
    console.log('essai-plateau : OK');
  } finally { await nav.close(); }
})().catch(e => { console.error(e); process.exit(1); });
