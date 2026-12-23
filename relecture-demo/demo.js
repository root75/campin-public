/* Démo de la relecture entre élèves (Vincent, 23/12/2026 : « des labos en groupe corrigés par les pairs, mais en groupe via le PC,
   pas avec je me lève, je le fais à la place ou je partage mon travail »). Prototype : rien n'est branché sur les cours.
   Les règles, tenues ici par un faux serveur :
   - chacun fait son propre travail, sur son propre sujet ; recopier le voisin ne sert à rien ;
   - on ne relit qu'après avoir fini sa propre étape ; on voit le rendu de l'autre (la page, pas le code), jamais modifiable ;
   - deux ou trois critères précis, « Oui » ou « Pas encore » ; un « Pas encore » s'explique avec des mots, sans code ;
   - l'auteur corrige lui-même et renvoie ; seuls les critères manqués sont relus ;
   - personne n'attend personne : l'étape suivante s'ouvre tout de suite ; sans relecteur après 3 minutes, la copie monte au tableau. */
(() => {
  const NOM = { dan:"Dan", eva:"Eva" }, AUTRE = { dan:"eva", eva:"dan" }, MIN = 60000, $ = id => document.getElementById(id);
  const LABOS = {
    html: { etape:"Étape 4 · Ma page a un titre, un texte et une liste", rendu:"page", le:"la page", ton:"ta page", e:"e", cache:"Tu vois sa page, pas son code.",
      criteres:["La page a un grand titre.", "Un paragraphe présente le sujet.", "La liste compte au moins trois éléments."],
      sujet:{ dan:"Ton sujet : un animal. Présente le renard.", eva:"Ton sujet : un sport. Présente le badminton." },
      depart:{ dan:"<h1>Le renard</h1>\n<p>Le renard vit dans la forêt et près des villes.</p>\n<ul>\n  <li>Il est roux</li>\n  <li>Il chasse la nuit</li>\n</ul>",
        eva:"<h1>Le badminton</h1>\n<p>Le badminton se joue avec une raquette et un volant.</p>\n<ul>\n  <li>Un filet</li>\n  <li>Deux raquettes</li>\n  <li>Un volant</li>\n</ul>" },
      piste:"Il manque un élément dans sa liste : réponds « Pas encore » au 3e critère et écris pourquoi. Essaie d’y écrire du code, comme <li> : le site refuse.",
      repare:"ajoute une ligne <li>…</li> à la liste" },
    texte: { etape:"Étape 6 · Je conseille un PC", rendu:"rapport", le:"le rapport", ton:"ton rapport", e:"", cache:"Tu lis son rapport : tu ne peux ni le copier ni le modifier.",
      criteres:["Le rapport dit pour qui est le PC.", "Il cite la mémoire vive, avec son unité.", "Il explique son choix avec « parce que » ou « car »."],
      sujet:{ dan:"Ton client : Léo, qui monte des vidéos. Quel PC lui conseilles-tu ?", eva:"Ta cliente : Nour, qui fait du traitement de texte. Quel PC lui conseilles-tu ?" },
      depart:{ dan:"Pour Léo, je conseille le PC B. Il a 32 de mémoire vive et un gros processeur.",
        eva:"Pour Nour, je conseille le PC A, car elle écrit surtout des textes. Il a 8 Go de mémoire vive, c’est assez, et il coûte moins cher." },
      piste:"Il manque l’unité de la mémoire et le « parce que » : réponds « Pas encore » aux critères 2 et 3, avec un mot d’explication.",
      repare:"écris « 32 Go » et ajoute « parce que le montage vidéo demande beaucoup de mémoire »" } };
  let L, S, avance;
  const h = () => Date.now() + avance, non = t => { throw new Error(t); };
  const seule = q => { const r = S[q].r; return !!(r && r.etat === "attend" && h() - r.t >= 3 * MIN); };   // sans relecteur depuis trois minutes
  window.Serveur = {
    labo: () => L,
    etat(q){ const a = AUTRE[q], r = S[q].r, s = S[a].r;
      return { moi:NOM[q], sujet:L.sujet[q], texte:S[q].texte, fini:S[q].fini,
        recu: r && { etat:seule(q) ? "prof" : r.etat, tour:r.tour, par:r.par, avis:r.avis },
        arelire: S[q].fini && s && s.etat === "attend" && !seule(a) ? { de:NOM[a], tour:s.tour, texte:s.copie, avis:s.avis } : null }; },
    ecrit(q, texte){ S[q].texte = String(texte); },
    fini(q){ if(!S[q].texte.trim()) non("Ton travail est vide."); S[q].fini = true; S[q].r = { etat:"attend", t:h(), tour:1, avis:null, par:"", copie:S[q].texte }; suite(); },
    renvoie(q){ const r = S[q].r; if(!r || r.etat !== "relu") non("Rien à renvoyer."); if(r.copie === S[q].texte) non("Tu n’as rien changé : corrige d’abord ton travail."); r.etat = "attend"; r.t = h(); r.tour++; r.copie = S[q].texte; suite(); },
    relit(q, avis){ const r = S[AUTRE[q]].r; if(!S[q].fini) non("Finis d’abord ta propre étape.");
      if(!r || r.etat !== "attend" || seule(AUTRE[q])) non("Cette relecture n’est plus à faire. Merci quand même !");
      const neuf = L.criteres.map((c, i) => { if(r.avis && r.avis[i].ok) return r.avis[i]; const x = avis[i] || {}, note = String(x.note || "").trim();
        if(x.ok === true) return { ok:true, note:"" };
        if(x.ok !== false) non("Réponds à chaque critère.");
        if(!note) non("Pour chaque « Pas encore », écris ce qui ne va pas.");
        if(note.length > 160) non("Trop long : 160 caractères au plus.");
        if(/[<>{}]/.test(note)) non("Dis ce qui ne va pas avec tes mots, sans écrire le code : c’est " + NOM[AUTRE[q]] + " qui corrige.");
        return { ok:false, note }; });
      r.avis = neuf; r.par = NOM[q]; r.etat = neuf.every(x => x.ok) ? "valide" : "relu"; suite(); }
  };
  function piste(){
    for(const q of ["dan", "eva"]) if(seule(q)) return "Personne n’a relu le travail de " + NOM[q] + " en 3 minutes : il arrive sur ton tableau, en bas. En classe, il passe d’abord à un autre camarade du groupe. " + NOM[q] + ", lui, a continué.";
    if(!S.dan.fini) return "Chez Dan : clique sur « ✓ J’ai fini cette étape ». Son travail part à relire, et lui continue.";
    if(!S.eva.fini) return "Eva ne voit encore rien : on ne relit qu’après avoir fini sa propre étape. Chez Eva : « ✓ J’ai fini cette étape ». Ou « ⏩ Avancer de 3 minutes » pour voir ce qui arrive sans relecteur.";
    const d = S.dan.r, e = S.eva.r;
    if(d.etat === "attend") return d.tour === 1 ? "Chez Eva : relis le travail de Dan. " + L.piste : "Chez Eva : Dan a corrigé. Seuls les critères manqués sont à relire.";
    if(d.etat === "relu") return "Chez Dan : lis l’avis d’Eva, corrige toi-même (" + L.repare + "), puis « 🔁 J’ai corrigé, je renvoie ».";
    if(e.etat === "attend") return "Chez Dan : à lui de relire le travail d’Eva.";
    if(e.etat === "relu") return "Chez Eva : corrige, puis renvoie.";
    return "Les deux travaux sont validés, et ton tableau nomme les relecteurs. « ↺ Recommencer », ou essaie l’autre labo.";
  }
  function ligne(q){ const r = S[q].r, n = NOM[q], a = NOM[AUTRE[q]];
    return n + " : " + (!S[q].fini ? "travaille à l’étape" : seule(q) ? "📝 " + L.rendu + " sans relecteur depuis 3 min, à relire par toi ou à confier" : r.etat === "attend" ? "📤 " + L.rendu + " envoyé" + L.e + ", " + (r.tour > 1 ? "corrigé" + L.e + ", " : "") + "attend sa relecture"
      : r.etat === "relu" ? "🔎 relu par " + r.par + " · " + r.avis.filter(x => x.ok).length + " critères sur " + r.avis.length + " · corrige" : "✓ validé par " + r.par + (r.tour > 1 ? " après correction" : "")); }
  function suite(){
    $("suite").textContent = "👉 " + piste();
    $("mur").replaceChildren(...["🖥 Ton tableau, sans bouton de plus :", ligne("dan"), ligne("eva")].map(x => { const p = document.createElement("p"); p.textContent = x; return p; }));
    ["dan", "eva"].forEach(q => { const w = $(q).contentWindow; if(w && w.maj) w.maj(); });
  }
  function zero(nom){
    L = LABOS[nom || (L === LABOS.texte ? "texte" : "html")]; avance = 0;
    S = { dan:{ texte:L.depart.dan, fini:false, r:null }, eva:{ texte:L.depart.eva, fini:false, r:null } };
    $("l-html").setAttribute("aria-pressed", String(L === LABOS.html)); $("l-texte").setAttribute("aria-pressed", String(L === LABOS.texte));
    ["dan", "eva"].forEach(q => { $(q).src = "poste.html?v=relecture-20261223&poste=" + q + "&n=" + Date.now(); }); suite();
  }
  $("zero").addEventListener("click", () => zero()); $("l-html").addEventListener("click", () => zero("html")); $("l-texte").addEventListener("click", () => zero("texte"));
  $("plus3").addEventListener("click", () => { avance += 3 * MIN; suite(); });
  zero("html");
})();
