/* « Je demande de l'aide » : le groupe d'abord, puis la classe (Vincent, 15/12 et 21/12/2026).
   Chargé par blocs.js seulement si le preuves.json du cours porte « "entraide": true », en suivi, jamais en évaluation.
   - Mon groupe : choisi en deux minutes à l'ouverture de la séquence (3 ou 4 élèves) ; ensuite, le site range les autres.
   - Après une première réponse fausse, « 🙋 Je demande de l'aide à mon groupe » apparaît sous la correction.
   - Un camarade qui a réussi l'étape prend la demande et écrit un indice SANS DONNER LE MOT (le serveur refuse l'indice
     qui contient la réponse). Celui qui demande répond lui-même.
   Les demandes arrivent avec moment() (sequence-eleve.js ▸ Entraide.recoit) : aucun appel de plus tant que rien ne se
   passe. Une relecture toutes les 8 s seulement pour celui qui attend et celui qui aide.
   Le serveur décide de tout (Code.gs, « Je demande de l'aide ») ; rien n'est gardé sur le poste. Tout s'écrit en textContent. */
(() => {
  if(window.Entraide) return;
  const el = (tag, cls, t) => { const n = document.createElement(tag); if(cls) n.className = cls; if(t != null) n.textContent = t; return n; };
  const bouton = (t, cls, f) => { const b = el("button", "btn " + cls, t); b.type = "button"; b.addEventListener("click", () => f(b)); return b; };
  const propre = e => String(e && e.message || e || "Le suivi ne répond pas : réessaie dans un instant.").replace(/^(Exception|Error|ScriptError): /, "");
  const RELIT = 8000, CHOIX = 15000, PERSONNE = 240000;
  let o = null, actif = false, groupe = null, moi = null, aide = null, mot = null, demandes = [], ignores = {}, zone = null, zoneBloc = 0, dock, minuterie = 0, finChoix = 0, brouillon = "", dit = "", reduit = {};
  const cles = {};   // ce que chaque partie affiche : on ne redessine pas ce que l'élève est en train de lire ou d'écrire

  function style(){
    const s = el("style");
    s.textContent = `.ent-dock{position:fixed;left:max(12px,env(safe-area-inset-left,0px));bottom:12px;z-index:18;display:grid;gap:8px;width:min(23rem,calc(100vw - 24px));justify-items:start}
body.en-sequence .ent-dock{display:none}
.ent-carte{width:100%;box-sizing:border-box;max-height:calc(100vh - 90px);overflow:auto;background:var(--carte,#fff);color:var(--encre,#1f2a33);border:3px solid var(--encre-bouton,#1d5a73);border-radius:14px;padding:12px 14px;box-shadow:0 6px 20px #0003;display:grid;gap:8px}
.ent-carte p,.ent-zone p{margin:0}.ent-titre{font-weight:800}
.ent-tete{display:flex;gap:8px;align-items:start;justify-content:space-between}.ent-reduire{padding:2px 10px;font-size:.85rem;white-space:nowrap}.ent-rouvre{background:var(--carte,#fff);box-shadow:0 3px 10px #0003}
.ent-pied{display:flex;flex-wrap:wrap;gap:8px}
.ent-pastille{margin:4px 0 0}.ent-pastille:empty{display:none}
body:has(.ent-carte){padding-bottom:22rem}
.ent-groupes,.ent-forme{display:grid;gap:6px}
.ent-groupes button{font:inherit;text-align:left;padding:7px 10px;border-radius:10px;border:2px solid var(--trait,#d5dce2);background:var(--papier,#f3f5f7);color:inherit;cursor:pointer}
.ent-groupes button[aria-pressed=true]{border-color:var(--encre-bouton,#1d5a73);font-weight:700}
.ent-groupes button:disabled:not([aria-pressed=true]){opacity:.55;cursor:default}
.ent-question{padding:8px 10px;border-radius:10px;background:var(--papier,#f3f5f7);font-weight:700;overflow-wrap:anywhere;white-space:pre-line}
.ent-carte textarea{font:inherit;width:100%;box-sizing:border-box;padding:8px;border-radius:10px;border:2px solid var(--doux,#5b6873);background:var(--carte,#fff);color:inherit}
.ent-refus{font-weight:700;color:var(--rouge,#b23a2e)}
.ent-zone{margin-top:12px;display:grid;gap:8px;justify-items:start}.ent-zone[hidden]{display:none}
.ent-indice{padding:8px 12px;border-left:5px solid var(--encre-bouton,#1d5a73);border-radius:8px;background:var(--papier,#f3f5f7);overflow-wrap:anywhere}
@media print{.ent-dock,.ent-zone{display:none}}`;
    document.head.append(s);
  }

  /* ----- Le serveur ----- */
  function prend(r){
    if(!r) return;
    if(r.actif === false){ actif = false; moi = aide = null; demandes = []; dessine(); return; }
    const avant = aide && aide.i;
    moi = r.moi || null; aide = r.aide || null;
    if((aide && aide.i) !== avant){ brouillon = ""; dit = ""; reduit.aide = false; }
    dessine(); rythme();
  }
  /* Une action de l'élève : le bouton se bloque, le refus du serveur s'affiche tel quel. */
  function agis(b, nom, ...args){
    if(b) b.disabled = true;
    return o.appel(nom, o.cours, ...args).then(r => { dit = ""; prend(r); return true; }, e => { if(b) b.disabled = false; dit = propre(e); dessine(); return false; });
  }
  function rythme(){
    const veille = actif && (moi || (aide && !aide.trouve));
    if(veille && !minuterie) minuterie = setInterval(() => { if(!document.hidden) o.appel("entraideLire", o.cours).then(prend, () => {}); }, RELIT);
    if(!veille && minuterie){ clearInterval(minuterie); minuterie = 0; }
  }

  /* « Réduire » (Vincent, 21/12/2026) : la fenêtre s'abaisse en un petit bouton, ce qui est écrit reste. */
  const titre = (nom, t) => { const l = el("div", "ent-tete"), b = bouton("▾ Réduire", "vide ent-reduire", () => { reduit[nom] = true; dessine(); dock.querySelector(".ent-" + nom + " .ent-rouvre").focus(); }); l.append(el("p", "ent-titre", t), b); return l; };
  const rouvre = (nom, t) => { const b = bouton(t + " ▴", "vide ent-rouvre", () => { reduit[nom] = false; dessine(); const x = dock.querySelector(".ent-" + nom + " :is(textarea,.ent-reduire)"); if(x) x.focus(); }); b.setAttribute("aria-expanded", "false"); return b; };

  /* ----- Mon groupe ----- */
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
      mot.textContent = autres.length ? "👥 Mon groupe : " + autres.join(", ") + " et moi" : "";
      return null;
    }
    mot.textContent = "";
    if(reduit.groupe) return rouvre("groupe", groupe.mien >= 0 ? "👥 Groupe " + (groupe.mien + 1) : "👥 Choisis ton groupe");
    const c = el("section", "ent-carte"), l = el("div", "ent-groupes");
    c.setAttribute("aria-label", "Mon groupe");
    c.append(titre("groupe", groupe.mien >= 0 ? "👥 Tu es dans le groupe " + (groupe.mien + 1) : "👥 Choisis ton groupe"),
      el("p", "note", "Deux minutes pour choisir. On s’aide par écrit, chacun reste à sa place."));
    groupe.groupes.forEach((g, k) => {
      const b = el("button", null, "Groupe " + (k + 1) + " · " + (g.length ? g.join(", ") : "vide")); b.type = "button";
      b.setAttribute("aria-pressed", String(k === groupe.mien)); b.disabled = k === groupe.mien || g.length >= groupe.places;
      b.addEventListener("click", () => { l.querySelectorAll("button").forEach(x => { x.disabled = true; }); lisGroupe(k).catch(e => { groupe.refus = propre(e); cles.groupe = ""; dessine(); }); });
      l.append(b);
    });
    c.append(l); if(groupe.refus) c.append(el("p", "ent-refus", groupe.refus));
    return c;
  }

  /* ----- Celui qui aide ----- */
  function carteAide(){
    if(!aide){
      const d = demandes.find(x => !ignores[x.i] && o.atteint() >= x.b); if(!d || moi) return null;
      const c = el("section", "ent-carte"); c.setAttribute("role", "status");
      c.append(el("p", "ent-titre", "🙋 " + d.p + (d.g ? ", de ton groupe," : "") + " demande de l’aide"), el("p", null, "Bloc " + d.b + ", que tu as réussi."));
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
    c.append(titre("aide", "🤝 Tu aides " + aide.p + " · bloc " + aide.b), el("p", "ent-question", Q.q || ""));
    if(Q.texte) c.append(el("p", "note", Q.texte));
    if(Q.c){ const u = el("ul"); Q.c.forEach(x => u.append(el("li", null, x))); c.append(u); }
    aide.indices.forEach(x => c.append(el("p", "ent-indice", "💡 " + x)));
    const f = el("form", "ent-forme"), t = el("textarea"), go = el("button", "btn plein", aide.indices.length ? "Envoyer un autre indice" : "Envoyer mon indice"), id = "ent-indice-" + aide.i, lab = el("label", null, "Explique sans donner le mot :");
    lab.htmlFor = t.id = id; t.rows = 3; t.maxLength = 160; t.value = brouillon; t.placeholder = "À quoi ça sert ? Où regarder ?";
    t.addEventListener("input", () => { brouillon = t.value; });
    go.type = "submit";
    f.addEventListener("submit", e => { e.preventDefault(); const x = t.value.trim(); if(!x || go.disabled) return; go.disabled = true;
      o.appel("entraideIndice", o.cours, aide.i, x).then(r => { brouillon = ""; dit = ""; cles.aide = ""; prend(r); }, err => { dit = propre(err); go.disabled = false; refus.textContent = dit; refus.hidden = false; t.focus(); }); });
    const refus = el("p", "ent-refus", dit); refus.hidden = !dit; refus.setAttribute("role", "alert");
    f.append(lab, t, refus, go); c.append(f, bouton("Je passe la main", "vide", b => agis(b, "entraideLaisser", aide.i)));
    return c;
  }

  /* ----- Celui qui demande : sous la correction de sa question ----- */
  function dessineZone(){
    if(!zone || !zone.isConnected) return;
    const mienne = moi && moi.b === zoneBloc ? moi : null, seul = mienne && !mienne.aidant && !mienne.indices.length && mienne.depuis >= PERSONNE;
    const cle = JSON.stringify([actif, zone._essaye, mienne && [mienne.i, mienne.classe, mienne.aidant, mienne.indices, seul], !aide && dit]);
    if(zone._cle === cle) return; zone._cle = cle;
    zone.replaceChildren(); zone.hidden = !actif || (!mienne && !zone._essaye); if(zone.hidden) return;
    if(!mienne){
      const seulG = !groupe || groupe.mien < 0 || groupe.groupes[groupe.mien].length < 2;
      zone.append(bouton(seulG ? "🙋 Je demande de l’aide à la classe" : "🙋 Je demande de l’aide à mon groupe", "vide", b => agis(b, "entraideDemander", zoneBloc)));
      if(dit && !aide) zone.append(el("p", "note", dit));
      return;
    }
    mienne.indices.forEach(x => zone.append(el("p", "ent-indice", "💡 " + x.n + " : « " + x.x + " »")));
    zone.append(el("p", "note", mienne.indices.length ? "À toi de répondre." : mienne.aidant ? "🤝 " + mienne.aidant + " a vu ta question : un indice arrive."
      : seul ? "Personne n’est libre pour l’instant. Sonne la cloche 🔔 si tu es toujours bloqué." : mienne.classe ? "🙋 La classe voit ta demande. Relis la question en attendant."
      : "🙋 Ton groupe voit ta demande. Relis la question en attendant."), bouton("Je n’ai plus besoin d’aide", "vide", b => agis(b, "entraideAnnuler")));
  }

  function dessine(){
    if(!dock) return;
    const place = (nom, cle, fait) => { if(cles[nom] === cle) return; cles[nom] = cle; const z = dock.querySelector("." + nom), n = actif ? fait() : null; z.replaceChildren(...(n ? [n] : [])); z.hidden = !n; };
    const d = demandes.find(x => !ignores[x.i] && o.atteint() >= x.b);
    place("ent-aide", JSON.stringify([actif, aide && [aide.i, aide.trouve, aide.indices.length], !!reduit.aide, !aide && !moi && d]), carteAide);
    if(!actif) mot.textContent = "";
    place("ent-groupe", JSON.stringify([actif, groupe && [groupe.mien, groupe.groupes, groupe.refus, groupe.reste > 0 && Date.now() < finChoix], !!reduit.groupe, !!aide]), () => aide ? null : carteGroupe());
    dessineZone();
  }

  window.Entraide = {
    demarre(options){
      o = options; style(); dock = el("div", "ent-dock");
      const a = el("div", "ent-aide"), g = el("div", "ent-groupe"); a.style.width = g.style.width = "100%"; dock.append(a, g); document.body.append(dock);
      // « Mon groupe » se lit sous « Connecté : … », jamais par-dessus le travail.
      mot = el("p", "note ent-pastille"); if(options.sous) options.sous.after(mot); else dock.append(mot);
      lisGroupe().then(suitChoix, () => {});
    },
    /* Les demandes que ce poste peut voir (moment()) : « d » seulement, le reste vient des appels de la page. */
    recoit(ent){ if(!actif) return; demandes = ent && ent.d || []; if(ent && (ent.moi && !moi || ent.aide && !aide)) o.appel("entraideLire", o.cours).then(prend, () => {}); dessine(); },
    /* La question de l'étape est à l'écran : z est la place réservée sous sa correction. */
    zone(z, bloc){ zone = z; zoneBloc = bloc; dit = ""; dessineZone(); },
    erreur(z, bloc){ z._essaye = true; zone = z; zoneBloc = bloc; if(o) dessineZone(); },
    reussi(){ if(zone){ zone.hidden = true; zone = null; } moi = null; dit = ""; if(o){ dessine(); rythme(); } }
  };
})();
