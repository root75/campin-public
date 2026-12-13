/* Le plateau de la classe (Vincent, 13/12/2026 : « une espèce de jeu de l'oie qui les motive à avancer en collectif,
   comme le mot croisé ensemble », « chacun son pion, son personnage », « des jeux que l'on fait ensemble », pas liés à
   la matière). Les règles et les défis sont au serveur (Code.gs, « Le plateau de la classe ») ; ici, le dessin.
   - Plateau.eleve({ pl, cours }) : sur le poste, par-dessus la fiche (pas-a-pas/sequence-eleve.js, m.pl). L'élève
     choisit son personnage, puis joue ses défis : un seul essai par défi, une bonne réponse = une case.
   - Plateau.tableau({ classes, serveur, erreur }) : au tableau du professeur, le plateau de la classe relu toutes les
     6 s. Les personnages sans les noms ; « Prénom a trouvé » pour les réussites.
   Les portes gardent le groupe ensemble : elles s'ouvrent avec les bonnes réponses de toute la classe (les clés). */
(function(){
  const LECTURE = 6000, COLONNES = 8;
  const COULEURS = { "Énigme": "#7b4fc4", "Suite": "#1f6fb5", "Calcul malin": "#c9661a", "Culture": "#2e7d3a", "Mots": "#c2337a" };
  const el = (tag, cls, t) => { const n = document.createElement(tag); if(cls) n.className = cls; if(t != null) n.textContent = t; return n; };
  const css = `
.pl-fond{position:fixed;inset:0;z-index:90;overflow:auto;background:#fffdf7;color:#1f2a33;padding:14px clamp(10px,2vw,28px) 24px;font-family:inherit}
.pl-fond.pl-tableau{z-index:1000}
.pl-tete{display:flex;flex-wrap:wrap;gap:8px 18px;align-items:center;justify-content:space-between;margin-bottom:10px}
.pl-tete h2{margin:0;font-size:clamp(1.3rem,2.6vw,2.1rem)}
.pl-note{margin:0;font-weight:700;font-size:1.1rem}
.pl-boutons{display:flex;gap:8px;flex-wrap:wrap}
.pl-corps{display:grid;grid-template-columns:minmax(0,3fr) minmax(16rem,1fr);gap:20px;align-items:start}
@media (max-width:900px){.pl-corps{grid-template-columns:1fr}}
.pl-plateau{display:grid;grid-template-columns:repeat(${COLONNES},minmax(0,1fr));gap:6px}
.pl-case{position:relative;min-height:clamp(3.6rem,8.5vw,6.4rem);border:2px solid #cfc6ad;border-radius:12px;background:#fff;padding:14px 3px 3px;display:flex;flex-wrap:wrap;gap:0 1px;align-content:center;justify-content:center;line-height:1.05}
.pl-case .pl-num{position:absolute;top:1px;left:5px;font-size:.7rem;font-weight:700;color:#6b6453}
.pl-case.pl-depart,.pl-case.pl-arrivee{background:#fff3c9;border-color:#e3a922}
.pl-case.pl-porte{border-color:#8a5a2b;border-width:3px;background:#f3e3cf}
.pl-case.pl-porte.pl-ouverte{background:#d8efd9;border-color:#2e7d3a}
.pl-case.pl-apres{background:#f1eee4}
.pl-pion{font-size:clamp(1rem,2vw,1.7rem)}
.pl-pion.pl-moi{font-size:clamp(1.5rem,3vw,2.4rem);filter:drop-shadow(0 0 4px #e3a922);animation:pl-saute 1.2s ease-in-out infinite}
@keyframes pl-saute{0%,100%{transform:translateY(0)}50%{transform:translateY(-4px)}}
@media (prefers-reduced-motion:reduce){.pl-pion.pl-moi{animation:none}}
.pl-cote{display:grid;gap:14px}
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
.pl-genre{display:inline-block;padding:2px 10px;border-radius:999px;background:var(--pl-genre,#5b6873);color:#fff;font-weight:700;font-size:.95rem}
.pl-defi .pl-q{font-size:1.25rem;font-weight:700;margin:10px 0}
.pl-defi form{display:flex;gap:8px;flex-wrap:wrap}
.pl-defi input{flex:1 1 12rem;font:inherit;font-size:1.15rem;padding:8px 10px;border:2px solid #1f2a33;border-radius:8px}
.pl-defi button,.pl-fond .pl-b{font:inherit;font-weight:700;padding:8px 14px;border-radius:8px;border:2px solid #1f2a33;background:#1f2a33;color:#fff;cursor:pointer}
.pl-fond .pl-b.pl-vide{background:#fff;color:#1f2a33}
.pl-retour{margin:8px 0 0;font-weight:700}
.pl-retour.pl-ok{color:#2e6b34}.pl-retour.pl-non{color:#a33a1f}
.pl-erreur{color:#a33a1f;font-weight:700}`;
  function style(){ if(!document.getElementById("pl-style")){ const s = el("style"); s.id = "pl-style"; s.textContent = css; document.head.append(s); } }

  /** Le plateau : cases 0 (départ) à e.cases (arrivée), en serpent. e : { cases, portes, porte, pions: [{ p, c }] }. */
  function plateau(e, moi){
    const z = el("div", "pl-plateau"); z.setAttribute("role", "img");
    const total = Number(e.cases) || 30, fermee = e.porte ? Number(e.porte.c) : 0, parCase = {};
    let moiPlace = false;
    (e.pions || []).forEach(p => (parCase[p.c] || (parCase[p.c] = [])).push(p.p));
    z.setAttribute("aria-label", "Plateau de la classe : " + (e.pions || []).length + " personnages, cases 0 à " + total +
      (fermee ? ", porte fermée à la case " + fermee : ", toutes les portes ouvertes"));
    for(let i = 0; i <= total; i++){
      const rang = Math.floor(i / COLONNES), col = rang % 2 ? COLONNES - 1 - i % COLONNES : i % COLONNES;
      const porte = (e.portes || []).indexOf(i) >= 0, ouverte = porte && (!fermee || i < fermee);
      const c = el("div", "pl-case" + (i === 0 ? " pl-depart" : "") + (i === total ? " pl-arrivee" : "") +
        (porte ? " pl-porte" + (ouverte ? " pl-ouverte" : "") : "") + (fermee && i > fermee ? " pl-apres" : ""));
      c.style.gridRow = String(rang + 1); c.style.gridColumn = String(col + 1);
      c.append(el("span", "pl-num", i === 0 ? "Départ" : i === total ? "🏁 " + i : porte ? (ouverte ? "🔓 " : "🔒 ") + i : String(i)));
      (parCase[i] || []).forEach(p => {
        const m = moi && p === moi && !moiPlace; if(m) moiPlace = true;
        c.append(el("span", "pl-pion" + (m ? " pl-moi" : ""), p));
      });
      z.append(c);
    }
    return z;
  }
  /** La carte de la porte : combien de clés la classe a, combien il en faut. */
  function cartePorte(e){
    const c = el("div", "pl-carte");
    if(!e.porte){ c.append(el("h3", null, "🔓 Toutes les portes sont ouvertes"), el("p", null, "La classe a " + e.cles + " clés. En route vers l'arrivée !")); return c; }
    const j = el("div", "pl-jauge"), b = el("span"); b.style.width = Math.min(100, Math.round(100 * e.cles / e.porte.besoin)) + "%"; j.append(b);
    c.append(el("h3", null, "🔒 Porte de la case " + e.porte.c), el("p", null, e.cles + " clés sur " + e.porte.besoin + ". Chaque bonne réponse de la classe donne une clé."), j);
    return c;
  }
  const CARTES = { tire: "🎲 Aujourd'hui, un élève est tiré au sort : sa bonne réponse compte double.",
    voisin: "🤝 Aujourd'hui, case entraide : tu peux demander à ton voisin. Il explique, il ne touche ni ta souris ni ton clavier." };

  /* ===== Sur le poste de l'élève ===== */
  let partie = null;
  function eleve(o){
    const pl = o && o.pl;
    if(partie && (!pl || pl.id !== partie.id)){ partie.fond.remove(); partie = null; }
    if(!pl || !pl.id || partie) return;
    style();
    const appel = o.appel || ((fn, ...a) => new Promise((oui, non) => google.script.run.withSuccessHandler(oui).withFailureHandler(non)[fn](...a)));
    const fond = el("div", "pl-fond"); fond.id = "sq-pl"; fond.setAttribute("role", "dialog"); fond.setAttribute("aria-label", "Le plateau de la classe");
    const tete = el("div", "pl-tete"), note = el("p", "pl-note", "Le plateau arrive…"), corps = el("div");
    tete.append(el("h2", null, "🎲 Le plateau de la classe"), note);
    fond.append(tete, corps); document.body.append(fond);
    const p = partie = { id: pl.id, fond };
    const vivant = () => partie === p;
    const panne = e => { if(vivant()) corps.replaceChildren(el("p", "pl-erreur", String(e && e.message || e).replace(/^Error:\s*/, "") || "Le plateau ne répond pas : recharge la page (F5).")); };

    function choix(e, message){
      note.textContent = "Choisis ton personnage. Tu le gardes toute l'année.";
      const grille = el("div", "pl-persos");
      (e.persos || []).forEach(x => {
        const b = el("button", null, x); b.type = "button"; b.disabled = (e.pris || []).indexOf(x) >= 0;
        b.setAttribute("aria-label", "Personnage " + x + (b.disabled ? " (déjà pris)" : ""));
        b.addEventListener("click", () => {
          grille.querySelectorAll("button").forEach(y => { y.disabled = true; });
          appel("plateauPerso", o.cours, x).then(r => { if(vivant()) montre(r); },
            err => { if(!vivant()) return; appel("plateauMoi", o.cours).then(r => { if(vivant()) (r.perso ? montre(r) : choix(r, String(err && err.message || err).replace(/^Error:\s*/, ""))); }, panne); });
        });
        grille.append(b);
      });
      corps.replaceChildren(...(message ? [el("p", "pl-erreur", message)] : []), grille);
      const premier = grille.querySelector("button:not(:disabled)"); if(premier) premier.focus();
    }
    function montre(e, retour){
      if(!e || e.ferme){ partie = null; fond.remove(); return; }
      if(!e.perso) return choix(e);
      note.textContent = e.perso + " Tu es à la case " + e.case + " sur " + e.cases + ".";
      const grille = el("div", "pl-corps"), cote = el("div", "pl-cote");
      if(retour) cote.append(el("p", "pl-retour " + (retour.juste ? "pl-ok" : "pl-non"), retour.texte));
      if(e.double) cote.append(el("p", "pl-retour pl-ok", "🎲 Tu es tiré au sort : ta bonne réponse compte double !"));
      else if(CARTES[e.carte]) cote.append(el("p", null, CARTES[e.carte]));
      if(e.defi){
        const d = el("div", "pl-defi"), f = el("form"), champ = el("input"), ok = el("button", null, "Répondre");
        d.style.setProperty("--pl-genre", COULEURS[e.defi.genre] || "#5b6873");
        champ.type = "text"; champ.maxLength = 80; champ.autocomplete = "off"; champ.spellcheck = false; champ.setAttribute("aria-label", "Ta réponse");
        ok.type = "submit";
        f.append(champ, ok);
        f.addEventListener("submit", ev => {
          ev.preventDefault();
          const v = champ.value.trim(); if(!v || ok.disabled) return;
          ok.disabled = champ.disabled = true;
          appel("plateauReponse", o.cours, e.id, e.defi.k, v).then(r => {
            if(!vivant()) return;
            if(!r || r.ferme) return montre(r);
            if(r.deja) return montre(r.etat);
            montre(r.etat, r.juste
              ? { juste: true, texte: r.avance > 0 ? "✅ Bravo ! Tu avances de " + r.avance + " case" + (r.avance > 1 ? "s" : "") + "." : "✅ Bravo ! Tu attends à la porte, et ta clé aide la classe à l'ouvrir." }
              : { juste: false, texte: "Raté. La réponse était : " + r.attendu + "." });
          }, err => { ok.disabled = champ.disabled = false; panne(err); });
        });
        d.append(el("span", "pl-genre", e.defi.genre), el("span", null, "  Défi " + e.defi.k + " sur " + e.defi.total + " · un seul essai"), el("p", "pl-q", e.defi.q), f);
        cote.append(d);
        setTimeout(() => champ.focus(), 0);
      } else {
        const fin = el("div", "pl-carte"), b = el("button", "pl-b", "Reprendre mon travail"); b.type = "button";
        b.addEventListener("click", () => { fond.hidden = true; });
        fin.append(el("h3", null, "Tes défis du jour sont joués"), el("p", null, "Regarde le plateau de la classe au tableau. La suite à la prochaine partie !"), b);
        cote.append(fin);
      }
      cote.append(cartePorte(e));
      grille.append(plateau(e, e.perso), cote);
      corps.replaceChildren(grille);
    }
    appel("plateauMoi", o.cours).then(r => { if(vivant()) montre(r); }, panne);
  }

  /* ===== Au tableau du professeur ===== */
  let ouvert = null;
  function ferme(){ if(!ouvert) return; clearInterval(ouvert.minuterie); ouvert.z.remove(); ouvert = null; }
  function tableau(o){
    ferme(); style();
    const z = el("section", "pl-fond pl-tableau"); z.id = "pl-ensemble"; z.setAttribute("role", "dialog"); z.setAttribute("aria-label", "Le plateau de la classe");
    const tete = el("div", "pl-tete"), titre = el("h2", null, "🎲 Le plateau de la classe"), note = el("p", "pl-note", "Le plateau arrive…");
    const boutons = el("div", "pl-boutons"), corps = el("div");
    const etat = ouvert = { z, classe: o.classes[0], minuterie: 0 };
    const b = (t, vide, f) => { const x = el("button", "pl-b" + (vide ? " pl-vide" : ""), t); x.type = "button"; x.addEventListener("click", f); boutons.append(x); return x; };
    if(o.classes.length > 1) o.classes.forEach(c => { const x = b(c, c !== etat.classe, () => { etat.classe = c; boutons.querySelectorAll("[data-classe]").forEach(y => y.classList.toggle("pl-vide", y.dataset.classe !== c)); lit(); }); x.dataset.classe = c; });
    b("Arrêter sur les postes", true, () => { o.serveur("arreterPlateau", o.classes).then(ferme, o.erreur); });
    b("Fermer (Esc)", true, ferme);
    tete.append(titre, note, boutons); z.append(tete, corps); document.body.append(z);
    z.tabIndex = -1; z.addEventListener("keydown", ev => { if(ev.key === "Escape"){ ev.stopPropagation(); ferme(); } }); z.focus();
    function dessine(e){
      if(ouvert !== etat) return;
      if(!e || e.ferme){ note.textContent = "Le plateau est refermé sur les postes."; return; }
      titre.textContent = "🎲 Le plateau de la classe" + (o.classes.length > 1 ? " " + etat.classe : "");
      note.textContent = e.presents + " joueur" + (e.presents > 1 ? "s" : "") + " aujourd'hui · " + e.cles + " clés";
      const grille = el("div", "pl-corps"), cote = el("div", "pl-cote");
      if(e.carte === "tire") cote.append(el("div", "pl-carte", e.tire ? "🎲 Tiré au sort : " + e.tire + ". Sa bonne réponse compte double !" : "🎲 Un élève va être tiré au sort…"));
      else if(e.carte === "voisin") cote.append(el("div", "pl-carte", "🤝 Case entraide : on peut demander à son voisin. Il explique, il ne touche ni la souris ni le clavier."));
      cote.append(cartePorte(e));
      const fil = el("ul", "pl-fil");
      (e.fil || []).slice(0, 12).forEach(f => fil.append(el("li", null, "✅ " + f.prenom + " a trouvé" + (f.n > 1 ? " " + f.n + " défis" : ""))));
      const c = el("div", "pl-carte"); c.append(el("h3", null, "Ils ont trouvé"), (e.fil || []).length ? fil : el("p", null, "Le premier défi réussi s'affichera ici."));
      cote.append(c);
      grille.append(plateau(e), cote);
      corps.replaceChildren(grille);
    }
    function lit(){ o.serveur("plateauClasse", etat.classe).then(dessine, e => { if(ouvert === etat) note.textContent = "Lecture impossible, nouvel essai dans 6 s."; }); }
    lit(); etat.minuterie = setInterval(lit, LECTURE);
    return etat;
  }

  window.Plateau = { eleve, tableau, ferme, plateau };
})();
