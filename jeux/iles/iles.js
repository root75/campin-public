/* L'île du clan — premier essai (Vincent, 16/12/2026 : « On peut imaginer un mini … ? » puis « Construit et je te dis »).
   Un jeu de construction en blocs, à nous : chaque clan bâtit ensemble une petite île vue en 3D isométrique ; chaque défi
   réussi rapporte des blocs à poser. Pas de classement : l'objectif est commun (l'île du clan grandit, des blocs nouveaux
   se découvrent), on nomme ceux qui trouvent, jamais les derniers ; au tableau, les îles sans les noms.
   Cet essai tourne seul dans le navigateur : trois camarades imaginaires construisent avec toi, rien n'est envoyé.
   La logique (Iles.*) est séparée du dessin pour être testée par node (tests/iles.cjs). */
(function () {
  const N = 16, HMAX = 8;
  /* L'île en grand (Vincent, 21/12/2026 : « qu'elle devienne grande, pas juste des colonnes »). Mêmes règles que Code.gs :
     TAILLES = [blocs posés, côté, rayon] ; une case ne dépasse pas de plus de PENTE étages sa 2e plus haute voisine ;
     un chantier commun par manche, des cases [x, y, étages à poser] à remplir avec n'importe quels blocs. */
  const TAILLES = [[70, 16, 6.9], [30, 12, 5.1], [0, 8, 3.55]], PENTE = 2;
  const CHANTIERS = [
    { id: 'phare', i: '🗼', nom: 'le phare', but: 'le phare s\'allume', couches: ['pierre', 'brique', 'neige', 'lanterne'],
      cases: [[6, 5, 4], [6, 6, 4], [7, 5, 4], [7, 6, 4]] },
    { id: 'maison', i: '🏠', nom: 'la maison du clan', but: 'la cheminée fume', couches: ['bois', 'lanterne', 'brique'],
      cases: [[8, 8, 3], [8, 9, 3], [8, 10, 3], [9, 8, 3], [9, 9, 3], [9, 10, 3]] },
    { id: 'chateau', i: '🏰', nom: 'le château', but: 'ses tours brillent', couches: ['pierre', 'pierre', 'pierre', 'cristal'],
      cases: [[5, 8, 4], [5, 9, 4], [6, 8, 3], [6, 9, 3], [7, 8, 4], [7, 9, 4]] }
  ];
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

  // Une île : une grille de piles de blocs { t, o } (t = type, o = 'base' | 'moi' | prénom). Une forme d'île par graine.
  // t = le côté de l'île (8, 12 ou 16), au centre de la grille : la terre gagne sur la mer, jamais l'inverse.
  // t = 10 : l'ancienne île de 10 × 10, tant qu'un serveur d'avant le 21/12/2026 répond.
  function ileNeuve(graine, t) {
    let g = graine * 9301 + 49297; const hasard = () => (g = (g * 9301 + 49297) % 233280) / 233280;
    const cote = t === 10 ? 10 : N, m = (cote - 1) / 2, r = t === 10 ? 4.2 : (TAILLES.find(x => x[1] === t) || TAILLES[2])[2], cols = [];
    for (let x = 0; x < cote; x++) { cols.push([]); for (let y = 0; y < cote; y++) {
      const d = Math.hypot(x - m, y - m) + (hasard() - 0.5) * 1.1;
      cols[x].push(d < r ? [{ t: d > r - 0.9 ? 'sable' : 'herbe', o: 'base' }] : []);
    } }
    return cols;
  }
  const cote = n => TAILLES.find(x => n >= x[0])[1];
  // L'île grandit : la terre nouvelle apparaît, les blocs posés restent.
  function agrandit(ile, graine, t) { ileNeuve(graine, t).forEach((c, x) => c.forEach((p, y) => { if (p.length && !ile[x][y].length) ile[x][y] = p; })); return ile; }
  const haute = (ile, x, y) => ile[x] && ile[x][y] ? ile[x][y].length : 0;
  // Un étage de plus dépasserait trop les voisins : il faut d'abord élargir (pas de colonnes).
  function seul(ile, x, y) {
    if (ile.length !== N) return false;
    const v = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(d => haute(ile, x + d[0], y + d[1])).sort((a, b) => b - a);
    return haute(ile, x, y) + 1 > v[1] + PENTE;
  }
  // Les chantiers ouverts jusqu'à la manche mc : { ch, poses, total, fini }.
  const chantiers = (ile, mc) => ile.length !== N ? [] : CHANTIERS.slice(0, mc || 0).map(ch => {
    const total = ch.cases.reduce((n, c) => n + c[2], 0), faits = ch.cases.reduce((n, c) => n + Math.max(0, Math.min(c[2], haute(ile, c[0], c[1]) - 1)), 0);
    return { ch, poses: faits, total, fini: faits >= total }; });
  // Le chantier à montrer : celui de la manche, sinon un ancien pas encore fini.
  const enCours = l => l.slice().reverse().find(x => !x.fini) || null;
  const terre = (ile, x, y) => ile[x] && ile[x][y] && ile[x][y].length > 0;
  const posables = (blocsPoses) => BLOCS.filter(b => b.des <= blocsPoses);
  function poses(ile) { let n = 0; for (const c of ile) for (const p of c) for (const b of p) if (b.o !== 'base') n++; return n; }
  // Poser : sur une colonne de terre, sous la hauteur maximale, avec un bloc déjà découvert par le clan.
  function poser(ile, x, y, t, o) {
    if (!terre(ile, x, y)) return { ok: false, pourquoi: 'eau' };
    if (ile[x][y].length >= HMAX) return { ok: false, pourquoi: 'haut' };
    if (seul(ile, x, y)) return { ok: false, pourquoi: 'seul' };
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
     chaque case porte ses blocs posés, 3 caractères chacun (la lettre du bloc, le code de l'élève). t = côté de l'île. */
  function ileDe(cl, g, t) {
    const vieille = (g || []).length === 100, ile = ileNeuve(cl + 3, vieille ? 10 : t), N = ile.length;
    (g || []).forEach((col, i) => { const x = Math.floor(i / N), y = i % N; if (!ile[x] || !ile[x][y] || !ile[x][y].length) return;
      for (let k = 0; k + 3 <= String(col).length; k += 3) { const b = PAR_LETTRE[col[k]]; if (b) ile[x][y].push({ t: b.id, o: col.slice(k + 1, k + 3) }); } });
    return ile;
  }
  /* Un coup joué sur le poste sans attendre le serveur (23/12/2026) : les règles de Code.gs (plIleCoup_), sur l'île reçue
     { cl, g, n, t, mc, ib, moi }, qui est modifiée si le coup est permis. Rend '' ou la raison du refus. Le serveur a le dernier mot. */
  function coup(vue, x, y, l) {
    const g = vue.g, N = g.length === 100 ? 10 : 16, i = x * N + y, col = String(g[i] || ''), ici = ileDe(vue.cl, g, vue.t);
    if (l === '-') {
      if (chantiers(ici, vue.mc).some(c => c.fini && c.ch.cases.some(q => q[0] === x && q[1] === y))) return 'chantier';
      if (col.length < 3 || col.slice(-2) !== vue.moi) return 'pas-a-toi';
      g[i] = col.slice(0, -3); vue.ib = (vue.ib || 0) + 1; vue.n--; return '';
    }
    if (!(vue.ib > 0)) return 'vide';
    if (!terre(ici, x, y)) return 'eau';
    if (ici[x][y].length >= HMAX) return 'haut';
    if (seul(ici, x, y)) return 'seul';
    if (!posables(vue.n).some(b => b.l === l)) return 'cache';
    g[i] = col + l + vue.moi; vue.ib--; vue.n++; return '';
  }
  // Teintes : le dessus, puis les deux faces plus sombres.
  function teinte(hex, f) {
    const n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255;
    return 'rgb(' + [r, g, b].map(v => Math.round(v * f)).join(',') + ')';
  }
  // Le dessin isométrique. rot = 0..3 (quart de tour), e = échelle. plus = { t: côté montré, mc: manche (chantiers), ms: horloge
  // de l'animation, place: [largeur, hauteur] à remplir (e est alors calculé), nu: sans ce qui bouge } ; sans plus, toute la
  // grille. Rend les zones cliquables, avec zones.dessus(c, survol, ms) : le contour visé et les chantiers qui vivent, à
  // redessiner seuls par-dessus un fond gardé.
  function dessine(cv, ile, rot, e, survol, fixe, plus) {
    plus = plus || {};
    const cote = ile.length, T = Math.min(cote, plus.t || cote), off = (cote - T) / 2, liste = chantiers(ile, plus.mc), cours = enCours(liste);
    const gab = {}, fait = {};
    if (cours && !fixe) cours.ch.cases.forEach(c => { gab[c[0] + ',' + c[1]] = c[2] + 1; });
    liste.filter(x => x.fini).forEach(x => x.ch.cases.forEach(c => { fait[c[0] + ',' + c[1]] = x.ch.couches; if (x.ch.id === 'chateau' && c[2] === 3) fait[c[0] + ',' + c[1]] = ['pierre', 'pierre', 'brique']; }));
    const dpr = window.devicePixelRatio || 1;
    // La place au-dessus de l'île suit la plus haute pile (+1 pour voir où l'on pose) : pas de grand vide au départ.
    let hm = 1; for (const col of ile) for (const p of col) hm = Math.max(hm, p.length);
    for (const k in gab) hm = Math.max(hm, gab[k] - 1);
    let haut = fixe ? (fixe === true ? HMAX : fixe) : Math.min(HMAX, Math.max(3, hm + 1));   // au tableau : même taille pour les quatre îles
    if (!fixe) {   // sur le poste : juste le ciel qu'il faut, dans les quatre sens, pour que l'île soit la plus grande possible
      let besoin = 1;
      for (let x = 0; x < T; x++) for (let y = 0; y < T; y++) { const a = x + off, b = y + off, h = Math.max(ile[a][b].length, gab[a + ',' + b] || 0); if (!h) continue;
        besoin = Math.max(besoin, h + 1 - Math.min(x + y, 2 * T - 2 - x - y, T - 1 - y + x, T - 1 - x + y) * 0.55); }
      haut = Math.min(haut, besoin);
    }
    if (plus.place) e = Math.max(0.5, Math.min(plus.place[0] / (T * 44 + 20), plus.place[1] / (T * 22 + haut * 20 + 24)));
    const TW = 44 * e, TH = 22 * e, BH = 20 * e, W = T * TW + 20 * e, H = T * TH + haut * BH + 24 * e;
    if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); cv.style.aspectRatio = W + ' / ' + H; }
    const c = cv.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H);
    const ox = W / 2, oy = haut * BH + 6 * e, zones = [];
    const tourne = (x, y) => [[x, y], [T - 1 - y, x], [T - 1 - x, T - 1 - y], [y, T - 1 - x]][rot];
    const ordre = [];
    for (let x = 0; x < T; x++) for (let y = 0; y < T; y++) { const [i, j] = tourne(x, y); ordre.push([i + j, i, j, x + off, y + off]); }
    ordre.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const t0 = (plus.ms || Date.now()) / 900;
    for (const [, i, j, x, y] of ordre) {
      const sx = ox + (i - j) * TW / 2, base = oy + (i + j) * TH / 2, pile = ile[x][y], k = x + ',' + y;
      if (!pile.length) {   // l'eau, qui ondule un peu
        c.fillStyle = (i + j + Math.round(t0)) % 3 ? '#7cc7e8' : '#8fd2ee';
        losange(c, sx, base + BH * 0.6, TW, TH); c.fill(); continue;
      }
      pile.forEach((b, z) => cube(c, sx, base - z * BH, TW, TH, BH, BL[z > 0 && fait[k] && fait[k][z - 1] || b.t] || BLOCS[0], z === pile.length - 1));
      // Le gabarit du chantier : ce qui manque, en transparent.
      const sommet = Math.max(pile.length, gab[k] || 0);
      for (let z = pile.length; z < sommet; z++) fantome(c, sx, base - z * BH, TW, TH, BH);
      const top = base - (pile.length - 1) * BH, topZ = base - (sommet - 1) * BH;
      zones.push({ x, y, pts: [[sx, topZ], [sx + TW / 2, topZ + TH / 2], [sx + TW / 2, top + TH / 2 + BH], [sx, top + TH + BH], [sx - TW / 2, top + TH / 2 + BH], [sx - TW / 2, topZ + TH / 2]] });
      zones[zones.length - 1].vise = [sx, top, pile.length >= HMAX || seul(ile, x, y)];
    }
    zones.dessus = (c, survol, ms) => {
      const z = survol && zones.find(z => z.x === survol[0] && z.y === survol[1]);
      if (z) { const [sx, top, trop] = z.vise, oter = survol[2] === 'retirer';
        c.save(); c.lineWidth = 3 * e; c.strokeStyle = trop && !oter ? '#d9512c' : '#1f2a33'; c.setLineDash([5 * e, 4 * e]);
        losange(c, sx, top - (oter ? 0 : BH), TW, TH); c.stroke(); c.restore(); }
      liste.filter(x => x.fini).forEach(x => anime(c, x.ch, (ms || Date.now()) / 900, e, (cx, cy, z) => { const [i, j] = tourne(cx - off, cy - off); return [ox + (i - j) * TW / 2, oy + (i + j) * TH / 2 + TH / 2 - (z - 1) * BH]; }));
    };
    if (!plus.nu) zones.dessus(c, survol, plus.ms);
    return zones;
  }
  // Un bloc qui manque au chantier : transparent, bord en pointillé.
  function fantome(c, sx, sy, TW, TH, BH) {
    c.save(); c.fillStyle = 'rgba(255,255,255,.30)'; c.strokeStyle = 'rgba(122,60,240,.75)'; c.lineWidth = 1.2; c.setLineDash([4, 3]);
    c.beginPath(); c.moveTo(sx, sy); c.lineTo(sx + TW / 2, sy + TH / 2); c.lineTo(sx + TW / 2, sy + TH / 2 + BH); c.lineTo(sx, sy + TH + BH); c.lineTo(sx - TW / 2, sy + TH / 2 + BH); c.lineTo(sx - TW / 2, sy + TH / 2); c.closePath();
    c.fill(); c.stroke(); c.restore();
  }
  // Un chantier fini vit : le phare balaie la mer, la cheminée fume, les tours brillent. pt(x, y, étage) → point du dessin.
  function anime(c, ch, t, e, pt) {
    c.save();
    if (ch.id === 'phare') {
      const [x, y] = pt(6.5, 5.5, 5.3), a = t * 0.9;
      for (const s of [0, Math.PI]) { const g = c.createRadialGradient(x, y, 0, x, y, 190 * e); g.addColorStop(0, 'rgba(255,226,110,.75)'); g.addColorStop(1, 'rgba(255,226,110,0)'); c.fillStyle = g;
        c.beginPath(); c.moveTo(x, y); for (const d of [-0.2, 0.2]) c.lineTo(x + Math.cos(a + s + d) * 190 * e, y + Math.sin(a + s + d) * 95 * e); c.closePath(); c.fill(); }
      c.fillStyle = 'rgba(255,240,170,.8)'; c.beginPath(); c.arc(x, y, 9 * e, 0, 7); c.fill();
    } else if (ch.id === 'maison') {
      const [x, y] = pt(8, 9, 4);
      for (let k = 0; k < 4; k++) { const f = (t * 0.35 + k / 4) % 1; c.fillStyle = 'rgba(120,130,140,' + (0.5 * (1 - f)).toFixed(2) + ')'; c.beginPath(); c.arc(x + Math.sin((f + k) * 5) * 6 * e, y - f * 60 * e, (4 + f * 9) * e, 0, 7); c.fill(); }
    } else ch.cases.filter(q => q[2] === 4).forEach((q, k) => { const [x, y] = pt(q[0], q[1], 5), f = (Math.sin(t * 2 + k * 1.7) + 1) / 2, l = (5 + 9 * f) * e;
      c.strokeStyle = 'rgba(255,255,255,' + (0.4 + 0.6 * f).toFixed(2) + ')'; c.lineWidth = 2 * e; c.beginPath(); c.moveTo(x - l, y - 8 * e); c.lineTo(x + l, y - 8 * e); c.moveTo(x, y - 8 * e - l); c.lineTo(x, y - 8 * e + l); c.stroke(); });
    c.restore();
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
  const POURQUOI = { eau: 'Pas sur l\'eau !', haut: 'Trop haut : ' + HMAX + ' blocs au maximum.', vide: '🧱 Plus de blocs : réussis un défi pour en gagner.', cache: 'Ce bloc n\'est pas encore découvert.', 'pas-a-toi': 'Tu ne peux retirer que tes blocs, celui du dessus.',
    seul: 'Trop haut tout seul : monte d\'abord les cases d\'à côté.', chantier: 'Ce chantier est fini : on n\'y touche plus.' };
  function style() {
    if (document.getElementById('il-style')) return;
    const st = document.createElement('style'); st.id = 'il-style';
    st.textContent = '.il-ed{display:grid;grid-template-columns:minmax(0,1fr) 15rem;gap:14px;align-items:start}@media(max-width:800px){.il-ed{grid-template-columns:1fr}}'
      + '.il-ed canvas{max-width:100%;height:auto;display:block;margin:0 auto;cursor:pointer}.il-ed h3{margin:0 0 4px;display:flex;justify-content:space-between;gap:8px;align-items:center}'
      + '.il-jauge{height:12px;border-radius:6px;background:#e9eef2;overflow:hidden;margin:4px 0 2px}.il-jauge i{display:block;height:100%;border-radius:6px;transition:width .6s}'
      + '.il-chan{font-weight:600;padding:8px 10px;border-radius:10px;background:#efe7ff;margin-bottom:8px}.il-chan.il-fini{background:#dff5df}'
      + '.il-res{font-size:1.1rem;font-weight:700;padding:8px 10px;border-radius:10px;background:#f2f4f6;margin-bottom:8px}.il-res.il-plein{background:#fff3c4}'
      + '.il-pal{display:grid;grid-template-columns:1fr 1fr;gap:6px}.il-bloc{font:inherit;font-size:.9rem;display:flex;align-items:center;gap:6px;padding:5px 7px;border-radius:10px;border:2px solid #d6dde3;background:#fff;cursor:pointer;text-align:left;color:#1f2a33}'
      + '.il-bloc i{width:20px;height:20px;border-radius:5px;border:2px solid rgba(0,0,0,.15);flex:none}.il-bloc.il-choisi{border-color:#1f2a33;box-shadow:inset 0 0 0 1px #1f2a33;background:#f6f8fa}.il-bloc:disabled{cursor:default;color:#9aa4ad}'
      + '.il-tourne{font:inherit;border:2px solid #1f2a33;background:#fff;border-radius:10px;padding:3px 10px;cursor:pointer}.il-msg{min-height:1.4em;font-weight:600;margin:6px 0 0}'
      + '.il-vig{margin:0;background:#fff;border-radius:16px;border:5px solid;padding:8px}.il-vig figcaption{display:flex;justify-content:space-between;gap:8px;font-weight:700;font-size:.8em;white-space:nowrap}.il-vig canvas{width:100%;height:auto;display:block}'
      + '.il-vigs{display:grid;grid-template-columns:repeat(auto-fit,minmax(14rem,1fr));gap:12px}';
    document.head.appendChild(st);
  }
  /* L'éditeur de l'île, sur le poste (plateau.js) : opts = { clan: { i, n, coul }, poser(x, y, lettre | '-'), ou
     poser([[x, y, lettre], …]) si ile.lot → Promise de { ok, pourquoi, ile } }. Rend { maj(ile) } : ile = { cl, g, n, ib, moi } du serveur. */
  function editeur(boite, opts) {
    style();
    // recue : la dernière île du serveur ; ile : la même avec mes coups pas encore envoyés, montrés tout de suite.
    let recue = null, ile = null, rot = 0, survol = null, mode = 'poser', choix = 'h', zones = [], decouverts = -1, cote0 = 0, finis = -1, bat = 0, pal0 = '';
    let file = [], envoi = false, attente = 0, recuLe = 0;
    const fond = document.createElement('canvas');
    const ed = document.createElement('div'); ed.className = 'il-ed';
    ed.innerHTML = '<div><h3><span class="il-titre"></span><button type="button" class="il-tourne" title="Faire tourner l\'île">↻ Tourner</button></h3>'
      + '<div class="il-jauge"><i></i></div><div class="il-obj"></div><canvas aria-label="L\'île du clan"></canvas><p class="il-msg"></p></div>'
      + '<div><div class="il-chan" hidden></div><div class="il-res"></div><div class="il-pal"></div></div>';
    boite.appendChild(ed);
    const q = s => ed.querySelector(s), cv = q('canvas');
    const dire = t => { q('.il-msg').textContent = t; };
    const calme = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    /* Le fond (la mer, les blocs) est gardé à part et repeint seulement quand l'île change ; le contour sous la souris et les
       chantiers qui vivent (cinq fois par seconde, tant que l'éditeur est à l'écran) se posent dessus. 23/12/2026 : sur un
       poste lent, l'île entière se redessinait à chaque mouvement de souris. */
    function peint(cols, t, nf) {
      const place = [cv.parentNode.clientWidth || 700, Math.max(260, window.innerHeight * 0.7)];
      zones = dessine(fond, cols, rot, 1, null, 0, { t, mc: ile.mc, place, nu: true });
      const dpr = window.devicePixelRatio || 1;
      if (cv.width !== fond.width || cv.height !== fond.height) { cv.width = fond.width; cv.height = fond.height; cv.style.width = fond.width / dpr + 'px'; }
      dessus(nf);
    }
    function dessus(nf) {
      if (!zones.dessus) return;
      const c = cv.getContext('2d'), dpr = window.devicePixelRatio || 1;
      c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height); c.drawImage(fond, 0, 0); c.setTransform(dpr, 0, 0, dpr, 0, 0);
      zones.dessus(c, survol && [survol[0], survol[1], mode]);
      clearTimeout(bat); if (nf && !calme) bat = setTimeout(() => { if (ed.isConnected) dessus(nf); }, 200);
    }
    /* Mes blocs partent par paquets (23/12/2026 : au moment île, toute la classe écrit en même temps). Je les vois tout de
       suite ; ils partent ensemble 4 s après le premier, ou dès que ma réserve est vide, ou quand je ferme l'île. Un
       serveur qui ne connaît pas les paquets (ile.lot absent) les reçoit un par un. */
    const copie = v => Object.assign({}, v, { g: v.g.slice() });
    function rejoue() { ile = copie(recue); file = file.filter(m => !coup(ile, m[0], m[1], m[2])); }
    function envoie() {
      clearTimeout(attente); attente = 0; if (envoi || !file.length) return;
      const lot = file.splice(0, recue.lot ? 12 : 1), revient = () => { envoi = false; rejoue(); rendu(); if (file.length) envoie(); };
      envoi = true;
      (recue.lot ? opts.poser(lot) : opts.poser(lot[0][0], lot[0][1], lot[0][2])).then(r => { if (r && r.ferme) { file = []; envoi = false; return; }
        if (r && r.ile) { recue = r.ile; recuLe = Date.now(); } revient(); if (r && !r.ok) dire(POURQUOI[r.pourquoi] || 'Pas possible ici.'); },
        err => { file = []; revient(); dire(String(err && err.message || err).replace(/^Error:\s*/, '')); });
    }
    function rendu() {
      if (!ile) return;
      const cols = ileDe(ile.cl, ile.g, ile.t), n = ile.n, dispo = posables(n), t = ile.t || cols.length, liste = chantiers(cols, ile.mc), cours = enCours(liste), nf = liste.filter(x => x.fini).length;
      const suite = ile.t ? TAILLES.slice().reverse().find(x => x[1] > t) : null, obj = suite ? suite[0] : objectif(n);
      if (decouverts >= 0 && dispo.length > decouverts) dire('✨ Nouveau bloc découvert : ' + dispo.slice(decouverts).map(b => b.nom).join(', ') + ' !');
      decouverts = dispo.length;
      if (cote0 && t > cote0) dire('🌊 La mer recule : votre île grandit !');
      cote0 = t;
      if (finis >= 0 && nf > finis) { const f = liste.filter(x => x.fini).pop().ch; dire(f.i + ' Fini ! Regardez : ' + f.but + '.'); }
      finis = nf;
      const ch = q('.il-chan'), aff = cours || liste[liste.length - 1]; ch.hidden = !aff; ch.className = 'il-chan' + (cours ? '' : ' il-fini');
      if (aff) ch.textContent = cours ? '🏗️ Chantier : ' + aff.ch.nom + ' ' + aff.ch.i + ' · ' + aff.poses + ' / ' + aff.total + '. Remplissez les blocs transparents, avec ce que vous voulez.' : '✅ ' + aff.ch.i + ' Chantier fini : ' + aff.ch.but + ' !';
      peint(cols, t, nf);
      q('.il-titre').textContent = (opts.clan ? opts.clan.i + ' ' : '') + 'L\'île du clan' + (opts.clan ? ' ' + opts.clan.n : '');
      q('.il-jauge i').style.width = Math.min(100, Math.round(n / obj * 100)) + '%'; q('.il-jauge i').style.background = (opts.clan && opts.clan.coul) || '#5b4fc4';
      q('.il-obj').textContent = '🎯 ' + n + ' / ' + obj + (suite ? ' blocs pour agrandir l\'île' : ' blocs pour le clan');
      const r = q('.il-res'); r.className = 'il-res' + (ile.ib ? ' il-plein' : '');
      r.textContent = ile.ib ? '🧱 ' + ile.ib + ' bloc' + (ile.ib > 1 ? 's' : '') + ' à poser' : '🧱 Réussis un défi : +' + (ile.par || 3) + ' blocs';
      const pal = choix + mode + dispo.length; if (pal === pal0) return; pal0 = pal;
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
      const z = vise(zones, point(cv, ev)); if (!z || !ile) return;
      const l = mode === 'retirer' ? '-' : choix, non = coup(ile, z.x, z.y, l);
      if (non) return dire(POURQUOI[non] || 'Pas possible ici.');
      file.push([z.x, z.y, l]); dire(''); rendu();
      if (!recue.lot || !ile.ib || file.length >= 12) envoie(); else if (!attente) attente = setTimeout(envoie, opts.delai || 4000);
    });
    cv.addEventListener('mousemove', ev => { const z = vise(zones, point(cv, ev)), s = z ? [z.x, z.y] : null; if (String(s) !== String(survol)) { survol = s; dessus(finis); } });
    cv.addEventListener('mouseleave', () => { survol = null; dessus(finis); });
    let large = 0; const taille = () => { if (!ed.isConnected) return window.removeEventListener('resize', taille); clearTimeout(large); large = setTimeout(rendu, 150); };
    window.addEventListener('resize', taille);
    return { maj(x) { if (x && !envoi && Date.now() - recuLe > 3000) {   // une relecture partie avant mon paquet ne défait rien
      recue = x; rejoue(); rendu(); } }, envoie, ed };
  }
  /* Les îles des clans au tableau (plateau.js, bilan) : iles = [{ cl, g, n }], clans = [{ i, n, coul }]. Sans noms.
     tous : toutes les îles du bilan, pour donner à chacune la même hauteur de ciel. */
  function vignettes(iles, clans, tous) {
    style();
    const l = document.createElement('div'); l.className = 'il-vigs';
    // La même hauteur de ciel pour toutes les îles : celle de la plus haute construction, plus un étage.
    let hm = 1; (tous || iles || []).forEach(x => ileDe(x.cl, x.g, x.t).forEach(c => c.forEach(p => { hm = Math.max(hm, p.length); })));
    const haut = Math.min(HMAX, Math.max(3, hm + 1)), mer = Math.max(0, ...(tous || iles || []).map(x => x.t || 0));   // la même mer aussi : on voit laquelle a grandi
    (iles || []).forEach(x => { const c = (clans || [])[x.cl] || CLANS[x.cl] && { i: CLANS[x.cl][0], n: CLANS[x.cl][1], coul: CLANS[x.cl][2] } || {};
      const f = document.createElement('figure'); f.className = 'il-vig'; f.style.borderColor = c.coul || '#5b6873';
      f.innerHTML = '<figcaption><span>' + esc((c.i || '') + ' ' + (c.n || '')) + '</span><b>🧱 ' + x.n + '</b></figcaption><canvas></canvas>';
      l.appendChild(f); dessine(f.querySelector('canvas'), ileDe(x.cl, x.g, x.t), 0, 0.8, null, haut, { t: mer, mc: x.mc }); });
    return l;
  }
  window.Iles = { N, HMAX, BLOCS, CLANS, DEFIS, PAR_DEFI, TAILLES, CHANTIERS, cote, agrandit, seul, chantiers, enCours, ileNeuve, ileDe, coup, poser, retirer, poses, posables, juste, objectif, norm, dessine, vise, point, editeur, vignettes };
  if (typeof document === 'undefined' || !document.getElementById('jeu')) return;

  /* ———————————————————————————— L'essai dans le navigateur ———————————————————————————— */
  const CLE = 'iles-essai-16', q = new URLSearchParams(location.search);
  if (q.has('zero')) { try { localStorage.removeItem(CLE); } catch (e) {} history.replaceState(null, '', location.pathname + (q.get('vue') ? '?vue=' + q.get('vue') : '')); }
  const CAMARADES = [['Léa', '🦊'], ['Noah', '🐼'], ['Inès', '🦉'], ['Sami', '🐢'], ['Maya', '🦋'], ['Hugo', '🐸'], ['Lina', '🐝'], ['Adam', '🦁'], ['Zoé', '🐬'], ['Tom', '🦔'], ['Nina', '🐧'], ['Yanis', '🦖']];
  const lis = () => { try { return JSON.parse(localStorage.getItem(CLE) || 'null'); } catch (e) { return null; } };
  const ecris = () => { try { localStorage.setItem(CLE, JSON.stringify(S)); } catch (e) {} };
  let S = lis();
  if (!S || !Array.isArray(S.iles)) S = { clan: -1, iles: CLANS.map((_, k) => ileNeuve(k + 3, 8)), tailles: [8, 8, 8, 8], reserve: 0, k: 0, choix: 'herbe', decouverts: [4, 4, 4, 4], paliers: [0, 0, 0, 0] };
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
    if (cote(n) > S.tailles[k]) { S.tailles[k] = cote(n); agrandit(S.iles[k], k + 3, cote(n)); if (mien || tableau) annonce('🌊 La mer recule : l\'île du clan ' + CLANS[k][0] + ' grandit !', true); }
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
  const manche = k => S.tailles[k] / 4 - 1;   // dans l'essai, un chantier de plus à chaque fois que l'île grandit
  function rendu() { if (tableau) return renduTableau(); if (S.clan < 0) return; renduEleve(); }
  function renduEleve() {
    const ile = S.iles[S.clan], n = poses(ile), obj = objectif(n), cl = CLANS[S.clan];
    zones = dessine($('ile'), ile, rot, 1, survol && [survol[0], survol[1], mode], 0, { t: S.tailles[S.clan], mc: manche(S.clan) });
    const cc = enCours(chantiers(ile, manche(S.clan))); $('chantier').textContent = cc ? '🏗️ Chantier : ' + cc.ch.nom + ' ' + cc.ch.i + ' · ' + cc.poses + ' / ' + cc.total + '. Remplis les blocs transparents, avec ce que tu veux.' : '✅ Chantier fini !';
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
    if (mode === 'retirer' && chantiers(ile, manche(S.clan)).some(c => c.fini && c.ch.cases.some(q => q[0] === z.x && q[1] === z.y))) annonce(POURQUOI.chantier);
    else if (mode === 'retirer') { const r = retirer(ile, z.x, z.y, 'moi'); if (r.ok) S.reserve++; else annonce('Tu ne peux retirer que tes blocs, celui du dessus.'); }
    else if (!S.reserve) annonce('🧱 Réussis un défi pour gagner des blocs.');
    else { const r = poser(ile, z.x, z.y, S.choix, 'moi'); if (r.ok) { S.reserve--; surprises(S.clan); } else if (r.pourquoi === 'haut') annonce(POURQUOI.haut); else annonce(POURQUOI[r.pourquoi] || ''); }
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
      dessine($('t' + k), ile, rot, 0.8, null, true, { t: Math.max(...S.tailles), mc: manche(k) });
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
