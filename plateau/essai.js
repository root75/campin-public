/* L'essai du plateau de la classe (Vincent, 13/12/2026 : « j'aimerais déjà bien tester le plateau rapidement »).
   Un faux serveur dans le navigateur, qui répond comme Code.gs (plEtat_, plateauReponse, plateauClasse) : mêmes règles
   (une bonne réponse lance le dé, un seul essai, portes ouvertes par les clés de la classe), onze camarades imaginaires.
   Les défis d'ici ne sont que pour l'essai : ceux de la classe sont dans la feuille du professeur, jamais sur le site. */
(function(){
  const CLE = "plateau-essai-60", CASES = 60, PORTES = [{ c: 20, cles: 4 }, { c: 40, cles: 9 }], DEFIS_PARTIE = 20;
  const SPECIALES = { 8: 'fusee', 28: 'fusee', 48: 'fusee', 14: 'trou', 36: 'trou', 54: 'trou', 26: 'prison', 46: 'prison',
  12: 'de', 34: 'de', 52: 'de', 22: 'etoile', 42: 'etoile', 6: 'jeu', 16: 'jeu', 32: 'jeu', 44: 'jeu', 58: 'jeu' };
  // Les clans et le défi de clan, comme Code.gs (douze joueurs : quatre clans). « &dc=1 » lance un défi de clan tout de suite ;
  // window.PL_DC_MS raccourcit son chrono pour les essais, window.PL_CLAN_MS la minute du choix.
  const CLANS = [["☀️", "Soleil", "#e0a100"], ["🌙", "Lune", "#5b4fc4"], ["⚡", "Éclair", "#d9512c"], ["❄️", "Flocon", "#1f8fc4"]], EMBLEMES = ["🐉", "🦅", "🌟", "🔥", "🌊", "🍀"], DC = ["Énigme", "Plus j'ai de gardiens, moins je suis gardé. Qui suis-je ?", ["secret", "un secret", "le secret"]];
  const dcMs = () => window.PL_DC_MS || 240000, clanMs = () => window.PL_CLAN_MS || 120000;
  // Les mini-jeux, comme Code.gs : la grille est corrigée ici ; « ?vue=eleve&jeu=course » (ou grille) en donne un tout de suite.
  const GRILLE = [["Animal qui miaule", "chat"], ["Il éclaire la nuit dans le ciel", "lune"], ["Elle sert à ouvrir une porte", "cle"]];
  const jeuNeuf = (c, t) => t === "grille" ? { c, t, mots: GRILLE.map(m => ({ indice: m[0], n: m[1].length, premiere: m[1][0].toUpperCase() })) } : { c, t: ["paires", "trois", "laby"].includes(t) ? t : "course", ms: t === "paires" ? 8000 : t === "laby" ? 10000 : 15000 };
  const PERSOS = ["🦊","🐼","🦉","🐙","🦖","🐝","🐢","🦄","🐧","🦁","🐸","🦋","🐬","🦔","🦜","🐞","🦀","🦩","🐳","🦥","🦦","🐨","🐯","🐺"];
  const PRENOMS = ["Léa","Noah","Sami","Inès","Tom","Lina","Hugo","Maya","Adam","Zoé","Nina"];
  const DEFIS = [
    ["Énigme", "Je suis jaune le jour et je disparais la nuit, tout en haut du ciel. Qui suis-je ?", ["soleil", "le soleil"]],
    ["Suite", "Quel nombre vient ensuite ? 10, 20, 30, 40, …", ["50"]],
    ["Calcul malin", "Combien font 7 + 7 + 7 ?", ["21"]],
    ["Drapeaux", "À quel pays appartient ce drapeau ?", ["belgique", "la belgique"], "drapeau:belgique"],
    ["Mots", "Remets les lettres en ordre pour trouver un fruit : M O M E P", ["pomme"]],
    ["Énigme", "J'ai quatre pieds et un dossier, mais je ne marche pas. Qui suis-je ?", ["chaise", "une chaise"]],
    ["Suite", "Quelle lettre vient ensuite ? A, B, C, D, …", ["e"]],
    ["Figures", "Quelle heure indique l'horloge ?", ["3h", "3 h", "3 heures", "trois heures", "15h"], "horloge:3:0"],
    ["Culture", "De quelle couleur est l'herbe ?", ["vert", "verte"]],
    ["Mots", "Remets les lettres en ordre pour trouver un animal : N O I L", ["lion"]],
    ["Énigme", "Je tombe sans jamais me faire mal, surtout en hiver. Qui suis-je ?", ["neige", "la neige", "pluie", "la pluie"]],
    ["Suite", "Quel nombre vient ensuite ? 2, 4, 6, 8, …", ["10", "dix"]],
    ["Calcul malin", "Combien font 5 x 5 ?", ["25"]],
    ["Culture", "Combien de roues a un vélo ?", ["2", "deux"]],
    ["Mots", "Remets les lettres en ordre pour trouver une boisson : I L A T", ["lait"]],
    ["Énigme", "J'ai un écran, un clavier et une souris. Qui suis-je ?", ["ordinateur", "un ordinateur", "pc", "un pc"]]
  ];
  // « Combien tu mises ? », comme Code.gs : dès le premier défi de l'essai, la mise se choisit avant la question.
  const MISE_DES = /[?&]mise6/.test(location.search) ? 6 : 1,   // dès le 1er défi (Vincent, 15/12/2026) ; l'essai automatique garde 6
    MISES = {
    2: [["Maths", "Résous : x + 4 = 10. Combien vaut x ?", ["6", "six"]], ["Géo", "Quelle est la capitale de l'Espagne ?", ["madrid"]], ["Histoire", "Comment appelait-on les rois de l'Égypte antique ?", ["pharaon", "pharaons"]]],
    3: [["Maths", "Combien de degrés vaut la somme des angles d'un triangle ?", ["180"]], ["Géo", "Quelle est la capitale du Canada ?", ["ottawa"]], ["Français", "Conjugue « faire » au présent : vous …", ["faites", "vousfaites"]]] };
  // Accessoires et trésor, comme Code.gs : la 3e et la 6e bonne réponse, une case secrète (ici la 16).
  const ACC = ["🎩","🧢","🕶️","🎀","🧣","🪄","⚡","🌈"], TRESOR = 16;
  const MOTS = ["👏 Bravo !", "💪 Courage !", "👋 Coucou !", "🤝 On avance ensemble !", "🍀 Bonne chance !", "🎉 Trop fort !"];
  const norm = s => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]/g, "");
  const lis = () => { try { return JSON.parse(localStorage.getItem(CLE) || "null"); } catch(e){ return null; } };
  const ecris = s => { try { localStorage.setItem(CLE, JSON.stringify(s)); } catch(e){} };
  const neuf = () => ({ perso: "", bonnes: 0, x: 0, pr: 0, dbl: 0, v: [], n: 0, g: 0, partie: 0, tour: 0, evts: [],
    autres: PRENOMS.map((prenom, k) => ({ prenom, p: PERSOS[k + 1], b: [5, 4, 3, 4, 2, 3, 5, 2, 4, 5, 3][k], g: 0 })) });
  const vue = new URLSearchParams(location.search);
  if(vue.has("zero")){ try { localStorage.removeItem(CLE); } catch(e){} history.replaceState(null, "", location.pathname); }
  let S = lis() || neuf();
  if(!Array.isArray(S.v)) S = neuf();   // un essai commencé avant les cases spéciales : on repart de zéro
  window.plEssaiPause = ms => { S.pa = ms ? Date.now() + ms : 0; S.paVu = 1; S.mo = "aide"; ecris(S); };   // pour l'essai automatique

  function portes(){
    const tous = S.autres.map(a => a.b).concat(S.perso ? [S.bonnes] : []), cles = tous.reduce((a, x) => a + x, 0);
    if(S.clan >= 0){
      const porte = PORTES.find(p => p.c > (S.franchi || 0));
      if(porte && S.bonnes + S.x >= porte.c){
        if(!S.arrivee) S.arrivee = Date.now();
        if(Date.now() - S.arrivee >= 480000){
          S.franchi = porte.c; S.arrivee = 0; ecris(S); return portes();
        }
      }
      return { cles, limite: porte ? porte.c : CASES, porte: null };
    }
    for(const p of PORTES){ const besoin = p.cles * tous.length; if(cles < besoin) return { cles, limite: p.c, porte: { c: p.c, besoin } }; }
    return { cles, limite: CASES, porte: null };
  }
  const place = (b, P, x) => Math.max(0, Math.min(b + (x || 0), P.limite, CASES));
  const defi1 = k => DEFIS[((Math.max(1, S.partie) - 1) * DEFIS_PARTIE + k - 1) % DEFIS.length];
  const mise = k => k >= MISE_DES && S.mk === k ? S.m : 0;
  const defi = (k, m) => m > 1 ? MISES[m][k % MISES[m].length] : defi1(k);
  // L'île du clan, comme Code.gs (plIleVu_, plateauIle) : 3 blocs par bonne réponse (3 offerts pour l'essai), une île par
  // clan ; les autres clans ont déjà quelques blocs, pour voir le bilan.
  function ileG(cl){
    S.iles = S.iles || {};
    if(!S.iles[cl]){ const g = Array(256).fill("");
      if(cl !== S.clan) [[119, "bAAbAA"], [120, "pAApAA"], [135, "hAA"], [136, "bAAfAA"], [104, "sAA"]].slice(0, 2 + cl).forEach(([i, t]) => { g[i] = t; });
      // &ile : mon île est déjà bien avancée (66 blocs, un bloc du phare manque) et j'ai 40 blocs à poser : encore 4, elle s'agrandit.
      else if(vue.has("ile")){ S.ib = 40; const met = (x, y, t) => { g[x * 16 + y] = t.split("").map(l => l + "AA").join(""); };
        met(6, 5, "ppp"); met(6, 6, "pppp"); met(7, 5, "pppp"); met(7, 6, "pppp");
        for(let k = 0; k < 12; k++) met(5 + (k % 6), 8 + Math.floor(k / 6), "hf"); for(let k = 0; k < 4; k++) met(9, 4 + k, "pr"); for(let k = 0; k < 6; k++) met(5 + k, 10, "s");
        met(10, 6, "bbv"); met(10, 7, "bbv"); met(10, 5, "hhl"); met(8, 7, "hl"); met(8, 6, "h"); met(8, 5, "h"); }
      S.iles[cl] = g; }
    return S.iles[cl];
  }
  const ilePoses = g => g.reduce((n, c) => n + Math.floor(c.length / 3), 0);
  // L'île grandit et les chantiers suivent la manche, comme au serveur ; &ile=grand : une île déjà bien avancée, et des blocs.
  const COTES = [[70, 16], [30, 12], [0, 8]];
  const ileDessin = cl => { const g = ileG(cl), n = ilePoses(g); S.im = S.im || {}; S.im[cl] = Math.max(S.im[cl] || 0, n);
    return { cl, g, n, t: COTES.find(c => S.im[cl] >= c[0])[1], mc: Math.min(3, 1 + Math.floor(S.n / 7)) }; };
  const ileVue = () => S.clan >= 0 ? { ...ileDessin(S.clan), ib: S.ib === undefined ? 3 : S.ib, moi: "mo", par: 3 } : undefined;
  // « &aide=1 » : une pause d'aide en cours (comme Code.gs, plateauPauseAide).
  function pauseAide(){ if(vue.has("aide") && !S.paVu){ S.paVu = 1; S.pa = Date.now() + 180000; } return Math.max(0, (S.pa || 0) - Date.now()); }
  // Les clans au tableau (16/12/2026) : « &clans=1 » = la formation, avant « lancer la partie » ; le prof déplace un élève.
  function equipesVu(){
    const base = [[{ p: "🦊", n: "Léa", r: "🧭 Capitaine" }, { p: "🐼", n: "Noah", r: "🛡️ Protecteur" }, { p: "🦉", n: "Inès", r: "💪 Encourageur" }],
      [{ p: "🐙", n: "Sami", r: "🧭 Capitaine" }, { p: "🦖", n: "Maya", r: "🔑 Porte-clés" }], [{ p: "🐝", n: "Lina", r: "🧭 Capitaine" }, { p: "🐢", n: "Tom", r: "🛡️ Protecteur" }], []];
    const tous = base.flat().concat([{ p: "🦋", n: "Zoé" }, { p: "🐞", n: "Hugo" }]), dep = S.dep || {};
    const l = base.map(g => g.filter(m => dep[m.p] === undefined));
    tous.forEach(m => { if(dep[m.p] !== undefined && l[dep[m.p]]) l[dep[m.p]].push(m); });
    return l;
  }
  // Les rôles, comme Code.gs (PL_ROLES) : un par manche, qui tourne ; les camarades du clan sont les deux premiers imaginaires.
  const ROLES = [["prot", "🛡️", "Protecteur", "Choisis un camarade de ton clan : sa prochaine réponse ratée lui donne un second essai. Une fois par manche."],
    ["ecl", "🔍", "Éclaireur", "Quand ton clan est devant la porte, dévoile d'un clic l'indice d'un camarade qui n'est pas encore arrivé. Une fois par manche."],
    ["enc", "💪", "Encourageur", "Ton petit mot à un camarade de ton clan lui donne un coup de pouce : +1 case à sa prochaine bonne réponse. Bouton « 💪 Encourager » à côté de son nom, dans la liste de ton clan."],
    ["cap", "🧭", "Capitaine", "Choisis le sujet du prochain défi de clan."]];
  function roleVu(){
    if(!S.perso || S.clan < 0 || vue.has("mise6")) return null;   // les essais automatiques n'ont pas la carte du rôle
    const mc = Math.min(3, 1 + Math.floor(S.n / 7)), x = ROLES[(S.partie + mc) % ROLES.length], fait = (S.rf || {})[S.partie + ":" + mc] || "";
    const r = { c: x[0], i: x[1], n: x[2], m: x[3], fait: !!fait };
    const cam = S.autres.slice(0, 2).map(a => ({ p: a.p, n: a.prenom, ok: fait === a.p }));
    if(r.c === "prot") r.cibles = cam;
    if(r.c === "ecl") r.cibles = vue.has("porte") ? cam.slice(1) : [];
    if(r.c === "cap"){ r.sujets = ["Énigme", "Culture", "Maths"]; r.choisi = fait; }
    return r;
  }
  function roleFait(v){ const mc = Math.min(3, 1 + Math.floor(S.n / 7)); S.rf = S.rf || {}; S.rf[S.partie + ":" + mc] = v; ecris(S); return etat(); }
  /* La case 🔎 Enquête (21/12/2026) : une vraie page de Vikidia ; ?enquete l'ouvre dès le départ. L'essai automatique
     (?mise6) n'a pas ces cases : son parcours reste le même. */
  const ENQ = { page: "Tour Eiffel", url: "https://fr.vikidia.org/wiki/Tour_Eiffel", q: "Quelle est la hauteur de la tour Eiffel, antennes comprises, en mètres ?", r: ["330", "330m", "330metres"], gain: 3 };
  if(MISE_DES !== 6){ SPECIALES[18] = SPECIALES[38] = SPECIALES[56] = "enquete"; }
  const enqueteVu = () => { if(vue.has("enquete") && !S.enqVue){ S.enqVue = 1; S.enq = { t: Date.now() }; ecris(S); }
    if(!S.enq || !S.perso) return null; const reste = 300000 - (Date.now() - S.enq.t); return reste > 0 ? { page: ENQ.page, url: ENQ.url, q: ENQ.q, reste, gain: ENQ.gain } : null; };
  // ?jeu=laby (ou course, grille, paires, trois) : ce mini-jeu attend dès le départ, pour l'essayer (21/12/2026).
  const jeuVu = () => { if(vue.get("jeu") && !S.jeuVue && S.perso){ S.jeuVue = 1; S.jeu = jeuNeuf(0, vue.get("jeu")); ecris(S); } return S.jeu || null; };
  function etat(){
    const P = portes();
    return { pauseAide: pauseAide(), moment: pauseAide() ? (S.mo || vue.get("moment") || "aide") : "", chut: !pauseAide() && (S.chut || vue.has("chut") || (S.chutA && Date.now() - S.chutA < 10000)) ? 1 : 0, averti: S.wn || 0, calme: Math.max(0, (S.wt || 0) - Date.now()), id: "essai-" + S.partie, terr: S.terr || { 0: 1, 1: 2 }, tdern: S.tdern || null, zone: 5, av: S.av || "", avc: S.avc || [], perso: S.perso, persos: PERSOS, pris: S.autres.map(a => a.p), cases: CASES, portes: PORTES.map(p => p.c),
      case: place(S.bonnes, P, S.x), bonnes: S.bonnes, cles: P.cles, porte: P.porte, carte: S.partie % 4 === 2 ? "voisin" : "normal", double: false,
      speciales: SPECIALES, prison: !!S.pr, etoile: !!S.dbl, mots: MOTS, recus: S.recus || [], acc: S.acc || [], skins: S.skins || [], skin: S.sw === "-" ? "" : S.sw || (S.skins || []).slice(-1)[0] || "", tresor: S.tresor || null,
      pions: S.autres.map((a, k) => ({ p: a.p, c: place(a.b, P), n: a.prenom, k: k % 4, a: k % 3 === 0 ? ACC[k % ACC.length] : "", s: ["", "or", "", "pixel", "", "neon"][k % 6], v: ["", "34102213", "", "07130451", "", "52234700"][k % 6] })).concat(S.perso ? [{ p: S.perso, v: S.av || "", c: place(S.bonnes, P, S.x), n: "", k: S.clan, a: (S.acc || []).slice(-1)[0] || "", s: S.sw === "-" ? "" : S.sw || (S.skins || []).slice(-1)[0] || "" }] : []),
      reste: DEFIS_PARTIE - S.n, jeu: jeuVu(), enquete: enqueteVu(), idees: true, manche: { n: Math.min(3, 1 + Math.floor(S.n / 7)), total: 3, attente: false, pause: false }, clan: clans(),
      clanEtat: S.clan >= 0 ? { manche: Math.min(3, 1 + Math.floor(S.n / 7)), total: S.n >= 14 ? 6 : 7, membres: [{ p: S.perso, v: S.av || "", n: "", moi: 1, fait: S.n === 20 ? 6 : S.n % 7, c: place(S.bonnes, P, S.x), h: 0 },
        { p: S.autres[0].p, n: S.autres[0].prenom, moi: 0, fait: 5, c: 4, h: 0 }, { p: S.autres[1].p, v: "34102213", n: S.autres[1].prenom, moi: 0, fait: 2, c: 2, h: 1 }] } : null, role: roleVu(), dcPrevu: arPrevu(), dc: dcVu(true), defi: S.perso && S.n < DEFIS_PARTIE ? defiVu(S.n + 1) : null, porteClan: porteEnigme(P),
      // L'aide privée, en essai : quelques secondes après « Demander à mon clan », un camarade t'envoie un indice, pour toi seul.
      ile: ileVue(), aides: S.q && S.qk === S.n && Date.now() - S.q > 4000 ? [{ i: 1, p: S.autres[0].p, n: S.autres[0].prenom, x: "Ça commence par « " + String((defi(S.n + 1, mise(S.n + 1) || 1)[2] || ["?"])[0]).charAt(0).toUpperCase() + " » 😉", m: S.merci ? 1 : 0 }] : undefined };
  }
  // « &porte=1 » : la porte-énigme du clan (comme Code.gs) ; « &secours=1 » : avec la première lettre.
  function porteEnigme(P){
    if(!S.arrivee || S.clan < 0 || P.limite === CASES) return null;
    const temps = Date.now() - S.arrivee, seconde = P.limite === 40;
    const indice = seconde ? "Je suis rouge." : "Je suis jaune.";
    return { c: P.limite, la: 2, total: 4, arrive: place(S.bonnes, P, S.x) >= P.limite, reste: Math.max(0, 480000 - temps),
      manquent: [{ p: S.autres[1].p, n: S.autres[1].prenom, c: 6 }, { p: S.autres[5].p, n: S.autres[5].prenom, c: 8 }],
      enigme: { q: "Le mot de passe est un fruit.", mes: [indice], n: 3, autres: [{ p: S.autres[0].p, n: S.autres[0].prenom, t: [seconde ? "On me croque, je pousse sur un pommier." : "Je suis courbé."] }],
        montre: S.enMo ? 1 : 0, membres: [{ p: S.perso || "🦊", v: S.av || "", n: "", moi: 1, la: place(S.bonnes, P, S.x) >= P.limite ? 1 : 0, c: place(S.bonnes, P, S.x), t: [indice], vu: place(S.bonnes, P, S.x) >= P.limite || S.enMo ? 1 : 0 },
          { p: S.autres[0].p, n: S.autres[0].prenom, moi: 0, la: 1, c: P.limite, t: [seconde ? "On me croque, je pousse sur un pommier." : "Je suis courbé."], vu: 1 },
          { p: S.autres[1].p, n: S.autres[1].prenom, moi: 0, la: 0, c: 6, t: [], vu: 0 }], attente: Math.max(0, (S.eq || 0) + 10000 - Date.now()), secours: vue.has("secours") || temps >= 240000 ? (seconde ? "P · 5 lettres" : "B · 6 lettres") : undefined } };
  }
  function defiVu(k){
    const m = mise(k), d = defi(k, m), r = { k, total: DEFIS_PARTIE, genre: k >= MISE_DES && !m ? defi(k, 2)[0] : d[0], q: d[1], img: d[3] || "" };
    if(k >= MISE_DES){ r.mises = [1, 2, 3]; r.mise = m; r.choisir = !m; }
    return r;
  }
  function clans(){
    if(S.clan === undefined) S.clan = -1; if(!S.debut) S.debut = 1;
    if(S.clan < 0 && Date.now() - S.debut >= clanMs()) S.clan = 3;   // les deux minutes passées : le clan le moins nombreux
    const membres = [3, 3, 3, 2].map((n, c) => n + (S.clan === c ? 1 : 0));
    const ouvert = Date.now() - S.debut < clanMs();
    return { mien: S.clan, vote: ouvert && S.clan >= 0, monVote: S.ve === undefined ? -1 : S.ve, emblemes: EMBLEMES, choisir: !!S.perso && S.clan < 0, reste: Math.max(0, clanMs() - (Date.now() - S.debut)), max: 4,
      clans: CLANS.map((x, c) => ({ i: x[0], n: x[1], coul: x[2], d: c === S.clan && S.ve >= 0 ? EMBLEMES[S.ve] : EMBLEMES[[1, 0, 3, 4][c]],
        votes: EMBLEMES.map((_, k) => c === S.clan && k === S.ve ? 1 : 0), membres: membres[c], bonnes: [5, 3, 4, 2][c] + (S.clan === c ? S.g : 0), victoires: S.dcw && S.dcw[c] || 0, objectifs: c === 1 ? 1 : 0 })) };
  }
  /* ⚔️ L'arène (21/12/2026) : &arene=1 l'annonce 10 s après le clan ; ton clan contre le suivant, les deux autres entre eux.
     Comme au serveur : une heure de début, une heure de fin, le résultat seulement à la fin. */
  function arPrevu(){
    if(vue.has("arene") && !S.arVue && S.clan >= 0){ S.arVue = 1; S.arP = Date.now() + 10000; ecris(S); }
    if(S.arP && Date.now() >= S.arP){ const t = S.arP, a = S.clan, b = (S.clan + 1) % 4, autres = [0, 1, 2, 3].filter(c => c !== a && c !== b);
      S.arP = 0; S.dc = { n: (S.dc ? S.dc.n : 0) + 1, fin: t + 60000, p: "🧑‍🏫", rep: false, ok: false, ar: 1, duels: [[a, b], autres] }; ecris(S); }
    return S.arP ? { reste: Math.max(0, S.arP - Date.now()), p: "🧑‍🏫", ar: 1 } : null;
  }
  function dcVu(moi){
    if(!S.dc) return null;
    const r = { n: S.dc.n, genre: DC[0], q: DC[1], reste: Math.max(0, S.dc.fin - Date.now()), p: S.dc.p };
    if(S.dc.ar){ r.ar = 1; r.total = 60000; r.duels = S.dc.duels; r.res = S.dc.res || null;
      r.rep = (S.dc.rep ? [S.clan] : []).concat(Date.now() > S.dc.fin - 40000 ? [S.dc.duels[0][1], S.dc.duels[1][0]] : []);
      if(moi){ r.contre = S.dc.duels[0][1]; r.dansArene = true; }
      // 🪂 Sans réponse après 12 s, un clan de l'autre duel t'envoie un indice ; et toi, ta réponse partie, tu peux aider le clan encore bloqué.
      const [al, bl] = S.dc.duels[1]; S.dc.pas = S.dc.pas || [];
      if(!S.dc.rep && !S.dc.g && Date.now() > S.dc.fin - 48000 && !S.dc.pas.length){ S.dc.pas.push({ de: al, a: S.clan, t: Date.now() + 6500, x: "On le dit tout bas, à une seule personne." }); ecris(S); }
      r.paras = S.dc.pas.map(x => ({ de: x.de, a: x.a, dans: Math.max(0, x.t - Date.now()) })); r.allies = S.dc.g ? S.dc.pas.filter(x => x.a !== S.clan || S.dc.ok).map(x => x.de) : [];
      if(moi){ const x = S.dc.pas.find(q => q.a === S.clan); if(x) r.para = { x: x.x, de: x.de, p: S.autres[0].p, n: S.autres[0].prenom, dans: Math.max(0, x.t - Date.now()) };
        r.paraVers = S.dc.rep && !S.dc.g && !S.dc.pas.some(q => q.de === S.clan) && S.dc.fin - Date.now() > 9500 ? [bl] : []; } }
    if(Date.now() >= S.dc.fin && !S.dc.g && S.dc.ar){
      // Le duel : si ton clan a trouvé, il a été le plus rapide ; l'autre duel, le premier des deux.
      const w = S.dc.ok ? S.clan : S.dc.duels[0][1]; S.dc.res = [{ c: S.dc.duels[0], g: w }, { c: S.dc.duels[1], g: S.dc.duels[1][0] }];
      S.dc.g = [w, S.dc.duels[1][0]]; S.dcw = S.dcw || {}; S.dc.g.forEach(c => { S.dcw[c] = (S.dcw[c] || 0) + 1; conquiert(c); });
      if(w === S.clan){ S.x += 1; S.evts.unshift({ p: S.perso, type: "clanok", t: Date.now() }); }
      ecris(S); r.res = S.dc.res;
    }
    if(Date.now() >= S.dc.fin && !S.dc.g){
      S.dc.g = S.dc.ok && S.clan >= 0 ? [S.clan] : [0]; S.dcw = S.dcw || {}; S.dc.g.forEach(c => { S.dcw[c] = (S.dcw[c] || 0) + 1; });
      if(S.dc.g.includes(S.clan)){ S.x += 1; S.evts.unshift({ p: S.perso, type: "clanok", t: Date.now() }); }
      S.dc.g.forEach(c => conquiert(c));
      ecris(S);
    }
    if(moi && S.clan >= 0){
      // Toi, capitaine 🧭 de ton clan ; un camarade imaginaire a déjà proposé une piste.
      r.capitaine = 1; r.repondu = !!S.dc.rep; if(S.dc.rep) r.reponse = { x: S.dc.rep, par: "Moi" };
      r.props = [{ i: "a", p: S.autres[1].p, n: S.autres[1].prenom, x: "La clé", v: 1 + (S.dc.pa ? 1 : 0), moi: S.dc.pa ? 1 : 0, mien: 0 }]
        .concat(S.dc.prop ? [{ i: "b", p: S.perso, n: "Moi", x: S.dc.prop, v: S.dc.pb ? 1 : 0, moi: S.dc.pb ? 1 : 0, mien: 1 }] : []);
    }
    if(S.dc.g){ r.gagnants = S.dc.g; if(S.dc.ar) r.res = S.dc.res; r.vu = DC[2][0]; if(moi){ r.moi = S.dc.rep ? !!S.dc.ok : null; if(S.dc.rep) r.notre = S.dc.rep; } }
    return r;
  }
  // La conquête (comme Code.gs, en plus simple) : la première zone libre, sinon la première d'un autre clan.
  function conquiert(cl){ S.terr = S.terr || { 0: 1, 1: 2 }; let z = [0, 1, 2, 3, 4, 5].find(k => S.terr[k] === undefined), de = -1;
    if(z === undefined){ z = [0, 1, 2, 3, 4, 5].find(k => S.terr[k] !== cl); if(z === undefined) return; de = S.terr[z]; }
    S.terr[z] = cl; S.tdern = { z, cl, de, t: Date.now() }; }
  const lanceDc = p => { if(S.dc && !S.dc.g) return false; S.dc = { n: (S.dc ? S.dc.n : 0) + 1, fin: Date.now() + dcMs(), p, rep: false, ok: false }; return true; };
  // À chaque défi joué, quelques camarades trouvent aussi : la classe avance pendant que tu joues.
  function camarades(){ S.autres.forEach((a, k) => { if((k + S.tour) % 6 === 0){ a.b++; a.g++; } }); S.tour++; }
  const serveur = {
    plateauMoi: () => etat(),
    plateauPerso: (c, p) => { if(S.autres.some(a => a.p === p)) throw new Error("Ce personnage vient d'être pris. Choisis-en un autre."); S.perso = p; ecris(S); return etat(); },
    plateauMise: (c, id, k, m) => { if(k === S.n + 1 && k >= MISE_DES && S.mk !== k){ S.mk = k; S.m = [1, 2, 3].includes(m) ? m : 1; ecris(S); } return etat(); },
    plateauReponse: (c, id, k, rep) => {
      if(S.dc && S.dc.ar && !S.dc.g && Date.now() < S.dc.fin + 5000) return { deja: true, etat: etat() };   // ⚔️ pendant l'arène, les défis attendent
      if(k !== S.n + 1 || S.n >= DEFIS_PARTIE) return { deja: true, etat: etat() };
      const m = mise(k) || 1, d = defi(k, m), juste = d[2].indexOf(norm(rep)) >= 0, avant = place(S.bonnes, portes(), S.x), bonus = juste && !S.pr && k >= MISE_DES ? m - 1 : 0;
      let plus2 = 0, effet = null, des = null, acc = "", tresor = false; S.n++;
      // Le dé, comme Code.gs : 1 à 6, deux cases de plus en cas de double (window.PL_DES fixe les dés pour les essais).
      const lance = () => Array.isArray(window.PL_DES) && window.PL_DES.length ? window.PL_DES.shift() : 1 + Math.floor(Math.random() * 6);
      if(juste){
        S.ib = (S.ib === undefined ? 3 : S.ib) + 3;
        const gain = 1 + (S.dbl ? 1 : 0); S.bonnes += gain; S.dbl = 0; S.g++;
        if(S.pr){ S.pr = 0; S.x -= gain; effet = { type: "libre" }; }
        else {
          des = [lance()]; plus2 = gain > 1 ? 2 : 0; S.x += des[0] + plus2 - gain + bonus;
          const ici = place(S.bonnes, portes(), S.x), sorte = ici > avant && S.v.indexOf(ici) < 0 ? SPECIALES[ici] : "";
          if(sorte) S.v.push(ici);
          if(sorte === "fusee"){ S.x += 2; effet = { type: sorte, n: 2 }; }
          else if(sorte === "trou"){ S.x -= 2; effet = { type: sorte, n: 2 }; }
          else if(sorte === "de"){ const n = 1 + Math.floor(Math.random() * 3); S.x += n; effet = { type: sorte, n }; }
          else if(sorte === "etoile"){ S.dbl = 1; effet = { type: sorte }; }
          else if(sorte === "prison"){ S.pr = 1; effet = { type: sorte }; }
          else if(sorte === "jeu"){ S.jeu = jeuNeuf(ici, ici % 2 ? "course" : "grille"); effet = { type: sorte, jeu: S.jeu.t }; }
          else if(sorte === "enquete"){ S.enq = { t: Date.now() }; effet = { type: sorte }; }
          else if(sorte === "clan") effet = { type: sorte, lance: lanceDc(S.perso) };
        }
        if(effet) S.evts.unshift({ p: S.perso, type: effet.type, t: Date.now() });
        S.acc = S.acc || [];
        if(S.g === 3 || S.g === 6){ const x = ACC.find(a => !S.acc.includes(a)); if(x){ S.acc.push(x); acc = x; } }
        if(place(S.bonnes, portes(), S.x) === TRESOR && !S.tresor){ S.tresor = { c: TRESOR, prenom: "Toi" }; S.acc.push("💎"); tresor = true; }
      }
      S.essais = (S.essais || 0) + 1; if(juste) S.justes = (S.justes || 0) + 1;
      // Un camarade imaginaire t'envoie un mot de temps en temps.
      if(S.n % 2 === 0){ S.recus = (S.recus || []).concat([{ de: S.autres[S.n % S.autres.length].p, prenom: S.autres[S.n % S.autres.length].prenom, k: S.n % MOTS.length, t: Date.now() }]).slice(-5); }
      camarades(); ecris(S);
      const e = etat(); return { juste, blocs: juste ? 3 : 0, attendu: juste ? "" : d[2][0], avance: e.case - avant, des, plus2, bonus, mise: m, effet, acc, tresor, etat: e };
    },
    plateauIle: (c, id, x, y, l) => {
      const I = window.Iles, g = ileG(S.clan), i = x * 16 + y, col = g[i], ib = S.ib === undefined ? 3 : S.ib;
      const v = ileVue(), ici = I.ileDe(S.clan, g, v.t);
      let pourquoi = "";
      if(l === "-" && I.chantiers(ici, v.mc).some(c => c.fini && c.ch.cases.some(q => q[0] === x && q[1] === y))) pourquoi = "chantier";
      else if(l === "-"){ if(col.length >= 3 && col.slice(-2) === "mo"){ g[i] = col.slice(0, -3); S.ib = ib + 1; } else pourquoi = "pas-a-toi"; }
      else if(!ib) pourquoi = "vide";
      else if(!ici[x][y].length) pourquoi = "eau";
      else if(col.length / 3 + 1 >= I.HMAX) pourquoi = "haut";
      else if(I.seul(ici, x, y)) pourquoi = "seul";
      else if(!I.posables(ilePoses(g)).some(b => b.l === l)) pourquoi = "cache";
      else { g[i] = col + l + "mo"; S.ib = ib - 1; }
      ecris(S); return { ok: !pourquoi, pourquoi, ile: ileVue() };
    },
    plateauClasse: () => { const P = portes();
      return { pauseAide: pauseAide(), moment: pauseAide() ? (S.mo || "aide") : "", chut: !pauseAide() && S.chut ? 1 : 0, iles: [0, 1, 2, 3].map(ileDessin), id: "essai-" + S.partie, cases: CASES, portes: PORTES.map(p => p.c), cles: P.cles, porte: P.porte, joueurs: S.autres.length + (S.perso ? 1 : 0),
        presents: S.autres.length + (S.perso ? 1 : 0), carte: "tire", tire: "Léa", speciales: SPECIALES,
        evts: (S.evts || []).concat([{ p: S.autres[2].p, type: "fusee", t: 2 }, { p: S.autres[5].p, type: "prison", t: 1 }]).slice(0, 8),
        pions: S.autres.map((a, k) => ({ p: a.p, c: place(a.b, P), k: k % 4, a: k % 3 === 0 ? ACC[k % ACC.length] : "", s: ["", "or", "feu", "pixel", "arc", "neon", "glace", "bulle"][k % 8] })).concat(S.perso ? [{ p: S.perso, c: place(S.bonnes, P, S.x), k: S.clan, a: (S.acc || []).slice(-1)[0] || "" }] : []),
        terr: S.terr || { 0: 1, 1: 2 }, tdern: S.tdern || null, zone: 5, pasOuvert: vue.has("pret") && !S.ouvert, tresor: S.tresor || null, clan: Object.assign(clans(), { mien: -1 }), manche: { n: vue.has("pause") || S.finM ? 1 : 2, total: 3, finis: 8, pause: vue.has("pause") || S.finM ? 15000 : 0, prof: !!S.finM, suivante: true, but: 20, passage: { passes: 1, total: 4, clans: true } }, equipes: equipesVu(), sansClan: vue.has("clans") && !S.go ? [{ p: "🦋", n: "Zoé" }, { p: "🐞", n: "Hugo" }].filter(m => !(S.dep || {})[m.p]) : [],
        attendGo: vue.has("clans") && !S.go, dcPrevu: arPrevu(), dc: dcVu(false), dcRepondus: S.dc && !S.dc.g ? 7 + (S.dc.rep ? 1 : 0) : 0,
        bilan: { justes: 23 + (S.justes || 0), essais: 31 + (S.essais || 0), ouvertes: P.porte ? PORTES.filter(p => p.c < P.porte.c).length : PORTES.length,
          belle: { genre: DEFIS[0][0], q: DEFIS[0][1], r: "le soleil", persos: ["🦖"], prenoms: ["Maya"], justes: 1, essais: 9 },
          medailles: [{ t: "aide", i: "🙋", n: "a aidé son clan dans le chat", prenom: "Noah" }, { t: "prot", i: "🛡️", n: "a protégé un camarade", prenom: "Inès" }, { t: "jeu", i: "🕹️", n: "a réussi un mini-jeu", prenom: "Sami" }] },
        fil: S.autres.filter(a => a.g > 0).map((a, k) => ({ prenom: a.prenom, n: a.g, t: k })).concat(S.g ? [{ prenom: "Toi", n: S.g, t: 99 }] : []).reverse() }; },
    // Le chat du clan, en essai : un camarade imaginaire répond une fois.
    plateauChatLire: () => ({ messages: (S.chat || [{ i: 1, p: S.autres[0].p, n: S.autres[0].prenom, x: "On s'aide ! Demandez si vous bloquez 🙂" }]) }),
    plateauChatEcrire: (c, id, texte, q) => { S.chat = S.chat || [{ i: 1, p: S.autres[0].p, n: S.autres[0].prenom, x: "On s'aide ! Demandez si vous bloquez 🙂" }];
      const x = q ? "❓ Aidez-moi : « la question de mon défi »" + (texte ? " " + texte : "") : String(texte || "").slice(0, 200);
      if(q){ S.q = Date.now(); S.qk = S.n; } S.chat.push({ i: S.chat.length + 1, p: S.perso, n: "", moi: 1, x }); S.chat = S.chat.slice(-20); ecris(S); return { messages: S.chat }; },
    plateauAideVoir: (c, id, p) => { const a = S.autres.find(x => x.p === p) || {}; return { p, prenom: a.prenom || "", aide: p === S.autres[1].p ? 1 : 0, genre: "Énigme", q: "Qu'est-ce qui a des dents mais ne mord jamais ?" }; },
    plateauOuvrir: () => { S.ouvert = 1; ecris(S); return {}; },
    plateauPauseAide: (c, m, g) => { S.pa = m === 0 ? 0 : Date.now() + 180000; S.mo = g || "aide"; S.chut = m === 0 ? 1 : 0; ecris(S); return { ok: true }; },
    plateauChutFin: () => { S.chut = 0; ecris(S); return { ok: true }; },
    plateauAvertir: () => { S.wn = (S.wn || 0) + 1; if (S.wn >= 2) S.wt = Date.now() + 120000; ecris(S); return { ok: true, n: S.wn, calme: S.wn >= 2 }; },
    plateauFinManche: () => { S.finM = 1; ecris(S); return {}; },
    plateauGo: () => { S.finM = 0; S.go = 1; ecris(S); return {}; },
    plateauClanDeplacer: (c, p, k) => { S.dep = Object.assign({}, S.dep, { [p]: Number(k) }); ecris(S); return { ok: true }; },
    plateauSkin: (c, sk) => { S.sw = sk; ecris(S); return etat(); },
    plateauEnquete: (c, id, rep) => {
      if(!enqueteVu()) return { deja: true, etat: etat() };
      const avant = place(S.bonnes, portes(), S.x), juste = ENQ.r.indexOf(norm(rep)) >= 0;
      S.enq = null; if(juste){ S.x += 3; S.evts.unshift({ p: S.perso, type: "enqok", t: Date.now() }); } ecris(S);
      const e = etat(); return { juste, attendu: "330 mètres", page: ENQ.page, avance: e.case - avant, etat: e };
    },
    plateauJeu: (c, id, res) => {
      if(!S.jeu) return { deja: true, etat: etat() };
      const avant = place(S.bonnes, portes(), S.x), g = S.jeu.t === "grille", attendu = g ? GRILLE.map(m => m[1]) : [];
      const ok = g ? attendu.every((m, i) => norm((res || [])[i]) === m) : !!(res && res.ok);
      S.jeu = null; if(ok){ S.x += 1; S.evts.unshift({ p: S.perso, type: "jeuok", t: Date.now() });
        const libres = ["or", "feu", "glace", "arc", "nuit", "foret", "pixel", "neon", "lave", "bulle"].filter(k => !(S.skins || []).includes(k));
        if(libres.length){ S.skins = (S.skins || []).concat([libres[0]]); S.sw = ""; } } ecris(S);
      const e = etat(); return { ok, attendu, avance: e.case - avant, etat: e };
    },
    plateauSuggestion: (c, id, t) => { t = String(t || "").trim(); if(t.length < 5) throw new Error("Écris ton idée en quelques mots."); if(S.idee) throw new Error("Tu as déjà envoyé ton idée pour cette partie. Merci !"); S.idee = t; ecris(S); return { ok: true }; },
    plateauProtege: (c, id, p) => roleFait(p),
    plateauEclaire: (c, id, p) => roleFait(p),
    plateauSujet: (c, id, g) => roleFait(g),
    plateauMot: (c, id, p, k) => { S.envois = (S.envois || 0) + 1; if(S.envois > 6) throw new Error("Tu as envoyé tous tes mots de cette partie."); ecris(S); return { reste: 6 - S.envois }; },
    plateauClan: (c, id, k) => { if(S.clan < 0){ if(!(k >= 0 && k < 4)) throw new Error("Clan inconnu."); if(k === 0) throw new Error("Ce clan est complet : choisis-en un autre."); S.clan = k; S.ve = -1; ecris(S); } return etat(); },
    plateauEmbleme: (c, id, k) => { if(S.clan < 0) throw new Error("Rejoins d'abord un clan."); if(Date.now() - S.debut >= clanMs()) throw new Error("Le vote est fini : le drapeau est choisi."); S.ve = k; if(!S.chutA && !vue.has("mise6")) S.chutA = Date.now() + 4000; ecris(S); return etat(); },
    plateauDefiClan: (c, id, n, rep) => { if(S.dc && !S.dc.g && n === S.dc.n && Date.now() < S.dc.fin){ if(S.dc.rep) throw new Error("La réponse du clan est déjà partie."); S.dc.rep = String(rep); S.dc.ok = DC[2].map(norm).includes(norm(rep)); ecris(S); } return etat(); },
    plateauAvatar: (c, v, liste) => { v = String(v || ""); const ok = x => /^\d{8}$/.test(x) || /^px:(?:[0-9a-v.][1-9a-z])+$/.test(x); if(v && !ok(v)) throw new Error("Personnage inconnu."); S.av = v; if(Array.isArray(liste)) S.avc = liste.map(String).filter(ok).slice(0, 3); ecris(S); return etat(); },
    plateauAideIndice: (c, id, p, t) => ({ ok: true, prive: t !== undefined }),
    plateauAideMerci: () => { S.merci = 1; ecris(S); return { ok: true }; },
    plateauEnigmeMontrer: () => { S.enMo = 1; ecris(S); return { ok: true, etat: etat() }; },
    plateauPorteEnigme: (c, id, v) => { if(Date.now() < (S.eq || 0) + 10000) throw new Error("Attends quelques secondes : discutez dans le clan !"); S.eq = Date.now(); const porte = portes().limite, ok = !!S.arrivee && norm(v) === (porte === 20 ? "banane" : "pomme"); if(ok){ S.franchi = porte; S.arrivee = 0; S.enMo = 0; conquiert(S.clan); } ecris(S); return { ok, porte, etat: etat() }; },
    plateauParachute: (c, id, n, vers, t) => { if(S.dc && !S.dc.g && n === S.dc.n){ if(norm(t).includes("secret")) throw new Error("Ton indice donne la réponse : aide sans la dire."); S.dc.pas.push({ de: S.clan, a: vers, t: Date.now() + 6500, x: String(t) }); ecris(S); } return etat(); },
    plateauDcProposer: (c, id, n, t) => { if(S.dc && !S.dc.g && n === S.dc.n){ if(S.dc.prop) throw new Error("Tu as déjà fait ta proposition."); S.dc.prop = String(t).slice(0, 60); ecris(S); } return etat(); },
    plateauDcPouce: (c, id, n, i) => { if(S.dc && !S.dc.g && n === S.dc.n){ if(i === "a") S.dc.pa = !S.dc.pa; if(i === "b") S.dc.pb = !S.dc.pb; ecris(S); } return etat(); },
    arreterPlateau: () => true
  };
  const appel = (fn, ...a) => new Promise((oui, non) => setTimeout(() => { try { oui(serveur[fn](...a)); } catch(e){ non(e); } }, 150));
  const retour = () => { const a = document.createElement("a"); a.id = "pl-retour-essai"; a.href = location.pathname; a.textContent = "← Retour à l'essai"; document.body.append(a); };

  if(vue.get("vue") === "eleve"){
    // Une nouvelle partie à chaque ouverture : on garde le personnage et ses accessoires.
    Object.assign(S, { franchi: 0, arrivee: 0, eq: 0, enMo: 0, terr: null, finM: 0, chat: [], bonnes: 0, x: 0, pr: 0, dbl: 0, v: [], ib: 0, iles: {}, im: {}, evts: [] });
    S.partie++; S.n = 0; S.mk = 0; S.m = 0; S.jeu = vue.get("jeu") ? jeuNeuf(16, vue.get("jeu")) : null; S.idee = ""; S.g = 0; S.envois = 0; S.recus = []; S.tresor = null; S.justes = 0; S.essais = 0; S.autres.forEach(a => { a.g = 0; });
    S.debut = Date.now(); S.chutA = 0; S.clan = -1; S.ve = -1; S.dc = null; S.dcw = {}; if(vue.get("dc")) lanceDc("🐼"); if(vue.has("porte")){ S.clan = 1; S.ve = 2; S.debut = Date.now() - clanMs() - 1000; S.bonnes = 20; S.x = 0; S.enOk = false; S.eq = 0; } ecris(S);
    Plateau.eleve({ pl: { id: "essai-" + S.partie }, cours: "essai", appel }); retour();
  } else if(vue.get("vue") === "tableau"){
    Plateau.tableau({ classes: ["Essai"], serveur: appel, erreur: e => console.error(e) }); retour();
  }
  window.PlateauEssai = { etat, serveur };
})();
