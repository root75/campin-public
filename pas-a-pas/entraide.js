/* « Je demande de l'aide » : le groupe d'abord, puis la classe (Vincent, 15/12 et 21/12/2026).
   Chargé par blocs.js seulement si le preuves.json du cours porte « "entraide": true », en suivi, jamais en évaluation.
   - Mon groupe : choisi en deux minutes à l'ouverture de la séquence (3 ou 4 élèves) ; ensuite, le site range les autres.
   - La cloche est la seule entrée, à n'importe quelle étape : un clic demande « Qu'est-ce qui ne va pas ? », et la phrase
     part au groupe, puis à la classe. Sans aidant après trois minutes, la fiche sonne le professeur avec cette phrase.
   - Un camarade qui a réussi l'étape prend la demande et explique par écrit. Si la demande est faite devant la question
     de preuve, il la voit et doit expliquer SANS DONNER LE MOT (le serveur refuse l'indice qui contient la réponse).
   Les demandes arrivent avec moment() (sequence-eleve.js ▸ Entraide.recoit) : aucun appel de plus tant que rien ne se
   passe. Une relecture toutes les 8 s seulement pour celui qui attend et celui qui aide.
   Celui qui n'avance plus reçoit « Tu veux un coup de main ? » ; s'il dit oui, un camarade qui a fini est invité à l'aider.
   D'abord par écrit, chacun à sa place. Si le message n'a pas suffi, « 🚶 Viens me voir » : l'aidant se lève s'il le veut, deux
   élèves debout à la fois, et une étape ensemble les rappelle à leur place (Vincent, 22/12/2026).
   Le serveur décide de tout (Code.gs, « Je demande de l'aide ») ; rien n'est gardé sur le poste. Tout s'écrit en textContent. */
