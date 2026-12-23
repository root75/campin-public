/* Accueil des 6e primaires, l'écran du tableau : tous les pions sur le même plateau, et les quatre moments de la visite.
   Comme au plateau des classes, les prénoms n'y sont pas affichés à côté des cases (pas de classement lisible) : on les
   voit à l'arrivée, au survol d'un pion, et quand quelqu'un réussit. */
(function () {
  if (!Garde.ouvert()) return Garde.ferme('🎲 Accueil des 6e primaires');
  const { el, plateau, envoie, suis, CLANS } = A6, app = document.getElementById('app'), ID = 'accueil-6e-partie', CLE = 'accueil-6e-cle';
  const lis = c => { try { return localStorage.getItem(c) || ''; } catch (e) { return ''; } }, ecris = (c, v) => { try { v ? localStorage.setItem(c, v) : localStorage.removeItem(c); } catch (e) {} };
  // Le service prend les règles d'ici : changer le plateau ne demande pas de le réinstaller. PLATEAU : minutes prévues.
  const REGLES = { cases: A6.CASES, portes: A6.PORTES }, PLATEAU = 10;
  let E = null, dernier = -1, file = [], libre = 0;
  const MOMENTS = [['accueil', 'Ouvrir aux enfants'], ['jeu', 'Lancer le plateau'], ['atelier', 'Créer son jeu'], ['fin', 'Au revoir']];
  const etapes = el('div', { class: 'etapes' }), srv = el('span', { class: 'etatsrv' }, 'Connexion à srv-campin…'), scene = el('div', { class: 'scene' }), nouvelle = el('div', { class: 'bas nouvelle', 'aria-live': 'polite' });
  app.append(el('div', { class: 'jeu tab' }, el('div', { class: 'haut' }, etapes, srv), scene, nouvelle));

  async function prof(d) {
    let r = await envoie('/prof', { ...d, cle: lis(CLE) });
    if (r.code === 403) r = await demandeCle(d);
    if (r.code !== 200) srv.textContent = r.code ? '⚠️ Refusé (' + (r.raison || r.code) + ')' : '⚠️ srv-campin ne répond pas';
    return r;
  }
  const demandeCle = d => new Promise(ok => {
    const c = el('input', { type: 'password', autocomplete: 'off', 'aria-label': 'Clé du professeur' });
    const f = fenetre('Clé du professeur', el('form', { onsubmit: async e => { e.preventDefault(); ecris(CLE, c.value); f.remove(); const r = await envoie('/prof', { ...d, cle: c.value }); if (r.code === 403) ecris(CLE, ''); ok(r); } }, c, ' ', el('button', { class: 'fort' }, 'OK')), () => ok({ code: 403, raison: 'clé' }));
    c.focus();
  });
  function fenetre(titre, corps, ferme) {
    const f = el('div', { class: 'voile', onclick: e => { if (e.target === f) { f.remove(); ferme && ferme(); } } }, el('div', { class: 'carte' }, el('h2', {}, titre), corps));
    document.body.append(f); return f;
  }
  async function moment(p) {
    if (p !== 'accueil' || (E && E.id)) return prof({ action: 'phase', phase: p });
    const r = await prof({ action: 'ouvrir', ...REGLES }); if (r.id) ecris(ID, JSON.stringify([r.id, Date.now()]));
  }
  function joueur(j) {
    const f = fenetre(j.a + ' ' + j.p, el('div', { class: 'choix' },
      el('button', { onclick: () => { prof({ action: 'cacher', i: j.i }); f.remove(); } }, 'Remplacer son prénom par son animal'),
      el('button', { onclick: () => { prof({ action: 'retirer', i: j.i }); f.remove(); } }, 'Retirer ce pion')));
  }
  /** Le plateau a duré le temps prévu : le bouton de la création s'allume. C'est le professeur qui lance. */
  const tard = () => E && E.phase === 'jeu' && E.min >= PLATEAU;
  function boutons() {
    const id = E && E.id, k = id ? MOMENTS.findIndex(m => m[0] === E.phase) : -1; let ancien = [];
    try { ancien = JSON.parse(lis(ID) || '[]'); } catch (e) {}
    etapes.replaceChildren(...MOMENTS.map(([p, t], n) => el('button', { class: n === k ? 'ici' : n === 2 && tard() ? 'suite' : '', disabled: !E || (!id && n > 0), onclick: () => moment(p) }, (n + 1) + '. ' + t)));
    if (id && E.phase === 'jeu' && E.ouvertes < A6.PORTES.length) etapes.append(el('button', { onclick: () => prof({ action: 'porte' }) }, '🔓 Ouvrir la porte'));
    // À montrer avant de lancer la création : où l'on va, en trente secondes.
    if (id && (E.phase === 'jeu' || E.phase === 'atelier')) etapes.append(el('button', { onclick: () => window.open('../turbowarp/fullscreen.html?project_url=' + encodeURIComponent(new URL('attrape-la-chouette-fini.sb3?v=20261223e', location.href)), 'accueil6e-fini') }, '🎮 Montrer le jeu fini'));
    if (id && E.phase === 'fin') etapes.append(el('button', { onclick: () => bilan() }, '📋 Le bilan'), el('button', { onclick: async () => {
      // Le bilan (sans prénom) est gardé sur ce poste avant que tout s'efface.
      const r = await prof({ action: 'bilan' }); if (r.code !== 200) return;
      ecris(BILANS, JSON.stringify([...bilans(), { quand: new Date().toLocaleString('fr-BE', { dateStyle: 'short', timeStyle: 'short' }), ...r }].slice(-10)));
      ecris(ID, ''); prof({ action: 'effacer' });
    } }, '🧹 Garder le bilan, effacer les prénoms'));
    if (E && !id && bilans().length) etapes.append(el('button', { onclick: () => montreBilans(bilans()) }, '📋 Bilans gardés (' + bilans().length + ')'));
    // Le service a redémarré en pleine partie : on la rouvre, les postes reviennent avec leur avance.
    if (E && !id && ancien[0] && Date.now() - ancien[1] < 7200000) etapes.append(el('button', { onclick: () => prof({ action: 'ouvrir', reprendre: ancien[0], ...REGLES }) }, '↩ Reprendre la partie coupée'));
  }
  /* ---------- le bilan : des nombres et des phrases, jamais un prénom ---------- */
  const BILANS = 'accueil-6e-bilans', bilans = () => { try { return JSON.parse(lis(BILANS) || '[]'); } catch (e) { return []; } };
  const LIB = { comment: ['C\'était comment ?', ['Génial', 'Bien', 'Bof', 'Pas pour moi']], prefere: ['Préféré', ['Les défis', 'Le plateau', 'Aider mon clan', 'Créer mon jeu']], suite: ['Envie de continuer à programmer', ['Oui', 'Un peu', 'Non']] };
  const TYPES = { robot: 'Programmer le robot', pixels: 'Dessiner en pixels', ordre: 'Remettre dans l\'ordre', mot: 'Codes et nombres', choix: 'Logique' };
  function lignes(b) {
    const parType = {};
    Object.entries(b.defis).forEach(([n, [vus, justes]]) => { const t = TYPES[DEFIS6[n].t], x = parType[t] = parType[t] || [0, 0]; x[0] += vus; x[1] += justes; });
    return [['Enfants', b.joueurs], ['Arrivés au château', b.arrives], ['Bonnes réponses', b.bonnes], ['Coups de main réussis', b.aides], ...(b.etapes ? [['Jeu créé', ['bouger', 'attraper', 'compter', 'chrono', 'fantôme'].slice(0, b.etapes.length).map((t, k) => t + ' ' + b.etapes[k]).join(' · ')]] : []),
      ...Object.entries(parType).map(([t, [n, j]]) => [t, j + ' réussis sur ' + n]),
      ...Object.entries(LIB).map(([q, [t, l]]) => [t, l.map((x, k) => x + ' ' + b.avis[q][k]).join(' · ')]), ...b.phrases.map(p => ['💬', p])];
  }
  function montreBilans(l) {
    const texte = l.map(b => (b.quand ? 'Visite du ' + b.quand + '\n' : '') + lignes(b).map(x => x.join(' : ')).join('\n')).join('\n\n');
    fenetre('📋 Le bilan', el('div', {}, el('div', { class: 'bilan' }, l.map(b => [b.quand ? el('h2', {}, b.quand) : null, el('table', {}, lignes(b).map(([a, v]) => el('tr', {}, el('td', {}, el('b', {}, a)), el('td', {}, String(v)))))]).flat()),
      el('button', { onclick: e => { const t = e.currentTarget; navigator.clipboard.writeText(texte).then(() => t.textContent = 'Copié ✓'); } }, 'Copier')));
  }
  async function bilan() { const r = await prof({ action: 'bilan' }); if (r.code === 200) montreBilans([r]); }

  let vue = '', signature = '';
  function dessine() {
    const s = JSON.stringify([E.id, E.phase, E.ouvertes, tard()]); if (s !== signature) { signature = s; boutons(); }
    srv.textContent = E.id ? E.joueurs.filter(j => j.la).length + ' enfants' + (E.phase === 'jeu' || E.phase === 'atelier' ? ' · ' + E.min + ' min' : '') : 'srv-campin répond';
    const v = E.id && E.phase === 'jeu' ? 'plateau' : 'texte'; if (v !== vue) { scene.replaceChildren(); vue = v; }
    if (v === 'plateau') {
      plateau(scene, E.joueurs, { ouvertes: E.ouvertes, cles: E.cles, besoin: E.besoin, clic: joueur });
      const sos = E.joueurs.filter(j => j.la && j.w === 3);
      // Ni son clan ni les autres n'ont répondu après deux minutes : c'est au professeur de passer.
      if (Date.now() > libre) nouvelle.textContent = sos.length ? '🙋 ' + sos.map(j => j.a + ' ' + j.p).join(', ') + (sos.length > 1 ? ' attendent' : ' attend') + ' un coup de main.' : E.besoin ? '🔒 ' + Math.min(E.cles, E.besoin) + ' 🗝️ sur ' + E.besoin + ' : chaque bonne réponse donne une clé.' : '🚪 Toutes les portes sont ouvertes : en route vers le château !';
      return;
    }
    nouvelle.textContent = '';
    const b = el('div', { class: 'bienvenue' });
    if (!E.id) {
      const lien = new URL('index.html?cle=' + Garde.cleJour(), location.href).href;
      b.append(el('h1', {}, '🎲 Accueil des 6e primaires'), el('p', { class: 'lien' }, 'Adresse du jour, à envoyer sur les postes : ', el('input', { readonly: true, value: lien, onclick: e => e.currentTarget.select() }), ' ',
        el('button', { onclick: e => { const t = e.currentTarget; navigator.clipboard.writeText(lien).then(() => t.textContent = 'Copié ✓'); } }, 'Copier')));
    } else if (E.phase === 'accueil') b.append(el('h1', {}, E.joueurs.length ? 'Bienvenue !' : 'Bienvenue ! Clique sur « Je joue ! »'), el('div', { class: 'noms' }, E.joueurs.map(j => el('button', { onclick: () => joueur(j) }, j.a + ' ' + j.p))));
    else if (E.phase === 'atelier') {
      // Combien en sont où, sans prénom ; un prénom seulement pour aller aider.
      const la = E.joueurs.filter(j => j.la), sos = la.filter(j => j.w === 3);
      b.append(el('h1', {}, '🦉 Chacun crée son jeu'), el('div', { class: 'avancee' }, ['Mon héros bouge partout', 'Il attrape la chouette', 'Je compte les points', 'Le chrono : 30 secondes', 'Le fantôme me poursuit'].map((t, k) => {
        const n = la.filter(j => j.e > k).length; return el('div', {}, el('b', {}, t), el('div', { class: 'jauge' }, el('i', { style: 'width:' + 100 * n / Math.max(1, la.length) + '%' })), el('span', {}, n + ' sur ' + la.length)); })),
        el('p', { style: 'font-size:1.7rem' }, sos.length ? '🙋 ' + sos.map(j => j.a + ' ' + j.p).join(', ') + (sos.length > 1 ? ' attendent' : ' attend') + ' un coup de main.' : 'Ton jeu marche ? Fais-le essayer à ton voisin.'));
    }
    else {
      const aidants = E.joueurs.filter(j => j.h);
      b.append(el('h1', {}, '🏰 Bravo à tous !'), el('p', { style: 'font-size:1.7rem' }, 'Ensemble, vous avez gagné ' + E.cles + ' clés 🗝️. À bientôt à Campin !'),
        aidants.length ? el('h2', {}, '🤝 Ils ont aidé leur clan') : '', el('div', { class: 'clan' }, aidants.map(j => el('span', { style: '--cl:' + (CLANS[j.cl] || [])[2] }, j.a + ' ' + j.p))));
    }
    scene.replaceChildren(b);
  }
  function nouvelles() {
    if (dernier < 0) dernier = E.evts.reduce((m, x) => Math.max(m, x.n), 0);
    const nom = i => { const j = E.joueurs.find(x => x.i === i); return j && j.a + ' ' + j.p; };
    E.evts.filter(x => x.n > dernier).forEach(x => {
      dernier = x.n;
      if (x.t === 'porte') file = ['🚪 La porte s\'ouvre ! Bravo à tous !'];
      else if (x.t === 'arrive' && nom(x.i)) file.push('🏰 ' + nom(x.i) + ' arrive au château !');
      else if (x.t === 'aide' && nom(x.i)) file.unshift('🤝 ' + nom(x.i) + ' a donné un coup de main : une clé de plus !');
      else if (x.t === 'juste' && nom(x.i) && file.length < 2) file.push('🎉 ' + nom(x.i) + ' a trouvé !');
    });
  }
  // Une nouvelle à la fois, cinq secondes chacune : l'écran reste calme.
  setInterval(() => { if (E && E.id && E.phase === 'jeu' && file.length && Date.now() > libre) { nouvelle.textContent = file.shift(); libre = Date.now() + 5000; } }, 400);
  suis(e => { if (!e.id || (E && e.id !== E.id)) { dernier = e.id ? 0 : -1; file = []; } E = e; if (e.id) nouvelles(); signature = signature || ''; dessine(); },
    () => { srv.textContent = '⚠️ srv-campin ne répond pas : les enfants continuent chacun sur leur poste.'; });
  boutons();
})();
