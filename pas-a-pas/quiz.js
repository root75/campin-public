/* Le quiz de la classe (Vincent, 14/12/2026 : « pour finir, le Kahoot on pourrait le faire aussi », « mais non, c'est
   mieux quand c'est nous »). Notre quiz façon émission, sans compte ni publicité : la question au tableau, chacun répond
   sur son poste, puis la bonne réponse et les cinq meilleurs de la manche. Les règles et les points sont au serveur
   (Code.gs, « Le quiz de la classe ») ; seuls les titres sont publics. Ce fichier n'est chargé qu'au lancement du quiz, au tableau comme sur les postes.
   - Quiz.eleve({ qz, cours }) : sur le poste, par-dessus la fiche (pas-a-pas/sequence-eleve.js, m.qz).
   - Quiz.tableau({ classes, quiz, titre, serveur, erreur }) : au tableau, relu toutes les 2 s.
   On nomme ceux qui réussissent, jamais les derniers : au tableau, les cinq meilleurs ; sur le poste, le rang
   seulement dans les cinq premiers. */
(function(){
  const SITE = "https://root75.github.io/campin-public/";
  const TUILES = [{ c: "#e21b3c", f: "▲" }, { c: "#1368ce", f: "◆" }, { c: "#c78a00", f: "●" }, { c: "#26890c", f: "■" }];
  const VF = { "Vrai": { c: "#1368ce", f: "✔" }, "Faux": { c: "#e21b3c", f: "✘" } };
  const MEDAILLES = ["🥇", "🥈", "🥉", "4ᵉ", "5ᵉ"];
  const el = (tag, cls, t) => { const n = document.createElement(tag); if(cls) n.className = cls; if(t != null) n.textContent = t; return n; };
  const tuile = (q, i) => q.t === "vf" && VF[q.choix[i]] ? VF[q.choix[i]] : TUILES[i % TUILES.length];
  const css = `
.qz-fond{position:fixed;inset:0;z-index:2147483000;background:#46178f;color:#fff;overflow:auto;padding:clamp(12px,3vw,32px);
  font:16px/1.4 system-ui,-apple-system,"Segoe UI",sans-serif;display:flex;flex-direction:column;gap:14px}
.qz-tete{display:flex;flex-wrap:wrap;align-items:center;gap:10px}.qz-tete h2{margin:0;font:800 1.4rem system-ui,-apple-system,"Segoe UI",sans-serif;color:#fff;flex:1 1 auto}
.qz-note{margin:0;opacity:.9}.qz-boutons{display:flex;flex-wrap:wrap;gap:8px}
.qz-b{font:inherit;font-weight:700;border:0;border-radius:10px;padding:10px 18px;background:#fff;color:#46178f;cursor:pointer}
.qz-b.qz-vide{background:transparent;color:#fff;border:2px solid #ffffff88}.qz-b:disabled{opacity:.5;cursor:default}
.qz-q{background:#fff;color:#222;border-radius:12px;padding:16px 20px;font-size:clamp(1.3rem,3.2vw,2.4rem);font-weight:800;text-align:center}
.qz-img{display:block;margin:0 auto;max-height:30vh;max-width:min(90%,520px);border-radius:8px;box-shadow:0 4px 18px #0006;background:#fff}
.qz-tuiles{display:grid;grid-template-columns:1fr 1fr;gap:12px}
.qz-tuile{display:flex;align-items:center;gap:14px;border:0;border-radius:10px;padding:16px 18px;color:#fff;font:inherit;
  font-size:clamp(1.05rem,2.4vw,1.8rem);font-weight:800;text-align:left;min-height:72px;box-shadow:0 4px 0 #0004}
button.qz-tuile{cursor:pointer}button.qz-tuile:active{transform:translateY(2px)}
.qz-tuile .qz-f{font-size:1.4em;opacity:.95}.qz-tuile .qz-n{margin-left:auto;font-size:.9em;opacity:.95}
.qz-tuile.qz-pale{opacity:.28}.qz-tuile.qz-choisie{outline:5px solid #fff}
.qz-barre{height:10px;border-radius:6px;background:#ffffff55;margin-top:6px}.qz-barre>span{display:block;height:100%;border-radius:6px;background:#fff}
.qz-ligne{display:flex;flex-wrap:wrap;gap:16px;align-items:center;justify-content:space-between;font-size:1.2rem;font-weight:700}
.qz-chrono{font-size:clamp(2rem,5vw,3.6rem);font-weight:900;min-width:2.2em;text-align:center;background:#ffffff22;border-radius:50%;padding:4px 10px}
.qz-grand{font-size:clamp(1.6rem,4vw,3rem);font-weight:900;text-align:center;margin:10px 0}
.qz-podium{list-style:none;margin:0 auto;padding:0;display:grid;gap:8px;width:min(640px,100%)}
.qz-podium li{display:flex;gap:12px;align-items:center;background:#ffffff1f;border-radius:10px;padding:10px 16px;font-size:clamp(1.1rem,2.6vw,1.9rem);font-weight:800}
.qz-podium li span:last-child{margin-left:auto}
.qz-msg{background:#fff;color:#222;border-radius:12px;padding:18px;text-align:center;font-size:1.4rem;font-weight:800}
.qz-msg.qz-x{background:#fff8d6;color:#4a3b00;font-weight:600;font-size:1.15rem;text-align:left}
.qz-msg.qz-ok{background:#26890c;color:#fff}.qz-msg.qz-ko{background:#e21b3c;color:#fff}
.qz-confettis{position:fixed;inset:0;pointer-events:none;overflow:hidden}
.qz-confettis span{position:absolute;top:-12px;width:10px;height:16px;border-radius:2px;animation:qz-tombe 2s ease-in forwards}
@keyframes qz-tombe{to{transform:translateY(105vh) rotate(540deg)}}
.qz-img.qz-petit{max-height:14vh}
.qz-img[src$=".svg"]{height:24vh;padding:12px;box-sizing:border-box}
.qz-img.qz-petit[src$=".svg"]{height:12vh;padding:6px}
.qz-puce{position:fixed;right:16px;bottom:16px;z-index:2147483000;background:#46178f;color:#fff;box-shadow:0 4px 16px #0005}
@media (max-width:640px){.qz-tuiles{grid-template-columns:1fr}}
@media (prefers-reduced-motion:reduce){.qz-confettis{display:none}}`;
  function style(){ if(!document.getElementById("qz-style")){ const s = el("style"); s.id = "qz-style"; s.textContent = css; document.head.append(s); } }
  function confettis(dans, n){
    const z = el("div", "qz-confettis"); z.setAttribute("aria-hidden", "true");
    for(let i = 0; i < (n || 50); i++){
      const c = el("span"); c.style.left = Math.round(Math.random() * 100) + "%"; c.style.background = TUILES[i % 4].c;
      c.style.animationDelay = (Math.random() * .6).toFixed(2) + "s"; z.append(c);
    }
    dans.append(z); setTimeout(() => z.remove(), 3200);
  }
  function image(q, petit){ if(!q.img) return null; const i = el("img", "qz-img" + (petit ? " qz-petit" : "")); i.alt = "Image de la question"; i.src = /^https:/.test(q.img) ? q.img : SITE + q.img; return i; }
  function podium(liste){
    const ol = el("ol", "qz-podium");
    (liste || []).slice(0, 5).forEach((x, i) => { const li = el("li"); li.append(el("span", null, MEDAILLES[i]), el("span", null, x.prenom), el("span", null, x.s + " pts")); ol.append(li); });
    return ol;
  }

  /* La banque, pour l'aperçu du tableau sans serveur (tableau.js, DEMO_CL). */
  let banque = null;
  function charge(){ return banque ? Promise.resolve(banque) : fetch(SITE + "jeux/quiz/quiz.json?v=" + Date.now()).then(r => r.json()).then(j => {
    // Démo hors classe uniquement. Les exercices sont créés dans ce navigateur.
    banque = window.Quiz.banque = j.quiz || {};
    Object.values(banque).forEach(z => {
      z.titre = "Démo calcul · " + z.titre;
      z.questions = Array.from({ length: 12 }, (_, i) => {
        const a = i + 2, b = 3 + Math.floor(Math.random() * 15);
        return { t: "qcm", q: a + " + " + b + " = ?", c: [0, 1, -2, 3].map(n => String(a + b + n)) };
      });
    });
    return banque;
  }); }

  /* ===== Sur le poste ===== */
  let partie = null;
  function eleve(o){
    const qz = o && o.qz;
    if(partie && (!qz || qz.id !== partie.id)){ partie.fermer(); partie = null; }
    if(!qz || !qz.id) return;
    if(partie){ if(partie.vu !== qz.n + ":" + qz.ph){ partie.vu = qz.n + ":" + qz.ph; partie.lire(); } return; }
    style();
    const appel = o.appel || ((fn, ...a) => new Promise((oui, non) => google.script.run.withSuccessHandler(oui).withFailureHandler(non)[fn](...a)));
    const fond = el("div", "qz-fond"); fond.id = "sq-qz"; fond.setAttribute("role", "dialog"); fond.setAttribute("aria-label", "Le quiz de la classe");
    const tete = el("div", "qz-tete"), titre = el("h2", null, "🎤 Le quiz de la classe"), score = el("p", "qz-note"), corps = el("div");
    corps.style.display = "grid"; corps.style.gap = "14px";
    tete.append(titre, score); fond.append(tete, corps); document.body.append(fond);
    let chrono = 0, relecture = 0, dernier = null, envoi = false;
    const p = partie = { id: qz.id, vu: qz.n + ":" + qz.ph, lire, fermer: () => { clearInterval(chrono); clearInterval(relecture); fond.remove(); } };
    const vivant = () => partie === p;
    function lire(){
      appel("quizMoi", o.cours).then(e => { if(vivant()) montre(e); }, err => { if(vivant() && !dernier) corps.replaceChildren(el("p", "qz-msg", String(err && err.message || err).replace(/^Error:\s*/, "") || "Le quiz ne répond pas : recharge la page (F5).")); });
    }
    function montre(e){
      if(!e || e.ferme){ p.fermer(); if(partie === p) partie = null; return; }
      const meme = dernier && dernier.n === e.n && dernier.phase === e.phase && dernier.mien === e.mien && !!(dernier.q && dernier.q.choix) === !!(e.q && e.q.choix);
      dernier = e; if(meme) return;
      clearInterval(chrono);
      titre.textContent = "🎤 " + (e.titre || "Le quiz de la classe");
      score.textContent = e.score + " point" + (e.score > 1 ? "s" : "");
      const z = [];
      if(e.phase === "attente") z.push(el("p", "qz-grand", "🎉 Tu es dans le quiz !"), el("p", "qz-msg", "Regarde le tableau : la première question arrive."));
      else if(e.phase === "fin"){
        z.push(el("p", "qz-grand", "🏁 Fin du quiz !"), el("p", "qz-msg", "Tu as " + e.score + " point" + (e.score > 1 ? "s" : "") + "."));
        if(e.rang){ z.push(el("p", "qz-msg qz-ok", "🏆 Tu termines " + (e.rang === 1 ? "premier ou première" : e.rang + "ᵉ") + " de la classe !")); confettis(fond, 90); }
      } else if(e.q){
        z.push(el("p", "qz-ligne", "Question " + e.n + " / " + e.total), el("div", "qz-q", e.q.q));
        const img = image(e.q, e.phase !== "question"); if(img) z.push(img);
        // Le temps de lecture (Vincent, 15/12/2026 : calmer le jeu) : la question seule, les réponses arrivent ensuite.
        if(e.phase === "question" && !e.q.choix){
          const l = el("p", "qz-msg", ""), fin = Date.now() + (e.q.lecture || 5) * 1000;
          const tic = () => { const s = Math.max(0, Math.ceil((fin - Date.now()) / 1000)); l.textContent = "📖 Lis bien la question. Les réponses arrivent dans " + s + " s."; };
          tic(); chrono = setInterval(tic, 500); setTimeout(() => { if(vivant()){ dernier = null; lire(); } }, (e.q.lecture || 5) * 1000 + 300);
          z.push(l); corps.replaceChildren(...z); return;
        }
        const grille = el("div", "qz-tuiles"), resultat = e.phase !== "question";
        e.q.choix.forEach((t, i) => {
          const f = tuile(e.q, i), b = el(resultat || e.mien >= 0 ? "div" : "button", "qz-tuile");
          b.style.background = f.c; b.append(el("span", "qz-f", f.f), el("span", null, t));
          if(resultat && i !== e.bonne) b.classList.add("qz-pale");
          if(e.mien === i) b.classList.add("qz-choisie");
          if(!resultat && e.mien < 0){ b.type = "button"; b.addEventListener("click", () => repond(e, i)); }
          grille.append(b);
        });
        if(e.phase === "question"){
          const reste = el("p", "qz-ligne");
          const fin = Date.now() + (e.q.reste || 0) * 1000, tic = () => { const s = Math.max(0, Math.round((fin - Date.now()) / 1000)); reste.textContent = e.mien >= 0 ? "✅ Réponse envoyée. Regarde le tableau." : "⏱ " + s + " s"; };
          tic(); chrono = setInterval(tic, 500); z.push(grille, reste);
        } else {
          const bonne = e.q.choix[e.bonne];
          if(e.mien === e.bonne){ z.push(grille, el("p", "qz-msg qz-ok", "✅ Bravo ! +" + e.points + " points")); confettis(fond, 40); }
          else z.push(grille, el("p", "qz-msg qz-ko", (e.mien >= 0 ? "❌ Raté" : "⏱ Pas de réponse") + ". La bonne réponse : " + bonne));
          if(e.x) z.push(el("p", "qz-msg qz-x", "💡 " + e.x));
          if(e.rang) z.push(el("p", "qz-msg", "🏆 Tu es " + (e.rang === 1 ? "en tête" : e.rang + "ᵉ") + " !"));
        }
      }
      corps.replaceChildren(...z);
    }
    function repond(e, i){
      if(envoi) return; envoi = true;
      corps.querySelectorAll("button.qz-tuile").forEach((b, k) => { b.disabled = true; if(k !== i) b.classList.add("qz-pale"); else b.classList.add("qz-choisie"); });
      appel("quizReponse", o.cours, e.id, e.n, i).then(r => {
        envoi = false; if(!vivant()) return;
        if(r && r.trop){ corps.append(el("p", "qz-msg qz-ko", "⏱ Trop tard pour cette question.")); return; }
        dernier = null; lire();
      }, err => { envoi = false; if(vivant()) corps.append(el("p", "qz-msg qz-ko", String(err && err.message || err).replace(/^Error:\s*/, ""))); });
    }
    // Le secours sans direct : une relecture toutes les 12 s (la fiche relit aussi moment() toutes les 5 s).
    relecture = setInterval(() => { if(!vivant()) return clearInterval(relecture); if(!document.hidden) lire(); }, 12000);
    relireEleve = lire;
    lire();
  }
  /* Le direct srv-campin : un signal du tableau fait relire le quiz tout de suite (sequence-eleve.js l'appelle). */
  let relireEleve = null, relu = 0;
  function relire(){ if(!relireEleve || !partie || Date.now() - relu < 1500) return; relu = Date.now(); relireEleve(); }

  /* ===== Au tableau du professeur ===== */
  let ouvert = null;
  function ferme(){ if(!ouvert) return; clearInterval(ouvert.minuterie); ouvert.z.remove(); if(ouvert.puce) ouvert.puce.remove(); ouvert = null; }
  /* Revoir le tableau sans arrêter le jeu (Vincent, 15/12/2026) : « Réduire » (ou Esc) cache la fenêtre, le quiz
     continue sur les postes ; une pastille en bas à droite la rouvre. Seul « Arrêter sur les postes » arrête. */
  function reduit(){
    if(!ouvert || ouvert.z.hidden) return;
    ouvert.z.hidden = true;
    const x = el("button", "qz-b qz-puce", "🎤 Le quiz continue · Revenir"); x.type = "button";
    x.addEventListener("click", () => agrandit()); document.body.append(x); ouvert.puce = x;
  }
  function agrandit(){ if(!ouvert) return false; ouvert.z.hidden = false; if(ouvert.puce){ ouvert.puce.remove(); ouvert.puce = null; } ouvert.z.focus(); return true; }
  /* Le même quiz relancé de la liste des jeux pendant qu'il tourne : on rouvre sa fenêtre. */
  function reprend(quiz){ return !!ouvert && ouvert.quiz === quiz && agrandit(); }
  function tableau(o){
    ferme(); style();
    const z = el("section", "qz-fond"); z.id = "qz-ensemble"; z.setAttribute("role", "dialog"); z.setAttribute("aria-label", "Le quiz de la classe");
    const tete = el("div", "qz-tete"), titre = el("h2", null, "🎤 " + (o.titre || "Le quiz de la classe") + " · " + o.classes.join(" + "));
    const note = el("p", "qz-note", "Le quiz s'ouvre sur les postes…"), boutons = el("div", "qz-boutons"), corps = el("div");
    corps.style.display = "grid"; corps.style.gap = "14px";
    const etat = ouvert = { z, quiz: o.quiz, minuterie: 0, phase: "", envoi: false, e: null, puce: null };
    const b = (t, vide, f) => { const x = el("button", "qz-b" + (vide ? " qz-vide" : ""), t); x.type = "button"; x.addEventListener("click", f); boutons.append(x); return x; };
    const suite = b("▶ Première question", false, () => pilote(etat.e && etat.e.phase === "question" ? "resultat" : "suivante"));
    b("🔄 Rejouer", true, () => { if(!confirm("Recommencer une partie ? Les points repartent de zéro.")) return;
      o.serveur("quizEnsemble", o.classes, o.quiz).then(() => { etat.e = null; lit(); }, o.erreur); });
    b("Arrêter sur les postes", true, () => { o.serveur("arreterQuiz", o.classes).then(ferme, o.erreur); });
    b("Réduire (Esc)", true, reduit);
    tete.append(titre, note, boutons); z.append(tete, corps); document.body.append(z);
    z.tabIndex = -1; z.addEventListener("keydown", ev => { if(ev.key === "Escape"){ ev.stopPropagation(); reduit(); } }); z.focus();
    let decalage = 0;
    function pilote(action){
      if(etat.envoi) return; etat.envoi = true; suite.disabled = true;
      o.serveur("quizPilote", o.classes, action).then(e => { etat.envoi = false; suite.disabled = false; dessine(e); },
        err => { etat.envoi = false; suite.disabled = false; o.erreur(err); });
    }
    function dessine(e){
      if(ouvert !== etat) return;
      if(!e || e.ferme){ note.textContent = "Le quiz est refermé sur les postes."; corps.replaceChildren(); return; }
      decalage = (e.maintenant || Date.now()) - Date.now();
      const avant = etat.e; etat.e = e;
      note.textContent = e.joueurs + " joueur" + (e.joueurs > 1 ? "s" : "") + (e.n ? " · question " + e.n + " / " + e.total : "");
      suite.textContent = e.phase === "attente" ? "▶ Première question" : e.phase === "question" ? "⏭ Montrer la réponse"
        : e.phase === "resultat" ? (e.n >= e.total ? "🏁 Le classement final" : "▶ Question suivante") : "🏁 Terminé";
      suite.disabled = e.phase === "fin";
      const change = !avant || avant.n !== e.n || avant.phase !== e.phase;
      if(e.phase === "question"){
        // Le temps est fini, ou tout le monde a répondu : on montre la réponse, une seule fois.
        const lu = e.debut + (e.lecture || 0), fin = lu + e.q.duree * 1000, maintenant = Date.now() + decalage;
        const lecture = maintenant < lu, reste = Math.max(0, Math.ceil((fin - maintenant) / 1000));
        // 4 s de plus pour les postes qui ont reçu la question en retard : leur temps part de là (serveur, 15/12/2026).
        if((Date.now() + decalage > fin + 4000 || (e.joueurs && e.repondu >= e.joueurs)) && !etat.envoi){ pilote("resultat"); }
        if(change || etat.lecture !== lecture){ etat.lecture = lecture; corps.replaceChildren(...question(e, null, lecture)); }
        const ch = corps.querySelector(".qz-chrono"), rep = corps.querySelector(".qz-repondu");
        if(ch) ch.textContent = lecture ? "📖" : reste; if(rep) rep.textContent = e.repondu + " / " + e.joueurs + " ont répondu";
        return;
      }
      if(!change && e.phase !== "attente") return;
      if(e.phase === "attente"){
        corps.replaceChildren(el("p", "qz-grand", "🎤 Le quiz arrive sur vos postes !"), el("p", "qz-grand", e.joueurs + " joueur" + (e.joueurs > 1 ? "s" : "") + " prêt" + (e.joueurs > 1 ? "s" : "")),
          el("p", "qz-msg", "Ouvre ta fiche du cours : le quiz s'affiche par-dessus. Un seul essai par question ; plus tu es rapide, plus tu gagnes de points."));
      } else if(e.phase === "resultat"){
        const z2 = question(e, e.compte);
        if(e.q.x) z2.push(el("p", "qz-msg qz-x", "💡 " + e.q.x));
        if(e.justes && e.justes.length) z2.push(el("p", "qz-msg qz-ok", "👏 Bravo à " + e.justes.join(", ") + (e.compte[e.q.bonne] > e.justes.length ? " et aux autres qui ont trouvé" : "")));
        else z2.push(el("p", "qz-msg", "Personne n'a trouvé celle-là. La bonne réponse : " + e.q.choix[e.q.bonne]));
        // Le classement seulement toutes les 3 questions et à la fin (le serveur n'envoie le podium qu'alors).
        if(e.podium.length) z2.push(el("p", "qz-ligne", "🏆 Le classement"), podium(e.podium));
        corps.replaceChildren(...z2); if(e.justes && e.justes.length) confettis(z, 30);
      } else if(e.phase === "fin"){
        corps.replaceChildren(el("p", "qz-grand", "🏁 Le classement final"), podium(e.podium), el("p", "qz-msg", "Bravo à toute la classe !"));
        confettis(z, 120);
      }
    }
    function question(e, compte, lecture){
      const r = [el("div", "qz-ligne")], ligne = r[0];
      if(!compte){ ligne.append(el("span", "qz-repondu", e.repondu + " / " + e.joueurs + " ont répondu"), el("span", "qz-chrono", "")); }
      else ligne.append(el("span", null, "Question " + e.n + " / " + e.total));
      r.push(el("div", "qz-q", e.q.q));
      const img = image(e.q, !!compte); if(img) r.push(img);
      if(lecture){ r.push(el("p", "qz-grand", "📖 Lisez bien la question…")); return r; }
      const g = el("div", "qz-tuiles"), total = compte ? Math.max(1, compte.reduce((a, x) => a + x, 0)) : 1;
      e.q.choix.forEach((t, i) => {
        const f = tuile(e.q, i), d = el("div", "qz-tuile"); d.style.background = f.c;
        const texte = el("span", null, (compte && i === e.q.bonne ? "✓ " : "") + t);
        d.append(el("span", "qz-f", f.f), texte);
        if(compte){
          d.append(el("span", "qz-n", String(compte[i] || 0)));
          if(i !== e.q.bonne) d.classList.add("qz-pale");
          const barre = el("div", "qz-barre"), s = el("span"); s.style.width = Math.round(100 * (compte[i] || 0) / total) + "%"; barre.append(s);
          texte.append(barre);
        }
        g.append(d);
      });
      r.push(g);
      return r;
    }
    function lit(){ if(z.hidden && etat.e && etat.e.phase !== "question") return; o.serveur("quizClasse", o.classes).then(dessine, () => { if(ouvert === etat) note.textContent = "Lecture impossible, nouvel essai dans 2 s."; }); }
    lit(); etat.minuterie = setInterval(lit, 2000);
    return etat;
  }

  window.Quiz = { eleve, tableau, ferme, reduit, reprend, relire, charge };
})();
