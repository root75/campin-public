/* Accueil des 6e primaires, la page des enfants : la présentation de la 1re tourne seule, puis l'enfant tape son prénom,
   joue sur le plateau commun et finit par un petit jeu à modifier avec des blocs.
   Une seule chose à l'écran à la fois. Le jeu tourne ici ; srv-campin ne partage que le prénom, le personnage, la case
   et les bonnes réponses. S'il se tait, la partie continue seule, puis se raccroche quand il revient. */
(function () {
  if (!Garde.ouvert()) return Garde.ferme('🎲 Bienvenue en 1re');
  const { el, plateau, de: lanceDe, envoie, suis, CASES, PORTES, SPECIALES, PERSOS, MOTS, CLANS } = A6, app = document.getElementById('app');
  const CLE = 'accueil-6e', VITE = window.A6_VITE ? 0.02 : 1;            // A6_VITE : l'essai automatique
  const pause = ms => new Promise(ok => setTimeout(ok, ms * VITE));
  const neuf = () => ({ id: '', s: '', jeton: '', i: 0, prenom: '', perso: '', c: 0, b: 0, k: 0, ouv: 0, graine: Math.floor(Math.random() * 1e9), atelier: 0, e: 0, cl: -1, clVu: -1, aides: [], avis: 0 });
  let S = neuf(), E = null, branche = false, seul = false, ecran = '', occupe = false;
  try { S = Object.assign(S, JSON.parse(sessionStorage.getItem(CLE) || '{}')); } catch (e) {}
  const garde = () => { try { sessionStorage.setItem(CLE, JSON.stringify(S)); } catch (e) {} };
  const montre = (nom, ...n) => { ecran = nom; app.replaceChildren(...n); };

  /* ---------- la présentation ---------- */
  const VUES = [
    ['👋', 'Bienvenue à Campin !', 'Ici, c\'est le local informatique. Voici ce qu\'on y fait en 1re.'],
    ['🖥️', 'Je connais mon écran', 'Où est mon fichier ? Comment le nommer, le ranger et le retrouver ?'],
    ['✍️', 'J\'écris de beaux documents', 'Des titres, des couleurs, des images : une page agréable à lire.'],
    ['📧', 'J\'envoie un vrai mail', 'Et je repère les messages pièges avant de cliquer.'],
    ['🧩', 'Je réfléchis comme un programmeur', 'Donner des ordres simples, dans le bon ordre. Tu vas essayer aujourd\'hui !'],
    ['🎲', 'On joue ensemble', 'Un plateau, des énigmes, et une porte que personne n\'ouvre tout seul.']
  ];
  let v = 0, tourne = 0;
  function presentation() {
    clearInterval(tourne);
    const zone = el('div', { 'aria-live': 'off' }), points = el('div', { class: 'points' }, VUES.map(() => el('i'))), bas = el('div', { style: 'min-height:70px' });
    const va = () => { const [i, t, p] = VUES[v]; zone.replaceChildren(el('div', { class: 'vue' }, el('div', { class: 'rond' }, i), el('h1', {}, t), el('p', {}, p))); [...points.children].forEach((x, k) => x.classList.toggle('ici', k === v)); };
    va(); tourne = setInterval(() => { if (!document.contains(zone)) return clearInterval(tourne); v = (v + 1) % VUES.length; va(); }, 7000);
    montre('presentation', el('div', { class: 'ecran nuit' }, zone, points, bas)); entree();
  }
  /** Sous la présentation : l'entrée quand la partie est ouverte (ou sans le serveur), sinon l'attente. */
  function entree() {
    if (ecran !== 'presentation') return;
    const bas = app.querySelector('.ecran').lastElementChild, ouvert = seul || (E && E.id && E.phase !== 'fin');
    const quoi = S.prenom ? 'attente' : ouvert ? 'entrer' : 'rien';
    if (bas.dataset.quoi === quoi) return; bas.dataset.quoi = quoi;
    bas.replaceChildren(quoi === 'attente' ? el('h2', {}, S.perso + ' ' + S.prenom + ', le jeu commence bientôt…')
      : quoi === 'entrer' ? el('button', { class: 'fort', onclick: () => { try { document.documentElement.requestFullscreen().catch(() => {}); } catch (e) {} prenom(); } }, 'Je joue !') : '');
  }

  /* ---------- mon prénom ---------- */
  function prenom() {
    let perso = PERSOS[Math.floor(Math.random() * PERSOS.length)];
    const champ = el('input', { maxlength: 14, autocomplete: 'off', spellcheck: 'false', 'aria-label': 'Ton prénom' }), alerte = el('p', { class: 'alerte', role: 'alert' });
    const grille = el('div', { class: 'persos' }, PERSOS.map(p => el('button', { type: 'button', 'aria-pressed': p === perso, 'data-p': p, 'aria-label': 'Personnage ' + p, onclick: e => {
      perso = p; [...grille.children].forEach(b => b.setAttribute('aria-pressed', b === e.currentTarget)); } }, p)));
    const ok = el('button', { class: 'fort' }, 'C\'est moi !');
    const f = el('form', { class: 'carte', onsubmit: async ev => {
      ev.preventDefault(); if (occupe) return;
      const p = champ.value.trim();
      if (!/^\p{L}[\p{L}\p{M} '’-]*$/u.test(p)) { alerte.textContent = 'Écris juste ton prénom.'; return champ.focus(); }
      occupe = true; ok.disabled = true;
      let r = branche && E && E.id ? await envoie('/rejoindre', { id: E.id, prenom: p, perso }) : { code: 0 };
      occupe = false; ok.disabled = false;
      if (r.code === 400) { alerte.textContent = 'Écris juste ton prénom.'; return champ.focus(); }
      if (r.code === 429) { alerte.textContent = 'La partie est complète : appelle ton professeur.'; return; }
      S = Object.assign(neuf(), { prenom: r.prenom || p, perso, jeton: r.jeton || '', s: r.s || '', i: r.i || 0, id: E && E.id || '' });
      garde(); suite();
    } }, el('h1', {}, 'Comment t\'appelles-tu ?'), champ, alerte, el('h2', {}, 'Choisis ton personnage'), grille, ok);
    montre('prenom', el('div', { class: 'ecran' }, f)); champ.focus();
  }

  /* ---------- où en est-on ? ---------- */
  function phase() { return branche && E && E.id && E.id === S.id ? E.phase : 'jeu'; }
  function suite() {
    if (!S.prenom) return presentation();
    const p = phase();
    if (p === 'fin') fermeOnglet();
    if (p === 'fin') return S.avis || !S.jeton ? auRevoir() : avis();
    if (p === 'atelier' || S.atelier) return atelier();
    if (p === 'accueil') return presentation();
    if (S.cl >= 0 && S.clVu !== S.cl) return monClan();
    vuePlateau();
  }
  const ouvertes = () => S.ouv = Math.max(S.ouv, branche && E && E.id === S.id ? E.ouvertes : PORTES.filter(q => S.b >= q[1]).length, PORTES.filter(q => S.c > q[0]).length);
  const limite = () => { const o = ouvertes(); return o < PORTES.length ? PORTES[o][0] : CASES; };
  const tous = () => {
    const moi = { i: S.i || -1, p: S.prenom, a: S.perso, c: S.c, cl: S.cl };
    return (E && E.id === S.id && branche ? E.joueurs.filter(j => j.i !== S.i && j.la) : []).concat(moi);
  };
  const commun = () => branche && E && E.id && E.id === S.id;
  const copains = () => commun() && S.cl >= 0 ? E.joueurs.filter(j => j.cl === S.cl && j.i !== S.i && j.la) : [];
  /** Quelqu'un qui attend un indice, et que je n'ai pas encore aidé pour ce défi. */
  const libreAide = j => j.i !== S.i && j.la && j.q != null && !S.aides.includes(j.i + ':' + j.q);
  // Mon clan d'abord ; sans réponse après 45 s, le service ouvre la demande à tous (w = 2), puis la montre au tableau (3).
  const attend = () => copains().find(libreAide) || (commun() ? E.joueurs.find(j => j.w >= 2 && libreAide(j)) : null);
  /** reponse : [numéro du défi, juste], pour le bilan sans prénom du professeur. */
  let revient = false;
  async function partage(reponse) {
    if (!commun() || revient) return;
    let r = S.jeton ? await envoie('/avance', { jeton: S.jeton, case: S.c, bonnes: S.b, etape: S.e, ...(reponse ? { d: reponse[0], ok: reponse[1] } : {}) }) : { code: 409 };
    if (r.code === 410) { S = neuf(); sessionStorage.removeItem(CLE); occupe = false; document.querySelectorAll('.voile,.mot').forEach(x => x.remove()); return prenom(); }
    if (r.code !== 409 || revient) return;
    // Le service a redémarré, ou j'ai commencé sans lui : je reviens avec mon avance.
    revient = true;
    r = await envoie('/rejoindre', { id: S.id, prenom: S.prenom, perso: S.perso, case: S.c, bonnes: S.b, clan: S.cl, etape: S.e });
    revient = false;
    if (r.jeton) { S.jeton = r.jeton; S.s = r.s; S.i = r.i; S.prenom = r.prenom; garde(); }
  }
  setInterval(() => S.prenom && partage(), 30000);

  /* ---------- mon clan ---------- */
  function monClan() {
    const [em, nom, coul] = CLANS[S.cl];
    montre('clan', el('div', { class: 'ecran' }, el('div', { class: 'carte', style: '--cl:' + coul }, el('div', { style: 'font-size:4.5rem;line-height:1.1' }, em), el('h1', {}, 'Tu es du clan ' + nom),
      el('div', { class: 'clan' }, el('span', {}, S.perso + ' Toi'), copains().map(j => el('span', {}, j.a + ' ' + j.p))),
      el('p', {}, 'Bloqué ? Demande un indice à ton clan. Quand tu aides quelqu\'un, tu gagnes une clé 🗝️ pour la porte.'),
      el('button', { class: 'fort', onclick: () => { S.clVu = S.cl; garde(); suite(); } }, 'C\'est parti !'))));
  }
  /** Rend '' si l'indice est parti, sinon ce qu'il faut corriger. */
  async function donne(j, t) {
    const r = await envoie('/indice', { jeton: S.jeton, vers: j.i, texte: t });
    if (r.code === 400) return 'Écris un indice gentil, avec des mots simples.';
    passe(j); annonce(r.code === 200 ? '🤝 Ton indice est parti chez ' + j.p + ' !' : j.p + ' a déjà trouvé. Merci quand même !'); return '';
  }
  const passe = j => { S.aides.push(j.i + ':' + j.q); garde(); };
  function aider(j) {
    const pas = ETAPES[j.q - 100], d = pas ? { q: 'Création du jeu, étape ' + (j.q - 99) + ' : ' + pas.t, x: pas.p } : DEFIS6[j.q];
    const alerte = el('p', { class: 'alerte', role: 'alert' }), c = el('input', { class: 'long', maxlength: 90, autocomplete: 'off', 'aria-label': 'Ton indice' }); let parti = false;
    const envoi = async t => {
      if (parti || !t.trim()) return; parti = true;
      alerte.textContent = await donne(j, t); parti = false;
      if (!alerte.textContent && ecran === 'aider') vuePlateau();
    };
    const vu = el('div', { class: 'vu' }, el('b', {}, d.q), d.x ? el('p', {}, d.x) : null, d.img ? el('div', { html: d.img }) : null,
      d.t === 'robot' ? el('div', { class: 'robot', style: 'grid-template-columns:repeat(' + d.carte[0].length + ',58px)' }, d.carte.flatMap(l => [...l].map(x => el('span', { class: x === '#' ? 'mur' : '' }, { R: '🤖', B: '🔋' }[x] || '')))) : null,
      d.t === 'choix' ? el('p', {}, melange(d.choix, 7).join('  ·  ')) : null);
    montre('aider', el('div', { class: 'ecran' }, el('div', { class: 'carte defi' }, el('h2', {}, '🤝 ' + j.a + ' ' + j.p + ' cherche…'), vu,
      el('form', { onsubmit: e => { e.preventDefault(); envoi(c.value); } }, el('p', {}, 'Donne un indice, pas la réponse.'), c, alerte,
        el('div', { class: 'choix' }, ['Relis bien la question.', 'Regarde une étape à la fois.', 'Essaie sur un papier.'].map(t => el('button', { type: 'button', onclick: () => envoi(t) }, t))),
        el('div', { class: 'choix' }, el('button', { type: 'button', onclick: () => { passe(j); vuePlateau(); } }, 'Je ne sais pas'), el('button', { class: 'fort' }, 'Envoyer mon indice')))))); c.focus();
  }

  /* ---------- le plateau ---------- */
  function vuePlateau() {
    const scene = el('div', { class: 'scene' });
    const jauge = el('i'), texte = el('b'), bas = el('div', { class: 'bas' });
    montre('plateau', el('div', { class: 'jeu' }, el('div', { class: 'haut' }, texte, el('div', { class: 'jauge', 'aria-hidden': 'true' }, jauge), el('div', { class: 'bout' })), scene, bas));
    if (!occupe) { if (S.c < CASES) bas.append(el('button', { class: 'fort', onclick: defi }, S.k ? 'Défi suivant' : 'Mon premier défi'));
      // Avec la classe, la création part pour tous ensemble, après la démonstration (Vincent, 23/12/2026 : « on attend le groupe »).
      else if (commun() && E.id !== 'demo') bas.append(el('h2', { style: 'margin:0' }, '🏰 Tu es arrivé au château ! Aide ton clan en attendant : bientôt, tu crées ton jeu.'));
      else bas.append(el('h2', { style: 'margin:0' }, '🏰 Tu es arrivé au château !'), el('button', { class: 'fort', onclick: () => { S.atelier = 1; garde(); atelier(); } }, 'Créer mon jeu')); }
    dessine();
  }
  function dessine() {
    if (ecran !== 'plateau') return;
    const o = ouvertes(), [texte, jauge] = app.querySelector('.haut').children, ens = commun();
    if (o < PORTES.length) {
      const besoin = ens ? E.besoin : PORTES[o][1], cles = ens ? E.cles : S.b;
      texte.textContent = '🔒 Porte ' + (o + 1) + ' : ' + Math.min(cles, besoin) + ' 🗝️ sur ' + besoin;
      jauge.style.visibility = ''; jauge.firstChild.style.width = Math.min(100, 100 * cles / besoin) + '%';
    } else { texte.textContent = '🚪 Toutes les portes sont ouvertes !'; jauge.style.visibility = 'hidden'; }
    // Mon clan toujours sous les yeux : qui est là, et qui demande de l'aide.
    app.querySelector('.bout').replaceChildren(...[CLANS[S.cl] ? el('span', { class: 'puce', style: '--cl:' + CLANS[S.cl][2] }, CLANS[S.cl][0] + ' ' + CLANS[S.cl][1]) : '', ...copains().map(j => el('span', { class: 'puce' + (j.q != null ? ' sos' : '') }, j.a + ' ' + j.p + (j.q != null ? ' 🙋' : ''))), el('b', {}, S.perso + ' ' + S.prenom)].filter(Boolean));
    plateau(app.querySelector('.scene'), tous(), { moi: S.i || -1, ouvertes: o, cles: ens ? E.cles : S.b, besoin: ens ? E.besoin : (PORTES[o] || [])[1], clic: ens ? petitMot : null });
    const bas = app.querySelector('.bas'), a = !occupe && attend(), b = bas.querySelector('.aider');
    if (a && !(b && b.dataset.i === String(a.i))) { b && b.remove(); bas.prepend(el('button', { class: 'fort aider', 'data-i': a.i, onclick: () => aider(a) }, '🤝 Aider ' + a.p)); }
    else if (!a && b) b.remove();
  }
  function petitMot(j) {
    const f = el('div', { class: 'voile', onclick: e => e.target === f && f.remove() }, el('div', { class: 'carte' }, el('h2', {}, 'Un petit mot pour ' + j.a + ' ' + j.p),
      el('div', { class: 'choix' }, MOTS.map((m, k) => el('button', { onclick: () => { envoie('/mot', { jeton: S.jeton, vers: j.i, k }); f.remove(); } }, m)))));
    document.body.append(f);
  }
  function annonce(t) {
    document.querySelectorAll('.mot').forEach(x => x.remove());
    if (ouvert()) return dis(t);
    const m = el('div', { class: 'mot', role: 'status' }, t); document.body.append(m); setTimeout(() => m.remove(), 3500);
  }
  async function avance() {
    occupe = true; vuePlateau();
    const bas = app.querySelector('.bas'), de = 1 + Math.floor(Math.random() * 3), total = CASES;
    // Le voyage case par case, comme au plateau des classes, puis mon pion se pose.
    const va = async n => { const d = S.c; if (VITE === 1) await Plateau.voyage(document.body, S.perso, d, n, total); S.c = n; garde(); dessine(); await pause(900); };
    const dit = t => ecran === 'plateau' && bas.replaceChildren(el('h2', { style: 'margin:0' }, t));
    await lanceDe(de, VITE);
    const but = Math.min(S.c + de, limite());
    const bloque = S.c === limite() && S.c < CASES;
    if (S.c < but) await va(but);
    if (bloque) { dit('🔒 Porte fermée… mais tu as donné une clé 🗝️ au groupe !'); await pause(2200); }
    else {
      const x = SPECIALES[S.c];
      if (x === '🚀') { dit('🚀 Fusée ! Deux cases de plus.'); await pause(1300); await va(Math.min(S.c + 2, limite())); }
      if (x === '🕳️') { dit('🕳️ Oups, un trou ! Deux cases en arrière.'); await pause(1300); await va(S.c - 2); }
      if (Plateau.CADEAUX[S.c]) await new Promise(ok => {
        const f = el('div', { class: 'voile' }, el('div', { class: 'carte rep' }, el('div', { class: 'rond' }, '🎁'), el('h2', {}, 'Le savais-tu ?'), el('p', {}, Plateau.CADEAUX[S.c]),
          el('button', { class: 'fort', onclick: () => { f.remove(); ok(); } }, 'Continuer')));
        document.body.append(f); f.querySelector('button').focus();
      });
    }
    partage(); occupe = false; suite();
  }

  /* ---------- les défis ---------- */
  function melange(l, g) {
    l = [...l]; let s = g >>> 0 || 1;
    for (let i = l.length - 1; i > 0; i--) { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; const j = Math.floor(s / 4294967296 * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; }
    return l;
  }
  /** L'ordre change d'un poste à l'autre, mais les plus faciles restent au début : on mélange par paquets de huit. */
  function numero(k) {
    const n = DEFIS6.length, tour = Math.floor(k / n), r = k % n, p = Math.floor(r / 8), paquet = Array.from({ length: Math.min(8, n - p * 8) }, (_, i) => p * 8 + i);
    return melange(paquet, S.graine + 97 * p + 7919 * tour)[r % 8];
  }
  function defi() {
    const n = numero(S.k), d = DEFIS6[n], corps = el('div'), carte = el('div', { class: 'carte defi', 'data-defi': d.t, 'data-n': n }, el('h2', {}, d.q), d.img ? el('div', { html: d.img }) : null, corps, zoneAide(n));
    let fini = false;
    const rends = juste => { if (fini) return; fini = true; S.k++; if (juste) { S.b++; } garde(); partage([n, juste]); resultat(d, juste); };
    ({ choix, mot, ordre, robot, pixels })[d.t](d, corps, rends);
    montre('defi', el('div', { class: 'ecran' }, carte)); (carte.querySelector('input') || carte.querySelector('button')).focus();
  }
  const POUCE = { robot: 'Suis le chemin du doigt, case par case, et ajoute une flèche à chaque pas.', choix: 'Élimine d\'abord les réponses impossibles.',
    mot: 'Fais une petite étape à la fois, sur un papier.', ordre: 'Cherche d\'abord ce qui doit se faire en premier.', pixels: 'Une ligne à la fois : 1, tu cliques ; 0, tu laisses.' };
  /** « Demander à mon clan » : je continue à chercher en attendant, l'indice s'affiche ici. Seul, le site donne un coup de pouce. */
  function zoneAide(n) {
    const z = el('div', { class: 'aide-zone' }), pouce = b => b.replaceWith(el('p', { class: 'indice', role: 'status' }, '💡 ' + POUCE[DEFIS6[n].t]));
    z.append(commun() && E.joueurs.length > 1 ? el('button', { type: 'button', onclick: async e => {
      const b = e.currentTarget; b.disabled = true; const r = await envoie('/demande', { jeton: S.jeton, d: n });
      if (r.code === 200) b.replaceWith(el('p', {}, '🙋 Ton clan est prévenu. Continue à chercher en attendant.')); else pouce(b);
    } }, '🙋 Demander un indice à mon clan') : el('button', { type: 'button', onclick: e => pouce(e.currentTarget) }, '💡 Un coup de pouce'));
    return z;
  }
  async function indices() {
    const r = await envoie('/recus', { jeton: S.jeton }), z = app.querySelector('.aide-zone');
    if (r.indices && r.indices.length && ecran === 'atelier') { const x = r.indices.at(-1), de = E.joueurs.find(j => j.i === x.de); B.indice = (de ? de.a + ' ' + de.p + ' : ' : '') + x.x; return bandeau(); }
    if (!z || !r.indices) return;
    r.indices.forEach(x => { const de = E.joueurs.find(j => j.i === x.de); z.append(el('p', { class: 'indice', role: 'status' }, '💡 ' + (de ? de.a + ' ' + de.p + ' : ' : '') + x.x)); });
    if (r.indices.length) z.lastChild.scrollIntoView({ block: 'nearest' });
  }
  function choix(d, z, rends) {
    z.append(el('div', { class: 'choix' }, melange(d.choix, S.graine + S.k * 31).map(c => el('button', { onclick: () => rends(c === d.choix[0]) }, c))));
  }
  function mot(d, z, rends) {
    const c = el('input', { autocomplete: 'off', maxlength: 24, 'aria-label': 'Ta réponse' });
    z.append(el('form', { onsubmit: e => { e.preventDefault(); if (c.value.trim()) rends(d.rep.includes(norme6(c.value))); } }, c, ' ', el('button', { class: 'fort' }, 'Répondre')));
  }
  function ordre(d, z, rends) {
    const mis = [], ligne = el('ol', { class: 'd-liste' }), restes = el('div', { class: 'choix' });
    let l = melange(d.items, S.graine + S.k * 31); if (l.join() === d.items.join()) l = l.slice(1).concat(l[0]);
    const boutons = l.map(t => el('button', { onclick: e => { mis.push(t); e.currentTarget.hidden = true; va(); } }, t));
    const annule = el('button', { onclick: () => { boutons.find(b => b.textContent === mis[mis.length - 1]).hidden = false; mis.pop(); va(); } }, '↩ Annuler'), ok = el('button', { class: 'fort', onclick: () => rends(mis.join() === d.items.join()) }, 'Vérifier');
    const va = () => { ligne.replaceChildren(...mis.map(t => el('li', {}, t))); annule.disabled = !mis.length; ok.disabled = mis.length < d.items.length; };
    restes.append(...boutons); z.append(el('p', {}, 'Clique sur les étiquettes, de la première à la dernière.'), ligne, restes, el('div', { class: 'choix' }, annule, ok)); va();
  }
  function pixels(d, z, rends) {
    const cases = d.lignes.flatMap(l => [...l]).map(c => el('button', { 'aria-pressed': false, 'data-c': c, onclick: e => { const b = e.currentTarget; b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') !== 'true'); } }, c));
    z.append(el('div', { class: 'pixels', style: 'grid-template-columns:repeat(' + d.lignes[0].length + ',auto)' }, cases),
      el('button', { class: 'fort', onclick: () => rends(cases.every(b => (b.dataset.c === '1') === (b.getAttribute('aria-pressed') === 'true'))) }, 'Vérifier'));
  }
  function robot(d, z, rends) {
    const F = { H: '⬆️', B: '⬇️', G: '⬅️', D: '➡️' }, prog = []; let essais = 3, marche = false;
    const cases = d.carte.map(l => [...l].map(c => el('span', { class: c === '#' ? 'mur' : '' }, c === 'B' ? '🔋' : ''))), qui = el('b', { class: 'qui' }, '🤖');
    const y0 = d.carte.findIndex(l => l.includes('R')); cases[y0][d.carte[y0].indexOf('R')].append(qui);
    const x0 = d.carte[y0].indexOf('R'), va = ([x, y]) => qui.style.transform = 'translate(' + (x - x0) * 62 + 'px,' + (y - y0) * 62 + 'px)';
    const ordres = el('div', { class: 'ordres' }), alerte = el('p', { class: 'alerte', role: 'alert' });
    const redessine = () => { ordres.replaceChildren(...(prog.length ? prog.map(o => el('i', {}, F[o])) : [el('span', {}, 'Écris ton programme avec les flèches, puis lance-le.')])); go.disabled = efface.disabled = !prog.length; };
    const fleches = Object.keys(F).map(o => el('button', { 'data-o': o, 'aria-label': { H: 'Haut', B: 'Bas', G: 'Gauche', D: 'Droite' }[o], onclick: () => { if (!marche && prog.length < 16) { prog.push(o); redessine(); } } }, F[o]));
    const efface = el('button', { onclick: () => { if (!marche) { prog.pop(); redessine(); } } }, '↩ Effacer');
    const go = el('button', { class: 'fort', onclick: async () => {
      if (marche) return; marche = true; alerte.textContent = '';
      const r = robot6(d.carte, prog);
      for (let k = 1; k < r.trace.length; k++) { [...ordres.children].forEach((i, n) => i.classList.toggle('ici', n === k - 1)); va(r.trace[k]); await pause(380); }
      await pause(400);
      if (r.ok) return rends(true);
      if (--essais === 0) return rends(false);
      alerte.textContent = (r.choc ? 'Aïe, un mur ! ' : 'Pas encore arrivé. ') + 'Corrige ton programme : encore ' + essais + (essais > 1 ? ' essais.' : ' essai.');
      va([x0, y0]); marche = false; redessine();
    } }, '▶ Lancer');
    z.append(el('div', { class: 'robot', style: 'grid-template-columns:repeat(' + d.carte[0].length + ',58px)' }, cases), ordres, el('div', { class: 'touches' }, fleches, efface, go), alerte); redessine();
  }
  function resultat(d, juste) {
    const b = el('button', { class: 'fort', disabled: true, onclick: () => { if (occupe) return; juste ? avance() : suite(); } }, juste ? 'Lancer le dé 🎲' : 'Continuer');
    montre('resultat', el('div', { class: 'ecran' }, el('div', { class: 'carte rep' }, el('div', { class: 'rond' }, juste ? '🎉' : '🤔'),
      el('h1', { class: juste ? 'juste' : 'rate' }, juste ? 'Bravo ' + S.prenom + ' !' : 'Pas cette fois.'), el('p', {}, d.dit), b)));
    // Le temps de lire l'explication.
    setTimeout(() => { b.disabled = false; b.focus(); }, 1800 * VITE);
  }

  /* ---------- la création du jeu ---------- */
  /* Tout est prêt dans le projet (décor, personnages, blocs sortis) : l'enfant assemble. etat(blocs) reconnaît l'étape finie,
     d'après les blocs du lutin Renard ; les étapes sont celles de campin-pedagogique, outils/accueil-6e/fabriquer_sb3.py. */
  /** Les blocs qui en contiennent un autre (un voisin du dessus, lui, ne contient pas), et le bloc tout en haut. */
  function autour(b, id) {
    const l = []; let x = b[id];
    while (x && b[x.parent]) { const p = b[x.parent]; if (p.next !== x.id) l.push(p); x = p; }
    l.enBoucle = !!x && x.opcode === 'event_whenflagclicked' && l.some(y => y.opcode === 'control_forever'); return l;
  }
  const condition = (b, x) => b[((x.inputs || {}).CONDITION || {}).block] || {}, dansSi = l => l.some(x => x.opcode === 'control_if');
  const surTouche = (b, t) => x => condition(b, x).opcode === 'sensing_keypressed' && ((b[condition(b, x).inputs.KEY_OPTION.block] || { fields: {} }).fields.KEY_OPTION || {}).value === t;
  const surChouette = b => x => condition(b, x).opcode === 'sensing_touchingobject';
  /** Un « si » : 2 bien placé, 1 dans la boucle mais avalé par un autre « si », 0 pas encore accroché. */
  const place = (b, vu) => Math.max(0, ...Object.values(b).filter(x => x.opcode === 'control_if' && vu(x)).map(x => { const l = autour(b, x.id); return !l.enBoucle ? 0 : dansSi(l) ? 1 : 2; }));
  const AVALE = 'Presque ! Ton bloc est à l\'intérieur d\'un autre « si ». Sors-le, puis colle-le juste en dessous.';
  const SEUL = 'Presque ! Ce bloc a besoin de son propre « quand drapeau est cliqué » : celui qui est tout seul, juste au-dessus. Ctrl + Z annule ton dernier geste.';
  const CHRONO = x => x.opcode === 'data_setvariableto' && x.fields.VARIABLE.value === 'temps', FANTOME = x => x.opcode === 'control_wait_until';
  const sommet = (b, x) => { while (b[x.parent]) x = b[x.parent]; return x; };
  /** Un bloc sans attache en bas, glissé au milieu du programme du renard, en détache toute la suite : plus rien ne bouge. */
  const coupe = b => !Object.values(b).some(x => x.opcode === 'control_forever' && sommet(b, x).opcode === 'event_whenflagclicked');
  const COUPE = '🔧 Oups, le programme du renard est coupé en deux ! Appuie sur Ctrl + Z pour annuler ton dernier geste, puis réessaie.';
  /** Un programme à part : 2 sous son propre drapeau, 1 accroché au programme qui bouge le renard (il le bloquerait), 0 pas encore. */
  function programme(b, vu) {
    let x = Object.values(b).find(vu); if (!x) return 0;
    x = sommet(b, x); if (x.opcode !== 'event_whenflagclicked') return 0;
    for (; x; x = b[x.next]) if (x.opcode === 'control_forever') return 1;
    return 2;
  }
  /** Amène sous les yeux les blocs de l'étape, quand ils sont plus bas que l'écran. */
  function vers(k) {
    try { const b = onglet.vm.runtime.targets.find(x => x.sprite.name === 'Renard').blocks._blocks, x = ETAPES[k] && ETAPES[k].cible && Object.values(b).find(ETAPES[k].cible); if (x) onglet.Blockly.getMainWorkspace().centerOnBlock(x.id); } catch (e) {}
  }
  // etat(blocs) : 2 étape réussie, 1 presque (on dit alors `presque`), 0 pas encore.
  const ETAPES = [
    { t: 'Bouger', p: 'Clique sur le drapeau vert : ⬅️ et ➡️ font bouger le renard. Pour monter et descendre, accroche les blocs « Étape 1 » sous les autres « si », dans la boucle.',
      a: 'Attrape le bloc jaune par le mot « si », puis approche-le du bas du dernier « si » : une ombre grise montre où il se colle.', presque: AVALE,
      etat: b => { const l = ['up arrow', 'down arrow'].map(t => place(b, surTouche(b, t))); return l.includes(1) ? 1 : Math.min(...l); } },
    { t: 'Attraper', p: 'Accroche le bloc « Étape 2 » à la suite, dans la boucle. Quand le renard touche la chouette, elle s\'envole ailleurs !',
      a: 'Il se colle comme les blocs de l\'étape 1, juste en dessous, avant la fin de la boucle.', presque: AVALE, etat: b => place(b, surChouette(b)) },
    { t: 'Compter les points', p: 'Glisse le petit bloc orange « Étape 3 » à l\'intérieur du « si » de la chouette. Chaque chouette attrapée donne un point.',
      a: 'Dépose-le entre « si touche Chouette » et « envoyer à tous ».', presque: 'Presque ! Ce bloc doit être à l\'intérieur du « si » de la chouette, sinon les points montent tout seuls.',
      etat: b => Math.max(0, ...Object.values(b).filter(x => x.opcode === 'data_changevariableby' && x.fields.VARIABLE.value === 'score').map(x => { const l = autour(b, x.id); return !l.enBoucle ? 0 : l.some(surChouette(b)) ? 2 : 1; })) },
    // Pour donner envie de rejouer (Vincent, 23/12/2026 : « pas juste bouger ») : un programme entier, sous son propre drapeau.
    { t: 'Le chrono', p: 'Descends jusqu\'à « Étape 4 » et colle le grand bloc sous le « quand drapeau est cliqué » qui l\'attend. Tu as 30 secondes, et la chouette file de plus en plus vite !',
      a: 'Attrape le bloc « montrer la variable temps » : tout ce qui est accroché en dessous suit. Colle-le sous le drapeau qui est tout seul.', presque: SEUL, cible: CHRONO, etat: b => programme(b, CHRONO) },
    { t: 'Le fantôme', p: 'Descends jusqu\'à « Étape 5 » et colle le bloc sous le dernier « quand drapeau est cliqué ». Un fantôme te poursuit : s\'il te touche, c\'est perdu !',
      a: 'Comme pour le chrono : attrape le premier bloc, « attendre 2 secondes », et colle-le sous le drapeau qui est tout seul.', presque: SEUL, cible: FANTOME, etat: b => programme(b, FANTOME) }];
  const IDEES = ['Choisis ton héros : onglet « Costumes », en haut à gauche, puis clique sur le robot ou le chat.', 'Va plus vite : dans l\'onglet « Code », remplace les 6 par des 12.',
    'Change de décor : clique sur « Scène », en bas à droite, puis sur l\'onglet « Arrière-plans ».', 'Fais jouer ton voisin à ton jeu : qui bat le record ?', 'Plus dur : dans le chrono, remplace 30 par 20.'];
  function atelier() {
    if (ecran === 'atelier') return;
    try { localStorage.setItem('tw:language', 'fr'); } catch (e) {}
    montre('atelier', el('div', { class: 'ecran' }, el('div', { class: 'carte defi' }, el('div', { style: 'font-size:4rem;line-height:1.1' }, '🦉'), el('h1', {}, 'À toi de créer un jeu !'),
      el('p', { style: 'font-size:1.35rem' }, S.prenom + ', le décor, les personnages et les blocs sont prêts. C\'est toi qui assembles. Suis la consigne en haut de l\'écran.'),
      el('button', { class: 'fort', onclick: ouvre }, 'Créer mon jeu'))));
  }
  /* L'éditeur refuse de s'afficher dans un cadre : il s'ouvre dans un onglet, et cette page y pose la consigne, en haut, à côté
     des blocs (Vincent, 23/12/2026 : « on garde la consigne sur le chrome »). Elle le referme à la fin. */
  let onglet = null;
  const ouvert = () => !!onglet && !onglet.closed && !!B.z, B = { z: null, k: 0, indice: '', dit: '', sos: false, aide: null, sig: '' };
  function ouvre() {
    if (onglet && !onglet.closed) return onglet.focus();
    Object.assign(B, { z: null, k: 0, indice: '', dit: '', sos: false, aide: null, sig: '' });
    onglet = window.open('../turbowarp/editor.html?project_url=' + encodeURIComponent(new URL('attrape-la-chouette.sb3?v=20261223d', location.href)), 'accueil6e-blocs');
    const w = onglet, attend = setInterval(() => {
      if (!w || w.closed) return clearInterval(attend);
      let d; try { d = w.document; if (!d.body || !/editor/.test(w.location.pathname) || d.readyState === 'loading') return; } catch (e) { return; }
      clearInterval(attend);
      const s = d.createElement('link'); s.rel = 'stylesheet'; s.href = new URL('bandeau.css?v=20261223d', location.href); d.head.append(s);
      B.z = d.createElement('div'); B.z.id = 'a6-bandeau'; d.body.prepend(B.z); d.documentElement.classList.add('a6'); bandeau();
      s.onload = () => w.dispatchEvent(new w.Event('resize'));
      // L'horloge est celle de l'onglet affiché : Chrome ralentit à une fois par minute celle d'une page cachée.
      let n = 0; w.setInterval(() => { verifie(w); if (++n % 25 === 0) partage(); }, 1000);
    }, 150);
  }
  function verifie(w) {
    const t = w.vm && w.vm.runtime.targets.find(x => x.sprite.name === 'Renard'); if (!t) return;
    const b = t.blocks._blocks; let e = 0; B.coupe = coupe(b); while (!B.coupe && e < ETAPES.length && ETAPES[e].etat(b) === 2) e++;
    B.presque = B.k < ETAPES.length && ETAPES[B.k].etat(b) === 1;
    if (e > S.e) { const d = 99 + e; S.e = e; garde(); B.sos = false; B.indice = ''; partage([d, true]); }
    bandeau();
  }
  function dis(t) { B.dit = t; bandeau(); onglet.setTimeout(() => { if (B.dit === t) { B.dit = ''; ouvert() && bandeau(); } }, 5000); }
  /** Le bandeau : une étape à la fois. Une étape réussie attend le clic de l'enfant, pour qu'il essaie son jeu d'abord. */
  function bandeau() {
    if (!ouvert()) return;
    const j = B.aide || (commun() && E.joueurs.find(x => x.q >= 100 && libreAide(x) && (x.cl === S.cl || x.w >= 2))) || null, k = B.k, pas = ETAPES[k], reussi = pas && S.e > k && !B.coupe;
    const sig = JSON.stringify([k, reussi, B.sos, B.indice, B.dit, B.presque, B.coupe, j && [j.i, j.q], !!B.aide, commun(), S.idee]);
    if (sig === B.sig) return; B.sig = sig;
    const bouton = (t, f, c) => el('button', { class: c || '', type: 'button', onclick: f }, t);
    if (B.aide) {
      const p = ETAPES[j.q - 100], c = el('input', { maxlength: 90, placeholder: 'Ton indice', 'aria-label': 'Ton indice' }), al = el('span', { role: 'alert' }); let parti = false;
      const envoi = async t => { if (parti || !t.trim()) return; parti = true; const r = await donne(j, t); parti = false; if (r) return al.textContent = r; B.aide = null; bandeau(); };
      B.z.replaceChildren(el('b', {}, '🤝 ' + j.a + ' ' + j.p), el('form', { onsubmit: e => { e.preventDefault(); envoi(c.value); } }, el('span', {}, 'est à l\'étape « ' + p.t + ' ». Explique-lui comment tu as fait. '), c, bouton('Envoyer', () => envoi(c.value), 'a6-fort'), al),
        bouton('Je ne sais pas', () => { passe(j); B.aide = null; bandeau(); }));
      return c.focus();
    }
    const texte = reussi ? '🎉 Réussi ! Clique sur le drapeau vert et essaie ton jeu.' : B.coupe ? COUPE : pas ? (B.presque ? pas.presque : pas.p) : '🏆 Ton jeu est complet ! ' + IDEES[(S.idee || 0) % IDEES.length];
    // La consigne reste toujours là ; une nouvelle passe sur la ligne de l'indice.
    const aide = B.dit ? el('p', { class: 'a6-indice' }, B.dit) : pas && !reussi ? (B.indice ? el('p', { class: 'a6-indice' }, '💡 ' + B.indice) : B.sos ? el('p', { class: 'a6-indice' }, '🙋 Ton clan est prévenu. Continue à chercher.') : null) : null;
    B.z.replaceChildren(...[el('b', {}, pas ? 'Étape ' + (k + 1) + ' sur ' + ETAPES.length + ' : ' + pas.t : 'À toi d\'inventer'), el('div', { role: 'status' }, el('p', {}, texte), aide),
      reussi ? bouton('Étape suivante ➜', () => { B.k++; B.indice = ''; B.sos = false; bandeau(); vers(B.k); }, 'a6-fort') : null,
      !pas ? bouton('Autre idée', () => { S.idee = (S.idee || 0) + 1; bandeau(); }) : null,
      pas && !reussi && !B.sos && !B.indice ? bouton('🙋 Aide', async () => {
        const seul = !commun() || E.joueurs.length < 2; B.sos = true;
        if (seul || (await envoie('/demande', { jeton: S.jeton, d: 100 + k })).code !== 200) B.indice = pas.a;
        bandeau();
      }) : null,
      j ? bouton('🤝 Aider ' + j.p, () => { B.aide = j; bandeau(); }, 'a6-aider') : null].filter(Boolean));
  }
  function fermeOnglet() {
    if (!onglet || onglet.closed) return;
    // Sans la question « quitter sans enregistrer ? » : rien n'est à garder sur ce poste.
    try { onglet.addEventListener('beforeunload', e => e.stopImmediatePropagation(), true); onglet.onbeforeunload = null; } catch (e) {}
    onglet.close(); onglet = null; B.z = null; window.focus();
  }

  /* ---------- mon avis, puis au revoir ---------- */
  function avis() {
    if (ecran === 'avis') return;
    document.querySelectorAll('.voile').forEach(x => x.remove());
    const rep = {}, Q = [['comment', 'C\'était comment ?', [['😍', 'Génial'], ['🙂', 'Bien'], ['😐', 'Bof'], ['😕', 'Pas pour moi']]],
      ['prefere', 'Qu\'as-tu préféré ?', [['🧠', 'Les défis'], ['🎲', 'Le plateau'], ['🤝', 'Aider mon clan'], ['🧩', 'Créer mon jeu']]],
      ['suite', 'As-tu envie de continuer à programmer ?', [['🚀', 'Oui !'], ['🤔', 'Un peu'], ['✋', 'Non']]]];
    const carte = el('div', { class: 'carte' }); montre('avis', el('div', { class: 'ecran' }, carte));
    const va = k => {
      if (k === Q.length) {
        const c = el('input', { class: 'long', maxlength: 140, autocomplete: 'off', 'aria-label': 'Ta phrase' });
        carte.replaceChildren(el('h1', {}, 'Un mot à ajouter ?'), el('form', { onsubmit: async e => {
          e.preventDefault(); if (S.avis) return; S.avis = 1; garde(); await envoie('/avis', { jeton: S.jeton, ...rep, phrase: c.value }); if (ecran === 'avis') auRevoir();
        } }, c, el('p', {}, 'Tu peux laisser vide. Ton prénom n\'est pas gardé.'), el('button', { class: 'fort' }, 'Terminer'))); return c.focus();
      }
      const [cle, q, l] = Q[k]; carte.replaceChildren(el('h1', {}, q), el('div', { class: 'choix humeurs' }, l.map(([i, t], n) => el('button', { onclick: () => { rep[cle] = n; va(k + 1); } }, i, el('small', {}, t)))));
    };
    va(0);
  }
  function auRevoir() {
    if (ecran === 'fin') return;
    document.querySelectorAll('.voile').forEach(x => x.remove());
    montre('fin', el('div', { class: 'ecran nuit' }, el('div', { class: 'vue' }, el('div', { class: 'rond' }, S.perso), el('h1', {}, 'Bravo ' + S.prenom + ' !'),
      el('p', {}, (S.e ? 'Tu as créé un jeu et trouvé ' : 'Tu as trouvé ') + S.b + (S.b > 1 ? ' bonnes réponses' : ' bonne réponse') + '. À bientôt à Campin !'))));
  }

  /* ---------- les nouvelles de srv-campin ---------- */
  window.A6_POUCE = n => n >= 100 ? ETAPES[n - 100].a : POUCE[DEFIS6[n].t];
  let phaseVue = '', dernier = -1;
  function etat(e, coupure) {
    const avant = E; E = e; branche = true; seul = false;
    if (S.prenom && ((e.id && S.id && e.id !== S.id) || (!e.id && !coupure && avant && avant.id === S.id && S.id))) {
      // Un autre groupe arrive, ou le professeur a tout effacé : rien ne reste du précédent.
      fermeOnglet(); S = neuf(); try { sessionStorage.removeItem(CLE); } catch (x) {} occupe = false; phaseVue = ''; dernier = -1;
      document.querySelectorAll('.voile,.mot').forEach(x => x.remove()); return presentation();
    }
    if (S.prenom && e.id && !S.id) { S.id = e.id; garde(); }          // parti sans le serveur : il me rattrape
    if (!e.id && S.prenom) branche = false;                            // redémarré à vide : je continue seul
    if (S.prenom && e.id && e.id === S.id) {
      // Après un redémarrage du service (e.s change), les numéros repartent de 1 : le mien est à quelqu'un d'autre.
      const moi = e.s === S.s && e.joueurs.find(j => j.i === S.i);
      if (moi) { if (moi.p !== S.prenom || moi.cl !== S.cl) { S.prenom = moi.p; if (moi.cl >= 0) S.cl = moi.cl; garde(); } } else partage();
      if (dernier < 0) dernier = e.evts.reduce((m, x) => Math.max(m, x.n), 0);
      e.evts.filter(x => x.n > dernier).forEach(x => {
        dernier = x.n;
        if (x.t === 'mot' && x.vers === S.i) { const de = e.joueurs.find(j => j.i === x.de); if (de) annonce(de.a + ' ' + de.p + ' : ' + MOTS[x.k]); }
        if (x.t === 'indice' && x.vers === S.i) indices();
        if (x.t === 'aide' && x.i === S.i) { const j = e.joueurs.find(y => y.i === x.de); annonce('🗝️ Ton indice a aidé ' + (j ? j.p : 'ton clan') + ' : une clé de plus !'); }
        if (x.t === 'porte') annonce('🚪 La porte s\'ouvre : bravo à tous !');
      });
      if (e.phase !== phaseVue) {
        const p = phaseVue; phaseVue = e.phase;
        if (e.phase !== 'atelier' && e.phase !== 'fin' && S.atelier && p) S.atelier = S.c >= CASES ? S.atelier : 0;
        // Un défi commencé ou un pion qui bouge se finit tranquillement ; la fin et les blocs, eux, s'ouvrent tout de suite.
        if (e.phase === 'fin' || e.phase === 'atelier' || (!occupe && !['defi', 'resultat', 'atelier', 'aider', 'clan'].includes(ecran))) suite();
      }
    }
    entree(); dessine(); bandeau();
  }
  presentation(); if (S.prenom) suite();
  suis(etat, () => { branche = false; seul = true; entree(); if (S.prenom && ecran === 'presentation' && !E) suite(); dessine(); });
})();
