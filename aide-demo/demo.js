/* Démo de l'aide entre élèves (Vincent, 22/12/2026 : « je peux voir une démo ? »), sans classe ni serveur.
   Deux postes côte à côte avec le vrai module des cours (pas-a-pas/entraide.js) ; ici, un faux serveur qui suit les règles de
   Code.gs ▸ « Je demande de l'aide », réduites à une seule demande et deux élèves inventés. Une règle qui change là-bas se change ici. */
(() => {
  const NOM = { dan:"Dan", eva:"Eva" }, MIN = 60000, $ = id => document.getElementById(id);
  let d, avance, pause, merci, sonne, refus, n = 0;
  const h = () => pause || Date.now() + avance;
  const norme = t => String(t).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z]/g, "");
  const non = t => { throw new Error(t); };
  const enCours = () => d && !d.f;
  const debout = () => !!(enCours() && d.a && d.va && h() - d.va < 5 * MIN);
  const aidant = () => enCours() && d.a && h() - Math.max(d.at, d.ind.length ? d.ind.at(-1).t : 0, d.va ? d.va + 5 * MIN : 0, d.rv) < 3 * MIN ? d.a : "";
  const invitee = () => enCours() && d.o && !refus && h() - d.t < MIN;
  const libre = () => { if(pause) non("On travaille ensemble : l’aide reprend juste après."); };
  const vue = qui => ({ actif:true,
    moi: qui === "dan" && enCours() ? { i:d.i, b:3, m:d.m, prof:sonne, seul:Math.max(0, 3 * MIN - (h() - d.t)), depuis:h() - d.t, classe:h() - d.t >= 1.5 * MIN, invite:!!d.o && !d.a, aidant:aidant() ? "Eva" : "", viens:d.ve, va:debout(), indices:d.ind.map(x => ({ n:"Eva", x:x.x })) } : null,
    aide: qui === "eva" && d && (d.f === 1 && d.a && !d.vu && d.ind.length || aidant()) ? { i:d.i, p:"Dan", b:3, m:d.m, question:{ q:Serveur.question }, viens:d.ve, va:debout() ? 1 : d.va ? 2 : 0, trouve:d.f === 1, indices:d.ind.map(x => x.x) } : null });
  const F = {
    entraideGroupe: () => ({ mien:0, groupes:[["Dan", "Eva"]], places:4, reste:0, refus:"" }),
    entraideLire: () => {}, entraideCherche: () => {},
    entraideRefuser: () => { refus = true; },
    entraideDemander: (qui, bloc, m, question, offre) => { libre(); refus = false; d = { i:++n, m, o:offre === true, t:h(), a:"", at:0, ind:[], ve:false, va:0, rv:0, f:0 }; },
    entraideModifier: (qui, m) => { libre(); d.m = m; },
    entraideAnnuler: () => { if(enCours()) d.f = 2; },
    entraidePrendre: () => { libre(); if(!enCours()) non("Cette demande est terminée. Merci quand même !"); if(!aidant()){ d.ve = false; d.va = 0; } d.a = "eva"; d.at = h(); },
    entraideLaisser: () => { if(d.f) d.vu = 1; else { d.a = ""; d.ve = false; d.va = d.rv = 0; } },
    entraideIndice: (qui, i, x) => { libre(); if(!aidant()) non("Cette demande n’est plus à toi : reprends-la si elle est encore libre."); if(norme(x).includes("objet")) non("Explique sans donner le mot : enlève « objet »."); d.ind.push({ t:h(), x }); },
    entraideVenir: () => { libre(); if(!aidant()) non("Ton camarade n’est plus là. Sonne le professeur si tu es bloqué."); d.ve = true; d.rv = h(); },
    entraideAller: (qui, i, part) => { if(!part){ d.va = 0; d.ve = false; d.rv = h(); return; } libre(); if($("debout").checked) non("Deux camarades sont déjà debout : reste assis et écris-lui, ou réessaie dans un moment."); d.va = h(); }
  };
  window.Serveur = {
    question:"Quelle partie d’un mail dit de quoi il parle, tout en haut ?",
    noms:Object.keys(F),
    appel(qui, nom, a){ const r = F[nom](qui, ...a); montre(); return Object.assign({}, r, nom === "entraideGroupe" ? { actif:true, moi:NOM[qui], vue:vue(qui) } : vue(qui)); },
    annonce(qui){ montre(); const v = vue(qui), voit = qui === "eva" && enCours() && !pause && !aidant() && (!d.o || invitee());
      return { d:voit ? [Object.assign({ i:d.i, p:"Dan", b:3, m:d.m, g:true }, d.o ? { inv:2 } : {})] : [], moi:v.moi, aide:v.aide }; },
    juste: t => /^l?objet$/.test(norme(t)),
    trouve(){ if(enCours()){ d.f = 1; if(d.ind.length) merci = true; } sonne = false; montre(); },
    sonne(x){ sonne = x; montre(); }
  };
  const coup = () => { try { return JSON.parse(sessionStorage.getItem("coup:demo")) || {}; } catch(e){ return {}; } };
  function suite(){
    if(pause) return "Tu as repris la main : les fenêtres d’aide sont cachées, et celui qui était debout retourne à sa place. Clique encore sur « 👥 Étape ensemble » pour relancer l’autonomie.";
    if(d && d.f === 1) return merci ? "Dan a trouvé, et Eva est nommée à ton tableau, en bas de la page. « ↺ Recommencer » pour essayer autre chose." : "Dan a trouvé seul. « ↺ Recommencer » pour essayer autre chose.";
    if(!enCours()) return (coup().s || 0) >= 300 && !(coup().n) ? "Chez Dan : réponds « Oui, je veux bien » à la proposition." : "Dan travaille seul. Clique sur « ⏩ Avancer de 5 minutes » : le site verra qu’il n’avance plus. Ou sonne sa cloche 🔔.";
    if(debout()) return "Eva est debout, à côté de Dan. Chez Dan, réponds « objet ». Ou essaie « 👥 Étape ensemble » pour la rappeler à sa place.";
    if(aidant() && d.va) return "Les cinq minutes debout sont passées : chez Eva, clique sur « Je suis à ma place ».";
    if(aidant() && d.ve) return "Chez Eva : clique sur « 🚶 J’y vais ». Coche d’abord « Deux autres élèves sont déjà debout » pour voir le refus.";
    if(aidant() && d.ind.length) return "Chez Dan : le message est arrivé. S’il a compris, il répond « objet ». Sinon, « 🚶 Eva peut venir me voir ».";
    if(aidant()) return "Chez Eva : écris une explication. Essaie aussi d’y mettre le mot « objet » : le site refuse.";
    if(sonne) return "Personne n’a aidé : la cloche sonne chez toi, comme d’habitude.";
    if(d.o && !invitee()) return "Eva n’a pas pu : en classe, le site invite un autre camarade. Avance de 5 minutes pour voir la cloche sonner chez toi, ou recommence.";
    return d.o ? "Chez Eva : réponds « 🤝 Oui, j’aide » à l’invitation, ou « Pas maintenant »." : "Chez Eva : clique sur « 🤝 J’aide ».";
  }
  let dernier = "";
  function montre(){
    const a = aidant(), mur = ["🖥 Ton tableau, sur la ligne de Dan : " + (enCours() ? "🙋 demande à " + (h() - d.t >= 1.5 * MIN ? "la classe" : "son groupe") + " · bloc 3" + (a ? " · Eva aide" + (debout() ? " sur place 🚶" : "") : "") + (pause ? " · en pause" : "") : "rien à signaler") + (sonne ? " · 🔔 attend de l’aide" : "")]
      .concat(enCours() ? d.ind.map(x => "💡 Eva : « " + x.x + " »") : [], merci ? ["🤝 Ont aidé un camarade à trouver : Eva"] : []), t = suite(), cle = JSON.stringify([mur, t]);
    if(cle === dernier) return; dernier = cle;
    $("suite").textContent = "👉 " + t; $("mur").replaceChildren(...mur.map(x => { const p = document.createElement("p"); p.textContent = x; return p; }));
  }
  function zero(){
    d = null; avance = pause = 0; merci = sonne = refus = false; $("debout").checked = false; $("ensemble").setAttribute("aria-pressed", "false");
    try { sessionStorage.removeItem("coup:demo"); } catch(e){}
    ["dan", "eva"].forEach(q => { $(q).src = "poste.html?v=debout-20261222&poste=" + q; }); montre();
  }
  $("zero").addEventListener("click", zero);
  $("plus5").addEventListener("click", () => { if(pause) return; avance += 5 * MIN;
    if(!enCours()) try { const c = coup(); if(c.b){ c.s += 300; sessionStorage.setItem("coup:demo", JSON.stringify(c)); } } catch(e){} montre(); });
  $("ensemble").addEventListener("click", () => {
    if(pause){ const duree = Date.now() + avance - pause; avance -= duree; pause = 0; } else { pause = h(); if(enCours()) d.va = 0; }   // l'horloge de l'aide s'arrête
    $("ensemble").setAttribute("aria-pressed", String(!!pause)); ["dan", "eva"].forEach(q => $(q).contentDocument.body.classList.toggle("en-sequence", !!pause)); montre(); });
  zero();
})();
