/* La démonstration, pour essayer l'aide du clan sans srv-campin ni enfants : index.html?prof=chouette&demo=1 ; &demo=creation commence à la
   création du jeu.
   Onze camarades imaginaires jouent dans ce navigateur, avec les mêmes messages que le vrai service (campin-pedagogique,
   outils/accueil-6e). Sans ?demo, ce fichier ne fait rien. */
(function () {
  if (!new URLSearchParams(location.search).has('demo') || !window.Garde || !Garde.ouvert()) return;
  const VITE = window.A6_VITE ? 0.1 : 1, dans = (ms, f) => setTimeout(f, ms * VITE), hasard = n => Math.floor(Math.random() * n);
  const PORTES = A6.PORTES, E = { id: 'demo', s: 'demo', phase: 'accueil', ouvertes: 0, evts: [], aides: 0, joueurs:
    ['🐼 Zoé', '🐙 Noah', '🦄 Inès', '🦖 Sacha', '🐝 Lina', '🐢 Tom', '🦁 Maya', '🐸 Hugo', '🦋 Jade', '🐧 Adam', '🐯 Rose'].map((t, k) => {
      const [a, p] = t.split(' '); return { i: k + 2, p, a, c: 0, b: 0, cl: k < 3 ? 0 : k < 7 ? 1 : 2, h: 0, q: null, w: 0, la: 1 }; }) };
  const creation = new URLSearchParams(location.search).get('demo') === 'creation';
  let n = 0, moi = null, recus = [], dis = () => {}, coupure = true;
  const evt = e => { E.evts = [...E.evts, { ...e, n: ++n }].slice(-12); };
  const besoin = () => E.ouvertes < PORTES.length ? PORTES[E.ouvertes][1] * E.joueurs.length : 0, cles = () => E.joueurs.reduce((s, j) => s + j.b + j.h, 0);
  function envoieEtat() {
    while (besoin() && cles() >= besoin()) evt({ t: 'porte', c: PORTES[E.ouvertes++][0] });
    dis(JSON.parse(JSON.stringify({ ...E, cles: cles(), besoin: besoin() })), coupure); coupure = false;
  }
  function trouve(j) { j.b++; j.q = null; j.w = 0; j.c = Math.min(j.c + 1 + hasard(3), (PORTES[E.ouvertes] || [A6.CASES])[0]); evt({ t: 'juste', i: j.i }); }
  const camarades = () => E.joueurs.filter(j => j !== moi), clan = () => camarades().filter(j => j.cl === 0);
  const cree = () => E.phase === 'atelier' || moi.c >= A6.CASES;
  function joue() { const l = camarades().filter(j => j.q == null), j = l[hasard(l.length)]; if (j) trouve(j); envoieEtat(); dans(2500 + hasard(2500), joue); }
  /** Un membre de mon clan bloque : à moi de l'aider. Un seul à la fois. */
  function bloque() {
    if (!clan().some(j => j.q != null)) { const j = clan()[hasard(3)]; j.q = moi.e < 3 && cree() ? 100 + moi.e : hasard(DEFIS6.length); j.w = 1; envoieEtat(); }
    dans(45000, bloque);
  }
  const REP = {
    '/rejoindre': d => {
      moi = { i: 1, p: d.prenom, a: d.perso, c: d.case || 0, b: d.bonnes || 0, cl: -1, h: 0, q: null, w: 0, la: 1, e: d.etape || 0 };
      E.joueurs = [moi, ...camarades().filter(j => j.i !== 1)];
      dans(1500, () => { const debut = E.phase === 'accueil'; E.phase = creation ? 'atelier' : 'jeu'; moi.cl = 0; envoieEtat(); if (debut) { dans(4000, joue); dans(8000, bloque); } });
      return { jeton: 'demo', s: 'demo', i: 1, prenom: d.prenom };
    },
    '/avance': d => {
      if (!moi) return { code: 409 };
      if (d.bonnes > moi.b) evt({ t: 'juste', i: 1 });
      if ('d' in d) { moi.q = null; moi.w = 0; }
      moi.c = d.case; moi.e = d.etape; moi.b = Math.max(moi.b, d.bonnes);
    },
    '/demande': d => {
      moi.q = d.d; moi.w = 1; const j = clan()[hasard(3)];
      dans(5000, () => { if (moi.q !== d.d) return; recus.push({ de: j.i, x: A6_POUCE(d.d) }); evt({ t: 'indice', vers: 1 }); envoieEtat(); });
    },
    '/recus': () => ({ indices: recus.splice(0) }),
    '/indice': d => {
      const j = E.joueurs.find(x => x.i === d.vers); if (!j || j.q == null) return { code: 409 };
      dans(4000, () => { trouve(j); moi.h++; E.aides++; evt({ t: 'aide', i: 1, de: j.i }); envoieEtat(); });
    },
    '/mot': d => { dans(3000, () => { evt({ t: 'mot', de: d.vers, vers: 1, k: hasard(A6.MOTS.length) }); envoieEtat(); }); }
  };
  A6.envoie = async (chemin, d) => { const r = { code: 200, ...((REP[chemin] || (() => ({})))(d)) }; dans(200, envoieEtat); return r; };
  A6.suis = etat => { dis = etat; dans(300, envoieEtat); };
  document.body.append(A6.el('div', { class: 'demo' }, 'Démonstration : tes camarades sont imaginaires'));
})();
