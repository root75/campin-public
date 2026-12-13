/* L'essai du plateau de la classe (Vincent, 13/12/2026 : « j'aimerais déjà bien tester le plateau rapidement »).
   Un faux serveur dans le navigateur, qui répond comme Code.gs (plEtat_, plateauReponse, plateauClasse) : mêmes règles
   (une bonne réponse = une case, un seul essai, portes ouvertes par les clés de la classe), onze camarades imaginaires.
   Les défis d'ici ne sont que pour l'essai : ceux de la classe sont dans la feuille du professeur, jamais sur le site. */
(function(){
  const CLE = "plateau-essai", CASES = 30, PORTES = [{ c: 10, cles: 7 }, { c: 20, cles: 15 }], DEFIS_PARTIE = 3;
  const PERSOS = ["🦊","🐼","🦉","🐙","🦖","🐝","🐢","🦄","🐧","🦁","🐸","🦋","🐬","🦔","🦜","🐞","🦀","🦩","🐳","🦥","🦦","🐨","🐯","🐺"];
  const PRENOMS = ["Léa","Noah","Sami","Inès","Tom","Lina","Hugo","Maya","Adam","Zoé","Nina"];
  const DEFIS = [
    ["Énigme", "Je suis jaune le jour et je disparais la nuit, tout en haut du ciel. Qui suis-je ?", ["soleil", "le soleil"]],
    ["Suite", "Quel nombre vient ensuite ? 10, 20, 30, 40, …", ["50"]],
    ["Calcul malin", "Combien font 7 + 7 + 7 ?", ["21"]],
    ["Culture", "Combien de jours y a-t-il dans une semaine ?", ["7", "sept"]],
    ["Mots", "Remets les lettres en ordre pour trouver un fruit : M O M E P", ["pomme"]],
    ["Énigme", "J'ai quatre pieds et un dossier, mais je ne marche pas. Qui suis-je ?", ["chaise", "une chaise"]],
    ["Suite", "Quelle lettre vient ensuite ? A, B, C, D, …", ["e"]],
    ["Calcul malin", "Combien de doigts ont deux mains ?", ["10", "dix"]],
    ["Culture", "De quelle couleur est l'herbe ?", ["vert", "verte"]]
  ];
  const norm = s => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]/g, "");
  const lis = () => { try { return JSON.parse(localStorage.getItem(CLE) || "null"); } catch(e){ return null; } };
  const ecris = s => { try { localStorage.setItem(CLE, JSON.stringify(s)); } catch(e){} };
  const neuf = () => ({ perso: "", bonnes: 0, n: 0, g: 0, partie: 0, tour: 0,
    autres: PRENOMS.map((prenom, k) => ({ prenom, p: PERSOS[k + 1], b: [8, 7, 6, 7, 5, 6, 8, 4, 7, 9, 6][k], g: 0 })) });
  const vue = new URLSearchParams(location.search);
  if(vue.has("zero")){ try { localStorage.removeItem(CLE); } catch(e){} history.replaceState(null, "", location.pathname); }
  let S = lis() || neuf();

  function portes(){
    const tous = S.autres.map(a => a.b).concat(S.perso ? [S.bonnes] : []), cles = tous.reduce((a, x) => a + x, 0);
    for(const p of PORTES){ const besoin = p.cles * tous.length; if(cles < besoin) return { cles, limite: p.c, porte: { c: p.c, besoin } }; }
    return { cles, limite: CASES, porte: null };
  }
  const place = (b, P) => Math.min(b, P.limite, CASES);
  const defi = k => DEFIS[((Math.max(1, S.partie) - 1) * DEFIS_PARTIE + k - 1) % DEFIS.length];
  function etat(){
    const P = portes();
    return { id: "essai-" + S.partie, perso: S.perso, persos: PERSOS, pris: S.autres.map(a => a.p), cases: CASES, portes: PORTES.map(p => p.c),
      case: place(S.bonnes, P), bonnes: S.bonnes, cles: P.cles, porte: P.porte, carte: S.partie % 4 === 1 ? "voisin" : "normal", double: false,
      pions: S.autres.map(a => ({ p: a.p, c: place(a.b, P) })).concat(S.perso ? [{ p: S.perso, c: place(S.bonnes, P) }] : []),
      reste: DEFIS_PARTIE - S.n, defi: S.perso && S.n < DEFIS_PARTIE ? { k: S.n + 1, total: DEFIS_PARTIE, genre: defi(S.n + 1)[0], q: defi(S.n + 1)[1] } : null };
  }
  // À chaque défi joué, quelques camarades trouvent aussi : la classe avance pendant que tu joues.
  function camarades(){ S.autres.forEach((a, k) => { if((k + S.tour) % 4 === 0){ a.b++; a.g++; } }); S.tour++; }
  const serveur = {
    plateauMoi: () => etat(),
    plateauPerso: (c, p) => { if(S.autres.some(a => a.p === p)) throw new Error("Ce personnage vient d'être pris. Choisis-en un autre."); S.perso = p; ecris(S); return etat(); },
    plateauReponse: (c, id, k, rep) => {
      if(k !== S.n + 1 || S.n >= DEFIS_PARTIE) return { deja: true, etat: etat() };
      const d = defi(k), juste = d[2].indexOf(norm(rep)) >= 0, avant = place(S.bonnes, portes());
      S.n++; if(juste){ S.bonnes++; S.g++; } camarades(); ecris(S);
      const e = etat(); return { juste, attendu: juste ? "" : d[2][0], avance: e.case - avant, etat: e };
    },
    plateauClasse: () => { const P = portes();
      return { id: "essai-" + S.partie, cases: CASES, portes: PORTES.map(p => p.c), cles: P.cles, porte: P.porte, joueurs: S.autres.length + (S.perso ? 1 : 0),
        presents: S.autres.length + (S.perso ? 1 : 0), carte: "tire", tire: "Léa",
        pions: S.autres.map(a => ({ p: a.p, c: place(a.b, P) })).concat(S.perso ? [{ p: S.perso, c: place(S.bonnes, P) }] : []),
        fil: S.autres.filter(a => a.g > 0).map((a, k) => ({ prenom: a.prenom, n: a.g, t: k })).concat(S.g ? [{ prenom: "Toi", n: S.g, t: 99 }] : []).reverse() }; },
    arreterPlateau: () => true
  };
  const appel = (fn, ...a) => new Promise((oui, non) => setTimeout(() => { try { oui(serveur[fn](...a)); } catch(e){ non(e); } }, 150));
  const retour = () => { const a = document.createElement("a"); a.id = "pl-retour-essai"; a.href = location.pathname; a.textContent = "← Retour à l'essai"; document.body.append(a); };

  if(vue.get("vue") === "eleve"){
    // Une nouvelle partie à chaque ouverture : trois défis à nouveau, comme à la séance suivante.
    S.partie++; S.n = 0; S.g = 0; S.autres.forEach(a => { a.g = 0; }); ecris(S);
    Plateau.eleve({ pl: { id: "essai-" + S.partie }, cours: "essai", appel }); retour();
  } else if(vue.get("vue") === "tableau"){
    Plateau.tableau({ classes: ["Essai"], serveur: appel, erreur: e => console.error(e) }); retour();
  }
  window.PlateauEssai = { etat, serveur };
})();
