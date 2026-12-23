/* Ce que partagent la page des enfants (jeu.js) et celle du tableau (tableau.js) : les règles du plateau, son dessin,
   et le lien avec le service de srv-campin (campin-pedagogique, outils/accueil-6e). */
(function () {
  const el = (n, a, ...e) => {
    const x = document.createElement(n);
    for (const k in a || {}) k === 'html' ? x.innerHTML = a[k] : k.startsWith('on') ? x[k] = a[k] : a[k] === true ? x.setAttribute(k, '') : a[k] != null && a[k] !== false && x.setAttribute(k, a[k]);
    e.flat(Infinity).forEach(c => c != null && x.append(c)); return x;
  };
  const R = { CASES: 30, PORTES: [[10, 2], [20, 5]],
    SPECIALES: { 4: '🚀', 13: '🚀', 24: '🚀', 8: '🕳️', 18: '🕳️', 27: '🕳️', 6: '🎁', 15: '🎁', 22: '🎁' },
    PERSOS: ['🦊', '🐼', '🦉', '🐙', '🦖', '🐝', '🐢', '🦄', '🐧', '🦁', '🐸', '🦋', '🐬', '🦔', '🐞', '🦀', '🐳', '🐨', '🐯', '🐺'],
    CLANS: [['☀️', 'Soleil', '#e0a100'], ['🌙', 'Lune', '#5b4fc4'], ['⚡', 'Éclair', '#d9512c'], ['❄️', 'Flocon', '#1f8fc4'], ['🌿', 'Feuille', '#2f9e78'],
      ['🌊', 'Vague', '#16697a'], ['🔥', 'Flamme', '#b3261e'], ['🌸', 'Fleur', '#c2478f']],
    MOTS: ['👏 Bravo !', '💪 Courage !', '👋 Coucou !', '🍀 Bonne chance !', '🎉 Trop fort !', '🤝 On y va ensemble !'] };

  /* ---------- le plateau ---------- */
  const LARG = 1000, HAUT = 560, PAR = 8;
  function place(c) {
    const rang = Math.floor(c / PAR), k = c % PAR, x = rang % 2 ? PAR - 1 - k : k;
    return [75 + x * 121.4, HAUT - 80 - rang * 128 + Math.sin(c * 0.9) * 16];
  }
  const svg = (n, a, t) => { const x = document.createElementNS('http://www.w3.org/2000/svg', n); for (const k in a) x.setAttribute(k, a[k]); if (t != null) x.textContent = t; return x; };
  /** joueurs : [{ i, p, a, c }] ; options : { moi, ouvertes, noms, clic(joueur) }. Se redessine en place : les pions glissent. */
  function plateau(hote, joueurs, o) {
    o = o || {};
    let s = hote.querySelector('svg.pl');
    if (!s) {
      s = svg('svg', { class: 'pl', viewBox: '0 0 ' + LARG + ' ' + HAUT, role: 'img', 'aria-label': 'Le plateau, ' + R.CASES + ' cases' });
      const pts = Array.from({ length: R.CASES + 1 }, (_, c) => place(c));
      const d = pts.map((p, c) => {
        if (!c) return 'M' + p; const q = pts[c - 1];
        return Math.floor(c / PAR) !== Math.floor((c - 1) / PAR) ? 'C' + [q[0] + (q[0] > 500 ? 90 : -90), q[1], p[0] + (p[0] > 500 ? 90 : -90), p[1], p[0], p[1]] : 'L' + p;
      }).join(' ');
      s.append(svg('path', { d, class: 'pl-bord' }), svg('path', { d, class: 'pl-route' }));
      pts.forEach((p, c) => {
        const porte = R.PORTES.findIndex(q => q[0] === c), g = svg('g', { class: 'pl-case c' + c % 5 + (porte >= 0 ? ' pl-porte' : ''), transform: 'translate(' + p + ')' });
        if (porte >= 0) g.dataset.porte = porte;
        g.append(svg('circle', { r: c === R.CASES ? 40 : 31 }),
          svg('text', { y: 1, class: R.SPECIALES[c] || !c || c === R.CASES || porte >= 0 ? 'gros' : '' }, !c ? '🚩' : c === R.CASES ? '🏰' : porte >= 0 ? '🔒' : R.SPECIALES[c] || c));
        s.append(g);
      });
      s.append(svg('g', { class: 'pl-pions' })); hote.append(s);
    }
    s.querySelectorAll('.pl-porte').forEach(g => {
      const ouverte = Number(g.dataset.porte) < (o.ouvertes || 0);
      g.classList.toggle('ouverte', ouverte); g.querySelector('text').textContent = ouverte ? '🚪' : '🔒';
    });
    const zone = s.querySelector('.pl-pions'), la = new Set(), foule = {};
    [...joueurs].sort((a, b) => (a.i === o.moi) - (b.i === o.moi) || a.i - b.i).forEach(j => {
      const k = foule[j.c] = (foule[j.c] || 0) + 1, moi = j.i === o.moi, [x, y] = place(j.c);
      // Le mien au centre de sa case, les autres autour, en couronnes de huit.
      const a = k * 0.785, r = moi ? 0 : 30 + 13 * Math.floor((k - 1) / 8), cle = 'p' + j.i; la.add(cle);
      let g = zone.querySelector('[data-j="' + cle + '"]');
      if (!g) {
        g = svg('g', { class: 'pl-pion', 'data-j': cle }); g.append(svg('title', {}, ''), svg('circle', { r: 17 }), svg('text', { class: 'a', y: 1 }), svg('text', { class: 'n', y: 33 }));
        zone.append(g);
      }
      g.style.transform = 'translate(' + (x + Math.cos(a) * r) + 'px,' + (y + Math.sin(a) * r) + 'px)' + ' scale(' + (moi ? 1.75 : o.taille || 1) + ')';
      g.classList.toggle('moi', moi); g.classList.toggle('absent', j.la === 0);
      const cl = R.CLANS[j.cl]; g.querySelector('circle').style.stroke = cl ? cl[2] : ''; g.classList.toggle('mien', cl && o.clan === j.cl);
      g.querySelector('title').textContent = j.p + (cl ? ' (' + cl[1] + ')' : ''); g.querySelector('.a').textContent = j.a;
      g.querySelector('.n').textContent = moi ? 'Toi' : '';
      g.onclick = o.clic && !moi ? () => o.clic(j) : null; g.style.cursor = g.onclick ? 'pointer' : '';
      if (moi) zone.append(g);
    });
    zone.querySelectorAll('.pl-pion').forEach(g => { if (!la.has(g.dataset.j)) g.remove(); });
    return s;
  }

  /* ---------- le lien avec srv-campin ---------- */
  // ?service=… : seulement pour un essai sur la même machine.
  const essai = new URLSearchParams(location.search).get('service');
  const ADRESSE = essai && /^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(essai) ? essai : 'https://direct.louviaux.com:8444';
  async function envoie(chemin, corps) {
    const arret = new AbortController(), m = setTimeout(() => arret.abort(), 5000);
    try {
      // En texte simple : pas de question préalable du navigateur à chaque envoi.
      const r = await fetch(ADRESSE + chemin, { method: 'POST', body: JSON.stringify(corps), signal: arret.signal, cache: 'no-store' });
      return { code: r.status, ...(await r.json()) };
    } catch (e) { return { code: 0 }; } finally { clearTimeout(m); }
  }
  /** etat(e, coupure) à chaque nouvelle ; coupe() quand le service ne répond plus. Le navigateur se rebranche seul. */
  function suis(etat, coupe) {
    let vivant = false, coupure = true, garde = setTimeout(perdu, 6000);
    function perdu() { vivant = false; coupure = true; coupe(); }
    function ouvre() {
      const f = new EventSource(ADRESSE + '/flux');
      f.onmessage = ev => { clearTimeout(garde); garde = 0; const c = coupure; vivant = true; coupure = false; etat(JSON.parse(ev.data), c); };
      f.onerror = () => {
        if (!garde) garde = setTimeout(perdu, vivant ? 4000 : 0);
        if (f.readyState === 2) { f.close(); setTimeout(ouvre, 5000); }   // un refus net : EventSource n'insiste pas seul
      };
    }
    ouvre();
  }
  window.A6 = { ...R, el, plateau, place, envoie, suis };
})();
