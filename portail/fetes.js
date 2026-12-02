(() => {
/* La déco de fin d'année du portail (Vincent, 02/12/2026) : une guirlande tout en haut, trois petits sapins à côté du
   titre et un peu de neige, que l'élève peut couper.
   - Elle s'allume seule le 1er décembre et s'éteint seule après le 8 janvier, chaque année : rien à retirer à la main.
   - Elle ne gêne rien : la guirlande et les sapins ne reçoivent aucun clic et ne recouvrent aucun texte ; la neige tombe
     DERRIÈRE les cartes ; elle ne tombe pas quand un cours est ouvert pour la classe, ni sur un poste réglé pour réduire
     les animations.
   - Tout est dessiné ici, en SVG et en CSS : aucune image, aucune police, aucun fichier venu d'ailleurs.
   Chargé par son adresse absolue, comme les autres scripts du portail. Retirer la déco = retirer sa ligne de index.html. */

/* ----- Ce qui se calcule sans page (vérifié par tests/fetes.cjs). ----- */
/** Du 1er décembre au 8 janvier compris, quelle que soit l'année. */
function enFete(d){ const m = d.getMonth(), j = d.getDate(); return m === 11 || (m === 0 && j <= 8); }
/** Les flocons : toujours les mêmes, répartis sur la largeur ; { x en %, taille en px, durée et avance en s, dérive en px }. */
function flocons(n){
  return Array.from({ length: n }, (x, i) => {
    const duree = 18 + (i * 5) % 13;
    return { x: (i * 61 + 7) % 100, taille: 4 + (i % 3) * 1.5, duree, avance: (i * 3.7) % duree, derive: ((i * 37) % 61) - 30 };
  });
}
globalThis.FetesEssai = { enFete, flocons };

if(typeof document === "undefined") return;
if(!enFete(new Date()) || document.getElementById("fetes-style")) return;

const NS = "http://www.w3.org/2000/svg";
const AMPOULES = ["#d94a3d", "#f2b632", "#2e9e6b", "#3b82d6"];   // rouge, or, vert, bleu : lisibles sur fond clair et sombre
const STYLE = ":root{--fetes-fil:#6f7f9c;--fetes-sapin:#1f7a5a;--fetes-sapin2:#17604a;--fetes-tronc:#8a5a33;--fetes-sol:#ffffff;--fetes-sol-trait:#c5d1e3;--fetes-flocon:#8ea6cf}"
  + ":root[data-theme=dark]{--fetes-fil:#8494b3;--fetes-sapin:#3fae8c;--fetes-sapin2:#2f8f74;--fetes-tronc:#b98a5e;--fetes-sol:#e6edf9;--fetes-sol-trait:#e6edf9;--fetes-flocon:#ffffff}"
  + ".fetes-guirlande{position:absolute;top:0;left:0;width:100%;height:26px;pointer-events:none;display:block}"
  + ".fetes-page{padding-top:30px!important}"
  + ".fetes-titre{position:relative;padding-right:132px;min-height:56px}"
  + ".fetes-sapins{position:absolute;right:0;bottom:0;width:120px;height:64px;pointer-events:none}"
  + ".fetes-neige{position:fixed;inset:0;z-index:-1;overflow:hidden;pointer-events:none}"
  + ".fetes-neige i{position:absolute;top:-12px;border-radius:50%;background:var(--fetes-flocon);opacity:.7;animation:fetes-chute linear infinite}"
  + "@keyframes fetes-chute{to{transform:translate(var(--fetes-derive),calc(100vh + 24px))}}"
  + "@media (max-width:820px){.fetes-titre{padding-right:84px;min-height:42px}.fetes-sapins{width:76px;height:41px}#fetes-bouton{order:5}}"
  + "@media (prefers-reduced-motion:reduce){.fetes-neige,#fetes-bouton{display:none!important}}"
  + "@media print{.fetes-guirlande,.fetes-sapins,.fetes-neige,#fetes-bouton{display:none!important}}";

function svg(nom, attributs, parent){
  const e = document.createElementNS(NS, nom);
  for(const k of Object.keys(attributs || {})) e.setAttribute(k, attributs[k]);
  if(parent) parent.append(e);
  return e;
}

/** La guirlande : un fil qui pend, quatre ampoules par feston, répété sur toute la largeur. */
function guirlande(){
  const L = 120, s = svg("svg", { class: "fetes-guirlande", "aria-hidden": "true", focusable: "false" });
  const motif = svg("pattern", { id: "fetes-feston", width: L, height: 26, patternUnits: "userSpaceOnUse" }, svg("defs", {}, s));
  svg("path", { d: `M0 3 Q${L / 2} 19 ${L} 3`, fill: "none", stroke: "var(--fetes-fil)", "stroke-width": 1.4 }, motif);
  AMPOULES.forEach((couleur, i) => {
    const t = (2 * i + 1) / 8, x = L * t, y = 3 + 32 * t * (1 - t);   // un point du fil (courbe de Bézier ci-dessus)
    svg("rect", { x: x - 1.6, y: y - .4, width: 3.2, height: 2.6, rx: .6, fill: "var(--fetes-fil)" }, motif);
    svg("ellipse", { cx: x, cy: y + 6, rx: 3.1, ry: 4.3, fill: couleur }, motif);
  });
  svg("rect", { width: "100%", height: 26, fill: "url(#fetes-feston)" }, s);
  return s;
}

/** Un sapin : trois étages, un tronc ; `boules` = de petites lumières aux couleurs de la guirlande, et une étoile. */
function sapin(parent, cx, bas, h, l, couleur, boules){
  const y = p => bas - h * p, etage = (demi, y1, y2) => `${cx - l * demi},${y(y1)} ${cx + l * demi},${y(y1)} ${cx},${y(y2)}`;
  svg("rect", { x: cx - l * .07, y: y(.14), width: l * .14, height: h * .14 + 2, fill: "var(--fetes-tronc)" }, parent);
  for(const [demi, y1, y2] of [[.5, .14, .62], [.38, .42, .84], [.26, .68, 1]])
    svg("polygon", { points: etage(demi, y1, y2), fill: couleur, stroke: couleur, "stroke-width": 2, "stroke-linejoin": "round" }, parent);
  if(!boules) return;
  [[-.2, .24], [.14, .3], [-.05, .52], [.12, .56], [-.02, .78]].forEach(([dx, p], i) =>
    svg("circle", { cx: cx + l * dx, cy: y(p), r: 1.9, fill: AMPOULES[(i + 1) % AMPOULES.length], stroke: "#fff", "stroke-width": .5 }, parent));
  const e = y(1) - 1, branche = (r, a) => `${cx + r * Math.sin(a)},${e - r * Math.cos(a)}`;
  svg("polygon", { points: Array.from({ length: 10 }, (x, i) => branche(i % 2 ? 2.1 : 5, i * Math.PI / 5)).join(" "), fill: AMPOULES[1] }, parent);
}

/** Trois petits sapins sur un peu de neige, à droite du titre. */
function sapins(){
  const s = svg("svg", { class: "fetes-sapins", viewBox: "0 0 120 64", "aria-hidden": "true", focusable: "false" });
  svg("path", { d: "M2 62 Q30 50 62 55 Q96 49 118 62 Z", fill: "var(--fetes-sol)", stroke: "var(--fetes-sol-trait)", "stroke-width": 1 }, s);
  sapin(s, 26, 56, 30, 24, "var(--fetes-sapin2)");
  sapin(s, 96, 57, 36, 28, "var(--fetes-sapin2)");
  sapin(s, 60, 58, 46, 36, "var(--fetes-sapin)", true);
  return s;
}

function neige(){
  const couche = document.createElement("div"); couche.className = "fetes-neige"; couche.setAttribute("aria-hidden", "true");
  for(const f of flocons(14)){
    const i = document.createElement("i");
    i.style.cssText = `left:${f.x}%;width:${f.taille}px;height:${f.taille}px;animation-duration:${f.duree}s;animation-delay:-${f.avance}s;--fetes-derive:${f.derive}px`;
    couche.append(i);
  }
  return couche;
}

function pose(){
  const style = document.createElement("style"); style.id = "fetes-style"; style.textContent = STYLE; document.head.append(style);
  const page = document.querySelector(".page"), titre = document.getElementById("bonjour"), theme = document.getElementById("theme");
  if(page){ page.classList.add("fetes-page"); document.body.prepend(guirlande()); }
  if(titre && titre.parentElement){ titre.parentElement.classList.add("fetes-titre"); titre.parentElement.append(sapins()); }

  // La neige : coupée d'un clic, et le choix reste dans ce navigateur ; jamais pendant un cours ouvert pour la classe.
  const couche = neige(), bouton = document.createElement("button"), seance = document.getElementById("maintenant");
  let coupee = false; try { coupee = localStorage.getItem("portail-neige") === "non"; } catch(e) {}
  bouton.type = "button"; bouton.id = "fetes-bouton"; bouton.className = "pastille";
  const regle = () => {
    const cours = !!seance && !seance.hidden;
    couche.hidden = coupee || cours; bouton.hidden = cours;
    bouton.textContent = coupee ? "❄ Remettre la neige" : "❄ Couper la neige";
  };
  bouton.addEventListener("click", () => { coupee = !coupee; try { localStorage.setItem("portail-neige", coupee ? "non" : "oui"); } catch(e) {} regle(); });
  if(seance && typeof MutationObserver === "function") new MutationObserver(regle).observe(seance, { attributes: true, attributeFilter: ["hidden"] });
  regle();
  document.body.prepend(couche);
  if(theme) theme.after(bouton);
}
if(document.readyState === "loading") document.addEventListener("DOMContentLoaded", pose); else pose();
})();