(() => {
  if(window.Entraide) return;
  const el = (tag, cls, t) => { const n = document.createElement(tag); if(cls) n.className = cls; if(t != null) n.textContent = t; return n; };
  const bouton = (t, cls, f) => { const b = el("button", "btn " + cls, t); b.type = "button"; b.addEventListener("click", () => f(b)); return b; };
  const propre = e => String(e && e.message || e || "Le suivi ne répond pas : réessaie dans un instant.").replace(/^(Exception|Error|ScriptError): /, "");
  const RELIT = 8000, CHOIX = 15000, LONG = 160;
  let o = null, actif = false, groupe = null, moi = null, aide = null, mot = null, demandes = [], ignores = {}, ouvert = false, panneau, phrase = "", ditMoi = "", correction = null, vus = 0, dock, minuterie = 0, finChoix = 0, brouillon = "", dit = "", ditAller = "", reduit = {}, monte = {};
  /* Une étape ensemble est ouverte au tableau : l'aide attend. Rien n'est effacé ; la cloche sonne le professeur. */
  const pause = () => document.body.classList.contains("en-sequence");
  /* « Tu veux un coup de main ? » (Vincent, 22/12/2026) : proposé, jamais imposé, à celui qui dépasse le temps prévu du
     bloc (B.min, cinq minutes au moins). « Je cherche encore » : redemandé une seule fois, cinq minutes plus tard. */
  const COUP = 5 * 60, TIC = 10000;
  let offre = null, tic = 0;
  const cles = {};   // ce que chaque partie affiche : on ne redessine pas ce que l'élève est en train de lire ou d'écrire

  function style(){
    const s = el("style");
    s.textContent = `.ent-dock{position:fixed;left:max(12px,env(safe-area-inset-left,0px));bottom:12px;z-index:18;display:grid;gap:8px;/* la marge à gauche du bloc (800 px), pour ne pas couvrir le travail */width:min(clamp(16rem,calc(50vw - 424px),23rem),calc(100vw - 24px));justify-items:start}
body.en-sequence .ent-dock{display:none}
.ent-carte{width:100%;box-sizing:border-box;max-height:calc(100vh - 90px);overflow:auto;background:var(--carte,#fff);color:var(--encre,#1f2a33);border:3px solid var(--encre-bouton,#1d5a73);border-radius:14px;padding:12px 14px;box-shadow:0 6px 20px #0003;display:grid;gap:8px}
.ent-carte p{margin:0}.ent-titre{font-weight:800}
.ent-tete{display:flex;gap:8px;align-items:start;justify-content:space-between}.ent-reduire{padding:2px 10px;font-size:.85rem;white-space:nowrap}.ent-rouvre{background:var(--carte,#fff);box-shadow:0 3px 10px #0003}
.ent-pied{display:flex;flex-wrap:wrap;gap:8px}
.ent-pastille{margin:4px 0 0}.ent-pastille:empty{display:none}
body:has(.ent-dock .ent-carte){padding-bottom:22rem}
.ent-groupes,.ent-forme{display:grid;gap:6px}
.ent-groupes button{font:inherit;text-align:left;padding:7px 10px;border-radius:10px;border:2px solid var(--trait,#d5dce2);background:var(--papier,#f3f5f7);color:inherit;cursor:pointer}
.ent-groupes button[aria-pressed=true]{border-color:var(--encre-bouton,#1d5a73);font-weight:700}
.ent-groupes button:disabled:not([aria-pressed=true]){opacity:.55;cursor:default}
.ent-question{padding:8px 10px;border-radius:10px;background:var(--papier,#f3f5f7);font-weight:700;overflow-wrap:anywhere;white-space:pre-line}
.ent-carte textarea{font:inherit;width:100%;box-sizing:border-box;padding:8px;border-radius:10px;border:2px solid var(--doux,#5b6873);background:var(--carte,#fff);color:inherit}
.ent-refus{font-weight:700;color:var(--rouge,#b23a2e)}
.ent-panneau{width:min(22rem,calc(100vw - 24px));text-align:left;font-size:1rem}.ent-panneau[hidden]{display:none}
#aide.ent-ouvert #aide-texte,#aide.ent-ouvert .cloche-mot form,#aide.ent-ouvert .cloche-mot .cloche-note{display:none!important}
#aide.ent-attend #aide-btn{background:var(--soleil,#f6c945)}
.ent-indice{padding:8px 12px;border-left:5px solid var(--encre-bouton,#1d5a73);border-radius:8px;background:var(--papier,#f3f5f7);overflow-wrap:anywhere}
.ent-viens{font-weight:700}.ent-regles{margin:0;padding-left:1.2rem;display:grid;gap:4px}
@media print{.ent-dock,.ent-panneau{display:none}}`;
    document.head.append(s);
  }

  /* ----- Le serveur ----- */
  function prend(r){
    if(!r) return;
    if(r.actif === false){ actif = false; moi = aide = null; demandes = []; dessine(); return; }
    const avant = aide && aide.i, vAvant = aide && aide.viens;
    const dAvant = moi && moi.i;
    moi = r.moi || null; aide = r.aide || null;
    if(!moi || moi.i !== dAvant) correction = null;
    if(moi){ phrase = ""; const n = moi.indices.length; if(moi.i === dAvant && n > vus) ouvert = true; vus = n; }   // un indice arrive : il s'ouvre
    else if(dAvant) ouvert = false;
    // Personne n'a pris la demande : la cloche sonne chez le professeur, une seule fois.
    if(!pause() && moi && !moi.prof && !moi.aidant && !moi.indices.length && moi.seul <= 0) appelleProf();
    if(aide && ((aide.viens && !vAvant) || aide.va)) reduit.aide = false;   // on le demande : la fenêtre se rouvre
    if((aide && aide.i) !== avant){ brouillon = ""; dit = ditAller = ""; reduit.aide = false; }
    dessine(); rythme();
  }
  /* Une action de l'élève : le bouton se bloque, le refus du serveur s'affiche tel quel. */
  function agis(b, nom, ...args){
    if(b) b.disabled = true;
    return o.appel(nom, o.cours, ...args).then(r => { dit = ""; prend(r); return true; }, e => { if(b) b.disabled = false; dit = propre(e); dessine(); return false; });
  }
  function appelleProf(){
    if(!moi || monte[moi.i] || o.profSait()) return;
    monte[moi.i] = true; moi.prof = true; o.sonne(moi.b, moi.m);
  }
  function rythme(){
    const veille = actif && !pause() && (moi || (aide && !aide.trouve));
    if(veille && !minuterie) minuterie = setInterval(() => { if(!document.hidden) o.appel("entraideLire", o.cours).then(prend, () => {}); }, RELIT);
    if(!veille && minuterie){ clearInterval(minuterie); minuterie = 0; }
  }

  /* « Réduire » (Vincent, 21/12/2026) : la fenêtre s'abaisse en un petit bouton, ce qui est écrit reste. */
  const titre = (nom, t) => { const l = el("div", "ent-tete"), b = bouton("▾ Réduire", "vide ent-reduire", () => { reduit[nom] = true; dessine(); dock.querySelector(".ent-" + nom + " .ent-rouvre").focus(); }); l.append(el("p", "ent-titre", t), b); return l; };
  const rouvre = (nom, t) => { const b = bouton(t + " ▴", "vide ent-rouvre", () => { reduit[nom] = false; dessine(); const x = dock.querySelector(".ent-" + nom + " :is(textarea,.ent-reduire)"); if(x) x.focus(); }); b.setAttribute("aria-expanded", "false"); return b; };

  /* ----- Mon groupe ----- */
  const maPhrase = () => moi ? "🙋 Ma demande : « " + moi.m + " »" : "";
  function recoitGroupe(r){
    if(!r || !r.actif) return;
    actif = true; groupe = r; finChoix = Date.now() + r.reste;
    prend({ moi: r.vue && r.vue.moi, aide: r.vue && r.vue.aide });
  }
  const lisGroupe = choix => (choix === undefined ? o.appel("entraideGroupe", o.cours) : o.appel("entraideGroupe", o.cours, choix)).then(recoitGroupe);
  function suitChoix(){
    // Pendant les deux minutes : la liste se complète toutes les 15 s ; à la fin, une dernière lecture range l'élève resté seul.
    if(!groupe || groupe.reste <= 0) return;
    setTimeout(() => { if(document.hidden && Date.now() < finChoix) return suitChoix(); lisGroupe().then(suitChoix, suitChoix); }, Math.min(CHOIX, Math.max(500, finChoix - Date.now() + 500)));
  }
  function carteGroupe(){
    if(!groupe) return null;
    if(groupe.reste <= 0 || Date.now() >= finChoix){
      const autres = groupe.mien >= 0 ? groupe.groupes[groupe.mien].filter(p => p !== groupe.moi) : [];
      mot.textContent = [autres.length ? "👥 Mon groupe : " + autres.join(", ") + " et moi" : "", maPhrase()].filter(Boolean).join(" · ");
      return null;
    }
    mot.textContent = "";
    if(reduit.groupe) return rouvre("groupe", groupe.mien >= 0 ? "👥 Groupe " + (groupe.mien + 1) : "👥 Choisis ton groupe");
    const c = el("section", "ent-carte"), l = el("div", "ent-groupes");
    c.setAttribute("aria-label", "Mon groupe");
    c.append(titre("groupe", groupe.mien >= 0 ? "👥 Tu es dans le groupe " + (groupe.mien + 1) : "👥 Choisis ton groupe"),
      el("p", "note", "Deux minutes pour choisir. On s’aide d’abord par écrit, chacun à sa place."));
    if(moi) c.append(el("p", "ent-indice", maPhrase()), el("p", "note", quiVoit()));
    groupe.groupes.forEach((g, k) => {
      const b = el("button", null, "Groupe " + (k + 1) + " · " + (g.length ? g.join(", ") : "vide")); b.type = "button";
      b.setAttribute("aria-pressed", String(k === groupe.mien)); b.disabled = k === groupe.mien || g.length >= groupe.places;
      b.addEventListener("click", () => { l.querySelectorAll("button").forEach(x => { x.disabled = true; }); lisGroupe(k).catch(e => { groupe.refus = propre(e); cles.groupe = ""; dessine(); }); });
      l.append(b);
    });
    c.append(l); if(groupe.refus) c.append(el("p", "ent-refus", groupe.refus));
    return c;
  }

  /* ----- Celui qui n'avance plus ----- */
  const peutOffrir = () => { try { return typeof google.script.run.entraideRefuser === "function"; } catch(e){ return false; } };
  function compte(){
    const avant = tic; tic = Date.now(); if(!avant || !actif || !peutOffrir()) return;
    const l = o.ou(), cle = "coup:" + o.cours; if(!l || !o.cherche()){ offre = null; dessine(); return; }
    let c = null; try { c = JSON.parse(sessionStorage.getItem(cle)); } catch(e){}
    if(!c || c.b !== l.bloc){ c = { b:l.bloc, s:0, n:0 }; offre = null; }
    // Une étape ensemble, une demande en cours ou un camarade à aider : le temps ne compte pas. Un poste en veille non plus.
    if(!pause() && !moi && !aide && !o.profSait() && !offre) c.s += Math.min(70, (tic - avant) / 1000);
    if(!offre && !moi && !aide && !pause() && !o.profSait() && c.n < 2 && c.s >= Math.max(COUP, o.minutes(l.bloc) * 60) + c.n * COUP) offre = { b:l.bloc, s:c.s, n:c.n };
    try { sessionStorage.setItem(cle, JSON.stringify(c)); } catch(e){}
    dessine();
  }
  function reponduOffre(){
    const cle = "coup:" + o.cours; try { const c = JSON.parse(sessionStorage.getItem(cle)); c.n++; sessionStorage.setItem(cle, JSON.stringify(c)); } catch(e){}
    offre = null;
  }
  function carteOffre(){
    const c = el("section", "ent-carte"), pied = el("div", "ent-pied"), refus = el("p", "ent-refus", offre.refus || ""); c.setAttribute("role", "status");
    refus.hidden = !offre.refus;
    c.append(el("p", "ent-titre", "🤝 Tu veux un coup de main ?"), el("p", "note", "Un camarade peut t’expliquer par écrit. Tu continues à chercher en attendant."), refus);
    pied.append(bouton("Oui, je veux bien", "plein", b => { const l = o.ou(); if(!l) return; b.disabled = true;
        o.appel("entraideDemander", o.cours, l.bloc, "Je n’avance plus à cette étape.", l.question, true).then(r => { reponduOffre(); vus = 0; prend(r); if(moi){ ouvert = true; dessine(); } }, e => { if(offre) offre.refus = propre(e); cles["ent-aide"] = ""; dessine(); }); }),
      bouton("Je cherche encore", "vide", () => { o.appel("entraideCherche", o.cours, offre.b, offre.s).catch(() => {}); reponduOffre(); dessine(); }));
    c.append(pied); return c;
  }

  /* ----- Celui qui aide ----- */
  function carteAide(){
    if(!aide){
      const d = demandes.find(x => !ignores[x.i] && o.atteint() >= x.b); if(moi) return null; if(!d) return offre ? carteOffre() : null;
      const c = el("section", "ent-carte"); c.setAttribute("role", "status");
      if(d.inv){
        c.append(el("p", "ent-titre", (d.inv === 2 ? "🎉 Tu as fini, bravo ! " : "") + "Tu peux aider " + d.p + " au bloc\u00a0" + d.b + "\u00a0?"), el("p", "note", o.titre(d.b) + ". Tu l’as déjà réussi : explique-lui par écrit, de ta place."));
        const pied = el("div", "ent-pied");
        pied.append(bouton("🤝 Oui, j’aide", "plein", b => agis(b, "entraidePrendre", d.i).then(ok => { if(!ok){ ignores[d.i] = true; dessine(); } })),
          bouton("Pas maintenant", "vide", () => { ignores[d.i] = true; dessine(); o.appel("entraideRefuser", o.cours, d.i).catch(() => {}); }));
        c.append(pied); return c;
      }
      c.append(el("p", "ent-titre", "🙋 " + d.p + (d.g ? ", de ton groupe," : "") + " demande de l’aide"), el("p", "note", "Bloc " + d.b + " · " + o.titre(d.b)), el("p", "ent-question", "« " + d.m + " »"));
      const pied = el("div", "ent-pied");
      pied.append(bouton("🤝 J’aide", "plein", b => agis(b, "entraidePrendre", d.i).then(ok => { if(!ok){ ignores[d.i] = true; cles.aide = ""; dessine(); } })),
        bouton("Pas maintenant", "vide", () => { ignores[d.i] = true; dessine(); }));
      c.append(pied); return c;
    }
    const c = el("section", "ent-carte"), Q = aide.question || {}; c.setAttribute("aria-label", "J’aide un camarade");
    if(aide.trouve){
      c.setAttribute("role", "status");
      c.append(el("p", "ent-titre", "🎉 " + aide.p + " a trouvé grâce à toi !"), bouton("Je reprends mon travail", "plein", b => agis(b, "entraideLaisser", aide.i)));
      return c;
    }
    if(reduit.aide) return rouvre("aide", "🤝 Tu aides " + aide.p);
    if(aide.va) return surPlace(c, Q);
    c.append(titre("aide", "🤝 Tu aides " + aide.p + " · bloc " + aide.b), el("p", "note", o.titre(aide.b)), el("p", null, aide.p + " : « " + aide.m + " »"));
    if(Q.q) c.append(el("p", "ent-question", Q.q));
    if(Q.texte) c.append(el("p", "note", Q.texte));
    if(Q.c){ const u = el("ul"); Q.c.forEach(x => u.append(el("li", null, x))); c.append(u); }
    aide.indices.forEach(x => c.append(el("p", "ent-indice", "💡 " + x)));
    if(aide.viens) c.append(el("p", "ent-viens", "🚶 " + aide.p + " n’y arrive pas encore et veut bien que tu viennes."),
      bouton("🚶 J’y vais", "plein", b => bouge(b, true)), refusAller(), el("p", "note", "Tu préfères rester assis ? Écris-lui un autre message."));
    const f = el("form", "ent-forme"), t = el("textarea"), go = el("button", "btn " + (aide.viens ? "vide" : "plein"), aide.indices.length ? "Envoyer un autre message" : "Envoyer mon aide"), id = "ent-indice-" + aide.i, lab = el("label", null, Q.q ? "Explique sans donner le mot :" : "Explique-lui comment faire :");
    lab.htmlFor = t.id = id; t.rows = 3; t.maxLength = 160; t.value = brouillon; t.placeholder = "Où regarder ? Sur quoi cliquer ?"; if(Q.q) t.placeholder = "À quoi ça sert ? Où regarder ?";
    t.addEventListener("input", () => { brouillon = t.value; });
    go.type = "submit";
    f.addEventListener("submit", e => { e.preventDefault(); const x = t.value.trim(); if(!x || go.disabled) return; go.disabled = true;
      o.appel("entraideIndice", o.cours, aide.i, x).then(r => { brouillon = ""; dit = ""; cles.aide = ""; prend(r); }, err => { dit = propre(err); go.disabled = false; refus.textContent = dit; refus.hidden = false; t.focus(); }); });
    const refus = el("p", "ent-refus", dit); refus.hidden = !dit; refus.setAttribute("role", "alert");
    f.append(lab, t, refus, go); c.append(f, bouton("Je passe la main", "vide", b => agis(b, "entraideLaisser", aide.i)));
    return c;
  }

  /* Aller le voir : l'aidant est debout, sa fiche lui dit comment aider et quand revenir. */
  const saitVenir = () => { try { return typeof google.script.run.entraideVenir === "function"; } catch(e){ return false; } };
  const bouge = (b, part) => agis(b, "entraideAller", aide.i, part).then(() => { ditAller = dit; dit = ""; cles["ent-aide"] = ""; dessine(); });
  const refusAller = () => { const x = el("p", "ent-refus", ditAller); x.hidden = !ditAller; x.setAttribute("role", "alert"); return x; };
  function surPlace(c, Q){
    const fini = aide.va === 2;
    c.append(el("p", "ent-titre", fini ? "🪑 Reviens à ta place" : "🚶 Va voir " + aide.p + " · bloc " + aide.b));
    if(fini) c.append(el("p", null, "Les cinq minutes sont passées. Tu peux encore lui écrire d’ici."));
    else { const u = el("ul", "ent-regles"); ["Parle à voix basse.", "Ne touche ni sa souris ni son clavier : c’est " + aide.p + " qui fait.", Q.q ? "Explique sans donner le mot." : "Montre où regarder.", "Puis reviens à ta place : cinq minutes au plus."].forEach(x => u.append(el("li", null, x))); c.append(u); }
    c.append(refusAller(), bouton("🪑 Je suis à ma place", "plein", b => bouge(b, false)));
    return c;
  }

  /* ----- Celui qui demande : sous la cloche ----- */
  const avecGroupe = () => !!groupe && groupe.mien >= 0 && groupe.groupes[groupe.mien].length > 1;
  function formulaire(c){
    const f = el("form", "ent-forme"), t = el("textarea"), go = el("button", "btn plein", avecGroupe() ? "🙋 Demander à mon groupe" : "🙋 Demander à la classe"), lab = el("label", "ent-titre", "🔔 Qu’est-ce qui ne va pas ?"), l = o.ou();
    lab.htmlFor = t.id = "ent-phrase"; t.rows = 2; t.maxLength = LONG; t.value = phrase; t.placeholder = "Je ne trouve pas…"; go.type = "submit";
    t.addEventListener("input", () => { phrase = t.value; });
    f.append(lab, t); if(l && l.question) f.append(el("p", "note", "Celui qui t’aide verra aussi ta question."));
    if(ditMoi){ const x = el("p", "ent-refus", ditMoi); x.setAttribute("role", "alert"); f.append(x); }
    f.append(go);
    const envoie = (nom, b, suite) => { const x = t.value.trim(), ici = o.ou(); if(!ici) return; if(!x){ t.focus(); return; } b.disabled = true; suite(x, ici); };
    f.addEventListener("submit", e => { e.preventDefault(); envoie("", go, (x, ici) => o.appel("entraideDemander", o.cours, ici.bloc, x, ici.question).then(r => { ditMoi = ""; vus = 0; prend(r); }, err => { ditMoi = propre(err); panneau._cle = ""; dessine(); })); });
    c.append(f);
    // Le suivi a refusé ou n'a pas répondu : l'élève garde un chemin vers le professeur.
    if(ditMoi) c.append(bouton("🔔 J’appelle le professeur", "vide", b => envoie("", b, (x, ici) => { ditMoi = ""; ouvert = false; phrase = ""; dessine(); o.sonne(ici.bloc, x); })));
    c.append(bouton("Fermer", "vide", () => { ouvert = false; ditMoi = ""; dessine(); }));
  }
  const quiVoit = () => moi.invite ? "On cherche un camarade pour t’aider." : moi.classe ? "La classe voit ta demande." : "Ton groupe voit ta demande.";
  const saitModifier = () => { try { return typeof google.script.run.entraideModifier === "function"; } catch(e){ return false; } };
  /* Corriger sa phrase (Vincent, 22/12/2026) : la demande garde sa place et son aidant. */
  function corrige(c){
    const f = el("form", "ent-forme"), t = el("textarea"), go = el("button", "btn plein", "Enregistrer"), lab = el("label", "ent-titre", "✏️ Je modifie ma demande"), pied = el("div", "ent-pied");
    lab.htmlFor = t.id = "ent-correction"; t.rows = 2; t.maxLength = LONG; t.value = correction; go.type = "submit";
    t.addEventListener("input", () => { correction = t.value; });
    f.append(lab, t); if(ditMoi){ const x = el("p", "ent-refus", ditMoi); x.setAttribute("role", "alert"); f.append(x); }
    pied.append(go, bouton("Annuler", "vide", () => { correction = null; ditMoi = ""; dessine(); }));
    f.append(pied);
    f.addEventListener("submit", e => { e.preventDefault(); const x = t.value.trim(); if(go.disabled) return; if(!x){ t.focus(); return; } go.disabled = true;
      o.appel("entraideModifier", o.cours, x).then(r => { correction = null; ditMoi = ""; prend(r); }, err => { ditMoi = propre(err); panneau._cle = ""; dessine(); }); });
    c.append(f);
  }
  function maDemande(c){
    const l = el("div", "ent-tete"), prof = moi.prof || o.profSait();
    l.append(el("p", "ent-titre", "🙋 Ma demande · bloc " + moi.b), bouton("▴ Réduire", "vide ent-reduire", () => { ouvert = false; dessine(); }));
    c.append(l); if(correction !== null) corrige(c); else c.append(el("p", null, "« " + moi.m + " »"));
    moi.indices.forEach(x => c.append(el("p", "ent-indice", "💡 " + x.n + " : « " + x.x + " »")));
    c.append(el("p", "note", moi.va ? "🚶 " + moi.aidant + " vient te voir. Tu gardes la souris : " + moi.aidant + " explique, toi tu fais." : moi.viens && moi.aidant ? "🚶 " + moi.aidant + " est au courant. Reste à ta place et continue d’essayer." : moi.indices.length ? "À toi d’essayer." : moi.aidant ? "🤝 " + moi.aidant + " va t’aider : son message arrive ici."
      : prof ? "🔔 Le professeur est prévenu. Continue ce que tu peux." : quiVoit() + " Tu peux continuer à chercher."));
    if(prof && (moi.indices.length || moi.aidant)) c.append(el("p", "note", "🔔 Le professeur est prévenu aussi."));
    if(correction !== null) return;   // un seul geste à la fois
    if(ditMoi) c.append(el("p", "ent-refus", ditMoi));
    const pied = el("div", "ent-pied");
    pied.append(bouton("✓ C’est bon, merci", "plein", b => { b.disabled = true; o.eteint(); o.appel("entraideAnnuler", o.cours).then(r => { ditMoi = ""; prend(r); }, e => { ditMoi = propre(e); panneau._cle = ""; dessine(); }); }));
    if(saitModifier()) pied.append(bouton("✏️ Modifier", "vide", () => { correction = moi.m; ditMoi = ""; dessine(); const t = panneau.querySelector("textarea"); t.focus(); t.setSelectionRange(t.value.length, t.value.length); }));
    if(saitVenir() && moi.aidant && !moi.viens && moi.indices.some(x => x.n === moi.aidant)) pied.append(bouton("🚶 " + moi.aidant + " peut venir me voir", "vide", b => { b.disabled = true; o.appel("entraideVenir", o.cours).then(r => { ditMoi = ""; prend(r); }, e => { ditMoi = propre(e); panneau._cle = ""; dessine(); }); }));
    if(!prof && moi.indices.length) pied.append(bouton("🔔 Ça ne suffit pas : le professeur", "vide", () => { appelleProf(); dessine(); }));
    c.append(pied);
  }
  /* Redessiner pendant que l'élève écrit : le curseur reste où il est. */
  function gardeFocus(zone, fait){
    const a = document.activeElement, id = a && a.tagName === "TEXTAREA" && zone.contains(a) ? a.id : "", p = id ? [a.selectionStart, a.selectionEnd] : null;
    fait(); const n = id && document.getElementById(id); if(n){ n.focus(); n.setSelectionRange(p[0], p[1]); }
  }
  function dessinePanneau(){
    const ancre = panneau.parentNode, ouvre = ouvert && !pause();
    if(ouvert && !ouvre){ ancre.classList.remove("ent-ouvert", "ent-attend"); panneau.hidden = true; panneau._cle = ""; return; }   // il se rouvrira tel quel
    ancre.classList.toggle("ent-ouvert", ouvert); ancre.classList.toggle("ent-attend", !!moi && !pause());
    const l = moi ? null : ouvert && o.ou();
    if(!actif || (!moi && !l)) ouvert = false;
    const cle = JSON.stringify([ouvert, moi && [moi.i, moi.m, correction !== null, moi.classe, moi.invite, moi.aidant, moi.viens, moi.va, moi.indices, moi.prof, o.profSait()], l && [l.bloc, l.question, avecGroupe()], ditMoi]);
    if(panneau._cle === cle) return; panneau._cle = cle;
    gardeFocus(panneau, () => { panneau.hidden = !ouvert; panneau.replaceChildren(); if(!ouvert) return; if(moi) maDemande(panneau); else formulaire(panneau); });
  }

  function dessine(){
    if(!dock) return;
    const place = (nom, cle, fait) => { if(cles[nom] === cle) return; cles[nom] = cle; const z = dock.querySelector("." + nom), n = actif ? fait() : null; gardeFocus(z, () => { z.replaceChildren(...(n ? [n] : [])); z.hidden = !n; }); };
    const d = demandes.find(x => !ignores[x.i] && o.atteint() >= x.b);
    place("ent-aide", JSON.stringify([actif, aide && [aide.i, aide.m, aide.trouve, aide.viens, aide.va, aide.indices.length], !!reduit.aide, !aide && !moi && (d || offre)]), carteAide);
    if(!actif) mot.textContent = "";
    place("ent-groupe", JSON.stringify([actif, groupe && [groupe.mien, groupe.groupes, groupe.refus, groupe.reste > 0 && Date.now() < finChoix], !!reduit.groupe, !!aide, moi && [moi.m, moi.classe, moi.invite]]), () => aide ? null : carteGroupe());
    dessinePanneau();
  }

  window.Entraide = {
    demarre(options){
      o = options; style(); dock = el("div", "ent-dock");
      const a = el("div", "ent-aide"), g = el("div", "ent-groupe"); a.style.width = g.style.width = "100%"; dock.append(a, g); document.body.append(dock);
      panneau = el("section", "ent-carte ent-panneau"); panneau.setAttribute("aria-label", "Je demande de l’aide"); panneau.hidden = true; document.getElementById("aide").append(panneau);
      // « Mon groupe » se lit sous « Connecté : … », jamais par-dessus le travail.
      mot = el("p", "note ent-pastille"); if(options.sous) options.sous.after(mot); else dock.append(mot);
      lisGroupe().then(suitChoix, () => {});
      let avant = pause(); tic = Date.now(); setInterval(compte, TIC);
      new MutationObserver(() => { const p = pause(); if(p === avant) return; avant = p; if(!actif) return; dessine(); rythme(); if(!p && (moi || aide)) o.appel("entraideLire", o.cours).then(prend, () => {}); }).observe(document.body, { attributes:true, attributeFilter:["class"] });
    },
    /* Les demandes que ce poste peut voir (moment()) : « d » seulement, le reste vient des appels de la page. */
    recoit(ent){ if(!actif) return; demandes = ent && ent.d || []; if(ent && (ent.moi && !moi || ent.aide && !aide)) o.appel("entraideLire", o.cours).then(prend, () => {}); dessine(); },
    ouverte: () => actif,
    demande: () => !!moi && !pause(),
    /* Un clic sur la cloche. false : la cloche ordinaire du professeur prend le relais (pas de séance, déjà allumée…). */
    cloche(){
      if(!actif || pause() || (!moi && (o.profSait() || !o.ou()))) return false;
      ouvert = !ouvert; dessine(); const t = ouvert && panneau.querySelector("textarea"); if(t) t.focus(); return true;
    },
    /* Le professeur a éteint la cloche : il est passé, la demande au groupe s'arrête aussi. */
    profPasse(){ if(moi) o.appel("entraideAnnuler", o.cours).then(prend, () => {}); },
    reussi(bloc){ offre = null; if(moi && moi.b <= bloc) moi = null; if(!moi) ouvert = false; ditMoi = ""; phrase = ""; if(o){ dessine(); rythme(); } }
  };
})();
