/* Les mots croisés ensemble, côté tableau du professeur (Vincent, 07/12/2026 : « j'aimerais qu'ils soient tous actifs :
   ensemble au tableau ils décrochent plus que s'ils essaient eux-mêmes »).
   Chaque élève remplit la grille de la leçon sur son poste (pas-a-pas/sequence-eleve.js) ; ici, la grille de la classe
   se remplit au fur et à mesure, et « Prénom a trouvé MOT » défile. Lecture toutes les 6 s (motsCroisesClasse dans
   Code.gs). « Arrêter sur les postes » referme la grille chez les élèves.
   Utilisation : MotsCroisesEnsemble.ouvre({ classes, grille, base, serveur, erreur }) ;
   serveur(fn, ...args) rend une promesse (google.script.run, ou la démo du tableau). */
(function(){
  const LECTURE = 6000;
  const el = (tag, cls, t) => { const n = document.createElement(tag); if(cls) n.className = cls; if(t != null) n.textContent = t; return n; };
  const css = `
#mc-ensemble{position:fixed;inset:0;z-index:1000;overflow:auto;background:#fffdf7;color:#1f2a33;padding:16px clamp(12px,2vw,32px);font-family:inherit}
#mc-ensemble .mce-tete{display:flex;flex-wrap:wrap;gap:8px 16px;align-items:center;justify-content:space-between;margin-bottom:12px}
#mc-ensemble h2{margin:0;font-size:clamp(1.4rem,2.6vw,2.2rem)}
#mc-ensemble .mce-compte{font-size:1.25rem;font-weight:700}
#mc-ensemble .mce-boutons{display:flex;gap:8px;flex-wrap:wrap}
#mc-ensemble .mce-corps{display:grid;grid-template-columns:minmax(0,auto) minmax(18rem,1fr);gap:24px;align-items:start}
@media (max-width:900px){#mc-ensemble .mce-corps{grid-template-columns:1fr}}
#mc-ensemble .mce-grille{display:grid;grid-template-columns:repeat(var(--colonnes),minmax(1.6rem,2.6rem));gap:3px}
#mc-ensemble .mce-case{position:relative;aspect-ratio:1;border:2px solid #1f2a33;background:#fff;display:grid;place-items:center;font-weight:800;font-size:clamp(1rem,1.8vw,1.6rem);text-transform:uppercase}
#mc-ensemble .mce-case.mce-trouvee{background:#d8efd9}
#mc-ensemble .mce-case.mce-neuve{animation:mce-flash 2.5s ease-out}
@keyframes mce-flash{0%{background:#ffd54d}100%{background:#d8efd9}}
#mc-ensemble .mce-num{position:absolute;top:1px;left:3px;font-size:.6rem;font-weight:700}
#mc-ensemble .mce-cote{display:grid;gap:16px}
#mc-ensemble .mce-fil{list-style:none;margin:0;padding:0;display:grid;gap:6px;font-size:1.2rem}
#mc-ensemble .mce-fil li{padding:6px 10px;border-radius:8px;background:#f0ece0}
#mc-ensemble .mce-fil li:first-child{background:#ffe9a8;font-weight:700}
#mc-ensemble .mce-indices{margin:0;padding-left:1.2rem;display:grid;gap:4px}
#mc-ensemble .mce-indices li.mce-ok{color:#2e6b34}
#mc-ensemble .mce-indices small{color:#5b6873}
#mc-ensemble h3{margin:0 0 6px;font-size:1.1rem}
#mc-ensemble .mce-onglets button[aria-pressed="true"]{outline:3px solid #e3a922}`;

  let ouvert = null;
  function charge(base){
    const script = src => new Promise((oui, non) => { if(window.GrilleMotsCroises) return oui(); const s = document.createElement("script"); s.src = src; s.onload = oui; s.onerror = non; document.head.append(s); });
    return Promise.all([fetch(base + "mots-croises/grilles.json").then(r => r.ok ? r.json() : Promise.reject(new Error("grilles.json"))), script(base + "mots-croises/grille.js")])
      .then(([d]) => d.grilles || {});
  }

  /** Ce que la classe a trouvé, mis en forme : pour chaque mot, qui l'a trouvé d'abord et combien l'ont ; le fil des trouvailles. */
  function resume(eleves){
    const parMot = {}, fil = [];
    (eleves || []).forEach(e => Object.keys(e.mots || {}).forEach(m => {
      const t = Number(e.mots[m]) || 0;
      fil.push({ t, prenom: e.prenom, mot: m });
      const x = parMot[m] || (parMot[m] = { premier: e.prenom, t, n: 0 });
      x.n++; if(t < x.t){ x.t = t; x.premier = e.prenom; }
    }));
    fil.sort((a, b) => b.t - a.t || a.prenom.localeCompare(b.prenom));
    return { parMot, fil, eleves: (eleves || []).length };
  }

  function ouvre(o){
    ferme(false);
    if(!document.getElementById("mc-ensemble-style")){ const s = el("style"); s.id = "mc-ensemble-style"; s.textContent = css; document.head.append(s); }
    const z = el("section"); z.id = "mc-ensemble"; z.setAttribute("role", "dialog"); z.setAttribute("aria-label", "Mots croisés de la classe");
    const tete = el("div", "mce-tete"), titre = el("h2", null, "🧩 Les mots croisés de la classe"), compte = el("p", "mce-compte", "La grille arrive…");
    const boutons = el("div", "mce-boutons"), corps = el("div", "mce-corps");
    const btn = (t, cls, f, aide) => { const b = el("button", "btn" + (cls ? " " + cls : ""), t); b.type = "button"; if(aide) b.title = aide; b.addEventListener("click", f); boutons.append(b); return b; };
    const etat = { classe: o.classes[0], vus: new Set(), minuterie: 0, mots: null, z };
    ouvert = etat;
    if(o.classes.length > 1){
      const onglets = el("div", "mce-boutons mce-onglets");
      o.classes.forEach(c => { const b = el("button", "btn vide", c); b.type = "button"; b.setAttribute("aria-pressed", String(c === etat.classe));
        b.addEventListener("click", () => { etat.classe = c; etat.vus = new Set(); onglets.querySelectorAll("button").forEach(x => x.setAttribute("aria-pressed", String(x === b))); lis(); });
        onglets.append(b); });
      tete.append(onglets);
    }
    btn("⏹ Arrêter sur les postes", "", () => { o.serveur("arreterMotsCroises", o.classes).then(() => ferme(false), o.erreur); }, "La grille disparaît des postes ; ce tableau se ferme");
    btn("Masquer", "vide", () => ferme(false), "Fermer cet affichage ; les élèves continuent sur leur poste (le bouton « Mots croisés ensemble » le rouvre)");
    tete.prepend(titre); tete.append(compte, boutons);
    z.append(tete, corps);
    (document.fullscreenElement || document.body).append(z);

    charge(o.base).then(g => {
      if(ouvert !== etat) return;
      const def = g[o.grille]; if(!def) throw new Error("Grille inconnue : " + o.grille);
      const grille = GrilleMotsCroises.construit(def.mots, o.grille);
      etat.mots = grille.mots;
      const zg = el("div", "mce-grille"); zg.style.setProperty("--colonnes", grille.largeur);
      const cases = new Map();
      grille.mots.forEach(m => { m.cases = []; for(let i = 0; i < m.mot.length; i++){
        const x = m.sens === "h" ? m.x + i : m.x, y = m.sens === "h" ? m.y : m.y + i, k = x + "," + y;
        let c = cases.get(k);
        if(!c){ c = { x, y, lettre: m.mot[i], boite: el("div", "mce-case") }; c.boite.style.gridColumn = x + 1; c.boite.style.gridRow = y + 1; cases.set(k, c); zg.append(c.boite); }
        if(i === 0 && !c.boite.querySelector(".mce-num")) c.boite.append(el("span", "mce-num", m.numero));
        m.cases.push(c);
      } });
      const cote = el("div", "mce-cote"), fil = el("ol", "mce-fil"), hz = el("ol", "mce-indices"), vt = el("ol", "mce-indices");
      const bloc = (t, n) => { const d = el("div"); d.append(el("h3", null, t), n); return d; };
      grille.mots.forEach(m => { m.li = el("li"); m.li.value = m.numero; (m.sens === "h" ? hz : vt).append(m.li); });
      cote.append(bloc("Qui vient de trouver", fil), bloc("Horizontalement →", hz), bloc("Verticalement ↓", vt));
      corps.append(zg, cote);
      Object.assign(etat, { fil, cases, titre: def.titre });
      titre.textContent = "🧩 " + (def.titre || "Les mots croisés") + " : la grille de la classe";
      lis();
    }).catch(e => { compte.textContent = "La grille ne se charge pas."; o.erreur(e); });

    function dessine(r){
      if(r.ferme){ compte.textContent = "Grille refermée sur les postes."; return; }
      const s = resume(r.eleves), total = etat.mots.length, trouves = etat.mots.filter(m => s.parMot[m.mot]).length;
      compte.textContent = trouves + " mot" + (trouves > 1 ? "s" : "") + " sur " + total + " · " + s.eleves + " élève" + (s.eleves > 1 ? "s" : "") + " en ont trouvé";
      etat.mots.forEach(m => {
        const x = s.parMot[m.mot];
        m.li.className = x ? "mce-ok" : "";
        m.li.replaceChildren(document.createTextNode(m.indice + " (" + m.mot.length + ") "));
        if(x) m.li.append(el("b", null, "✓ " + m.mot), el("small", null, " " + x.premier + (x.n > 1 ? " et " + (x.n - 1) + " autre" + (x.n > 2 ? "s" : "") : "")));
        if(x) m.cases.forEach(c => {
          if(c.boite.classList.contains("mce-trouvee")) return;
          c.boite.classList.add("mce-trouvee", "mce-neuve"); c.boite.append(document.createTextNode(c.lettre));
          setTimeout(() => c.boite.classList.remove("mce-neuve"), 2600);
        });
      });
      etat.fil.replaceChildren(...(s.fil.length ? s.fil.slice(0, 8).map(f => el("li", null, f.prenom + " a trouvé " + f.mot))
        : [el("li", null, "Personne pour l'instant : à vous de jouer !")]));
    }
    function lis(){
      clearTimeout(etat.minuterie);
      if(ouvert !== etat || !etat.mots) return;
      const classe = etat.classe;
      o.serveur("motsCroisesClasse", classe).then(r => { if(ouvert === etat && classe === etat.classe) dessine(r); }, o.erreur)
        .then(() => { if(ouvert === etat && !document.hidden) etat.minuterie = setTimeout(lis, LECTURE); else if(ouvert === etat) etat.minuterie = setTimeout(lis, LECTURE * 3); });
    }
  }

  function ferme(){
    if(!ouvert) return;
    clearTimeout(ouvert.minuterie); ouvert.z.remove(); ouvert = null;
  }

  const api = { ouvre, ferme, resume };
  if(typeof window !== "undefined") window.MotsCroisesEnsemble = api;
  if(typeof module !== "undefined") module.exports = api;
})();
