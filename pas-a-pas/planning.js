/* ===== Le journal de classe prévu, par classe (Vincent, 07/12/2026) =====
   « Me dire quand est-ce qu'on a prévu l'évaluation du labo 7 et quand on fait la révision du labo 7. »
   Le bouton « 🗓 Prévu » de la bande du journal ouvre, par-dessus tout, pour la classe choisie :
   - « Annoncé au journal » : ce que les journaux de classe ont annoncé, rangé par date comme dans le journal lui-même
     (« Vendredi 11 décembre — H1 » puis « Info & Labo - Évaluation - Labo 07 - … ») ; le plus récent écrit l'emporte ;
   - « Séances » : les séances passées et à venir de la classe, avec leur sujet.
   Les données viennent du serveur (Code.gs ▸ planningDeClasse), qui les lit aujourd'hui dans Notion « Agenda - Séances ».
   Le serveur ne rend que des séances neutres { date, titre, sujet, aFaire, url } : changer de source ne touche pas ce
   fichier. Les fonctions de calcul (Planning.annonces, Planning.cherche) ne touchent pas la page : tests/planning.cjs.
   Chargé après tableau.js et rituel.js, dont il emprunte txt, $, classesEnCours, BD, Rituel. */
const Planning = (() => {
  const MOIS = ["janvier","février","mars","avril","mai","juin","juillet","août","septembre","octobre","novembre","décembre"];
  const JOURS = ["dimanche","lundi","mardi","mercredi","jeudi","vendredi","samedi"];
  const sansAccent = s => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  const MOIS_SA = MOIS.map(sansAccent);
  // « vendredi 11 décembre », « 1er décembre », « mardi 8 décembre — H2 » ; le jour de la semaine est facultatif.
  const RE_DATE = /(?:(lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche)\s+)?(\d{1,2})(?:er)?\s+(janvier|fevrier|mars|avril|mai|juin|juillet|aout|septembre|octobre|novembre|decembre)(?:\s+(\d{4}))?(?:\s*[—–-]\s*(h\d{1,2}))?/g;

  /* AAAA-MM-JJ de la séance (Notion rend « 2026-12-07T08:10:00.000+01:00 » ou « 2026-12-07 »), à Bruxelles. */
  function jourDe(date){
    const s = String(date || "");
    if(/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
    const t = Date.parse(s); if(isNaN(t)) return s.slice(0, 10);
    return new Intl.DateTimeFormat("en-CA", { timeZone:"Europe/Brussels", year:"numeric", month:"2-digit", day:"2-digit" }).format(new Date(t));
  }
  /* La date d'un « 11 décembre » écrit le jour « ecrit » : l'année qui la met au plus près, entre deux mois avant et
     dix mois après (une annonce regarde vers l'avant ; « reportée, initialement le 1er décembre » reste en arrière). */
  function annee(jour, mois, ecrit, ecrite){
    if(ecrite) return Number(ecrite);
    const e = Date.UTC(...ecrit.split("-").map((v, i) => i === 1 ? v - 1 : Number(v)));
    let a = Number(ecrit.slice(0, 4));
    if(Date.UTC(a, mois, jour) < e - 62 * 864e5) a++;
    else if(Date.UTC(a, mois, jour) > e + 300 * 864e5) a--;
    return a;
  }
  /* Toutes les dates d'une ligne : [{ jour AAAA-MM-JJ, heure "H1" ou "", index, longueur }]. */
  function dates(ligne, ecrit){
    const s = sansAccent(ligne), r = [];
    RE_DATE.lastIndex = 0;
    let m;
    while((m = RE_DATE.exec(s))){
      const j = Number(m[2]), mo = MOIS_SA.indexOf(m[3]);
      if(j < 1 || j > 31 || mo < 0) continue;
      const a = annee(j, mo, ecrit, m[4]);
      r.push({ jour: a + "-" + String(mo + 1).padStart(2, "0") + "-" + String(j).padStart(2, "0"), heure: m[5] ? m[5].toUpperCase() : "",
        index: m.index, longueur: m[0].length });
    }
    return r;
  }
  /* « Info & Labo - Évaluation - Labo 07 - Étudier… » → { cours, rubrique, sequence, texte } ; une ligne libre : texte. */
  const RUBRIQUES = { "a faire":"A faire", "evaluation":"Évaluation", "communication":"Communication", "a etudier":"A faire" };
  function decoupe(ligne){
    const p = ligne.split(/\s+[-–—]\s+/);
    if(p.length >= 3 && RUBRIQUES[sansAccent(p[1]).trim()])
      return { cours: p[0].trim(), rubrique: RUBRIQUES[sansAccent(p[1]).trim()], sequence: p.length > 3 ? p[2].trim() : "", texte: p.slice(p.length > 3 ? 3 : 2).join(" - ").trim() };
    return { cours: "", rubrique: "", sequence: "", texte: ligne.trim() };
  }
  /* Les annonces des séances : chaque ligne d'un journal (« À faire / À étudier »), rattachée à sa date.
     - une ligne qui n'est qu'une date (« Vendredi 11 décembre — H1 ») ouvre une rubrique datée, comme dans le journal ;
     - sinon la date écrite dans la ligne (la dernière : « reportée au lundi 14 décembre ») ;
     - sinon la date de la rubrique en cours ; sinon pas de date (rangée avec la séance où elle est écrite).
     Une même annonce recopiée de séance en séance n'apparaît qu'une fois : la dernière écrite l'emporte.
     Rend [{ jour, heure, cours, rubrique, sequence, texte, ligne, ecrit (jour de la séance), seance (titre) }] trié par date. */
  function annonces(seances){
    const vues = new Map();
    [...(seances || [])].sort((a, b) => jourDe(a.date) < jourDe(b.date) ? -1 : 1).forEach(s => {
      const ecrit = jourDe(s.date);
      let rubrique = null;
      String(s.aFaire || "").replace(/\r/g, "").split("\n").forEach(brute => {
        const ligne = brute.replace(/\*\*/g, "").trim();
        if(!ligne){ return; }
        const ds = dates(ligne, ecrit);
        const sa = sansAccent(ligne);   // les positions de dates() comptent dans le texte sans accents
        const reste = ds.length === 1 ? (sa.slice(0, ds[0].index) + sa.slice(ds[0].index + ds[0].longueur)).replace(/^(date limite|pour le)\s*:?/i, "").replace(/[\s:.,—–-]+/g, "") : "x";
        if(ds.length === 1 && !reste){ rubrique = ds[0]; return; }
        const d = ds.length ? ds[ds.length - 1] : rubrique;
        const heure = d ? d.heure || (rubrique && rubrique.jour === d.jour ? rubrique.heure : "") : "";
        const a = Object.assign({ jour: d ? d.jour : "", heure, ligne, ecrit, seance: s.titre || "" }, decoupe(ligne));
        // Une annonce = sa date et son début (cours, rubrique, séquence) : retouchée plus tard, elle remplace l'ancienne.
        const cle = a.jour + "|" + (a.rubrique ? sansAccent(a.cours + a.rubrique + a.sequence) : sansAccent(ligne).replace(/\W+/g, ""));
        vues.delete(cle); vues.set(cle, a);
      });
    });
    return [...vues.values()].sort((a, b) => (a.jour || a.ecrit) < (b.jour || b.ecrit) ? -1 : (a.jour || a.ecrit) > (b.jour || b.ecrit) ? 1 : 0);
  }
  /* La recherche : sans accents ni majuscules, et « labo 7 » trouve « Labo 07 ». */
  const pourChercher = s => sansAccent(s).replace(/\b0+(\d)/g, "$1").replace(/\s+/g, " ");
  function cherche(texte, question){
    const q = pourChercher(question).trim(); if(!q) return true;
    const t = pourChercher(texte);
    return q.split(" ").every(m => t.includes(m));
  }
  /* « vendredi 11/12 » pour un AAAA-MM-JJ. */
  function joli(jour){
    if(!/^\d{4}-\d{2}-\d{2}$/.test(jour)) return "sans date";
    const [a, m, j] = jour.split("-").map(Number), d = new Date(Date.UTC(a, m - 1, j));
    return JOURS[d.getUTCDay()] + " " + String(j).padStart(2, "0") + "/" + String(m).padStart(2, "0");
  }
  /* « 💻 Informatique et laboratoire — 3F · 11/12 » → « Informatique et laboratoire ». */
  const coursDuTitre = t => String(t || "").replace(/^[^\p{L}]+/u, "").split(/\s+—\s+/)[0].trim();

  /* ----- La page ----- */
  const ETAT = { classe: "", question: "", donnees: {}, lu: {} };
  const aujourdhui = () => jourDe(new Date().toISOString());
  function serveur(classe, frais){
    if(typeof google !== "undefined" && google.script && google.script.run)
      return new Promise((ok, ko) => google.script.run.withSuccessHandler(ok).withFailureHandler(ko).planningDeClasse(classe, !!frais));
    return Promise.resolve(typeof PLANNING_DEMO !== "undefined" ? PLANNING_DEMO(classe) : { classe, seances: [] });
  }
  function classesProposees(){
    const devant = typeof classesEnCours === "function" && classesEnCours().length ? classesEnCours()
      : typeof BD !== "undefined" && Array.isArray(BD.classes) ? BD.classes : [];
    const toutes = typeof Rituel !== "undefined" ? Rituel.HORAIRE.map(h => h.classe) : [];
    return { devant: devant.slice(), toutes: [...new Set(devant.concat(toutes))].sort() };
  }
  function style(){
    if(document.getElementById("planning-style")) return;
    const s = document.createElement("style"); s.id = "planning-style";
    s.textContent = ".planning .planning-outils{display:flex;flex-wrap:wrap;gap:10px;justify-content:center;align-items:center}"
      + ".planning select,.planning input{font:inherit;font-size:1.1rem;padding:6px 10px;border-radius:8px;border:1px solid #bbb}"
      + ".planning input{min-width:16em}"
      + ".planning-col{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,30em),1fr));gap:18px;align-items:start;max-width:1400px;margin:0 auto;width:100%}"
      + ".planning h3{margin:0 0 6px;font-size:1.3rem}"
      + ".planning .pl-date{font-weight:700;margin:12px 0 2px;font-size:1.15rem}"
      + ".planning .pl-date.auj{color:#b2532a}"
      + ".planning .pl-l{margin:2px 0 2px 1em;font-size:1.08rem;line-height:1.35}"
      + ".planning .pl-l.eval{font-weight:700}"
      + ".planning .pl-passe{opacity:.55}"
      + ".planning .pl-ecrit{color:var(--doux,#777);font-size:.85em;font-weight:400}"
      + ".planning table{border-collapse:collapse;width:100%;font-size:1.02rem}"
      + ".planning td{padding:4px 8px;border-bottom:1px solid #e3e3e3;vertical-align:top}"
      + ".planning td:first-child{white-space:nowrap}"
      + ".planning tr.passe{opacity:.55}.planning tr.auj td{background:#fff4d6}.planning tr.conge td{font-style:italic}"
      + ".planning a{color:inherit}"
      + ".planning details{margin-top:8px}.planning summary{cursor:pointer;color:var(--doux,#777)}";
    document.head.append(s);
  }
  const PICTOS = { "Évaluation":"🎯", "A faire":"📝", "Communication":"📢" };
  function ligneAnnonce(a){
    const p = document.createElement("p"); p.className = "pl-l" + (a.rubrique === "Évaluation" ? " eval" : "");
    p.textContent = (PICTOS[a.rubrique] ? PICTOS[a.rubrique] + " " : "") + a.ligne;
    const e = document.createElement("span"); e.className = "pl-ecrit"; e.textContent = " (journal du " + joli(a.ecrit) + ")";
    p.append(e);
    return p;
  }
  function blocAnnonces(liste){
    const auj = aujourdhui(), box = document.createElement("div");
    const futur = liste.filter(a => !a.jour || a.jour >= auj), passe = liste.filter(a => a.jour && a.jour < auj);
    const groupe = (l, cible) => {
      let j = null;
      l.forEach(a => {
        if(a.jour !== j){
          j = a.jour;
          const h = l.filter(x => x.jour === j).map(x => x.heure).find(Boolean);
          const d = document.createElement("p"); d.className = "pl-date" + (j === auj ? " auj" : "");
          d.textContent = j ? joli(j).replace(/^./, c => c.toUpperCase()) + (h ? " — " + h : "") + (j === auj ? " (aujourd'hui)" : "") : "Sans date";
          cible.append(d);
        }
        cible.append(ligneAnnonce(a));
      });
    };
    if(futur.length) groupe(futur, box);
    else box.append(Object.assign(document.createElement("p"), { className: "rituel-astuce", textContent: "Rien d'annoncé à venir." }));
    if(passe.length){
      const det = document.createElement("details"), s = document.createElement("summary");
      s.textContent = "Déjà passé (" + passe.length + ")"; det.append(s);
      const d = document.createElement("div"); d.className = "pl-passe"; groupe(passe.reverse(), d); det.append(d);
      if(ETAT.question) det.open = true;
      box.append(det);
    }
    return box;
  }
  function blocSeances(seances){
    const auj = aujourdhui(), t = document.createElement("table");
    [...seances].sort((a, b) => String(a.date) < String(b.date) ? -1 : 1).forEach(s => {
      const j = jourDe(s.date), tr = document.createElement("tr");
      tr.className = (j < auj ? "passe" : j === auj ? "auj" : "") + (/^🚫/.test(s.titre || "") ? " conge" : "");
      const heure = /T(\d{2}:\d{2})/.test(String(s.date)) ? new Intl.DateTimeFormat("fr-BE", { timeZone:"Europe/Brussels", hour:"2-digit", minute:"2-digit" }).format(new Date(s.date)) : "";
      const c1 = document.createElement("td"); c1.textContent = joli(j) + (heure ? " " + heure : "");
      const c2 = document.createElement("td"); c2.textContent = /^🚫/.test(s.titre || "") ? s.titre : coursDuTitre(s.titre);
      const c3 = document.createElement("td");
      if(s.url && /^https:\/\/(www|app)\.notion\.(so|com)\//.test(s.url)){ const a = document.createElement("a"); a.href = s.url; a.target = "_blank"; a.rel = "noopener"; a.textContent = s.sujet || "à préparer"; c3.append(a); }
      else c3.textContent = s.sujet || (/^🚫/.test(s.titre || "") ? "" : "à préparer");
      if(!s.sujet && !/^🚫/.test(s.titre || "")) c3.style.color = "var(--doux,#777)";
      tr.append(c1, c2, c3); t.append(tr);
    });
    return t;
  }
  function dessine(){
    const corps = document.getElementById("planning-corps"); if(!corps) return;
    const d = ETAT.donnees[ETAT.classe];
    if(!d){ corps.replaceChildren(Object.assign(document.createElement("p"), { className: "rituel-astuce", textContent: "Lecture du planning…" })); return; }
    if(d.cle){ corps.replaceChildren(champCle()); return; }
    if(d.erreur){ corps.replaceChildren(Object.assign(document.createElement("p"), { className: "rituel-astuce", textContent: d.erreur })); return; }
    const q = ETAT.question;
    const liste = annonces(d.seances).filter(a => cherche(a.ligne, q));
    const seances = (d.seances || []).filter(s => cherche([s.titre, s.sujet].join(" "), q));
    const g = document.createElement("section"), dr = document.createElement("section");
    g.append(Object.assign(document.createElement("h3"), { textContent: "📓 Annoncé au journal" }), blocAnnonces(liste));
    dr.append(Object.assign(document.createElement("h3"), { textContent: "📅 Séances" }), seances.length ? blocSeances(seances)
      : Object.assign(document.createElement("p"), { className: "rituel-astuce", textContent: "Aucune séance trouvée." }));
    const col = document.createElement("div"); col.className = "planning-col"; col.append(g, dr);
    const pied = [];
    if(d.lu) pied.push(Object.assign(document.createElement("p"), { className: "rituel-astuce", textContent: "Lu dans " + (d.source || "le planning") + " à " + new Intl.DateTimeFormat("fr-BE", { timeZone:"Europe/Brussels", hour:"2-digit", minute:"2-digit" }).format(new Date(d.lu)) }));
    corps.replaceChildren(col, ...pied);
  }
  /* Pas encore de clé Notion : le professeur la colle ici (l'éditeur Apps Script ne laisse plus ajouter de propriété au-delà
     de 50, Vincent, 07/12/2026). Elle part au serveur (enregistrerJetonNotion) et ne reste pas dans la page. */
  function champCle(){
    const box = document.createElement("div"); box.className = "planning-outils"; box.style.flexDirection = "column";
    const p = Object.assign(document.createElement("p"), { className: "rituel-astuce", textContent: "Le tableau n'a pas encore la clé d'accès Notion. Colle-la ici (elle commence par ntn_) :" });
    const a = document.createElement("input"); a.type = "password"; a.autocomplete = "off"; a.placeholder = "ntn_…"; a.setAttribute("aria-label", "Clé Notion");
    const ok = document.createElement("button"); ok.type = "button"; ok.className = "btn"; ok.textContent = "Enregistrer la clé";
    const msg = Object.assign(document.createElement("p"), { className: "rituel-astuce" });
    ok.addEventListener("click", () => {
      if(!(typeof google !== "undefined" && google.script && google.script.run)){ msg.textContent = "Seulement depuis le tableau en ligne."; return; }
      // Serveur pas encore republié (07/12/2026 : planningDeClasse en ligne, enregistrerJetonNotion pas encore) :
      // l'appel lèverait une TypeError et le bouton resterait figé sur « Enregistrement… ».
      if(typeof google.script.run.enregistrerJetonNotion !== "function"){ msg.textContent = "Le serveur du tableau n'est pas encore à jour : la clé ne peut pas encore être enregistrée. Ferme cette vue (Esc), le reste du tableau marche."; return; }
      ok.disabled = true; msg.textContent = "Enregistrement…";
      google.script.run.withSuccessHandler(() => { a.value = ""; ETAT.donnees = {}; charge(ETAT.classe, true); })
        .withFailureHandler(e => { ok.disabled = false; msg.textContent = (e && e.message) || String(e); })
        .enregistrerJetonNotion(a.value.trim());
    });
    box.append(p, a, ok, msg);
    return box;
  }
  function charge(classe, force){
    if(!classe) return;
    if(!force && ETAT.donnees[classe] && Date.now() - (ETAT.lu[classe] || 0) < 5 * 60000){ dessine(); return; }
    delete ETAT.donnees[classe]; dessine();
    serveur(classe, force).then(r => {
      ETAT.lu[classe] = Date.now();
      ETAT.donnees[classe] = r && r.aConfigurer ? { cle: true } : (r || { seances: [] });
      if(ETAT.classe === classe) dessine();
    }, e => { ETAT.donnees[classe] = { erreur: "Lecture impossible : " + ((e && e.message) || e) }; if(ETAT.classe === classe) dessine(); });
  }
  function ouvre(classe){
    style(); ferme();
    const { devant, toutes } = classesProposees();
    ETAT.classe = classe || (devant.includes(ETAT.classe) ? ETAT.classe : devant[0] || ETAT.classe || toutes[0] || "");
    const z = document.createElement("section"); z.className = "rituel-plein planning"; z.id = "planning";
    z.setAttribute("role", "dialog"); z.setAttribute("aria-label", "Journal de classe prévu");
    const h = document.createElement("h2"); h.textContent = "🗓 Prévu pour la " + (ETAT.classe || "…");
    const outils = document.createElement("div"); outils.className = "planning-outils";
    const sel = document.createElement("select"); sel.setAttribute("aria-label", "Classe");
    toutes.forEach(c => { const o = document.createElement("option"); o.value = o.textContent = c; if(c === ETAT.classe) o.selected = true; sel.append(o); });
    sel.addEventListener("change", () => { ETAT.classe = sel.value; h.textContent = "🗓 Prévu pour la " + ETAT.classe; charge(ETAT.classe); });
    const q = document.createElement("input"); q.type = "search"; q.placeholder = "Chercher : labo 7, évaluation, python…"; q.value = ETAT.question;
    q.setAttribute("aria-label", "Chercher dans le planning");
    q.addEventListener("input", () => { ETAT.question = q.value; dessine(); });
    const rl = document.createElement("button"); rl.type = "button"; rl.className = "btn vide"; rl.textContent = "↻"; rl.title = "Relire le planning maintenant";
    rl.addEventListener("click", () => charge(ETAT.classe, true));
    outils.append(sel, q, rl);
    const corps = document.createElement("div"); corps.id = "planning-corps"; corps.className = "rituel-corps"; corps.style.justifyContent = "flex-start";
    const pied = document.createElement("div"); pied.className = "rituel-pied";
    const f = document.createElement("button"); f.type = "button"; f.className = "btn vide"; f.textContent = "Fermer"; f.title = "Revenir à ce qu'on projetait (Esc)";
    f.addEventListener("click", ferme); pied.append(f);
    z.append(h, outils, corps, pied);
    (document.fullscreenElement || document.body).append(z);
    charge(ETAT.classe);
  }
  function ferme(){ const z = document.getElementById("planning"); if(z) z.remove(); }
  function bouton(){
    const b = document.createElement("button"); b.type = "button"; b.className = "btn vide"; b.textContent = "🗓 Prévu";
    b.title = "Le journal de classe prévu pour la classe : évaluations, révisions, séances à venir";
    b.addEventListener("click", () => ouvre());
    return b;
  }
  if(typeof document !== "undefined") document.addEventListener("keydown", e => {
    if(e.key === "Escape" && document.getElementById("planning")){ e.preventDefault(); e.stopImmediatePropagation(); ferme(); }
  }, true);

  return { annonces, cherche, dates, decoupe, jourDe, joli, ouvre, ferme, bouton };
})();
if(typeof module !== "undefined") module.exports = Planning;
