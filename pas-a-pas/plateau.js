/* Le plateau de la classe (Vincent, 13/12/2026 : « une espèce de jeu de l'oie qui les motive à avancer en collectif,
   comme le mot croisé ensemble », « chacun son pion, son personnage », « des jeux que l'on fait ensemble », pas liés à
   la matière). Les règles et les défis sont au serveur (Code.gs, « Le plateau de la classe ») ; ici, le dessin.
   - Plateau.eleve({ pl, cours }) : sur le poste, par-dessus la fiche (pas-a-pas/sequence-eleve.js, m.pl). L'élève
     choisit son personnage, puis joue ses défis : un seul essai par défi, une bonne réponse = une case.
   - Plateau.tableau({ classes, serveur, erreur }) : au tableau du professeur, le plateau de la classe relu toutes les
     6 s. Les personnages sans les noms ; « Prénom a trouvé » pour les réussites.
   Les portes gardent le groupe ensemble : elles s'ouvrent avec les bonnes réponses de toute la classe (les clés).
   Les surprises (Vincent, 13/12/2026 : « un maximum d'effets, de surprises ; quelque chose qui se découvre, qui
   apparaît ») : le plateau est caché au départ et se découvre case par case, là où la classe est arrivée ; des cases
   cadeau s'ouvrent quand on y arrive ; les confettis d'une bonne réponse, la porte qui s'ouvre en grand, le
   personnage qui gagne une étoile puis une couronne après chaque porte. Rien de tout cela ne change les points ni ne
   fait attendre : ce n'est que du dessin, décidé d'après les cases que le serveur donne.
   Les cases spéciales, elles (fusée, trou, dé de la chance, étoile, prison), sont jouées par le serveur. */
(function(){
  const LECTURE = 6000, COLONNES = 8, COLONNES_LONG = 10;   // 60 cases (Vincent, 15/12/2026) : 10 par rangée
  const COULEURS = { "Énigme": "#7b4fc4", "Suite": "#1f6fb5", "Calcul malin": "#c9661a", "Culture": "#2e7d3a", "Mots": "#c2337a",
    "Maths": "#b5452b", "Géo": "#14806f", "Histoire": "#8a5a1c", "Français": "#3b4fb0", "Messagerie": "#0f6c8c", "Sport": "#1d7f3f", "Cours du jour": "#0b6e99", "Réseaux sociaux": "#b0357f" };
  // « Combien tu mises ? » (Vincent, 14/12/2026, à notre façon) : la mise se choisit avant de voir la question.
  const MISES = [{ t: "🙂 Facile", b: "" }, { t: "😎 Moyen", b: "+1 case" }, { t: "🔥 Corsé", b: "+2 cases" }];
  const el = (tag, cls, t) => { const n = document.createElement(tag); if(cls) n.className = cls; if(t != null) n.textContent = t; return n; };
  /* L'île du clan (Vincent, 16/12/2026, carte « le plateau remplit l'île ») : chaque bonne réponse donne des blocs ; l'élève
     les pose sur l'île de son clan (🏝️ dans la bande du clan) ; au bilan, un écran montre les îles. Le dessin est dans
     jeux/iles/iles.js (window.Iles), chargé seulement quand il sert, à côté de ce fichier. */
  const ICI = (document.currentScript && document.currentScript.src) || "https://root75.github.io/campin-public/pas-a-pas/plateau.js";
  /* Les défis à images (Vincent, 21/12/2026) : le serveur donne une clé, le site dessine. « drapeau:<id> » = l'image du jeu
     des drapeaux (Wikimedia Commons, licences dans jeux/drapeaux/pays.json) ; le reste est dessiné ici, en SVG, rien de recopié. */
  function figure(cle){
    cle = String(cle || ""); if(!cle) return null;
    const p = cle.split(":"), t = p[0], n = p.slice(1).map(x => +x || 0), boite = el("div", "pl-fig");
    if(t === "drapeau"){
      const id = p[1].replace(/[^a-z0-9-]/g, ""), im = el("img"); im.alt = "Un drapeau"; im.loading = "eager";
      im.src = new URL("../jeux/drapeaux/img/" + id + ".png", ICI).href; boite.classList.add("pl-fig-drapeau"); boite.append(im); return boite;
    }
    const T = "#26344a", F = "#ffd166", G = "#7d8a9c", s = [];
    const r1 = x => Math.round(x * 10) / 10, pt = (cx, cy, r, a) => [r1(cx + r * Math.cos(a)), r1(cy + r * Math.sin(a))];
    const grille = (x0, y0, w, h, c) => { for(let i = 0; i <= w; i++) s.push(`<line x1="${x0 + i * c}" y1="${y0}" x2="${x0 + i * c}" y2="${y0 + h * c}" stroke="${G}" stroke-width="1.2" stroke-opacity=".7"/>`);
      for(let j = 0; j <= h; j++) s.push(`<line x1="${x0}" y1="${y0 + j * c}" x2="${x0 + w * c}" y2="${y0 + j * c}" stroke="${G}" stroke-width="1.2" stroke-opacity=".7"/>`); };
    let vb = "0 0 200 160";
    if(t === "poly"){
      const k = Math.max(3, Math.min(12, n[0])), pts = [];
      for(let i = 0; i < k; i++) pts.push(pt(100, 82, 66, -Math.PI / 2 + (k % 2 ? 0 : Math.PI / k) + i * 2 * Math.PI / k).join(","));
      s.push(`<polygon points="${pts.join(" ")}" fill="${F}" stroke="${T}" stroke-width="4" stroke-linejoin="round"/>`);
    } else if(t === "horloge"){
      const h = n[0] % 12, m = n[1] % 60; vb = "0 0 200 200";
      s.push(`<circle cx="100" cy="100" r="88" fill="#fff" stroke="${T}" stroke-width="5"/>`);
      for(let i = 0; i < 60; i++){ const a = i * Math.PI / 30, l = i % 5 ? 4 : 10, [x1, y1] = pt(100, 100, 84, a), [x2, y2] = pt(100, 100, 84 - l, a);
        s.push(`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${T}" stroke-width="${i % 5 ? 1.5 : 3}"/>`); }
      for(let i = 1; i <= 12; i++){ const [x, y] = pt(100, 106, 62, -Math.PI / 2 + i * Math.PI / 6); s.push(`<text x="${x}" y="${y}" font-size="17" font-weight="700" text-anchor="middle" fill="${T}">${i}</text>`); }
      const ah = -Math.PI / 2 + (h + m / 60) * Math.PI / 6, am = -Math.PI / 2 + m * Math.PI / 30, [hx, hy] = pt(100, 100, 44, ah), [mx, my] = pt(100, 100, 70, am);
      s.push(`<line x1="100" y1="100" x2="${hx}" y2="${hy}" stroke="${T}" stroke-width="8" stroke-linecap="round"/>`,
        `<line x1="100" y1="100" x2="${mx}" y2="${my}" stroke="#c0392b" stroke-width="4" stroke-linecap="round"/>`, `<circle cx="100" cy="100" r="6" fill="${T}"/>`);
    } else if(t === "frac"){
      const a = n[0], b = Math.max(1, Math.min(16, n[1])); vb = "0 0 200 200";
      for(let i = 0; i < b; i++){ const [x1, y1] = pt(100, 100, 85, -Math.PI / 2 + i * 2 * Math.PI / b), [x2, y2] = pt(100, 100, 85, -Math.PI / 2 + (i + 1) * 2 * Math.PI / b);
        s.push(b === 1 ? `<circle cx="100" cy="100" r="85" fill="${i < a ? F : "#fff"}" stroke="${T}" stroke-width="3"/>`
          : `<path d="M100 100L${x1} ${y1}A85 85 0 0 1 ${x2} ${y2}Z" fill="${i < a ? F : "#fff"}" stroke="${T}" stroke-width="3" stroke-linejoin="round"/>`); }
    } else if(t === "rect" || t === "tri" || t === "L"){
      const w = Math.min(10, n[0]), h = Math.min(8, n[1]), c = Math.min(34, Math.floor(180 / Math.max(w, h + 1))), x0 = 10, y0 = 10;
      vb = `0 0 ${w * c + 20} ${h * c + 20}`;
      if(t === "rect") s.push(`<rect x="${x0}" y="${y0}" width="${w * c}" height="${h * c}" fill="${F}" fill-opacity=".55" stroke="${T}" stroke-width="4"/>`);
      else if(t === "tri") s.push(`<polygon points="${x0},${y0 + h * c} ${x0 + w * c},${y0 + h * c} ${x0 + Math.round(w / 3) * c},${y0}" fill="${F}" fill-opacity=".55" stroke="${T}" stroke-width="4" stroke-linejoin="round"/>`);
      else { const cw = Math.min(w, n[2]), ch = Math.min(h, n[3]);   // un L : le rectangle w×h moins le coin haut droit cw×ch
        s.push(`<polygon points="${x0},${y0} ${x0 + (w - cw) * c},${y0} ${x0 + (w - cw) * c},${y0 + ch * c} ${x0 + w * c},${y0 + ch * c} ${x0 + w * c},${y0 + h * c} ${x0},${y0 + h * c}" fill="${F}" fill-opacity=".55" stroke="${T}" stroke-width="4" stroke-linejoin="round"/>`); }
      grille(x0, y0, w, h, c);   // les carreaux par-dessus, pour les compter
    } else if(t === "angle"){
      const d = Math.max(5, Math.min(175, n[0])), a = -d * Math.PI / 180, [x, y] = pt(70, 130, 110, a), [ax, ay] = pt(70, 130, 34, a);
      vb = "0 0 200 150";
      s.push(`<line x1="70" y1="130" x2="190" y2="130" stroke="${T}" stroke-width="5" stroke-linecap="round"/>`, `<line x1="70" y1="130" x2="${x}" y2="${y}" stroke="${T}" stroke-width="5" stroke-linecap="round"/>`,
        d === 90 ? `<path d="M70 108H92V130" fill="none" stroke="#c0392b" stroke-width="3"/>` : `<path d="M104 130A34 34 0 0 0 ${ax} ${ay}" fill="none" stroke="#c0392b" stroke-width="3"/>`);
      if(x < 0) vb = `${Math.floor(x) - 6} 0 ${200 - Math.floor(x) + 6} 150`;
    } else if(t === "angles"){
      const A = n[0] * Math.PI / 180, B = n[1] * Math.PI / 180, L = 170, xa = 15, ya = 140;   // le troisième sommet par les deux angles de la base
      const hgt = L * Math.tan(A) * Math.tan(B) / (Math.tan(A) + Math.tan(B)), xc = r1(xa + hgt / Math.tan(A)), yc = r1(ya - hgt);
      vb = `0 ${Math.min(0, Math.floor(yc) - 25)} 200 ${165 - Math.min(0, Math.floor(yc) - 25)}`;
      s.push(`<polygon points="${xa},${ya} ${xa + L},${ya} ${xc},${yc}" fill="${F}" fill-opacity=".55" stroke="${T}" stroke-width="4" stroke-linejoin="round"/>`,
        `<text x="${xa + 30}" y="${ya - 8}" font-size="15" font-weight="700" fill="${T}">${n[0]}°</text>`,
        `<text x="${xa + L - 30}" y="${ya - 8}" font-size="15" font-weight="700" text-anchor="end" fill="${T}">${n[1]}°</text>`,
        `<text x="${xc}" y="${yc + 30}" font-size="20" font-weight="800" text-anchor="middle" fill="#c0392b">?</text>`);
    } else if(t === "pyth"){
      const a = n[0], b = n[1], c = Math.floor(120 / Math.max(a, b)), xa = 62, ya = 140, xb = xa + b * c, yc = ya - a * c;
      vb = "0 0 200 160";
      s.push(`<polygon points="${xa},${ya} ${xb},${ya} ${xa},${yc}" fill="${F}" fill-opacity=".55" stroke="${T}" stroke-width="4" stroke-linejoin="round"/>`,
        `<path d="M${xa} ${ya - 16}H${xa + 16}V${ya}" fill="none" stroke="${T}" stroke-width="2"/>`,
        `<text x="${xa - 8}" y="${(ya + yc) / 2 + 5}" font-size="16" font-weight="700" text-anchor="end" fill="${T}">${a} cm</text>`,
        `<text x="${(xa + xb) / 2}" y="${ya + 18}" font-size="16" font-weight="700" text-anchor="middle" fill="${T}">${b} cm</text>`,
        `<text x="${(xb + xa) / 2 + 14}" y="${(ya + yc) / 2 - 4}" font-size="20" font-weight="800" fill="#c0392b">?</text>`);
    } else return null;
    boite.innerHTML = `<svg viewBox="${vb}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Une figure">${s.join("")}</svg>`;
    return boite;
  }
  let ilesCharge = null;
  const chargeIles = () => ilesCharge || (ilesCharge = window.Iles && window.Iles.editeur ? Promise.resolve() : new Promise((oui, non) => {
    const x = document.createElement("script"); x.src = ICI.replace(/pas-a-pas\/plateau\.js.*$/, "jeux/iles/iles.js?v=leger-20261223"); x.onload = oui; x.onerror = () => { ilesCharge = null; non(); }; document.head.append(x); }));
  // Le paysage caché sous chaque case (0 à 30) : il apparaît quand un personnage de la classe y arrive.
  // Le plateau change chaque semaine (Vincent, 14/12/2026 : « un plateau qui évolue avec les semaines ») : un monde par
  // semaine, tiré du numéro de la semaine. Que du dessin : les règles, les cases spéciales et les portes ne bougent pas.
  const MONDES = [
    { nom: "🌳 La campagne", d: "🏡 🌱 🌼 🍄 🌳 🦆 🌉 🏕️ 🌲 ⛰️ 🚪 🌵 🐫 🏜️ 🌴 🏝️ 🐚 ⛵ 🌊 🐠 🚪 ❄️ ⛄ 🏔️ 🌋 🚀 🪐 🌙 ⭐ 🌈 🏰" },
    { nom: "❄️ Le grand Nord", d: "🏠 ❄️ ⛄ 🎿 🌲 🦌 🐧 🏂 🏔️ 🛷 🚪 🧣 🧤 ☃️ 🎄 🦊 🐻 🌨️ 🍫 🔥 🚪 🐺 ⛸️ 🦉 🌙 ⭐ 🎁 🔔 🕯️ 🌟 🏰" },
    { nom: "🌊 L'océan", d: "🏖️ 🐚 🦀 🌊 🐠 🐟 🐡 🐙 ⚓ 🐬 🚪 🐳 🦈 🏝️ ⛵ 🐢 🌅 🦑 🐋 🧭 🚪 🗺️ 💰 🌴 🦞 🐧 🚢 🗿 🌋 🌈 🏰" },
    { nom: "🚀 L'espace", d: "🌍 🚀 🛰️ 🌙 ⭐ 🌟 ☄️ 🪐 👽 🛸 🚪 🌌 🔭 🌑 🌒 🌓 🌔 🌕 💫 ✨ 🚪 🌠 👾 🤖 🌞 🪐 🌎 🌏 🛰️ 🌈 🏰" },
    { nom: "🌴 La jungle", d: "🛖 🌴 🐒 🦜 🐍 🌺 🍌 🐘 🦎 🌿 🚪 🐊 🦋 🐆 🍍 🥥 🦍 🌋 🐸 🦚 🚪 🐅 🦓 🦒 🏞️ 🗿 🛶 🌳 🐯 🦁 🏰" }];
  const semaine = d => { const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())), j = t.getUTCDay() || 7; t.setUTCDate(t.getUTCDate() + 4 - j);
    return Math.ceil(((t - Date.UTC(t.getUTCFullYear(), 0, 1)) / 864e5 + 1) / 7); };
  // La semaine 51 (celle des fêtes) tombe sur le grand Nord.
  const MONDE = MONDES[semaine(new Date()) % MONDES.length], DECOR = MONDE.d.split(" ");
  // Une étape de l'expédition par manche, partagée par les postes et le tableau.
  const CHAPITRES = [
    { nom: "La crique aux lanternes", icone: "🏝️", ciel: "#87dddf", sol: "#f6d797", decor: "🌴 ⛵ 🐚", but: "Rassemblez vos indices pour ouvrir la première porte.", suite: "Derrière les arbres, quelque chose brille…", surprise: "Des lucioles éclairent le chemin de votre clan." },
    { nom: "La forêt des lucioles", icone: "🌳", ciel: "#182e56", sol: "#447b65", decor: "🌲 🍄 ✨", but: "Éclairez la seconde porte en partageant vos indices.", suite: "Au-dessus des nuages, un refuge vous attend…", surprise: "Votre clan a trouvé le passage vers les étoiles !" },
    { nom: "Le refuge des étoiles", icone: "🌌", ciel: "#30234f", sol: "#8275aa", decor: "🌙 🪐 ⭐", but: "Avancez ensemble et bâtissez votre île avec les blocs gagnés.", suite: "Votre île garde la trace de cette aventure.", surprise: "Bravo à tous les explorateurs du clan !" }
  ];
  function chapitre(e, bilan){
    const n = Math.max(1, Math.min(3, Number(e.manche && e.manche.n) || 1)), c = CHAPITRES[n - 1];
    const carte = el("section", "pl-expedition" + (bilan ? " pl-expedition-bilan" : ""));
    carte.style.setProperty("--exp-ciel", c.ciel); carte.style.setProperty("--exp-sol", c.sol);
    carte.setAttribute("aria-label", "L’aventure de la manche " + n);
    const paysage = el("div", "pl-exp-paysage"); paysage.setAttribute("aria-hidden", "true");
    c.decor.split(" ").forEach((x, i) => { const d = el("span", "pl-exp-objet", x); d.style.setProperty("--exp-i", i); paysage.append(d); });
    if(n > 1) for(let i = 0; i < 7; i++) { const l = el("i", "pl-exp-lueur"); l.style.setProperty("--exp-i", i); paysage.append(l); }
    const texte = el("div", "pl-exp-texte");
    texte.append(el("small", null, "L’expédition · " + n + " / 3"), el("h3", null, c.icone + " " + c.nom), el("p", null, c.but));
    const route = el("div", "pl-exp-route");
    CHAPITRES.forEach((x, i) => { const b = el("span", i < n ? "pl-exp-ouvert" : "pl-exp-secret", i < n ? x.icone : "🔒"); b.title = i < n ? x.nom : "À découvrir"; route.append(b); });
    texte.append(route, el("p", "pl-exp-suite", (bilan ? "✨ " + c.surprise + " " : "") + c.suite));
    if(n < 3){ const secret = el("details", "pl-exp-indice"), som = el("summary", null, "👀 Un aperçu de la suite");
      secret.append(som, el("p", null, n === 1 ? "✨ Trois petites lumières dansent entre les feuilles…" : "⭐ Une constellation dessine le toit d’un refuge…")); texte.append(secret); }
    carte.append(paysage, texte); return carte;
  }
  // Sur le poste, l'expédition tient sur une ligne (Vincent, 16/12/2026 : « le bandeau du haut prend beaucoup de place pour
  // rien » ; 236 px sur un écran de 768). Le grand décor reste pour l'annonce ✨ du changement de manche et le bilan.
  function chapitreLigne(e){
    const n = Math.max(1, Math.min(3, Number(e.manche && e.manche.n) || 1)), c = CHAPITRES[n - 1];
    const l = el("div", "pl-exp-ligne"); l.style.setProperty("--exp-ciel", c.ciel); l.style.setProperty("--exp-sol", c.sol);
    l.setAttribute("aria-label", "L’aventure de la manche " + n);
    l.append(el("b", null, c.icone + " Manche " + n + "/3 · " + c.nom), el("span", "pl-exp-ligne-but", c.but));
    const route = el("span", "pl-exp-ligne-route");
    CHAPITRES.forEach((x, i) => { const b = el("span", i < n ? "pl-exp-ouvert" : "pl-exp-secret", i < n ? x.icone : "🔒"); b.title = i < n ? x.nom : "À découvrir"; route.append(b); });
    l.append(route); return l;
  }
  // Les cases cadeau : une surprise à ouvrir quand on y arrive. Des faits étonnants, rien à savoir ni à retenir.
  const CADEAUX = {
    3: "Une pieuvre a trois cœurs et le sang bleu.",
    6: "Le miel ne se périme jamais : on en a retrouvé de bon à manger dans des tombes vieilles de 3 000 ans.",
    8: "Les loutres de mer (de petits animaux qui flottent sur le dos dans l'océan) se tiennent par la patte pour dormir, pour ne pas dériver.",
    12: "Un éclair est cinq fois plus chaud que la surface du Soleil.",
    14: "Les bananes sont légèrement radioactives. Il en faudrait des millions pour que ça compte.",
    17: "Une journée sur Vénus dure plus longtemps qu'une année sur Vénus.",
    22: "Les manchots offrent parfois un galet à celui ou celle qu'ils aiment.",
    25: "Le cœur d'une baleine bleue est grand comme une petite voiture.",
    28: "Il y a plus d'arbres sur Terre que d'étoiles dans notre galaxie." };
  // Une image pour chaque fait (Vincent, 16/12/2026 : « c'est quoi une loutre de mer ? tu peux ajouter une image ? ») :
  // les émojis Twemoji du quiz (CC BY 4.0, jeux/quiz/img/LICENCE.md), copiés sur le site.
  const CADEAUX_IMG = { 3: "1f419", 6: "1f36f", 8: "1f9a6", 12: "26a1", 14: "1f34c", 17: "1fa90", 22: "1f427", 25: "1f40b", 28: "1f333" };
  /* Les règles du plateau, repliées (Vincent, 15/12/2026 : « un petit truc à déplier qui explique le règlement »). */
  // Défis courts et facultatifs pendant la pause d'aide. Aucun point ni appel au serveur.
  // Une escale par case ordinaire, sans modifier les portes, le dé ou les cadeaux.
  const escales = [
    { i:"🧠", titre:"En solo", dessin:"2 · 4 · 8 · 16 · ?", q:"Chaque nombre double. Quel est le suivant ?",
      choix:["18","24","32"], juste:2, piste:"Additionne 16 et 16.", fin:"16 + 16 donne 32. Imagine la suite." },
    { i:"🤝", titre:"Un coup de pouce", dessin:"🌙 · ☀️ · 🌙 · ☀️ · ?", q:"Un camarade bloque. Quel indice lui laisse encore un choix ?",
      choix:["Regarde les symboles deux par deux.","Clique sur la lune.","Je prends ta souris."], juste:0,
      piste:"Laisse ton camarade faire le dernier pas.", fin:"Propose un indice dans le chat du clan sans donner la solution." },
    { i:"🔍", titre:"Cherche l’erreur", dessin:"3 · 6 · 9 · 13 · 15", q:"On avance de trois en trois. Quel nombre faut-il remplacer ?",
      choix:["6","13","15"], juste:1, piste:"Pars de 9 et ajoute 3.", fin:"Entre 9 et 15, il fallait 12." },
    { i:"⏳", titre:"Mémoire flash", dessin:"🗝️  🍎  🌙  🐬", q:"Quel symbole était juste avant la lune ?",
      choix:["🍎 Pomme","🗝️ Clé","🐬 Dauphin"], juste:0, piste:"Revois la suite, puis retiens les deux symboles du milieu.", fin:"La pomme précédait la lune.", secondes:8 },
    { i:"💬", titre:"Explique au clan", dessin:"🔵 🔵   |   🔵 🔵   |   🔵 🔵", q:"Quelle phrase explique le total à ton clan ?",
      choix:["Il y en a six.","Je vois trois paires, donc 3 × 2.","J’ai deviné."], juste:1, piste:"Explique comment tu as regroupé les points.", fin:"Dans le chat, explique avec tes mots comment compter autrement." },
    { i:"🛠️", titre:"Pilote le robot", q:"Rejoins le drapeau sans traverser le rocher. Utilise les flèches du clavier ou les boutons.", robot:true,
      fin:"Le robot a contourné le rocher. Décris ton trajet à un camarade." },
    { i:"🌟", titre:"Le code du clan", dessin:"🔴  🟡  🔵", q:"Le rouge vient juste avant le bleu. Le jaune est en premier. Quel est le code ?",
      choix:["🔴 🔵 🟡","🟡 🔵 🔴","🟡 🔴 🔵"], juste:2, piste:"Place le jaune à gauche. Dans quel ordre viennent les deux autres ?", fin:"Comparez vos raisonnements dans le chat. Chacun explique un indice." }
  ];
  const casesEscales = total => total > 30 ? [2,7,13,19,29,37,49] : [2,5,9,13,16,21,26];

  // plateauClasseCalc_ donne un élément de fil par joueur ayant réussi, même en cas de prénoms identiques.
  // Utiliser le fil entier, avant de le raccourcir pour le bandeau. Le dénominateur suit les arrivées.
  function capClasse(e){
    const n = Number(e.presents);
    if(!Number.isInteger(n) || n < 2 || !Array.isArray(e.fil)) return null;
    const faits = e.fil.filter(f => f.n > 0).length;
    if(faits > n) return null;
    const but = Math.ceil(4 * n / 5), gagne = faits >= but;
    const z = el("div", "pl-cap" + (gagne ? " pl-cap-ok" : ""));
    const ligne = el("div"), barre = el("progress");
    ligne.append(el("strong", null, gagne ? "🏆 Victoire collective !" : "🌟 Cap des 80 %"), el("b", null, faits + " / " + n));
    barre.max = n; barre.value = faits;
    barre.setAttribute("aria-label", "Joueurs ayant réussi au moins un défi de la partie");
    z.append(ligne, barre, el("span", null, "Au moins un défi réussi par joueur · objectif " + but + " sur " + n));
    return z;
  }

  function carnetEscales(total, position){
    const cases = casesEscales(total), finies = new Set();
    const boite = el("details","pl-escales"), titre = el("summary"), nav = el("div","pl-esc-nav"), jeu = el("div","pl-esc-jeu");
    const bilan = () => { titre.textContent = "🧭 Les 7 escales · " + finies.size + " / 7"; };
    bilan();
    boite.append(titre, el("p","pl-petit","Après l’entraide, choisis une case. Ces essais ne rapportent aucun point."), nav, jeu);
    let minuterie;
    const bouton = (texte, f) => {
      const b = el("button","pl-b pl-vide",texte); b.type = "button"; b.addEventListener("click", f); return b;
    };
    cases.forEach((c,k) => {
      const m = escales[k], b = bouton(m.i + " " + c, () => montre(k));
      b.title = "Case " + c + " · " + m.titre; b.setAttribute("aria-label", b.title); nav.append(b);
    });
    function montre(k){
      clearInterval(minuterie);
      const m = escales[k];
      [...nav.children].forEach((b,j) => b.setAttribute("aria-pressed", String(j === k)));
      const scene = el("div","pl-esc-scene",m.dessin), question = el("p", null, m.q);
      const outils = el("div","pl-esc-outils"), retour = el("div","pl-esc-retour");
      retour.setAttribute("role","status");
      jeu.replaceChildren(el("strong",null, m.i + " " + m.titre), scene, question, outils, retour);
      function reussi(){
        finies.add(k); bilan();
        nav.children[k].classList.add("pl-esc-ok");
        nav.children[k].setAttribute("aria-label", nav.children[k].title + " · réussie");
        retour.textContent = "✓ " + m.fin;
        const prochain = cases.findIndex((c,j) => !finies.has(j));
        const suite = prochain < 0 ? bouton("Retour à l’entraide", () => { boite.open = false; titre.focus(); }) :
          bouton("Prochaine escale", () => { montre(prochain); nav.children[prochain].focus(); });
        outils.replaceChildren(suite); suite.focus({preventScroll:true});
      }
      if(m.robot){
        const noms = ["Haut","Droite","Bas","Gauche"], touches = ["ArrowUp","ArrowRight","ArrowDown","ArrowLeft"];
        let x = 0, y = 2;
        scene.classList.add("pl-esc-carte");
        const trace = () => {
          scene.replaceChildren();
          for(let i=0;i<9;i++) scene.append(el("span",null,i===y*3+x ? "🤖" : i===4 ? "🪨" : i===2 ? "🏁" : "·"));
          scene.setAttribute("aria-label","Robot ligne " + (y+1) + ", colonne " + (x+1) + ". Rocher au centre. But en haut à droite.");
        };
        scene.setAttribute("role","img"); trace();
        const avance = d => {
          const a = x + [0,1,0,-1][d], b = y + [-1,0,1,0][d];
          if(a<0 || a>2 || b<0 || b>2 || (a===1 && b===1)){
            retour.textContent = a===1 && b===1 ? "Rocher ! Contourne-le." : "Bord de la carte. Change de direction."; return;
          }
          x=a; y=b; trace();
          retour.textContent = "Ligne " + (y+1) + ", colonne " + (x+1);
          if(x===2 && y===0){ outils.onkeydown = null; reussi(); }
        };
        noms.forEach((nom,d) => {
          const b = bouton(["↑","→","↓","←"][d], () => avance(d));
          b.setAttribute("aria-label",nom); outils.append(b);
        });
        outils.onkeydown = ev => {
          const d = touches.indexOf(ev.key);
          if(d >= 0){ ev.preventDefault(); ev.stopPropagation(); avance(d); }
        };
        return;
      }
      const choix = () => {
        question.textContent = m.q;
        outils.replaceChildren();
        m.choix.forEach((texte,j) => outils.append(bouton(texte, () => {
          if(j===m.juste){ scene.textContent=m.dessin; reussi(); }
          else retour.textContent = m.piste;
        })));
        if(m.secondes) outils.append(bouton("Revoir la suite", () => montre(k)));
      };
      if(!m.secondes) return choix();
      question.textContent = "Observe la suite. Choisis quand la cacher.";
      outils.append(bouton("8 secondes", () => {
        const fin = Date.now() + m.secondes*1000;
        outils.replaceChildren();
        const tic = () => {
          if(!boite.isConnected || !boite.open){ clearInterval(minuterie); montre(k); return; }
          const reste = Math.ceil((fin-Date.now())/1000);
          if(reste>0){ question.textContent = "Mémorise · " + reste + " s"; return; }
          clearInterval(minuterie); scene.textContent = "·  ·  ·  ·"; choix();
        };
        minuterie = setInterval(tic,250); tic();
      }), bouton("Cacher sans chrono", () => { scene.textContent="·  ·  ·  ·"; choix(); }));
    }
    montre(Math.max(0, cases.filter(c => c <= position).length - 1));
    return boite;
  }

  function regles(etat){
    const d = el("details", "pl-carte pl-regles"); d.open = !!(etat && etat.regles); d.addEventListener("toggle", () => { if(etat) etat.regles = d.open; });
    const l = el("ul");
    ["🤫 Ton clan se parle dans le chat, pas à voix haute.",
     "🎯 Réponds à un défi : bonne réponse = un lancer de dé pour avancer. Choisis ta mise : plus c'est corsé, plus tu avances.",
     "🌟 Victoire collective quand 80 % des joueurs présents ont réussi au moins un défi de la partie.",
     "🧭 Pendant la pause d’aide, aide ton clan puis explore les cases à bord vert. Ces escales sont facultatives et sans point.",
     "🌄 Les petits dessins des cases : le paysage du monde de la semaine. Ils ne changent rien au jeu ; ❔ = case pas encore découverte.",
     "🔑 Chaque camarade arrivé à la porte apporte sa clé et son indice 🧩. Toutes les clés : trouvez le mot de passe ensemble. Quand tous les clans sont passés, bilan tous ensemble.",
     "🎁 Cadeau : un fait étonnant à ouvrir. 🏰 Arrivée : le bout du plateau.",
     "🚀 Fusée +2 · 🕳️ Trou −2 · 🎲 Dé de la chance +1 à +3 · ✨ Étoile : prochaine bonne réponse double · ⛓️ Prison : la prochaine bonne réponse libère.",
     "🕹️ Mini-jeu : réussi, une case de plus. ⚔️ Défi de clan : la même question pour tous ; le clan qui répond le mieux avance.",
     "🛡️ Protecteur · 🔍 Éclaireur · 💪 Encourageur · 🧭 Capitaine : ton rôle change à chaque manche.",
     "⭐ a passé une porte · 👑 en a passé deux · 🙋 demande de l'aide · 🎒 ton sac : choisis l'accessoire de ton personnage."
    ].forEach(t => l.append(el("li", null, t)));
    d.append(el("summary", null, "📖 Les règles du plateau"), l);
    return d;
  }
  // La légende en survol (Vincent, 15/12/2026 : « c'est quoi les petits symboles ? »).
  const LEGENDE = { fusee: "🚀 Fusée : 2 cases de plus", trou: "🕳️ Trou : 2 cases en arrière", de: "🎲 Dé de la chance : 1 à 3 cases de plus",
    etoile: "✨ Étoile : ta prochaine bonne réponse compte double", prison: "⛓️ Prison : ta prochaine bonne réponse te libère, sans avancer",
    jeu: "🕹️ Mini-jeu à débloquer : réussi, une case de plus", enquete: "🔎 Enquête : cherche la réponse sur une page, juste = 3 cases de plus", clan: "⚔️ Défi de clan : la même question pour toute la classe" };
  // Sur le plateau de 60 cases, les mêmes cadeaux et le même paysage, étalés sur deux fois plus de cases.
  const CADEAUX_LONG = {}; [3, 9, 15, 27, 33, 39, 45, 51, 57].forEach((c, i) => { CADEAUX_LONG[c] = Object.values(CADEAUX)[i]; });
  const cadeau = (i, total) => (Number(total) > 30 ? CADEAUX_LONG : CADEAUX)[i];
  const decor = (i, total) => { if(!(Number(total) > 30)) return DECOR[i]; if(i >= total) return DECOR[DECOR.length - 1];
    const d = DECOR[Math.floor(i / 2)]; return d === "🚪" ? DECOR[Math.floor(i / 2) - 1] : d; };
  // Les cases spéciales (Vincent, 13/12/2026 : « très ludique : des cases prison, plein de choses »). C'est le serveur
  // qui les place (e.speciales) et qui les joue ; ici, leur dessin et ce qu'on en dit, à l'élève puis à la classe.
  const SPECIALES = {
    fusee: { i: "🚀", moi: () => "🚀 Une fusée ! Tu avances de 2 cases de plus.", tous: "décolle en fusée !" },
    trou: { i: "🕳️", moi: () => "🕳️ Oups, un trou ! Tu recules de 2 cases.", tous: "tombe dans un trou…" },
    de: { i: "🎲", moi: n => "🎲 Le dé de la chance fait " + n + " : tu avances de " + n + " case" + (n > 1 ? "s" : "") + " de plus.", tous: "lance le dé de la chance !" },
    etoile: { i: "✨", moi: () => "✨ Case étoile : ta prochaine bonne réponse comptera double.", tous: "gagne une étoile double !" },
    prison: { i: "⛓️", moi: () => "⛓️ Case prison ! Ta prochaine bonne réponse te libère, sans te faire avancer.", tous: "est en prison !" },
    libre: { i: "🔓", moi: () => "🔓 Libéré de prison ! Ta bonne réponse compte quand même pour ton clan.", tous: "sort de prison !" },
    jeu: { i: "🕹️", moi: () => "🕹️ Mini-jeu débloqué ! Joue-le quand tu veux : réussi, tu avances d'une case.", tous: "débloque un mini-jeu !" },
    jeuok: { i: "🏆", moi: () => "🏆 Mini-jeu réussi : une case de plus !", tous: "réussit son mini-jeu !" },
    enquete: { i: "🔎", moi: () => "🔎 Case enquête ! Une page s'ouvre : trouve la réponse en 5 minutes. Juste, tu avances de 3 cases.", tous: "part en enquête !" },
    enqok: { i: "🕵️", moi: () => "🕵️ Enquête résolue : 3 cases de plus !", tous: "résout son enquête !" },
    clan: { i: "⚔️", moi: () => "⚔️ Case défi de clan ! Toute la classe reçoit la même question : le clan qui répond le mieux avance d'une case.", tous: "lance un défi de clan !" },
    clanok: { i: "🏅", moi: () => "🏅 Ton clan a gagné le défi : une case de plus !", tous: "avance avec son clan !" } };
  /* Les clans (Vincent, 15/12/2026 : « faire des équipes », « les laisser créer leurs équipes entre eux ») et le défi de
     clan. Le serveur décide de tout (clan du jour, placement automatique après une minute, gagnants) ; ici, le dessin. */
  const nomClan = (e, c) => { const x = ((e.clan || {}).clans || [])[c]; return x ? x.i + " " + x.n : ""; };
  const gagnantsDc = (e, dc) => (dc.gagnants || []).map(c => nomClan(e, c)).filter(String);
  /* ⚔️ L'arène (21/12/2026) : les duels de clans, dits en mots, et leurs résultats. */
  const duelTexte = (e, dc) => { const mien = e.clan ? e.clan.mien : -1, du = (dc.duels || []).find(x => x.indexOf(mien) >= 0);
    if(!du) return "L'arène : " + (dc.duels || []).map(x => x.map(c => nomClan(e, c)).join(" contre ")).join(" · ");
    const adv = du.find(x => x !== mien); return nomClan(e, mien) + " contre " + (adv !== undefined ? nomClan(e, adv) : "l'arène"); };
  const arenesRes = (e, dc) => (dc.res || []).map(x => el("p", "pl-ar-res", x.c.map(c => (c === x.g ? "🏆 " : "") + nomClan(e, c)).join(" ⚔️ ")));
  /* Les costumes du personnage : des couleurs et des effets dessinés par nous, autour de l'émoji. */
  const SKINS = { or: { n: "Doré" }, feu: { n: "Flammes" }, glace: { n: "Glace" }, arc: { n: "Arc-en-ciel" }, nuit: { n: "Nuit étoilée" },
    foret: { n: "Forêt" }, pixel: { n: "Pixel" }, neon: { n: "Néon" }, lave: { n: "Lave" }, bulle: { n: "Bulle" } };
  /** Le drapeau d'un clan : sa couleur et son emblème (voté par ses membres). */
  /* Crée ton perso (Vincent, 15/12/2026 : « mettre des petits cheveux, la couleur des cheveux, les habits, les vêtements ») :
     un personnage dessiné par nous, en couches, d'après huit chiffres (peau, coiffure, couleur des cheveux, yeux, haut,
     couleur du haut, accessoire, bouche). Le serveur ne garde que les chiffres ; sans perso créé, l'émoji reste. */
  const AV = {
    peau: ["#f9dcc4", "#f1c27d", "#e0ac69", "#c68642", "#8d5524", "#5c3a21"],
    chev: ["#1d1a19", "#4a2c1a", "#7b4a26", "#e3b74c", "#c4552b", "#3b6fd6", "#e06aa8", "#3fae6a", "#f2f2f2", "#9b59b6"],
    haut: ["#e74c3c", "#3b82f6", "#22a35a", "#f5b400", "#8e44ad", "#ff7a1a", "#1f2a33", "#eeeeee", "#14b8a6", "#ec4899"],
    n: [6, 10, 10, 5, 5, 10, 8, 5]   // le nombre de choix de chaque couche
  };
  /* Le personnage dessiné pixel par pixel (Vincent, 16/12/2026 : « reprendre un peu l'éditeur de Scratch, ils dessinent leur
     personnage, ils mettent des costumes ») : 256 pixels, une palette de 32 couleurs, gardés en « px: » + des paires
     (couleur, nombre de pixels à la suite), pour que le serveur ne garde qu'une courte chaîne par élève. */
  const PXPAL = [...AV.peau, ...AV.chev, ...AV.haut, "#ffffff", "#231a2b", "#8a2f3a", "#ff8a9a", "#f5c518", "#7a5230"];
  const PXC = "0123456789abcdefghijklmnopqrstuv";
  function pxIdx(v){   // 256 indices de couleur (-1 : vide), ou null
    const m = /^px:((?:[0-9a-v.][1-9a-z])+)$/.exec(String(v || "")); if(!m || m[1].length > 600) return null;
    const a = [];
    for(let i = 0; i < m[1].length; i += 2){ const c = m[1][i], n = parseInt(m[1][i + 1], 36), k = c === "." ? -1 : PXC.indexOf(c); for(let j = 0; j < n; j++) a.push(k); }
    return a.length === 256 ? a : null;
  }
  function pxCode(a){
    let s = "px:", i = 0;
    while(i < 256){ const k = a[i]; let n = 1; while(i + n < 256 && a[i + n] === k && n < 35) n++; s += (k < 0 ? "." : PXC[k]) + n.toString(36); i += n; }
    return s;
  }
  function pxGrille(v){ const a = pxIdx(v); return Array.from({ length: 16 }, (_, y) => a.slice(y * 16, y * 16 + 16).map(k => k < 0 ? null : PXPAL[k])); }
  function pxProche(hex){
    const n = parseInt(String(hex).slice(1, 7), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255;
    let best = 0, d = 1e9;
    PXPAL.forEach((c, i) => { const m = parseInt(c.slice(1), 16), e = (r - (m >> 16)) ** 2 + (g - ((m >> 8) & 255)) ** 2 + (b - (m & 255)) ** 2; if(e < d){ d = e; best = i; } });
    return best;
  }
  const avOk = v => (/^\d{8}$/.test(String(v || "")) && String(v).split("").every((c, i) => Number(c) < AV.n[i])) || !!pxIdx(v);
// Le personnage en pixel art (Vincent, 16/12/2026 : « en mode pixel art, comme ça ils voient aussi les pixels »).
  // Une grille de 16 × 16, les mêmes huit choix que le dessin : peau, coiffure, couleur des cheveux, yeux, haut, couleur du haut, accessoire, bouche.
    function pixelGrille(v){
    const d = String(v).split("").map(Number), [pe, co, cc, ye, ha, hc, ac, bo] = d;
    const P = AV.peau[pe], C = AV.chev[cc], H = AV.haut[hc];
    const g = Array.from({ length: 16 }, () => Array(16).fill(null));
    const px = (x, y, c) => { if(x >= 0 && x < 16 && y >= 0 && y < 16) g[y][x] = c; };
    const rect = (x0, y0, x1, y1, c) => { for(let y = y0; y <= y1; y++) for(let x = x0; x <= x1; x++) px(x, y, c); };
    const ligne = (y, xs, c) => xs.forEach(x => px(x, y, c));
    const fonce = (hex, k) => { const n = parseInt(hex.slice(1), 16); const f = c => Math.max(0, Math.round(c * k)); return "#" + [n >> 16, (n >> 8) & 255, n & 255].map(f).map(x => x.toString(16).padStart(2, "0")).join(""); };
    const Cs = fonce(C, .75), Hs = fonce(H, .8), Ps = fonce(P, .88);
    // les cheveux derrière (longs, tresses…)
    if(co === 3){ rect(3, 4, 4, 13, C); rect(11, 4, 12, 13, C); }
    if(co === 2){ rect(3, 4, 3, 10, C); rect(12, 4, 12, 10, C); }
    if(co === 5){ rect(12, 5, 13, 11, C); px(13, 12, C); }
    if(co === 7){ rect(1, 7, 2, 9, C); rect(13, 7, 14, 9, C); }
    if(co === 4){ rect(2, 2, 13, 9, C); }
    // le haut
    rect(3, 13, 12, 15, H); rect(2, 14, 13, 15, H); ligne(13, [3, 12], Hs);
    if(ha === 1){ ligne(13, [6, 9], "#ffffff"); rect(6, 14, 6, 15, "#ffffff"); rect(9, 14, 9, 15, "#ffffff"); }
    if(ha === 2){ ligne(13, [6, 9], "#ffffff"); ligne(14, [7, 8], "#ffffff"); px(7, 15, "#ffffff"); }
    if(ha === 3){ ligne(14, [2,3,4,5,6,7,8,9,10,11,12,13], "#ffffffaa"); }
    if(ha === 4){ rect(7, 13, 8, 15, Hs); }
    // le cou et la tête
    rect(7, 12, 8, 12, Ps);
    rect(5, 3, 10, 3, P); rect(4, 4, 11, 10, P); rect(5, 11, 10, 11, P); ligne(11, [5, 10], Ps);
    px(3, 7, P); px(12, 7, P); px(3, 8, Ps); px(12, 8, Ps);
    // les joues
    px(5, 9, "#ff8a9a"); px(10, 9, "#ff8a9a");
    // les yeux
    const k = "#231a2b";
    if(ye === 0){ rect(5, 6, 6, 7, k); rect(9, 6, 10, 7, k); px(5, 6, "#ffffff"); px(9, 6, "#ffffff"); }
    if(ye === 1){ rect(5, 6, 6, 7, "#ffffff"); rect(9, 6, 10, 7, "#ffffff"); px(6, 7, k); px(10, 7, k); px(6, 6, "#3b82f6"); px(10, 6, "#3b82f6"); }
    if(ye === 2){ px(5, 7, k); px(6, 6, k); px(7, 7, k); px(8, 7, k); px(9, 6, k); px(10, 7, k); px(7, 7, P); px(8, 7, P); px(4, 7, null); px(4, 7, P); }
    if(ye === 3){ rect(5, 6, 6, 7, k); px(5, 6, "#ffffff"); ligne(7, [9, 10], k); }
    if(ye === 4){ rect(5, 5, 6, 7, k); rect(9, 5, 10, 7, k); px(5, 5, "#ffffff"); px(9, 5, "#ffffff"); }
    // la bouche
    const m = "#8a2f3a";
    if(bo === 0){ px(6, 9, m); ligne(10, [7, 8], m); px(9, 9, m); }
    if(bo === 1){ rect(6, 9, 9, 9, m); ligne(10, [7, 8], m); ligne(9, [7, 8], "#ffffff"); }
    if(bo === 2){ rect(7, 9, 8, 10, m); }
    if(bo === 3){ px(6, 9, m); ligne(10, [7, 8], m); px(9, 9, m); px(8, 11, "#ff6b81"); }
    if(bo === 4){ ligne(10, [6, 7, 8, 9], m); }
    // les cheveux devant
    const frange = () => { rect(4, 2, 11, 3, C); px(4, 4, C); px(11, 4, C); ligne(2, [4, 11], Cs); };
    if(co === 1){ rect(5, 2, 10, 3, C); px(4, 3, C); px(11, 3, C); }
    if(co === 2 || co === 3 || co === 8){ frange(); px(5, 4, C); px(10, 4, C); }
    if(co === 4){ rect(3, 1, 12, 3, C); ligne(4, [3, 4, 11, 12], C); ligne(1, [3, 12], null); }
    if(co === 5){ frange(); rect(12, 3, 12, 5, C); }
    if(co === 6){ frange(); ligne(1, [5, 7, 9, 11], C); ligne(0, [5, 9], C); }
    if(co === 7){ frange(); }
    if(co === 8){ rect(6, 0, 9, 1, C); }
    if(co === 9){ frange(); ligne(4, [6, 9], C); }
    // l'accessoire
    if(ac === 1){ const l = pe >= 3 ? "#f5d76e" : "#3a2f45"; /* lunettes légères : le haut des verres et le pont */ ligne(5, [4, 5, 6, 7, 8, 9, 10, 11], l); px(4, 6, l); px(11, 6, l); px(4, 7, l); px(11, 7, l); px(7, 6, l); px(8, 6, l); ligne(8, [5, 6, 9, 10], l); }
    if(ac === 2){ rect(4, 6, 7, 7, "#111111"); rect(8, 6, 11, 7, "#111111"); px(5, 6, "#555555"); px(9, 6, "#555555"); }
    if(ac === 3){ rect(4, 1, 11, 3, "#d33a2c"); rect(9, 3, 14, 3, "#a22018"); px(7, 1, "#ffffff"); }
    if(ac === 4){ rect(4, 0, 11, 3, "#3b82f6"); rect(3, 3, 12, 3, "#ffffff"); px(7, 0, "#ffffff"); px(8, 0, "#ffffff"); }
    if(ac === 5){ ligne(2, [5, 6, 7, 8, 9, 10], "#333333"); ligne(3, [4, 11], "#333333"); rect(2, 6, 3, 9, "#333333"); rect(12, 6, 13, 9, "#333333"); }
    if(ac === 6){ rect(10, 1, 13, 3, "#ec4899"); px(11, 2, "#be185d"); px(12, 2, "#be185d"); }
    if(ac === 7){ rect(5, 1, 10, 2, "#f5c518"); ligne(0, [5, 7, 8, 10], "#f5c518"); px(7, 1, "#e0344a"); px(8, 1, "#3b82f6"); }
    return g;
  }
  /* Un chemin par couleur, les pixels voisins d'une ligne réunis (16/12/2026, 1E : Chrome trouvait le tableau lourd —
     ~260 rectangles par personnage, une cinquantaine de personnages redessinés toutes les 6 s). Mis en mémoire par code. */
  const PX_MEMO = new Map();
  function pixelSvg(v, grille){
    const cle = String(v) + (grille ? "|g" : "");
    if(PX_MEMO.has(cle)) return PX_MEMO.get(cle);
    const g = pxIdx(v) ? pxGrille(v) : pixelGrille(v);
    const plein = (x, y) => x >= 0 && x < 16 && y >= 0 && y < 16 && g[y][x];
    const chemins = {}, ajoute = (c, x, y, n) => { chemins[c] = (chemins[c] || "") + "M" + x + " " + y + "h" + n + "v1h-" + n + "z"; };
    // le contour sombre, pixel par pixel, comme dans les jeux en blocs
    for(let y = -1; y < 16; y++){ let d = null; for(let x = -1; x <= 17; x++){
      const bord = x <= 16 && !plein(x, y) && (plein(x - 1, y) || plein(x + 1, y) || plein(x, y - 1) || plein(x, y + 1));
      if(bord && d === null) d = x; if(!bord && d !== null){ ajoute("#2a2230", d, y, x - d); d = null; } } }
    for(let y = 0; y < 16; y++){ let d = 0; for(let x = 1; x <= 16; x++){
      if(x === 16 || g[y][x] !== g[y][d]){ if(g[y][d]) ajoute(g[y][d], d, y, x - d); d = x; } } }
    let s = '<svg class="pl-av pl-av-px" viewBox="-1 -1 18 18" shape-rendering="crispEdges" aria-hidden="true">';
    Object.keys(chemins).forEach(c => { s += '<path d="' + chemins[c] + '" fill="' + c + '"/>'; });
    if(grille){ for(let i = 0; i <= 16; i++) s += '<path d="M' + i + ' 0 V16 M0 ' + i + ' H16" stroke="#ffffff88" stroke-width=".06"/>'; }
    s += "</svg>";
    if(PX_MEMO.size > 400) PX_MEMO.clear();
    PX_MEMO.set(cle, s); return s;
  }
  function avatarSvg(v){ return pixelSvg(v); }   // le pixel art d'abord (Vincent, 16/12/2026)
  function avatarSvgLisse(v){
    const d = String(v).split("").map(Number), [pe, co, cc, ye, ha, hc, ac, bo] = d;
    const P = AV.peau[pe], C = AV.chev[cc], H = AV.haut[hc], f = (x, c) => x.replace(/<(path|circle|ellipse|rect|polygon)(?![^>]*fill=)/g, "<$1 fill=\"" + c + "\"");
    let s = '<svg class="pl-av" viewBox="0 0 64 64" aria-hidden="true">';
    // les cheveux derrière la tête
    s += f(["", "", '<path d="M15 30 Q15 11 32 11 Q49 11 49 30 L49 42 L15 42 Z"/>', '<path d="M14 30 Q14 10 32 10 Q50 10 50 30 L53 52 L11 52 Z"/>',
      '<circle cx="32" cy="25" r="20"/>', '<ellipse cx="50" cy="32" rx="5" ry="10"/>', "", '<circle cx="13" cy="33" r="6.5"/><circle cx="51" cy="33" r="6.5"/>', '<circle cx="32" cy="9" r="7"/>', ""][co], C);
    // le haut
    s += '<rect x="27" y="38" width="10" height="10" fill="' + P + '"/>';
    s += '<path d="M9 64 Q9 46 32 46 Q55 46 55 64 Z" fill="' + H + '"/>';
    s += ["", '<path d="M18 52 Q32 38 46 52 L41 54 Q32 46 23 54 Z" fill="#0003"/><path d="M29 50 L28 58 M35 50 L36 58" stroke="#fff" stroke-width="1.2"/>',
      '<path d="M26 46 L32 54 L38 46 L35 46 L32 50 L29 46 Z" fill="#fff"/><circle cx="32" cy="58" r="1" fill="#fff"/><circle cx="32" cy="62" r="1" fill="#fff"/>',
      '<path d="M11 55 H53 M10 60 H54" stroke="#fff" stroke-width="2.4" opacity=".75"/>',
      '<path d="M32 47 V64" stroke="#0006" stroke-width="1.6"/><path d="M9 64 Q9 46 22 46 L22 64 Z M55 64 Q55 46 42 46 L42 64 Z" fill="#0002"/>'][ha];
    // la tête
    s += '<circle cx="18.5" cy="29" r="3" fill="' + P + '"/><circle cx="45.5" cy="29" r="3" fill="' + P + '"/><circle cx="32" cy="28" r="14" fill="' + P + '" stroke="#0000001a" stroke-width="1"/>';
    s += '<ellipse cx="23.5" cy="32.5" rx="3" ry="2" fill="#ff6b81" opacity=".45"/><ellipse cx="40.5" cy="32.5" rx="3" ry="2" fill="#ff6b81" opacity=".45"/>';   // des joues roses (Vincent, 16/12/2026 : « plus sympathique »)
    // les yeux (dans un groupe : ils clignent de temps en temps)
    s += '<g class="pl-yeux">';
    const arc = x => '<path d="M' + (x - 2.6) + ' 28 Q' + x + ' 25.4 ' + (x + 2.6) + ' 28" stroke="#222" stroke-width="1.5" fill="none" stroke-linecap="round"/>';
    const pt = x => '<ellipse cx="' + x + '" cy="27.5" rx="2.2" ry="2.7" fill="#222"/><circle cx="' + (x + .8) + '" cy="26.4" r=".9" fill="#fff"/><circle cx="' + (x - .6) + '" cy="28.6" r=".4" fill="#fff"/>';
    s += [pt(26.5) + pt(37.5), [26.5, 37.5].map(x => '<circle cx="' + x + '" cy="27.5" r="3.2" fill="#fff" stroke="#0002"/><circle cx="' + (x + .4) + '" cy="28" r="2" fill="#222"/><circle cx="' + (x + 1.1) + '" cy="27.1" r=".7" fill="#fff"/>').join(""),
      arc(26.5) + arc(37.5), pt(26.5) + arc(37.5), [26.5, 37.5].map(x => '<circle cx="' + x + '" cy="27.5" r="2.7" fill="#222"/><circle cx="' + (x + .9) + '" cy="26.5" r="1" fill="#fff"/><circle cx="' + (x - .7) + '" cy="28.7" r=".45" fill="#fff"/>').join("")][ye];
    s += '</g>';
    // la bouche
    s += ['<path d="M27 33.6 Q32 38.6 37 33.6" stroke="#7a2e2e" stroke-width="1.6" fill="none" stroke-linecap="round"/>',
      '<path d="M26.5 33.2 Q32 40.5 37.5 33.2 Z" fill="#7a2e2e"/><path d="M28 33.6 H36 L35.4 34.8 H28.6 Z" fill="#fff"/>',
      '<path d="M28 33.8 Q32 38.6 36 33.8 Q32 35.6 28 33.8 Z" fill="#7a2e2e"/>',
      '<path d="M27.5 34 Q32 37.5 36.5 34" stroke="#7a2e2e" stroke-width="1.6" fill="none" stroke-linecap="round"/><path d="M30.5 35.6 Q32 39.5 33.5 35.6 Z" fill="#ff6b81"/>',
      '<path d="M28.5 34.6 Q32 36.6 35.5 34.6" stroke="#7a2e2e" stroke-width="1.6" fill="none" stroke-linecap="round"/>'][bo];
    // les cheveux devant
    s += f(["", '<path d="M18 26 Q18 13 32 13 Q46 13 46 26 Q40 19 32 19 Q24 19 18 26 Z"/>', '<path d="M17 28 Q16 12 32 12 Q48 12 47 28 Q44 18 32 18 Q22 18 17 28 Z"/>',
      '<path d="M17 28 Q16 12 32 12 Q48 12 47 28 Q44 18 32 18 Q22 18 17 28 Z"/>',
      '<circle cx="20" cy="19" r="5"/><circle cx="26" cy="14.5" r="5"/><circle cx="32" cy="13" r="5"/><circle cx="38" cy="14.5" r="5"/><circle cx="44" cy="19" r="5"/>',
      '<path d="M17 28 Q16 12 32 12 Q48 12 47 28 Q44 18 32 18 Q22 18 17 28 Z"/>',
      '<path d="M17 25 L19 11 L25 17 L28 7 L33 16 L38 7 L41 17 L46 11 L47 25 Q40 18 32 18 Q24 18 17 25 Z"/>',
      '<path d="M17 28 Q16 12 32 12 Q48 12 47 28 Q44 18 32 18 Q22 18 17 28 Z"/>', '<path d="M17 27 Q16 12 32 12 Q48 12 47 27 Q44 18 32 18 Q22 18 17 27 Z"/>',
      '<path d="M17 28 Q16 11 32 11 Q48 11 47 28 L47 22 Q42 25 37 21 Q32 25 27 21 Q22 25 17 22 Z"/>'][co], C);
    // l'accessoire
    s += ["", '<circle cx="26.5" cy="27.5" r="4.3" fill="none" stroke="#222" stroke-width="1.4"/><circle cx="37.5" cy="27.5" r="4.3" fill="none" stroke="#222" stroke-width="1.4"/><path d="M30.8 27.5 H33.2" stroke="#222" stroke-width="1.4"/>',
      '<rect x="21" y="24.5" width="10" height="6" rx="2.5" fill="#111"/><rect x="33" y="24.5" width="10" height="6" rx="2.5" fill="#111"/><path d="M31 26.5 H33" stroke="#111" stroke-width="1.6"/>',
      '<path d="M17 23 Q17 10 32 10 Q47 10 47 23 Z" fill="#d33"/><path d="M30 21.5 L55 21.5 Q55 25 47 25 L30 25 Z" fill="#a21"/>',
      '<path d="M16 24 Q16 7 32 7 Q48 7 48 24 Z" fill="#3b82f6"/><rect x="15" y="21" width="34" height="5" rx="2.5" fill="#fff"/><circle cx="32" cy="6.5" r="3.2" fill="#fff"/>',
      '<path d="M17 28 Q17 9 32 9 Q47 9 47 28" fill="none" stroke="#333" stroke-width="3"/><rect x="13" y="24" width="7" height="11" rx="3" fill="#333"/><rect x="44" y="24" width="7" height="11" rx="3" fill="#333"/>',
      '<path d="M40 13 L48 9 L48 19 Z M40 13 L32 9 L32 19 Z" fill="#ec4899"/><circle cx="40" cy="14" r="2.2" fill="#be185d"/>',
      '<path d="M20 17 L22 7 L27 12 L32 5 L37 12 L42 7 L44 17 Z" fill="#f5c518" stroke="#b8860b" stroke-width=".8"/>'][ac];
    return s + "</svg>";
  }
  /** Le personnage d'un élève : son dessin s'il l'a créé, sinon son émoji. */
  function persoDe(p, v, cls){ const x = el("span", "pl-perso" + (cls ? " " + cls : "")); if(avOk(v)){ x.innerHTML = avatarSvg(v); x.title = x.title || ""; } else x.textContent = p; return x; }
  function drapeau(x, cls){ const d = el("span", "pl-drapeau" + (cls ? " " + cls : ""), x && x.d || "🚩"); if(x && x.coul) d.style.background = x.coul; d.title = x ? "Clan " + x.n : ""; return d; }
  /** Le territoire d'un clan : le nombre de zones du plateau à sa couleur. */
  const zonesDe = (e, c) => Object.values(e.terr || {}).filter(x => Number(x) === c).length;
  /** L'annonce d'une conquête (une fois par conquête, sur le poste et au tableau). */
  let terrVu = null;
  function annonceTerr(dans, e){
    const t = e.tdern, cl = t && e.clan && (e.clan.clans || [])[t.cl];
    if(terrVu !== null && t && t.t > terrVu && cl){
      const z = Number(e.zone) || 5, de = t.de >= 0 && (e.clan.clans || [])[t.de];
      annonce(dans, (de ? "⚔️ " + cl.i + " " + cl.n + " reprend à " + de.i + " " + de.n : "🏴 " + cl.i + " " + cl.n + " conquiert") + " les cases " + (t.z * z + 1) + " à " + (t.z * z + z) + " !", true, 3);
    }
    terrVu = t ? t.t : 0;
  }
  function scoresClans(e){
    const l = el("ul", "pl-clans");
    (e.clan.clans || []).forEach((x, c) => { const li = el("li", c === e.clan.mien ? "pl-mien" : null); const pc = (e.portesClans || {})[c];   // au tableau : combien du clan sont à la porte, jamais qui
      li.append(drapeau(x), el("b", null, " " + x.i + " " + x.n), el("span", null, " " + x.membres + " 👤 · " + x.bonnes + " ✅" + (x.victoires ? " · " + x.victoires + " 🏅" : "") + (x.objectifs ? " · " + x.objectifs + " 🎯" : "") + (zonesDe(e, c) ? " · " + zonesDe(e, c) + " 🗺️" : "") + (pc ? " · 🔑 " + pc.la + "/" + pc.total + " à la porte " + pc.c : ""))); l.append(li); });
    return l;
  }
  const calme = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
  /** Des confettis qui tombent dans « dans » pendant deux secondes. Rien si l'élève a demandé moins d'animations. */
  function confettis(dans, n){
    if(calme() || !dans) return;
    const z = el("div", "pl-confettis"); z.setAttribute("aria-hidden", "true");
    const couleurs = ["#e3a922","#2e7d3a","#1f6fb5","#c2337a","#7b4fc4","#c9661a"];
    for(let i = 0; i < (n || 40); i++){
      const c = el("span"); c.style.left = Math.round(Math.random() * 100) + "%"; c.style.background = couleurs[i % couleurs.length];
      c.style.animationDelay = (Math.random() * .5).toFixed(2) + "s"; c.style.animationDuration = (1.4 + Math.random()).toFixed(2) + "s";
      z.append(c);
    }
    dans.append(z); setTimeout(() => z.remove(), 3200);
  }
  /** Une annonce en grand au milieu de l'écran, qui s'efface seule (la porte qui s'ouvre, l'arrivée). */
  /* Une annonce à la fois (Vincent, 15/12/2026 : « beaucoup d'animations qui s'enchaînent les unes au-dessus des
     autres ; une animation à la fois, avec un timer maximum ») : elles font la file, 2,6 s chacune, trois au plus
     en attente (les plus anciennes tombent). */
  /* Une étape à la fois (Vincent, 21/12/2026 : « quand on fait un duel, il n'y a que le duel à l'écran ; on finit le duel et
     après, on reprend tranquillement ») : tant que la carte du duel ou du défi de clan est là, rien ne passe par-dessus. */
  const enDuel = dans => !!(dans && dans.querySelector && dans.querySelector(".pl-dc-grand"));
  /* Une annonce attend aussi qu'une fenêtre ouverte (rôle, mini-jeu, aide, atelier, île) soit fermée et que l'élève ait
     répondu à son défi : jamais une nouvelle par-dessus ce qu'il est en train de faire. */
  const occupe = dans => enDuel(dans) || !!(dans && dans.querySelector && (dans.querySelector(".pl-mini, .pl-aide-boite, .pl-atelier, .pl-ile-fen, .pl-escales[open]") ||
    [...dans.querySelectorAll(".pl-que-defi .pl-defi input, .pl-que-defi .pl-defi .pl-choix button")].some(x => x.offsetParent && !x.disabled)));
  const fileAnnonces = []; let annonceEnCours = false, desEnCours = false;
  function annonceSuivante(){
    if(desEnCours && fileAnnonces.length){ annonceEnCours = true; return setTimeout(annonceSuivante, 300); }   // le dé d'abord
    while(fileAnnonces.length && Date.now() - fileAnnonces[0].t > 60000) fileAnnonces.shift();   // une vieille nouvelle n'en est plus une
    if(fileAnnonces.length && fileAnnonces[0].dans.isConnected && occupe(fileAnnonces[0].dans)){ annonceEnCours = true; return setTimeout(annonceSuivante, 300); }
    const x = fileAnnonces.shift(); if(!x){ annonceEnCours = false; return; }
    annonceEnCours = true;
    if(!x.dans.isConnected) return annonceSuivante();
    const a = el("div", "pl-annonce" + (x.super_ ? " pl-super" : ""), x.texte); a.setAttribute("role", "status");
    x.dans.append(a); confettis(x.dans, 70); setTimeout(() => { a.remove(); annonceSuivante(); }, 2600);
  }
  // prio (Vincent, 15/12/2026 : au tableau, « trier les éléments les plus importants ») : 3 = porte, défi de clan, manche,
  // trésor ; 1 = ordinaire ; 0 = mineure, jetée dès qu'autre chose attend. La plus importante passe d'abord.
  function annonce(dans, texte, super_, prio){
    if(fileAnnonces.some(x => x.texte === texte)) return;
    prio = prio === undefined ? 1 : prio;
    if(prio === 0 && (annonceEnCours || fileAnnonces.length)) return;
    fileAnnonces.push({ dans, texte, super_, prio, t: Date.now() }); fileAnnonces.sort((a, b) => b.prio - a.prio);
    while(fileAnnonces.length > 3) fileAnnonces.pop();
    if(!annonceEnCours) annonceSuivante();
  }
  /** Le dé qui roule après une bonne réponse (Vincent, 13/12/2026 : « on lance les dés, un peu de suspense, j'ai fait
     un double »). Il tombe toujours sur le vrai nombre de cases que le serveur a donné : le suspense est dans le
     dessin, jamais dans le résultat. « Double ! » quand la réponse comptait double (étoile, tiré au sort). */
  const POINTS = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
  function face(de, n){ de.replaceChildren(); for(let i = 0; i < 9; i++){ const p = el("span"); if(POINTS[n].includes(i)) p.className = "pl-pip"; de.append(p); } }
  /* Le voyage (Vincent, 15/12/2026 : « un zoom où on voit le personnage avancer de 1, 2, 3 cases, avec un petit décor
     qui défile, puis on remet le zoom sur le plateau ») : en gros plan, le personnage saute case par case sur le
     paysage du monde de la semaine. Que du dessin ; 9 s au plus (Vincent : « va un peu trop vite », « plus 3D »), et s'il plante, le jeu continue sans lui. */
  /* Les grandes animations s'accrochent à la page entière, jamais dans une carte : une carte de question « en grand » est
     déplacée par transform, et un élément fixe à l'intérieur s'y retrouve coincé (bug vu le 15/12/2026 : la scène du dé en
     bande étroite par-dessus la question). */
  function hote(dans){ return document.fullscreenElement && document.fullscreenElement !== document.documentElement ? document.fullscreenElement : document.body || dans; }
  function voyage(dans, perso, de, a, total){
    return new Promise(fin => {
      let fini = false; const termine = () => { if(fini) return; fini = true; try { z.remove(); } catch(_){} fin(); };
      let z = null;
      try {
        de = Math.max(0, Number(de) || 0); a = Number(a) || 0; const n = Math.min(40, a - de);   // toutes les cases du trajet (Vincent, 15/12/2026 : « on ne voit que les premières cases »)
        const tic = n > 6 ? Math.max(300, Math.round(4300 / n)) : 720;
        if(!dans || calme() || n <= 0) return fin();
        z = el("div", "pl-voyage"); z.setAttribute("aria-hidden", "true"); z.dataset.monde = String(MONDES.indexOf(MONDE));
        const piste = el("div", "pl-voyage-piste");
        for(let i = de - 1; i <= a + 2; i++){
          const t = el("div", "pl-voyage-case" + (i < 0 || i > total ? " pl-vide" : ""));
          if(i >= 0 && i <= total){ t.append(el("span", "pl-voyage-num", i === 0 ? "Départ" : String(i)), el("span", "pl-voyage-decor", decor(i, total) || "")); }
          piste.append(t);
        }
        const heros = el("div", "pl-voyage-heros", perso || "🙂"), ombre = el("div", "pl-voyage-ombre"), titre = el("p", "pl-voyage-titre", "Case " + de);
        const scene = el("div", "pl-voyage-scene"), loin = el("div", "pl-voyage-loin");
        for(let i = 0; i < 14; i++) loin.append(el("span", null, decor((de + i * 3) % (total || 30), total) || "🌲"));
        // Les empreintes montrent le chemin parcouru pendant le saut.
        const chemin = el("div", "pl-trajet");
        for(let i = 0; i < n; i++) chemin.append(el("span"));
        z.append(chemin);
        scene.append(piste); z.append(loin, titre, scene, ombre, heros); hote(dans).append(z);
        // La largeur à plat d'une case (offsetWidth) : la perspective grossit getBoundingClientRect (×3,5 mesuré), la piste
        // filait alors trop loin et le personnage sautait dans le vide (Vincent, 15/12/2026).
        const pas = () => piste.firstChild ? piste.firstChild.offsetWidth + 14 : 160;
        piste.style.transitionDuration = loin.style.transitionDuration = Math.round(tic * .92) + "ms";
        let k = 0; piste.style.transform = "translateX(" + (-pas() * 1) + "px)";
        requestAnimationFrame(() => z.classList.add("pl-voyage-ouvert"));
        const saute = () => {
          if(fini) return;
          if(k >= n){ titre.textContent = "Case " + a + " !"; heros.classList.add("pl-voyage-pose");
            piste.children[n + 1].classList.add("pl-atterri");
            for(let i = 0; i < 8; i++){
              const etoile = el("span", "pl-etincelle", "✦");
              etoile.style.setProperty("--angle", (i * 45) + "deg");
              z.append(etoile);
            } return setTimeout(() => { z.classList.remove("pl-voyage-ouvert"); setTimeout(termine, 450); }, 1100); }
          chemin.children[k].classList.add("pl-parcouru");
          k++; heros.classList.remove("pl-voyage-saut"); void heros.offsetWidth; heros.classList.add("pl-voyage-saut");
          piste.style.transform = "translateX(" + (-pas() * (1 + k)) + "px)"; titre.textContent = "Case " + (de + k);
          loin.style.transform = "translateX(" + (-28 * k) + "px)";   // le lointain défile plus lentement : la profondeur
          ombre.classList.remove("pl-voyage-saut-ombre"); void ombre.offsetWidth; ombre.classList.add("pl-voyage-saut-ombre");
          setTimeout(saute, tic);
        };
        setTimeout(saute, 700);
        setTimeout(termine, 3500 + n * tic);   // le minuteur maximum
      } catch(_){ termine(); }
    });
  }
  /* Le plateau qui se déplie (Vincent, 16/12/2026 : « le plateau qui s'ouvre au moment où on avance, on jette le dé,
     et puis il se replie et il se remet dans le bas ») : le vrai plateau du poste vient au centre de l'écran, le dé roule,
     le personnage avance case par case, puis le plateau reprend sa place. Un clic ou Échap passe. Sans plateau à
     déplier (ou mouvements réduits), le dé puis le voyage d'avant. */
  function deplie(dans, lancer, de, a, perso, total){
    const b = dans && dans.querySelector(".pl-plateau.pl-large");
    if(!b || calme() || !(a > de)) return lancer().then(() => voyage(dans, perso, de, a, total));
    return new Promise(fin => {
      let fini = false; const tm = [];
      const pause = ms => new Promise(ok => tm.push(setTimeout(ok, ms)));
      const nettoie = () => { b.classList.remove("pl-deplie", "pl-deplie-ouvert"); b.style.transform = ""; document.removeEventListener("keydown", touche, true); b.removeEventListener("click", termine); };
      const termine = () => { if(fini) return; fini = true; tm.forEach(clearTimeout); nettoie(); fin(); };
      const touche = ev => { if(ev.key === "Escape"){ ev.preventDefault(); termine(); } };
      try {
        const cases = b.querySelectorAll(":scope > .pl-case"), pion = b.querySelector(".pl-pion.pl-moi");
        if(!pion || !cases[a]){ fini = true; return lancer().then(() => voyage(dans, perso, de, a, total)).then(fin, fin); }
        const R = b.getBoundingClientRect(), vw = innerWidth, vh = innerHeight;
        const k = Math.min(1.5, 0.94 * vw / R.width, 0.86 * vh / R.height);
        const tx = vw / 2 - (R.left + R.width / 2), ty = vh / 2 - (R.top + R.height / 2);
        b.classList.add("pl-deplie"); void b.offsetWidth;
        b.style.transform = "translate(" + tx + "px," + ty + "px) scale(" + k + ")"; b.classList.add("pl-deplie-ouvert");
        document.addEventListener("keydown", touche, true); b.addEventListener("click", termine);
        const n = Math.min(40, a - de), tic = n > 6 ? Math.max(180, Math.round(2000 / n)) : 320;
        tm.push(setTimeout(termine, 16000 + n * 800));   // le minuteur maximum
        // Les deux (Vincent, 16/12/2026 : « l'animation était plus belle tantôt, mais elle est plus claire ici ») : la scène
        // où il saute de case en case, puis on le voit atterrir sur le grand plateau.
        pause(500).then(() => fini ? null : lancer()).then(() => fini ? null : voyage(dans, perso, de, a, total)).then(() => {
          if(fini) return; const c = cases[a]; if(c){ c.classList.remove("pl-cachee"); c.append(pion); pion.classList.remove("pl-hop"); void pion.offsetWidth; pion.classList.add("pl-hop"); }
          return pause(600);
        }).then(() => fini ? null : pause(700)).then(() => { if(fini) return; b.classList.remove("pl-deplie-ouvert"); b.style.transform = ""; return pause(480); }).then(termine, termine);
      } catch(_){ termine(); }
    });
  }
  /* Les cases spéciales en scène (Vincent, 15/12/2026 : « voir la fusée qui décolle tranquillement, pas une demi-seconde »,
     « un trou : le personnage tombe, et on le voit reculer ») : une scène dessinée, lente (5 s environ), une à la fois. */
  const SCENES = ["fusee", "trou", "prison", "libre", "etoile", "de"];
  function scene(dans, type, perso, n, arrivee){
    return new Promise(fin => {
      let fini = false, z = null; const termine = () => { if(fini) return; fini = true; desEnCours = false; try { z.remove(); } catch(_){} fin(); };
      try {
        if(!dans || calme() || !SCENES.includes(type)) return fin();
        desEnCours = true;
        z = el("div", "pl-scene pl-scene-" + type); z.setAttribute("role", "status");
        // Un clic la ferme (16/12/2026, 1E : une scène restait sur la moitié de l'écran, par-dessus la question).
        z.title = "Clique pour continuer"; z.addEventListener("click", termine);
        const titre = el("p", "pl-scene-titre", type === "fusee" ? "🚀 Une fusée !" : "😮 Attention…"), heros = el("div", "pl-scene-heros", perso || "🙂");
        if(type === "fusee"){
          const fusee = el("div", "pl-scene-fusee"), flamme = el("div", "pl-scene-flamme", "🔥"), fumee = el("div", "pl-scene-fumee", "☁️☁️☁️");
          fusee.append(heros, el("div", "pl-scene-engin", "🚀"), flamme);
          z.append(el("div", "pl-scene-etoiles", "✨ ⭐ ✨ ⭐ ✨"), titre, fumee, fusee, el("div", "pl-scene-sol"));
          hote(dans).append(z); requestAnimationFrame(() => z.classList.add("pl-scene-ouverte"));
          setTimeout(() => { titre.textContent = "3… 2… 1…"; fusee.classList.add("pl-tremble"); }, 900);
          setTimeout(() => { titre.textContent = "🚀 Décollage ! +" + n + " cases"; fusee.classList.remove("pl-tremble"); fusee.classList.add("pl-decolle"); fumee.classList.add("pl-fume"); }, 2300);
          setTimeout(() => { titre.textContent = "Atterrissage case " + arrivee + " !"; }, 5200);
        } else if(type === "prison" || type === "libre"){
          const barreaux = el("div", "pl-scene-barreaux" + (type === "libre" ? " pl-baisses" : "")), cadenas = el("div", "pl-scene-cadenas", type === "libre" ? "🔒" : "");
          heros.classList.add("pl-centre"); titre.textContent = type === "libre" ? "⛓️ En prison…" : "⛓️ La prison !";
          z.append(titre, el("div", "pl-scene-sol"), heros, barreaux, cadenas);
          hote(dans).append(z); requestAnimationFrame(() => z.classList.add("pl-scene-ouverte"));
          if(type === "prison"){
            setTimeout(() => barreaux.classList.add("pl-baisses"), 1200);
            setTimeout(() => { cadenas.textContent = "🔒"; titre.textContent = "🔒 Enfermé !"; heros.classList.add("pl-triste"); }, 2600);
            setTimeout(() => { titre.textContent = "Ta prochaine bonne réponse te libère."; }, 4000);
          } else {
            setTimeout(() => { cadenas.textContent = "🔓"; titre.textContent = "🔑 La bonne réponse !"; }, 1300);
            setTimeout(() => { barreaux.classList.remove("pl-baisses"); }, 2300);
            setTimeout(() => { titre.textContent = "🔓 Libéré !"; cadenas.textContent = ""; heros.classList.add("pl-saute"); }, 3600);
          }
        } else if(type === "etoile"){
          const etoile = el("div", "pl-scene-etoile", "⭐");
          heros.classList.add("pl-centre"); titre.textContent = "✨ Une étoile !";
          z.append(titre, el("div", "pl-scene-sol"), heros, etoile);
          hote(dans).append(z); requestAnimationFrame(() => z.classList.add("pl-scene-ouverte"));
          setTimeout(() => etoile.classList.add("pl-pose"), 900);
          setTimeout(() => { titre.textContent = "✨ Ta prochaine bonne réponse compte double !"; heros.classList.add("pl-brille"); }, 3200);
        } else if(type === "de"){
          const de = el("div", "pl-scene-d6", "🎲");   // pas « pl-scene-de » : c'est déjà la classe du fond, qui devenait une bande étroite
          heros.classList.add("pl-centre"); titre.textContent = "🎲 Le dé de la chance !";
          z.append(titre, el("div", "pl-scene-sol"), de, heros);
          hote(dans).append(z); requestAnimationFrame(() => z.classList.add("pl-scene-ouverte"));
          setTimeout(() => de.classList.add("pl-roule"), 700);
          setTimeout(() => { de.classList.remove("pl-roule"); de.textContent = String(n); de.classList.add("pl-chiffre"); titre.textContent = "🎲 " + n + " !"; }, 3000);
          setTimeout(() => { heros.classList.add("pl-saute"); titre.textContent = "+" + n + " case" + (n > 1 ? "s" : "") + " : case " + arrivee + " !"; }, 4200);
        } else {
          const trou = el("div", "pl-scene-trou");
          z.append(titre, el("div", "pl-scene-sol"), trou, heros);
          hote(dans).append(z); requestAnimationFrame(() => z.classList.add("pl-scene-ouverte"));
          setTimeout(() => heros.classList.add("pl-marche"), 400);
          setTimeout(() => { titre.textContent = "🕳️ Oh non, un trou !"; heros.classList.remove("pl-marche"); heros.classList.add("pl-tombe"); }, 2000);
          setTimeout(() => { titre.textContent = "⬅️ Tu recules de " + n + " cases…"; heros.classList.remove("pl-tombe"); heros.classList.add("pl-recule"); }, 3600);
          setTimeout(() => { titre.textContent = "Case " + arrivee + ". Ça repart !"; }, 5400);
        }
        setTimeout(() => { z.classList.remove("pl-scene-ouverte"); setTimeout(termine, 450); }, 6400);
        setTimeout(termine, 8000);   // le minuteur maximum
      } catch(_){ termine(); }
    });
  }
  /* La carte du résultat (Vincent, 15/12/2026 : « j'avais pas vu le raté ; d'abord une petite carte, 1 ou 2 secondes, puis
     seulement la question ») : en grand, au centre, avec la bonne réponse. Elle attend son tour, comme le dé. */
  function carteResultat(dans, titre, detail, ok){
    const t0 = Date.now();
    return new Promise(pret => { const attends = () => (annonceEnCours && Date.now() - t0 < 3000) ? setTimeout(attends, 200) : pret(); attends(); }).then(() => new Promise(fin => {
      desEnCours = true;
      const z = el("div", "pl-resultat " + (ok ? "pl-ok" : "pl-non")); z.setAttribute("role", "status");
      z.append(el("p", "pl-resultat-titre", titre), ...(detail ? [el("p", "pl-resultat-detail", detail)] : [])); hote(dans).append(z);
      setTimeout(() => { z.classList.add("pl-part"); setTimeout(() => { z.remove(); desEnCours = false; fin(); }, 300); }, 2300);
    }));
  }
  function lanceDe(dans, des, avance, double, bonus, titre, plus2, vent){
    // Le dé attend la fin de l'annonce en cours (3 s au plus), puis les annonces attendent le dé.
    const t0 = Date.now();
    return new Promise(pret => { const attends = () => (annonceEnCours && Date.now() - t0 < 3000) ? setTimeout(attends, 200) : pret(); attends(); })
      .then(() => { desEnCours = true; return lanceDe_(dans, des, avance, double, bonus, titre, plus2, vent); })
      .finally(() => { desEnCours = false; });
  }
  function lanceDe_(dans, des, avance, double, bonus, titre, plus2, vent){
    return new Promise(fin => {
      des = (des || []).filter(n => n >= 1 && n <= 6).slice(0, 2);
      if(!dans || !des.length) return fin();
      const z = el("div", "pl-des"), rang = el("div", "pl-des-rang"), faces = des.map(() => el("div", "pl-de")), mot = el("p", "pl-de-mot", "🎲 Les dés roulent…");
      if(des.length === 1) mot.textContent = "🎲 Le dé roule…";
      // « Bravo ! » en grand au-dessus des dés (Vincent, 15/12/2026 : « bien mettre bravo quand il répond juste »).
      z.setAttribute("role", "status"); rang.append(...faces); z.append(el("p", "pl-bravo", titre || "✅ Bravo !"), rang, mot); hote(dans).append(z);
      const total = des.reduce((a, x) => a + x, 0), pareil = des.length === 2 && des[0] === des[1];
      // Le dé bonus, le préféré de Vincent (16/12/2026 : « le top, c'était celui du dé bonus ») : le grand 🎲 qui saute et
      // bascule lentement 2,3 s, sans changer de face en route, puis il se pose sur le vrai chiffre.
      faces.forEach((de, i) => { de.classList.add("pl-de-emoji"); de.textContent = "🎲"; if(!calme()){ de.classList.add("pl-de-roule"); de.style.animationDelay = (i * 0.2) + "s"; } });
      const roule = () => {
        faces.forEach((de, i) => { de.classList.remove("pl-de-roule", "pl-de-emoji"); de.style.animationDelay = ""; de.textContent = String(des[i]); de.classList.add("pl-de-chiffre", "pl-de-pose"); });
        // Le message dit le vrai nombre de cases : les dés, plus le bonus de la mise ; la porte fermée, si elle l'arrête.
        const cases = n => n + " case" + (n > 1 ? "s" : ""), b = Math.max(0, bonus || 0), p2 = Math.max(0, plus2 || 0), vt = Math.max(0, vent || 0), voulu = total + b + p2 + vt;
        // Le vent dans le dos (16/12/2026) : dit à lui seul, jamais « tu es dernier ».
        const detail = [b ? b + " de ta mise" : "", p2 ? p2 + " de la réponse double" : "", vt ? "🌬️ " + vt + " de vent dans le dos" : ""].filter(Boolean).join(" + ");
        mot.textContent = (pareil ? "Double ! " : "") + (des.length === 2 ? des.join(" + ") + " = " + total + ". " : "")
          + (avance >= voulu ? "Tu avances de " + cases(voulu) + (detail ? " (" + total + " + " + detail + ")" : "") + " !"
            : avance > 0 ? "Tu avances de " + cases(avance) + " : la porte t'arrête. Aide ton clan à trouver l'énigme !"
            : "La porte t'arrête : aide ton clan à trouver l'énigme !");
        if(pareil || double || p2) confettis(dans, 50);
        setTimeout(() => { z.remove(); fin(); }, calme() ? 1100 : 1900);
      };
      setTimeout(roule, calme() ? 0 : 2300);
    });
  }

  /* Les mini-jeux (Vincent, 14/12/2026 : « une case, un mini-jeu », « varier les types », « il faut l'effet top »). Tous
     de notre création. Ils s'ouvrent par-dessus le plateau ; fini() reçoit ce qu'on envoie au serveur. */
  // Les mini-jeux gagnés, retenus sur le poste ; à l'arrivée, on peut les rejouer sans rien gagner ni perdre.
  const NOMS_JEUX = { course: "🏃 La course", paires: "🃏 Les paires", trois: "💎 Les trois pareils", laby: "🌀 Le labyrinthe" };
  function gagne(t){ try { const g = JSON.parse(localStorage.getItem("pl-gagnes") || "[]"); if(NOMS_JEUX[t] && !g.includes(t)){ g.push(t); localStorage.setItem("pl-gagnes", JSON.stringify(g)); } } catch(x){} }
  function arcade(fond, perso, titre, texte){
    let g = []; try { g = JSON.parse(localStorage.getItem("pl-gagnes") || "[]").filter(t => NOMS_JEUX[t]); } catch(x){}
    if(!g.length) g = Object.keys(NOMS_JEUX);
    const c = el("div", "pl-carte pl-arcade");
    c.append(el("h3", null, titre || "🏰 Arrivé ! Bravo " + perso), el("p", null, texte || "Tes défis comptent maintenant pour ton clan : chaque bonne réponse donne un point à ton clan."),
      el("p", null, "🕹️ La salle des mini-jeux est ouverte : rejoue tes mini-jeux, pour le plaisir."));
    const l = el("div", "pl-arcade-l");
    g.forEach(t => { const b = el("button", "pl-b", NOMS_JEUX[t]); b.type = "button";
      b.addEventListener("click", () => { b.disabled = true; miniJeu(fond, { t, ms: 1000 }, perso, r => { b.disabled = false; annonce(fond, r && r.ok ? "🏆 Réussi ! Encore une ?" : "Presque ! Retente ta chance.", !!(r && r.ok)); }); });
      l.append(b); });
    c.append(l); return c;
  }
  function miniJeu(fond, jeu, perso, fini){
    const z = el("div", "pl-mini"), b = el("div", "pl-mini-boite"); z.setAttribute("role", "dialog"); z.append(b); fond.append(z);
    const ferme = r => { z.remove(); fini(r); };
    if(jeu.t === "grille"){
      b.append(el("h3", null, "🧩 La mini-grille"), el("p", null, "Trouve les trois mots. La première lettre est donnée. Un seul essai !"));
      const lignes = (jeu.mots || []).map((m, i) => {
        const l = el("div", "pl-ligne"), boites = el("div", "pl-lettres"), cases = [];
        for(let k = 0; k < m.n; k++){
          const c = el("input"); c.maxLength = 1; c.autocomplete = "off"; c.setAttribute("aria-label", "Mot " + (i + 1) + ", lettre " + (k + 1));
          if(k === 0){ c.value = m.premiere; c.disabled = true; }
          c.addEventListener("input", () => { c.value = c.value.slice(-1); if(c.value && cases[k + 1]) cases[k + 1].focus(); });
          c.addEventListener("keydown", ev => { if(ev.key === "Backspace" && !c.value && k > 1) cases[k - 1].focus(); });
          cases.push(c); boites.append(c);
        }
        l.append(el("p", null, (i + 1) + ". " + m.indice + " (" + m.n + " lettres)"), boites); b.append(l);
        return cases;
      });
      const ok = el("button", "pl-b", "Valider ma grille"); ok.type = "button";
      ok.addEventListener("click", () => { ok.disabled = true; ferme(lignes.map(c => c.map(x => x.value).join(""))); });
      b.append(ok);
      const c0 = b.querySelector(".pl-lettres input:not(:disabled)"); if(c0) c0.focus();   // tout de suite : un focus en retard volerait une lettre tapée
      return;
    }
    const minimum = Math.max(1000, Number(jeu.ms) || 8000), debut = Date.now();
    // Le jeu fini trop tôt attend sa durée minimale (le serveur l'exige) : on le dit, puis on envoie.
    const termine = (ok, mot) => { const reste = ok ? Math.max(0, minimum - (Date.now() - debut)) : 0; const f = el("p", "pl-compte", mot); b.append(f); setTimeout(() => ferme({ ok }), reste + 2400); };   // le temps de voir le résultat (Vincent, 15/12/2026)
    if(jeu.t === "paires"){
      // Les paires : six paires de cartes, les décors du monde de la semaine. 90 secondes.
      const motifs = DECOR.filter((x, i) => i && i !== 10 && i !== 20 && i !== 30).filter((x, i, l) => l.indexOf(x) === i).sort(() => Math.random() - .5).slice(0, 6);
      const cartes = motifs.concat(motifs).sort(() => Math.random() - .5), g = el("div", "pl-paires"), temps = el("p", "pl-vies");
      b.append(el("h3", null, "🃏 Les paires"), el("p", null, "Retourne deux cartes à la fois et retrouve les six paires en moins de 90 secondes."), temps, g);
      let ouvertes = [], trouvees = 0, bloque = false, fini = false;
      const t0 = Date.now(), chrono = setInterval(() => { if(!z.isConnected || fini) return clearInterval(chrono); const r = 90 - Math.floor((Date.now() - t0) / 1000); temps.textContent = "⏱ " + r + " s · " + trouvees + " paire" + (trouvees > 1 ? "s" : "") + " sur 6"; if(r <= 0){ fini = true; clearInterval(chrono); termine(false, "⌛ Le temps est passé…"); } }, 250);
      cartes.forEach(m => {
        const c = el("button", "pl-carte-jeu", "❔"); c.type = "button"; c.dataset.m = m;
        c.addEventListener("click", () => {
          if(bloque || fini || c.classList.contains("pl-vue") || ouvertes.includes(c)) return;
          c.textContent = m; c.classList.add("pl-retournee"); ouvertes.push(c);
          if(ouvertes.length < 2) return;
          const [a, d] = ouvertes; ouvertes = [];
          if(a.dataset.m === d.dataset.m){ a.classList.add("pl-vue"); d.classList.add("pl-vue"); trouvees++; if(trouvees === 6){ fini = true; confettis(z, 40); termine(true, "🏆 Toutes les paires !"); } }
          else { bloque = true; setTimeout(() => { a.textContent = d.textContent = "❔"; a.classList.remove("pl-retournee"); d.classList.remove("pl-retournee"); bloque = false; }, 750); }
        });
        g.append(c);
      });
      return;
    }
    if(jeu.t === "laby"){
      /* Le labyrinthe (21/12/2026, Vincent : « faire les 3 », un nouveau mini-jeu ; dessiné par nous) : un labyrinthe neuf à
         chaque fois, 9 × 9. Le personnage part en haut à gauche, le trésor l'attend en bas à droite. Flèches du clavier,
         boutons ou clic sur une case voisine. 60 secondes, le temps part au premier pas. */
      const N = 9, murs = Array.from({ length: N * N }, () => [1, 1, 1, 1]), vu = new Set([0]), pile = [0], D = [[-N, 0, 2], [1, 1, 3], [N, 2, 0], [-1, 3, 1]];
      const voisin = (i, d) => { const j = i + D[d][0]; if(j < 0 || j >= N * N) return -1; if(d === 1 && j % N === 0) return -1; if(d === 3 && i % N === 0) return -1; return j; };
      while(pile.length){ const i = pile[pile.length - 1], libres = [0, 1, 2, 3].filter(d => { const j = voisin(i, d); return j >= 0 && !vu.has(j); });
        if(!libres.length){ pile.pop(); continue; }
        const d = libres[Math.floor(Math.random() * libres.length)], j = voisin(i, d); murs[i][D[d][1]] = 0; murs[j][D[d][2]] = 0; vu.add(j); pile.push(j); }
      const grille = el("div", "pl-laby"), temps = el("p", "pl-vies"), fleches = el("div", "pl-laby-f"), BUT = N * N - 1;
      let ici = 0, t0 = 0, fini = false, pas = 0;
      b.append(el("h3", null, "🌀 Le labyrinthe"), el("p", null, "Mène " + perso + " jusqu'au trésor 💎. Flèches du clavier, boutons, ou clic sur une case à côté. 60 secondes !"), temps, grille, fleches);
      const cases = murs.map((m, i) => { const c = el("div", "pl-lc"); c.style.borderWidth = m.map(x => x ? "2px" : "0").join(" ");
        c.addEventListener("click", () => { for(let d = 0; d < 4; d++) if(voisin(ici, d) === i) return va(d); }); grille.append(c); return c; });
      const dessine = () => { cases.forEach((c, i) => { c.textContent = i === ici ? perso : i === BUT ? "💎" : ""; c.classList.toggle("pl-lc-moi", i === ici); c.classList.toggle("pl-lc-pas", i !== ici && traces.has(i)); });
        temps.textContent = t0 ? "⏱ " + Math.max(0, 60 - Math.floor((Date.now() - t0) / 1000)) + " s" : "⏱ 60 s (le temps part à ton premier pas)"; };
      const traces = new Set([0]);
      const va = d => { if(fini) return; if(murs[ici][d]){ grille.classList.remove("pl-laby-non"); void grille.offsetWidth; grille.classList.add("pl-laby-non"); return; }
        const j = voisin(ici, d); if(j < 0) return; if(!t0) t0 = Date.now(); ici = j; traces.add(j); pas++; dessine();
        if(ici === BUT){ fini = true; confettis(z, 40); termine(true, "🏆 Le trésor ! En " + pas + " pas."); } };
      [["⬆️", 0], ["⬅️", 3], ["⬇️", 2], ["➡️", 1]].forEach(([t, d]) => { const x = el("button", "pl-b", t); x.type = "button"; x.setAttribute("aria-label", ["Haut", "Droite", "Bas", "Gauche"][d]); x.addEventListener("click", () => va(d)); fleches.append(x); });
      const touche = ev => { const d = { ArrowUp: 0, ArrowRight: 1, ArrowDown: 2, ArrowLeft: 3 }[ev.key]; if(d === undefined || !z.isConnected) return; ev.preventDefault(); va(d); };
      document.addEventListener("keydown", touche);
      const chrono = setInterval(() => { if(!z.isConnected){ document.removeEventListener("keydown", touche); return clearInterval(chrono); } if(fini){ document.removeEventListener("keydown", touche); return clearInterval(chrono); } dessine();
        if(t0 && Date.now() - t0 >= 60000){ fini = true; clearInterval(chrono); document.removeEventListener("keydown", touche); termine(false, "⌛ Le temps est passé…"); } }, 250);
      dessine(); window.PL_LABY = { murs, N, va, ici: () => ici };   // pour les essais
      return;
    }
    if(jeu.t === "trois"){
      // Les trois pareils : échange deux pièces voisines ; trois pareilles ou plus en ligne disparaissent. 20 pièces en 60 s.
      const N = 6, BUT = 20, P = DECOR.filter((x, i) => i && i !== 10 && i !== 20 && i !== 30).filter((x, i, l) => l.indexOf(x) === i).slice(0, 5);
      const tire = () => P[Math.floor(Math.random() * P.length)];
      let g = [], choisie = -1, gagnees = 0, fini = false;
      const aligne = () => { const x = new Set();
        for(let r = 0; r < N; r++) for(let c = 0; c < N - 2; c++){ const k = r * N + c; if(g[k] && g[k] === g[k + 1] && g[k] === g[k + 2]) [k, k + 1, k + 2].forEach(i => x.add(i)); }
        for(let c = 0; c < N; c++) for(let r = 0; r < N - 2; r++){ const k = r * N + c; if(g[k] && g[k] === g[k + N] && g[k] === g[k + 2 * N]) [k, k + N, k + 2 * N].forEach(i => x.add(i)); }
        return x; };
      const tombe = () => { for(let c = 0; c < N; c++){ const col = []; for(let r = N - 1; r >= 0; r--) if(g[r * N + c]) col.push(g[r * N + c]); for(let r = N - 1, i = 0; r >= 0; r--, i++) g[r * N + c] = col[i] || tire(); } };
      do { g = Array.from({ length: N * N }, tire); } while(aligne().size);
      const grille = el("div", "pl-trois"), temps = el("p", "pl-vies");
      // Expliqué en trois gestes, avec un exemple (Vincent, 16/12/2026 : « pas clair au début, ils comprenaient pas »).
      const ex = el("div", "pl-trois-ex"), ex1 = P[0] || "🌲", ex2 = P[1] || "⛄";
      ex.append(...[ex1, ex1, ex2, ex1].map((x, k) => el("span", k === 2 ? "pl-ex-b" : k === 3 ? "pl-ex-a" : null, x)), el("b", null, " ➜ "), ...[ex1, ex1, ex1].map(x => el("span", "pl-ex-ok", x)), el("b", null, " 💥"));
      const aide = el("p", "pl-trois-aide", "👆 Clique une pièce.");
      b.append(el("h3", null, "💎 Les trois pareils"),
        (() => { const ol = el("ol", "pl-trois-regle"); ["Clique une pièce.", "Clique une de ses voisines qui brillent (à côté, pas en diagonale) : elles s'échangent.", "Trois pareilles en ligne disparaissent 💥. Fais-en disparaître " + BUT + " en 60 secondes !"].forEach(t => ol.append(el("li", null, t))); return ol; })(),
        ex, temps, aide, grille);
      let t0 = 0, dernierGeste = Date.now(); const montreTemps = () => { temps.textContent = (t0 ? "⏱ " + Math.max(0, 60 - Math.floor((Date.now() - t0) / 1000)) + " s" : "⏱ 60 s (le temps part à ton premier échange)") + " · " + Math.min(gagnees, BUT) + " sur " + BUT; };
      const voisins = (a, i) => Math.abs(a - i) === N || (Math.abs(a - i) === 1 && Math.floor(a / N) === Math.floor(i / N));
      const dessineG = (eclat, neuves) => { grille.replaceChildren(...g.map((x, i) => { const v = choisie >= 0 && i !== choisie && voisins(choisie, i);
        const c = el("button", "pl-piece" + (i === choisie ? " pl-choisie" : "") + (v ? " pl-voisine" : choisie >= 0 && i !== choisie ? " pl-loin" : "") + (eclat && eclat.has(i) ? " pl-eclat" : "") + (neuves && neuves.has(i) ? " pl-neuve-p" : ""), x);
        c.type = "button"; c.addEventListener("click", () => clic(i)); return c; })); montreTemps(); };
      const dit = t => { aide.textContent = t; aide.classList.remove("pl-dit"); void aide.offsetWidth; aide.classList.add("pl-dit"); };
      const resous = () => { let x = aligne(), tours = 0; while(x.size && tours < 20){ gagnees += x.size; x.forEach(i => { g[i] = ""; }); tombe(); x = aligne(); tours++; } };
      let occupe = false;
      const clic = i => {
        if(fini || occupe) return; dernierGeste = Date.now();
        if(choisie < 0 || i === choisie){ choisie = i === choisie ? -1 : i; dit(choisie < 0 ? "👆 Clique une pièce." : "👉 Maintenant, clique une voisine qui brille."); return dessineG(); }
        // Une pièce loin : elle devient la pièce choisie (avant, le premier clic disparaissait sans rien dire).
        if(!voisins(choisie, i)){ choisie = i; dit("👉 Clique une voisine qui brille : juste à côté."); return dessineG(); }
        const a = choisie; choisie = -1; occupe = true; if(!t0) t0 = Date.now();
        // L'échange se voit : les deux pièces glissent l'une vers l'autre.
        const ba = grille.children[a], bi = grille.children[i], dx = bi.offsetLeft - ba.offsetLeft, dy = bi.offsetTop - ba.offsetTop;
        [ba, bi].forEach(x => x.classList.add("pl-glisse-p")); ba.style.transform = "translate(" + dx + "px," + dy + "px)"; bi.style.transform = "translate(" + (-dx) + "px," + (-dy) + "px)";
        setTimeout(() => {
          [g[a], g[i]] = [g[i], g[a]];
          const x = aligne();
          if(!x.size){
            dessineG(); const ra = grille.children[a], ri = grille.children[i]; [ra, ri].forEach(y => y.classList.add("pl-non-p"));
            dit("🔁 Pas de trois pareils en ligne : les pièces reviennent.");
            return setTimeout(() => { [g[a], g[i]] = [g[i], g[a]]; occupe = false; dessineG(); }, 450);
          }
          dit("💥 Trois pareils ! Ils disparaissent.");
          dessineG(x);
          { const r0 = grille.children[[...x][0]]; if(r0){ const plus = el("span", "pl-plus-p", "+" + x.size); plus.style.left = r0.offsetLeft + "px"; plus.style.top = r0.offsetTop + "px"; grille.append(plus); setTimeout(() => plus.remove(), 900); } }
          setTimeout(() => { const avant = g.slice(); resous(); const neuves = new Set(); g.forEach((y, k) => { if(y !== avant[k] || x.has(k)) neuves.add(k); }); occupe = false; dessineG(null, neuves);
            if(gagnees >= BUT && !fini){ fini = true; confettis(z, 40); termine(true, "🏆 Bravo, " + BUT + " pièces !"); } }, 420);
        }, 230);
      };
      // Six secondes sans geste : une paire possible clignote doucement (Vincent, 16/12/2026 : améliorer la visibilité).
      const indice = () => { for(let k = 0; k < N * N; k++) for(const j of [k + 1, k + N]){ if(j >= N * N || !voisins(k, j)) continue; [g[k], g[j]] = [g[j], g[k]]; const ok = aligne().size; [g[k], g[j]] = [g[j], g[k]]; if(ok) return [k, j]; } return null; };
      const chrono = setInterval(() => { if(!z.isConnected || fini) return clearInterval(chrono); montreTemps();
        if(!occupe && choisie < 0 && Date.now() - dernierGeste > 6000 && !grille.querySelector(".pl-indice-p")){ const ij = indice(); if(ij) ij.forEach(k => grille.children[k] && grille.children[k].classList.add("pl-indice-p")); }
        if(t0 && Date.now() - t0 >= 60000){ fini = true; clearInterval(chrono); termine(false, "⌛ Le temps est passé…"); } }, 250);
      dessineG(); window.PL_TROIS = { g: () => g.slice(), N };   // pour les essais
      return;
    }
    // La course : le personnage saute (Espace, flèche du haut, clic ou doigt) par-dessus ce qui arrive. Trois vies.
    const DUREE = Math.max(1000, Number(jeu.ms) || 15000) + 3000, W = 720, H = 220, SOL = 180;
    const cv = el("canvas"); cv.width = W; cv.height = H;
    const vies = el("p", "pl-vies"), compte = el("p", "pl-compte", "3");
    b.append(el("h3", null, "🏃 La course du plateau"), el("p", null, "Saute par-dessus les obstacles : Espace, flèche du haut, ou clique. Tiens " + Math.round(DUREE / 1000) + " secondes avec au moins une vie !"), vies, compte, cv);
    const OBST = ["🌵", "🍄", "🔥", "📦", "🌲", "🧱"];
    let y = 0, vy = 0, obs = [], nVies = 3, touche = 0, t0 = 0, dernier = 0, prochain = 1400, fin = false;
    const montreVies = () => { vies.textContent = "❤️".repeat(nVies) + "🤍".repeat(3 - nVies); }; montreVies();
    const saute = () => { if(t0 && !fin && y === 0) vy = 13; };
    const clavier = ev => { if(ev.key === " " || ev.key === "ArrowUp"){ ev.preventDefault(); saute(); } };
    document.addEventListener("keydown", clavier); cv.addEventListener("pointerdown", saute);
    const ctx = cv.getContext("2d");
    const dessine = (t) => {
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = "#9bd27a"; ctx.fillRect(0, SOL + 18, W, H - SOL);
      ctx.font = "40px serif"; ctx.textBaseline = "bottom";
      ctx.globalAlpha = touche && Math.floor(t / 100) % 2 ? .3 : 1; ctx.fillText(perso || "🙂", 60, SOL + 18 - y); ctx.globalAlpha = 1;
      obs.forEach(o => ctx.fillText(o.e, o.x, SOL + 18));
      const reste = Math.max(0, DUREE - (t - t0));
      ctx.font = "bold 22px sans-serif"; ctx.fillStyle = "#1f2a33"; ctx.fillText("⏱ " + Math.ceil(reste / 1000) + " s", W - 110, 34);
    };
    const boucle = t => {
      if(!z.isConnected){ document.removeEventListener("keydown", clavier); return; }
      if(!t0){ t0 = t; dernier = t; }
      const dt = Math.min(50, t - dernier) / 16.7; dernier = t;
      vy -= .8 * dt; y = Math.max(0, y + vy * dt); if(y === 0) vy = Math.max(0, vy);
      const vitesse = (6 + (t - t0) / 2500) * dt;
      obs.forEach(o => { o.x -= vitesse; }); obs = obs.filter(o => o.x > -50);
      if(t - t0 > prochain){ obs.push({ x: W + 10, e: OBST[Math.floor(Math.random() * OBST.length)] }); prochain = t - t0 + 900 + Math.random() * 900; }
      if(touche && t - touche > 1200) touche = 0;
      if(!touche && obs.some(o => o.x < 92 && o.x > 30 && y < 34)){ nVies--; touche = t; montreVies(); }
      dessine(t);
      if(nVies <= 0 || t - t0 >= DUREE){
        fin = true; document.removeEventListener("keydown", clavier);
        const gagne = nVies > 0;
        compte.textContent = gagne ? "🏆 Bravo !" : "💥 Perdu…";
        return setTimeout(() => ferme({ ok: gagne }), 2400);
      }
      requestAnimationFrame(boucle);
    };
    let n = 3; dessine(0);
    const decompte = () => { if(!z.isConnected) return; if(n > 0){ compte.textContent = String(n); n--; return setTimeout(decompte, 700); } compte.textContent = "Partez !"; requestAnimationFrame(boucle); };
    decompte();
  }

  /** Le personnage évolue : une étoile après la première porte, une couronne après la seconde. */
  const insigne = (c, portes) => { const n = (portes || []).filter(p => c > p).length; return n >= 2 ? "👑" : n === 1 ? "⭐" : ""; };
  const css = `
.pl-fond{position:fixed;inset:0;z-index:90;overflow:auto;background:#fffdf7;color:#1f2a33;padding:14px clamp(10px,2vw,28px) 24px;font-family:inherit}
.pl-fond.pl-tableau{z-index:1000}
.pl-tete{display:flex;flex-wrap:wrap;gap:8px 18px;align-items:center;justify-content:space-between;margin-bottom:10px}
.pl-tete h2{margin:0;font-size:clamp(1.3rem,2.6vw,2.1rem)}
.pl-note{margin:0;font-weight:700;font-size:1.1rem}
.pl-boutons{display:flex;gap:8px;flex-wrap:wrap}
.pl-cg-clic{cursor:pointer;border-radius:10px;transition:background .15s}.pl-cg-clic:hover,.pl-cg-clic:focus{background:#fff4d6;outline:none}
.pl-cg-sos{background:#ffe9e0;animation:pl-sos 1.6s ease-in-out infinite}@keyframes pl-sos{50%{background:#ffc9b3}}
.pl-clan-grand li .pl-petit{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.pl-clan-grand li .pl-cg-btn{flex:none}.pl-cg-btn{margin-left:auto;padding:4px 12px;border-radius:999px;background:#2e7d3a;color:#fff;font-weight:800;font-size:.95rem}
.pl-aide-boite{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:2900;width:min(640px,92vw);max-height:86vh;overflow:auto;background:#fffdf6;border:5px solid #2e7d3a;border-radius:20px;padding:18px 22px;box-shadow:0 20px 60px #0007;font-size:1.15rem}
.pl-aide-boite .pl-aide-x{position:absolute;right:10px;top:10px;display:block;border:2px solid #2e7d3a;border-radius:999px;background:#fff;color:#1f2a33;width:2.2rem;height:2.2rem;font-size:1.2rem;line-height:1;cursor:pointer}
.pl-aide-boite .pl-aide-fin{display:block;margin:14px auto 0;font-size:1.1rem}
.pl-aide-q{font-size:1.5rem;font-weight:800;margin:.3em 0}.pl-aide-genre{margin:0;color:#555}
.pl-aide-f{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px}.pl-aide-f input{flex:1;min-width:12rem;font-size:1.1rem;padding:8px}
.pl-aide-mots{display:flex;flex-wrap:wrap;gap:6px}.pl-aide-mots button{font-size:1rem;padding:6px 10px}
.pl-dc-grand.pl-dc-dans{position:relative;inset:auto;background:none;padding:0;display:block}
.pl-gauche-dc > :not(.pl-dc-grand):not(.pl-bloc-clan):not(.pl-clan-grand){display:none}
.pl-plateau.pl-large{margin-top:18px}
.pl-corps.pl-corps-seul{grid-template-columns:minmax(0,1fr)}.pl-corps-seul > .pl-cote{width:min(100%,44rem);margin:0 auto}
.pl-plateau.pl-deplie{position:relative;z-index:2900;transform-origin:50% 50%;transition:transform .45s ease,box-shadow .45s ease}
.pl-plateau.pl-deplie-ouvert{box-shadow:0 0 0 100vmax #0008,0 20px 60px #000a;cursor:pointer}
.pl-pion.pl-hop{animation:pl-hop .34s ease}
@keyframes pl-hop{0%{transform:translateY(0)}45%{transform:translateY(-22px) scale(1.15)}100%{transform:translateY(0)}}
.pl-dc-actif > .pl-plateau.pl-large{display:none}
.pl-gauche{display:flex;flex-direction:column;gap:16px;min-width:0}
.pl-bloc-clan{display:grid;grid-template-columns:minmax(0,3fr) minmax(15rem,2fr);gap:14px;align-items:start}
.pl-bloc-d{display:flex;flex-direction:column;gap:12px}.pl-bloc-d .pl-chat-l{max-height:320px}
@media (max-width:1100px){.pl-bloc-clan{grid-template-columns:1fr}}
.pl-corps{display:grid;grid-template-columns:minmax(0,3fr) minmax(16rem,1fr);gap:20px;align-items:start}
@media (max-width:900px){.pl-corps{grid-template-columns:1fr}}
.pl-plateau{display:grid;grid-template-columns:repeat(${COLONNES},minmax(0,1fr));gap:6px}
.pl-plateau[data-monde]{position:relative;overflow:hidden;padding:10px;border-radius:18px}
.pl-plateau[data-monde]>*{position:relative;z-index:1}
.pl-plateau[data-monde] .pl-case:not(.pl-cachee):not(.pl-speciale):not(.pl-porte):not(.pl-depart):not(.pl-arrivee){background:#ffffffa8;backdrop-filter:blur(1px)}
.pl-plateau[data-monde] .pl-case.pl-cachee{opacity:.9}
.pl-plateau[data-monde]::before{content:"";position:absolute;inset:0;z-index:0;pointer-events:none}
.pl-plateau[data-monde="0"]{background:linear-gradient(180deg,#d8f0ff,#e9f7d8 45%,#bfe3a4)}
.pl-plateau[data-monde="1"]{background:linear-gradient(180deg,#cfeaff,#e8f6ff 50%,#b8dcf2)}
.pl-plateau[data-monde="1"]::before{background-image:radial-gradient(circle,#fff 0 2.5px,transparent 3.5px),radial-gradient(circle,#fff 0 1.6px,transparent 2.6px),radial-gradient(circle,#fffffff0 0 3.5px,transparent 4.5px);background-size:70px 70px,110px 110px,160px 160px;background-position:0 0,35px 20px,80px 60px;animation:pl-neige 14s linear infinite;opacity:.95}
@keyframes pl-neige{to{background-position:0 280px,35px 460px,80px 700px}}
.pl-plateau[data-monde="2"]{background:linear-gradient(180deg,#bfe9ff,#7cc8ec 55%,#4aa6d6)}
.pl-plateau[data-monde="3"]{background:radial-gradient(circle at 20% 20%,#3a3f8f,#141a3a 60%,#0a0d22)}
.pl-plateau[data-monde="3"]::before{background-image:radial-gradient(circle,#fff 0 1.2px,transparent 2px),radial-gradient(circle,#ffe9a8 0 1.6px,transparent 2.4px);background-size:90px 90px,130px 130px;background-position:10px 10px,60px 70px}
.pl-plateau[data-monde="4"]{background:linear-gradient(180deg,#c9f0c0,#86cf7a 55%,#4f9e48)}
@media (prefers-reduced-motion:reduce){.pl-plateau[data-monde]::before{animation:none}}
.pl-plateau.pl-sinueux{row-gap:28px;column-gap:10px;padding:16px 22px}
.pl-plateau.pl-sinueux.pl-long{row-gap:22px;column-gap:8px}
.pl-sinueux > .pl-case{width:80%;justify-self:center;translate:0 calc(var(--ond,0) * 1px);border-radius:24px;box-shadow:0 4px 0 #0000001f,0 6px 14px #00000014}
.pl-sinueux > .pl-case.pl-porte{border-radius:48% 48% 12px 12px / 34% 34% 12px 12px;border-width:4px}
.pl-sinueux > .pl-case.pl-depart,.pl-sinueux > .pl-case.pl-arrivee{border-radius:50%/42%;border-width:4px}
.pl-sinueux > .pl-case.pl-arrivee::after{content:"🏰";position:absolute;right:-8px;top:-26px;font-size:2.6em;filter:drop-shadow(0 3px 3px #0004);pointer-events:none}
.pl-large.pl-sinueux{row-gap:46px}.pl-large.pl-sinueux > .pl-case{width:74%;translate:0 calc(var(--ond,0) * 2.6px)}
.pl-sinueux .pl-case .pl-num{top:6px;left:14px;font-size:.85rem;background:#fffd;border-radius:8px;padding:0 6px;z-index:3}
.pl-sinueux > .pl-case.pl-depart{background:radial-gradient(circle at 50% 60%,#fffbe6,#ffd96a);border-color:#d79a12;border-style:solid}
.pl-sinueux > .pl-case.pl-depart .pl-num{left:50%;top:-14px;transform:translateX(-50%);font-size:1.15rem;font-weight:900;color:#7a4b00;background:#ffe9a8;border:2px solid #d79a12;padding:1px 12px;white-space:nowrap}
.pl-sinueux > .pl-case.pl-depart::before{content:"🚩";position:absolute;left:-6px;top:-22px;font-size:2.2em;filter:drop-shadow(0 3px 3px #0004);pointer-events:none;animation:pl-flotte 3s ease-in-out infinite}
.pl-sinueux > .pl-case.pl-arrivee{background:radial-gradient(circle at 50% 60%,#fffbe6,#ffd96a);border-color:#d79a12;border-style:solid}
.pl-sinueux > .pl-case.pl-arrivee .pl-num{font-size:1rem;font-weight:900}
.pl-route,.pl-route-deco{position:absolute !important;left:0;top:0;z-index:0 !important;pointer-events:none;overflow:visible}
.pl-route-deco{width:100%;height:100%}
.pl-route path{fill:none;stroke-linecap:round;stroke-linejoin:round}
.pl-route-bord{stroke:#7a5a2e88;stroke-width:30}.pl-route-sol{stroke:#f6e7c4;stroke-width:22}.pl-route-pas{stroke:#a0783f;stroke-width:4;stroke-dasharray:3 13}
.pl-sinueux > .pl-case.pl-cachee{opacity:1 !important}
.pl-route-deco span{position:absolute;transform:translate(-50%,-50%);font-size:clamp(1.4rem,3vw,2.6rem);opacity:.8;filter:drop-shadow(0 3px 2px #0003);animation:pl-flotte 4s ease-in-out infinite}
.pl-plateau.pl-long{grid-template-columns:repeat(${COLONNES_LONG},minmax(0,1fr));gap:4px}
.pl-plateau.pl-long .pl-case{min-height:clamp(2.9rem,6vw,4.8rem)}
/* Au tableau, les sept rangées tiennent dans la hauteur de l'écran, au-dessus du bandeau (23/12/2026). */
.pl-tableau .pl-plateau.pl-sinueux.pl-long{row-gap:clamp(8px,1.7vh,22px);padding-block:10px}.pl-tableau .pl-plateau.pl-long .pl-case{min-height:clamp(2.7rem,calc((100vh - 33.5rem)/7),6.4rem)}
.pl-case{position:relative;min-height:clamp(3.6rem,8.5vw,6.4rem);border:2px solid #cfc6ad;border-radius:12px;background:#fff;padding:14px 3px 3px;display:flex;flex-wrap:wrap;gap:0 1px;align-content:center;justify-content:center;line-height:1.05}
.pl-case .pl-num{position:absolute;top:1px;left:5px;font-size:.7rem;font-weight:700;color:#6b6453}
.pl-case.pl-depart,.pl-case.pl-arrivee{background:#fff3c9;border-color:#e3a922}
.pl-case.pl-porte{border-color:#8a5a2b;border-width:3px;background:#f3e3cf}
.pl-pastilles{letter-spacing:1px;font-size:.85em}
.pl-av{width:1.5em;height:1.5em;vertical-align:middle;display:inline-block}.pl-pion.pl-a-av{line-height:1}.pl-perso{display:inline-block;line-height:1}
.pl-at-boite.pl-px-ed{display:grid;grid-template-columns:auto minmax(260px,1fr);gap:18px;align-items:start;max-width:980px}
.pl-px-grille{display:grid;grid-template-columns:repeat(16,1fr);width:min(62vh,440px);aspect-ratio:1;background:repeating-conic-gradient(#e9e9ee 0 25%,#fff 0 50%) 0 0/12.5% 12.5%;border:3px solid #2a2230;border-radius:6px;touch-action:none;user-select:none;cursor:crosshair}
.pl-px-grille div{box-shadow:inset 0 0 0 .5px #0000001f}
.pl-px-d{display:flex;flex-direction:column;gap:8px}.pl-px-explique{margin:0 44px 0 0;background:#eef6ff;border-radius:10px;padding:8px 10px}
.pl-px-outils{display:flex;flex-wrap:wrap;gap:6px}.pl-px-outils .pl-pris{background:#ffe58a;border-color:#b8860b}
.pl-px-pal{display:grid;grid-template-columns:repeat(8,30px);gap:5px}.pl-px-pal button{width:30px;height:30px;border:2px solid #fff;border-radius:7px;box-shadow:0 0 0 1px #0004;cursor:pointer;padding:0}.pl-px-pal .pl-pris{box-shadow:0 0 0 3px #2a2230;transform:scale(1.12)}
.pl-px-cost{display:flex;gap:8px}.pl-px-cost button{width:64px;height:64px;padding:3px;border:2px solid #ccc;border-radius:10px;background:#fff;font-size:1.4rem;cursor:pointer}.pl-px-cost .pl-pris{border-color:#7b4fc4;box-shadow:0 0 0 2px #7b4fc4}.pl-px-cost svg,.pl-px-vue svg{width:100%;height:100%}
.pl-px-vue{width:96px;height:96px;align-self:center}
@media (max-width:760px){.pl-at-boite.pl-px-ed{grid-template-columns:1fr}.pl-px-grille{width:min(88vw,440px)}}
.pl-px-reset{position:fixed;z-index:3200;box-shadow:0 6px 20px #0005}
.pl-atelier{position:fixed;inset:0;z-index:3100;background:#1f2a33cc;display:flex;align-items:center;justify-content:center;padding:10px}
.pl-at-boite{background:#fffdf7;border:5px solid #7b4fc4;border-radius:20px;padding:14px 18px;width:min(980px,98vw);max-height:96vh;overflow:auto;display:grid;grid-template-columns:220px 1fr;gap:16px}
.pl-at-vue{display:flex;flex-direction:column;align-items:center;gap:10px}.pl-at-vue .pl-av{width:200px;height:200px;background:radial-gradient(#fff,#efe7ff);border-radius:50%;border:4px solid #7b4fc4}
.pl-at-lignes{display:grid;gap:8px}.pl-at-ligne{display:flex;align-items:center;gap:6px;flex-wrap:wrap}.pl-at-ligne > b{width:2em;font-size:1.5rem;text-align:center}
.pl-at-ligne button{border:3px solid transparent;border-radius:12px;background:#fff;padding:2px;cursor:pointer;line-height:0}.pl-at-ligne button .pl-av{width:44px;height:44px}
.pl-at-ligne button.pl-pris{border-color:#7b4fc4;background:#efe7ff}.pl-at-pastille{display:inline-block;width:30px;height:30px;border-radius:50%;border:2px solid #0002}
.pl-choix-clan button.pl-complet{opacity:.55;filter:grayscale(.8);cursor:not-allowed}
.pl-at-boite{position:relative}.pl-at-x{position:absolute;top:8px;right:10px;width:44px;height:44px;border-radius:50%;border:3px solid #7b4fc4;background:#fff;font-size:1.3rem;cursor:pointer;z-index:2}.pl-at-x:hover{background:#efe7ff}
.pl-at-extras{grid-column:1/-1;border-top:2px dashed #d9cfb8;padding-top:10px;display:flex;flex-direction:column;gap:8px}
.pl-at-actions{display:flex;flex-direction:column;gap:8px;width:100%}.pl-at-actions button{font-size:1.1rem}
@media (max-width:700px){.pl-at-boite{grid-template-columns:1fr}}
.pl-case.pl-terr{box-shadow:inset 0 0 0 4px var(--terr);background:color-mix(in srgb,var(--terr) 26%,#fff) !important;transition:background .8s}
.pl-terr-dr{position:absolute;left:4px;bottom:4px;font-size:.8em;animation:pl-flotte 2.5s ease-in-out infinite}@keyframes pl-flotte{50%{transform:rotate(-8deg)}}
.pl-case.pl-porte{position:relative}.pl-cadenas{position:absolute;right:-6px;top:-10px;font-size:1.9em;filter:drop-shadow(0 2px 2px #0005);animation:pl-cadenas 2.4s ease-in-out infinite;pointer-events:none;z-index:2}
@keyframes pl-cadenas{0%,70%,100%{transform:rotate(0)}75%{transform:rotate(-14deg)}80%{transform:rotate(12deg)}85%{transform:rotate(-8deg)}90%{transform:rotate(5deg)}}
.pl-pion.pl-devant{animation:pl-pietine 1.1s ease-in-out infinite}@keyframes pl-pietine{0%,100%{transform:translateY(0)}50%{transform:translateY(-5px)}}
.pl-enigme{border:5px solid #e0a800;background:#fff8df;box-shadow:0 0 0 6px #ffe58a;animation:pl-en-brille 2.4s ease-in-out infinite}@keyframes pl-en-brille{50%{box-shadow:0 0 0 12px #ffe58a88}}@media (prefers-reduced-motion:reduce){.pl-enigme{animation:none}}.pl-en-titre{margin:0 0 6px;font-size:1.4rem;font-weight:900;text-align:center}.pl-enigme .pl-en-q{font-size:1.5rem;font-weight:800}.pl-en-ind p{margin:4px 0;padding:6px 10px;border-radius:10px;background:#fff;font-size:1.15rem;display:flex;align-items:center;gap:6px}.pl-en-ind .pl-en-mien{border:2px solid #2e7d3a}.pl-en-ind .pl-en-gagne{border:2px dashed #7b4fc4}.pl-en-ind .pl-en-gagne svg,.pl-en-ind .pl-en-gagne span:first-child{width:28px;height:28px}.pl-en-va{display:block;width:100%;background:#e0a800 !important;border-color:#e0a800 !important;color:#1f2a33 !important;font-size:1.15rem}.pl-point-x{position:absolute;right:14px;top:12px;width:2.6rem;height:2.6rem;border-radius:999px;border:3px solid #7b4fc4;background:#fff;color:#1f2a33;font-size:1.4rem;line-height:1;cursor:pointer;z-index:1}.pl-point-revoir{position:fixed;right:24px;bottom:24px;z-index:2800}.pl-terminer{margin-left:12px}.pl-en-scene{display:flex;align-items:flex-end;gap:14px;justify-content:center;margin:4px 0 10px;flex-wrap:wrap}
.pl-en-porte{position:relative;width:86px;height:118px;border-radius:44px 44px 6px 6px;background:repeating-linear-gradient(90deg,#9b6a3a 0 20px,#8a5a2b 20px 22px);border:5px solid #5d3a18;box-shadow:inset 0 0 0 3px #b98552}
.pl-en-porte b{position:absolute;left:50%;top:52%;transform:translate(-50%,-50%);font-size:2.6rem;animation:pl-cadenas 2.4s ease-in-out infinite}
.pl-en-porte.pl-ouvre{animation:pl-ouvre 1s ease-out forwards}@keyframes pl-ouvre{to{transform:perspective(400px) rotateY(-75deg);opacity:.3}}
.pl-en-la{display:flex;gap:4px;font-size:2rem}.pl-en-la span{animation:pl-pietine 1.1s ease-in-out infinite}.pl-en-la span:nth-child(2n){animation-delay:.3s}
.pl-en-route{display:flex;flex-direction:column;gap:2px;font-size:.95rem;color:#5d3a18}.pl-en-route span{white-space:nowrap}
.pl-en-q{font-size:1.4rem;font-weight:900;margin:4px 0}.pl-en-ind{display:grid;gap:6px;margin:6px 0}
.pl-en-ind p{margin:0;background:#fff8c9;border:2px dashed #c9a227;border-radius:10px;padding:8px 10px;font-size:1.2rem;font-weight:700;transform:rotate(-.6deg)}
.pl-en-ind p.pl-en-membre{display:flex;align-items:center;gap:6px;flex-wrap:wrap;transform:none}.pl-en-membre.pl-en-pas{background:#f1eee4;border-color:#bbb;color:#6b6257;font-weight:600}
.pl-en-membre.pl-en-moi{border-style:solid;border-color:#e0a800}.pl-en-montre{display:block;width:100%;font-size:1.2rem;margin:6px 0}
.pl-en-autres{font-size:1.4rem;letter-spacing:4px}.pl-en-f{display:flex;gap:8px;margin-top:8px}.pl-en-f input{flex:1;font-size:1.3rem;padding:6px;text-transform:uppercase}
.pl-en-f button{font-size:1.2rem}.pl-en-secours{font-weight:800;color:#8a5a2b}.pl-en-non{animation:pl-secoue .45s}@keyframes pl-secoue{25%{transform:translateX(-8px)}50%{transform:translateX(8px)}75%{transform:translateX(-4px)}}
.pl-case.pl-porte.pl-ouverte{background:#d8efd9;border-color:#2e7d3a}
.pl-case.pl-apres{background:#f1eee4}
.pl-pion{font-size:clamp(1rem,2vw,1.7rem)}
.pl-pion.pl-moi{font-size:clamp(1.5rem,3vw,2.4rem);filter:drop-shadow(0 0 4px #e3a922);animation:pl-saute 1.2s ease-in-out infinite}
@keyframes pl-saute{0%,100%{transform:translateY(0)}50%{transform:translateY(-4px)}}
@media (prefers-reduced-motion:reduce){.pl-pion.pl-moi{animation:none}}
.pl-cote{display:grid;gap:14px}
.pl-action{font-size:1.15rem;box-shadow:0 0 0 4px #ffe9a8}
.pl-action .pl-q{font-size:1.35rem}
.pl-action input,.pl-action button{font-size:1.15rem}
.pl-aide{background:#fff3c9;border:2px solid #e3a922;border-radius:10px;padding:8px 10px;font-weight:700}
.pl-action.pl-focus{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);width:min(42rem,92vw);max-height:88vh;overflow:auto;z-index:1100;font-size:1.35rem;box-shadow:0 0 0 100vmax #1f2a3388,0 12px 40px #0006}
.pl-action.pl-focus .pl-q{font-size:1.8rem}
.pl-action.pl-vif{border-width:3px;box-shadow:0 0 0 4px #2bb5a033,0 8px 24px #0002;animation:pl-glisse .5s ease-out}.pl-action.pl-vif .pl-q{font-size:1.35rem}.pl-action.pl-vif .pl-voir{display:none}
.pl-voir{float:right;margin:0 0 6px 8px;padding:4px 10px;border-radius:8px;border:2px solid #cfc6ad;background:#fff;font-size:.95rem;cursor:pointer}
.pl-role{margin:0;padding:6px 10px;border-radius:10px;background:#eef6ff;border:2px solid #1f8fc4;font-weight:700}
.pl-role p{margin:0}
.pl-podium{display:flex;align-items:flex-end;justify-content:center;gap:14px;margin:10px 0}.pl-marche{flex:1;max-width:300px;display:flex;flex-direction:column;align-items:center;gap:4px;text-align:center;animation:pl-glisse .8s ease-out}.pl-marche b{font-size:1.3rem}.pl-gens{margin:0;font-size:.95rem}.pl-medaille{font-size:2.6rem}.pl-socle{width:100%;border-radius:10px 10px 0 0;background:var(--pl-clan);color:#fff;font-weight:900;font-size:2rem;display:grid;place-items:center}.pl-rang1 .pl-socle{height:120px}.pl-rang2 .pl-socle{height:80px}.pl-rang3 .pl-socle{height:55px}
.pl-role-grand .pl-mini-boite{font-size:1.25rem;text-align:center;animation:pl-glisse .6s ease-out}.pl-role-grand h2{font-size:2rem;margin:.2em 0}.pl-role-grand .pl-role-choix{justify-content:center}.pl-role-grand .pl-role-choix button{font-size:1.3rem;padding:10px 16px}
.pl-plus{border-top:1px dashed #cfc6ad;padding-top:8px}
.pl-plus>summary{cursor:pointer;font-weight:700;color:#5b6873}
.pl-plus[open]{display:grid;gap:10px}
.pl-carte{border:2px solid #cfc6ad;border-radius:12px;padding:10px 12px;background:#fff}
.pl-carte h3{margin:0 0 6px;font-size:1.1rem}
.pl-carte p{margin:4px 0}
.pl-jauge{height:18px;border-radius:9px;background:#eee6d2;overflow:hidden}
.pl-jauge span{display:block;height:100%;background:#2e7d3a;transition:width .6s}
.pl-fil{list-style:none;margin:0;padding:0;display:grid;gap:6px;font-size:1.15rem}
.pl-fil li{padding:6px 10px;border-radius:8px;background:#f0ece0}
.pl-fil li:first-child{background:#ffe9a8;font-weight:700}
.pl-persos{display:grid;grid-template-columns:repeat(auto-fill,minmax(3.4rem,1fr));gap:8px;max-width:44rem}
.pl-persos button{font-size:2rem;padding:6px 0;border:2px solid #cfc6ad;border-radius:12px;background:#fff;cursor:pointer}
.pl-persos button:hover:not(:disabled),.pl-persos button:focus-visible{border-color:#e3a922;background:#fff3c9}
.pl-persos button:disabled{opacity:.25;cursor:not-allowed}
.pl-defi{border:3px solid var(--pl-genre,#5b6873);border-radius:14px;padding:12px 14px;background:#fff}
.pl-retour.pl-dans{margin:0 0 10px;font-size:clamp(1.15rem,2.4vw,1.6rem);font-weight:800}
.pl-sujet{margin:10px 0 6px;font-size:clamp(1.6rem,3.2vw,2.4rem);font-weight:800;color:var(--pl-genre,#5b6873);line-height:1.15}
.pl-genre{display:inline-block;padding:2px 10px;border-radius:999px;background:var(--pl-genre,#5b6873);color:#fff;font-weight:700;font-size:.95rem}
.pl-defi .pl-q{font-size:1.25rem;font-weight:700;margin:10px 0}
.pl-mises{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px}
.pl-defi .pl-mises button{flex:1 1 8rem;font-size:1.1rem;padding:12px 10px;background:#fff;color:#1f2a33;border:3px solid var(--pl-genre,#5b6873);border-radius:12px}
.pl-defi .pl-mises button:hover:not(:disabled),.pl-defi .pl-mises button:focus-visible{background:#fff3c9}
.pl-mises small{display:block;font-weight:400;font-size:.9rem}
.pl-mise{display:inline-block;margin-left:6px;font-weight:700}
.pl-jeu{border:3px solid #7b4fc4;border-radius:14px;padding:12px 14px;background:linear-gradient(135deg,#f3ecff,#fff5fa);text-align:center}
.pl-jeu button{font:inherit;font-weight:800;font-size:1.25rem;padding:10px 22px;border-radius:999px;border:0;background:#7b4fc4;color:#fff;cursor:pointer;animation:pl-pulse 1.1s ease-in-out infinite}
@keyframes pl-pulse{50%{transform:scale(1.08);box-shadow:0 0 0 8px #7b4fc433}}
.pl-clan-grand .pl-mini-boite{max-width:min(720px,94vw);font-size:1.2rem}.pl-clan-grand .pl-clan h3{font-size:1.8rem;text-align:center}.pl-clan-grand .pl-emblemes button,.pl-clan-grand .pl-choix-clan button{font-size:2.2rem;padding:10px 16px}.pl-clan-grand.pl-entre .pl-mini-boite{animation:pl-glisse .6s ease-out}
.pl-replie{animation:pl-replie .9s ease-out}@keyframes pl-replie{0%{transform:translate(-35vw,25vh) scale(2.2);opacity:.2}100%{transform:none;opacity:1}}
.pl-cg-enc{background:#c2337a;color:#fff;border-color:#c2337a;margin-left:6px;white-space:nowrap}
.pl-bande-clic{cursor:pointer}.pl-bande-plus{font-size:.8em;opacity:.75;margin-left:auto}
.pl-clan.pl-vote{text-align:center}.pl-clan.pl-vote .pl-vote-titre{font-size:2.2rem;margin:.2em 0}.pl-vote-sous{font-size:1.2rem;font-weight:700;opacity:.8}
.pl-clan-grand .pl-clan.pl-vote .pl-emblemes{display:grid;grid-template-columns:repeat(3,1fr);gap:12px}.pl-clan-grand .pl-clan.pl-vote .pl-emblemes button{font-size:3.4rem;padding:14px}
.pl-cles-clan{text-align:center;margin:6px 0}.pl-cles-r{font-size:2rem;margin:0;letter-spacing:4px}.pl-cle-la{display:inline-block;animation:pl-pose .4s ease-out}.pl-cle-vide{opacity:.5}.pl-cles-t{font-weight:800;margin:2px 0}
.pl-mini{position:fixed;inset:0;z-index:1200;background:#1f2a33e6;display:flex;align-items:center;justify-content:center;padding:12px}
.pl-mini-boite{background:#fffdf7;border-radius:18px;padding:16px 18px;max-width:min(760px,96vw);width:100%;box-shadow:0 12px 40px #0008;animation:pl-entre .45s cubic-bezier(.2,1.4,.5,1)}
@keyframes pl-entre{from{transform:scale(.4) rotate(-6deg);opacity:0}}
.pl-mini h3{margin:0 0 6px;font-size:1.5rem}
.pl-mini canvas{width:100%;height:auto;border-radius:12px;background:#e9f6ff;touch-action:manipulation;cursor:pointer;display:block}
.pl-mini .pl-vies{font-size:1.4rem;margin:6px 0}
.pl-mini .pl-compte{font-size:3rem;font-weight:900;text-align:center;margin:8px 0}
.pl-ligne{margin:10px 0}
.pl-ligne p{margin:0 0 4px;font-weight:700}
.pl-lettres{display:flex;gap:4px;flex-wrap:wrap}
.pl-lettres input{width:2.2rem;height:2.4rem;text-align:center;font:inherit;font-size:1.3rem;font-weight:800;text-transform:uppercase;border:2px solid #7b4fc4;border-radius:6px}
.pl-lettres input:disabled{background:#efe7ff;color:#1f2a33}
.pl-mini .pl-b{font:inherit;font-weight:800;padding:10px 18px;border-radius:10px;border:0;background:#7b4fc4;color:#fff;cursor:pointer;margin-top:8px}
.pl-paires{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;max-width:28rem}
.pl-scene{pointer-events:auto;cursor:pointer;position:fixed;inset:0;width:100vw;height:100vh;z-index:2960;display:flex;flex-direction:column;align-items:center;justify-content:center;overflow:hidden;background:linear-gradient(#0d1b4a,#3a5aa8 60%,#9cc4ff);opacity:0;transition:opacity .4s}
.pl-scene.pl-scene-trou{background:linear-gradient(#bfe3ff,#e8f6ff 60%,#c9e7b0)}
.pl-scene.pl-scene-ouverte{opacity:1}
.pl-scene-titre{position:absolute;top:8%;font-size:2.4rem;font-weight:800;color:#fff;text-shadow:0 3px 8px #0008;margin:0}
.pl-scene-trou .pl-scene-titre{color:#5a2d00;text-shadow:0 2px 4px #fff}
.pl-scene-sol{position:absolute;bottom:0;left:0;right:0;height:22%;background:#6a8f3c;border-top:6px solid #4f6e2a}
.pl-scene-etoiles{position:absolute;top:22%;font-size:2rem;letter-spacing:2rem;opacity:.8}
.pl-scene-fusee{position:absolute;bottom:20%;display:flex;flex-direction:column;align-items:center;transition:transform 3s cubic-bezier(.5,0,.8,.6)}
.pl-scene-engin{font-size:7rem;transform:rotate(-45deg);line-height:1}
.pl-scene-fusee .pl-scene-heros{font-size:3.5rem;margin-bottom:-1.2rem;z-index:1}
.pl-scene-flamme{font-size:3rem;transform:rotate(180deg);opacity:0;transition:opacity .4s}
.pl-scene-fusee.pl-tremble{animation:pl-tremble .12s linear infinite}
.pl-scene-fusee.pl-decolle{transform:translateY(-120vh)}
.pl-scene-fusee.pl-tremble .pl-scene-flamme,.pl-scene-fusee.pl-decolle .pl-scene-flamme{opacity:1}
.pl-scene-fumee{position:absolute;bottom:18%;font-size:4rem;opacity:0;transition:opacity 1s,transform 3s}
.pl-scene-fumee.pl-fume{opacity:.9;transform:scale(1.8)}
@keyframes pl-tremble{0%{translate:-3px 0}50%{translate:3px 1px}100%{translate:-2px -1px}}
.pl-scene-trou{position:absolute;bottom:14%;left:50%;width:220px;height:70px;margin-left:-110px;border-radius:50%;background:radial-gradient(#000 55%,#3b2410 75%,#6a8f3c00 76%);z-index:1}
.pl-scene-trou .pl-scene-heros{position:absolute;bottom:22%;left:15%;font-size:5rem;z-index:2;transition:transform 1.5s ease-in-out}
.pl-scene-heros.pl-marche{transform:translateX(calc(35vw - 2.5rem))}
.pl-scene-heros.pl-tombe{transform:translateX(calc(35vw - 2.5rem)) translateY(90px) rotate(-200deg) scale(.6);transition:transform 1.2s cubic-bezier(.5,0,1,.5)}
.pl-scene-heros.pl-recule{transform:translateX(5vw) rotate(-12deg);transition:transform 1.8s ease-out}
.pl-scene-prison,.pl-scene-libre{background:linear-gradient(#5d6673,#8f99a6 60%,#6a8f3c)}
.pl-scene-etoile.pl-scene,.pl-scene.pl-scene-etoile{background:linear-gradient(#20124d,#6b3fa0 60%,#6a8f3c)}
.pl-scene.pl-scene-de{background:linear-gradient(#ffe9b0,#fff6dc 60%,#6a8f3c)}
.pl-scene-de .pl-scene-titre{color:#5a2d00;text-shadow:0 2px 4px #fff}
.pl-scene-heros.pl-centre{position:absolute;bottom:22%;left:50%;margin-left:-3rem;font-size:6rem;transition:transform .8s}
.pl-scene-heros.pl-triste{transform:rotate(8deg) translateY(10px)}
.pl-scene-heros.pl-saute{animation:pl-scene-saut .9s ease-out 2}
@keyframes pl-scene-saut{50%{transform:translateY(-90px) scale(1.15)}}
.pl-scene-heros.pl-brille{filter:drop-shadow(0 0 25px #ffe066) drop-shadow(0 0 12px #fff)}
.pl-scene-barreaux{position:absolute;left:50%;bottom:20%;width:240px;height:260px;margin-left:-120px;background:repeating-linear-gradient(90deg,#2b2b2b 0 14px,#0000 14px 46px);border-top:16px solid #2b2b2b;transform:translateY(-120vh);transition:transform 1.3s cubic-bezier(.6,0,.9,.4)}
.pl-scene-barreaux.pl-baisses{transform:none}
.pl-scene-libre .pl-scene-barreaux{transition:transform 1.6s ease-in}
.pl-scene-cadenas{position:absolute;left:50%;bottom:calc(20% + 110px);margin-left:-2rem;font-size:4rem}
.pl-scene-etoile{position:absolute;top:-20%;left:50%;margin-left:-3rem;font-size:6rem;transition:top 2.2s cubic-bezier(.3,1.4,.6,1),transform 2.2s;transform:rotate(0)}
.pl-scene-etoile.pl-pose{top:28%;transform:rotate(720deg)}
.pl-scene-d6{position:absolute;top:30%;left:50%;margin-left:-3.5rem;width:7rem;text-align:center;font-size:7rem;line-height:7rem}
.pl-scene-d6.pl-roule{animation:pl-scene-roule .9s ease-in-out infinite}
.pl-scene-d6.pl-chiffre{background:#fff;border:5px solid #333;border-radius:20px;font-weight:900;color:#222;font-size:5rem}
@keyframes pl-scene-roule{0%{transform:perspective(500px) translateY(0) rotateX(0) rotateZ(0)}25%{transform:perspective(500px) translateY(-70px) rotateX(120deg) rotateZ(25deg)}50%{transform:perspective(500px) translateY(0) rotateX(220deg) rotateZ(-15deg) scale(1.05,.92)}75%{transform:perspective(500px) translateY(-35px) rotateX(300deg) rotateZ(10deg)}100%{transform:perspective(500px) translateY(0) rotateX(360deg) rotateZ(0)}}
.pl-clan-grand{border:4px solid var(--pl-clan,#5b6873);border-radius:16px;padding:12px 16px;background:#fff;font-size:1.25rem}
.pl-clan-grand h3{margin:0 0 8px;font-size:1.6rem}.pl-clan-grand ul{list-style:none;margin:0;padding:0}
.pl-clan-grand li{display:flex;flex-wrap:nowrap;align-items:center;gap:6px 12px;padding:4px 0;border-bottom:1px dashed #ddd}
.pl-clan-grand li.pl-attendu{font-weight:700}.pl-clan-grand li.pl-fini{opacity:.75}
.pl-cg-perso{font-size:1.8rem}.pl-cg-aide p{margin:8px 0}
.pl-attente-go{border-color:#2e7d3a;background:#eef9ec}.pl-go{font-size:1.3rem;padding:10px 18px}
:fullscreen .pl-fond{position:fixed;inset:0;overflow:auto}
.pl-para{border:3px dashed #7a3cf0;border-radius:16px;background:#f5efff;padding:10px 14px;margin:10px 0;text-align:center;font-size:1.05em}.pl-para p{font-size:1.25em;font-weight:700;margin:4px 0}.pl-para-pose{border-style:solid;animation:pl-para-tombe .9s ease-out}.pl-para-t{font-weight:700;margin:10px 0 4px}.pl-para-f{flex-wrap:wrap}.pl-para-f input{flex:1 1 14rem}.pl-para-tab{margin:6px 0 0;font-weight:700;font-size:1.1em}.pl-para-chute{animation:pl-para-tombe 1.2s ease-out}
@keyframes pl-para-tombe{from{transform:translateY(-120px) rotate(-6deg);opacity:0}60%{transform:translateY(0) rotate(4deg);opacity:1}to{transform:none}}
@media (prefers-reduced-motion:reduce){.pl-para-pose,.pl-para-chute{animation:none}}
.pl-arcade{border-color:#e3a922;background:#fff8e1}.pl-arcade-l{display:flex;flex-wrap:wrap;gap:.4rem}
.pl-carte-jeu{font-size:2rem;aspect-ratio:1;border:3px solid #7b4fc4;border-radius:12px;background:#efe7ff;cursor:pointer;transition:transform .25s}
.pl-carte-jeu.pl-retournee{background:#fff;transform:rotateY(180deg) scaleX(-1)}
.pl-carte-jeu.pl-vue{background:#e3f6e0;border-color:#2e7d3a}
.pl-trois{display:grid;grid-template-columns:repeat(6,1fr);gap:6px;width:min(30rem,90vw);margin:0 auto;position:relative}
.pl-trois .pl-piece{font-size:2rem}
.pl-piece.pl-indice-p{animation:pl-brille-p 1.2s ease-in-out infinite;border-color:#e3a922}
.pl-plus-p{position:absolute;font-weight:900;font-size:1.8rem;color:#c2337a;pointer-events:none;animation:pl-plus-p .9s ease-out forwards}@keyframes pl-plus-p{0%{transform:translateY(0);opacity:1}100%{transform:translateY(-50px);opacity:0}}
.pl-piece{font-size:1.6rem;aspect-ratio:1;border:2px solid #cfc6ad;border-radius:8px;background:#fff;cursor:pointer;padding:0}
.pl-piece{transition:transform .22s ease,opacity .2s}
.pl-piece.pl-choisie{border-color:#7b4fc4;background:#efe7ff;transform:scale(1.12);box-shadow:0 0 0 4px #7b4fc455}
.pl-piece.pl-voisine{border-color:#2e9d4a;background:#eafbe9;animation:pl-brille-p .8s ease-in-out infinite}
.pl-piece.pl-loin{opacity:.4}
@keyframes pl-brille-p{50%{box-shadow:0 0 0 5px #2e9d4a66;transform:scale(1.06)}}
.pl-piece.pl-eclat{background:#ffe9a8;animation:pl-eclat-p .42s ease-in forwards}
@keyframes pl-eclat-p{0%{transform:scale(1.15)}60%{transform:scale(1.35) rotate(12deg);opacity:1}100%{transform:scale(0);opacity:0}}
.pl-piece.pl-neuve-p{animation:pl-tombe-p .35s ease-out}
@keyframes pl-tombe-p{0%{transform:translateY(-40px);opacity:0}100%{transform:none;opacity:1}}
.pl-piece.pl-non-p{animation:pl-non-p .4s ease-in-out}
@keyframes pl-non-p{25%{transform:translateX(-5px)}75%{transform:translateX(5px)}}
.pl-trois-regle{margin:4px 0 6px;padding-left:1.4em;font-size:1.05rem}.pl-trois-regle li{margin:2px 0}
.pl-trois-ex{display:flex;justify-content:center;align-items:center;gap:4px;font-size:1.5rem;margin:4px 0 8px}.pl-trois-ex span{border:2px solid #cfc6ad;border-radius:8px;padding:0 4px;background:#fff}
.pl-trois-ex .pl-ex-a,.pl-trois-ex .pl-ex-b{border-color:#2e9d4a;background:#eafbe9}.pl-trois-ex .pl-ex-ok{background:#ffe9a8}
.pl-trois-aide{font-weight:800;font-size:1.2rem;color:#4b2a8a;margin:4px 0}.pl-trois-aide.pl-dit{animation:pl-glisse .4s ease-out}
.pl-idee{margin-top:10px;text-align:right}
.pl-clan{border-color:#7b4fc4;background:#f7f2ff}
.pl-chut{font-weight:800;color:#5b3fa0;margin:4px 0}
.pl-cf-cols{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:14px;margin:12px 0}
.pl-cf-col{border:5px solid var(--pl-clan);border-radius:18px;padding:10px;min-height:140px;background:#fff;display:flex;flex-direction:column;gap:6px}
.pl-cf-col h3{margin:0 0 4px;font-size:1.2em;color:var(--pl-clan)}.pl-cf-sur,.pl-cf-choix .pl-cf-col{background:#fff6d6;cursor:pointer}
.pl-cf-eleve{display:flex;align-items:center;gap:6px;border:2px solid #ddd;border-radius:12px;background:#fafafa;padding:4px 8px;font-size:.9em;cursor:grab;text-align:left}
.pl-cf-eleve .pl-perso{font-size:1.5em}.pl-cf-eleve .pl-av{width:1.5em;height:1.5em}.pl-cf-sel{border-color:#e0a800;background:#fff3b0;box-shadow:0 0 0 3px #ffe58a}
.pl-cf-sans{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-top:6px}
.pl-point{position:fixed;inset:6% 10%;z-index:2800;background:#fffdf6;border:6px solid #7b4fc4;border-radius:24px;padding:24px 36px;box-shadow:0 20px 60px #0007;overflow:auto;font-size:clamp(1.1rem,2.4vw,2rem)}
.pl-point h2{margin:0 0 12px}
.pl-ile-btn{margin-left:auto}.pl-ile-podium{display:block;width:min(11rem,100%);margin:0 auto}.pl-ile-podium .il-vig{border:0;padding:0;background:none}.pl-ile-podium .il-vig figcaption{display:none}.pl-ile-plein{background:#fff3c4;border-color:#e8b400;animation:pl-ile-pouls 1.6s ease-in-out infinite}@keyframes pl-ile-pouls{50%{transform:scale(1.06)}}
.pl-ile-la > .pl-tete,.pl-ile-la > .pl-corps-tout{visibility:hidden}.pl-ile-la .pl-corps-tout *,.pl-ile-la .pl-corps-tout *::before,.pl-ile-la .pl-corps-tout *::after,.pl-corps-tout[inert] *,.pl-corps-tout[inert] *::before,.pl-corps-tout[inert] *::after{animation-play-state:paused!important}
.pl-ile-temps{margin:0 0 8px;font-weight:700}.pl-ile-fen .pl-chat{margin-top:12px}.pl-ile-fen .pl-chat-l{max-height:18vh}
.pl-ile-fen{position:fixed;inset:0;z-index:2950;background:#f4fbff;padding:16px 24px;overflow:auto}.pl-ile-fermer{position:absolute;top:14px;right:20px;z-index:1}.pl-ile-fen .il-ed > div + div{padding-top:46px}
.pl-roles-bilan{display:flex;flex-wrap:wrap;gap:14px}.pl-role-clan{flex:1 1 220px;border:4px solid var(--pl-clan);border-radius:16px;padding:10px 14px}.pl-role-clan p{margin:4px 0;font-size:.8em}
.pl-ecran-nav{display:flex;align-items:center;justify-content:center;gap:18px;margin-top:18px}.pl-ecran-pts{letter-spacing:4px;color:#7b4fc4}
.pl-ecran-neuf{animation:pl-ecran .5s ease-out}.pl-aide-recue{background:#fff6d6;border:2px solid #e8b400;border-radius:12px;padding:8px 10px;margin:6px 0}.pl-aide-recue .pl-b{margin-left:6px}.pl-muet{margin-left:6px;border:0;background:none;cursor:pointer;opacity:.5}.pl-muet:hover{opacity:1}.pl-point-poste{position:fixed;inset:4vh 4vw;z-index:2900;overflow:auto;box-shadow:0 10px 40px #0008}.pl-deja,.pl-deja *{animation:none !important}@keyframes pl-ecran{from{opacity:0;transform:translateX(40px)}to{opacity:1;transform:none}}
.pl-bandeau{position:fixed;left:0;right:0;bottom:0;z-index:2700;background:#1f2933ee;color:#fff;font-size:clamp(1.1rem,2.2vw,1.9rem);font-weight:700;padding:10px 24px;text-align:center;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.pl-bandeau span{display:inline-block}.pl-tableau{padding-bottom:64px}.pl-bande-in{animation:pl-bande 1.2s ease-out}@keyframes pl-bande{from{opacity:0}to{opacity:1}}
.pl-porte-cles{position:absolute;left:4px;right:4px;bottom:4px;background:#fffdf6e6;border-radius:8px;padding:2px 4px;font-size:.78em;text-align:center;z-index:2}
.pl-porte-cles b{display:block;white-space:nowrap}.pl-pk-j{display:block;height:7px;background:#e6dccb;border-radius:4px;overflow:hidden}.pl-pk-j i{display:block;height:100%;background:#d9a400;transition:width .6s}
.pl-point ol{margin:0;padding-left:1.4em}
.pl-point li{margin:8px 0}
.pl-point .pl-petit{font-size:.7em;color:#5b6873}
.pl-drapeau.pl-grand{font-size:1.3em}
.pl-drapeau{display:inline-block;min-width:1.6em;text-align:center;border-radius:4px 10px 10px 4px;padding:1px 4px;color:#fff;background:#5b6873;font-size:.95em;line-height:1.3}
.pl-pion{position:relative}
/* Des personnages vivants (Vincent, 16/12/2026 : « plus drôle, les animaux plus vivants ») : ils se dandinent doucement,
   chacun à son rythme, sautent au survol, et les personnages dessinés clignent des yeux. */
.pl-case .pl-pion,.pl-cg-clic .pl-perso{display:inline-block;transform-origin:50% 90%;animation:pl-vie 2.8s ease-in-out infinite}
.pl-case .pl-pion:nth-child(3n+1){animation-duration:2.4s;animation-delay:-.7s}.pl-case .pl-pion:nth-child(3n+2){animation-duration:3.1s;animation-delay:-1.6s}
.pl-case .pl-pion:hover{animation:pl-hop .5s ease-out}
@keyframes pl-vie{0%,100%{transform:translateY(0) rotate(0)}25%{transform:translateY(-3px) rotate(-5deg)}50%{transform:translateY(0) rotate(0)}75%{transform:translateY(-2px) rotate(5deg)}}
@keyframes pl-hop{0%{transform:translateY(0) scale(1)}40%{transform:translateY(-12px) scale(1.15,.9)}70%{transform:translateY(0) scale(.95,1.08)}100%{transform:none}}
.pl-yeux{transform-box:fill-box;transform-origin:center;animation:pl-cligne 4.5s infinite}
@keyframes pl-cligne{0%,94%,100%{transform:scaleY(1)}97%{transform:scaleY(.1)}}
@media (prefers-reduced-motion:reduce){.pl-case .pl-pion,.pl-yeux,.pl-cg-clic .pl-perso{animation:none}}
.pl-pion .pl-fanion{position:absolute;left:-6px;bottom:-4px;font-size:.45em;min-width:0;padding:0 2px;border-radius:2px 6px 6px 2px;box-shadow:0 0 0 1px #fff}
.pl-emblemes{display:flex;gap:4px;flex-wrap:nowrap;margin-top:6px}
.pl-emblemes button{flex:1 1 0;min-width:0;font-size:1.15rem;padding:3px 2px;border-radius:10px;border:3px solid #d9cdf2;background:#fff;cursor:pointer}
.pl-emblemes button.pl-choisi{border-color:#7b4fc4;background:#efe7ff}
.pl-emblemes small{display:block;font-size:.75rem}
.pl-clans{list-style:none;margin:6px 0 0;padding:0;display:grid;grid-template-columns:1fr;gap:4px}
.pl-clans li{border:2px solid #d9cdf2;border-radius:10px;padding:2px 8px;background:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:.95em}
.pl-clans li.pl-mien{border-color:#7b4fc4;box-shadow:0 0 0 2px #7b4fc433}
.pl-choix-clan{display:flex;gap:8px;flex-wrap:wrap;margin-top:8px}
.pl-choix-clan button{flex:1 1 7rem;font:inherit;font-size:1.1rem;font-weight:700;padding:10px;border-radius:12px;border:3px solid #7b4fc4;background:#fff;cursor:pointer}
.pl-choix-clan button:disabled{opacity:.45;cursor:default}
.pl-dc{border:3px solid #c9661a;border-radius:14px;padding:10px 12px;background:#fff7ec}
.pl-dc h3{margin:0 0 4px}
.pl-pause-aide{border:5px solid #1f8fc4;background:#eef6ff}.pl-pause-aide h3{font-size:1.5rem;margin:0 0 6px}.pl-pause-aide-l{display:flex;flex-wrap:wrap;gap:8px;margin:8px 0}.pl-pause-aide .pl-b{margin:4px 6px 0 0}
.pl-besoin{margin:8px 0;padding:10px 12px;border-radius:14px;background:#eef6ff;border:3px solid #1f8fc4;display:flex;flex-wrap:wrap;gap:8px;align-items:center}.pl-besoin p{margin:0;width:100%;font-weight:800;font-size:1.1rem}.pl-besoin-b{display:inline-flex;align-items:center;gap:6px}.pl-besoin-b .pl-perso svg{width:28px;height:28px}
.pl-attente-aide{margin:6px 0;padding:8px 12px;border-radius:12px;background:#fff6d6;border:2px dashed #e0a800;font-weight:700}
.pl-chat-vu{animation:pl-chat-vu 1.2s ease-out 2}@keyframes pl-chat-vu{0%{box-shadow:0 0 0 0 #2e7d3acc}100%{box-shadow:0 0 0 14px #2e7d3a00}}
.pl-chat{border:3px solid #2e7d3a;border-radius:14px;padding:8px 10px;background:#f2fbf0}.pl-chat h3{margin:0 0 4px}.pl-chat-l{max-height:220px;overflow:auto;display:grid;gap:4px;margin-bottom:6px}.pl-chat-m{background:#fff;border-radius:10px;padding:4px 8px}.pl-chat-m.pl-moi{background:#dff3dc}.pl-chat-f{display:flex;gap:6px}.pl-chat-f input{flex:1;font:inherit;padding:6px}.pl-demande{margin-left:6px}
.pl-dc-barres{display:grid;gap:8px;margin:10px 0}.pl-dc-barre{background:#eee3d0;border-radius:10px;overflow:hidden;position:relative;height:42px}.pl-dc-barre span{position:absolute;left:10px;top:8px;font-weight:800;z-index:1}.pl-dc-plein{height:100%;transition:width 1.6s ease-out;opacity:.75}
.pl-dc-bandeau{position:fixed;left:50%;top:8px;transform:translateX(-50%);z-index:2900;background:#c9661a;color:#fff;font-weight:900;font-size:clamp(1.1rem,2.6vw,1.8rem);padding:8px 18px;border-radius:14px;box-shadow:0 6px 20px #0006;animation:pl-glisse .6s ease-out}
.pl-repr{text-align:center}.pl-repr h2{font-size:clamp(1.8rem,4vw,2.8rem);margin:.3em 0}.pl-repr-t{font-size:1.4rem;font-weight:800;margin:0}.pl-repr-n{font-size:3rem;font-weight:900;color:#c9661a;margin:.1em 0 0}
body:has(.pl-dc-grand) :is(.pl-scene,.pl-voyage,.pl-mini,.pl-atelier,.pl-ile-fen,.pl-toasts,.pl-annonce,.pl-aide-boite){visibility:hidden}
.pl-dc-grand{position:fixed;inset:0;background:#2a1a0e;overflow:auto;display:flex;align-items:center;justify-content:center;padding:12px}
.pl-dc-boite{background:#fff7ec;border:6px solid #c9661a;border-radius:22px;padding:18px 22px;max-width:min(820px,96vw);width:100%;font-size:1.25rem;box-shadow:0 14px 50px #000a}
.pl-dc-boite .pl-dc{border:0;background:none;padding:0}.pl-dc-boite .pl-q{font-size:1.6rem;font-weight:800}.pl-dc-boite input{font-size:1.4rem;padding:8px}.pl-dc-boite button{font-size:1.3rem}
.pl-dc-chrono{float:right;font-weight:900;font-size:1.4rem;margin:0;color:#c9661a}
.pl-dc-props{display:grid;gap:6px;margin:10px 0}.pl-dc-prop{display:flex;align-items:center;gap:10px;background:#fff;border:2px solid #eadbc4;border-radius:12px;padding:6px 10px}
.pl-dc-prop.pl-vote{border-color:#2f8f4e;background:#effaf2}.pl-dc-px{font-weight:800;flex:1}.pl-dc-pqui{color:#777;font-size:.9em}
.pl-dc-pouce{min-width:4.2em}.pl-dc-choisir{background:#c9661a;color:#fff;border:0;border-radius:10px;padding:4px 10px}
.pl-dc-f{display:flex;gap:8px;margin:8px 0}.pl-dc-f input{flex:1}.pl-dc-cap{border-top:2px dashed #c9661a;padding-top:10px}
.pl-dc-parti{font-size:1.4rem;font-weight:800}.pl-dc-sol{font-size:1.5rem;font-weight:900}
.pl-dc-titre{text-align:center;font-weight:900;font-size:clamp(1.8rem,5vw,3.2rem);margin:0;color:#c9661a;animation:pl-dc-roule 1.2s ease-out}.pl-dc-titre.pl-calme{border:0;background:none;font-size:1.6rem;animation:none}
.pl-dc-entree{display:flex;justify-content:center;gap:18px;margin:10px 0}.pl-dc-entree>*{animation:pl-dc-drapeau .8s ease-out both}
@keyframes pl-dc-roule{0%{transform:scale(.2) rotate(-12deg);opacity:0}60%{transform:scale(1.15) rotate(3deg);opacity:1}100%{transform:none}}
@keyframes pl-dc-drapeau{0%{transform:translateY(-120px);opacity:0}100%{transform:none;opacity:1}}
.pl-idee button.pl-env{font:inherit;font-weight:700;font-size:1rem;padding:6px 12px;border:2px dashed #7b4fc4;border-radius:10px;background:#f4efff;color:#4b2f8a;cursor:pointer}
.pl-idee textarea{width:100%;min-height:4rem;font:inherit;border:2px solid #7b4fc4;border-radius:8px;padding:6px}
.pl-annonce.pl-super{background:linear-gradient(90deg,#7b4fc4,#c2337a,#e3a922);color:#fff}
.pl-defi form{display:flex;gap:8px;flex-wrap:wrap}
.pl-defi input{flex:1 1 12rem;font:inherit;font-size:1.15rem;padding:8px 10px;border:2px solid #1f2a33;border-radius:8px}
.pl-defi button,.pl-fond .pl-b{font:inherit;font-weight:700;padding:8px 14px;border-radius:8px;border:2px solid #1f2a33;background:#1f2a33;color:#fff;cursor:pointer}
.pl-fond .pl-b.pl-vide{background:#fff;color:#1f2a33}
.pl-retour{margin:8px 0 0;font-weight:700}
.pl-retour.pl-ok{color:#2e6b34}.pl-retour.pl-non{color:#a33a1f}
.pl-erreur{color:#a33a1f;font-weight:700}
.pl-case .pl-decor{position:absolute;right:4px;bottom:2px;font-size:clamp(.9rem,1.6vw,1.4rem);opacity:.55}
.pl-case.pl-speciale{background:#fff3c9;border-color:#e3a922}
.pl-case .pl-decor.pl-icone{opacity:1;font-size:clamp(1.1rem,2vw,1.7rem)}
.pl-fond:not(.pl-tableau) .pl-pion:not(.pl-moi){cursor:pointer}
.pl-fond:not(.pl-tableau) .pl-pion:not(.pl-moi):hover{filter:drop-shadow(0 0 5px #c2337a)}
.pl-mots-bulle{position:fixed;z-index:2960;width:min(22rem,92vw);box-shadow:0 10px 30px #0004;animation:pl-rep-in .25s ease-out}
.pl-mots-bulle .pl-mots-nom{font-size:1.4em;margin-right:2em;background:#ffe3f0;border-radius:10px;padding:4px 10px;display:inline-block}
.pl-mots-bulle .pl-mots-x{position:absolute;top:6px;right:6px;margin:0;padding:2px 8px}
.pl-pion .pl-toi{position:absolute;left:50%;top:-1.15em;transform:translateX(-50%);font:700 .42em/1.4 system-ui,sans-serif;color:#fff;background:var(--pl-moi-c,#e3a922);border-radius:999px;padding:0 .6em;white-space:nowrap;pointer-events:none;box-shadow:0 1px 3px #0004}
.pl-pion.pl-moi{position:relative;border-radius:50%;box-shadow:0 0 0 3px var(--pl-moi-c,#e3a922),0 0 14px 4px color-mix(in srgb,var(--pl-moi-c,#e3a922) 55%,transparent)}
.pl-mots{border:2px solid #c2337a;border-radius:12px;padding:10px 12px;background:#fff5fa}
.pl-mots p{margin:0 0 8px;font-weight:700}
.pl-mots button{font:inherit;font-weight:700;margin:3px 4px 3px 0;padding:6px 10px;border-radius:999px;border:2px solid #c2337a;background:#fff;color:#1f2a33;cursor:pointer}
.pl-mots button:hover:not(:disabled){background:#ffe3f0}
.pl-toasts{pointer-events:none;position:fixed;left:14px;bottom:14px;z-index:3150;display:grid;gap:8px;max-width:min(26rem,80vw)}
.pl-toast{padding:10px 14px;border-radius:12px;background:#c2337a;color:#fff;font-weight:700;font-size:1.15rem;box-shadow:0 6px 20px #0005;animation:pl-glisse .5s ease-out}
.pl-etat{margin:0;padding:8px 12px;border-radius:10px;background:#fff3c9;font-weight:700}
.pl-case.pl-cachee{background:repeating-linear-gradient(45deg,#e9e3d0,#e9e3d0 8px,#f1ecdc 8px,#f1ecdc 16px);border-style:dashed}
.pl-case.pl-cachee .pl-mystere{font-size:clamp(1.1rem,2.2vw,1.9rem);opacity:.45}
.pl-case.pl-cadeau-ferme .pl-mystere{opacity:1;animation:pl-balance 1.6s ease-in-out infinite}
.pl-case.pl-neuve{animation:pl-decouvre .9s ease-out}
@keyframes pl-decouvre{0%{transform:rotateY(90deg) scale(.8);background:#ffd54d}60%{transform:rotateY(0) scale(1.08);background:#ffe9a8}100%{transform:none}}
@keyframes pl-balance{0%,100%{transform:rotate(-8deg)}50%{transform:rotate(8deg)}}
.pl-acc{font-size:.55em;vertical-align:top;margin-left:-.2em}
.pl-aide-moi{position:absolute;top:-.55em;left:-.3em;font-size:.6em;animation:pl-pulse 1s ease-in-out infinite}
.pl-role-choix{display:flex;flex-wrap:wrap;gap:6px;margin-top:6px}.pl-role-choix button{font:inherit;font-size:1.05rem;padding:6px 12px;border-radius:10px;border:2px solid #1f8fc4;background:#fff;cursor:pointer}
.pl-role-choix button:disabled{opacity:.45;cursor:default}
.pl-role-choix button.pl-choisi{background:#fff3c9;border-color:#e3a922}
.pl-qui summary{cursor:pointer;font-weight:800}
.pl-qui-liste{columns:2;margin:6px 0 0;padding-left:0;list-style:none;font-size:1.05rem}
.pl-qui-liste li{break-inside:avoid;padding:2px 0}
.pl-cap,.pl-escales{border-radius:14px;border:2px solid #34716f;background:#edf9f7;color:#163d41;padding:10px 13px;line-height:1.35;min-width:0}
.pl-cap{align-self:start;display:grid;gap:6px}
.pl-cap>div{display:flex;flex-wrap:wrap;justify-content:space-between;gap:4px}
.pl-cap progress{display:block;width:100%;height:13px;border:0;border-radius:8px;overflow:hidden;accent-color:#14766f;background:#cee4e0}
.pl-cap progress::-webkit-progress-bar{background:#cee4e0}
.pl-cap progress::-webkit-progress-value{background:#14766f}
.pl-cap>span{font-size:.92rem}.pl-cap-ok{background:#fff5cc;border-color:#a96b15;color:#5a390a}
.pl-escales{margin:12px 0}.pl-escales summary{font-weight:bold;cursor:pointer;padding:5px}
.pl-escales summary:focus-visible,.pl-escales button:focus-visible{outline:3px solid #ae4210;outline-offset:2px}
.pl-esc-nav,.pl-esc-outils{display:flex;flex-wrap:wrap;gap:7px;justify-content:center}
.pl-escales .pl-b{margin:0;padding:7px 10px;min-height:44px;min-width:44px;font-size:1rem;white-space:normal;overflow-wrap:anywhere;max-width:100%}
.pl-escales .pl-esc-ok::after{content:" ✓"}
.pl-escales .pl-b[aria-pressed=true]{color:white;background:#115f58;border-color:#115f58}
.pl-esc-jeu{margin-top:12px;padding:12px;border-radius:12px;background:white;text-align:center}
.pl-esc-scene{margin:8px auto;font-size:1.4rem;line-height:1.4;font-weight:700}
.pl-esc-carte{display:grid;grid-template-columns:repeat(3,1fr);gap:3px;max-width:156px}
.pl-esc-carte span{border-radius:6px;background:#e6f4f3;padding:4px}
.pl-esc-retour:not(:empty){margin-top:10px;font-weight:600}
.pl-case.pl-escale{border-style:dashed;border-color:#14766f}
.pl-case.pl-escale .pl-decor{opacity:1}
#sq-pl:has(.pl-escales) .pl-case.pl-escale{cursor:pointer}
#sq-pl:has(.pl-escales) .pl-case.pl-escale:hover{outline:3px solid #14766f}
.pl-regles{margin-top:12px}.pl-regles ul{columns:2 320px;column-gap:28px}.pl-regles li{break-inside:avoid}
.pl-regles summary{cursor:pointer;font-weight:800}
.pl-regles ul{margin:6px 0 0;padding-left:1.1em}.pl-regles li{margin:4px 0}
.pl-roles-tab{margin:10px 0;padding:10px 14px;border-radius:14px;background:#f3eeff;border:2px solid #d9cdf2}.pl-roles-tab h3{margin:0 0 6px}
.pl-roles-liste{display:grid;grid-template-columns:repeat(auto-fit,minmax(14rem,1fr));gap:8px}.pl-role-tab{display:flex;flex-direction:column;gap:2px;background:#fff;border-radius:10px;padding:6px 10px}.pl-role-tab b{font-size:1.15em}
.pl-role-grand h2{font-size:2.4rem;margin:.2em 0}.pl-role-phrase{font-size:1.3rem;font-weight:700}
.pl-corps.pl-que-defi{grid-template-columns:minmax(0,1fr)}.pl-que-defi > .pl-gauche{display:none}.pl-que-defi > .pl-cote{width:min(100%,46rem);margin:0 auto}.pl-que-defi > .pl-cote > :is(.pl-bande-clic,.pl-role-badge,.pl-plus,.pl-idee,.pl-aide){display:none}.pl-que-defi .pl-action{font-size:1.25rem}.pl-que-defi .pl-action .pl-q{font-size:1.6rem}
.pl-chut .pl-mini-boite{text-align:center;animation:pl-glisse .5s ease-out}.pl-chut-g{font-size:5rem;margin:0}.pl-chut h2{font-size:2.2rem;margin:.2em 0}.pl-chut p{font-size:1.3rem}.pl-averti .pl-mini-boite{border:5px solid #d9822b}
.pl-calme{border:3px solid #7d8bb5;background:#f2f4fb}.pl-calme-t{font-size:2rem;font-weight:800;text-align:center}.pl-moment{font-size:1.2rem}.pl-moment .pl-go{font-size:1.3rem;padding:12px 18px}
.pl-pion-menu{position:fixed;z-index:4000;display:flex;flex-direction:column;gap:6px;background:#fff;border-radius:12px;padding:8px;box-shadow:0 8px 24px #0004}
.pl-joueurs-g{display:grid;grid-template-columns:repeat(auto-fill,minmax(8.5rem,1fr));gap:10px;max-height:60vh;overflow:auto;margin:8px 0 12px}.pl-joueur{position:relative;display:flex;flex-direction:column;align-items:center;gap:4px;border:2px solid #d8d2c2;border-radius:12px;padding:8px;background:#fff}.pl-joueur-moi{border-color:#e3a922;background:#fff8d6}.pl-joueur-perso{font-size:3rem;line-height:1}.pl-joueur-perso svg{width:4rem;height:4rem}.pl-joueur-n{font-weight:700;text-align:center}.pl-joueur-clan{position:absolute;top:6px;right:6px}.pl-tu-aides{border-color:#1f8fc4!important;background:#eef6ff}.pl-tu-aides-t{font-size:1.5rem;margin:6px 0}.pl-que-defi > .pl-cote:has(.pl-retour.pl-dans) > .pl-retour:not(.pl-dans){display:none}.pl-pool.pl-pool-plat{border:0;background:none;padding:0;margin:4px 0 0}.pl-tu-aides .pl-besoin p{width:auto}.pl-pool-plat .pl-pool-q{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin:6px 0;padding:6px 10px}.pl-pool-plat .pl-pool-q .pl-aide-q{flex:1 1 14rem;margin:0}.pl-pool-plat .pl-pool-qui{white-space:nowrap}.pl-tu-aides .pl-besoin{display:block;margin:0;border:0;padding:0;background:none;box-shadow:none}.pl-tu-aides .pl-pret:disabled{display:none}.pl-pool-plat .pl-pool-q{flex-wrap:nowrap}.pl-pool-plat .pl-pool-qui{flex:0 0 auto}.pl-pool-plat .pl-pool-q .pl-aide-q{min-width:0}.pl-pool-plat .pl-pool-q .pl-b{flex:0 0 auto}.pl-chat-petit .pl-chat-f{display:flex;gap:6px}.pl-chat-petit .pl-chat-f input{min-width:0;flex:1}.pl-tu-aides .pl-etat{font-size:.95rem;margin:6px 0}@media (min-width:1000px){.pl-corps.pl-que-defi > .pl-cote{display:grid;grid-template-columns:minmax(0,1fr) 19rem;gap:0 16px;align-items:start;width:min(100%,72rem)}.pl-que-defi > .pl-cote > *{grid-column:1}.pl-que-defi > .pl-cote > .pl-chat-petit{grid-column:2;grid-row:1 / span 8}}.pl-chat-petit .pl-chat-l{max-height:7.5em}.pl-laby{display:grid;grid-template-columns:repeat(9,2.6rem);grid-template-rows:repeat(9,2.6rem);margin:8px auto;width:max-content;background:#fffdf3;border:3px solid #26344a}.pl-lc{border:0 solid #26344a;display:flex;align-items:center;justify-content:center;font-size:1.6rem;cursor:pointer}.pl-lc-pas{background:#ffe9a8}.pl-lc-moi{background:#bfe6ff}.pl-laby-non{animation:pl-laby-non .25s}@keyframes pl-laby-non{25%{transform:translateX(-4px)}75%{transform:translateX(4px)}}.pl-laby-f{display:flex;justify-content:center;gap:8px}.pl-laby-f .pl-b{font-size:1.4rem;padding:4px 14px}.pl-ar-bandeau{font-size:1.6rem!important;font-weight:800;background:#7a1f1f!important;color:#fff!important}.pl-ar .pl-dc-boite{border-color:#b8321f!important;background:linear-gradient(#fff6e8,#ffe3cf)}.pl-ar .pl-dc-titre{color:#b8321f;letter-spacing:.08em}.pl-ar-regle{font-weight:700;margin:4px 0}.pl-ar-res{font-size:1.2rem;font-weight:700;margin:4px 0}.pl-ar-duels{display:flex;flex-direction:column;gap:10px;margin:10px 0}.pl-ar-duel{display:flex;align-items:center;justify-content:center;gap:14px;flex-wrap:wrap}.pl-ar-clan{font-size:1.7rem;font-weight:800;border:4px solid #888;border-radius:14px;padding:6px 14px;background:#fff}.pl-ar-gagne{background:#fff3b0;transform:scale(1.08)}.pl-ar-vs{font-size:2rem}.pl-ar-chrono{font-size:2.4rem;font-weight:800;margin:6px 0}.pl-ar-b{background:#b8321f!important;color:#fff!important}.pl-enquete{border:4px solid #2f7d5b;border-radius:16px;background:#eefaf3;padding:10px 14px}.pl-enquete h3{margin:0 0 4px;font-size:1.5rem}.pl-enq-lien{display:inline-block;margin:6px 0;text-decoration:none;background:#2f7d5b!important;color:#fff!important}.pl-enq-f{display:flex;gap:8px}.pl-enq-f input{flex:1;min-width:0;font-size:1.1rem;padding:6px 8px}.pl-enq-chrono{font-weight:700;margin:6px 0 0}.pl-fig{display:flex;justify-content:center;margin:6px 0}.pl-fig svg{width:min(13rem,60%);height:auto;max-height:9rem}.pl-fig-drapeau img{max-width:min(13rem,70%);max-height:7rem;border:1px solid #bbb;border-radius:4px;box-shadow:0 1px 4px #0003}.pl-fig-petit{margin:0;flex:0 0 auto}.pl-fig-petit svg,.pl-fig-petit img{max-height:4.5rem!important;width:auto!important}.pl-chut-b{background:#6b4bb8!important;color:#fff!important;font-size:1.15em}.pl-chut-carte{text-align:center;border:5px solid #6b4bb8!important;background:#f3efff}.pl-chut-carte .pl-chut-g{font-size:6rem;margin:0;line-height:1.1}.pl-chut-carte h2{font-size:2rem;margin:6px 0}.pl-consigne{font-size:1.1rem;font-weight:700;background:#fff8d6;border:3px solid #e0b400;border-radius:12px;padding:6px 10px;margin:0 0 8px}.pl-pool{border:3px solid #1f8fc4;border-radius:14px;padding:8px 10px;background:#eef6ff;margin-top:10px}.pl-pool h3{margin:0 0 6px}.pl-pool-clan{display:flex;flex-wrap:wrap;gap:4px 12px;font-size:.9rem;margin-bottom:6px}.pl-pool-h{font-weight:700;color:#b04a00}.pl-pool-q{background:#fff;border:2px solid #9cc8e6;border-radius:10px;padding:6px 8px;margin:6px 0}.pl-pool-q .pl-aide-q{font-size:1.15rem;margin:4px 0}.pl-pool-qui{margin:0;font-weight:700}.pl-pool-moi{font-weight:700;color:#1f6b2a;margin:4px 0}.pl-role-badge{margin:6px 0;border:2px solid #c9d8ee;border-radius:12px;background:#f4f8ff;padding:4px 10px}.pl-role-badge summary{cursor:pointer;font-weight:800}.pl-role-badge p{margin:6px 0}.pl-role-badge .pl-role{border:0;background:none;padding:0;margin:0}
.pl-fait-img{display:block;width:96px;height:96px;margin:6px auto;animation:pl-rep-in .6s ease-out}
.pl-pret:disabled{animation:none !important;background:#c9d1cb !important;border-color:#c9d1cb !important;box-shadow:none !important;color:#3d4a42 !important;cursor:wait;font-size:1.2rem}   /* il attend : calme (Vincent, 16/12/2026) */
.pl-pret{display:block;width:100%;font-size:1.6rem;padding:16px 22px;margin-top:10px;border-radius:16px;background:#2e7d3a !important;border-color:#2e7d3a !important;color:#fff !important;box-shadow:0 6px 0 #1d5426;animation:pl-pulse 1.4s ease-in-out infinite}
.pl-tresor{border-color:#1f6fb5;background:#eef6ff}
.pl-belle{border-color:#e3a922;background:#fff8e1}
.pl-belle .pl-q{font-style:italic;margin:.3em 0}
.pl-belle-grand{font-size:1.6em;line-height:1.3}.pl-belle-qui{font-weight:700;color:#7a5a00}
.pl-belle-rep{font-size:1.8em;font-weight:800;color:#1f6f3a;margin:.4em 0;animation:pl-rep-in .7s ease-out both}
.pl-heros{display:flex;flex-wrap:wrap;gap:1em;justify-content:center;margin-top:.6em}
.pl-heros-1{display:flex;flex-direction:column;align-items:center;gap:.2em;animation:pl-rep-in .8s ease-out both}
.pl-heros-av{font-size:3.2em;line-height:1}.pl-heros-av .pl-av{width:1.3em;height:1.3em}.pl-heros-1 strong{font-size:1.3em}
@keyframes pl-rep-in{from{opacity:0;transform:scale(.6) translateY(10px)}to{opacity:1;transform:none}}
.pl-skin{display:inline-flex;align-items:center;justify-content:center;border-radius:50%;padding:.12em;line-height:1}
.pl-skin-or{background:radial-gradient(circle,#fff6c2,#f2c230);box-shadow:0 0 8px 2px #f2c230}
.pl-skin-feu{background:radial-gradient(circle,#ffe08a,#ff7a1a 60%,#d62a0a);box-shadow:0 -4px 10px 2px #ff7a1a;animation:pl-sk-feu 1s ease-in-out infinite alternate}
.pl-skin-glace{background:radial-gradient(circle,#ffffff,#bfe9ff 55%,#6cc6f0);box-shadow:0 0 8px 2px #9edcff}
.pl-skin-arc{background:conic-gradient(#ff5a5a,#ffb84d,#ffe94d,#6ee06e,#4db8ff,#9a6bff,#ff5a5a);animation:pl-sk-tour 4s linear infinite}
.pl-skin-nuit{background:radial-gradient(circle at 30% 30%,#fff 1px,transparent 2px),radial-gradient(circle at 70% 60%,#fff 1px,transparent 2px),#1f2a5a;box-shadow:0 0 8px 2px #5b6fd6}
.pl-skin-foret{background:radial-gradient(circle,#d8f5c0,#5bb04a 70%);box-shadow:0 0 0 3px #2f7a2a}
.pl-skin-pixel{border-radius:4px;background:repeating-conic-gradient(#7ad35b 0 25%,#5aa83c 0 50%) 0 0/8px 8px;box-shadow:0 0 0 3px #3b2a1a}
.pl-skin-neon{background:#111;box-shadow:0 0 6px 2px #23f0ff,0 0 12px 4px #ff2ee6;animation:pl-sk-neon 1.4s ease-in-out infinite alternate}
.pl-skin-lave{background:radial-gradient(circle,#ffcf4d,#e0401a 60%,#3a1a10);box-shadow:0 0 10px 3px #e0401a}
.pl-skin-bulle{background:radial-gradient(circle at 35% 30%,#fff,#cdeeff 45%,#9ad3f5 80%);box-shadow:inset 0 0 6px #fff,0 0 6px 1px #9ad3f5;animation:pl-sk-bulle 2s ease-in-out infinite}
@keyframes pl-sk-feu{to{box-shadow:0 -6px 14px 4px #ffb21a}}@keyframes pl-sk-tour{to{filter:hue-rotate(360deg)}}
@keyframes pl-sk-neon{to{box-shadow:0 0 10px 4px #23f0ff,0 0 18px 6px #ff2ee6}}@keyframes pl-sk-bulle{50%{transform:translateY(-3px)}}
.pl-cg-obj{margin:8px 0;padding:8px 10px;border-radius:12px;background:#fff8e1;border:2px solid #e3a922;display:flex;flex-direction:column;gap:4px}
.pl-cg-barre{height:12px;border-radius:6px;background:#eee;overflow:hidden}.pl-cg-barre i{display:block;height:100%;background:linear-gradient(90deg,#f6c445,#e38b22);transition:width .6s}
.pl-gestes{display:flex;flex-wrap:wrap;gap:10px;justify-content:center;margin:10px 0}
.pl-geste{display:flex;flex-direction:column;align-items:center;min-width:120px;max-width:170px;padding:10px 12px;border-radius:14px;background:#fff;border:2px solid #e3a922;box-shadow:0 2px 0 #c98f10;animation:pl-geste .6s ease-out both}
.pl-geste b{font-size:2.8rem;line-height:1}.pl-geste strong{font-size:1.5rem;margin-top:4px}.pl-geste span{font-size:1rem;text-align:center;color:#555}
@keyframes pl-geste{0%{transform:scale(.3) rotate(-12deg);opacity:0}70%{transform:scale(1.08)}100%{transform:none;opacity:1}}
.pl-pion sup{font-size:.55em;margin-left:-.35em}
.pl-pion.pl-arrive{animation:pl-bond .8s ease-out}
@keyframes pl-bond{0%{transform:translateY(-26px) scale(1.5)}60%{transform:translateY(3px) scale(.95)}100%{transform:none}}
.pl-confettis{position:fixed;inset:0;pointer-events:none;overflow:hidden;z-index:3000}
.pl-confettis span{position:absolute;top:-14px;width:10px;height:14px;border-radius:2px;animation:pl-tombe 2s linear forwards}
@keyframes pl-tombe{to{transform:translateY(105vh) rotate(720deg)}}
.pl-voyage{pointer-events:none;position:fixed;left:50%;top:50%;z-index:2940;width:min(860px,92vw);height:min(340px,60vh);transform:translate(-50%,-50%) scale(.3);opacity:0;transition:transform .35s ease,opacity .35s ease;border-radius:24px;overflow:hidden;box-shadow:0 20px 60px #0007;border:5px solid #fff;background:linear-gradient(180deg,#d8f0ff,#e9f7d8 55%,#bfe3a4)}
.pl-voyage.pl-voyage-ouvert{transform:translate(-50%,-50%) scale(1);opacity:1}
.pl-voyage[data-monde="1"]{background:linear-gradient(180deg,#bfe4ff,#e8f6ff 55%,#f4fbff)}
.pl-voyage[data-monde="2"]{background:linear-gradient(180deg,#bfe9ff,#7cc8ec 55%,#4aa6d6)}
.pl-voyage[data-monde="3"]{background:radial-gradient(circle at 30% 20%,#3a3f8f,#141a3a 60%,#0a0d22)}
.pl-voyage[data-monde="4"]{background:linear-gradient(180deg,#c9f0c0,#86cf7a 55%,#4f9e48)}
.pl-voyage-titre{position:absolute;top:10px;left:0;right:0;margin:0;text-align:center;font-weight:900;font-size:clamp(1.4rem,3.5vw,2.4rem);color:#1f2a33;text-shadow:0 2px 0 #fff}
.pl-voyage-scene{position:absolute;inset:0;perspective:520px;perspective-origin:50% 10%}
.pl-voyage-loin{position:absolute;left:0;top:78px;display:flex;gap:46px;font-size:2.6rem;opacity:.55;filter:blur(.6px);transition:transform .7s ease-in-out;white-space:nowrap}
.pl-voyage-piste{position:absolute;left:calc(50% - 73px);bottom:-6px;display:flex;gap:14px;transform-style:preserve-3d;transition:transform .66s cubic-bezier(.45,.05,.3,1);transform-origin:50% 100%}
.pl-voyage-scene .pl-voyage-piste{rotate:x 52deg}
.pl-voyage-ombre{position:absolute;left:50%;bottom:92px;width:90px;height:22px;margin-left:-45px;border-radius:50%;background:radial-gradient(#0006,#0000 70%)}
.pl-voyage-ombre.pl-voyage-saut-ombre{animation:pl-ombre .66s ease-out}
@keyframes pl-ombre{45%{transform:scale(.55);opacity:.5}}
.pl-voyage-case{flex:none;width:146px;height:150px;border-radius:16px;background:linear-gradient(#fff,#ece6d6);border:3px solid #cfc6ad;box-shadow:0 10px 0 #b9b09a;position:relative;display:grid;place-items:center}
  .pl-expedition{display:flex;gap:18px;border:2px solid #d8cfae;border-radius:20px;overflow:hidden;background:#fffcf3;color:#25344a;margin:12px 0;box-shadow:0 6px 20px #24355312;text-align:left}
.pl-exp-paysage{position:relative;min-width:170px;width:24%;min-height:180px;background:linear-gradient(var(--exp-ciel) 0 68%,var(--exp-sol) 68%);overflow:hidden;isolation:isolate}
.pl-exp-paysage:after{content:"";position:absolute;inset:auto -12% -50% -12%;height:80%;background:#fff3;border-radius:50%;transform:rotate(-12deg)}
.pl-exp-objet{position:absolute;font-size:clamp(34px,4vw,60px);left:calc(7% + var(--exp-i)*27%);bottom:calc(12% + var(--exp-i)*7%);filter:drop-shadow(0 5px 3px #162b4933);z-index:1}
.pl-exp-lueur{position:absolute;width:5px;height:5px;border-radius:50%;background:#fff1a0;box-shadow:0 0 12px 4px #ffe79380;left:calc(10% + var(--exp-i)*12%);top:calc(12% + var(--exp-i)*7%)}
.pl-exp-texte{padding:16px 16px 16px 0;flex:1}.pl-exp-texte h3{margin:4px 0;font-size:1.35rem}.pl-exp-texte p{margin:6px 0;line-height:1.4}.pl-exp-texte small{font-weight:700;color:#5f6575}.pl-exp-route{display:flex;gap:10px;margin:10px 0}.pl-exp-route span{border-radius:50%;padding:6px 10px;border:2px solid #dfd6bc;background:#eee8dd}.pl-exp-route .pl-exp-ouvert{background:#ffed9c;border-color:#bf913d}.pl-exp-secret{opacity:.55}.pl-exp-suite{font-style:italic}.pl-exp-indice summary{cursor:pointer;font-weight:700;font-size:.95rem}.pl-exp-indice p{font-size:.95rem}.pl-expedition-bilan{max-width:750px;margin:14px auto}
.pl-exp-ligne{display:flex;flex-wrap:wrap;align-items:center;gap:6px 14px;margin:6px 0 10px;padding:6px 14px;border-radius:999px;background:linear-gradient(90deg,var(--exp-ciel),var(--exp-sol));color:#1d2838;font-size:1rem}
.pl-exp-ligne b{background:#fffcf3d9;border-radius:999px;padding:2px 10px}.pl-exp-ligne-but{font-weight:600;background:#fffcf3d9;border-radius:999px;padding:2px 10px}
.pl-exp-ligne-route{display:flex;gap:4px;margin-left:auto}.pl-exp-ligne-route span{border-radius:50%;padding:1px 5px;background:#fffcf3cc}.pl-exp-ligne-route .pl-exp-secret{opacity:.6}
@media (prefers-reduced-motion:no-preference){.pl-exp-objet{animation:pl-exp-flotte 6s ease-in-out infinite alternate;animation-delay:calc(var(--exp-i)*-.9s)}.pl-exp-lueur{animation:pl-exp-brille 4s ease-in-out infinite alternate;animation-delay:calc(var(--exp-i)*-.7s)}@keyframes pl-exp-flotte{to{transform:translateY(-5px) rotate(3deg)}}@keyframes pl-exp-brille{from{opacity:.25;transform:translateY(4px)}to{opacity:1;transform:translateY(-8px)}}}
@media(max-width:600px){.pl-expedition{gap:10px}.pl-exp-paysage{min-width:90px;min-height:210px}.pl-exp-texte h3{font-size:1.1rem}.pl-exp-texte{padding:12px 10px 12px 0}.pl-exp-objet{font-size:34px}.pl-exp-route{gap:5px}}
.pl-trajet{position:absolute;display:flex;bottom:10px;left:15%;width:70%;gap:5px;justify-content:center;z-index:5}
.pl-trajet span{height:7px;flex:1;max-width:36px;border-radius:8px;background:#24355355;border:1px solid white}
.pl-trajet .pl-parcouru{background:#ffcf42;box-shadow:0 0 8px #fff5ac}
.pl-voyage-case.pl-atterri{background:linear-gradient(#fffde1,#ffd96b);border-color:#fff;box-shadow:0 10px 0 #b77624,0 0 28px #ffda59}
.pl-etincelle{position:absolute;top:50%;left:50%;color:#ffdc47;font-size:30px;text-shadow:0 2px 3px #88450a;opacity:0;pointer-events:none}
@media (prefers-reduced-motion:no-preference){
 .pl-etincelle{animation:pl-rayon .72s ease-out both}
 @keyframes pl-rayon{0%{transform:rotate(var(--angle)) translateY(-36px) scale(.3)}25%{opacity:1}100%{opacity:0;transform:rotate(var(--angle)) translateY(-126px) scale(1.2)}}
 .pl-des .pl-de-chiffre{position:relative;background:linear-gradient(145deg,#fffef1,#ffdc70);color:#32234f;border-radius:24%;box-shadow:inset 0 -7px #dd9725,0 10px 24px #25153966}
 .pl-des .pl-de-chiffre::after{content:"";position:absolute;inset:0;border:4px solid #fff4ac;border-radius:inherit;animation:pl-onde .58s ease-out both}
 @keyframes pl-onde{from{opacity:1;transform:scale(.9)}to{opacity:0;transform:scale(1.55)}}
}
.pl-voyage-case.pl-vide{visibility:hidden}
.pl-voyage-num{position:absolute;top:6px;left:10px;font-weight:800;color:#5b6873}
.pl-voyage-decor{font-size:3.2rem;opacity:.85}
.pl-voyage-heros{position:absolute;left:50%;bottom:100px;transform:translateX(-50%);font-size:5.5rem;line-height:1;filter:drop-shadow(0 6px 4px #0004)}
.pl-voyage-heros.pl-voyage-saut{animation:pl-saut .66s ease-out}
.pl-voyage-heros.pl-voyage-pose{animation:pl-voyage-pose .35s ease-out}
@keyframes pl-voyage-pose{0%{transform:translateX(-50%) scale(1.3)}100%{transform:translateX(-50%) scale(1)}}
@keyframes pl-saut{0%{transform:translateX(-50%) translateY(0) scale(1,1)}12%{transform:translateX(-50%) translateY(0) scale(1.12,.86)}50%{transform:translateX(-50%) translateY(-90px) rotate(-10deg) scale(.95,1.08)}88%{transform:translateX(-50%) translateY(0) scale(1.1,.9)}100%{transform:translateX(-50%) translateY(0) scale(1,1)}}
.pl-resultat{pointer-events:none;position:fixed;left:50%;top:42%;z-index:2950;transform:translate(-50%,-50%);min-width:min(520px,86vw);padding:24px 34px;border-radius:22px;text-align:center;background:#fff;border:6px solid #a33a1f;box-shadow:0 16px 50px #0006;animation:pl-resultat-in .45s cubic-bezier(.3,1.6,.5,1)}
.pl-resultat.pl-ok{border-color:#2e7d3a}
.pl-resultat.pl-non{animation:pl-resultat-in .45s cubic-bezier(.3,1.6,.5,1),pl-secoue .5s .45s}
.pl-resultat.pl-part{opacity:0;transition:opacity .3s}
.pl-resultat-titre{margin:0;font-weight:900;font-size:clamp(2rem,5vw,3.4rem)}
.pl-resultat.pl-non .pl-resultat-titre{color:#a33a1f}
.pl-resultat-detail{margin:10px 0 0;font-weight:800;font-size:clamp(1.3rem,3vw,2rem);color:#1f2a33}
@keyframes pl-resultat-in{from{transform:translate(-50%,-50%) scale(.4);opacity:0}to{transform:translate(-50%,-50%) scale(1);opacity:1}}
@keyframes pl-secoue{20%,60%{transform:translate(calc(-50% - 10px),-50%)}40%,80%{transform:translate(calc(-50% + 10px),-50%)}}
.pl-bande{display:flex;flex-wrap:wrap;align-items:center;gap:4px 10px;padding:6px 10px;border-radius:12px;border:3px solid var(--pl-clan,#5b6873);background:#fff;font-weight:800}
.pl-des{pointer-events:none;position:fixed;left:50%;top:40%;transform:translate(-50%,-50%);z-index:2950;display:flex;flex-direction:column;align-items:center;gap:12px;padding:22px 30px;border-radius:20px;background:#1f2a33;color:#fff;box-shadow:0 10px 40px #0006}
.pl-des-rang{display:flex;gap:16px}
.pl-de{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;width:96px;height:96px;padding:12px;box-sizing:border-box;border-radius:18px;background:#fff;box-shadow:inset 0 -5px 0 #d8d2c4;transition:transform .08s}
.pl-des .pl-de.pl-de-chiffre{display:block;text-align:center;padding:0;background:#fff;border:5px solid #333;border-radius:20px;font-weight:900;color:#222;font-size:5rem;line-height:100px}.pl-de.pl-de-emoji{display:block;background:none;box-shadow:none;padding:0;font-size:104px;line-height:118px;text-align:center}.pl-de.pl-de-roule{animation:pl-scene-roule .9s ease-in-out infinite}.pl-des .pl-de{width:118px;height:118px}
.pl-de span{border-radius:50%}.pl-de .pl-pip{background:#c2337a}
.pl-de.pl-de-pose{animation:pl-pose .35s ease-out}
@keyframes pl-pose{0%{transform:scale(1.25)}100%{transform:scale(1)}}
.pl-bravo{margin:0;font-weight:900;font-size:clamp(1.8rem,4.5vw,3.4rem);color:#ffe9a8;text-align:center}
.pl-de-mot{margin:0;font-weight:800;font-size:clamp(1.3rem,3vw,2.2rem);text-align:center}
.pl-annonce{pointer-events:none;position:fixed;left:50%;top:38%;transform:translate(-50%,-50%);z-index:2900;padding:18px 28px;border-radius:18px;background:#1f2a33;color:#fff;font-weight:800;font-size:clamp(1.6rem,4vw,3.2rem);text-align:center;box-shadow:0 10px 40px #0006;animation:pl-annonce 4.2s ease-in-out forwards}
@keyframes pl-annonce{0%{opacity:0;transform:translate(-50%,-50%) scale(.5)}10%,85%{opacity:1;transform:translate(-50%,-50%) scale(1)}100%{opacity:0;transform:translate(-50%,-50%) scale(1.05)}}
.pl-cadeau{border:3px dashed #c2337a;border-radius:14px;padding:12px 14px;background:#fff5fa;text-align:center}
.pl-cadeau button{font-size:2.6rem;background:none;border:0;cursor:pointer;animation:pl-balance 1.2s ease-in-out infinite}
.pl-cadeau p{margin:6px 0;font-weight:700}
.pl-cadeau .pl-fait{font-size:1.15rem;animation:pl-decouvre .9s ease-out}
.pl-fil li.pl-neuf{animation:pl-glisse .7s ease-out}
@keyframes pl-glisse{0%{opacity:0;transform:translateX(40px)}100%{opacity:1;transform:none}}
@media (prefers-reduced-motion:reduce){.pl-jeu button,.pl-mini-boite{animation:none}}
@media (prefers-reduced-motion:reduce){.pl-case.pl-neuve,.pl-pion.pl-arrive,.pl-cadeau button,.pl-cadeau .pl-fait,.pl-case.pl-cadeau-ferme .pl-mystere,.pl-fil li.pl-neuf{animation:none}.pl-annonce{animation:none}}`;
  function style(){ if(!document.getElementById("pl-style")){ const s = el("style"); s.id = "pl-style"; s.textContent = css; document.head.append(s); } }

  /** Le plateau : cases 0 (départ) à e.cases (arrivée), en serpent. e : { cases, portes, porte, pions: [{ p, c }] }. */
  // Tout ce que plateau() lit de l'état : deux états de même clé donnent le même dessin.
  const cleDessin = e => JSON.stringify([e.cases, e.case, e.portes, e.porte, e.porteClan && e.porteClan.c, e.cles, e.zone, e.terr, e.speciales, e.pions, e.manche && [e.manche.but, e.manche.passage], e.clan && e.clan.clans]);
  function plateau(e, moi, avant){
    const z = el("div", "pl-plateau"); z.setAttribute("role", "img");
    const total = Number(e.cases) || 30, fermee = e.porteClan ? Number(e.porteClan.c) : e.porte ? Number(e.porte.c) : 0, parCase = {}, COL = total > 30 ? COLONNES_LONG : COLONNES;
    if(total > 30) z.classList.add("pl-long");
    z.dataset.monde = String(MONDES.indexOf(MONDE));   // le fond du monde de la semaine (Vincent, 15/12/2026 : « qu'on voie que c'est le grand Nord »)
    let moiPlace = false;
    (e.pions || []).forEach(p => (parCase[p.c] || (parCase[p.c] = [])).push(p.p));
    const nomDe = {}; (e.pions || []).forEach(p => { if(p.n) nomDe[p.p] = p.n; });   // le prénom au survol seulement (title), sur les postes et au tableau (Vincent, 15/12/2026)
    const accDe = {}; (e.pions || []).forEach(p => { if(p.a) accDe[p.p] = p.a; });
    const skinDe = {}; (e.pions || []).forEach(p => { if(p.s && SKINS[p.s]) skinDe[p.p] = p.s; });
    const avDe = {}; (e.pions || []).forEach(p => { if(avOk(p.v)) avDe[p.p] = p.v; });   // son perso dessiné (Crée ton perso)
    const aideDe = {}; (e.pions || []).forEach(p => { if(p.h) aideDe[p.p] = 1; });   // « 🙋 Aide-moi ! » envoyé il y a moins de 2 min
    const clanDe = {}; (e.pions || []).forEach(p => { const x = e.clan && p.k >= 0 && (e.clan.clans || [])[p.k]; if(x) clanDe[p.p] = x; });
    // Découvert : jusqu'à la case du personnage le plus avancé de la classe. « avant » : ce qui l'était au dessin
    // précédent, pour animer les cases qui viennent d'apparaître et le pion qui vient d'arriver.
    const vu = (e.pions || []).reduce((m, p) => Math.max(m, p.c), 0), vuAvant = avant ? avant.vu : vu;
    z.dataset.vu = String(vu);
    z.setAttribute("aria-label", "Plateau de la classe : " + (e.pions || []).length + " personnages, cases 0 à " + total +
      (fermee ? ", porte fermée à la case " + fermee : ", toutes les portes ouvertes"));
    const stations = casesEscales(total);
    for(let i = 0; i <= total; i++){
      const rang = Math.floor(i / COL), col = rang % 2 ? COL - 1 - i % COL : i % COL;
      const porte = (e.portes || []).indexOf(i) >= 0, ouverte = porte && (!fermee || i < fermee);
      const c = el("div", "pl-case" + (i === 0 ? " pl-depart" : "") + (i === total ? " pl-arrivee" : "") +
        (porte ? " pl-porte" + (ouverte ? " pl-ouverte" : "") : "") + (fermee && i > fermee ? " pl-apres" : ""));
      c.style.gridRow = String(rang + 1); c.style.gridColumn = String(col + 1);
      c.style.setProperty("--ond", String(Math.round(Math.sin(col * 0.85 + rang * 1.7) * 9)));   // le chemin ondule (Vincent, 15/12/2026 : « pas tout carré »)
      // La conquête du territoire : la case prend la couleur du clan qui tient sa zone ; son drapeau sur la première case.
      const zt = Number(e.zone) || 5, zi = Math.floor((i - 1) / zt), maitre = i > 0 && i < total && e.terr && e.clan ? (e.clan.clans || [])[Number(e.terr[zi])] : null;
      if(maitre && e.terr[zi] !== undefined){ c.classList.add("pl-terr"); c.style.setProperty("--terr", maitre.coul || "#999"); if((i - 1) % zt === 0) c.append(drapeau(maitre, "pl-terr-dr")); }
      c.append(el("span", "pl-num", i === 0 ? "Départ" : i === total ? "🏁 " + i : porte ? (ouverte ? "🔓 " : "🔒 ") + i : String(i)));
      if(porte && !ouverte && i === fermee) c.append(el("span", "pl-cadenas", "🔒"));   // la porte fermée se voit : un gros cadenas
      // Les clés sur la porte elle-même (Vincent, 15/12/2026 : « la classe a 107 clés, on comprend pas trop ») : combien il en manque.
      const pg = e.manche && e.manche.passage && e.manche.passage.clans && e.manche.but === i ? e.manche.passage : null;
      if(pg && !e.porteClan){   // au tableau : la porte de la manche, combien de clans l'ont passée (Vincent, 15/12/2026 : une manche = jusqu'à la porte)
        const pk = el("div", "pl-porte-cles"), jb = el("i"); jb.style.width = Math.round(100 * pg.passes / Math.max(1, pg.total)) + "%";
        pk.append(el("b", null, "🚪 " + pg.passes + " sur " + pg.total + " clans"), el("span", "pl-pk-j")); pk.lastChild.append(jb); c.append(pk);
      } else if(porte && !ouverte && i === fermee && !e.porteClan && e.porte && e.porte.besoin && !(e.clan && (e.clan.clans || []).some(x => x.membres))){
        const pk = el("div", "pl-porte-cles"), jb = el("i"); jb.style.width = Math.min(100, Math.round(100 * (Number(e.cles) || 0) / e.porte.besoin)) + "%";
        pk.append(el("b", null, "🔑 " + Math.min(Number(e.cles) || 0, e.porte.besoin) + " sur " + e.porte.besoin), el("span", "pl-pk-j"));
        pk.lastChild.append(jb); c.append(pk);
      }
      const cachee = i > vu && !porte && i !== total;
      if(cachee){
        c.classList.add("pl-cachee"); if(cadeau(i, total)) c.classList.add("pl-cadeau-ferme");
        c.append(el("span", "pl-mystere", cadeau(i, total) ? "🎁" : "❔"));
      } else {
        if(i > vuAvant && i <= vu) c.classList.add("pl-neuve");
        const escale = escales[stations.indexOf(i)];
        const sp = SPECIALES[(e.speciales || {})[i]];
        if(sp){ c.classList.add("pl-speciale"); c.append(el("span", "pl-decor pl-icone", sp.i)); c.title = LEGENDE[(e.speciales || {})[i]] || ""; }
        else if(escale && !porte && !cadeau(i,total)){
          c.dataset.escale = String(stations.indexOf(i));
          c.classList.add("pl-escale"); c.append(el("span","pl-decor",escale.i));
          c.title = "Escale · " + escale.titre + " · pendant la pause d’aide";
        }
        else if(decor(i, total) && !porte){ c.append(el("span", "pl-decor", decor(i, total))); c.title = "Le paysage du monde de la semaine"; }
      }
      (parCase[i] || []).forEach(p => {
        const m = moi && p === moi && !moiPlace; if(m) moiPlace = true;
        const pion = el("span", "pl-pion" + (m ? " pl-moi" : "") + (m && avant && avant.moi !== undefined && avant.moi !== i ? " pl-arrive" : ""), p), ins = insigne(i, e.portes);
        pion.dataset.p = p; if(nomDe[p] && !m) pion.title = p + " " + nomDe[p];
        if(avDe[p]){ pion.textContent = ""; pion.insertAdjacentHTML("afterbegin", avatarSvg(avDe[p])); pion.classList.add("pl-a-av"); }
        if(ins) pion.append(el("sup", null, ins));
        if(aideDe[p]) pion.append(el("span", "pl-aide-moi", "🙋"));
        if(skinDe[p]) pion.classList.add("pl-skin", "pl-skin-" + skinDe[p]);   // son costume (Vincent, 15/12/2026 : « faire des skins »)
        if(accDe[p]) pion.append(el("span", "pl-acc", accDe[p]));   // le dernier accessoire gagné (Vincent, 14/12/2026)
        if(clanDe[p]) pion.append(drapeau(clanDe[p], "pl-fanion"));   // le drapeau de son clan (Vincent, 15/12/2026)
        if(m){ pion.append(el("span", "pl-toi", "Toi")); if(clanDe[p]) pion.style.setProperty("--pl-moi-c", clanDe[p].coul || "#e3a922"); }   // se retrouver d'un coup d'œil (Vincent, 16/12/2026)
        if(porte && !ouverte && i === fermee) pion.classList.add("pl-devant");   // il attend devant la porte : on le voit piétiner
        c.append(pion);
      });
      z.append(c);
    }
    z.classList.add("pl-sinueux"); chemin(z, total);
    return z;
  }
  /* Le chemin sinueux (Vincent, 15/12/2026 : « le plateau un peu plus joli, pas tout carré ») : une route en pointillés relie
     les cases dans l'ordre, en courbes, et de grands éléments du décor du monde se posent entre les boucles. Dessiné une fois
     la mise en page faite, redessiné si la taille change ; rien de tout ça ne change le jeu. */
  function chemin(z, total){
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg"), deco = el("div", "pl-route-deco");
    svg.setAttribute("class", "pl-route"); svg.setAttribute("aria-hidden", "true"); deco.setAttribute("aria-hidden", "true");
    z.prepend(svg, deco);
    const trace = () => {
      if(!z.isConnected) return;
      const cases = [...z.querySelectorAll(":scope > .pl-case")]; if(cases.length < 2) return;
      const W = z.clientWidth, H = z.clientHeight; svg.setAttribute("viewBox", "0 0 " + W + " " + H); svg.setAttribute("width", W); svg.setAttribute("height", H);
      const kOnd = z.classList.contains("pl-large") ? 2.6 : 1, pts = cases.map(c => [c.offsetLeft + c.offsetWidth / 2, c.offsetTop + c.offsetHeight / 2 + kOnd * (Number(c.style.getPropertyValue("--ond")) || 0)]);
      // Catmull-Rom en courbes de Bézier : la route passe par le centre de chaque case, sans angle.
      let d = "M" + pts[0][0].toFixed(1) + " " + pts[0][1].toFixed(1);
      for(let i = 0; i < pts.length - 1; i++){
        const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
        const tourne = Math.abs(p2[1] - p1[1]) > 20, k = tourne ? 0.6 : 1 / 6;
        let c1 = [p1[0] + (p2[0] - p0[0]) * k, p1[1] + (p2[1] - p0[1]) * k], c2 = [p2[0] - (p3[0] - p1[0]) * k, p2[1] - (p3[1] - p1[1]) * k];
        if(tourne){ const cote = p1[0] > W / 2 ? 1 : -1, sort = Math.min(110, W * 0.07); c1 = [p1[0] + cote * sort, p1[1] + 10]; c2 = [p2[0] + cote * sort, p2[1] - 10]; }   // le virage sort du bord, en boucle
        d += " C" + c1.map(x => x.toFixed(1)).join(" ") + " " + c2.map(x => x.toFixed(1)).join(" ") + " " + p2.map(x => x.toFixed(1)).join(" ");
      }
      svg.innerHTML = '<path d="' + d + '" class="pl-route-bord"/><path d="' + d + '" class="pl-route-sol"/><path d="' + d + '" class="pl-route-pas"/>';
      // Le décor entre les boucles : dans l'espace entre deux rangées, de grands éléments du monde de la semaine.
      const rangs = [...new Set(cases.map(c => c.offsetTop))].sort((a, b) => a - b), h = cases[0].offsetHeight, items = [];
      for(let r = 0; r < rangs.length - 1; r++){
        const y = (rangs[r] + h + rangs[r + 1]) / 2;
        [0.18, 0.5, 0.82].forEach((fx, k) => items.push([W * fx + ((r * 37 + k * 53) % 40) - 20, y, DECOR[(r * 3 + k + 5) % DECOR.length]]));
      }
      deco.replaceChildren(...items.map(([x, y, t], n) => { const s_ = el("span", null, t); s_.style.left = x + "px"; s_.style.top = y + "px"; s_.style.animationDelay = (n * 0.4) + "s"; return s_; }));
    };
    requestAnimationFrame(() => requestAnimationFrame(trace));
    if(typeof ResizeObserver === "function"){ const ro = new ResizeObserver(() => { if(!z.isConnected) return ro.disconnect(); trace(); }); ro.observe(z); }
  }
  /** La carte de la porte : combien de clés la classe a, combien il en faut. */
  /* La porte du clan (Vincent, 15/12/2026) : une énigme à indices partagés (carteEnigme) ; sans énigme, ce qui manque. Ceux qui
     y sont voient qui manque, pour aller l'aider ; leurs bonnes réponses le poussent d'une case. */
  /* Les clés du clan (Vincent, 16/12/2026 : « les clés, c'était bien, mais il faut du sens ») : une clé = un camarade du
     clan arrivé à la porte, avec son indice. Toutes les clés : le clan trouve le mot de passe ensemble. */
  function clesClan(pc){
    const la = Math.min(Number(pc.la) || 0, Number(pc.total) || 0), tot = Number(pc.total) || 0, z = el("div", "pl-cles-clan");
    const r = el("p", "pl-cles-r"); for(let i = 0; i < tot; i++) r.append(el("span", i < la ? "pl-cle-la" : "pl-cle-vide", i < la ? "🔑" : "⬜"));
    const manque = (pc.manquent || []).map(x => x.n || x.p).filter(Boolean);
    z.append(r, el("p", "pl-cles-t", la >= tot ? "🔓 Toutes les clés sont là : trouvez le mot de passe ensemble !"
      : "Il manque " + (manque.length ? "la clé de " + manque.join(", ") : (tot - la) + " clé" + (tot - la > 1 ? "s" : "")) + (pc.arrive ? "" : " (et la tienne !)") + "."));
    return z;
  }
  function cartePorte(e){
    const c = el("div", "pl-carte");
    const pc = e.porteClan;
    if(pc){
      const min = Math.max(1, Math.ceil((pc.reste || 0) / 60000));
      c.append(el("h3", null, "🔑 Porte du clan, case " + pc.c), clesClan(pc));
      if(pc.arrive) c.append(el("p", null, "Elle s'ouvre quand tout ton clan est là (au plus tard dans " + min + " min)."));
      else c.append(el("p", null, "Ton clan t'attend à la case " + pc.c + " : chaque bonne réponse te rapproche !"));
      return c;
    }
    if(!e.porte){ c.append(el("h3", null, "🔓 Toutes les portes sont ouvertes"), el("p", null, "En route vers l'arrivée !")); return c; }
    // Avec des clans, plus de clés (Vincent, 16/12/2026 : « c'est mieux qu'on arrive tous à une porte, une énigme ») : une seule idée.
    if(e.clan && (e.clan.clans || []).some(x => x.membres)){
      c.append(el("h3", null, "🔐 Porte de la case " + e.porte.c + " : l'énigme de ton clan"), el("p", null, "Arrivez-y tous, puis trouvez l'énigme ensemble pour passer."));
      return c;
    }
    const j = el("div", "pl-jauge"), b = el("span"); b.style.width = Math.min(100, Math.round(100 * e.cles / e.porte.besoin)) + "%"; j.append(b);
    c.append(el("h3", null, "🔒 Porte de la case " + e.porte.c), el("p", null, e.cles + " clés sur " + e.porte.besoin + ". Chaque bonne réponse de la classe donne une clé."), j);
    return c;
  }
  const CARTES = { tire: "🎲 Aujourd'hui, un élève est tiré au sort : sa bonne réponse compte double.",
    voisin: "🤝 Aujourd'hui, case entraide : tu peux demander à ton voisin. Il explique, il ne touche ni ta souris ni ton clavier." };

  /* ===== Sur le poste de l'élève ===== */
  let partie = null;
  // Le plein écran (Vincent, 15/12/2026 : « un bouton plein écran », sur le poste et au tableau).
  function boutonPleinEcran(cible){
    const x = el("button", "pl-b pl-vide pl-plein", "⛶ Plein écran"); x.type = "button";
    const maj = () => { x.textContent = document.fullscreenElement ? "⤡ Quitter le plein écran" : "⛶ Plein écran"; };
    x.addEventListener("click", () => { try { if(document.fullscreenElement) document.exitFullscreen(); else if(cible.requestFullscreen) cible.requestFullscreen(); } catch(_){} });
    document.addEventListener("fullscreenchange", maj);
    return x;
  }
  /* Mon clan en grand (Vincent, 15/12/2026 : « voir en grand le statut de son clan, qui attend quoi, comment on l'aide ») :
     chaque membre, où il en est dans la manche, et ce qu'on peut faire pour lui. Ouvert tout seul quand on attend. */
  function clanGrand(e, aider, encourage){
    const ce = e.clanEtat, mon = e.clan && e.clan.clans ? e.clan.clans[e.clan.mien] : null;
    const c = el("div", "pl-clan-grand"); if(mon) c.style.setProperty("--pl-clan", mon.coul || "#5b6873");
    c.append(el("h3", null, (mon ? mon.i + " " + mon.n : "Mon clan") + " · manche " + ce.manche));
    const l = el("ul");
    const membres = ce.membres.slice().sort((a, b) => a.fait - b.fait);
    membres.forEach(m => { const li = el("li", (m.fait >= ce.total ? "pl-fini" : "pl-attendu") + (m.h ? " pl-cg-sos" : "") + (!m.moi && aider ? " pl-cg-clic" : ""));
      if(!m.moi && aider){ li.tabIndex = 0; li.title = "Voir sa question et l'aider"; li.addEventListener("click", () => aider(m)); li.addEventListener("keydown", ev => { if(ev.key === "Enter") aider(m); }); }
      li.append(persoDe(m.p, m.v, "pl-cg-perso"), el("b", null, m.moi ? "Toi" : m.n || "?"),
        el("span", "pl-pastilles", m.fait >= ce.total ? "✅" : "🟢".repeat(Math.min(m.fait, ce.total)) + "⚪".repeat(Math.max(0, ce.total - m.fait))), el("span", "pl-petit", "case " + m.c + (m.h ? " · 🙋 demande de l'aide" : "")), ...(!m.moi && aider ? [el("span", "pl-cg-btn", "🤝 Aider")] : []));
      // Les rôles agissent depuis la liste du clan (Vincent, 16/12/2026 : « chercher sur le plateau, c'est pas toujours évident »).
      const be = !m.moi && encourage ? encourage(m) : null; if(be) li.append(be);
      l.append(li); });
    const attendus = membres.filter(m => m.fait < ce.total && !m.moi);
    const aide = el("div", "pl-cg-aide");
    // L'objectif commun (Vincent, 15/12/2026 : « clan en vrai groupe, objectif commun ») : que tout le clan finisse la manche.
    const finis = membres.filter(m => m.fait >= ce.total).length, obj = el("div", "pl-cg-obj");
    const barre = el("div", "pl-cg-barre"), plein = el("i"); plein.style.width = Math.round(100 * finis / Math.max(1, membres.length)) + "%"; barre.append(plein);
    obj.append(el("b", null, "🎯 Objectif du clan : que tout le monde finisse la manche (" + finis + " sur " + membres.length + ")"), barre,
      el("span", "pl-petit", finis >= membres.length ? "🎉 Objectif atteint : un 🎯 pour ton clan au podium !" : "Réussi = un 🎯 pour ton clan au podium."));
    c.append(obj);
    aide.append(el("p", null, attendus.length ? "⏳ On attend : " + attendus.map(m => m.p + " " + (m.n || "")).join(", ") + "." : "🎉 Tout ton clan a fini la manche !"));
    c.append(l, aide);
    return c;
  }
  // Le canal ne transporte qu'un signal vide. Google garde le filtrage, les messages
  // et les droits. Un signal de clan ne doit pas réveiller moment() de toute l'école.
  function canalClan(id, n){
    return /^[0-9]{1,16}$/.test(String(id)) && Number.isInteger(n) && n >= 0 ? "clan-" + id + "-" + n : "";
  }
  function relaisClans(signale){
    const derniers = new Map();
    return e => {
      if(!signale || !e || !Array.isArray(e.chats) || e.pasOuvert) return;
      const t = Date.now();
      e.chats.forEach((fil, n) => {
        const canal = canalClan(e.id, n);
        if(!canal || !Array.isArray(fil)) return;
        // Réutilise la lecture du tableau toutes les 6 s, y compris pour les demandes d'aide.
        const dernier = fil.reduce((i, m) => m.b ? i : Math.max(i, Number(m.i) || 0), 0);
        const avant = derniers.get(canal);
        if(avant && dernier <= avant.i && t - avant.t < 11500) return;
        derniers.set(canal, { i: dernier, t });
        signale(canal);
      });
    };
  }

  // Au repos, le tableau signale au moins toutes les deux lectures (~12 s).
  // Ne ralentir qu'après un vrai signal du clan, jamais sur la seule ouverture
  // du flux : le tableau peut être fermé, ancien, ou son POST refusé.
  function ecouteClan(canal, adresse, lire){
    let flux = null, dernierSignal = -Infinity, derniereLecture = -Infinity;
    let actif = 0, attente = 0, fini = false;
    function demande(){
      if(fini || Date.now() - derniereLecture < 1500) return;
      derniereLecture = Date.now();
      lire();
    }
    function coupe(){
      dernierSignal = -Infinity;
      clearTimeout(attente);
      if(flux){ flux.close(); flux = null; }
    }
    function tour(){
      const base = canal && adresse && adresse();
      if(!base && flux) coupe();
      if(base && !flux && typeof EventSource === "function"){
        try {
          const f = new EventSource(base + "/flux?canal=" + canal);
          flux = f;
          f.addEventListener("signal", () => {
            if(fini || flux !== f) return;
            dernierSignal = Date.now();
            clearTimeout(attente);
            attente = setTimeout(demande, Math.random() * 800);
          });
          f.onerror = () => { if(flux === f) dernierSignal = -Infinity; };
        } catch(_){ coupe(); }
      }
      if(Date.now() < actif || Date.now() - dernierSignal >= 16000) demande();
    }
    const timer = setInterval(tour, 4000);
    tour();
    return {
      activite(){ actif = Date.now() + 18000; },
      fermer(){ fini = true; clearInterval(timer); coupe(); }
    };
  }

  function eleve(o){
    const pl = o && o.pl;
    if(partie && (!pl || pl.id !== partie.id)){ partie.fermeChat(); partie.fond.remove(); partie = null; }
    if(!pl || !pl.id || partie) return;
    style();
    const appel = o.appel || ((fn, ...a) => new Promise((oui, non) => google.script.run.withSuccessHandler(oui).withFailureHandler(non)[fn](...a)));
    const fond = el("div", "pl-fond"); fond.id = "sq-pl"; fond.setAttribute("role", "dialog"); fond.setAttribute("aria-label", "Le plateau de la classe");
    const tete = el("div", "pl-tete"), note = el("p", "pl-note", "Le plateau arrive…"), corps = el("div", "pl-corps-tout");
    const btnAtelier = el("button", "pl-b pl-vide pl-btn-atelier", "🎨 Mon personnage"); btnAtelier.type = "button"; btnAtelier.hidden = true;
    let extrasPerso = [], clanErreur = "";
    btnAtelier.addEventListener("click", () => atelier());
    // 👥 Tous les joueurs et leur personnage (Vincent, 17/12/2026 : « cliquer pour voir l'ensemble des joueurs et leur personnage »).
    // Sur le poste seulement, par ordre alphabétique : jamais de classement, ni case ni score.
    const btnJoueurs = el("button", "pl-b pl-vide pl-btn-joueurs", "👥 Les joueurs"); btnJoueurs.type = "button"; btnJoueurs.hidden = true;
    btnJoueurs.addEventListener("click", () => { const e = dernier; if(!e) return;
      fond.querySelectorAll(".pl-joueurs").forEach(x => x.remove());
      const z = el("div", "pl-mini pl-joueurs"), b = el("div", "pl-mini-boite"), g = el("div", "pl-joueurs-g"), x = el("button", "pl-b", "✖ Fermer"); x.type = "button";
      const clans = (e.clan && e.clan.clans) || [], liste = (e.pions || []).slice().sort((a, c) => (a.n ? 1 : 0) - (c.n ? 1 : 0) || String(a.n).localeCompare(String(c.n), "fr"));
      liste.forEach(j => { const c = el("div", "pl-joueur" + (j.n ? "" : " pl-joueur-moi")), t = persoDe(j.p, j.v, "pl-joueur-perso");
        c.append(t, el("span", "pl-joueur-n", (j.n || "Toi") + (j.a ? " " + j.a : "")));
        if(j.k >= 0 && clans[j.k]) c.append(drapeau(clans[j.k], "pl-joueur-clan"));
        g.append(c); });
      const fin = () => { z.remove(); document.removeEventListener("keydown", esc, true); }, esc = ev => { if(ev.key === "Escape") fin(); };
      x.addEventListener("click", fin); z.addEventListener("click", ev => { if(ev.target === z) fin(); }); document.addEventListener("keydown", esc, true);
      b.append(el("h2", null, "👥 Les joueurs de la partie (" + liste.length + ")"), liste.length ? g : el("p", null, "Personne n'a encore de personnage."), x);
      z.setAttribute("role", "dialog"); z.append(b); fond.append(z); });
    tete.append(el("h2", null, "🎲 Le plateau de la classe"), note, btnAtelier, btnJoueurs, boutonPleinEcran(document.documentElement));
    fond.append(tete, corps); document.body.append(fond);
    const p = partie = { id: pl.id, fond };
    const vivant = () => partie === p;
    const envoiEnCours = () => fond.querySelector('.pl-defi form[aria-busy="true"]');
    // Une coupure peut survenir après l'enregistrement. Relire le pion sans rejouer l'action.
    const panne = e => {
      if(!vivant()) return;
      vivantes = null;
      minuteurs.forEach(clearTimeout);
      btnAtelier.hidden = btnJoueurs.hidden = true;
      const message = el("p", "pl-erreur", String(e && e.message || e || "").replace(/^Error:\s*/, "") || "Le plateau ne répond pas.");
      message.setAttribute("role", "alert");
      const reprendre = el("button", "pl-b pl-reprendre", "Reprendre la partie");
      reprendre.type = "button";
      reprendre.addEventListener("click", () => {
        if(reprendre.disabled) return;
        reprendre.disabled = true;
        reprendre.textContent = "Vérification en cours…";
        appel("plateauMoi", o.cours).then(r => {
          if(!vivant() || !reprendre.isConnected) return;
          if(!r) return panne();
          montre(r.id && r.id !== p.id ? { ferme: true } : r);
        }, err => { if(reprendre.isConnected) panne(err); });
      });
      corps.replaceChildren(message, reprendre);
      reprendre.focus();
    };

    function choix(e, message, changer){
      note.textContent = changer ? "Choisis ton nouveau personnage. Une seule fois par partie !" : "Choisis ton personnage. Tu le gardes toute l'année.";
      const grille = el("div", "pl-persos");
      (e.persos || []).forEach(x => {
        const b = el("button", null, x); b.type = "button"; b.disabled = (e.pris || []).indexOf(x) >= 0 || (changer && x === e.perso);
        b.setAttribute("aria-label", "Personnage " + x + (b.disabled ? " (déjà pris)" : ""));
        b.addEventListener("click", () => {
          grille.querySelectorAll("button").forEach(y => { y.disabled = true; });
          appel("plateauPerso", o.cours, x).then(r => { if(vivant()) montre(r); },
            err => { if(!vivant()) return; appel("plateauMoi", o.cours).then(r => { if(vivant()) (r.perso ? montre(r) : choix(r, String(err && err.message || err).replace(/^Error:\s*/, ""))); }, panne); });
        });
        grille.append(b);
      });
      const retour = changer ? el("button", "pl-b", "↩️ Garder " + e.perso) : null;
      if(retour){ retour.type = "button"; retour.addEventListener("click", () => montre(e)); }
      corps.replaceChildren(...(message ? [el("p", "pl-erreur", message)] : []), grille, ...(retour ? [retour] : []));
      const premier = grille.querySelector("button:not(:disabled)"); if(premier) premier.focus();
    }
    /* Les petits mots entre joueurs (Vincent, 13/12/2026 : « un petit message qui part à un camarade ») : un clic sur
       le personnage d'un camarade, puis un mot tout fait. Ceux que je reçois glissent en bas de l'écran, signés d'un
       personnage. Jamais de texte libre. */
    // Un petit mot reçu pendant un duel attend la fin du duel pour s'afficher.
    const gardes = [], toast = (t, ms) => { if(enDuel(fond)){ gardes.push([t, ms]); return; } toasts.append(t); setTimeout(() => t.remove(), ms); };
    const toasts = el("div", "pl-toasts"); toasts.setAttribute("aria-live", "polite"); fond.append(toasts);
    const zoneMots = el("div"); let motsVus = 0, dernier = null, ideeEnvoyee = false;
    /* Le chat de clan (Vincent, 15/12/2026 : « un chat par clan », « ils doivent pouvoir demander aux autres les questions ») :
       une seule zone, gardée d'un dessin à l'autre (le texte tapé reste). */
    const chatZ = el("div", "pl-chat"), chatL = el("div", "pl-chat-l"), chatF = el("form", "pl-chat-f"), chatT = el("input"), chatB = el("button", null, "Envoyer"), chatM = el("p", "pl-erreur");
    chatT.type = "text"; chatT.maxLength = 200; chatT.autocomplete = "off"; chatT.placeholder = "Écris à ton clan…"; chatT.setAttribute("aria-label", "Message à ton clan"); chatB.type = "submit";
    chatF.append(chatT, chatB); chatZ.append(el("h3", null, "💬 Le chat de mon clan"), chatL, chatF, chatM);
    let chatDernier = 0, chatPartie = "", suiviChat = null;
    p.fermeChat = () => {
      if(suiviChat) suiviChat.ecoute.fermer();
      suiviChat = null; chatPartie = ""; chatDernier = 0;
      chatL.replaceChildren(); chatT.value = ""; chatM.textContent = "";
      chatT.disabled = chatB.disabled = false;
    };
    let aideDonnee = 0, demandeFaite = "", demandeT = 0, demandeAides = 0; const DEMANDE_MAX = 60000;
    const chatAjoute = l => { (l || []).forEach(m => { if(m.i <= chatDernier) return; chatDernier = m.i;
      const li = el("div", "pl-chat-m" + (m.moi ? " pl-moi" : "")); li.append(el("b", null, m.p + " " + (m.n || "") + " : "), el("span", null, m.x)); chatL.append(li); });
      while(chatL.children.length > 30) chatL.firstChild.remove(); chatL.scrollTop = chatL.scrollHeight; };
    const chatLis = () => {
      const suivi = suiviChat;
      if(!vivant() || !suivi || suivi.lit) return;
      suivi.lit = true;
      appel("plateauChatLire", o.cours, chatPartie, chatDernier).then(x => {
        if(suivi !== suiviChat || !x) return;
        if(x.messages && x.messages.length){ suivi.ecoute.activite(); chatAjoute(x.messages); }
        if(x.coupe){ chatT.disabled = chatB.disabled = true; chatM.textContent = "Tu ne peux plus écrire dans le chat de ton clan pendant cette partie."; }
      }, () => {}).finally(() => { suivi.lit = false; });
    };
    const chatEcris = async (texte, question) => {
      const suivi = suiviChat;
      if(!suivi) return false;
      suivi.ecoute.activite();
      try {
        const x = await appel("plateauChatEcrire", o.cours, chatPartie, texte, question);
        if(suivi !== suiviChat) return false;
        chatM.textContent = ""; if(x && x.messages) chatAjoute(x.messages);
        return true;
      } catch(err){
        if(suivi === suiviChat) chatM.textContent = String(err && err.message || err).replace(/^Error:\s*/, "").replace(/.*is not a function.*/, "Le chat arrive bientôt.");
        return false;
      }
    };
    chatF.addEventListener("submit", ev => { ev.preventDefault(); const v = chatT.value.trim(); if(!v || chatB.disabled) return; chatB.disabled = true;
      chatEcris(v, false).then(ok => { chatB.disabled = false; if(ok) chatT.value = ""; chatT.focus(); }); });
    /* Amène l'élève au chat de son clan : la question en grand se range, « Plus d'infos » s'ouvre s'il le cache, le champ prend la main. */
    function voirChat(){
      const v = fond.querySelector(".pl-action.pl-focus .pl-voir"); if(v) v.click();
      for(let p = chatZ.parentElement; p; p = p.parentElement) if(p.tagName === "DETAILS") p.open = true;
      if(!chatZ.isConnected) return;
      chatZ.scrollIntoView({ behavior: "smooth", block: "center" });
      chatZ.classList.remove("pl-chat-vu"); void chatZ.offsetWidth; chatZ.classList.add("pl-chat-vu");
      setTimeout(() => chatT.focus({ preventScroll: true }), 300);
    }
    function chatSuit(e){
      const dans = e && e.clan && e.clan.mien >= 0 && !e.clan.choisir;
      if(!dans){ p.fermeChat(); return false; }
      if(!suiviChat || chatPartie !== String(e.id) || suiviChat.clan !== e.clan.mien){
        p.fermeChat();
        chatPartie = String(e.id);
        suiviChat = { clan: e.clan.mien };
        suiviChat.ecoute = ecouteClan(canalClan(chatPartie, e.clan.mien), o.directClan, chatLis);
      }
      return true;
    }
    /* La boîte à idées (Vincent, 14/12/2026 : « une petite enveloppe en bas du plateau ») : une idée par partie, 200 caractères. */
    function boiteIdees(e){
      const z = el("div", "pl-idee");
      if(ideeEnvoyee){ z.append(el("p", null, "✉️ Merci pour ton idée !")); return z; }
      // Tous testeurs (Vincent, 15/12/2026) : le bouton se voit, avec ses mots.
      const env = el("button", "pl-env", "🐞 Une idée, un bug, une faille ?"); env.type = "button"; env.title = "Dis-le au professeur : tu aides à améliorer le jeu"; env.setAttribute("aria-label", "Envoyer une idée, un bug ou une faille");
      env.addEventListener("click", () => {
        const t = el("textarea"), ok = el("button", "pl-b", "Envoyer mon idée"), msg = el("p"); t.maxLength = 200; t.placeholder = "Ce que tu as vu ou ton idée (200 caractères)"; ok.type = "button";
        ok.addEventListener("click", () => {
          if(ok.disabled) return; ok.disabled = true;
          appel("plateauSuggestion", o.cours, e.id, t.value).then(r => { if(r && r.ok){ ideeEnvoyee = true; z.replaceChildren(el("p", null, "✉️ Merci pour ton idée ! Ton professeur la lira.")); } else { ok.disabled = false; } },
            err => { ok.disabled = false; msg.className = "pl-erreur"; msg.textContent = String(err && err.message || err).replace(/^Error:\s*/, "").replace(/.*is not a function.*/, "La boîte à idées ne répond pas : recharge la page (F5)."); });
        });
        z.replaceChildren(el("p", null, "🐞 Une idée, un bug, une faille ? Explique en une phrase ce que tu as vu."), t, ok, msg); t.focus();
      });
      z.append(env); return z;
    }
    /* Mon clan : le choisir pendant la première minute, puis les scores des clans. */
    function carteClan(e){
      if(!e.clan) return null;
      if(!e.clan.choisir) clanErreur = "";
      const c = el("div", "pl-carte pl-clan");
      if(e.clan.choisir){
        const r = el("div", "pl-choix-clan"), s = Math.ceil((e.clan.reste || 0) / 1000);
        c.classList.add("pl-vote");   // une carte, une action (Vincent, 16/12/2026)
        c.append(el("h3", "pl-vote-titre", "⚔️ Rejoins un clan"), el("p", "pl-vote-sous", e.clan.prof ? "Le professeur lance la partie quand les clans sont prêts." : "⏱ " + s + " s"));
        if(clanErreur && !/is not a function/.test(clanErreur)) c.append(el("p", "pl-erreur", "🔒 " + clanErreur));   // reste affiché jusqu'au choix d'un autre clan
        e.clan.clans.forEach((x, k) => {
          // Un clan complet se voit avant le clic (Vincent, 15/12/2026 : le message « complet » ne restait qu'une demi-seconde).
          const plein = x.membres >= e.clan.max, b = el("button", plein ? "pl-complet" : null, x.i + " " + x.n); b.type = "button";
          b.append(el("small", null, " " + x.membres + "/" + e.clan.max + (plein ? " · 🔒 complet" : "")));
          b.disabled = plein; if(plein) b.title = "Ce clan est complet";
          b.addEventListener("click", () => {
            r.querySelectorAll("button").forEach(y => { y.disabled = true; });
            appel("plateauClan", o.cours, e.id, k).then(x2 => { if(vivant()) montre(x2); },
              err => { if(!vivant()) return; clanErreur = String(err && err.message || err).replace(/^Error:\s*/, ""); c.append(el("p", "pl-erreur", String(err && err.message || err).replace(/^Error:\s*/, "").replace(/.*is not a function.*/, "Les clans ne répondent pas : recharge la page (F5)."))); appel("plateauMoi", o.cours).then(x2 => { if(vivant()) montre(x2); }, () => {}); });
          });
          r.append(b);
        });
        c.append(r);
        return c;
      }
      const mon = e.clan.clans[e.clan.mien];
      c.append(el("h3", null, e.clan.mien >= 0 ? "⚔️ Ton clan : " + nomClan(e, e.clan.mien) + " " : "⚔️ Les clans"));
      if(mon) c.querySelector("h3").append(drapeau(mon));
      if(e.clan.vote && mon){
        // Le drapeau : chacun vote l'emblème de son clan pendant les deux minutes ; il peut changer d'avis tant qu'elles durent.
        const r = el("div", "pl-emblemes"), s = Math.ceil((e.clan.reste || 0) / 1000);
        const encore = e.clan.prof ? "" : " (encore " + s + " s)";
        // En grand, une seule phrase (Vincent, 16/12/2026 : « Vote pour ton drapeau, ça suffit »).
        if(e.clan.monVote < 0){ c.replaceChildren(el("h3", "pl-vote-titre", "🚩 Vote pour le drapeau de ton clan"), el("p", "pl-vote-sous", mon.i + " " + mon.n + (e.clan.prof ? "" : " · ⏱ " + s + " s"))); c.classList.add("pl-vote"); }
        else c.append(el("p", null, "✅ Ton vote est compté. Le plus voté devient votre drapeau" + encore + "."));
        (e.clan.emblemes || []).forEach((x, k) => {
          const b = el("button", k === e.clan.monVote ? "pl-choisi" : null, x); b.type = "button"; b.setAttribute("aria-label", "Emblème " + x);
          b.append(el("small", null, (mon.votes || [])[k] ? String(mon.votes[k]) : " "));
          b.addEventListener("click", () => {
            r.querySelectorAll("button").forEach(y => { y.disabled = true; });
            appel("plateauEmbleme", o.cours, e.id, k).then(x2 => { if(vivant()) montre(x2); },
              err => { if(!vivant()) return; c.append(el("p", "pl-erreur", String(err && err.message || err).replace(/^Error:\s*/, ""))); appel("plateauMoi", o.cours).then(x2 => { if(vivant()) montre(x2); }, () => {}); });
          });
          r.append(b);
        });
        c.append(r);
        if(e.clan.monVote < 0) return c;
      }
      c.append(scoresClans(e));
      return c;
    }
    /* Le défi de clan (Vincent, 15/12/2026 : « on pose, on réfléchit ensemble, on gagne ») : 4 minutes, chacun propose,
       le clan vote d'un 👍, le capitaine 🧭 envoie la seule réponse du clan. Sans envoi, la proposition la plus votée part. */
    let saisieDc = { n: 0, v: "" }, saisieCap = { n: 0, v: "" };
    const tempsDc = ms => { const s = Math.max(0, Math.ceil((ms || 0) / 1000)); return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); };
    /* Un refus pendant un duel (« déjà parti », « ton indice donne la réponse ») se dit dans la carte, qui se remet à jour ;
       il ne remplace jamais tout l'écran par une panne (Vincent, 21/12/2026 : la classe simulée, deux élèves cliquent ensemble). */
    function refusDc(err){
      if(!vivant()) return; const b = fond.querySelector(".pl-dc-grand .pl-dc-boite"); if(!b) return;
      b.querySelectorAll(".pl-dc-refus").forEach(x => x.remove());
      const m = el("p", "pl-erreur pl-dc-refus", String(err && err.message || err).replace(/^Error:\s*/, "").replace(/.*is not a function.*/, "Bientôt disponible.")); m.setAttribute("role", "alert");
      b.append(m); setTimeout(() => m.remove(), 6000); setTimeout(relisPlateau, 400);
    }
    function propsDc(e){
      const dc = e.dc, l = el("div", "pl-dc-props");
      const props = (dc.props || []).slice().sort((x, y) => y.v - x.v);
      if(!props.length){ l.append(el("p", "pl-petit", "💭 …")); return l; }
      props.forEach(x => {
        const r = el("div", "pl-dc-prop" + (x.moi ? " pl-vote" : "")), b = el("button", "pl-dc-pouce", "👍 " + x.v);
        b.type = "button"; b.disabled = !!dc.repondu; b.title = x.moi ? "Retirer mon 👍" : "Je vote pour";
        b.addEventListener("click", () => { b.disabled = true;
          appel("plateauDcPouce", o.cours, e.id, dc.n, x.i).then(r2 => { if(vivant()) montre(r2); }, err => { b.disabled = false; refusDc(err); }); });
        r.append(b, el("span", "pl-dc-px", x.x), el("span", "pl-dc-pqui", x.p + " " + (x.n || "")));
        if(dc.capitaine && !dc.repondu){ const c = el("button", "pl-dc-choisir", "🧭 Envoyer"); c.type = "button";
          c.addEventListener("click", () => envoyerDc(e, x.x, c)); r.append(c); }
        l.append(r);
      });
      return l;
    }
    function envoyerDc(e, v, bouton){
      if(bouton) bouton.disabled = true;
      appel("plateauDefiClan", o.cours, e.id, e.dc.n, v).then(r => { if(vivant()) montre(r); }, err => { if(bouton) bouton.disabled = false; refusDc(err); });
    }
    /* 🪂 Le parachute (Vincent, 21/12/2026) : un indice envoyé par un clan qui a déjà répondu. Le serveur donne le temps de
       chute (dans) : il se pose au même moment chez tout le clan aidé. saisiePara garde ce qui est tapé. */
    let saisiePara = { n: 0, v: "" }, paraT = 0;
    function paraDc(e){
      const dc = e.dc, z = el("div", "pl-para-zone"); if(!dc || !dc.ar || dc.gagnants) return z;
      if(dc.para){
        // La chute se joue une seule fois, sur la carte qui est à l'écran (elle peut avoir été redessinée entre-temps).
        const pose = c => { c.textContent = ""; c.style.borderStyle = "solid"; c.append(el("b", null, "🪂 Un indice de " + nomClan(e, dc.para.de)), el("p", null, "« " + dc.para.x + " »"), el("span", "pl-petit", dc.para.p + " " + (dc.para.n || ""))); };
        const c = el("div", "pl-para"); clearTimeout(paraT);
        if(dc.para.dans > 0){ c.append(el("b", null, "🪂 Un parachute arrive de " + nomClan(e, dc.para.de) + "…"));
          paraT = setTimeout(() => { const la = fond.querySelector(".pl-dc-grand .pl-para"); if(!la) return; pose(la); la.classList.add("pl-para-pose"); la.parentNode.dataset.k = la.parentNode.dataset.k.replace(/^1/, "2"); }, dc.para.dans); }
        else pose(c);
        z.append(c);
      }
      const parti = (dc.paras || []).find(x => x.de === (e.clan ? e.clan.mien : -1));
      if(parti) z.append(el("p", "pl-dc-parti", "🪂 Votre parachute est parti vers " + nomClan(e, parti.a) + ". S'ils trouvent : 3 blocs pour chacun de vous !"));
      else if((dc.paraVers || []).length){
        const f = el("form", "pl-dc-f pl-para-f"), champ = el("input"), choix = [];
        champ.type = "text"; champ.maxLength = 100; champ.autocomplete = "off"; champ.placeholder = "Un indice, sans dire la réponse"; champ.setAttribute("aria-label", "Ton indice pour un clan bloqué");
        if(saisiePara.n === dc.n) champ.value = saisiePara.v;
        champ.addEventListener("input", () => { saisiePara = { n: dc.n, v: champ.value }; });
        const envoie = c => { const v = champ.value.trim(); if(!v){ champ.focus(); return; } choix.concat(champ).forEach(b => { b.disabled = true; });
          appel("plateauParachute", o.cours, e.id, dc.n, c, v).then(r => { saisiePara = { n: 0, v: "" }; if(vivant()) montre(r); }, err => { choix.concat(champ).forEach(b => { b.disabled = false; }); refusDc(err); }); };
        dc.paraVers.forEach(c => { const b = el("button", null, "🪂 " + nomClan(e, c)); b.type = "button"; b.addEventListener("click", () => envoie(c)); choix.push(b); });
        f.addEventListener("submit", ev => { ev.preventDefault(); if(dc.paraVers.length === 1) envoie(dc.paraVers[0]); });
        f.append(champ, ...choix);
        z.append(el("p", "pl-para-t", "🪂 Vous avez répondu : envoyez un indice à un clan bloqué. Un seul pour tout le clan."), f);
      }
      z.dataset.k = [dc.para ? (dc.para.dans > 0 ? 1 : 2) : 0, parti ? 1 : 0, (dc.paraVers || []).join()].join(":");
      return z;
    }
    function carteDc(e){
      const dc = e.dc; if(!dc) return null;
      const c = el("div", "pl-dc");
      if(dc.ar && dc.gagnants){
        clearTimeout(paraT);
        // Le résultat de l'arène : le même au même moment sur tous les postes (le serveur l'a calculé à l'heure de fin).
        const mien = e.clan ? e.clan.mien : -1, du = (dc.res || []).find(x => x.c.indexOf(mien) >= 0);
        const gagne = du && du.g === mien, adv = du ? du.c.find(x => x !== mien) : undefined;
        c.append(el("h3", null, !du ? "⚔️ L'arène est finie" : gagne ? "🏆 Ton clan gagne le duel !" : du.g >= 0 ? "⚔️ " + nomClan(e, du.g) + " gagne ce duel" : "⚔️ Personne n'a trouvé dans ce duel"),
          el("p", "pl-dc-sol", "✅ " + dc.vu),
          ...(dc.notre ? [el("p", null, "Votre réponse : « " + dc.notre + " »")] : []),
          ...(gagne ? [el("p", "pl-retour pl-ok", "🏅 Chacun avance d'une case" + (adv !== undefined ? " et ton clan prend une zone à " + nomClan(e, adv) : " et ton clan prend une zone") + " !")]
            : du ? [el("p", "pl-petit", "Personne n'est éliminé : revanche à la prochaine arène !")] : []),
          ...((dc.allies || []).indexOf(mien) >= 0 ? [el("p", "pl-retour pl-ok", "🪂 Le clan que vous avez aidé a trouvé : 3 blocs pour chacun de vous !")] : []),
          ...arenesRes(e, dc));
        return c;
      }
      if(dc.gagnants){
        const g = gagnantsDc(e, dc), mien = (dc.gagnants || []).indexOf(e.clan ? e.clan.mien : -1) >= 0;
        c.append(el("h3", null, "⚔️ " + (g.length ? g.join(" et ") + (g.length > 1 ? " gagnent !" : " gagne !") : "Personne n'a trouvé")),
          el("p", "pl-dc-sol", "✅ " + dc.vu),
          ...(dc.notre ? [el("p", null, "Votre réponse : " + dc.notre + (mien ? " 🎉" : ""))] : []),
          ...(mien ? [el("p", "pl-retour pl-ok", "🏅 Ton clan avance d'une case !")] : []));
        return c;
      }
      if(dc.ar) c.append(el("h3", null, "⚔️ " + duelTexte(e, dc)), el("p", "pl-ar-regle", "Le clan qui trouve le premier gagne le duel. Proposez, votez 👍, le capitaine 🧭 envoie !"),
        ...((dc.rep || []).length ? [el("p", "pl-petit", "📨 Déjà répondu : " + dc.rep.map(x => nomClan(e, x)).join(", "))] : []));
      c.append(...(dc.ar ? [] : [el("h3", null, "⚔️ Défi de clan en cours")]), el("p", "pl-dc-chrono", "⏱ " + tempsDc(dc.reste)), el("span", "pl-genre", dc.genre), el("p", "pl-q", dc.q), ...[figure(dc.img)].filter(Boolean));
      if(dc.repondu){
        c.append(el("p", "pl-dc-parti", "📨 " + (dc.reponse ? "« " + dc.reponse.x + " »" + (dc.reponse.par ? " · 🧭 " + dc.reponse.par : "") : "")), paraDc(e), propsDc(e));
        return c;
      }
      c.append(paraDc(e), propsDc(e));
      const mienDeja = (dc.props || []).some(x => x.mien);
      if(!mienDeja){
        const f = el("form", "pl-dc-f"), champ = el("input"), ok = el("button", null, "💭 Proposer");
        champ.type = "text"; champ.maxLength = 60; champ.autocomplete = "off"; champ.spellcheck = false; champ.placeholder = "Ta proposition"; champ.setAttribute("aria-label", "Ta proposition au clan");
        if(saisieDc.n === dc.n) champ.value = saisieDc.v;
        champ.addEventListener("input", () => { saisieDc = { n: dc.n, v: champ.value }; });
        ok.type = "submit"; f.append(champ, ok);
        f.addEventListener("submit", ev => {
          ev.preventDefault(); const v = champ.value.trim(); if(!v || ok.disabled) return;
          ok.disabled = champ.disabled = true;
          appel("plateauDcProposer", o.cours, e.id, dc.n, v).then(r => { saisieDc = { n: 0, v: "" }; if(vivant()) montre(r); }, err => { ok.disabled = champ.disabled = false; refusDc(err); });
        });
        c.append(f);
      }
      if(dc.capitaine){
        const f = el("form", "pl-dc-f pl-dc-cap"), champ = el("input"), ok = el("button", null, "🧭 Envoyer la réponse du clan");
        champ.type = "text"; champ.maxLength = 80; champ.autocomplete = "off"; champ.spellcheck = false; champ.placeholder = "🧭 Réponse du clan"; champ.setAttribute("aria-label", "La réponse du clan");
        if(saisieCap.n === dc.n) champ.value = saisieCap.v;
        champ.addEventListener("input", () => { saisieCap = { n: dc.n, v: champ.value }; });
        ok.type = "submit"; f.append(champ, ok);
        f.addEventListener("submit", ev => { ev.preventDefault(); const v = champ.value.trim(); if(!v || ok.disabled) return; champ.disabled = true; envoyerDc(e, v, ok); });
        c.append(f);
      } else c.append(el("p", "pl-petit", "🧭 Le capitaine envoie."));
      return c;
    }
    /* Pendant le défi, la liste des propositions et le chrono se mettent à jour sans toucher à ce qu'on tape. */
    function rafraichitDc(z, e){
      const vieux = z.querySelector(".pl-dc-props"); if(vieux) vieux.replaceWith(propsDc(e));
      const vz = z.querySelector(".pl-para-zone"); if(vz && e.dc && !e.dc.gagnants){ const actif = vz.contains(document.activeElement), nz = paraDc(e); if(nz.dataset.k !== vz.dataset.k){ vz.replaceWith(nz); if(actif){ const i = nz.querySelector("input"); if(i) i.focus(); } } }
      const ch = z.querySelector(".pl-dc-chrono"); if(ch && e.dc) ch.textContent = "⏱ " + tempsDc(e.dc.reste);
      if(e.dc && !e.dc.gagnants) z.dataset.fin = Date.now() + (e.dc.reste || 0);
    }
    /* La porte-énigme du clan (Vincent, 15/12/2026 : « escape game », « tout doit se comprendre visuellement ») : la porte
       dessinée avec son cadenas, les camarades déjà devant elle, ceux qui arrivent ; l'énigme ; MON indice, les autres
       indices chez les camarades (à partager dans le chat) ; le mot de passe, que n'importe qui du clan peut tenter. */
    let carnet;  // Garder les essais sur ce poste pendant la partie, même si le serveur actualise la pause.
    // Raccourci sur les cases déjà visibles. Les sept boutons du carnet restent accessibles au clavier.
    fond.addEventListener("click", ev => {
      const c = ev.target.closest(".pl-case[data-escale]");
      if(!c || !carnet || !carnet.isConnected || enDuel(fond)) return;
      const b = carnet.querySelectorAll(".pl-esc-nav button")[Number(c.dataset.escale)];
      if(b){
        carnet.open = true;
        b.click(); b.focus({preventScroll:true});
        carnet.scrollIntoView({block:"start"});
      }
    });
    let saisieEn = "", porteClanVu = 0, guidesVu = null, pauseRelire = 0, momentVu = "", chutVu = "", avertiVu = null;
    function carteEnigme(e){
      const pc = e.porteClan, en = pc.enigme, c = el("div", "pl-carte pl-enigme");
      const scene = el("div", "pl-en-scene"), la = el("div", "pl-en-la"), route = el("div", "pl-en-route");
      const monClan = e.clan ? e.clan.mien : -1;
      (e.pions || []).filter(x => x.k === monClan && x.c >= pc.c).forEach(x => { const s = persoDe(x.p, x.v); if(x.p === e.perso) s.title = "Toi"; else if(x.n) s.title = x.p + " " + x.n; la.append(s); });
      (pc.manquent || []).forEach(x => route.append(el("span", null, x.p + " " + (x.n || "") + " ➜ " + x.c + "/" + pc.c)));
      if(!pc.arrive) route.prepend(el("span", null, e.perso + " Toi ➜ " + e.case + "/" + pc.c));
      const porteD = el("div", "pl-en-porte"); porteD.append(el("b", null, "🔒"));
      scene.append(la, porteD, route);
      c.append(scene, clesClan(pc), el("p", "pl-en-q", "🔐 " + en.q));
      const ind = el("div", "pl-en-ind");
      if(Array.isArray(en.membres)){
        /* Une seule carte, tout le clan (Vincent, 16/12/2026 : « mettre ses indices en commun dans le chat, c'est pas clair ») :
           une ligne par membre, son indice s'il est arrivé ou s'il l'a montré, sinon « pas encore là ». */
        c.prepend(el("p", "pl-en-titre", "🔒 La porte du clan"));
        en.membres.forEach(x => {
          const l = el("p", "pl-en-membre" + (x.vu || x.moi ? "" : " pl-en-pas") + (x.moi ? " pl-en-moi" : ""));
          l.append(persoDe(x.p, x.v), el("b", null, " " + (x.moi ? "Toi" : (x.n || "")) + " : "));
          if(x.t && x.t.length && (x.vu || x.moi)) l.append(el("span", null, "« " + x.t.join(" » « ") + " »" + (x.moi && !x.vu ? " (toi seul le vois)" : "")));
          else l.append(el("span", null, "🔒 pas encore là" + (x.c !== undefined ? " (case " + x.c + "/" + pc.c + ")" : "") + ", avance pour débloquer ton indice !"));
          ind.append(l);
        });
        c.append(ind);
        if(!pc.arrive && !en.montre){
          const mo = el("button", "pl-b pl-go pl-en-montre", "📤 Montrer mon indice au clan"); mo.type = "button";
          mo.addEventListener("click", () => { mo.disabled = true; appel("plateauEnigmeMontrer", o.cours, e.id).then(r => { if(!vivant()) return; if(r && r.etat) montre(r.etat); },
            err => { mo.disabled = false; c.append(el("p", "pl-erreur", String(err && err.message || err).replace(/^Error:\s*/, "").replace(/.*is not a function.*/, "Bientôt disponible."))); }); });
          c.append(mo);
        }
        c.append(el("p", "pl-petit", "💬 Le chat sert à discuter de la réponse ; n'importe qui du clan tape le mot de passe."));
      } else {
      (en.mes || []).forEach(t => ind.append(el("p", "pl-en-mien", "🧩 " + t + "  · ton indice")));
      // Les indices gagnés par les camarades arrivés à la porte (Vincent, 16/12/2026), avec leur personnage.
      let vus = (en.mes || []).length;
      (en.autres || []).forEach(x => { const pi = (e.pions || []).find(y => y.p === x.p) || {};
        x.t.forEach(t => { vus++; const l = el("p", "pl-en-gagne"); l.append(persoDe(x.p, pi.v), el("span", null, " 🧩 " + t + "  · gagné par " + (x.n || x.p))); ind.append(l); }); });
      c.prepend(el("p", "pl-en-titre", "🔐 La porte de ton clan : trouvez le mot de passe ensemble !"));
      c.append(ind);
      const autres = Math.max(0, (en.n || 0) - vus);
      if(autres) c.append(el("p", "pl-en-autres", "🧩".repeat(autres) + " ➜ 💬"));
      }
      if(en.secours) c.append(el("p", "pl-en-secours", "💡 " + en.secours));
      const f = el("form", "pl-en-f"), t = el("input"), ok = el("button", "pl-b", "🗝️ Ouvrir");
      t.type = "text"; t.maxLength = 40; t.autocomplete = "off"; t.spellcheck = false; t.placeholder = "Mot de passe du clan…"; t.setAttribute("aria-label", "Le mot de passe de la porte");
      t.value = saisieEn; t.addEventListener("input", () => { saisieEn = t.value; }); ok.type = "submit";
      const attente = Number(en.attente) || 0;
      if(attente > 0){ ok.disabled = true; setTimeout(() => { if(ok.isConnected) ok.disabled = false; }, attente); }
      f.append(t, ok); c.append(f);
      f.addEventListener("submit", ev => {
        ev.preventDefault(); const v = t.value.trim(); if(!v || ok.disabled) return; ok.disabled = true;
        appel("plateauPorteEnigme", o.cours, e.id, v).then(r => {
          if(!vivant()) return;
          if(r && r.ok){ saisieEn = ""; porteClanVu = 0; porteD.classList.add("pl-ouvre"); confettis(fond, 40); annonce(fond, "🔓 " + e.perso + " Tu as ouvert la porte du clan !", true, 3);
            setTimeout(() => { if(vivant()) montre(r.etat); }, 1100); return; }
          if(r && r.ferme) return montre(r);
          c.classList.remove("pl-en-non"); void c.offsetWidth; c.classList.add("pl-en-non");
          setTimeout(() => { if(ok.isConnected) ok.disabled = false; }, 10000);
        }, err => { ok.disabled = false; c.append(el("p", "pl-erreur", String(err && err.message || err).replace(/^Error:\s*/, "").replace(/.*is not a function.*/, "Bientôt disponible."))); });
      });
      return c;
    }
    const portePoste = e => e.porteClan && e.porteClan.enigme ? carteEnigme(e) : cartePorte(e);
    /* L'atelier « Crée ton perso » : l'aperçu en grand, une ligne par couche, chaque choix montré en petit sur son propre
       perso. « C'est moi ! » l'enregistre pour toute l'année ; « Mon émoji » revient à l'émoji. */
    function editeurPixels(e, depart){
      fond.querySelectorAll(".pl-atelier").forEach(x => x.remove());
      const versIdx = v => { if(pxIdx(v)) return pxIdx(v); if(!avOk(v)) return Array(256).fill(-1); const g = pixelGrille(v), a = []; g.forEach(l => l.forEach(c => a.push(c ? pxProche(c) : -1))); return a; };
      // Ses costumes (trois au plus) : celui qu'il porte, puis les autres.
      const cost = (e.avc || []).filter(avOk).slice(0, 3); if(e.av && avOk(e.av) && !cost.includes(e.av)) cost.unshift(e.av);
      if(!cost.length) cost.push(depart); while(cost.length > 3) cost.pop();
      let ci = Math.max(0, cost.indexOf(e.av)), px = versIdx(cost[ci] === e.av && depart && !pxIdx(e.av) ? depart : cost[ci]), outil = "p", coul = 27, hist = [], appui = false;
      const z = el("div", "pl-atelier"), b = el("div", "pl-at-boite pl-px-ed"); z.setAttribute("role", "dialog"); z.setAttribute("aria-label", "Dessiner mon personnage");
      const grille = el("div", "pl-px-grille"), cellules = [], costs = el("div", "pl-px-cost"), msg = el("p", "pl-petit");
      const peint = () => { cellules.forEach((c, i) => { c.style.background = px[i] < 0 ? "" : PXPAL[px[i]]; }); apercu_(); };
      const apercu_ = () => { const bt = costs.children[ci]; if(bt) bt.innerHTML = pixelSvg(pxCode(px)); };   // le costume en cours, en petit, se met à jour
      const remplit = i => { const k = px[i], f = coul; if(k === f) return; const pile = [i]; while(pile.length){ const j = pile.pop(); if(px[j] !== k) continue; px[j] = f; const x = j % 16, y = Math.floor(j / 16);
        if(x > 0) pile.push(j - 1); if(x < 15) pile.push(j + 1); if(y > 0) pile.push(j - 16); if(y < 15) pile.push(j + 16); } };
      const agit_ = i => {
        if(outil === "i"){ if(px[i] >= 0){ coul = px[i]; outil = "p"; outils_(); palette_(); } return; }
        if(outil === "s"){ remplit(i); peint(); return; }
        px[i] = outil === "g" ? -1 : coul; cellules[i].style.background = px[i] < 0 ? "" : PXPAL[px[i]];
      };
      for(let i = 0; i < 256; i++){ const c = el("div"); c.dataset.i = String(i); cellules.push(c); grille.append(c); }
      grille.addEventListener("pointerdown", ev => { const c = ev.target.closest("[data-i]"); if(!c) return; ev.preventDefault(); hist.push(px.slice()); if(hist.length > 40) hist.shift(); appui = true; agit_(Number(c.dataset.i)); });
      grille.addEventListener("pointermove", ev => { if(!appui || outil === "s" || outil === "i") return; const c = document.elementFromPoint(ev.clientX, ev.clientY); if(c && c.parentNode === grille) agit_(Number(c.dataset.i)); });
      const lache = () => { if(appui){ appui = false; apercu_(); } };
      window.addEventListener("pointerup", lache); grille.addEventListener("pointerleave", () => {});
      const OUTILS = [["p", "✏️ Pinceau"], ["g", "🧽 Gomme"], ["s", "🪣 Remplir"], ["i", "💧 Pipette"]];
      const barre = el("div", "pl-px-outils"), pal = el("div", "pl-px-pal");
      const outils_ = () => barre.querySelectorAll("[data-o]").forEach(x => x.classList.toggle("pl-pris", x.dataset.o === outil));
      OUTILS.forEach(([k, t]) => { const bt = el("button", "pl-b pl-vide", t); bt.type = "button"; bt.dataset.o = k; bt.addEventListener("click", () => { outil = k; outils_(); }); barre.append(bt); });
      const annule = el("button", "pl-b pl-vide", "↩️ Annuler"), vide = el("button", "pl-b pl-vide", "🗑️ Tout effacer");
      [annule, vide].forEach(x => { x.type = "button"; barre.append(x); });
      annule.addEventListener("click", () => { if(hist.length){ px = hist.pop(); peint(); } });
      vide.addEventListener("click", () => { hist.push(px.slice()); px = Array(256).fill(-1); peint(); });
      const palette_ = () => pal.querySelectorAll("button").forEach((x, i) => x.classList.toggle("pl-pris", i === coul));
      PXPAL.forEach((c, i) => { const bt = el("button"); bt.type = "button"; bt.style.background = c; bt.title = "Couleur " + (i + 1); bt.addEventListener("click", () => { coul = i; if(outil === "g" || outil === "i") outil = "p"; outils_(); palette_(); }); pal.append(bt); });
      // Les costumes : trois cases, on passe de l'un à l'autre ; chacun garde son dessin.
      const costumes_ = () => { costs.replaceChildren(...[0, 1, 2].map(k => { const bt = el("button", k === ci ? "pl-pris" : null); bt.type = "button"; bt.title = "Costume " + (k + 1);
        const v = k === ci ? pxCode(px) : cost[k]; if(v && avOk(v)) bt.innerHTML = pixelSvg(v); else bt.textContent = "➕";
        bt.addEventListener("click", () => { cost[ci] = pxCode(px); ci = k; px = versIdx(cost[k] || pxCode(px)); hist = []; peint(); costumes_(); }); return bt; })); };
      const garde = el("button", "pl-b", "💾 Enregistrer : c'est moi !"), retour = el("button", "pl-b pl-vide", "🧩 Revenir aux choix tout faits"), ferme = el("button", "pl-at-x", "✖");
      [garde, retour, ferme].forEach(x => { x.type = "button"; }); ferme.title = "Fermer sans enregistrer"; ferme.setAttribute("aria-label", "Fermer");
      const quitte = () => { window.removeEventListener("pointerup", lache); z.remove(); };
      ferme.addEventListener("click", quitte);
      retour.addEventListener("click", () => { quitte(); atelierChoix(e); });
      garde.addEventListener("click", () => {
        if(px.filter(k => k >= 0).length < 12){ msg.textContent = "Dessine d'abord ton personnage (au moins quelques pixels)."; return; }
        cost[ci] = pxCode(px); const liste = cost.filter(x => x && avOk(x)).slice(0, 3); garde.disabled = true;
        appel("plateauAvatar", o.cours, cost[ci], liste).then(r => { quitte(); if(vivant()) montre(r); confettis(fond, 30); },
          err => { garde.disabled = false; msg.textContent = String(err && err.message || err).replace(/^Error:\s*/, "").replace(/.*(is not a function|Personnage inconnu).*/, "Pas encore possible : le professeur doit d'abord mettre le jeu à jour."); });
      });
      const gauche = el("div", "pl-px-g"), droite = el("div", "pl-px-d");
      gauche.append(el("h3", null, "✏️ Mon personnage, pixel par pixel"), grille);
      droite.append(el("p", "pl-px-explique", "Une image, ce sont de petits carrés de couleur : les pixels. Ton personnage en a 16 × 16 = 256."),
        el("b", null, "Les outils"), barre, el("b", null, "Les couleurs"), pal, el("b", null, "Mes costumes"), costs, garde, retour, msg);
      b.append(ferme, gauche, droite);
      z.tabIndex = -1; z.addEventListener("keydown", ev => { if(ev.key === "Escape"){ ev.stopPropagation(); quitte(); } if((ev.ctrlKey || ev.metaKey) && ev.key === "z"){ ev.preventDefault(); annule.click(); } });
      z.append(b); fond.append(z); peint(); outils_(); palette_(); costumes_(); z.focus();
    }
    function atelierChoix(){ atelier(true); }
    function atelier(){
      const e = dernier; if(!e || !e.perso) return;
      fond.querySelectorAll(".pl-atelier").forEach(x => x.remove());
      if(pxIdx(e.av) && !arguments[0]){ editeurPixels(e, e.av); return; }   // déjà dessiné pixel par pixel : on reprend son dessin
      let v = (avOk(e.av) ? e.av : "1" + String(Math.floor(Math.random() * 10)) + "1" + "0" + "0" + String([0, 1, 2, 3, 4, 5, 8, 9][Math.floor(Math.random() * 8)]) + "00").split("").map(Number);
      const z = el("div", "pl-atelier"), b = el("div", "pl-at-boite"), vue = el("div", "pl-at-vue"), grand = el("div"), lignes = el("div", "pl-at-lignes");
      z.setAttribute("role", "dialog"); z.setAttribute("aria-label", "Mon personnage");
      const COUCHES = [["🙂", 0, "peau"], ["💇", 1], ["🎨", 2, "chev"], ["👀", 3], ["👄", 7], ["👕", 4], ["🖌️", 5, "haut"], ["🧢", 6]];
      const dessine = () => {
        grand.innerHTML = avatarSvg(v.join(""));
        lignes.replaceChildren(...COUCHES.map(([ic, k, pal]) => {
          const l = el("div", "pl-at-ligne"); l.append(el("b", null, ic));
          for(let i = 0; i < AV.n[k]; i++){
            const bt = el("button", i === v[k] ? "pl-pris" : null); bt.type = "button";
            if(pal){ const pa = el("span", "pl-at-pastille"); pa.style.background = AV[pal][i]; bt.append(pa); }
            else { const w = v.slice(); w[k] = i; bt.innerHTML = avatarSvg(w.join("")); }
            bt.addEventListener("click", () => { v[k] = i; dessine(); });
            l.append(bt);
          }
          return l;
        }));
      };
      const hasard = el("button", "pl-b pl-vide", "🎲 Au hasard"), ok = el("button", "pl-b", "💾 Enregistrer : c'est moi !"), emoji = el("button", "pl-b pl-vide", "↩️ Mon émoji " + e.perso), msg = el("p", "pl-petit");
      [hasard, ok, emoji].forEach(x => { x.type = "button"; });
      hasard.addEventListener("click", () => { v = AV.n.map(n => Math.floor(Math.random() * n)); dessine(); });
      const garde = val => { ok.disabled = emoji.disabled = true;
        appel("plateauAvatar", o.cours, val).then(r => { z.remove(); if(vivant()) montre(r); if(val) confettis(fond, 30); },
          err => { ok.disabled = emoji.disabled = false; msg.textContent = String(err && err.message || err).replace(/^Error:\s*/, "").replace(/.*is not a function.*/, "Bientôt disponible."); }); };
      ok.addEventListener("click", () => garde(v.join("")));
      emoji.addEventListener("click", () => garde(""));
      // ✖ en haut à droite, comme les autres fenêtres (Vincent, 15/12/2026 : « j'ai dû chercher après »).
      const ferme = el("button", "pl-at-x", "✖"); ferme.type = "button"; ferme.title = "Fermer sans enregistrer"; ferme.setAttribute("aria-label", "Fermer"); ferme.addEventListener("click", () => z.remove());
      // L'éditeur de pixels (Vincent, 16/12/2026 : dans l'esprit de l'éditeur de costumes que les élèves connaissent, à notre façon).
      const pinceau = el("button", "pl-b pl-px-ouvre", "✏️ Dessiner pixel par pixel"); pinceau.type = "button";
      pinceau.addEventListener("click", () => { z.remove(); editeurPixels(e, v.join("")); });
      const actions = el("div", "pl-at-actions"); actions.append(pinceau, ok, hasard, emoji, msg);
      vue.append(el("h3", null, "🎨 Mon personnage"), grand, actions);
      const extras = el("div", "pl-at-extras"); extras.append(...extrasPerso);
      if(!(e.acc || []).length) extras.append(el("p", "pl-petit", "🎒 Ton sac à dos est encore vide : ta 3e bonne réponse y met un premier accessoire."));
      b.append(ferme, vue, lignes, extras);
      z.tabIndex = -1; z.addEventListener("keydown", ev => { if(ev.key === "Escape"){ ev.stopPropagation(); z.remove(); } }); z.append(b); fond.append(z); dessine();
    }
    const signature = e => JSON.stringify([e.moment, e.pauseAide > 0 ? Math.ceil(e.pauseAide / 60000) : 0, e.manche ? [e.manche.n, !!e.manche.attente, !!e.manche.pause] : 0, e.clan ? [e.clan.mien, !!e.clan.choisir, !!e.clan.vote] : 0, e.dc ? [e.dc.n, !!e.dc.gagnants, !!e.dc.repondu] : 0, e.porteClan ? [e.porteClan.c, e.porteClan.la, !!e.porteClan.arrive] : 0, e.pousse ? e.pousse.t : 0,
      !!e.attendGo, !!e.defi, (e.aides || []).length, e.moment || "", e.averti || 0, e.calme > 0, !!e.chut, e.enquete ? e.enquete.q : 0]);   // une aide reçue redessine (elle débloque la question mise de côté)   // « C'est parti ! » (16/12/2026, 1C : des postes restaient sur « Les clans sont prêts ») : le premier défi redessine tout
    let dcAvant, mAvant, skAvant, minuteurs = [];
    function recus(e){
      (e.recus || []).filter(m => m.t > motsVus && (e.mots || [])[m.k]).forEach(m => {
        const t = el("div", "pl-toast", "💌 " + m.de + (m.prenom ? " " + m.prenom : "") + " t'envoie : " + e.mots[m.k]); toast(t, 7000);
      });
      (e.recus || []).forEach(m => { motsVus = Math.max(motsVus, m.t); });
    }
    /* Aider un camarade du clan (Vincent, 15/12/2026 : « on clique sur le nom, on regarde la question tous ensemble de
       celui qui est bloqué et on l'aide, on lui donne des propositions ») : sa question en grand, un indice ou une
       proposition qui part dans le chat du clan, ou un petit mot. Il répond lui-même : la réponse n'est jamais montrée. */
    // Le plateau se redessine toutes les quelques secondes : il ne vole jamais le clavier d'un mini-jeu, de l'aide ou du
    // chat (une lettre tapée dans la mini-grille partait dans le défi).
    function focusLibre(){
      const a = document.activeElement;
      return !document.querySelector(".pl-mini, .pl-aide-boite") && !(a && a !== document.body && a.isConnected && a.matches && a.matches("input, textarea"));
    }
    /* Le pool du clan (Vincent, 17/12/2026 : « la partie clan à gauche, ils ne la regardent pas » ; « s'ils mettent leurs
       questions dans le clan, ça va dans le pool clan, puis ils voient les questions des autres membres ; l'idée, on travaille
       ensemble ») : sous le défi, une ligne du clan (personnages et cases), puis une carte par question ouverte avec « Aider ».
       La question reste tant que son auteur n'a pas répondu ; personne ne voit la réponse, on donne un indice. */
    const poolVu = {};
    function poolClan(e, plat){   // plat : dans la carte « Tu aides ton clan », sans titre ni cadre (Vincent, 20/12/2026 : compact)
      const mem = (e.clanEtat && e.clanEtat.membres) || [], autres = mem.filter(m => !m.moi && m.h), moi = mem.find(m => m.moi && m.h);
      const z = el("div", "pl-pool" + (plat ? " pl-pool-plat" : "")), ligne = el("div", "pl-pool-clan");
      if(!plat) z.append(el("h3", null, "🤝 Les questions de mon clan"));
      mem.forEach(m => { const x = el("span", "pl-pool-m" + (m.h ? " pl-pool-h" : "")); x.append(persoDe(m.p, m.v), document.createTextNode(" " + (m.moi ? "toi" : (m.n || "")) + (m.c !== undefined ? " · case " + m.c : "") + (m.h ? " 🙋" : ""))); ligne.append(x); });
      if(mem.length && !plat) z.append(ligne);
      if(moi) z.append(el("p", "pl-pool-moi", "📌 Ta question est dans le pool : ton clan la voit." + ((e.aides || []).length ? " 💡 " + e.aides.length + " indice" + (e.aides.length > 1 ? "s" : "") + " reçu" + (e.aides.length > 1 ? "s" : "") + "." : "")));
      if(!autres.length) z.append(el("p", "pl-petit", "Personne n'attend d'aide pour l'instant."));
      autres.slice(0, 4).forEach(m => {
        const c = el("div", "pl-pool-q"), qui = el("p", "pl-pool-qui"), q = el("p", "pl-aide-q", "…"), b = el("button", "pl-b pl-besoin-b", "💡 Aider " + (m.n || m.p));
        qui.append(persoDe(m.p, m.v), document.createTextNode(" " + (m.n || "") + (m.c !== undefined ? " · case " + m.c : "")));
        b.type = "button"; b.addEventListener("click", () => aider(m)); c.append(qui, q, b); z.append(c);
        const pose = r => { q.textContent = r && r.q ? "« " + r.q + " »" : "Sa question arrive…"; c.querySelectorAll(".pl-fig").forEach(x => x.remove()); const fg = r && figure(r.img); if(fg){ fg.classList.add("pl-fig-petit"); q.after(fg); } }, vu = poolVu[m.p];
        if(vu && vu.id === e.id && Date.now() - vu.t < 45000) pose(vu.r);
        else appel("plateauAideVoir", o.cours, e.id, m.p).then(r => { poolVu[m.p] = { id: e.id, t: Date.now(), r }; if(q.isConnected) pose(r); }, () => { q.textContent = ""; });
      });
      return z;
    }
    function aider(m){
      const e = dernier; if(!e) return;
      fond.querySelectorAll(".pl-aide-boite").forEach(x => x.remove());
      const b = el("div", "pl-aide-boite"), ferme = el("button", "pl-aide-x", "✖"); ferme.type = "button"; ferme.title = "Fermer";
      // Se ferme de partout (Vincent, 16/12/2026, en 1C : « on ne sait pas fermer le message ») : ✖, grand bouton, Échap, clic à côté.
      const fin = () => { b.remove(); document.removeEventListener("keydown", esc, true); document.removeEventListener("pointerdown", dehors, true); };
      const esc = ev => { if(ev.key === "Escape"){ ev.stopPropagation(); fin(); } };
      const dehors = ev => { if(b.isConnected && !b.contains(ev.target)) fin(); };
      ferme.addEventListener("click", fin);
      const fermeBas = el("button", "pl-b pl-aide-fin", "✖ Fermer"); fermeBas.type = "button"; fermeBas.addEventListener("click", fin);
      const nom = m.p + " " + (m.n || ""), corpsA = el("div", null, el("p", null, "La question arrive…"));
      b.append(ferme, el("h3", null, "🤝 Aider " + nom), corpsA, fermeBas); fond.append(b);
      // Échap tout de suite (16/12/2026 : rouverte juste après une fermeture automatique, elle ne se fermait plus à Échap dans
      // l'essai) ; le clic à côté seulement après le clic qui l'a ouverte. La bulle prend le clavier.
      document.addEventListener("keydown", esc, true); b.tabIndex = -1; b.addEventListener("keydown", esc);
      try { b.focus({ preventScroll: true }); } catch(_){}
      setTimeout(() => { if(b.isConnected) document.addEventListener("pointerdown", dehors, true); }, 0);
      appel("plateauAideVoir", o.cours, e.id, m.p).then(r => {
        if(!b.isConnected) return;
        if(!r || r.ferme){ corpsA.replaceChildren(el("p", null, "La partie est finie.")); return; }
        const parts = [];
        if(r.q) parts.push(el("p", "pl-aide-genre", (r.aide ? "🙋 " + (m.n || "") + " demande de l'aide · " : "") + (r.genre || "")), el("p", "pl-aide-q", "« " + r.q + " »"), ...[figure(r.img)].filter(Boolean));
        else parts.push(el("p", null, (m.n || "Ton camarade") + " n'a pas de question en cours : encourage-le !"));
        if(r.q){
          const f = el("form", "pl-aide-f"), t = el("input"), ok = el("button", "pl-b", "💡 Envoyer à " + (m.n || "lui") + " seulement"), msg = el("p", "pl-petit");
          t.maxLength = 160; t.placeholder = "Un indice, une proposition, une piste…"; ok.type = "submit";
          f.addEventListener("submit", ev => { ev.preventDefault(); const v = t.value.trim(); if(!v) return; ok.disabled = true;
            // L'indice ne va qu'au camarade (Vincent, 15/12/2026), jamais dans le chat du clan.
            appel("plateauAideIndice", o.cours, e.id, m.p, v).then(r => {
              ok.disabled = false; if(r && r.ferme){ msg.textContent = "La partie est finie."; return; }
              t.value = ""; aideDonnee = Date.now(); msg.textContent = "✅ Envoyé à " + (m.n || "ton camarade") + " seulement : il est le seul à le lire. Il répond lui-même, avec son essai.";
              setTimeout(() => { if(b.isConnected) fin(); }, 1600);   // envoyé : la bulle se ferme seule (Vincent, 16/12/2026)
            }, err => { ok.disabled = false; msg.textContent = String(err && err.message || err).replace(/^Error: /, ""); }); });
          f.append(t, ok); parts.push(f, msg);
        }
        if((e.mots || []).length){
          const mots = el("div", "pl-aide-mots");
          e.mots.forEach((x, k) => { const bt = el("button", null, x); bt.type = "button";
            bt.addEventListener("click", () => { mots.querySelectorAll("button").forEach(y => { y.disabled = true; });
              appel("plateauMot", o.cours, e.id, m.p, k).then(rr => { mots.replaceChildren(el("p", null, "💌 Envoyé !" + (rr && rr.coupPouce ? " 💪 Coup de pouce : +1 case à sa prochaine bonne réponse." : ""))); setTimeout(() => { if(b.isConnected) fin(); }, 1600); },
                err => { mots.replaceChildren(el("p", "pl-erreur", String(err && err.message || err).replace(/^Error:\s*/, ""))); }); });
            mots.append(bt); });
          parts.push(el("p", "pl-petit", "Ou un petit mot :"), mots);
        }
        corpsA.replaceChildren(...parts);
      }, err => { if(b.isConnected) corpsA.replaceChildren(el("p", "pl-erreur", String(err && err.message || err).replace(/^Error:\s*/, "").replace(/.*is not a function.*/, "Bientôt disponible."))); });
    }
    /* Un clic sur un camarade (Vincent, 16/12/2026 : « le nom de l'élève en surbrillance, et cliquer sur un petit
       encouragement ») : une bulle à côté de son pion, son prénom en grand, les petits mots tout faits. Fermée après
       l'envoi, par ✖, Échap ou un clic à côté. Il fait aussi son petit bond. */
    function bulleMots(e, p, ancre){
      document.querySelectorAll(".pl-mots-bulle").forEach(x => x.remove());
      const a = p, qui = ((e.pions || []).find(x => x.p === a) || {}).n || "", nom = a + (qui ? " " + qui : "");
      const boite = el("div", "pl-mots pl-mots-bulle"), x = el("button", "pl-mots-x", "✖"); x.type = "button"; x.setAttribute("aria-label", "Fermer");
      const fin = () => { boite.remove(); document.removeEventListener("keydown", esc, true); document.removeEventListener("pointerdown", loin, true); };
      const esc = k => { if(k.key === "Escape"){ k.preventDefault(); fin(); } };
      const loin = k => { if(!boite.contains(k.target)) fin(); };
      x.addEventListener("click", fin);
      boite.append(x, el("p", "pl-mots-nom", nom));
      if((e.mots || []).length){
        boite.append(el("p", null, "Lui envoyer un mot :"));
        e.mots.forEach((m, k) => {
          const b = el("button", null, m); b.type = "button";
          b.addEventListener("click", () => {
            boite.querySelectorAll("button:not(.pl-mots-x)").forEach(y => { y.disabled = true; });
            appel("plateauMot", o.cours, e.id, a, k).then(r => { boite.replaceChildren(x, el("p", null, r && r.ferme ? "La partie est finie." : "💌 Envoyé à " + nom + " !" + (r.coupPouce ? " 💪 Coup de pouce : +1 case à sa prochaine bonne réponse." : "") + " Il te reste " + r.reste + " mot" + (r.reste > 1 ? "s" : "") + ".")); setTimeout(fin, 1800); },
              err => { boite.append(el("p", "pl-erreur", String(err && err.message || err).replace(/^Error:\s*/, ""))); });
          });
          boite.append(b);
        });
      } else boite.append(el("p", "pl-etat", "Plus de petits mots pour cette partie."));
      fond.append(boite);
      const R = ancre.getBoundingClientRect(), W = boite.offsetWidth, H = boite.offsetHeight;
      boite.style.left = Math.max(8, Math.min(innerWidth - W - 8, R.left + R.width / 2 - W / 2)) + "px";
      boite.style.top = (R.bottom + H + 12 < innerHeight ? R.bottom + 8 : Math.max(8, R.top - H - 8)) + "px";
      document.addEventListener("keydown", esc, true); setTimeout(() => document.addEventListener("pointerdown", loin, true), 0);
    }
    corps.addEventListener("click", ev => {
      const pion = ev.target.closest ? ev.target.closest(".pl-pion") : null, e = dernier;
      if(!pion || !pion.dataset.p || pion.classList.contains("pl-moi") || !e || !e.perso || pion.closest(".pl-deplie")) return;
      pion.classList.remove("pl-hop"); void pion.offsetWidth; pion.classList.add("pl-hop");
      bulleMots(e, pion.dataset.p, pion);
    });
    let pret = "", pauseDe = {}, reglesEtat = {}, vuPoste = null, tresorVu = false, plusOuvert = false, pousseVu = null, rangee = "", bulleVue = false, clanVu = false, clanDeplie = false, clanGrandVu = false, clanReplie = false, roleVu = "", saisie = { k: 0, v: "" };   // { vu, moi, porte } du dessin précédent ; le trésor de la partie déjà annoncé
    /* Les rôles (Vincent, 15/12/2026 : des rôles « qui ont un vrai effet », joués d'un clic). */
    /* Les pouvoirs des rôles sur la ligne de chaque camarade, dans la liste du clan (Vincent, 16/12/2026 : « chercher sur le
       plateau, c'est pas toujours évident ») ; le bouton n'existe que pour celui qui a le rôle, et part une fois le pouvoir utilisé. */
    function boutonRole(e){
      const r = e.role; if(!r) return null;
      const agit = (fn, arg, b) => { b.disabled = true; appel(fn, o.cours, e.id, arg).then(x => { if(vivant()) montre(x); }, err => { b.disabled = false; b.textContent = "⚠️ " + String(err && err.message || err).replace(/^Error:\s*/, "").slice(0, 60); }); };
      const cible = m => (r.cibles || []).find(x => x.p === m.p);
      if(r.c === "enc" && (e.mots || []).length) return m => { const b = el("button", "pl-b pl-cg-enc", "💪 Encourager"); b.type = "button"; b.addEventListener("click", ev => { ev.stopPropagation(); bulleMots(e, m.p, b); }); return b; };
      if(r.c === "prot" && !r.fait) return m => { if(!cible(m)) return null; const b = el("button", "pl-b pl-cg-enc", "🛡️ Protéger"); b.type = "button"; b.addEventListener("click", ev => { ev.stopPropagation(); agit("plateauProtege", m.p, b); }); return b; };
      if(r.c === "ecl" && !r.fait) return m => { if(!cible(m)) return null; const b = el("button", "pl-b pl-cg-enc", "🔍 Son indice"); b.type = "button"; b.addEventListener("click", ev => { ev.stopPropagation(); agit("plateauEclaire", m.p, b); }); return b; };
      return null;
    }
    function carteRole(e){
      const r = e.role, c = el("div", "pl-role");
      c.append(el("p", null, r.i + " Ton rôle cette manche : " + r.n + ". " + r.m));
      const agit = (fn, arg) => { c.querySelectorAll("button").forEach(b => { b.disabled = true; });
        appel(fn, o.cours, e.id, arg).then(x => { if(vivant()) montre(x); }, err => { if(vivant()) { c.append(el("p", "pl-erreur", String(err && err.message || err).replace(/^Error:\s*/, ""))); } }); };
      if(r.c === "prot"){
        const prot = (r.cibles || []).find(x => x.ok);
        if(r.fait) c.append(el("p", "pl-etat", "🛡️ Tu protèges " + (prot ? prot.p + " " + prot.n : "un camarade") + " pour cette manche."));
        else if((r.cibles || []).length){ const l = el("div", "pl-role-choix");
          r.cibles.forEach(x => { const b = el("button", null, "🛡️ " + x.p + " " + x.n); b.type = "button"; b.addEventListener("click", () => agit("plateauProtege", x.p)); l.append(b); });
          c.append(l); }
      }
      if(r.c === "ecl"){
        if(r.fait) c.append(el("p", "pl-etat", "🔍 Tu as dévoilé un indice à ton clan pour cette manche."));
        else if((r.cibles || []).length){ const l = el("div", "pl-role-choix");
          r.cibles.forEach(x => { const b = el("button", null, "🔍 L'indice de " + x.p + " " + x.n); b.type = "button"; b.addEventListener("click", () => agit("plateauEclaire", x.p)); l.append(b); });
          c.append(l); }
        else c.append(el("p", "pl-etat", "🔍 Quand ton clan arrive devant la porte, reviens ici."));
      }
      if(r.c === "cap"){
        if(r.fait || r.choisi) c.append(el("p", "pl-etat", "🧭 Sujet du prochain défi de clan : " + (r.choisi || "choisi") + "."));
        else { const l = el("div", "pl-role-choix");
          (r.sujets || []).forEach(g => { const b = el("button", null, g); b.type = "button"; b.style.borderColor = COULEURS[g] || ""; b.addEventListener("click", () => agit("plateauSujet", g)); l.append(b); });
          c.append(l); }
      }
      return c;
    }
    let dcAnimVu = "", dcFinVu = "", bandeauDc = null, bandeauT = 0;
    function placeDc(){
      const g = corps.querySelector(".pl-gauche"), z = fond.querySelector(".pl-dc-grand.pl-dc-dans");
      if(!g) return;
      if(z && z.parentNode !== g) g.prepend(z);
      g.classList.toggle("pl-gauche-dc", !!z); corps.classList.toggle("pl-dc-actif", !!z);
    }
    /* Le jeu dort sous la carte du duel : sans « inert », le clavier partait encore dans le défi caché derrière. */
    function duelSeul(){ const la = enDuel(fond); if(corps.inert === la) return; corps.inert = la;
      if(la){ if(corps.contains(document.activeElement)) document.activeElement.blur(); }
      else { gardes.splice(0).forEach(([t, ms]) => toast(t, ms)); const c = corps.querySelector(".pl-que-defi .pl-defi input"); if(c && c.offsetParent && focusLibre()) c.focus(); } }
    function reprise(z, b, ar){
      const n = el("p", "pl-repr-n"); let s = 5;
      b.replaceChildren(el("p", "pl-repr-t", ar ? "⚔️ Le duel est fini." : "⚔️ Le défi de clan est fini."), el("h2", null, "🎲 On reprend le jeu de plateau"),
        el("p", null, "Chacun retrouve son défi, tranquillement. Bloqué ? Demande à ton clan."), n);
      b.classList.add("pl-repr");
      const tic = () => { if(!z.isConnected) return; if(s <= 0){ z.remove(); placeDc(); duelSeul(); return; } n.textContent = String(s--); setTimeout(tic, 1000); }; tic();
    }
    function dcGrand(e){
      try {
        clearInterval(bandeauT); if(bandeauDc) { bandeauDc.remove(); bandeauDc = null; }
        if(e.dcPrevu){
          const fin = Date.now() + (e.dcPrevu.reste || 0); bandeauDc = el("div", "pl-dc-bandeau"); fond.append(bandeauDc);
          if(e.dcPrevu.ar) bandeauDc.classList.add("pl-ar-bandeau");
          const tic = () => { const s = Math.max(0, Math.ceil((fin - Date.now()) / 1000)); bandeauDc.textContent = e.dcPrevu.ar ? (s <= 5 ? "⚔️ " + (s || "L'ARÈNE !") : "⚔️ L'arène ouvre dans " + s + " s : regroupe-toi avec ton clan !")
            : "⚔️ Défi de clan dans " + Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0") + " : prépare-toi avec ton clan !"; };
          tic(); bandeauT = setInterval(tic, 1000);
        }
        const vieux = fond.querySelector(".pl-dc-grand"), dc = e.dc;
        // D'abord son clan et son drapeau : le défi de clan ne passe pas par-dessus ce choix.
        const pret_ = e.clan && e.clan.mien >= 0 && !e.clan.choisir && !(e.clan.vote && e.clan.monVote < 0);
        if(vieux && vieux.dataset.res && (!dc || dc.gagnants)) return;   // le résultat puis « on reprend » vont au bout, puis s'effacent
        if(!dc || !pret_){ if(vieux) vieux.remove(); duelSeul(); return; }
        // La réponse du clan est partie (Vincent, 16/12/2026 : « on doit attendre presque 2 minutes où il se passe rien ») :
        // la carte se referme, le jeu reprend ; un bandeau compte jusqu'au résultat, qui s'ouvre en grand.
        if(dc.repondu && !dc.gagnants && !dc.ar){   // l'arène, elle, reste à l'écran jusqu'au résultat : tout le monde la regarde
          if(vieux) vieux.remove(); duelSeul(); clearInterval(bandeauT); if(bandeauDc) bandeauDc.remove();
          const fin = Date.now() + (dc.reste || 0), rep = dc.reponse ? "« " + dc.reponse.x + " »" : "";
          bandeauDc = el("div", "pl-dc-bandeau"); fond.append(bandeauDc);
          const tic = () => { const s = Math.max(0, Math.ceil((fin - Date.now()) / 1000)); bandeauDc.textContent = "📨 Réponse du clan envoyée " + rep + " · résultat dans " + Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0") + ". Continue à jouer !"; };
          tic(); bandeauT = setInterval(tic, 1000); return;
        }
        const mienDeja = (dc.props || []).some(x => x.mien) ? "p" : "";
        const cle = e.id + ":" + dc.n, etape = cle + (dc.gagnants ? "g" : dc.repondu ? "r" : "q" + mienDeja + (dc.capitaine ? "c" : ""));
        if(vieux && vieux.dataset.k === etape){ rafraichitDc(vieux, e); return; }   // déjà à l'écran : on ne le redessine pas (la saisie reste)
        if(vieux) vieux.remove();
        // Page ouverte (ou rechargée) après la fin : ce résultat est passé, on ne le remontre pas.
        if(dc.gagnants){ const passe = dcFinVu === cle || dcAvant === undefined; dcFinVu = cle; if(passe){ duelSeul(); return; } }
        const z = el("div", "pl-dc-grand" + (dc.ar ? " pl-ar" : "")), b = el("div", "pl-dc-boite"); z.setAttribute("role", "dialog"); z.style.zIndex = "2950"; z.dataset.k = etape;
        if(dcAnimVu !== cle && !dc.gagnants){
          dcAnimVu = cle;
          const entree = el("div", "pl-dc-entree");
          (e.clan && e.clan.clans || []).filter(x => x.membres).forEach((x, i) => { const d = drapeau(x, "pl-grand"); d.style.animationDelay = (i * .25) + "s"; entree.append(d); });
          b.append(el("p", "pl-dc-titre", dc.ar ? "⚔️ L'ARÈNE ⚔️" : "⚔️ DÉFI DE CLAN ⚔️"), entree);
        }
        b.append(carteDc(e)); z.append(b); fond.append(z); duelSeul(); if(!dc.gagnants) z.dataset.fin = Date.now() + (dc.reste || 0);
        // Après l'entrée en grand, le défi se pose à la place du plateau : le bloc du clan et son chat restent visibles
        // juste en dessous, pour réfléchir ensemble (Vincent, 15/12/2026).
        const poser = () => { if(!z.isConnected) return; z.classList.add("pl-dc-dans"); z.style.zIndex = ""; placeDc(); };
        // Vincent (15/12 soir) : le défi reste au milieu de l'écran, sans se déplacer ensuite.
        void poser;
        // Le résultat, puis « c'est fini, on reprend », puis le jeu : trois temps, jamais deux choses ensemble.
        if(dc.gagnants){ z.dataset.res = "1"; setTimeout(() => { if(z.isConnected) reprise(z, b, !!dc.ar); }, dc.ar ? 10000 : 7000); }
      } catch(x){ try { console.error("plateau dcGrand", x); } catch(_){} }
    }
    /* L'île du clan, seule à l'écran (23/12/2026) : le plateau s'efface derrière elle, le chat du clan vient à côté des blocs
       (« Parlez-vous dans le chat du clan » : la fenêtre le cachait). Elle reste ouverte aux relectures ; ouverte pendant
       un moment sans défi, elle se ferme avec lui, et toujours quand un duel commence. */
    let ileFen = null, ileLue = null;   // ileLue : la plus fraîche, pour rouvrir l'île sans revenir en arrière
    function chatDansIle(){ const f = ileFen; if(!f || !f.ed || !chatPartie) return;
      f.marque.remove(); if(chatZ.isConnected && !f.z.contains(chatZ)) chatZ.before(f.marque); f.ed.ed.lastChild.append(chatZ); }
    function fermeIle(){ const f = ileFen; if(!f) return; ileFen = null; if(f.ed) f.ed.envoie();
      if(f.marque.isConnected) f.marque.replaceWith(chatZ); f.z.remove(); clearInterval(f.tic); fond.classList.remove("pl-ile-la"); }
    function ouvreIle(e, mon){
      if(ileFen) return;
      const z = el("div", "pl-ile-fen"), fermer = el("button", "pl-b pl-vide pl-ile-fermer", "✖ Retour au plateau"); fermer.type = "button";
      z.setAttribute("role", "dialog"); z.append(fermer, el("p", "pl-petit", "Chargement de l'île…")); fond.append(z); fond.classList.add("pl-ile-la");
      const f = ileFen = { z, ed: null, marque: document.createComment("chat"), pause: e.pauseAide > 0, tic: 0 }, fin = Date.now() + (e.pauseAide || 0) - (Date.now() - (e.luA || Date.now()));
      fermer.addEventListener("click", fermeIle);
      chargeIles().then(() => {
        if(ileFen !== f) return; z.lastChild.remove();
        f.ed = window.Iles.editeur(z, { clan: mon ? { i: mon.i, n: mon.n, coul: mon.coul } : null,
          poser: (x, y, l) => appel("plateauIle", o.cours, e.id, x, y, l).then(r => { if(r && r.ferme) montre(r); else if(r && r.ile) ileLue = r.ile; return r; }) });
        f.ed.maj(ileLue || e.ile); chatDansIle();
        if(f.pause){ const t = el("p", "pl-ile-temps"), dit = () => { t.textContent = "⏳ " + tempsDc(fin - Date.now()) + " pour construire ensemble"; }; dit(); f.tic = setInterval(dit, 1000); f.ed.ed.lastChild.prepend(t); }
      }, () => { if(ileFen === f) z.lastChild.textContent = "L'île ne se charge pas : recharge la page (F5)."; });
    }
    function montre(e, retour){
      if(e && e.ile) ileLue = e.ile;
      if(ileFen && ileFen.ed && e && e.ile) ileFen.ed.maj(e.ile);
      if(ileFen && (!e || e.ferme || ileFen.pause && !(e.pauseAide > 0) || e.dc && !e.dc.gagnants && !e.dc.repondu)) fermeIle();
      if(dernier && dernier.moment === "perso" && dernier.pauseAide > 0 && e && !(e.pauseAide > 0) && fond.querySelector(".pl-atelier")) toast(el("div", "pl-toast", "⏰ Le moment du personnage est fini : enregistre ton dessin, les défis commencent."), 10000);
      const ecritChat = ileFen && document.activeElement === chatT; if(e) e.luA = e.luA || Date.now();
      if(e && e.ile) chargeIles().catch(() => {});
      if(!e || e.ferme){ p.fermeChat(); partie = null; fond.remove(); return; }
      if(!e.perso) return choix(e);
      const avant = vuPoste, porteCase = e.porte ? e.porte.c : 0;
      vuPoste = { vu: (e.pions || []).reduce((m, x) => Math.max(m, x.c), 0), moi: e.case, porte: porteCase };
      note.textContent = e.perso + " Tu es à la case " + e.case + " sur " + e.cases + "." + ((e.acc || []).length ? "  🎒 Ton sac : " + (e.acc || []).length + " accessoire" + ((e.acc || []).length > 1 ? "s" : "") : "") + "  Monde de la semaine : " + MONDE.nom;
      if(e.tresor && !tresorVu){ tresorVu = true; if(!(retour && retour.tresor)){ const t = el("div", "pl-toast", "💎 " + e.tresor.prenom + " a trouvé le trésor caché de la case " + e.tresor.c + " : tu reçois 💎 !"); toast(t, 8000); } }
      const grille = el("div", "pl-corps"), cote = el("div", "pl-cote");
      let clanBas = null;
      dernier = e; recus(e); cote.append(zoneMots); btnAtelier.hidden = false; btnJoueurs.hidden = !(e.pions || []).length;
      // Les clans et le défi de clan : en tête, ils durent une minute ou deux. Le poste se relit à la fin de leur chrono.
      minuteurs.forEach(clearTimeout); minuteurs = [];
      const relisTout = () => {
        if(!vivant() || envoiEnCours()) return;
        appel("plateauMoi", o.cours).then(x => {
          if(vivant() && grille.isConnected && !envoiEnCours()) montre(x);
        }, () => {});
      };
      if(e.clan && (e.clan.choisir || e.clan.vote)) minuteurs.push(setTimeout(relisTout, (e.clan.reste || 0) + 1500));
      // L'arène est synchronisée (Vincent, 21/12/2026) : le serveur donne une heure de début et une heure de fin ; chaque poste
      // se relit lui-même à ces heures-là, au lieu d'attendre sa relecture habituelle (20 s).
      if(e.dc && !e.dc.gagnants) minuteurs.push(setTimeout(relisTout, (e.dc.reste || 0) + (e.dc.ar ? 1200 : 2500)));
      if(e.dcPrevu) minuteurs.push(setTimeout(relisTout, (e.dcPrevu.reste || 0) + (e.dcPrevu.ar ? 300 : 1500)));
      if(e.dc && e.dc.ar && e.dc.gagnants && e.dc.reste === 0) minuteurs.push(setTimeout(relisTout, 11000));   // après le résultat, le jeu reprend
      // Le défi de clan, un vrai moment (Vincent, 15/12/2026 : « tous s'arrêtent », « un minuteur dans 5 min ») : annoncé par
      // un bandeau à rebours, puis en grand par-dessus tout le plateau ; le résultat aussi, quelques secondes.
      dcGrand(e);
      dcAvant = e.dc ? e.dc.n + (e.dc.gagnants ? "g" : "") : "";
      // Les manches : le point des clans au tableau, puis la manche suivante pour tous.
      const mSig = e.manche ? e.manche.n + (e.manche.pause ? "p" : "") : "";
      if(mAvant !== undefined && mSig !== mAvant && e.manche){ if(e.manche.pause) annonce(fond, "📣 Point des clans au tableau !", true); else annonce(fond, "✨ " + CHAPITRES[Math.max(0, Math.min(2, e.manche.n - 1))].nom, true); }
      // Le bilan aussi sur les postes, au même écran que le tableau (Vincent, 15/12/2026) ; il ne rebouge pas au redessin.
      try {
        const bv = e.manche && e.manche.pause && e.bilanVu, vieuxB = fond.querySelector(".pl-point-poste");
        if(!bv){ if(vieuxB) vieuxB.remove(); }
        else {
          const ecr = bilanEcrans(bv), k = Math.max(0, Math.min(ecr.length - 1, Number(bv.ecran) || 0)), cleB = e.id + ":" + e.manche.n + ":" + k + (bv.bilan && bv.bilan.belle && bv.bilan.belle.r ? ":r" : "");
          if(!vieuxB || vieuxB.dataset.k !== cleB){
            if(vieuxB) vieuxB.remove();
            const pb = el("div", "pl-point pl-point-poste"); pb.dataset.k = cleB;
            ecr.forEach((x, n) => { x.hidden = n !== k; if(n === k) x.classList.add("pl-ecran-neuf"); pb.append(x); });
            pb.append(el("p", "pl-petit", "📺 Le bilan se suit au tableau, avec toute la classe."));
            fond.append(pb);
          }
        }
      } catch(_){}
      mAvant = mSig;
      // Un costume neuf (gagné par un mini-jeu, un défi de clan ou l'arrivée) : on le dit en grand.
      const skN = (e.skins || []).length;
      if(skAvant !== undefined && skN > skAvant){ const s = SKINS[e.skins[skN - 1]]; annonce(fond, "🎨 Nouveau costume : " + (s ? s.n : "surprise") + " ! Ton personnage le porte déjà.", true); }
      skAvant = skN;
      /* Passe « simplicité » (Vincent, 15/12/2026 : « pas compliqué, surprenant, que tout le monde puisse participer ») :
         une seule chose à faire à la fois, en grand (le clan, puis le défi de clan, puis le mini-jeu, puis le défi) ;
         le reste (scores des clans, porte, carte du jour, boîte à idées) se range dans « Plus d'infos », fermé. */
      const plus = [], cClan = carteClan(e);
      const clanAction = !!(e.clan && (e.clan.choisir || (e.clan.vote && e.clan.monVote < 0)));
      let action = clanAction ? cClan : null;   // le défi de clan se joue en grand, par-dessus (dcGrand)
      // Le clan dans un seul bloc, sous le plateau (Vincent, 15/12/2026 : « la partie clan devrait être dans l'espace vide
      // juste en dessous du plateau », « la partie chat dans le même bloc ») : membres et objectif, chat, drapeau et scores.
      const blocClan = !!(e.clan && e.clan.mien >= 0 && !e.clan.choisir);
      if(cClan && cClan !== action && !blocClan) plus.push(cClan);
      // La minute « ce que j'ai appris » (Vincent, 15/12/2026) : ses défis joués, une phrase avant les défis bonus.
      if(!action && e.appris && !e.appris.envoye){
        const ap = el("div", "pl-carte pl-appris"), t = el("textarea"), ok = el("button", "pl-b", "Envoyer ma phrase"), msg = el("p");
        t.maxLength = 150; t.rows = 2; t.placeholder = "Aujourd'hui, j'ai appris que… (150 caractères)"; ok.type = "button";
        ok.addEventListener("click", () => {
          if(ok.disabled || t.value.trim().length < 5) return; ok.disabled = true;
          appel("plateauAppris", o.cours, e.id, t.value).then(x => { if(!vivant()) return; if(x && x.ferme) return montre(x); annonce(fond, "📝 Merci ! Ta phrase est partie au tableau.", true); appel("plateauMoi", o.cours).then(y => { if(vivant()) montre(y); }, () => {}); },
            err => { ok.disabled = false; msg.className = "pl-erreur"; msg.textContent = String(err && err.message || err).replace(/^Error:\s*/, "").replace(/.*is not a function.*/, "Recharge la page (F5)."); });
        });
        ap.append(el("h3", null, "📝 Une minute : ce que j'ai appris"), el("p", null, "Tes défis sont joués. Écris une phrase sur une chose que tu as apprise pendant le jeu."), t, ok, msg);
        action = ap;
      }
      // Le résultat d'un duel ou d'un défi de clan ne vit que dans sa grande carte (Vincent, 21/12/2026) : il s'efface avec elle.
      if(e.clanEtat && e.clanEtat.membres && e.clan && e.clan.mien >= 0 && !e.clan.choisir){
        try {
          clanBas = clanGrand(e, aider, boutonRole(e));   // en grand, sous le plateau (Vincent, 15/12/2026 : « voir le clan en grand en bas du plateau »)
        } catch(_){}
      }
      if(e.clan && e.clan.mien >= 0 && !e.clan.choisir){   // la bande du clan, toujours visible (Vincent, 15/12/2026 : « voir ce qui se passe dans le clan »)
        try {
          const mon = e.clan.clans[e.clan.mien], b = el("div", "pl-bande"); b.style.setProperty("--pl-clan", mon.coul || "#5b6873");
          b.append(drapeau(mon), el("span", null, mon.i + " " + mon.n + " · ✅ " + (mon.bonnes || 0) + (mon.victoires ? " · 🏅 " + mon.victoires : "")));
          if(e.porteClan) b.append(el("span", null, "🔑 " + e.porteClan.la + "/" + e.porteClan.total + " à la porte " + e.porteClan.c));
          const aide = (e.pions || []).filter(p => p.h && p.k === e.clan.mien && p.p !== e.perso).map(p => p.p + (p.n ? " " + p.n : ""));
          if(aide.length) b.append(el("span", null, "🙋 " + aide.join(", ") + " demande de l'aide"));
          if(e.ile){
            const bi = el("button", "pl-b pl-ile-btn" + (e.ile.ib ? " pl-ile-plein" : ""), "🏝️ Notre île · 🧱 " + (e.ile.ib || 0)); bi.type = "button";
            bi.title = e.ile.ib ? "Pose tes blocs sur l'île de ton clan" : "Chaque bonne réponse donne " + (e.ile.par || 3) + " blocs";
            bi.addEventListener("click", () => ouvreIle(e, mon)); b.append(bi);
          }
          if(clanReplie){ clanReplie = false; b.classList.add("pl-replie"); }
          b.classList.add("pl-bande-clic"); b.title = clanDeplie ? "Replier les clans" : "Voir les scores des clans";
          b.append(el("span", "pl-bande-plus", clanDeplie ? "▲" : "▼ les clans"));
          b.addEventListener("click", ev => { if(ev.target.closest("button")) return; clanDeplie = !clanDeplie; if(dernier) montre(dernier); });
          cote.append(b);
        } catch(_){}
      }
      // Le rôle en badge (Vincent, 16/12/2026 : regrouper personnage, clan, île et rôle, « gagner pas mal de place ») :
      // l'explication s'ouvre au clic ; elle a déjà été dite en grand au début de la manche.
      if(e.role){ const cr = carteRole(e), d = el("details", "pl-role-badge"), r = e.role;
        cr.firstChild.remove(); d.append(el("summary", null, "🎭 Ton rôle : " + r.i + " " + r.n), el("p", null, r.m), ...(cr.children.length ? [cr] : []));
        const bande = cote.querySelector(".pl-bande-clic"); if(bande) bande.after(d); else cote.append(d); }
      // Un rôle qui demande un choix (Vincent, 15/12/2026 : « ils ne voient pas quand ils sont protecteur qu'ils doivent choisir
      // qui protéger », « un grand pop-up tranquille, puis on continue ») : une fois par manche, en grand, sans minuteur.
      try {
        // Au début de chaque manche, chaque rôle en grand, avec « J'ai compris » (Vincent, 16/12/2026 : « expliquer clairement »).
        const r = e.role, aChoisir = r && !e.attendGo && !e.pasOuvert && !(e.clan && (e.clan.choisir || (e.clan.vote && e.clan.monVote < 0)));
        const cle = e.id + ":" + (e.manche ? e.manche.n : 1) + ":" + (r && r.c);
        if(aChoisir && roleVu !== cle){
          roleVu = cle;
          const z = el("div", "pl-mini pl-role-grand"), b = el("div", "pl-mini-boite"); z.setAttribute("role", "dialog");
          const plusTard = el("button", "pl-b pl-go", (e.manche ? e.manche.n : 1) > 1 ? "👍 J'ai compris" : "🚀 C'est parti !"); plusTard.type = "button"; plusTard.addEventListener("click", () => z.remove());
          const cr = carteRole(e); cr.firstChild.remove();
          const nomClan = e.clan && e.clan.mien >= 0 && e.clan.clans ? e.clan.clans[e.clan.mien] : null;
          b.append(el("p", "pl-petit", nomClan && nomClan.n ? "🎭 Ton clan " + (nomClan.i || "") + " " + nomClan.n + ", ton rôle cette manche" : "🎭 Ton rôle dans ton clan, cette manche"), el("h2", null, r.i + " " + r.n), el("p", "pl-role-phrase", r.m), ...(cr.children.length ? [cr] : []), plusTard);
          b.addEventListener("click", ev => { if(ev.target.tagName === "BUTTON" && ev.target !== plusTard) setTimeout(() => z.remove(), 300); });
          z.append(b); fond.append(z);
        }
      } catch(_){}   // une ligne, qui tourne à chaque manche ; protecteur et capitaine agissent d'un clic
      if(e.protege) cote.append(el("p", "pl-etat", "🛡️ Un camarade te protège : si tu rates ta prochaine réponse, tu auras un second essai."));
      if(e.coupPouce) cote.append(el("p", "pl-etat", "💪 Coup de pouce reçu : ta prochaine bonne réponse te fait avancer d'une case de plus."));
      const pcl = e.porteClan;
      // La porte du clan vient de s'ouvrir (un camarade a trouvé le mot de passe) : en grand.
      if(porteClanVu && (!pcl || pcl.c !== porteClanVu) && e.case >= porteClanVu) annonce(fond, "🔓 Ton clan a ouvert la porte " + porteClanVu + " !", true, 3);
      porteClanVu = pcl ? pcl.c : 0;
      annonceTerr(fond, e);
      // L'avertissement du professeur (17/12/2026) : en grand sur son poste, une fois par avertissement.
      if(avertiVu !== null && (e.averti || 0) > avertiVu){
        const za = el("div", "pl-mini pl-chut pl-averti"), ba = el("div", "pl-mini-boite"); za.setAttribute("role", "alertdialog");
        ba.append(el("p", "pl-chut-g", "🤫"), el("h2", null, "Avertissement du professeur"), el("p", null, e.calme > 0 ? "Tu parlais à voix haute : deux minutes de calme, sans défi." : "On parle à son clan dans le chat, pas à voix haute. Au prochain avertissement : deux minutes de calme."));
        za.append(ba); fond.append(za); setTimeout(() => za.remove(), 6000); }
      avertiVu = e.averti || 0;
      // Le guide : son indice a aidé un camarade à trouver (une clé pour lui).
      if(guidesVu !== null && (e.guides || 0) > guidesVu) annonce(fond, "🗝️ Ton indice a aidé ton clan !", true);
      guidesVu = e.guides || 0;
      if(pcl && !pcl.enigme && pcl.arrive && (pcl.manquent || []).length) cote.append(el("p", "pl-etat pl-aide", "🤝 Ton clan attend " + pcl.manquent.map(x => x.p + " " + x.n + " (case " + x.c + ")").join(", ")
        + ". Va les aider ! Et chacune de tes bonnes réponses pousse le plus en retard d'une case."));
      if(e.idees && !bulleVue && e.defi && !e.defi.bonus && e.defi.k === 4){ bulleVue = true; const t = el("div", "pl-toast pl-bulle", "🐞 Tu as vu un bug ou tu as une idée ? Le bouton « Une idée, un bug, une faille » est en bas : tu es testeur du jeu !"); toast(t, 9000); }
      // La reprise après une pause (Vincent, 15/12/2026) : annoncée une fois par reprise.
      if(e.repris){ const k = "pl-repris:" + e.id + ":" + e.repris; let vu = false; try { vu = sessionStorage.getItem(k) === "1"; sessionStorage.setItem(k, "1"); } catch (x) {} if(!vu) annonce(fond, "▶️ On reprend la partie là où elle en était !", true); }
      if(e.pousse && pousseVu !== null && e.pousse.t > pousseVu) annonce(fond, "💪 Ton clan t'a poussé d'une case !", true);
      pousseVu = e.pousse ? e.pousse.t : 0;
      if(retour) cote.append(el("p", "pl-retour " + (retour.juste ? "pl-ok" : "pl-non"), retour.texte));
      if(retour && retour.effet) cote.append(el("p", "pl-etat pl-effet", retour.effet));
      else if(e.prison) cote.append(el("p", "pl-etat", "⛓️ Tu es en prison : ta prochaine bonne réponse te libère."));
      else if(e.etoile) cote.append(el("p", "pl-etat", "✨ Ta prochaine bonne réponse compte double."));
      if(retour && retour.juste) confettis(fond);
      // La porte que la classe vient d'ouvrir, l'arrivée : en grand. La case cadeau où j'arrive : à ouvrir moi-même.
      if(avant && avant.porte && avant.porte !== porteCase) annonce(fond, "🔓 La classe a ouvert la porte de la case " + avant.porte + " !");
      else if(avant && avant.moi < e.cases && e.case >= e.cases) annonce(fond, "🏁 " + e.perso + " Tu es arrivé au bout du plateau !");
      if(avant && e.case > avant.moi){
        let k = 0; for(let i = avant.moi + 1; i <= e.case; i++) if(cadeau(i, e.cases)) k = i;
        if(k){
          const cad = el("div", "pl-cadeau"), ouvre = el("button", null, "🎁"); ouvre.type = "button"; ouvre.setAttribute("aria-label", "Ouvrir le cadeau de la case " + k);
          ouvre.addEventListener("click", () => { const im = el("img", "pl-fait-img"); im.alt = ""; if(CADEAUX_IMG[k]) im.src = ICI.replace(/pas-a-pas\/plateau\.js.*$/, "jeux/quiz/img/" + CADEAUX_IMG[k] + ".svg");
            cad.replaceChildren(el("p", null, "Le savais-tu ?"), ...(CADEAUX_IMG[k] ? [im] : []), el("p", "pl-fait", cadeau(k, e.cases))); confettis(fond, 25); });
          cad.append(el("p", null, "Case cadeau ! Clique pour l'ouvrir."), ouvre);
          cote.append(cad);
        }
      }
      if(e.double) cote.append(el("p", "pl-retour pl-ok", "🎲 Tu es tiré au sort : ta bonne réponse compte double !"));
      else if(CARTES[e.carte]) plus.push(el("p", "pl-carte", CARTES[e.carte]));
      // L'arrivée (Vincent, 15/12/2026 : « je suis arrivé au bout et je peux toujours continuer à jouer », « il faut qu'ils
      // aient des récompenses ») : ses défis comptent pour son clan, et la salle des mini-jeux s'ouvre, pour le plaisir.
      if(e.case >= e.cases) cote.append(arcade(fond, e.perso));
      // Fin de manche ou de partie (Vincent, 15/12/2026 : « un mode fin de partie où ils peuvent profiter de leurs cadeaux,
      // les mini-jeux gagnés ») : la salle des mini-jeux, pour le plaisir, en attendant la suite.
      else if(e.manche && (e.manche.attente || e.reste === 0)) cote.append(arcade(fond, e.perso, e.reste === 0 ? "🎉 Tes défis sont finis ! Bravo " + e.perso : "⏸️ Ta manche est finie ! Bravo " + e.perso,
        e.reste === 0 ? "Tu peux encore aider ton clan avec les défis bonus." : "La manche suivante arrive quand le professeur la lance. En attendant, tes défis bonus donnent des points à ton clan."));
      /* La case 🔎 Enquête (Vincent, 21/12/2026) : la page s'ouvre dans un 2e onglet, on y cherche, on répond ici.
         5 minutes, un seul essai, +3 cases si c'est juste. Le serveur garde la réponse. */
      if(e.enquete && !action){
        const en = e.enquete, q = el("div", "pl-enquete"), lien = el("a", "pl-b pl-enq-lien", "📖 Ouvrir la page « " + en.page + " »"),
          chrono = el("p", "pl-enq-chrono"), f = el("form", "pl-enq-f"), champ = el("input"), ok = el("button", "pl-b", "Répondre"), fin = Date.now() + (en.reste || 0);
        lien.href = en.url; lien.target = "_blank"; lien.rel = "noopener";
        champ.maxLength = 80; champ.placeholder = "Ta réponse, trouvée sur la page"; champ.setAttribute("aria-label", "Ta réponse"); ok.type = "submit";
        const tic = () => { if(!chrono.isConnected) return clearInterval(t); const r = Math.max(0, fin - Date.now()), m = Math.floor(r / 60000), sec = Math.floor(r / 1000) % 60;
          chrono.textContent = "⏱ " + m + ":" + String(sec).padStart(2, "0"); if(!r){ clearInterval(t); ok.disabled = champ.disabled = true; } }, t = setInterval(tic, 1000);
        setTimeout(tic, 0);
        f.addEventListener("submit", ev => { ev.preventDefault(); const v = champ.value.trim(); if(!v) return; ok.disabled = champ.disabled = true;
          appel("plateauEnquete", o.cours, e.id, v).then(r => {
            if(!vivant()) return;
            if(!r || r.ferme) return montre(r);
            if(r.deja) return montre(r.etat);
            const att = String(r.attendu || ""), joli = att.charAt(0).toUpperCase() + att.slice(1);
            if(r.juste) annonce(fond, "🕵️ Enquête résolue ! +3 cases", true);
            montre(r.etat, r.juste ? { juste: true, texte: (r.presque ? "Presque parfait : on écrit « " + r.presque + " ». " : "") + "🕵️ Enquête résolue ! Tu avances de " + r.avance + " case" + (r.avance > 1 ? "s" : "") + "." }
              : { juste: false, texte: "Raté. Sur la page « " + (r.page || en.page) + " », la réponse était : " + joli + "." });
          }, err => { ok.disabled = champ.disabled = false; panne(err); }); });
        f.append(champ, ok);
        q.append(el("h3", null, "🔎 Enquête !"), el("p", null, "1. Ouvre la page. 2. Cherche la réponse. 3. Reviens ici et tape-la. Un seul essai, juste = +" + (en.gain || 3) + " cases."),
          lien, el("p", "pl-q", en.q), f, chrono);
        action = q;
      }
      if(e.jeu){
        const j = el("div", "pl-jeu"), go = el("button", null, "🕹️ Jouer !"); go.type = "button";
        go.addEventListener("click", () => {
          go.disabled = true;
          miniJeu(fond, e.jeu, e.perso, res => {
            appel("plateauJeu", o.cours, e.id, res).then(r => {
              if(!vivant()) return;
              if(!r || r.ferme) return montre(r);
              if(r.deja) return montre(r.etat);
              if(r.ok){ annonce(fond, "🏆 Mini-jeu réussi ! +1 case", true); gagne(e.jeu.t); }
              montre(r.etat, r.ok ? { juste: true, texte: "🏆 Mini-jeu réussi : tu avances d'une case !" }
                : { juste: false, texte: "Pas cette fois !" + ((r.attendu || []).length ? " Les mots étaient : " + r.attendu.join(", ") + "." : " Le prochain sera le bon.") });
            }, () => { if(!vivant()) return; j.replaceChildren(el("p", "pl-erreur", "Le mini-jeu ne répond pas : recharge la page (F5), il t'attendra.")); });
          });
        });
        const nomJeu = ({ course: "🏃 la course", grille: "🧩 la mini-grille", paires: "🃏 les paires", trois: "💎 les trois pareils", laby: "🌀 le labyrinthe" })[e.jeu.t] || "un mini-jeu";
        j.append(el("p", null, (e.jeu.c ? "🕹️ Mini-jeu de la case " + e.jeu.c : "🎁 Mini-jeu surprise") + " : " + nomJeu + ". Réussi, tu avances d'une case !"), go);
        if(!action) action = j;
      }
      // Le clan d'abord (Vincent, 15/12/2026 : « on commence par ça ») : ses défis arrivent quand il a rejoint son clan et
      // voté pour le drapeau (ou quand les deux minutes sont passées). Il n'attend personne.
      const clanDabord = e.clan && (e.clan.choisir || (e.clan.vote && e.clan.monVote < 0));
      if(e.defi && (clanDabord || action)) cote.append(el("p", "pl-etat pl-ensuite", clanDabord ? "⚔️ D'abord ton clan et votre drapeau, ensuite tes défis !" : "Ensuite, ton défi."));
      else if(e.defi && e.defi.choisir){
        const d = el("div", "pl-defi"), rangee = el("div", "pl-mises");
        d.style.setProperty("--pl-genre", COULEURS[e.defi.genre] || "#5b6873");
        (e.defi.mises || []).forEach((m, i) => {
          const x = MISES[Math.min(i, 2)], b = el("button", null, x.t); b.type = "button";
          if(x.b) b.append(el("small", null, x.b));
          b.addEventListener("click", () => {
            rangee.querySelectorAll("button").forEach(y => { y.disabled = true; });
            appel("plateauMise", o.cours, e.id, e.defi.k, m).then(r => { if(vivant()) montre(r); },
              // Repli (14/12/2026) : une page ouverte avant la publication du serveur ne connaît pas plateauMise
              // (« [fn] is not a function ») ; l'élève joue alors la question la plus facile, que le serveur a déjà envoyée.
              () => { if(vivant()) montre(Object.assign({}, e, { defi: Object.assign({}, e.defi, { choisir: false, mise: 0 }) })); });
          });
          rangee.append(b);
        });
        d.append(el("span", "pl-genre", e.defi.genre), el("span", null, "  Défi " + e.defi.k + " sur " + e.defi.total),
          el("p", "pl-sujet", e.defi.genre + " : tu mises combien ?"),   // Vincent, 15/12/2026 : le sujet en grand, avant de choisir
          el("p", null, "Choisis avant de voir la question. Bonne réponse : le dé, plus le bonus de ta mise. Raté : tu ne perds rien."), rangee);
        action = d;
        setTimeout(() => { const b = rangee.querySelector("button"); if(b && focusLibre()) b.focus(); }, 0);
      } else if(e.defi){
        const d = el("div", "pl-defi"), f = el("form"), champ = el("input"), ok = el("button", null, "Répondre");
        d.style.setProperty("--pl-genre", COULEURS[e.defi.genre] || "#5b6873");
        champ.type = "text"; champ.maxLength = 80; champ.autocomplete = "off"; champ.spellcheck = false; champ.setAttribute("aria-label", "Ta réponse");
        if(saisie.k === e.defi.k) champ.value = saisie.v;
        champ.addEventListener("input", () => { saisie = { k: e.defi.k, v: champ.value }; });
        ok.type = "submit";
        f.append(champ, ok);
        if(e.clan && e.clan.mien >= 0 && !e.defi.bonus){   // « Demander à mon clan » (Vincent, 15/12/2026)
          const dm = el("button", "pl-b pl-vide pl-demande", "📤 Demander à mon clan"); dm.type = "button";
          // Après l'envoi, le bouton mène au chat (Vincent, 16/12/2026, en 1C : « regarde le chat » → un bouton vers le chat).
          // La demande est retenue pour ce défi : un redessin du plateau ne remet pas le bouton à zéro.
          const cleDm = (e.id || "") + ":" + e.defi.k, voir = () => { dm.textContent = "📌 Dans le pool de mon clan"; };
          // La question mise de côté (Vincent, 16/12/2026, en 1D : « ils font une erreur, l'aide arrive après ») : après la
          // demande, la réponse attend l'aide du clan (une aide reçue la débloque), une minute au plus.
          const attente = el("p", "pl-attente-aide");
          const bloque = () => {
            if(f.hasAttribute("aria-busy")) return;
            const reste = DEMANDE_MAX - (Date.now() - demandeT), aidee = (e.aides || []).length > demandeAides;
            if(demandeFaite !== cleDm || reste <= 0 || aidee){ champ.disabled = ok.disabled = false; attente.remove(); return; }
            champ.disabled = ok.disabled = true; attente.textContent = "⏳ Question mise de côté : ton clan t'aide. Tu pourras répondre dès qu'une aide arrive (au plus " + Math.ceil(reste / 1000) + " s).";
            if(!attente.isConnected) f.before(attente);
            setTimeout(() => { if(champ.isConnected) bloque(); }, 1000);
          };
          if(demandeFaite === cleDm) voir();
          dm.addEventListener("click", () => {
            if(demandeFaite === cleDm){ const pl = fond.querySelector(".pl-pool"); if(pl) pl.scrollIntoView({ behavior: "smooth", block: "center" }); else voirChat(); return; }
            dm.disabled = true; chatSuit(e); chatEcris("", true).then(ok_ => { dm.disabled = false; if(ok_){ demandeFaite = cleDm; demandeT = Date.now(); demandeAides = (e.aides || []).length; fond.querySelectorAll(".pl-demande").forEach(x => { x.textContent = "📌 Dans le pool de mon clan"; }); relire(); bloque(); } }); });
          f.append(dm);
          setTimeout(bloque, 0);
        }
        f.addEventListener("submit", ev => {
          ev.preventDefault();
          const v = champ.value.trim(); if(!v || ok.disabled) return;
          ok.disabled = champ.disabled = true;
          f.setAttribute("aria-busy", "true");
          appel("plateauReponse", o.cours, e.id, e.defi.k, v).then(r => {
            if(!vivant()) return;
            if(!r || r.ferme) return montre(r);
            if(r.deja) return montre(r.etat);
            if(r.encore){ saisie = { k: 0, v: "" }; return montre(r.etat, { juste: false, texte: "🛡️ Raté… mais un camarade te protège : second essai !" }); }
            const sp = r.effet && SPECIALES[r.effet.type], effet = sp ? sp.moi(r.effet.n) : "";
            const double = r.juste && (e.double || e.etoile);
            (r.juste && (r.des || r.avance > 0) ? (() => {
                const lancer = () => lanceDe(fond, r.des || [r.avance], r.etat && (r.etat.case >= e.cases || r.etat.porte && r.etat.case >= r.etat.porte.c) ? r.avance : 99, double, r.bonus, r.presque ? "✅ Presque ! On écrit : " + r.presque : "", r.plus2, r.vent);
                const sc = r.effet && (r.effet.type === "fusee" ? Number(r.effet.n) || 2 : r.effet.type === "de" ? Number(r.effet.n) || 1 : r.effet.type === "trou" ? -(Number(r.effet.n) || 2) : 0) || 0, avantSc = r.etat ? r.etat.case - sc : 0;
                return (r.etat && avantSc > r.etat.case - r.avance ? deplie(fond, lancer, r.etat.case - r.avance, avantSc, e.perso, e.cases) : lancer())
                    .then(() => r.effet && r.etat && SCENES.includes(r.effet.type) ? scene(fond, r.effet.type, e.perso, Math.abs(sc), r.etat.case) : null); })()
              : r.juste ? Promise.resolve(annonce(fond, r.presque ? "✅ Presque ! On écrit : " + r.presque : "✅ Bravo !", true)) : carteResultat(fond, "❌ Raté !", r.attendu ? "La bonne réponse : " + r.attendu : "", false)).then(() => {
              if(!vivant()) return;
              if(r.tresor) annonce(fond, "💎 Tu as trouvé le trésor caché ! Toute la classe reçoit 💎");
              else if(r.effet && r.effet.type === "jeu") annonce(fond, r.effet.surprise ? "🎁 5 bonnes réponses : mini-jeu surprise !" : "🕹️ Case mini-jeu !", true);
              else if(r.acc) annonce(fond, r.acc + " Nouvel accessoire pour ton personnage !");
              montre(r.etat, r.juste
              ? { juste: true, tresor: !!r.tresor, effet, texte: (r.presque ? "Presque parfait : on écrit « " + r.presque + " ». " : "") + (e.defi.bonus ? "✅ Bravo ! Un point pour ton clan." : effet ? "✅ Bonne réponse !" : r.avance > 0 ? "✅ Bravo ! Tu avances de " + r.avance + " case" + (r.avance > 1 ? "s" : "") + "." : r.etat && r.etat.case >= e.cases ? "✅ Bravo ! 🏰 Tu es arrivé : ton clan marque un point." : "✅ Bravo ! Tu es à la porte : trouvez l'énigme avec ton clan.") + (r.bonus > 0 ? " Ta mise " + MISES[Math.min(r.bonus, 2)].t + " rapporte +" + r.bonus + "." : "") + (r.pousse ? " 💪 Tu as poussé " + r.pousse + " d'une case !" : "") + (r.coupPouce ? " 💪 +1 case grâce au coup de pouce !" : "") + (r.guide ? " 💡 Merci à " + r.guide + " pour l'indice !" : "") + (r.cles2 ? " 🔑 Porte-clés : deux clés pour la classe !" : "") + (r.blocs && r.etat && r.etat.ile ? " 🧱 +" + r.blocs + " blocs pour l'île du clan !" : "") }
              : { juste: false, texte: "Raté. La réponse était : " + r.attendu + "." }); });
          }, err => { ok.disabled = champ.disabled = false; panne(err); });
        });
        // L'aide reçue, pour moi seul (Vincent, 15/12/2026) : 👍 « ça m'a aidé » fait la médaille de celui qui aide.
        (e.aides || []).forEach(a => { const c = el("div", "pl-aide-recue"); c.append(el("b", null, "💡 " + a.p + " " + (a.n || "") + " t'aide : "), el("span", null, "« " + a.x + " »"));
          if(a.m) c.append(el("span", "pl-petit", " 👍 merci envoyé"));
          else { const bt = el("button", "pl-b pl-vide", "👍 Ça m'a aidé"); bt.type = "button";
            bt.addEventListener("click", () => { bt.disabled = true; appel("plateauAideMerci", o.cours, e.id, a.i).then(() => bt.replaceWith(el("span", "pl-petit", " 👍 merci envoyé")), () => { bt.disabled = false; }); }); c.append(bt); }
          cote.append(c); });
        if(e.manche && e.manche.attente) cote.append(el("p", "pl-etat", "⏸️ Ta manche " + e.manche.n + " est finie ! Le point des clans arrive au tableau. En attendant, des défis bonus pour ton clan."));
        d.append(el("span", "pl-genre", e.defi.genre), el("span", null, e.case >= e.cases && !e.defi.bonus ? "  🏰 Pour ton clan · défi " + e.defi.k + " sur " + e.defi.total + " · un point pour ton clan" : e.defi.bonus ? "  ⭐ Défi bonus " + e.defi.bonus + " · un point pour ton clan" : "  Défi " + e.defi.k + " sur " + e.defi.total + (e.manche ? " · manche " + e.manche.n + " sur " + e.manche.total : "") + " · un seul essai"),
          ...(e.defi.mise && (e.defi.mises || []).length > 1 ? [el("span", "pl-mise", "· ta mise : " + MISES[Math.min(e.defi.mises.indexOf(e.defi.mise), 2)].t)] : []),
          el("p", "pl-q", e.defi.q), ...[figure(e.defi.img)].filter(Boolean), f);
        action = d;
        setTimeout(() => { if(focusLibre()) champ.focus(); }, 0);
      } else if(!action && e.attendGo){
        // Le départ (Vincent, 15/12/2026) : les clans sont faits, le professeur lance les défis.
        const at = el("div", "pl-carte pl-attente-go");
        at.append(el("h3", null, "⏳ Les clans sont prêts !"), el("p", null, "Les défis arrivent quand le professeur dit « C'est parti ! ». En attendant : choisis ton accessoire, regarde le plateau, vote pour l'emblème de ton clan."));
        cote.append(at); action = at;
      } else if(!action){
        // Fini, il reste dans le jeu (Vincent, 15/12/2026 : « on est encore en mode jeu ») : pas de bouton pour en sortir.
        const fin = el("div", "pl-carte");
        fin.append(el("h3", null, "🎉 Tous tes défis sont joués !"), el("p", null, "Reste avec la classe : clique sur le personnage d'un camarade pour lui envoyer un encouragement, et regarde le plateau au tableau."));
        action = fin;
      }
      /* La pause d'aide (Vincent, 16/12/2026 : « faire des pauses pour aider les membres du clan, pour construire l'île, pour
         le perso ») : pas de défi ; d'abord « Aider » les camarades du clan, puis l'île et le personnage. */
      // 🔇 Deux minutes de calme (le 2e avertissement du professeur) : pas de défi, le plateau reste visible.
      if(e.calme > 0 && !(e.pauseAide > 0)){
        if(action) action.remove();
        const cm = el("div", "pl-carte pl-calme"), fin = Date.now() + e.calme, t = el("p", "pl-calme-t");
        cm.append(el("h3", null, "🔇 Deux minutes de calme"), el("p", null, "Le professeur t'a demandé de parler moins fort. Respire, regarde le plateau. Tu reprends dans un instant."), t);
        const tic = () => { if(!t.isConnected) return; const r = Math.max(0, Math.ceil((fin - Date.now()) / 1000)); t.textContent = "⏳ " + Math.floor(r / 60) + ":" + String(r % 60).padStart(2, "0");
          if(r > 0) setTimeout(tic, 1000); else if(vivant()) relire(); };
        setTimeout(tic, 0); action = cm; action.classList.add("pl-action"); cote.append(action);
      }
      /* Un moment à la fois (Vincent, 17/12/2026 : « prendre le temps de faire son personnage », « son île ensemble ») :
         🎨 le personnage au départ, 🏝️ l'île du clan après l'aide ; pas de défi, une seule chose à faire. */
      const momentCarte = (titre, texte, bouton, ouvrir) => {
        if(action) action.remove();
        const mc = el("div", "pl-carte pl-pause-aide pl-moment");
        mc.append(el("h3", null, titre + " · encore " + Math.max(1, Math.ceil(e.pauseAide / 60000)) + " min"), el("p", null, texte));
        const bt = el("button", "pl-b pl-go", bouton); bt.type = "button"; bt.addEventListener("click", ouvrir); mc.append(bt);
        action = mc; action.classList.add("pl-action"); cote.append(action);
        const cleM = e.id + ":" + e.moment + ":" + (e.manche ? e.manche.n : 1);
        if(momentVu !== cleM){ momentVu = cleM; setTimeout(() => { if(vivant() && bt.isConnected) ouvrir(); }, 900); }   // la chose à faire s'ouvre d'elle-même, une fois
        clearTimeout(pauseRelire); pauseRelire = setTimeout(() => { if(vivant()) relire(); }, Math.min(e.pauseAide + 800, 30000));
      };
      const dcEnCours = e.dc && !e.dc.gagnants && !e.dc.repondu;
      if(e.pauseAide > 0 && e.moment === "perso" && !dcEnCours)
        momentCarte("🎨 Le moment du personnage", "Prends ton temps : dessine ton personnage, choisis ses couleurs. Les défis commencent ensuite, tous ensemble.", "🎨 Dessiner mon personnage", () => atelier());
      else if(e.pauseAide > 0 && e.moment === "ile" && !dcEnCours)
        momentCarte("🏝️ Le moment de l'île", "Construisez votre île ensemble avec les blocs gagnés. Parlez-vous dans le chat du clan.", "🏝️ Notre île", () => ouvreIle(e, e.clan && e.clan.clans ? e.clan.clans[e.clan.mien] : null));
      else if(e.pauseAide > 0 && !dcEnCours){
        if(action) action.remove();
        const pa = el("div", "pl-carte pl-pause-aide"), mem = ((e.clanEtat && e.clanEtat.membres) || []).filter(m => !m.moi)
          .sort((a, b) => (b.h || 0) - (a.h || 0) || (Number(a.c) || 0) - (Number(b.c) || 0));
        pa.append(el("h3", null, "🤝 Pause d'aide · encore " + Math.max(1, Math.ceil(e.pauseAide / 60000)) + " min"),
          el("p", null, mem.length ? "Pas de défi pendant la pause. D'abord, aide un camarade de ton clan :" : "Pas de défi pendant la pause."));
        // Les questions du clan, toutes au même endroit (le pool, 17/12/2026) ; les autres camarades, pour un encouragement.
        const lb = el("div", "pl-pause-aide-l");
        mem.filter(m => !m.h).slice(0, 6).forEach(m => { const bt = el("button", "pl-b pl-vide"); bt.type = "button";
          bt.append(persoDe(m.p, m.v), document.createTextNode(" Encourager " + (m.n || m.p)));
          bt.addEventListener("click", () => aider(m)); lb.append(bt); });
        pa.append(...(e.clanEtat ? [poolClan(e)] : []), lb, el("p", "pl-petit", "Ensuite : construis l'île de ton clan (🏝️ Notre île) ou habille ton personnage (🎨 en haut)."));
        if(e.ile){ const bi = el("button", "pl-b pl-vide", "🏝️ Notre île"); bi.type = "button"; bi.addEventListener("click", () => ouvreIle(e, e.clan && e.clan.clans ? e.clan.clans[e.clan.mien] : null)); pa.append(bi); }
        const bp = el("button", "pl-b pl-vide", "🎨 Mon personnage"); bp.type = "button"; bp.addEventListener("click", () => atelier()); pa.append(bp);
        if(!carnet) carnet = carnetEscales(e.cases, e.case);
        pa.append(carnet);
        action = pa; action.classList.add("pl-action"); cote.append(action);
        clearTimeout(pauseRelire); pauseRelire = setTimeout(() => { if(vivant()) relire(); }, Math.min(e.pauseAide + 800, 30000));
      }
      const porte = portePoste(e), dessin = plateau(e, e.perso, avant);
      /* Le drapeau du clan en grande carte (Vincent, 16/12/2026 : « chaque fois que l'élève est bloqué par une étape, il faut
         que ce soit un pop-up ») : rejoindre son clan et voter l'emblème s'ouvrent au centre, puis la carte se replie à droite. */
      fond.querySelectorAll(".pl-clan-grand").forEach(x => x.remove());
      if(action && action === cClan && clanAction){
        const z = el("div", "pl-mini pl-clan-grand" + (clanGrandVu ? "" : " pl-entre")), b = el("div", "pl-mini-boite");
        z.setAttribute("role", "dialog"); b.append(cClan); z.append(b); fond.append(z); clanGrandVu = true;
        if(!e.defi) cote.append(el("p", "pl-etat pl-ensuite", "⚔️ D'abord ton clan et votre drapeau, ensuite tes défis !"));
        action = null;
      } else if(clanGrandVu){
        clanGrandVu = false; clanReplie = true;
      }
      if(action){ action.classList.add("pl-action"); cote.append(action); }
      // Le résultat du défi précédent, en tête de la carte suivante (Vincent, 15/12/2026 : « il faudrait que ça apparaisse
      // aussi sur la fiche avant la question suivante »), surtout la bonne réponse quand c'est raté.
      if(action && retour) action.prepend(el("p", "pl-retour pl-dans " + (retour.juste ? "pl-ok" : "pl-non"), retour.texte));
      /* La grande carte (Vincent, 15/12/2026 : « une grande carte où on est concentré sur la question ») : un défi, une mise,
         le défi de clan ou un mini-jeu s'ouvrent au centre, en grand, le plateau estompé derrière. « 👀 Voir le plateau »
         la range jusqu'au prochain défi ; après la réponse, elle se referme et le dé roule sur le plateau. */
      const cle = action ? (action.classList.contains("pl-appris") ? "a" : action.classList.contains("pl-dc") ? "dc" + (e.dc ? e.dc.n : "") : e.defi && (action.classList.contains("pl-defi")) ? "d" + e.defi.k + (e.defi.choisir ? "m" : "") : e.jeu && action.classList.contains("pl-jeu") ? "j" + (e.jeu.c || 0) : e.enquete && action.classList.contains("pl-enquete") ? "q" + e.enquete.page : "") : "";
      // Le temps de souffler (Vincent, 15/12/2026 : « pas bombardé de questions », le temps de customiser, d'encourager, de
      // découvrir le plateau) : après une réponse, le défi suivant attend « 🎯 Je suis prêt ! ».
      if(cle && cle !== rangee && retour && cle.charAt(0) === "d" && pret !== cle){
        const cache = [...action.children].filter(x => !x.classList.contains("pl-dans"));
        cache.forEach(x => { x.hidden = true; x.style.display = "none"; });   // display : le CSS des formulaires et des étiquettes passait outre « hidden »
        const go = el("button", "pl-b pl-pret", "🎯 Je suis prêt pour le défi suivant !"); go.type = "button";
        go.addEventListener("click", () => { pret = cle; montre(e); });
        // 30 s pour souffler (Vincent : « quelque chose de collectif qui avance doucement » ; 16/12/2026 : « une par minute,
        // c'est trop rapide, il faut vraiment qu'ils aillent aider les autres », « le clan doit donner les réponses à Aaron »).
        // Un camarade du clan qui demande de l'aide ou qui est loin derrière : 60 s, ou tout de suite après l'avoir aidé.
        // Un moment à la fois (17/12/2026) : l'aide a ses propres moments ; entre deux défis, on souffle, sans autre chose à faire.
        // Une seule carte (Vincent, 17/12/2026 : « ses propres questions, puis on indique : tu aides maintenant, automatiquement,
        // toujours sur la même carte ») : après sa réponse, la carte montre les questions du clan, 45 s au plus ; aider débloque.
        const besoin = ((e.clanEtat && e.clanEtat.membres) || []).filter(m => !m.moi && m.h);
        if(!pauseDe[cle]) pauseDe[cle] = Date.now() + (besoin.length ? 45000 : 20000);
        if(aideDonnee > (pauseDe[cle] - 60000)) pauseDe[cle] = Math.min(pauseDe[cle], Date.now());   // il vient d'aider : c'est débloqué
        const reste = () => Math.ceil((pauseDe[cle] - Date.now()) / 1000), attente = el("p", "pl-etat");
        const aideZ = el("div", "pl-besoin");
        if(besoin.length){ action.classList.add("pl-tu-aides");
          aideZ.append(el("h3", "pl-tu-aides-t", "🤝 Maintenant, tu aides ton clan !"), poolClan(e, true));
        }
        const tic = () => { if(!go.isConnected) return; if(aideDonnee > (pauseDe[cle] - 60000) && pauseDe[cle] > Date.now()) pauseDe[cle] = Date.now(); const n = reste();
          if(n > 0){ go.disabled = true; go.textContent = "⏳ Encore " + n + " s avant le défi suivant"; attente.textContent = besoin.length ? "⏳ Aide un camarade : ton défi revient tout de suite (sinon dans " + n + " s)." : "⏳ Prochain défi dans " + n + " s. Respire, regarde le plateau : on avance ensemble."; setTimeout(tic, 1000); }
          else { go.disabled = false; go.textContent = "🎯 Je suis prêt pour le défi suivant !"; attente.remove(); aideZ.remove(); } };
        action.append(aideZ, attente, go); setTimeout(tic, 0);   // après la mise en page : la carte n'est pas encore dans la page, sinon le compte à rebours restait vide
      } else if(cle && cle !== rangee && !(e.dc && !e.dc.gagnants && !e.dc.repondu) && !(e.porteClan && e.porteClan.enigme && e.porteClan.arrive)){   // le défi de clan ou la porte-énigme d'abord : une chose à la fois
        // Le défi reste dans la colonne de droite (Vincent, 16/12/2026) : un pop-up cacherait le chat et « Aider », et pousserait
        // à enchaîner. Il est mis en valeur sur place ; les pop-ups restent pour les arrêts du clan (drapeau, porte).
        action.classList.add("pl-vif");
        const voir = el("span", "pl-voir", "👀 Voir le plateau"); voir.setAttribute("role", "button"); voir.tabIndex = 0;   // pas un <button> : les boutons de la carte restent les réponses
        const range = () => { rangee = cle; action.classList.remove("pl-vif"); voir.remove(); };
        voir.addEventListener("click", range); voir.addEventListener("keydown", ev => { if(ev.key === "Enter" || ev.key === " "){ ev.preventDefault(); range(); } });
        action.prepend(voir);
      }
      const enigmeLa = porte.classList.contains("pl-enigme");   // la porte-énigme : sous le plateau, près du chat du clan, jamais rangée
      if(!enigmeLa) plus.push(porte);
      extrasPerso = [];   // « 🎨 Mon personnage » (Vincent, 15/12/2026 : « je ne vois plus mon sac à dos ») : sac, costumes, changer, au même endroit
      if((e.skins || []).length){   // la garde-robe : les costumes gagnés, gardés toute l'année
        const gr = el("div", "pl-sac"), porte_ = e.skin || "";
        gr.append(el("p", null, "🎨 Tes costumes : choisis celui que porte " + e.perso + "."));
        const l = el("div", "pl-role-choix");
        [...new Set(e.skins)].concat(["-"]).forEach(x => {
          const b = el("button", x === porte_ || (x === "-" && !porte_) ? "pl-choisi" : null); b.type = "button";
          if(x === "-") b.textContent = "Sans costume";
          else { const ap = el("span", "pl-pion pl-skin pl-skin-" + x, e.perso); if(avOk(e.av)){ ap.textContent = ""; ap.insertAdjacentHTML("afterbegin", avatarSvg(e.av)); }   // le perso dessiné, pas l'émoji
            b.append(ap, el("small", null, " " + (SKINS[x] ? SKINS[x].n : x))); }
          b.addEventListener("click", () => { l.querySelectorAll("button").forEach(y => { y.disabled = true; });
            appel("plateauSkin", o.cours, x).then(r => { if(vivant()) montre(r); }, err => { if(vivant()) gr.append(el("p", "pl-erreur", String(err && err.message || err).replace(/^Error:\s*/, "").replace(/.*is not a function.*/, "Bientôt disponible."))); }); });
          l.append(b);
        });
        gr.append(l); extrasPerso.push(gr);
      }
      if((e.acc || []).length){   // le sac à dos : l'élève choisit ce que porte son personnage (Vincent, 15/12/2026)
        const sac = el("div", "pl-sac"), porte_ = e.porte_acc !== undefined ? e.porte_acc : e.acc[e.acc.length - 1];
        sac.append(el("p", null, "🎒 Ton sac à dos : choisis ce que porte " + e.perso + "."));
        const l = el("div", "pl-role-choix");
        [...new Set(e.acc)].concat(["-"]).forEach(x => {
          const b = el("button", x === porte_ || (x === "-" && !porte_) ? "pl-choisi" : null, x === "-" ? "Rien" : x); b.type = "button";
          b.addEventListener("click", () => { l.querySelectorAll("button").forEach(y => { y.disabled = true; });
            appel("plateauPorte", o.cours, x).then(r => { if(vivant()) montre(r); }, err => { if(vivant()) sac.append(el("p", "pl-erreur", String(err && err.message || err).replace(/^Error:\s*/, "").replace(/.*is not a function.*/, "Bientôt disponible."))); }); });
          l.append(b);
        });
        sac.append(l); extrasPerso.push(sac);
      }
      if(e.changer){   // changer de personnage (Vincent, 15/12/2026) : une fois par partie, parmi ceux qui sont libres
        const ch = el("button", "pl-b", "🔁 Changer de personnage (une fois par partie)"); ch.type = "button";
        ch.addEventListener("click", () => { fond.querySelectorAll(".pl-atelier").forEach(x => x.remove()); choix(e, "", true); }); extrasPerso.push(ch);
      }
      const det = el("details", "pl-plus"); det.open = plusOuvert; det.addEventListener("toggle", () => { plusOuvert = det.open; });
      det.append(el("summary", null, "➕ Plus d'infos : " + (e.clan && e.clan.mien >= 0 ? "mon clan, " : "") + "la porte, la carte du jour"), ...plus);
      cote.append(det); if(e.idees) cote.append(boiteIdees(e));
      // Les règles sous le plateau, en pleine largeur (Vincent, 15/12/2026 : « il y a déjà beaucoup à droite »).
      // Le clan d'abord, le plateau en dessous (Vincent, 16/12/2026 : « mettre le plateau en dessous pour favoriser d'abord l'équipe »).
      const gauche = el("div", "pl-gauche"); if(enigmeLa) gauche.append(porte);
      if(enigmeLa){ const va = el("button", "pl-b pl-en-va", "🔐 L'énigme de la porte ↓"); va.type = "button";
        va.addEventListener("click", () => { porte.scrollIntoView({ behavior: "smooth", block: "center" }); const t = porte.querySelector("input"); if(t) setTimeout(() => t.focus({ preventScroll: true }), 400); });
        cote.prepend(va); }
      const chat = chatSuit(e);
      if(blocClan && (clanBas || chat || cClan)){
        const bloc = el("div", "pl-bloc-clan"), g = el("div", "pl-bloc-g"), d = el("div", "pl-bloc-d");
        if(clanBas) g.append(clanBas);
        if(chat) d.append(chatZ);
        // Repliée par défaut (Vincent, 16/12/2026 : « prend beaucoup de place et ne sert pas à grand-chose ») : la bande du clan la déplie.
        if(cClan && cClan !== action && !cClan.closest(".pl-clan-grand") && clanDeplie) d.append(cClan);
        bloc.append(g, d); gauche.append(bloc);
      } else if(clanBas) gauche.append(clanBas);
      if(chat && !blocClan) cote.append(chatZ);
      // Le grand plateau sur toute la largeur, sous le clan (Vincent, 16/12/2026 : « les élèves aiment bien un grand tableau de jeu »).
      dessin.classList.add("pl-large");
      if(!gauche.children.length) grille.classList.add("pl-corps-seul");   // rien à gauche (choix du clan) : pas de grand vide
      /* Pendant les défis, il n'y a que le défi (Vincent, 17/12/2026 : « trop d'excitation », « quand c'est les défis il n'y a
         que ça à l'écran ») : ni clan, ni chat ; ils reviennent aux moments d'aide et d'île. La porte-énigme reste (arrêt du clan). */
      /* 🤫 Tant qu'on n'a pas le silence, on ne passe pas à la suite (Vincent, 17/12/2026) : le défi attend le « ▶️ Continuer »
         du professeur ; seulement le chut à l'écran, relu toutes les 6 s. */
      if(e.chut && action && action.classList.contains("pl-defi") && !dcEnCours && !enigmeLa){
        const ch = el("div", "pl-carte pl-chut-carte pl-action");
        ch.append(el("p", "pl-chut-g", "🤫"), el("h2", null, "Chut ! On attend le silence."), el("p", null, "Les défis arrivent dès que toute la classe est silencieuse."));
        action.replaceWith(ch); action = ch; grille.classList.add("pl-que-defi"); chutVu = e.id + ":" + (e.manche ? e.manche.n : 1);
        clearTimeout(pauseRelire); pauseRelire = setTimeout(() => { if(vivant()) relire(); }, 6000); }
      const queDefi = action && action.classList.contains("pl-defi") && !(e.pauseAide > 0) && !dcEnCours && !enigmeLa;
      if(queDefi){ grille.classList.add("pl-que-defi"); action.classList.remove("pl-vif");
        // Le petit chat du clan à côté du défi (Vincent, 17/12/2026 : « juste le petit chat et le défi ») : le plateau remonte.
        if(chat){ chatZ.classList.add("pl-chat-petit"); action.after(chatZ); }
        if(e.clan && e.clan.mien >= 0 && e.clanEtat){
          cote.prepend(el("p", "pl-consigne", "🎯 Ton défi d'abord. Bloqué ? 📤 Demande à ton clan."));
          if(demandeFaite && demandeFaite === (e.id || "") + ":" + (e.defi && e.defi.k) && !action.querySelector(".pl-pool")) action.append(poolClan(e)); }
        // 🤫 Un grand « Chut » quand les défis (re)commencent : au départ et après chaque moment sans défi.
        const cleC = e.id + ":" + (e.manche ? e.manche.n : 1);
        if(chutVu !== cleC){ chutVu = cleC;
          const zc = el("div", "pl-mini pl-chut"), bc = el("div", "pl-mini-boite"); zc.setAttribute("role", "dialog");
          bc.append(el("p", "pl-chut-g", "🤫"), el("h2", null, "Chut ! Les défis commencent."), el("p", null, "On joue en silence, chacun son défi. On s'aidera au moment d'aide."));
          zc.append(bc); fond.append(zc); setTimeout(() => zc.remove(), 5000); } }
      grille.append(gauche, cote);
      // Le défi de clan posé dans le plateau survit au redessin (sa saisie et ses propositions restent).
      const dcPose = corps.querySelector(".pl-dc-grand"); if(dcPose) fond.append(dcPose);
      corps.replaceChildren(chapitreLigne(e), grille, dessin, regles(reglesEtat));
      placeDc(); chatDansIle(); if(ecritChat) chatT.focus();
      vivantes = { e, porte, dessin };
    }
    /* Le plateau vit pendant que l'élève réfléchit (Vincent, 13/12/2026 : « que tout soit dynamique ») : toutes les
       20 s environ, le poste relit la classe et redessine le plateau et la porte, sans toucher au défi en cours de
       saisie. Les camarades avancent, les cases se découvrent, la porte s'ouvre sous ses yeux. */
    let vivantes = null;
    const relisPlateau = () => {
      if(!vivant()){ clearInterval(relecture); if(relireEleve === relisPlateau) relireEleve = null; return; }
      if(!vivantes || fond.hidden || document.hidden || envoiEnCours()) return;
      const v = vivantes;
      appel("plateauMoi", o.cours).then(e => {
        if(!vivant() || vivantes !== v || envoiEnCours()) return;
        if(!e || e.ferme) return montre(e);
        if(e.id && e.id !== p.id) return montre({ ferme: true });
        if(signature(e) !== signature(v.e)) return montre(e);   // un clan, un défi de clan qui commence ou finit : tout se redessine (la saisie est gardée)
        if(e.dc && fond.querySelector(".pl-dc-grand")) dcGrand(e);   // les propositions et les 👍 du clan
        if(e.case !== v.e.case || e.perso !== v.e.perso || (e.defi ? e.defi.k : 0) !== (v.e.defi ? v.e.defi.k : 0)) return montre(e);
        dernier = e; recus(e); if(e.ile){ ileLue = e.ile; if(ileFen && ileFen.ed) ileFen.ed.maj(e.ile); }
        const avant = vuPoste, porteCase = e.porte ? e.porte.c : 0;
        vuPoste = { vu: (e.pions || []).reduce((m, x) => Math.max(m, x.c), 0), moi: e.case, porte: porteCase };
        if(avant && avant.porte && avant.porte !== porteCase) annonce(fond, "🔓 La classe a ouvert la porte de la case " + avant.porte + " !");
        annonceTerr(fond, e);
        const garde = v.porte.contains(document.activeElement) || v.porte.querySelector(".pl-ouvre");   // on tape le mot de passe : on n'y touche pas
        const porte = garde ? v.porte : portePoste(e), memes = cleDessin(e) === cleDessin(v.e),
          dessin = memes ? v.dessin : plateau(e, e.perso, avant ? { vu: avant.vu, moi: e.case } : null);   // rien n'a bougé : le plateau reste (23/12/2026)
        if(!garde) v.porte.replaceWith(porte); if(!memes) v.dessin.replaceWith(dessin);
        vivantes = { e, porte, dessin };
      }, () => {});
    };
    const relecture = setInterval(relisPlateau, o.relecture || 18000 + Math.round(Math.random() * 6000));
    // Pendant un défi de clan, les propositions et les votes se relisent plus souvent ; le chrono tourne à la seconde.
    const relectureDc = setInterval(() => { if(!vivant()) return clearInterval(relectureDc);
      const z = fond.querySelector(".pl-dc-grand"), ch = z && z.querySelector(".pl-dc-chrono");
      if(ch && z.dataset.fin) ch.textContent = "⏱ " + tempsDc(Number(z.dataset.fin) - Date.now());
      if(z && vivantes && vivantes.e.dc && !vivantes.e.dc.gagnants && Date.now() - (z.dataset.lu || 0) > (o.relectureDc || 6000)){ z.dataset.lu = Date.now(); relisPlateau(); }
    }, 1000);
    relireEleve = relisPlateau;
    appel("plateauMoi", o.cours).then(r => { if(vivant()) montre(r); }, panne);
  }

  const tempsDcT = ms => { const x = Math.max(0, Math.ceil((ms || 0) / 1000)); return Math.floor(x / 60) + ":" + String(x % 60).padStart(2, "0"); };
  /* Le direct srv-campin (Vincent, 14/12/2026 : « le serveur campin prêt pour les jeux ») : un signal du tableau fait
     relire le plateau tout de suite (sequence-eleve.js l'appelle), au lieu d'attendre la relecture de 20 s, qui reste le
     secours. Au plus une relecture toutes les 3 s. */
  let relireEleve = null, relu = 0;
  function relire(){ if(!relireEleve || Date.now() - relu < 3000) return; relu = Date.now(); relireEleve(); }

  /* ===== Au tableau du professeur ===== */
  let ouvert = null;
  function ferme(){ if(!ouvert) return; clearInterval(ouvert.minuterie); clearInterval(ouvert.prolonge); ouvert.z.remove(); ouvert = null; }
  /** Le bandeau du tableau : une ligne, une info à la fois, fondu toutes les 8 s ; une nouvelle réussite passe devant. */
  /* Les écrans du bilan de manche, au tableau et sur les postes (Vincent, 15/12/2026 : « que ça apparaisse aussi sur les
     écrans des élèves ») : le podium, les bravos, la belle énigme, les rôles. */
  function bilanEcrans(e, prof){
        const l = el("div", "pl-podium");
        const tries = (e.clan.clans || []).map((x, c) => Object.assign({ c }, x)).filter(x => x.membres).sort((a, b) => (b.bonnes + 3 * b.victoires + 3 * (b.objectifs || 0)) - (a.bonnes + 3 * a.victoires + 3 * (a.objectifs || 0)));
        const marche = (x, rang) => { const m = el("div", "pl-marche pl-rang" + rang); m.style.setProperty("--pl-clan", x.coul || "#5b6873");
          const gens = ((e.equipes || [])[x.c] || []).map(g => g.p + " " + (g.n || "")).join(" · ");
          m.append(el("div", "pl-medaille", ["🥇", "🥈", "🥉"][rang - 1]), drapeau(x, "pl-grand"), el("b", null, x.i + " " + x.n), el("span", null, x.bonnes + " bonnes réponses" + (x.victoires ? " · " + x.victoires + " 🏅" : "") + (x.objectifs ? " · " + x.objectifs + " 🎯" : "")),
            el("p", "pl-gens", gens), el("div", "pl-socle", String(rang)));
          // L'île du clan sur sa marche du podium (16/12/2026) : pas d'écran de plus, le bilan reste à quatre écrans au plus.
          const ile = (e.iles || []).find(i => i.cl === x.c && i.n > 0);
          if(ile){ if(window.Iles && window.Iles.vignettes){ const v = window.Iles.vignettes([ile], e.clan.clans, e.iles); v.className += " pl-ile-podium"; m.insertBefore(v, m.children[1]); }
            else { m.insertBefore(el("span", "pl-petit", "🏝️ " + ile.n + " blocs"), m.children[1]); chargeIles().catch(() => {}); } }
          return m; };
        [1, 0, 2].forEach(i => { if(tries[i]) l.append(marche(tries[i], i + 1)); });
        const autres = tries.slice(3).sort((a, b) => a.n < b.n ? -1 : 1);
        const noms = (e.fil || []).slice(0, 8).map(f => f.prenom).join(", ");
        // On prend le temps de lire la plus belle énigme ensemble (Vincent, 15/12/2026), l'écran reste jusqu'au clic du professeur.
        /* En deux temps (Vincent, 16/12/2026 : « on demande c'était quoi, et il est fier de montrer devant tout le monde qu'il
           a trouvé le défi ») : d'abord la question seule, en grand ; au clic du professeur (« 💡 Révéler »), la réponse et
           les héros avec leur personnage. Sur les postes, la réponse n'arrive qu'une fois révélée. */
        const bb = e.bilan && e.bilan.belle, belle = bb ? el("div", "pl-carte pl-belle") : null;
        if(bb){
          const neuf_ = bb.persos !== undefined || bb.cache;   // un serveur d'avant le 16/12 : l'ancien écran
          const montre = neuf_ && bb.r && (!prof || prof.revele);
          belle.append(el("h3", null, "🏆 La plus belle énigme" + (bb.genre ? " · " + bb.genre : "")), el("p", "pl-q" + (montre ? "" : " pl-belle-grand"), "« " + bb.q + " »"), ...[figure(bb.img)].filter(Boolean));
          if(!neuf_) belle.append(el("p", null, bb.prenoms.join(", ") + (bb.prenoms.length > 1 ? " l'ont trouvée" : " l'a trouvée") + " (" + bb.justes + " sur " + bb.essais + ")."));
          else {
            // Les héros dès la question (Vincent, 16/12/2026 : « au lieu que je fasse révéler la réponse, on demande plutôt à
            // celui qui a trouvé ») : leurs personnages et prénoms, puis « 💡 Révéler » reste là si personne n'ose.
            const avDe = {}; (e.pions || []).forEach(p => { if(avOk(p.v)) avDe[p.p] = p.v; });
            const heros = el("div", "pl-heros");
            bb.prenoms.forEach((n, i) => { const h = el("div", "pl-heros-1"), pp = (bb.persos || [])[i] || "";
              const pe = el("span", "pl-heros-av", pp); if(avDe[pp]){ pe.textContent = ""; pe.insertAdjacentHTML("afterbegin", avatarSvg(avDe[pp])); }
              h.style.animationDelay = (0.4 + 0.3 * i) + "s"; h.append(pe, el("strong", null, n)); heros.append(h); });
            const nb = bb.prenoms.length;
            if(!montre){
              const P = bb.prenoms, qui = nb <= 3 ? (nb > 1 ? P.slice(0, -1).join(", ") + " et " + P[nb - 1] : P[0]) : P.slice(0, 2).join(", ") + " et " + (nb - 2) + " autres";
              belle.append(el("p", "pl-belle-qui", nb ? "🤔 C'était quoi ? Trouvée par " + qui + (nb === 1 ? " : " + P[0] + ", explique-nous !" : " : expliquez-nous !") : "🤔 C'était quoi ?"), heros);
              if(prof && bb.r){ const rv = el("button", "pl-b pl-belle-rv", "💡 Révéler la réponse"); rv.type = "button"; rv.addEventListener("click", prof.reveler); belle.append(rv); }
            } else {
              belle.classList.add("pl-belle-ouverte");
              belle.append(el("p", "pl-belle-rep", "💡 " + bb.r), el("p", "pl-belle-qui", (nb > 1 ? "Ils l'ont trouvée" : "Trouvée") + " · bravo !"), heros);
            }
          }
        }
        // Les médailles des gestes (Vincent, 15/12/2026 : « valoriser chacun dans son geste ») : des élèves qui changent à chaque manche.
        const md = (e.bilan && e.bilan.medailles) || [], meds = md.length ? el("div", "pl-carte pl-belle") : null;
        if(meds){
          const ml = el("div", "pl-gestes");
          md.forEach((m, i) => { const c = el("div", "pl-geste"); c.style.animationDelay = (0.25 * i) + "s"; c.append(el("b", null, m.i), el("strong", null, m.prenom), el("span", null, m.n)); ml.append(c); });
          meds.append(el("h3", null, "🎖️ Les médailles des gestes"), ml);
        }
        /* Le bilan, tous ensemble (Vincent, 15/12/2026 : « en fin de manche, on fait un résumé tous ensemble ») : un écran à
           la fois, le professeur passe au suivant d'un clic ; le dernier lance la manche suivante. */
        const ecrans = [];
        const e1 = el("div", "pl-ecran"); e1.append(el("h2", null, "🏆 Le podium des clans · fin de la manche " + e.manche.n), l, ...(autres.length ? [el("p", "pl-petit", "Et aussi, en pleine course : " + autres.map(x => x.i + " " + x.n).join(", "))] : [])); ecrans.push(e1);
        // Au plus quatre écrans courts (Vincent, 15/12/2026 : « 3 ou 4 écrans maximum, on dit bravo machin ») : les bravos
        // regroupent trois médailles des gestes et un ou deux champions de thème.
        const champs = ((e.bilan && e.bilan.champions) || []).filter(c => !md.slice(0, 3).some(m => m.prenom === c.prenom)).slice(0, 2);
        if(md.length || champs.length){
          const e2 = el("div", "pl-ecran"), ml = el("div", "pl-gestes");
          md.slice(0, 3).concat(champs.map(c => ({ i: "⭐", prenom: c.prenom, n: "champion·ne « " + c.genre + " » (" + c.n + " trouvé" + (c.n > 1 ? "s" : "") + ")" })))
            .forEach((m, i) => { const c = el("div", "pl-geste"); c.style.animationDelay = (0.25 * i) + "s"; c.append(el("b", null, m.i), el("strong", null, m.prenom), el("span", null, m.n)); ml.append(c); });
          e2.append(el("h2", null, "👏 Bravo !"), ml); ecrans.push(e2);
        }
        if(belle){ const e3 = el("div", "pl-ecran"); e3.append(belle); ecrans.push(e3); }
        // Les rôles de la manche (Vincent, 15/12/2026 : « qui était sauveur, qui avait telle fonction ») : clan par clan.
        if((e.equipes || []).some(l => (l || []).some(g => g.r))){
          const e5 = el("div", "pl-ecran"), gl = el("div", "pl-roles-bilan");
          (e.clan.clans || []).forEach((x, c) => { const l = (e.equipes || [])[c] || []; if(!x.membres || !l.length) return;
            const bc = el("div", "pl-role-clan"); bc.style.setProperty("--pl-clan", x.coul || "#5b6873");
            bc.append(el("b", null, x.i + " " + x.n), ...l.map(g => el("p", null, g.p + " " + (g.n || "") + (g.r ? " · " + g.r : "")))); gl.append(bc); });
          e5.append(el("h2", null, "🧭 Les rôles de la manche"), gl); ecrans.push(e5);
        }
        if(ecrans.length) ecrans[0].append(chapitre(e, true));
        return ecrans;
  }
  /* Les clans en grand, au tableau (Vincent, 16/12/2026 : « les clans se forment au tableau avec les prénoms, on voit les
     4 groupes », « je puisse déplacer moi-même un membre d'un groupe à l'autre ») : glisser un prénom sur un autre clan,
     ou cliquer le prénom puis le clan. */
  /* Les quatre rôles, expliqués à toute la classe au début du jeu (Vincent, 16/12/2026 : « il faut leur expliquer à quoi
     ils servent, clairement ») ; qui a quoi ne se dit jamais au tableau. */
  const ROLES_TXT = [["🛡️", "Protecteur", "tu choisis un camarade de ton clan : s'il se trompe, il a un second essai."],
    ["🪂", "Parachute", "dans l'arène, ton clan a répondu ? Il envoie un indice à un clan bloqué. S'il trouve : 3 blocs pour chacun de vous."],
    ["🔍", "Éclaireur", "devant la porte, tu dévoiles au clan l'indice d'un camarade qui n'est pas encore arrivé."],
    ["💪", "Encourageur", "ton petit mot donne +1 case à la prochaine bonne réponse d'un camarade."],
    ["🧭", "Capitaine", "tu choisis le sujet du défi de clan et tu envoies la réponse du clan."]];
  function rolesTableau(){
    const z = el("div", "pl-roles-tab"); z.append(el("h3", null, "🎭 Chacun reçoit un rôle, qui change à chaque manche"));
    const l = el("div", "pl-roles-liste");
    ROLES_TXT.forEach(([i, n, t]) => { const c = el("div", "pl-role-tab"); c.append(el("b", null, i + " " + n), el("span", null, t)); l.append(c); });
    z.append(l); return z;
  }
  function panneauClans(e, o, etat, lancer){
    const z = el("div", "pl-point pl-clans-forme"), cols = el("div", "pl-cf-cols"), clans = (e.clan && e.clan.clans) || [];
    const deplace = (p, k) => { etat.selP = ""; o.serveur("plateauClanDeplacer", o.classes, p, k).then(() => { if(etat.lit) etat.lit(); }, err => o.erreur(String(err).includes("is not a function") ? "Bientôt disponible." : err)); };
    const puce = (m, k) => { const c = el("button", "pl-cf-eleve" + (etat.selP === m.p ? " pl-cf-sel" : "")); c.type = "button"; c.draggable = true;
      c.append(persoDe(m.p, m.v), el("span", null, " " + (m.n || ""))); c.title = "Glisse-le vers un autre clan, ou clique puis clique le clan";
      c.addEventListener("dragstart", ev => { ev.dataTransfer.setData("text/plain", m.p); });
      c.addEventListener("click", ev => { ev.stopPropagation(); etat.selP = etat.selP === m.p ? "" : m.p; z.querySelectorAll(".pl-cf-eleve").forEach(x => x.classList.remove("pl-cf-sel")); if(etat.selP) c.classList.add("pl-cf-sel"); z.classList.toggle("pl-cf-choix", !!etat.selP); });
      return c; };
    clans.forEach((x, k) => {
      const col = el("div", "pl-cf-col"); col.style.setProperty("--pl-clan", x.coul || "#5b6873");
      const l = (e.equipes || [])[k] || [];
      col.append(el("h3", null, (x.i || "") + " " + (x.n || "Clan " + (k + 1)) + " · " + l.length), ...l.map(m => puce(m, k)));
      col.addEventListener("dragover", ev => { ev.preventDefault(); col.classList.add("pl-cf-sur"); });
      col.addEventListener("dragleave", () => col.classList.remove("pl-cf-sur"));
      col.addEventListener("drop", ev => { ev.preventDefault(); col.classList.remove("pl-cf-sur"); const p = ev.dataTransfer.getData("text/plain"); if(p && !l.some(m => m.p === p)) deplace(p, k); });
      col.addEventListener("click", () => { if(etat.selP && !l.some(m => m.p === etat.selP)) deplace(etat.selP, k); });
      cols.append(col);
    });
    z.append(el("h2", null, lancer ? "⚔️ On crée les clans ensemble" : "✏️ Modifier les clans"),
      el("p", "pl-petit", "Glisse un prénom vers un autre clan (ou clique le prénom, puis le clan). 🤫 Ton clan se parle dans le chat, pas à voix haute."), cols);
    if(lancer) z.append(rolesTableau());
    if((e.sansClan || []).length){ const sc = el("div", "pl-cf-sans"); sc.append(el("b", null, "⏳ Pas encore de clan : "), ...e.sansClan.map(m => puce(m, -1))); z.append(sc); }
    const bas = el("div", "pl-ecran-nav");
    if(lancer){ const go = el("button", "pl-b pl-go", "▶️ Les clans sont prêts : lancer la partie"); go.type = "button"; go.addEventListener("click", () => { go.disabled = true; lancer(); }); bas.append(go); }
    else { const ok = el("button", "pl-b pl-go", "✔ C'est bon"); ok.type = "button"; ok.addEventListener("click", () => { etat.modClans = false; etat.selP = ""; z.remove(); }); bas.append(ok); }
    z.append(bas);
    return z;
  }
  function bandeau(etat, z, items, neuf){
    let b = z.querySelector(".pl-bandeau");
    if(!b){ b = el("div", "pl-bandeau"); b.setAttribute("aria-live", "polite"); b.append(el("span")); z.append(b); }
    const t = b.firstChild;
    etat.bande = items.length ? items : ["🎲 Le premier défi réussi s'affichera ici."];
    b.dataset.tout = etat.bande.join(" | ");
    const montre_ = (x) => { if(t.textContent === x) return; t.classList.remove("pl-bande-in"); void t.offsetWidth; t.textContent = x; t.classList.add("pl-bande-in"); };
    if(neuf){ etat.bandeI = etat.bande.indexOf(neuf); montre_(neuf); etat.bandeT = Date.now(); }
    else if(!t.textContent || etat.bande.indexOf(t.textContent) < 0){ etat.bandeI = 0; montre_(etat.bande[0]); etat.bandeT = Date.now(); }
    if(!etat.bandeMin) etat.bandeMin = setInterval(() => {
      if(!b.isConnected){ clearInterval(etat.bandeMin); return; }
      if(Date.now() - (etat.bandeT || 0) < 7500 || etat.bande.length < 2) return;
      etat.bandeI = ((etat.bandeI || 0) + 1) % etat.bande.length; etat.bandeT = Date.now(); montre_(etat.bande[etat.bandeI]);
    }, 1000);
  }
  function tableau(o){
    ferme(); style();
    const z = el("section", "pl-fond pl-tableau"); z.id = "pl-ensemble"; z.setAttribute("role", "dialog"); z.setAttribute("aria-label", "Le plateau de la classe");
    // Un dessin déplacé ? Un clic sur le pion dessiné, au tableau, propose de remettre le personnage par défaut (Vincent, 16/12/2026).
    z.addEventListener("click", ev => {
      z.querySelectorAll(".pl-px-reset").forEach(x => x.remove());
      const pi = ev.target.closest(".pl-plateau .pl-pion"); if(!pi || !pi.dataset.p) return;
      // ⚠️ Avertir celui qui parle à voix haute (Vincent, 17/12/2026) : 1er = « 🤫 » sur son poste, 2e = deux minutes de calme.
      const menu = el("div", "pl-px-reset pl-pion-menu");
      menu.style.left = Math.min(ev.clientX, innerWidth - 380) + "px"; menu.style.top = (ev.clientY + 12) + "px";
      const av = el("button", "pl-b", "⚠️ Avertir" + (pi.title ? " " + pi.title : "")); av.type = "button";
      av.addEventListener("click", e2 => { e2.stopPropagation(); av.disabled = true; o.serveur("plateauAvertir", o.classes, pi.dataset.p).then(r => { menu.remove();
        annonce(z, r && r.calme ? "🔇 Deux minutes de calme pour " + (pi.title || pi.dataset.p) : "⚠️ Avertissement envoyé à " + (pi.title || pi.dataset.p), false, 2); }, err => { menu.remove(); o.erreur(String(err).includes("is not a function") ? "Bientôt disponible." : err); }); });
      menu.append(av);
      if(pi.classList.contains("pl-a-av")){ const bt = el("button", "pl-b pl-vide", "🧽 Remettre le personnage par défaut"); bt.type = "button";
        bt.addEventListener("click", e2 => { e2.stopPropagation(); bt.disabled = true; o.serveur("plateauPersoDefaut", o.classes, pi.dataset.p).then(() => { menu.remove(); lit(); }, err => { menu.remove(); o.erreur(err); }); });
        menu.append(bt); }
      z.append(menu);
    });
    const tete = el("div", "pl-tete"), titre = el("h2", null, "🎲 Le plateau de la classe · " + MONDE.nom), note = el("p", "pl-note", "Le plateau arrive…");
    const boutons = el("div", "pl-boutons"), corps = el("div");
    const etat = ouvert = { z, classe: o.classes[0], minuterie: 0 };
    const b = (t, vide, f) => { const x = el("button", "pl-b" + (vide ? " pl-vide" : ""), t); x.type = "button"; x.addEventListener("click", f); boutons.append(x); return x; };
    if(o.classes.length > 1) o.classes.forEach(c => { const x = b(c, c !== etat.classe, () => { etat.classe = c; boutons.querySelectorAll("[data-classe]").forEach(y => y.classList.toggle("pl-vide", y.dataset.classe !== c)); lit(); }); x.dataset.classe = c; });
    /* Une nouvelle manche : de nouveaux défis pour chacun, les personnages gardent leur case (Vincent, 13/12/2026 :
       « 15 minutes, ça peut être court avec des grands groupes »). */
    const manche = b("🔄 Nouvelle manche", true, () => {
      manche.disabled = true;
      o.serveur("arreterPlateau", o.classes, true).then(() => o.serveur("plateauEnsemble", o.classes))   // true : repartir à zéro, pas la pause
        .then(() => { manche.disabled = false; annonce(z, "🔄 Nouvelle manche : de nouveaux défis pour tout le monde !"); lit(); }, e => { manche.disabled = false; o.erreur(e); });
    });
    // « ⏭️ Finir la manche » (Vincent, 15/12/2026) : le temps manque, la porte s'ouvre pour tous et le bilan arrive.
    const finM = b("⏭️ Finir la manche", true, () => { finM.disabled = true;
      o.serveur("plateauFinManche", o.classes).then(() => { finM.disabled = false; lit(); }, err => { finM.disabled = false; o.erreur(String(err).includes("is not a function") ? "Bientôt disponible." : err); }); });
    // La pause d'aide (Vincent, 16/12/2026 : « important les moments d'aides ») : 3 min sans défi, on aide son clan.
    const pAide = b("🤝 Pause d'aide (3 min)", true, () => { pAide.disabled = true; const fin_ = pAide.dataset.en === "1";
      o.serveur("plateauPauseAide", o.classes, fin_ ? 0 : 3, "aide").then(() => { pAide.disabled = false; annonce(z, fin_ ? "🤫 Chut ! On attend le silence." : "🤝 Pause d'aide : aidez votre clan !", true, 3); lit(); },
        err => { pAide.disabled = false; o.erreur(String(err).includes("is not a function") ? "Bientôt disponible." : err); }); });
    // Les autres moments sans défi (Vincent, 17/12/2026) : l'île du clan, le personnage.
    const moment = (t, genre, msg) => { const x = b(t, true, () => { x.disabled = true;
      o.serveur("plateauPauseAide", o.classes, 3, genre).then(() => { x.disabled = false; annonce(z, msg, true, 3); lit(); },
        err => { x.disabled = false; o.erreur(String(err).includes("is not a function") ? "Bientôt disponible." : err); }); }); return x; };
    // 🤫 Le chut (Vincent, 17/12/2026 : « tant qu'on n'a pas le silence, on ne passe pas à la suite ; moi j'ai un bouton continuer »).
    const chutB = b("▶️ Continuer : le silence est là, les défis !", true, () => { chutB.disabled = true;
      o.serveur("plateauChutFin", o.classes).then(() => { chutB.disabled = false; annonce(z, "🎯 Les défis commencent, en silence.", true, 3); lit(); },
        err => { chutB.disabled = false; o.erreur(String(err).includes("is not a function") ? "Bientôt disponible." : err); }); });
    chutB.hidden = true; chutB.classList.add("pl-chut-b");
    const mIle = moment("🏝️ Moment île", "ile", "🏝️ Construisez votre île ensemble !"), mPerso = moment("🎨 Moment personnage", "perso", "🎨 Prenez le temps de dessiner votre personnage !");
    b("⏸️ Pause : arrêter sur les postes", true, () => { o.serveur("arreterPlateau", o.classes).then(ferme, o.erreur); });
    b("Fermer (Esc) · le jeu continue", true, ferme);
    boutons.append(boutonPleinEcran(document.documentElement));
    tete.append(titre, note, boutons); z.append(tete, corps); document.body.append(z);
    z.tabIndex = -1; z.addEventListener("keydown", ev => { if(ev.key === "Escape"){ ev.stopPropagation();
      const xp = z.querySelector(".pl-point .pl-point-x"); if(xp){ xp.click(); return; }   // d'abord le point des clans, puis le plateau
      ferme(); } }); z.focus();
    // Échap ferme le point des clans même quand le clavier n'est plus dans le plateau (après un clic sur un bouton redessiné).
    const escPoint = ev => { if(!z.isConnected) return document.removeEventListener("keydown", escPoint);
      if(ev.key !== "Escape" || z.contains(ev.target)) return; const xp = z.querySelector(".pl-point .pl-point-x"); if(xp){ ev.preventDefault(); xp.click(); } };
    document.addEventListener("keydown", escPoint);
    let vuTableau = null, filVu = null;
    function dessine(e){
      if(ouvert !== etat) return;
      if(!e || e.ferme){ note.textContent = "Le plateau est refermé sur les postes."; return; }
      const avant = vuTableau && vuTableau.classe === etat.classe ? vuTableau : null, porteCase = e.porte ? e.porte.c : 0;
      const vu = (e.pions || []).reduce((m, x) => Math.max(m, x.c), 0);
      if(e.repris && etat.reprisVu !== e.repris && Date.now() - e.repris < 120000){ etat.reprisVu = e.repris; annonce(z, "▶️ On reprend la partie là où elle en était !"); }   // la reprise après une pause
      vuTableau = { classe: etat.classe, vu, porte: porteCase };
      // Le plateau a bougé (un pion, une clé, une porte) : un signal vers srv-campin, et les postes branchés relisent tout
      // de suite. Au plus un toutes les 8 s ; sans direct (signalDirect absent ou serveur éteint), rien ne change.
      const forme = JSON.stringify([etat.classe, e.cles, porteCase, (e.pions || []).map(x => x.c), e.dc ? [e.dc.n, !!e.dc.gagnants] : 0]);
      if(etat.forme && etat.forme !== forme && typeof window.signalDirect === "function" && Date.now() - (etat.signal || 0) > 8000){ etat.signal = Date.now(); window.signalDirect(); }
      etat.forme = forme;
      if(avant && avant.porte && avant.porte !== porteCase) annonce(z, "🔓 La classe a ouvert la porte de la case " + avant.porte + " !", true, 3);
      else if(avant && vu > avant.vu && cadeau(vu, e.cases)) annonce(z, "🎁 Case cadeau découverte !", false, 0);
      const dejaVus = avant && filVu ? filVu : null; filVu = {};
      titre.textContent = "🎲 Le plateau de la classe" + (o.classes.length > 1 ? " " + etat.classe : "") + " · " + MONDE.nom;
      note.textContent = e.presents + " joueur" + (e.presents > 1 ? "s" : "") + " aujourd'hui" + (e.manche ? " · manche " + e.manche.n + " sur " + e.manche.total + " (" + e.manche.finis + " l'ont finie)" : "");
      finM.hidden = !e.manche || !!e.manche.pause || !!e.attendGo || !!e.pasOuvert || !e.manche.suivante;
      pAide.hidden = !e.manche || !!e.manche.pause || !!e.attendGo || !!e.pasOuvert || e.pauseAide === undefined;
      pAide.dataset.en = e.pauseAide > 0 ? "1" : "0";
      const NOMS_M = { perso: "🎨 personnage", ile: "🏝️ île", aide: "🤝 aide" };
      pAide.textContent = e.pauseAide > 0 ? "▶️ Fin du moment " + (NOMS_M[e.moment] || NOMS_M.aide) + " : les défis (encore " + Math.ceil(e.pauseAide / 60000) + " min)" : "🤝 Pause d'aide (3 min)";
      mIle.hidden = mPerso.hidden = pAide.hidden || e.pauseAide > 0;
      chutB.hidden = !e.chut || pAide.hidden; if(e.chut && !pAide.hidden) note.textContent = "🤫 Chut ! On attend le silence avant les défis · " + note.textContent;
      pAide.classList.toggle("pl-vide", !(e.pauseAide > 0));
      if(e.pauseAide > 0) note.textContent = ({ perso: "🎨 Moment du personnage : chacun dessine le sien", ile: "🏝️ Moment de l'île : chaque clan construit la sienne" }[e.moment] || "🤝 Pause d'aide : pas de défi, chacun aide son clan") + " · " + note.textContent;
      // Le point des clans (Vincent, 15/12/2026 : « des pauses régulières qui annoncent le statut des clans ») : en grand.
      const mSig = e.manche ? e.manche.n + (e.manche.pause ? "p" : "") : "";
      if(etat.mSig !== undefined && etat.mSig !== mSig && e.manche && !e.manche.pause) annonce(z, "✨ " + CHAPITRES[Math.max(0, Math.min(2, e.manche.n - 1))].nom, true, 3);
      etat.mSig = mSig;
      const vieux = z.querySelector(".pl-point:not(.pl-presente)"); if(vieux) vieux.remove();
      try { annonceTerr(z, e); } catch(_){}
      if(e.manche && e.manche.pause && e.clan){
        // Le podium des clans (Vincent, 15/12/2026 : « un podium de fin quand même », à chaque fin de manche) : les trois
        // premiers clans montent, avec leurs membres ; les autres sont cités sans rang (jamais « le dernier »).
        if(!etat.bil || etat.bil.n !== e.manche.n) etat.bil = { n: e.manche.n, i: 0 };
        const pt = el("div", "pl-point"), ecrans = bilanEcrans(e, { revele: etat.bil.rv === true, reveler: () => {
          etat.bil.rv = true; etat.bil.anime = -1; dessine(e); try { o.serveur("plateauBilanEcran", o.classes, etat.bil.i, true).catch(() => {}); } catch(_){} } });
        const e4 = ecrans[ecrans.length - 1];   // la fin de la manche, sur le dernier écran
        e4.append(...(e.tresor ? [el("p", null, "💎 " + e.tresor.prenom + " a trouvé le trésor caché.")] : []),
          ...(e.manche.prof ? [] : [el("p", "pl-petit", "La manche " + (e.manche.n + 1) + " commence dans " + Math.ceil(e.manche.pause / 1000) + " s.")]));
        // La manche suivante part sur le clic du professeur (Vincent, 15/12/2026 : « un peu moins dynamique »).
        if(e.manche.prof){
          const ms = el("button", "pl-b pl-go", "▶️ Manche " + (e.manche.n + 1) + " : lancer"); ms.type = "button";
          ms.addEventListener("click", () => { ms.disabled = true; o.serveur("plateauGo", o.classes, true).then(() => { annonce(z, "🚀 Manche " + (e.manche.n + 1) + " : c'est reparti !", true, 3); lit(); }, err => { ms.disabled = false; o.erreur(err); }); });
          e4.append(el("p", "pl-petit", "Ceux qui ont fini jouent dans la salle des mini-jeux."), ms);
        }
        if(!etat.bil || etat.bil.n !== e.manche.n) etat.bil = { n: e.manche.n, i: 0 };
        const k = Math.min(etat.bil.i, ecrans.length - 1), nav_ = el("div", "pl-ecran-nav"), pts = el("span", "pl-ecran-pts", ecrans.map((_, x) => x === k ? "●" : "○").join(" "));
        // L'animation d'entrée se joue une seule fois : au redessin suivant, plus rien ne bouge (Vincent, 15/12/2026).
        if(etat.bil.anime === k) pt.classList.add("pl-deja");
        ecrans.forEach((x, n) => { x.hidden = n !== k; if(n === k && etat.bil.anime !== k) x.classList.add("pl-ecran-neuf"); pt.append(x); });
        etat.bil.anime = k;
        const va = (d) => { etat.bil.i = Math.max(0, Math.min(ecrans.length - 1, k + d)); dessine(e); try { o.serveur("plateauBilanEcran", o.classes, etat.bil.i, etat.bil.rv === true).catch(() => {}); } catch(_){} };   // les postes suivent
        if(k > 0){ const p_ = el("button", "pl-b pl-vide", "◀"); p_.type = "button"; p_.addEventListener("click", () => va(-1)); nav_.append(p_); }
        nav_.append(pts);
        if(k < ecrans.length - 1){ const s_ = el("button", "pl-b pl-go", "Suivant ▶"); s_.type = "button"; s_.addEventListener("click", () => va(1)); nav_.append(s_); }
        // Fermer le point des clans sans arrêter la partie (Vincent, 16/12/2026, en 1C : « je n'ai pas de croix après le
        // podium, juste manche suivante ») : ✖, Échap ; « 📊 Revoir le point » le rouvre. Sur le dernier écran, « ⏹ Terminer ».
        if(k === ecrans.length - 1){
          const fin_ = el("button", "pl-b pl-vide pl-terminer", "⏹ Terminer la partie"); fin_.type = "button"; fin_.title = "Arrêter le plateau sur les postes (les personnages et leurs cases sont gardés)";
          fin_.addEventListener("click", () => { fin_.disabled = true; o.serveur("arreterPlateau", o.classes).then(ferme, err => { fin_.disabled = false; o.erreur(err); }); });
          nav_.append(fin_);
          if(e.sansClan !== undefined){ const mc_ = el("button", "pl-b pl-vide pl-mod-clans", "✏️ Modifier les clans"); mc_.type = "button";
            mc_.addEventListener("click", () => { etat.modClans = true; etat.bilFerme = e.manche.n; dessine(e); }); nav_.append(mc_); }
        }
        const x_ = el("button", "pl-point-x", "✖"); x_.type = "button"; x_.title = "Fermer (Échap) · la partie continue";
        x_.addEventListener("click", () => { etat.bilFerme = e.manche.n; dessine(e); z.focus({ preventScroll: true }); });
        pt.append(x_, nav_);
        if(etat.bilFerme === e.manche.n){
          const rv = el("button", "pl-b pl-vide pl-point-revoir", "📊 Revoir le point des clans"); rv.type = "button";
          rv.addEventListener("click", () => { etat.bilFerme = null; dessine(e); z.focus({ preventScroll: true }); });
          z.append(rv);
        } else z.append(pt);
      }
      const grille = el("div", "pl-corps"), cote = el("div", "pl-cote");
      // Le verrou (Vincent, 15/12/2026 : « le plateau démarre alors que je n'en ai pas encore parlé ») : la partie est
      // préparée, les postes ne voient rien ; le professeur présente le jeu, puis l'ouvre.
      if(e.pasOuvert && !z.querySelector(".pl-presente")){
        const pr = el("div", "pl-point pl-presente"), ouvre = el("button", "pl-b pl-go", "📣 Ouvrir sur les postes"); ouvre.type = "button";
        ouvre.addEventListener("click", () => { ouvre.disabled = true; o.serveur("plateauOuvrir", o.classes).then(() => { pr.remove(); annonce(z, "📣 Le plateau s'ouvre sur les postes : choisissez votre personnage et votre clan !", true, 3); lit(); }, err => { ouvre.disabled = false; o.erreur(err); }); });
        const l = el("ul");
        ["🎲 Chacun joue sur son poste ; on se pose, on réfléchit ensemble.", "⚔️ D'abord, on crée les clans ensemble, au tableau : on joue ensemble, on s'aide.",
         "🤫 Ton clan se parle dans le chat, pas à voix haute.",
         "🎭 Chacun a un rôle dans son clan : 🛡️ Protecteur, 🔍 Éclaireur, 💪 Encourageur, 🧭 Capitaine.",
         "🎯 Bonne réponse = un lancer de dé pour avancer.", "🔐 Aux portes, une énigme : chacun du clan a un indice, on trouve ensemble.",
         "🚪 Une manche = jusqu'à la porte : quand tous les clans sont passés, on fait le bilan ensemble."].forEach(t => l.append(el("li", null, t)));
        pr.append(el("h2", null, "🎲 Le plateau de la classe"), el("p", null, "Rien n'est encore ouvert sur les postes. Présente le jeu, puis ouvre-le."), l, ouvre);
        z.append(pr);
      } else if(!e.pasOuvert) z.querySelectorAll(".pl-presente").forEach(x => x.remove());
      if(e.attendGo && !e.pasOuvert){
        const go = el("button", "pl-b pl-go", "▶️ C'est parti ! Lancer les défis"); go.type = "button";
        go.addEventListener("click", () => { go.disabled = true; o.serveur("plateauGo", o.classes).then(() => { annonce(z, "▶️ C'est parti ! Les défis arrivent sur les postes."); lit(); }, err => { go.disabled = false; o.erreur(err); }); });
        const cg = el("div", "pl-carte pl-attente-go"); cg.append(el("h3", null, "⚔️ Les clans se forment"), el("p", null, "Quand tout le monde a son clan, lance les défis."), go); cote.append(cg);
      }
      // On crée les clans ensemble (Vincent, 16/12/2026) : en grand, avec les prénoms ; le professeur déplace, puis lance.
      z.querySelectorAll(".pl-clans-forme").forEach(x => x.remove());
      etat.lit = lit;
      if(e.equipes && e.sansClan !== undefined){
        if(e.attendGo && !e.pasOuvert) z.append(panneauClans(e, o, etat, () => o.serveur("plateauGo", o.classes).then(() => { annonce(z, "▶️ C'est parti ! Les défis arrivent sur les postes."); lit(); }, o.erreur)));
        else if(etat.modClans) z.append(panneauClans(e, o, etat, null));
      }
      // Le défi de clan, lancé par le professeur (Vincent, 15/12/2026 : « un minuteur : dans 5 min le défi de clan »).
      if(!e.attendGo){
        const cd = el("div", "pl-carte pl-dc-lance"), lance = (m, b) => { b.disabled = true; o.serveur("plateauDefiClanDans", o.classes, m).then(() => lit(), err => { b.disabled = false; o.erreur(err); }); };
        const b5 = el("button", "pl-b", "⏱️ Dans 5 min"), b0 = el("button", "pl-b", "⚔️ Maintenant"); b5.type = b0.type = "button";
        b5.addEventListener("click", () => lance(5, b5)); b0.addEventListener("click", () => lance(0, b0));
        // ⚔️ L'arène (Vincent, 21/12/2026 : « go arène », « que les moments soient synchro ») : dans 30 s, à la même heure partout.
        const ba = el("button", "pl-b pl-ar-b", "🏟️ L'arène (dans 30 s)"); ba.type = "button"; ba.title = "Les clans s'affrontent deux à deux sur la même question, 60 secondes. Tous les postes basculent ensemble.";
        ba.addEventListener("click", () => { ba.disabled = true; o.serveur("plateauArene", o.classes).then(() => lit(), err => { ba.disabled = false; o.erreur(err); }); });
        if(e.dcPrevu && e.dcPrevu.ar){ const s = Math.ceil((e.dcPrevu.reste || 0) / 1000); cd.append(el("h3", null, "🏟️ L'arène dans " + s + " s"), el("p", "pl-petit", "Tous les postes basculent ensemble.")); cote.append(cd); }
        else if(e.dcPrevu){ const s = Math.ceil((e.dcPrevu.reste || 0) / 1000); cd.append(el("h3", null, "⚔️ Défi de clan dans " + Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0")), el("p", "pl-petit", e.dcPrevu.p ? "Annoncé par " + e.dcPrevu.p : ""), b0); cote.append(cd); }
        else if(!(e.dc && !e.dc.gagnants)){ cd.append(el("h3", null, "⚔️ Lancer un défi de clan"), b5, document.createTextNode(" "), b0, el("h3", null, "🏟️ Clan contre clan"), ba); cote.append(cd); }
        // L'heure de l'arène vient du serveur : le tableau se relit à l'heure de début et à l'heure de fin.
        clearTimeout(etat.arT); clearTimeout(etat.arT2);
        if(e.dcPrevu && e.dcPrevu.ar) etat.arT = setTimeout(() => { if(ouvert === etat) lit(); }, (e.dcPrevu.reste || 0) + 300);
        if(e.dc && e.dc.ar && !e.dc.gagnants) etat.arT2 = setTimeout(() => { if(ouvert === etat) lit(); }, (e.dc.reste || 0) + 1200);
      }
      if(e.carte === "tire") cote.append(el("div", "pl-carte", e.tire ? "🎲 Tiré au sort : " + e.tire + ". Sa bonne réponse compte double !" : "🎲 Un élève va être tiré au sort…"));
      else if(e.carte === "voisin") cote.append(el("div", "pl-carte", "🤝 Case entraide : on peut demander à son voisin. Il explique, il ne touche ni la souris ni le clavier."));
      // Les clans et le défi de clan (Vincent, 15/12/2026) : les noms des clans, jamais ceux des élèves.
      if(e.dc){
        const sig = e.dc.n + (e.dc.gagnants ? "g" : ""), g = gagnantsDc(e, e.dc), dc = el("div", "pl-dc");
        if(etat.dcSig === undefined && e.dc.gagnants) etat.dcFin = sig;   // tableau rouvert après la fin : ce résultat est passé
        etat.dcSig = sig;
        // Fini : le résultat ne vit que dans la grande carte, qui s'efface (Vincent, 21/12/2026).
        if(!e.dc.gagnants) dc.append(el("h3", null, "⚔️ Défi de clan !"), el("span", "pl-genre", e.dc.genre), el("p", "pl-q", e.dc.q), ...[figure(e.dc.img)].filter(Boolean),
          el("p", null, "⏱ " + tempsDcT(e.dc.reste) + " · 📨 " + (e.dcRepondus || 0) + " clan" + ((e.dcRepondus || 0) > 1 ? "s ont" : " a") + " répondu"));
        if(!e.dc.gagnants) cote.append(dc);
        // En grand, par-dessus le plateau : la question pendant le chrono, puis les barres des clans (7 s).
        if(!e.dc.gagnants || etat.dcFin !== sig){
          const vg = z.querySelector(".pl-dc-grand"); if(vg) vg.remove();
          if(e.dc.gagnants) etat.dcFin = sig;
          const gz = el("div", "pl-dc-grand" + (e.dc.ar ? " pl-ar" : "")), gb = el("div", "pl-dc-boite"); gz.style.zIndex = "2850";
          const reprend = ms => setTimeout(() => { if(!gz.isConnected) return; gb.classList.add("pl-repr");
            gb.replaceChildren(el("p", "pl-repr-t", e.dc.ar ? "⚔️ Les duels sont finis." : "⚔️ Le défi de clan est fini."), el("h2", null, "🎲 On reprend le jeu de plateau")); setTimeout(() => gz.remove(), 5000); }, ms);
          gb.append(el("p", "pl-dc-titre" + (etat.dcVu === e.dc.n ? " pl-calme" : ""), e.dc.ar ? "🏟️ L'ARÈNE ⚔️" : "⚔️ DÉFI DE CLAN ⚔️")); etat.dcVu = e.dc.n;
          if(e.dc.ar){
            // Les duels en grand : les drapeaux face à face, 📨 quand un clan a envoyé sa réponse, 🏆 au gagnant à l'heure de fin.
            const clans = (e.clan && e.clan.clans) || [], duels = el("div", "pl-ar-duels");
            (e.dc.duels || []).forEach((du, k) => { const res = (e.dc.res || [])[k], l = el("div", "pl-ar-duel");
              du.forEach((c, i) => { const x = clans[c] || {}, d = el("span", "pl-ar-clan" + (res && res.g === c ? " pl-ar-gagne" : ""), (res && res.g === c ? "🏆 " : "") + (x.i || "") + " " + (x.n || "") + (!res && (e.dc.rep || []).includes(c) ? " 📨" : ""));
                if(x.coul) d.style.borderColor = x.coul; if(i) l.append(el("b", "pl-ar-vs", "⚔️")); l.append(d); });
              if(du.length === 1) l.append(el("b", "pl-ar-vs", "⚔️"), el("span", "pl-ar-clan", "🏟️ l'arène"));
              duels.append(l); });
            // 🪂 Qui aide qui, jamais l'indice : les adversaires regardent aussi le tableau.
            (e.dc.paras || []).forEach(x => { const l = el("p", "pl-para-tab" + (x.dans > 0 ? " pl-para-chute" : ""), "🪂 " + nomClan(e, x.de) + " aide " + nomClan(e, x.a) + ((e.dc.allies || []).includes(x.de) ? " : trouvé ! 🧱" : "")); duels.append(l); });
            if(!e.dc.gagnants) gb.append(duels, el("span", "pl-genre", e.dc.genre), el("p", "pl-q", e.dc.q), ...[figure(e.dc.img)].filter(Boolean), el("p", "pl-ar-chrono", "⏱ " + tempsDcT(e.dc.reste)));
            else { gb.append(duels, el("p", "pl-q", "« " + e.dc.q + " »"), el("p", null, "La réponse : " + e.dc.vu), el("p", "pl-petit", "Le clan gagnant avance d'une case et prend une zone. Personne n'est éliminé.")); reprend(10000); }
            gz.append(gb); z.append(gz);
            if(!e.dc.gagnants){ const ch = gb.querySelector(".pl-ar-chrono"), fin = Date.now() + (e.dc.reste || 0); clearInterval(etat.arTic);
              etat.arTic = setInterval(() => { if(!ch.isConnected) return clearInterval(etat.arTic); ch.textContent = "⏱ " + tempsDcT(fin - Date.now()); }, 500); }
          }
          else if(!e.dc.gagnants) gb.append(el("span", "pl-genre", e.dc.genre), el("p", "pl-q", e.dc.q), ...[figure(e.dc.img)].filter(Boolean), el("p", null, "⏱ " + tempsDcT(e.dc.reste) + " · 📨 " + (e.dcRepondus || 0) + " clan" + ((e.dcRepondus || 0) > 1 ? "s ont" : " a") + " répondu"));
          else {
            gb.append(el("p", "pl-q", "« " + e.dc.q + " »"), ...[figure(e.dc.img)].filter(Boolean), el("p", null, "La réponse : " + e.dc.vu));
            const bars = el("div", "pl-dc-barres");
            (e.clan && e.clan.clans || []).forEach((x, c) => { const sc = (e.dc.sc || [])[c]; if(!x.membres || !sc) return;
              const l = el("div", "pl-dc-barre"), f = el("div", "pl-dc-plein"); f.style.background = x.coul || "#5b6873"; f.style.width = "0%";
              setTimeout(() => { f.style.width = Math.round(100 * (sc.n ? sc.ok / sc.n : 0)) + "%"; }, 300);
              l.append(el("span", null, x.i + " " + x.n + " · " + sc.ok + "/" + sc.n + ((e.dc.gagnants || []).includes(c) ? " 🏅" : "")), f); bars.append(l); });
            gb.append(bars, el("h3", null, g.length ? "🏅 " + g.join(" et ") + (g.length > 1 ? " gagnent" : " gagne") + " : une case de plus pour chacun !" : "Personne n'a trouvé, ce sera pour la prochaine !"));
            reprend(9000);
          }
          if(!e.dc.ar){ gz.append(gb); z.append(gz); }
        }
      } else { etat.dcSig = ""; const vg = z.querySelector(".pl-dc-grand"); if(vg) vg.remove(); }
      // Les chats des clans, lus par le professeur (Vincent, 15/12/2026) : un mot interdit apparaît en rouge, l'élève ne l'a pas envoyé.
      if((e.chats || []).some(l => l && l.length)){
        const ch = el("details", "pl-carte pl-chat"); ch.open = !!etat.chatsOuverts; ch.addEventListener("toggle", () => { etat.chatsOuverts = ch.open; });
        ch.append(el("summary", null, "💬 Les chats des clans"));
        (e.chats || []).forEach((l, c) => { const x = e.clan && (e.clan.clans || [])[c]; if(!l || !l.length || !x) return;
          const bl = el("div", "pl-chat-l"); bl.append(el("b", null, x.i + " " + x.n));
          l.forEach(m => { const li = el("div", "pl-chat-m"); if(m.b) li.style.background = "#ffd9d9"; li.append(el("b", null, m.p + " " + (m.n || "") + " : "), el("span", null, (m.b ? "🚫 " : "") + m.x));
            // Couper l'écriture d'un élève, d'un clic (Vincent, 15/12/2026).
            const mu = el("button", "pl-muet", "🔇"); mu.type = "button"; mu.title = "Couper l'écriture de " + (m.n || m.p) + " pour la partie";
            mu.addEventListener("click", () => { mu.disabled = true; o.serveur("plateauMuet", o.classes, m.p, true).then(() => { mu.textContent = "🔇 coupé"; }, err => { mu.disabled = false; o.erreur(err); }); });
            li.append(mu); bl.append(li); });
          ch.append(bl); });
        cote.append(ch);
      }
      if(e.clan && (e.clan.clans || []).some(x => x.membres)){
        const cl = el("div", "pl-carte pl-clan");
        cl.append(el("h3", null, "⚔️ Les clans" + (e.clan.reste > 0 ? " se forment : encore " + Math.ceil(e.clan.reste / 1000) + " s" : "")), scoresClans(e));
        cote.append(cl);
      } else if(e.clan && e.clan.reste > 0) cote.append(el("div", "pl-carte pl-clan", "⚔️ Chacun rejoint un clan sur son poste : encore " + Math.ceil(e.clan.reste / 1000) + " s."));
      // Le bandeau (Vincent, 15/12/2026 : la colonne de droite, « on ne la verra jamais ») : une info à la fois, en bas de
      // l'écran, qui change en fondu toutes les 8 s, sans clignoter ; la plus récente d'abord.
      const infos = [];
      if((e.iles || []).some(x => x.n > 0)){ chargeIles().catch(() => {}); infos.push("🏝️ Les îles : " + e.iles.map(x => { const c = (e.clan && e.clan.clans || [])[x.cl] || {}; return (c.i || "") + " " + x.n + " blocs"; }).join(" · ")); }
      if(e.tresor){ if(avant && !avant.tresor) annonce(z, "💎 " + e.tresor.prenom + " a trouvé le trésor caché ! Toute la classe reçoit 💎", true, 3);
        infos.push("💎 " + e.tresor.prenom + " a trouvé le trésor caché : toute la classe reçoit 💎"); }
      else if(e.bilan !== undefined) infos.push("💎 Un trésor est caché sur une case du plateau. Qui le trouvera ?");
      vuTableau.tresor = !!e.tresor;
      const bi = e.bilan;
      if(bi && bi.belle) infos.push("🏆 La plus belle énigme : « " + bi.belle.q + " » " + bi.belle.prenoms.join(", ") + (bi.belle.prenoms.length > 1 ? " l'ont trouvée" : " l'a trouvée") + " (" + bi.belle.justes + " sur " + bi.belle.essais + ").");
      (e.fil || []).forEach(f => { filVu[f.prenom] = f.n; });
      const filTxt = (e.fil || []).slice(0, 6).map(f => ({ t: "✅ " + f.prenom + " a trouvé" + (f.n > 1 ? " " + f.n + " défis" : ""), neuf: !!(dejaVus && dejaVus[f.prenom] !== f.n) }));
      if(dejaVus && (e.fil || []).some(f => dejaVus[f.prenom] !== f.n)){
        confettis(z, 18);
        // Les prénoms de ceux qui viennent de réussir, en grand (Vincent, 15/12/2026 : « X a réussi son énigme »).
        const neufs = (e.fil || []).filter(f => dejaVus[f.prenom] !== f.n).map(f => f.prenom).slice(0, 3);
        if(neufs.length && !(e.manche && e.manche.pause)) annonce(z, "🎉 " + neufs.join(", ") + (neufs.length > 1 ? " ont réussi leur énigme !" : " a réussi son énigme !"), false, 0);
      }
      const nouveaux = (e.evts || []).filter(x => x.type === "jeuok" && x.t > (etat.jeuVu || 0));
      if(etat.jeuVu !== undefined && nouveaux.length) annonce(z, "🏆 " + nouveaux[0].p + " a réussi son mini-jeu !", false, 0);
      etat.jeuVu = Math.max(etat.jeuVu || 0, ...(e.evts || []).map(x => x.t || 0));
      (e.evts || []).slice(0, 3).forEach(x => { const sp = SPECIALES[x.type]; if(sp) infos.push(sp.i + " " + x.p + " " + (x.n ? x.n + " " : "") + sp.tous); });
      (e.appris || []).slice(0, 2).forEach(x => infos.push("📝 " + x.prenom + " : « " + x.texte + " »"));
      // Qui est où (Vincent, 15/12/2026 : « je n'arrivais pas du tout à voir quel élève était sur quelle case ») : repliée par
      // défaut (on ne projette pas un classement), par ordre alphabétique, pas par case ; il l'ouvre quand il en a besoin.
      if((e.pions || []).some(p => p.n)){
        const qui = el("details", "pl-carte pl-qui"); qui.open = !!etat.quiOuvert; qui.addEventListener("toggle", () => { etat.quiOuvert = qui.open; });
        const l = el("ul", "pl-qui-liste");
        [...e.pions].filter(p => p.n).sort((a, b) => a.n.localeCompare(b.n, "fr")).forEach(p => l.append(el("li", p.h ? "pl-neuf" : null, p.p + " " + p.n + " · case " + p.c + (p.h ? " 🙋" : ""))));
        qui.append(el("summary", null, "🧭 Qui est où ? (" + e.pions.length + ")"), l); cote.append(qui);
      }
      if(!e.pasOuvert && !e.attendGo && !(e.dc && !e.dc.gagnants) && !e.pauseAide){
        const cap = capClasse(e); if(cap) cote.prepend(cap);
      }
      const neuf = filTxt.find(x => x.neuf);
      bandeau(etat, z, filTxt.map(x => x.t).concat(infos), neuf ? neuf.t : "");
      grille.append(plateau(e, "", avant ? { vu: avant.vu } : null), cote);
      corps.replaceChildren(chapitreLigne(e), grille, regles(etat));   // une ligne au tableau aussi (23/12/2026) : la place va au plateau
    }
    // Rien n'a bougé depuis la dernière lecture : pas de redessin (16/12/2026, 1E : tableau jugé lourd par Chrome). L'heure
    // compte à la minute près, pour que les temps affichés avancent quand même.
    const prevenir = relaisClans(o.signaleClan);
    function lit(){ o.serveur("plateauClasse", etat.classe).then(e => { let sig = null;
      if(ouvert !== etat) return;
      prevenir(e);
      try { sig = JSON.stringify(Object.assign({}, e, { maintenant: Math.floor((Number(e && e.maintenant) || 0) / 60000) })) + "|" + etat.classe; } catch(_){}
      if(sig && sig === etat.dernierSig && z.querySelector(".pl-plateau")) return; etat.dernierSig = sig; dessine(e); }, e => { if(ouvert === etat) note.textContent = "Lecture impossible, nouvel essai dans 6 s."; }); }
    lit(); etat.minuterie = setInterval(lit, LECTURE);
    /* Tant que le plateau est ouvert au tableau, la partie reste ouverte sur les postes : le serveur la ferme d'elle-même
       après quinze minutes, le tableau la prolonge toutes les dix (même partie, mêmes défis). */
    etat.prolonge = setInterval(() => { if(ouvert === etat) o.serveur("plateauEnsemble", o.classes, true).catch(() => {}); }, 10 * 60000);   // true : prolonger seulement, jamais relancer une partie arrêtée
    return etat;
  }

  window.Plateau = { eleve, tableau, ferme, relire, plateau, CADEAUX, DECOR, SPECIALES, MONDE, MONDES, semaine, miniJeu, voyage };
})();

