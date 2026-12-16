/* L'île du clan — premier essai (Vincent, 16/12/2026 : « On peut imaginer un mini … ? » puis « Construit et je te dis »).
   Un jeu de construction en blocs, à nous : chaque clan bâtit ensemble une petite île vue en 3D isométrique ; chaque défi
   réussi rapporte des blocs à poser. Pas de classement : l'objectif est commun (l'île du clan grandit, des blocs nouveaux
   se découvrent), on nomme ceux qui trouvent, jamais les derniers ; au tableau, les îles sans les noms.
   Cet essai tourne seul dans le navigateur : trois camarades imaginaires construisent avec toi, rien n'est envoyé.
   La logique (Iles.*) est séparée du dessin pour être testée par node (tests/iles.cjs). */
(function () {
  const N = 10, HMAX = 8;
  // Les blocs : couleur du dessus, puis ils se découvrent au fil des blocs posés par le clan.
  const BLOCS = [
    { id: 'herbe', l: 'h', nom: 'Herbe', c: '#6cc24a', des: 0 },
    { id: 'pierre', l: 'p', nom: 'Pierre', c: '#a3a9b3', des: 0 },
    { id: 'bois', l: 'b', nom: 'Bois', c: '#b9824a', des: 0 },
    { id: 'sable', l: 's', nom: 'Sable', c: '#ecd58c', des: 0 },
    { id: 'feuilles', l: 'f', nom: 'Feuillage', c: '#2f9a5a', des: 12 },
    { id: 'verre', l: 'v', nom: 'Verre', c: '#bfe6f5', des: 12, verre: true },
    { id: 'brique', l: 'r', nom: 'Brique', c: '#c8553d', des: 28 },
    { id: 'fleur', l: 'l', nom: 'Fleurs', c: '#f28dc0', des: 28, fleur: true },
    { id: 'neige', l: 'n', nom: 'Neige', c: '#f6fbff', des: 45 },
    { id: 'lanterne', l: 'a', nom: 'Lanterne', c: '#ffd34d', des: 45, lumiere: true },
    { id: 'cristal', l: 'c', nom: 'Cristal', c: '#9b7cf0', des: 65, verre: true, lumiere: true }
  ];
  const PAR_DEFI = 4;                                   // une bonne réponse = 4 blocs à poser
  const OBJECTIFS = [30, 60, 100, 150];                 // l'objectif commun du clan, palier par palier
  const CLANS = [['☀️', 'Soleil', '#e0a100'], ['🌙', 'Lune', '#5b4fc4'], ['⚡', 'Éclair', '#d9512c'], ['❄️', 'Flocon', '#1f8fc4']];
  // Les défis de l'essai (écrits pour ici ; en classe ils viendraient de la banque du plateau, corrigés au serveur).
  const DEFIS = [
    ['Énigme', "J'ai des aiguilles mais je ne couds jamais. Qui suis-je ?", ['montre', 'unemontre', 'horloge', 'unehorloge', 'pendule']],
    ['Calcul malin', 'Combien font 25 + 25 + 25 + 25 ?', ['100', 'cent']],
    ['Suite', 'Quel nombre vient ensuite ? 1, 2, 4, 8, 16, …', ['32']],
    ['Géo', 'Quel est le plus grand océan du monde ?', ['pacifique', 'lepacifique', 'oceanpacifique']],
    ['Mots', 'Remets les lettres en ordre pour trouver un animal : V A L E H C', ['cheval']],
    ['Culture', 'Combien de pattes a une araignée ?', ['8', 'huit']],
    ['Énigme', 'Plus je sèche, plus je suis mouillée. Qui suis-je ?', ['serviette', 'uneserviette', 'essuie', 'unessuie']],
    ['Maths', 'Un carré a des côtés de 5 cm. Quel est son périmètre, en cm ?', ['20', '20cm', 'vingt']],
    ['Histoire', 'Comment appelle-t-on les grandes tombes en forme de triangle des rois égyptiens ?', ['pyramide', 'pyramides', 'lespyramides']],
    ['Suite', 'Quelle lettre vient ensuite ? A, C, E, G, …', ['i']],
    ['Calcul malin', 'Combien de minutes dans une heure et demie ?', ['90', 'quatrevingtdix', 'nonante']],
    ['Géo', 'Quelle est la capitale de la Belgique ?', ['bruxelles']],
    ['Mots', 'Quel est le contraire de « rapide » ?', ['lent', 'lente']],
    ['Énigme', 'Dans une maison, je monte et je descends sans jamais bouger. Qui suis-je ?', ['escalier', 'lescalier', 'unescalier', 'escaliers']],
    ['Culture', 'Quel est le plus grand animal du monde ?', ['baleinebleue', 'labaleinebleue', 'baleine', 'labaleine']],
    ['Maths', 'Combien font 9 × 6 ?', ['54']],
    ['Français', 'Conjugue « aller » au présent : nous …', ['allons', 'nousallons']],
    ['Suite', 'Quel nombre vient ensuite ? 100, 90, 80, 70, …', ['60', 'soixante']],
    ['Énigme', "Je suis pleine de trous, mais je retiens l'eau. Qui suis-je ?", ['eponge', 'uneeponge', 'leponge']],
    ['Calcul malin', 'La moitié de 3 000 ?', ['1500']]
  ];
  const norm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');

  // Une île : une grille N×N de piles de blocs { t, o } (t = type, o = 'base' | 'moi' | prénom). Une forme d'île par graine.
  function ileNeuve(graine) {
    let g = graine * 9301 + 49297; const hasard = () => (g = (g * 9301 + 49297) % 233280) / 233280;
    const cols = [];
    for (let x = 0; x < N; x++) { cols.push([]); for (let y = 0; y < N; y++) {
      const d = Math.hypot(x - 4.5, y - 4.5) + (hasard() - 0.5) * 1.1;
      cols[x].push(d < 4.2 ? [{ t: d > 3.3 ? 'sable' : 'herbe', o: 'base' }] : []);
    } }
    return cols;
  }
  const terre = (ile, x, y) => ile[x] && ile[x][y] && ile[x][y].length > 0;
  const posables = (blocsPoses) => BLOCS.filter(b => b.des <= blocsPoses);
  function poses(ile) { let n = 0; for (const c of ile) for (const p of c) for (const b of p) if (b.o !== 'base') n++; return n; }
  // Poser : sur une colonne de terre, sous la hauteur maximale, avec un bloc déjà découvert par le clan.
  function poser(ile, x, y, t, o) {
    if (!terre(ile, x, y)) return { ok: false, pourquoi: 'eau' };
    if (ile[x][y].length >= HMAX) return { ok: false, pourquoi: 'haut' };
    if (!posables(poses(ile)).some(b => b.id === t)) return { ok: false, pourquoi: 'cache' };
    ile[x][y].push({ t, o }); return { ok: true };
  }
  // Retirer : seulement un bloc à soi, et seulement celui du dessus (on ne défait pas le travail d'un camarade).
  function retirer(ile, x, y, o) {
    const p = terre(ile, x, y) ? ile[x][y] : null, h = p && p[p.length - 1];
    if (!h || h.o !== o) return { ok: false };
    p.pop(); return { ok: true, t: h.t };
  }
  const juste = (k, rep) => DEFIS[k % DEFIS.length][2].indexOf(norm(rep)) >= 0;
  const objectif = n => OBJECTIFS.find(o => o > n) || (Math.floor(n / 50) + 1) * 50;
  const BL = Object.fromEntries(BLOCS.map(b => [b.id, b])), PAR_LETTRE = Object.fromEntries(BLOCS.map(b => [b.l, b]));
  /* L'île d'un clan telle que le serveur la garde (Code.gs, plIleVu_) : le sol vient de la graine du clan (cl + 3), puis
     chaque case porte ses blocs posés, 3 caractères chacun (la lettre du bloc, le code de l'élève). */
  function ileDe(cl, g) {
    const ile = ileNeuve(cl + 3);
    (g || []).forEach((col, i) => { const x = Math.floor(i / N), y = i % N; if (!ile[x] || !ile[x][y] || !ile[x][y].length) return;
      for (let k = 0; k + 3 <= String(col).length; k += 3) { const b = PAR_LETTRE[col[k]]; if (b) ile[x][y].push({ t: b.id, o: col.slice(k + 1, k + 3) }); } });
    return ile;
  }
  // Teintes : le dessus, puis les deux faces plus sombres.
  function teinte(hex, f) {
    const n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255;
    return 'rgb(' + [r, g, b].map(v => Math.round(v * f)).join(',') + ')';
  }
  // Le dessin isométrique. rot = 0..3 (quart de tour), e = échelle.
  function dessine(cv, ile, rot, e, survol, fixe) {
    const TW = 44 * e, TH = 22 * e, BH = 20 * e, dpr = window.devicePixelRatio || 1;
    // La place au-dessus de l'île suit la plus haute pile (+1 pour voir où l'on pose) : pas de grand vide au départ.
    let hm = 1; for (const col of ile) for (const p of col) hm = Math.max(hm, p.length);
    const haut = fixe ? (fixe === true ? HMAX : fixe) : Math.min(HMAX, Math.max(3, hm + 1)),   // au tableau : même taille pour les quatre îles
      W = N * TW + 20 * e, H = N * TH + haut * BH + 24 * e;
    if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); cv.style.aspectRatio = W + ' / ' + H; }
    const c = cv.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H);
    const ox = W / 2, oy = haut * BH + 6 * e, zones = [];
    const tourne = (x, y) => [[x, y], [N - 1 - y, x], [N - 1 - x, N - 1 - y], [y, N - 1 - x]][rot];
    const ordre = [];
    for (let x = 0; x < N; x++) for (let y = 0; y < N; y++) { const [i, j] = tourne(x, y); ordre.push([i + j, i, j, x, y]); }
    ordre.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const t0 = Date.now() / 900;
    for (const [, i, j, x, y] of ordre) {
      const sx = ox + (i - j) * TW / 2, base = oy + (i + j) * TH / 2, pile = ile[x][y];
      if (!pile.length) {   // l'eau, qui ondule un peu
        c.fillStyle = (i + j + Math.round(t0)) % 3 ? '#7cc7e8' : '#8fd2ee';
        losange(c, sx, base + BH * 0.6, TW, TH); c.fill(); continue;
      }
      pile.forEach((b, z) => cube(c, sx, base - z * BH, TW, TH, BH, BL[b.t] || BLOCS[0], z === pile.length - 1));
      const top = base - (pile.length - 1) * BH;
      zones.push({ x, y, pts: [[sx, top], [sx + TW / 2, top + TH / 2], [sx + TW / 2, top + TH / 2 + BH], [sx, top + TH + BH], [sx - TW / 2, top + TH / 2 + BH], [sx - TW / 2, top + TH / 2]] });
      if (survol && survol[0] === x && survol[1] === y) {
        const hauteur = pile.length >= HMAX;
        c.save(); c.lineWidth = 3 * e; c.strokeStyle = hauteur ? '#d9512c' : '#1f2a33'; c.setLineDash([5 * e, 4 * e]);
        losange(c, sx, top - (survol[2] === 'retirer' ? 0 : BH), TW, TH); c.stroke(); c.restore();
      }
    }
    return zones;
  }
  function losange(c, sx, sy, TW, TH) { c.beginPath(); c.moveTo(sx, sy); c.lineTo(sx + TW / 2, sy + TH / 2); c.lineTo(sx, sy + TH); c.lineTo(sx - TW / 2, sy + TH / 2); c.closePath(); }
  function cube(c, sx, sy, TW, TH, BH, b, haut) {
    c.globalAlpha = b.verre ? 0.72 : 1;
    const face = (pts, col) => { c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); for (const p of pts.slice(1)) c.lineTo(p[0], p[1]); c.closePath(); c.fillStyle = col; c.fill(); c.strokeStyle = 'rgba(0,0,0,.12)'; c.lineWidth = 1; c.stroke(); };
    const L = [sx - TW / 2, sy + TH / 2], R = [sx + TW / 2, sy + TH / 2], B = [sx, sy + TH], T = [sx, sy], d = p => [p[0], p[1] + BH];
    face([L, B, d(B), d(L)], teinte(b.c, b.lumiere ? 0.92 : 0.78));
    face([B, R, d(R), d(B)], teinte(b.c, b.lumiere ? 0.82 : 0.62));
    face([T, R, B, L], b.c);
    if (b.id === 'herbe') { c.fillStyle = '#5aa83c'; face([L, B, [B[0], B[1] + BH * 0.28], [L[0], L[1] + BH * 0.28]], '#5aa83c'); face([B, R, [R[0], R[1] + BH * 0.28], [B[0], B[1] + BH * 0.28]], '#4b9131'); }
    if (b.id === 'bois') { c.strokeStyle = 'rgba(80,45,15,.35)'; c.beginPath(); c.moveTo(sx - TW / 4, sy + TH * 0.75); c.lineTo(sx - TW / 4, sy + TH * 0.75 + BH); c.moveTo(sx + TW / 4, sy + TH * 0.75); c.lineTo(sx + TW / 4, sy + TH * 0.75 + BH); c.stroke(); }
    if (b.id === 'brique') { c.strokeStyle = 'rgba(255,255,255,.35)'; c.beginPath(); for (const f of [0.35, 0.7]) { c.moveTo(L[0], L[1] + BH * f); c.lineTo(B[0], B[1] + BH * f); c.lineTo(R[0], R[1] + BH * f); } c.stroke(); }
    if (b.fleur && haut) for (const [dx, dy, col] of [[-0.18, 0.45, '#fff'], [0.12, 0.35, '#ffd34d'], [0.02, 0.62, '#e8457f']]) { c.beginPath(); c.arc(sx + dx * TW, sy + dy * TH, TW * 0.06, 0, 7); c.fillStyle = col; c.fill(); }
    if (b.lumiere) { c.globalAlpha = 0.25; c.beginPath(); c.arc(sx, sy + TH / 2, TW * 0.55, 0, 7); c.fillStyle = b.c; c.fill(); }
    c.globalAlpha = 1;
  }
  const dedans = (p, pts) => { let o = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [xi, yi] = pts[i], [xj, yj] = pts[j]; if ((yi > p[1]) !== (yj > p[1]) && p[0] < (xj - xi) * (p[1] - yi) / (yj - yi) + xi) o = !o; } return o; };
  const vise = (zones, p) => { for (let i = zones.length - 1; i >= 0; i--) if (dedans(p, zones[i].pts)) return zones[i]; return null; };
  function point(cv, ev) { const r = cv.getBoundingClientRect(), W = cv.width / (window.devicePixelRatio || 1); return [(ev.clientX - r.left) * W / r.width, (ev.clientY - r.top) * W / r.width]; }
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const POURQUOI = { eau: 'Pas sur l\'eau !', haut: 'Trop haut : ' + HMAX + ' blocs au maximum.', vide: '🧱 Plus de blocs : réussis un défi pour en gagner.', cache: 'Ce bloc n\'est pas encore découvert.', 'pas-a-toi': 'Tu ne peux retirer que tes blocs, celui du dessus.' };
  function style() {
    if (document.getElementById('il-style')) return;
    const st = document.createElement('style'); st.id = 'il-style';
    st.textContent = '.il-ed{display:grid;grid-template-columns:minmax(0,1fr) 15rem;gap:14px;align-items:start}@media(max-width:800px){.il-ed{grid-template-columns:1fr}}'
      + '.il-ed canvas{width:100%;height:auto;display:block;cursor:pointer}.il-ed h3{margin:0 0 4px;display:flex;justify-content:space-between;gap:8px;align-items:center}'
      + '.il-jauge{height:12px;border-radius:6px;background:#e9eef2;overflow:hidden;margin:4px 0 2px}.il-jauge i{display:block;height:100%;border-radius:6px;transition:width .6s}'
      + '.il-res{font-size:1.1rem;font-weight:700;padding:8px 10px;border-radius:10px;background:#f2f4f6;margin-bottom:8px}.il-res.il-plein{background:#fff3c4}'
      + '.il-pal{display:grid;grid-template-columns:1fr 1fr;gap:6px}.il-bloc{font:inherit;font-size:.9rem;display:flex;align-items:center;gap:6px;padding:5px 7px;border-radius:10px;border:2px solid #d6dde3;background:#fff;cursor:pointer;text-align:left;color:#1f2a33}'
      + '.il-bloc i{width:20px;height:20px;border-radius:5px;border:2px solid rgba(0,0,0,.15);flex:none}.il-bloc.il-choisi{border-color:#1f2a33;box-shadow:inset 0 0 0 1px #1f2a33;background:#f6f8fa}.il-bloc:disabled{cursor:default;color:#9aa4ad}'
      + '.il-tourne{font:inherit;border:2px solid #1f2a33;background:#fff;border-radius:10px;padding:3px 10px;cursor:pointer}.il-msg{min-height:1.4em;font-weight:600;margin:6px 0 0}'
      + '.il-vig{margin:0;background:#fff;border-radius:16px;border:5px solid;padding:8px}.il-vig figcaption{display:flex;justify-content:space-between;gap:8px;font-weight:700;font-size:.8em;white-space:nowrap}.il-vig canvas{width:100%;height:auto;display:block}'
      + '.il-vigs{display:grid;grid-template-columns:repeat(auto-fit,minmax(14rem,1fr));gap:12px}';
    document.head.appendChild(st);
  }
  /* L'éditeur de l'île, sur le poste (plateau.js) : opts = { clan: { i, n, coul }, poser(x, y, lettre | '-') → Promise de
     { ok, pourquoi, ile } }. Rend { maj(ile) } : ile = { cl, g, n, ib, moi } du serveur. */
  function editeur(boite, opts) {
    style();
    let ile = null, rot = 0, survol = null, mode = 'poser', choix = 'h', zones = [], occupe = false, decouverts = -1;
    const ed = document.createElement('div'); ed.className = 'il-ed';
    ed.innerHTML = '<div><h3><span class="il-titre"></span><button type="button" class="il-tourne" title="Faire tourner l\'île">↻ Tourner</button></h3>'
      + '<div class="il-jauge"><i></i></div><div class="il-obj"></div><canvas aria-label="L\'île du clan"></canvas><p class="il-msg"></p></div>'
      + '<div><div class="il-res"></div><div class="il-pal"></div></div>';
    boite.appendChild(ed);
    const q = s => ed.querySelector(s), cv = q('canvas');
    const dire = t => { q('.il-msg').textContent = t; };
    function rendu() {
      if (!ile) return;
      const cols = ileDe(ile.cl, ile.g), n = ile.n, obj = objectif(n), dispo = posables(n);
      if (decouverts >= 0 && dispo.length > decouverts) dire('✨ Nouveau bloc découvert : ' + dispo.slice(decouverts).map(b => b.nom).join(', ') + ' !');
      decouverts = dispo.length;
      zones = dessine(cv, cols, rot, 1, survol && [survol[0], survol[1], mode]);
      q('.il-titre').textContent = (opts.clan ? opts.clan.i + ' ' : '') + 'L\'île du clan' + (opts.clan ? ' ' + opts.clan.n : '');
      q('.il-jauge i').style.width = Math.min(100, Math.round(n / obj * 100)) + '%'; q('.il-jauge i').style.background = (opts.clan && opts.clan.coul) || '#5b4fc4';
      q('.il-obj').textContent = '🎯 ' + n + ' / ' + obj + ' blocs pour le clan';
      const r = q('.il-res'); r.className = 'il-res' + (ile.ib ? ' il-plein' : '');
      r.textContent = ile.ib ? '🧱 ' + ile.ib + ' bloc' + (ile.ib > 1 ? 's' : '') + ' à poser' : '🧱 Réussis un défi : +' + (ile.par || 3) + ' blocs';
      q('.il-pal').innerHTML = BLOCS.map(b => { const ok = dispo.includes(b);
        return '<button type="button" class="il-bloc' + (choix === b.l && mode === 'poser' ? ' il-choisi' : '') + '" ' + (ok ? 'data-l="' + b.l + '"' : 'disabled') + ' title="' + (ok ? esc(b.nom) : 'Se découvre à ' + b.des + ' blocs') + '">'
          + '<i style="background:' + (ok ? b.c : '#ddd') + '"></i>' + (ok ? esc(b.nom) : '❔') + '</button>'; }).join('')
        + '<button type="button" class="il-bloc' + (mode === 'retirer' ? ' il-choisi' : '') + '" data-l="-" title="Retirer un de tes blocs (celui du dessus)"><i style="background:#fff;border-style:dashed"></i>Retirer</button>';
    }
    ed.addEventListener('click', ev => {
      const b = ev.target.closest('[data-l]');
      if (b) { if (b.dataset.l === '-') mode = mode === 'retirer' ? 'poser' : 'retirer'; else { choix = b.dataset.l; mode = 'poser'; } rendu(); return; }
      if (ev.target.closest('.il-tourne')) { rot = (rot + 1) % 4; rendu(); }
    });
    cv.addEventListener('click', ev => {
      const z = vise(zones, point(cv, ev)); if (!z || occupe || !ile) return;
      if (mode === 'poser' && !ile.ib) return dire(POURQUOI.vide);
      occupe = true;
      opts.poser(z.x, z.y, mode === 'retirer' ? '-' : choix).then(r => { occupe = false; if (r && r.ile) ile = r.ile; dire(r && r.ok ? '' : POURQUOI[r && r.pourquoi] || 'Pas possible ici.'); rendu(); },
        err => { occupe = false; dire(String(err && err.message || err).replace(/^Error:\s*/, '')); });
    });
    cv.addEventListener('mousemove', ev => { const z = vise(zones, point(cv, ev)), s = z ? [z.x, z.y] : null; if (String(s) !== String(survol)) { survol = s; rendu(); } });
    cv.addEventListener('mouseleave', () => { survol = null; rendu(); });
    return { maj(x) { if (x && !occupe) { ile = x; rendu(); } }, ed };
  }
  /* Les îles des clans au tableau (plateau.js, bilan) : iles = [{ cl, g, n }], clans = [{ i, n, coul }]. Sans noms.
     tous : toutes les îles du bilan, pour donner à chacune la même hauteur de ciel. */
  function vignettes(iles, clans, tous) {
    style();
    const l = document.createElement('div'); l.className = 'il-vigs';
    // La même hauteur de ciel pour toutes les îles : celle de la plus haute construction, plus un étage.
    let hm = 1; (tous || iles || []).forEach(x => ileDe(x.cl, x.g).forEach(c => c.forEach(p => { hm = Math.max(hm, p.length); })));
    const haut = Math.min(HMAX, Math.max(3, hm + 1));
    (iles || []).forEach(x => { const c = (clans || [])[x.cl] || CLANS[x.cl] && { i: CLANS[x.cl][0], n: CLANS[x.cl][1], coul: CLANS[x.cl][2] } || {};
      const f = document.createElement('figure'); f.className = 'il-vig'; f.style.borderColor = c.coul || '#5b6873';
      f.innerHTML = '<figcaption><span>' + esc((c.i || '') + ' ' + (c.n || '')) + '</span><b>🧱 ' + x.n + '</b></figcaption><canvas></canvas>';
      l.appendChild(f); dessine(f.querySelector('canvas'), ileDe(x.cl, x.g), 0, 0.8, null, haut); });
    return l;
  }
  window.Iles = { N, HMAX, BLOCS, CLANS, DEFIS, PAR_DEFI, ileNeuve, ileDe, poser, retirer, poses, posables, juste, objectif, norm, dessine, vise, point, editeur, vignettes };
  if (typeof document === 'undefined' || !document.getElementById('jeu')) return;

  /* ———————————————————————————— L'essai dans le navigateur ———————————————————————————— */
  const CLE = 'iles-essai', q = new URLSearchParams(location.search);
  if (q.has('zero')) { try { localStorage.removeItem(CLE); } catch (e) {} history.replaceState(null, '', location.pathname + (q.get('vue') ? '?vue=' + q.get('vue') : '')); }
  const CAMARADES = [['Léa', '🦊'], ['Noah', '🐼'], ['Inès', '🦉'], ['Sami', '🐢'], ['Maya', '🦋'], ['Hugo', '🐸'], ['Lina', '🐝'], ['Adam', '🦁'], ['Zoé', '🐬'], ['Tom', '🦔'], ['Nina', '🐧'], ['Yanis', '🦖']];
  const lis = () => { try { return JSON.parse(localStorage.getItem(CLE) || 'null'); } catch (e) { return null; } };
  const ecris = () => { try { localStorage.setItem(CLE, JSON.stringify(S)); } catch (e) {} };
  let S = lis();
  if (!S || !Array.isArray(S.iles)) S = { clan: -1, iles: CLANS.map((_, k) => ileNeuve(k + 3)), reserve: 0, k: 0, choix: 'herbe', decouverts: [4, 4, 4, 4], paliers: [0, 0, 0, 0] };
  const tableau = q.get('vue') === 'tableau';
  const $ = id => document.getElementById(id);


  // Le bandeau : on nomme ceux qui trouvent (jamais les derniers), une annonce à la fois.
  const file = []; let bandeauOccupe = false;
  function annonce(txt, fort) {
    file.push([txt, fort]); if (bandeauOccupe) return; bandeauOccupe = true;
    (function suivante() {
      const a = file.shift(); if (!a) { bandeauOccupe = false; return; }
      const b = $('bandeau'); b.textContent = a[0]; b.className = 'bandeau vu' + (a[1] ? ' fort' : '');
      setTimeout(() => { b.className = 'bandeau'; setTimeout(suivante, 350); }, a[1] ? 3400 : 2400);
    })();
  }
  // Ce qui se découvre : un bloc nouveau, un palier de l'objectif commun.
  function surprises(k) {
    const n = poses(S.iles[k]), mien = k === S.clan;
    const avant = S.decouverts[k] || 0, maintenant = posables(n).length;
    if (maintenant > avant) { S.decouverts[k] = maintenant;
      if (mien || tableau) for (const b of posables(n).slice(avant)) annonce('✨ ' + (tableau ? 'Le clan ' + CLANS[k][0] + ' découvre' : 'Nouveau bloc découvert') + ' : ' + b.nom + ' !', true); }
    const palier = OBJECTIFS.filter(o => o <= n).length;
    if (palier > (S.paliers[k] || 0)) { S.paliers[k] = palier;
      if (mien || tableau) { annonce('🎯 ' + (tableau ? 'Le clan ' + CLANS[k][0] : 'Ton clan') + ' a atteint ' + OBJECTIFS[palier - 1] + ' blocs : l\'île s\'illumine !', true); fete(); } }
  }
  function fete() {
    const f = $('fete'); if (!f) return; f.innerHTML = '';
    for (let i = 0; i < 26; i++) { const s = document.createElement('span'); s.textContent = ['✨', '⭐', '🌟', '💎'][i % 4];
      s.style.left = Math.random() * 100 + '%'; s.style.animationDelay = (Math.random() * 0.6) + 's'; f.appendChild(s); }
    setTimeout(() => { f.innerHTML = ''; }, 2600);
  }

  // Les camarades imaginaires : de temps en temps, l'un d'eux trouve son défi et pose ses blocs près de ce qui est déjà bâti.
  function camarade(k) {
    const ile = S.iles[k], [prenom, emo] = CAMARADES[(k * 3 + Math.floor(Math.random() * 3)) % CAMARADES.length];
    const dispo = posables(poses(ile)), t = dispo[Math.floor(Math.random() * dispo.length)].id;
    const cibles = [];
    for (let x = 0; x < N; x++) for (let y = 0; y < N; y++) if (terre(ile, x, y) && ile[x][y].length < 5) cibles.push([x, y, ile[x][y].length]);
    if (!cibles.length) return;
    let [x, y] = cibles[Math.floor(Math.random() * cibles.length)];
    const batis = cibles.filter(c => c[2] > 1); if (batis.length && Math.random() < 0.6) [x, y] = batis[Math.floor(Math.random() * batis.length)];
    for (let i = 0; i < PAR_DEFI; i++) { poser(ile, x, y, t, prenom); if (Math.random() < 0.5) { const v = cibles[Math.floor(Math.random() * cibles.length)]; x = v[0]; y = v[1]; } }
    if (k === S.clan || tableau) annonce(emo + ' ' + prenom + ' a trouvé ! +' + PAR_DEFI + ' blocs' + (tableau ? ' pour le clan ' + CLANS[k][0] : ' pour le clan'));
    surprises(k); ecris(); rendu();
  }

  /* —————— Vue élève —————— */
  let rot = 0, survol = null, mode = 'poser', zones = [];
  function rendu() { if (tableau) return renduTableau(); if (S.clan < 0) return; renduEleve(); }
  function renduEleve() {
    const ile = S.iles[S.clan], n = poses(ile), obj = objectif(n), cl = CLANS[S.clan];
    zones = dessine($('ile'), ile, rot, 1, survol && [survol[0], survol[1], mode]);
    $('titre-clan').innerHTML = cl[0] + ' L\'île du clan ' + esc(cl[1]);
    $('jauge').style.width = Math.min(100, Math.round(n / obj * 100)) + '%'; $('jauge').style.background = cl[2];
    $('jauge-txt').textContent = '🎯 ' + n + ' / ' + obj + ' blocs pour le clan';
    $('reserve').textContent = S.reserve ? '🧱 ' + S.reserve + ' bloc' + (S.reserve > 1 ? 's' : '') + ' à poser' : '🧱 Plus de blocs : réussis un défi';
    $('reserve').className = 'reserve' + (S.reserve ? ' plein' : '');
    const dispo = posables(n);
    $('palette').innerHTML = BLOCS.map(b => {
      const ok = dispo.includes(b);
      return '<button class="bloc' + (S.choix === b.id && mode === 'poser' ? ' choisi' : '') + '" ' + (ok ? 'data-b="' + b.id + '"' : 'disabled') + ' title="' + (ok ? esc(b.nom) : 'Se découvre à ' + b.des + ' blocs') + '">'
        + '<i style="background:' + (ok ? b.c : '#ddd') + '"></i>' + (ok ? esc(b.nom) : '❔') + '</button>';
    }).join('') + '<button class="bloc' + (mode === 'retirer' ? ' choisi' : '') + '" data-gomme="1" title="Retirer un de tes blocs (celui du dessus)"><i style="background:#fff;border-style:dashed"></i>Retirer</button>';
    const d = DEFIS[S.k % DEFIS.length];
    $('defi-genre').textContent = d[0]; $('defi-q').textContent = d[1];
  }
  const pointIle = ev => point($('ile'), ev);
  function clic(ev) {
    const z = vise(zones, pointIle(ev)); if (!z) return;
    const ile = S.iles[S.clan];
    if (mode === 'retirer') { const r = retirer(ile, z.x, z.y, 'moi'); if (r.ok) S.reserve++; else annonce('Tu ne peux retirer que tes blocs, celui du dessus.'); }
    else if (!S.reserve) annonce('🧱 Réussis un défi pour gagner des blocs.');
    else { const r = poser(ile, z.x, z.y, S.choix, 'moi'); if (r.ok) { S.reserve--; surprises(S.clan); } else if (r.pourquoi === 'haut') annonce('Trop haut ! ' + HMAX + ' blocs au maximum.'); }
    ecris(); rendu();
  }
  function repond(ev) {
    ev.preventDefault(); const rep = $('rep').value; if (!norm(rep)) return;
    const ok = juste(S.k, rep), d = DEFIS[S.k % DEFIS.length];
    $('verdict').innerHTML = ok ? '✅ Bravo ! <b>+' + PAR_DEFI + ' blocs</b>' : '❌ Pas cette fois. On attendait : <b>' + esc(d[2][0]) + '</b>';
    $('verdict').className = 'verdict ' + (ok ? 'ok' : 'ko');
    if (ok) { S.reserve += PAR_DEFI; annonce('⭐ Tu as trouvé ! +' + PAR_DEFI + ' blocs pour le clan'); }
    S.k++; $('rep').value = ''; $('rep').disabled = true; $('valider').disabled = true;
    setTimeout(() => { $('rep').disabled = false; $('valider').disabled = false; $('verdict').className = 'verdict'; rendu(); $('rep').focus(); }, ok ? 1600 : 3200);
    ecris(); rendu();
  }
  function choixClan() {
    $('choix').hidden = false; $('jeu').hidden = true;
    $('clans').innerHTML = CLANS.map((c, k) => '<button data-clan="' + k + '" style="border-color:' + c[2] + '"><span>' + c[0] + '</span>' + esc(c[1]) + '</button>').join('');
  }

  /* —————— Vue tableau : les îles des clans, sans les noms —————— */
  function renduTableau() {
    const t = S.iles.reduce((a, ile) => a + poses(ile), 0);
    $('tab-total').textContent = '🏝️ La classe a posé ' + t + ' blocs';
    S.iles.forEach((ile, k) => {
      const n = poses(ile), obj = objectif(n);
      dessine($('t' + k), ile, rot, 0.8, null, true);
      $('n' + k).textContent = n + ' / ' + obj; $('g' + k).style.width = Math.min(100, Math.round(n / obj * 100)) + '%';
    });
  }

  function demarre() {
    if (tableau) {
      document.body.classList.add('au-tableau'); $('tableau').hidden = false; $('choix').hidden = true; $('jeu').hidden = true;
      $('iles4').innerHTML = CLANS.map((c, k) => '<figure style="border-color:' + c[2] + '"><figcaption><span>' + c[0] + ' ' + esc(c[1]) + '</span><b id="n' + k + '"></b></figcaption>'
        + '<canvas id="t' + k + '"></canvas><div class="jauge"><i id="g' + k + '" style="background:' + c[2] + '"></i></div></figure>').join('');
      S.iles.forEach((_, k) => surprises(k)); renduTableau();
      setInterval(() => camarade(Math.floor(Math.random() * 4)), 3500);
      setInterval(() => { rot = (rot + 1) % 4; renduTableau(); }, 20000);   // un quart de tour de temps en temps : on voit tout
      setInterval(renduTableau, 1000);                                       // l'eau qui bouge
      return;
    }
    document.addEventListener('click', ev => {
      const c = ev.target.closest('[data-clan]');
      if (c) { S.clan = +c.dataset.clan; S.reserve = PAR_DEFI; ecris(); $('choix').hidden = true; $('jeu').hidden = false;
        annonce('🎁 ' + PAR_DEFI + ' blocs pour commencer : pose-les sur l\'île !', true); surprises(S.clan); rendu(); return; }
      const b = ev.target.closest('[data-b]'); if (b) { S.choix = b.dataset.b; mode = 'poser'; ecris(); rendu(); return; }
      if (ev.target.closest('[data-gomme]')) { mode = mode === 'retirer' ? 'poser' : 'retirer'; rendu(); return; }
      if (ev.target.closest('#tourner')) { rot = (rot + 1) % 4; rendu(); }
    });
    $('ile').addEventListener('click', clic);
    $('ile').addEventListener('mousemove', ev => { const z = vise(zones, pointIle(ev)); const s = z ? [z.x, z.y] : null;
      if (String(s) !== String(survol)) { survol = s; rendu(); } });
    $('ile').addEventListener('mouseleave', () => { survol = null; rendu(); });
    $('defi').addEventListener('submit', repond);
    if (S.clan < 0) choixClan(); else { $('choix').hidden = true; $('jeu').hidden = false; rendu(); }
    // Les trois camarades du clan avancent à leur rythme : personne n'attend personne.
    setInterval(() => { if (S.clan >= 0) camarade(S.clan); }, 9000);
    setInterval(() => { if (S.clan >= 0) camarade((S.clan + 1 + Math.floor(Math.random() * 3)) % 4); }, 6000);
    setInterval(() => { if (S.clan >= 0) rendu(); }, 1000);
  }
  demarre();
})();
