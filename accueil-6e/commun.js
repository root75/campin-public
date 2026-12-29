/* Ce que partagent la page des enfants (jeu.js) et celle du tableau (tableau.js) : les règles du jeu, le plateau,
   et le lien avec le service de srv-campin (campin-pedagogique, outils/accueil-6e). */
(function () {
  const el = (n, a, ...e) => {
    const x = document.createElement(n);
    for (const k in a || {}) k === 'html' ? x.innerHTML = a[k] : k.startsWith('on') ? x[k] = a[k] : a[k] === true ? x.setAttribute(k, '') : a[k] != null && a[k] !== false && x.setAttribute(k, a[k]);
    e.flat(Infinity).forEach(c => c != null && x.append(c)); return x;
  };
  const R = { // Une dizaine de minutes de plateau : l'essentiel de la visite est la création du jeu (Vincent, 23/12/2026).
    CASES: 12, PORTES: [[6, 2]],
    SPECIALES: { 4: '🚀', 9: '🕳️', 10: '🚀' },
    PERSOS: ['🦊', '🐼', '🦉', '🐙', '🦖', '🐝', '🐢', '🦄', '🐧', '🦁', '🐸', '🦋', '🐬', '🦔', '🐞', '🦀', '🐳', '🐨', '🐯', '🐺'],
    CLANS: [['☀️', 'Soleil', '#e0a100'], ['🌙', 'Lune', '#5b4fc4'], ['⚡', 'Éclair', '#d9512c'], ['❄️', 'Flocon', '#1f8fc4'], ['🌿', 'Feuille', '#2f9e78'],
      ['🌊', 'Vague', '#16697a'], ['🔥', 'Flamme', '#b3261e'], ['🌸', 'Fleur', '#c2478f']],
    MOTS: ['👏 Bravo !', '💪 Courage !', '👋 Coucou !', '🍀 Bonne chance !', '🎉 Trop fort !', '🤝 On y va ensemble !'] };

  /* ---------- le plateau : celui des classes ---------- */
  /* Le dessin vient tel quel de pas-a-pas/plateau.js (Vincent, 23/12/2026 : « notre plateau à nous, on peut pas le
     récupérer ? ») : monde de la semaine, chemin sinueux, cases à découvrir, cadeaux. Ce fichier-là n'est pas modifié ;
     il ne pose ses styles qu'en ouvrant un tableau, d'où cet aller-retour vide. */
  Plateau.tableau({ classes: [''], serveur: () => new Promise(() => {}), erreur() {} }); Plateau.ferme();
  const TYPES_SP = { '🚀': 'fusee', '🕳️': 'trou' };
  // Là-bas, un personnage n'appartient qu'à un élève ; ici plusieurs enfants ont le même : un nom interne par joueur.
  const cle = j => 'j' + j.i;
  /** joueurs : [{ i, p, a, c, cl, w }] ; options : { moi, ouvertes, cles, besoin, clic(joueur) }. */
  function plateau(hote, joueurs, o) {
    o = o || {};
    const l = [...joueurs].sort((a, b) => (b.i === o.moi) - (a.i === o.moi) || a.i - b.i), porte = R.PORTES[o.ouvertes || 0], moi = l.find(j => j.i === o.moi);
    const sig = JSON.stringify([l.map(j => [j.i, j.p, j.a, j.c, j.cl, j.la, !!j.w]), o.ouvertes, o.cles, o.besoin]), mien = moi ? moi.c : -1;
    hote.a6 = { l, o };
    if (hote.sig === sig) return;
    // Les autres bougent sans cesse : un dessin toutes les 3 s suffit. Mon pion, lui, n'attend pas.
    const reste = (hote.quand || 0) + 3000 - Date.now();
    if (hote.sig && mien === hote.mien && reste > 0) { hote.plusTard = hote.plusTard || setTimeout(() => { hote.plusTard = 0; if (hote.isConnected) plateau(hote, hote.a6.l, hote.a6.o); }, reste); return; }
    clearTimeout(hote.plusTard); hote.plusTard = 0;
    const z = Plateau.plateau({ cases: R.CASES, portes: R.PORTES.map(q => q[0]), porte: porte ? { c: porte[0], besoin: o.besoin || porte[1] } : null, cles: o.cles || 0,
      speciales: Object.fromEntries(Object.entries(R.SPECIALES).map(([c, e]) => [c, TYPES_SP[e]])),
      clan: { clans: R.CLANS.map(([d, n, coul]) => ({ d, i: d, n, coul })) },
      pions: l.map(j => ({ p: cle(j), c: j.c, n: j.p, k: j.cl, h: j.w })) }, moi ? cle(moi) : '', hote.sig ? { vu: hote.vu, moi: hote.mien } : null);
    z.classList.add('pl-large');
    z.querySelectorAll('.pl-pion').forEach(x => {
      const j = l.find(y => cle(y) === x.dataset.p); x.firstChild.textContent = j.a;
      x.title = j.p + (R.CLANS[j.cl] ? ' (' + R.CLANS[j.cl][1] + ')' : ''); x.classList.toggle('absent', j.la === 0);
      if (o.clic && j !== moi) { x.style.cursor = 'pointer'; x.onclick = () => o.clic(j); }
    });
    // Douze cases sur des rangées de cinq, en serpentin : sur les huit des classes, elles seraient étirées.
    const COL = 5; z.style.gridTemplateColumns = 'repeat(' + COL + ',minmax(0,1fr))';
    z.querySelectorAll('.pl-case').forEach((c, i) => { const r = Math.floor(i / COL), x = i % COL; c.style.gridRow = r + 1; c.style.gridColumn = (r % 2 ? COL - 1 - x : x) + 1; });
    // Une visite entière tient sur une case (au départ, devant une porte) : les pions y rapetissent.
    z.querySelectorAll('.pl-case').forEach(c => { const n = c.querySelectorAll('.pl-pion').length; c.classList.toggle('foule', n > 4 && n < 11); c.classList.toggle('cohue', n > 10); });
    // Le nouveau dessin se prépare caché, sa route tracée, puis prend la place de l'ancien : rien ne clignote.
    const avant = [...hote.children]; z.style.visibility = avant.length ? 'hidden' : ''; hote.append(z);
    setTimeout(() => { z.style.visibility = ''; avant.forEach(x => x.remove()); }, 60);
    Object.assign(hote, { sig, mien, vu: Number(z.dataset.vu), quand: Date.now() });
  }
  /** Le dé du plateau des classes : il roule, puis se pose sur n. */
  async function de(n, vite) {
    const f = el('div', { class: 'pl-de pl-de-emoji pl-de-roule' }, '🎲'), mot = el('p', { class: 'pl-de-mot' }, 'Le dé roule…');
    const z = el('div', { class: 'pl-des', role: 'status' }, el('p', { class: 'pl-bravo' }, '✅ Bravo !'), el('div', { class: 'pl-des-rang' }, f), mot);
    const attend = ms => new Promise(ok => setTimeout(ok, ms * vite)); document.body.append(z);
    await attend(1800); f.className = 'pl-de pl-de-chiffre pl-de-pose'; f.textContent = n; mot.textContent = 'Tu avances de ' + n + (n > 1 ? ' cases !' : ' case !');
    await attend(1500); z.remove();
  }

  /* ---------- le lien avec srv-campin ---------- */
  // ?service=… : seulement pour un essai sur la même machine.
  const essai = new URLSearchParams(location.search).get('service');
  const ADRESSE = essai && /^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(essai) ? essai : 'https://direct.louviaux.com:8445';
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
  window.A6 = { ...R, el, plateau, de, envoie, suis };
})();
