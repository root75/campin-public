(() => {
/* Les décos de saison du portail (Vincent, 02/12/2026) : une guirlande tout en haut, un petit dessin à côté du titre et,
   pour deux d'entre elles, quelque chose qui tombe doucement (neige, confettis) et que l'élève peut couper.
   - Chacune s'allume et s'éteint seule, chaque année, à ses dates (table SAISONS) : rien à poser ni à retirer à la main.
     Hors de ces dates, la page ne garde aucune trace du script.
   - Elles ne gênent rien : aucun clic pris, aucun texte recouvert ; ce qui tombe passe DERRIÈRE les cartes, ne tombe pas
     quand un cours est ouvert pour la classe, ni sur un poste réglé pour réduire les animations.
   - Tout est dessiné ici, en SVG et en CSS : aucune image, aucune police, aucun fichier venu d'ailleurs.
   Le portail le charge par son adresse absolue ; « Le coin des enseignants » aussi, avec data-chute="non" (rien ne tombe).
   Retirer les décos d'une page = retirer sa ligne <script>. Ajouter une saison = une ligne dans SAISONS et son dessin. */
const moi = typeof document !== "undefined" ? document.currentScript : null;

/* ----- Ce qui se calcule sans page (vérifié par tests/saisons.cjs). ----- */
/** Le dimanche de Pâques d'une année (calcul de Meeus) : le carnaval se compte à partir de lui. */
function paques(a){
  const g = a % 19, c = Math.floor(a / 100), h = (c - Math.floor(c / 4) - Math.floor((8 * c + 13) / 25) + 19 * g + 15) % 30;
  const i = h - Math.floor(h / 28) * (1 - Math.floor(29 / (h + 1)) * Math.floor((21 - g) / 11));
  const j = (a + Math.floor(a / 4) + i + 2 - c + Math.floor(c / 4)) % 7, l = i - j, m = 3 + Math.floor((l + 40) / 44);
  return new Date(a, m - 1, l + 28 - 31 * Math.floor(m / 4));
}
const jours = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const cle = d => (d.getMonth() + 1) * 100 + d.getDate();
/** Les saisons, dans l'ordre où elles se cherchent : la première qui contient le jour l'emporte.
 *  `du` et `au` (mois × 100 + jour, compris) pour les dates fixes ; `quand` pour le carnaval, qui bouge avec Pâques. */
const SAISONS = [
  { id: "fetes", nom: "les fêtes de fin d'année", du: 1201, au: 1231, guirlande: "ampoules", chute: "neige" },
  // « Bonne année » (Vincent, 25/12/2026) : les deux premières semaines de janvier, celles où l'on se retrouve et se le souhaite.
  { id: "nouvelan", nom: "la nouvelle année", du: 101, au: 117, guirlande: "fanions", couleurs: ["#f2b632", "#3b82d6", "#8ea6cf", "#f2b632", "#3b82d6"] },
  { id: "halloween", nom: "Halloween", du: 1020, au: 1102, guirlande: "fanions", couleurs: ["#e8741a", "#6b3fa0", "#2f2a3a", "#e8741a", "#6b3fa0"] },
  // Carnaval : de sept jours avant le Mardi gras (Pâques − 47) au dimanche de la Laetare (Pâques − 21).
  { id: "carnaval", nom: "le carnaval", quand: d => { const p = paques(d.getFullYear()), j = jours(d, 0); return j >= jours(p, -54) && j <= jours(p, -21); },
    guirlande: "fanions", chute: "confettis" },
  { id: "printemps", nom: "le printemps", du: 320, au: 430, guirlande: "fleurs" },
  { id: "vacances", nom: "bientôt les grandes vacances", du: 615, au: 705, guirlande: "fanions", couleurs: ["#f2b632", "#1fa3b5", "#ef6f5c", "#f2b632", "#1fa3b5"] },
];
/** La saison d'un jour, ou null. Une période qui passerait le Nouvel An s'écrirait du > au (1220 ▸ 105). */
function saisonDu(d){
  const k = cle(d);
  return SAISONS.find(s => s.quand ? s.quand(d) : s.du <= s.au ? k >= s.du && k <= s.au : k >= s.du || k <= s.au) || null;
}
/** Ce qui tombe : toujours les mêmes, répartis sur la largeur ; { x en %, taille en px, durée et avance en s, dérive en px }. */
function flocons(n){
  return Array.from({ length: n }, (x, i) => {
    const duree = 18 + (i * 5) % 13;
    return { x: (i * 61 + 7) % 100, taille: 4 + (i % 3) * 1.5, duree, avance: (i * 3.7) % duree, derive: ((i * 37) % 61) - 30 };
  });
}
globalThis.SaisonsEssai = { paques, saisonDu, flocons, SAISONS };

if(typeof document === "undefined") return;
const aujourdHui = new Date();
/* Le portail des élèves porte tout janvier sa mise en page d'hiver (data-hiver="oui" ▸ data-saison="hiver", portail/index.html) ;
   la déco du moment (« Bonne année ») s'y pose par-dessus, sans changer ce repère. */
const HIVER = moi?.dataset.hiver === "oui" && aujourdHui.getMonth() === 0;
if(HIVER) document.documentElement.dataset.saison = "hiver";
const SAISON = saisonDu(aujourdHui);
if(!SAISON || document.getElementById("deco-style")) return;

const NS = "http://www.w3.org/2000/svg";
const VIVES = ["#d94a3d", "#f2b632", "#2e9e6b", "#3b82d6", "#8e5bd1"];   // rouge, or, vert, bleu, violet : lisibles sur fond clair et sombre
const SOMBRE = "--deco-fil:#8494b3;--deco-sapin:#3fae8c;--deco-sapin2:#2f8f74;--deco-tronc:#b98a5e;--deco-neige:#e6edf9;--deco-neige-trait:#e6edf9;"
  + "--deco-flocon:#ffffff;--deco-herbe:#3d8a55;--deco-tige:#5fbf7f;--deco-encre:#f1f5fc;--deco-mer:#5aa9e6;--deco-ombre:#0e1830";
const STYLE = ":root{--deco-fil:#6f7f9c;--deco-sapin:#1f7a5a;--deco-sapin2:#17604a;--deco-tronc:#8a5a33;--deco-neige:#ffffff;--deco-neige-trait:#c5d1e3;"
  + "--deco-flocon:#8ea6cf;--deco-herbe:#8fcf8a;--deco-tige:#2e8b57;--deco-encre:#14233f;--deco-mer:#3b82d6;--deco-ombre:#3a1d00}"
  + `:root[data-theme=dark]{${SOMBRE}}@media (prefers-color-scheme:dark){:root:not([data-theme]){${SOMBRE}}}`
  + ".deco-guirlande{position:absolute;top:0;left:0;width:100%;height:26px;pointer-events:none;display:block}"
  + ".deco-page{padding-top:30px!important}"
  + ".deco-titre{position:relative;padding-right:132px;min-height:56px}"
  + ".deco-scene{position:absolute;right:0;bottom:0;width:120px;height:64px;pointer-events:none}"
  // La carte d'accueil d'hiver du portail a ses propres marges : le titre y laisse la même place au dessin.
  + ":root[data-saison=hiver] .deco-titre{padding-right:148px}:root[data-saison=hiver] .deco-scene{right:10px;bottom:6px}"
  + ".deco-chute{position:fixed;inset:0;z-index:-1;overflow:hidden;pointer-events:none}"
  + ".deco-chute i{position:absolute;top:-14px;opacity:.7;animation:deco-tombe linear infinite}"
  + "@keyframes deco-tombe{to{transform:translate(var(--deco-derive),calc(100vh + 28px))}}"
  + "@media (max-width:820px){.deco-titre{padding-right:84px;min-height:42px}.deco-scene{width:76px;height:41px}#deco-bouton{order:5}:root[data-saison=hiver] .deco-titre{padding-right:94px}}"
  + "@media (max-width:340px){:root[data-saison=hiver] .deco-scene{display:none}:root[data-saison=hiver] .deco-titre{padding-right:0}}"
  + "@media (prefers-reduced-motion:reduce){.deco-chute,#deco-bouton{display:none!important}}"
  + "@media print{.deco-guirlande,.deco-scene,.deco-chute,#deco-bouton{display:none!important}}";

function svg(nom, attributs, parent){
  const e = document.createElementNS(NS, nom);
  for(const k of Object.keys(attributs || {})) e.setAttribute(k, attributs[k]);
  if(parent) parent.append(e);
  return e;
}

/* ----- La guirlande : un fil qui pend, quatre choses accrochées par feston, répété sur toute la largeur. ----- */
const ACCROCHE = {
  ampoules(m, x, y, c){ svg("rect", { x: x - 1.6, y: y - .4, width: 3.2, height: 2.6, rx: .6, fill: "var(--deco-fil)" }, m); svg("ellipse", { cx: x, cy: y + 6, rx: 3.1, ry: 4.3, fill: c }, m); },
  fanions(m, x, y, c){ svg("polygon", { points: `${x - 6.5},${y - .5} ${x + 6.5},${y - .5} ${x},${y + 12.5}`, fill: c, stroke: c, "stroke-width": 1, "stroke-linejoin": "round" }, m); },
  fleurs(m, x, y, c, i){
    if(i % 2){ svg("ellipse", { cx: x, cy: y + 4.5, rx: 2.6, ry: 5, fill: "var(--deco-tige)", transform: `rotate(${i % 4 === 1 ? 24 : -24} ${x} ${y})` }, m); return; }
    for(let p = 0; p < 5; p++){ const a = p * 2 * Math.PI / 5; svg("circle", { cx: x + 3.3 * Math.sin(a), cy: y + 5.5 - 3.3 * Math.cos(a), r: 2.5, fill: c }, m); }
    svg("circle", { cx: x, cy: y + 5.5, r: 1.9, fill: "#f2b632" }, m);
  },
};
function guirlande(saison){
  const L = 120, s = svg("svg", { class: "deco-guirlande", "aria-hidden": "true", focusable: "false" });
  const couleurs = saison.couleurs || (saison.guirlande === "fleurs" ? ["#e86a9a", "", "#8e5bd1", ""] : VIVES);
  // Un motif de deux festons quand les couleurs ne tombent pas juste sur quatre accroches : elles alternent d'un feston à l'autre.
  const festons = couleurs.length % 4 ? 2 : 1;
  const motif = svg("pattern", { id: "deco-feston", width: L * festons, height: 26, patternUnits: "userSpaceOnUse" }, svg("defs", {}, s));
  for(let f = 0; f < festons; f++){
    svg("path", { d: `M${L * f} 3 Q${L * f + L / 2} 19 ${L * f + L} 3`, fill: "none", stroke: saison.guirlande === "fleurs" ? "var(--deco-tige)" : "var(--deco-fil)", "stroke-width": 1.4 }, motif);
    for(let i = 0; i < 4; i++){
      const t = (2 * i + 1) / 8, n = f * 4 + i;   // un point du fil (courbe de Bézier ci-dessus)
      ACCROCHE[saison.guirlande](motif, L * f + L * t, 3 + 32 * t * (1 - t), couleurs[n % couleurs.length], n);
    }
  }
  svg("rect", { width: "100%", height: 26, fill: "url(#deco-feston)" }, s);
  return s;
}

/* ----- Le petit dessin à droite du titre (120 × 64), un par saison. ----- */
const sol = (s, fill, trait) => svg("path", { d: "M2 62 Q30 50 62 55 Q96 49 118 62 Z", fill, stroke: trait || fill, "stroke-width": 1 }, s);
function sapin(parent, cx, bas, h, l, couleur, boules){
  const y = p => bas - h * p, etage = (demi, y1, y2) => `${cx - l * demi},${y(y1)} ${cx + l * demi},${y(y1)} ${cx},${y(y2)}`;
  svg("rect", { x: cx - l * .07, y: y(.14), width: l * .14, height: h * .14 + 2, fill: "var(--deco-tronc)" }, parent);
  for(const [demi, y1, y2] of [[.5, .14, .62], [.38, .42, .84], [.26, .68, 1]])
    svg("polygon", { points: etage(demi, y1, y2), fill: couleur, stroke: couleur, "stroke-width": 2, "stroke-linejoin": "round" }, parent);
  if(!boules) return;
  [[-.2, .24], [.14, .3], [-.05, .52], [.12, .56], [-.02, .78]].forEach(([dx, p], i) =>
    svg("circle", { cx: cx + l * dx, cy: y(p), r: 1.9, fill: VIVES[(i + 1) % 4], stroke: "#fff", "stroke-width": .5 }, parent));
  const e = y(1) - 1, branche = (r, a) => `${cx + r * Math.sin(a)},${e - r * Math.cos(a)}`;
  svg("polygon", { points: Array.from({ length: 10 }, (x, i) => branche(i % 2 ? 2.1 : 5, i * Math.PI / 5)).join(" "), fill: VIVES[1] }, parent);
}
function citrouille(s, cx, cy, rx, ry, visage){
  svg("path", { d: `M${cx - 1} ${cy - ry + 1} q-1 -6 4 -7`, fill: "none", stroke: "var(--deco-tige)", "stroke-width": 2.6, "stroke-linecap": "round" }, s);
  svg("ellipse", { cx, cy, rx, ry, fill: "#e8741a" }, s);
  for(const k of [.34, .7]) svg("ellipse", { cx, cy, rx: rx * k, ry: ry * .96, fill: "none", stroke: "#c75a10", "stroke-width": 1 }, s);
  if(!visage) return;
  const o = "var(--deco-ombre)", u = rx / 16;
  svg("polygon", { points: `${cx - 8 * u},${cy - 2 * u} ${cx - 3 * u},${cy - 2 * u} ${cx - 5.5 * u},${cy - 7 * u}`, fill: o }, s);
  svg("polygon", { points: `${cx + 8 * u},${cy - 2 * u} ${cx + 3 * u},${cy - 2 * u} ${cx + 5.5 * u},${cy - 7 * u}`, fill: o }, s);
  svg("path", { d: `M${cx - 9 * u} ${cy + 3 * u} l3.6 ${3 * u} l3.6 ${-3 * u} l3.6 ${3 * u} l3.6 ${-3 * u} l3.6 ${3 * u} q-9 ${7 * u} -18 ${-3 * u}z`.replace(/l3\.6/g, "l" + 3.6 * u), fill: o }, s);
}
function ballon(s, cx, cy, rx, ry, c){
  svg("path", { d: `M${cx} ${cy + ry + 2} Q${cx + (cx < 60 ? 8 : cx > 60 ? -8 : 3)} ${cy + ry + 16} 60 61`, fill: "none", stroke: "var(--deco-fil)", "stroke-width": 1 }, s);
  svg("polygon", { points: `${cx - 2.4},${cy + ry + 3} ${cx + 2.4},${cy + ry + 3} ${cx},${cy + ry - 1}`, fill: c }, s);
  svg("ellipse", { cx, cy, rx, ry, fill: c }, s);
  svg("ellipse", { cx: cx - rx * .35, cy: cy - ry * .4, rx: rx * .2, ry: ry * .28, fill: "#fff", opacity: .55 }, s);
}
function tulipe(s, cx, bas, h, c){
  const y = bas - h;
  svg("path", { d: `M${cx} ${bas} L${cx} ${y + 4}`, stroke: "var(--deco-tige)", "stroke-width": 2, "stroke-linecap": "round" }, s);
  svg("path", { d: `M${cx} ${bas - 2} q-9 -3 -8 -${h * .45} q7 4 8 ${h * .3}z M${cx} ${bas - 2} q9 -3 8 -${h * .38} q-7 4 -8 ${h * .25}z`, fill: "var(--deco-tige)" }, s);
  svg("path", { d: `M${cx - 6} ${y - 8} L${cx - 3} ${y - 3} L${cx} ${y - 9} L${cx + 3} ${y - 3} L${cx + 6} ${y - 8} Q${cx + 7} ${y + 4} ${cx} ${y + 5} Q${cx - 7} ${y + 4} ${cx - 6} ${y - 8}Z`, fill: c, stroke: c, "stroke-width": 1, "stroke-linejoin": "round" }, s);
}
const SCENE = {
  fetes(s){ sol(s, "var(--deco-neige)", "var(--deco-neige-trait)"); sapin(s, 26, 56, 30, 24, "var(--deco-sapin2)"); sapin(s, 96, 57, 36, 28, "var(--deco-sapin2)"); sapin(s, 60, 58, 46, 36, "var(--deco-sapin)", true); },
  // « Bonne année » et le millésime, trois petites gerbes de feu d'artifice autour.
  nouvelan(s){
    [[8, 11, 6, "#f2b632"], [112, 10, 7, "#3b82d6"], [100, 50, 5, "#d94a3d"], [20, 52, 4, "#2e9e6b"]].forEach(([cx, cy, r, c]) => {
      for(let i = 0; i < 8; i++){ const a = i * Math.PI / 4; svg("path", { d: `M${cx + r * .35 * Math.cos(a)} ${cy + r * .35 * Math.sin(a)} L${cx + r * Math.cos(a)} ${cy + r * Math.sin(a)}`, stroke: c, "stroke-width": 1.6, "stroke-linecap": "round" }, s); }
    });
    const mot = (y, taille, texte, fill) => { svg("text", { x: 60, y, "text-anchor": "middle", "font-size": taille, "font-weight": 800, "font-family": "inherit", fill }, s).textContent = texte; };
    mot(25, 12.5, "Bonne année", "var(--deco-encre)"); mot(53, 27, String(aujourdHui.getFullYear()), "#f2b632");
  },
  halloween(s){
    sol(s, "var(--deco-herbe)"); citrouille(s, 26, 51, 10, 8); citrouille(s, 97, 52, 11, 9); citrouille(s, 61, 46, 17, 14, true);
    // Une chauve-souris, au-dessus.
    svg("path", { d: "M84 17 q4 -7 8 -1 l2 -3 l2 3 q4 -6 8 1 q-4 -2 -6 2 q-2 -3 -4 0 q-2 -3 -4 0 q-2 -4 -6 -2z", fill: "var(--deco-encre)" }, s);
  },
  carnaval(s){
    [[14, 12, 0], [44, 6, 1], [78, 9, 2], [108, 14, 3], [20, 44, 4], [102, 50, 1], [36, 58, 3], [86, 60, 0]].forEach(([x, y, c], i) =>
      svg("rect", { x, y, width: 4, height: 2.6, rx: .6, fill: VIVES[c], transform: `rotate(${i * 40} ${x + 2} ${y + 1.3})` }, s));
    ballon(s, 30, 24, 10, 12, VIVES[0]); ballon(s, 91, 26, 10, 12, VIVES[3]); ballon(s, 60, 17, 12, 14, VIVES[1]);
  },
  printemps(s){
    sol(s, "var(--deco-herbe)"); tulipe(s, 28, 57, 22, "#e86a9a"); tulipe(s, 94, 58, 26, "#8e5bd1"); tulipe(s, 60, 58, 34, "#f2b632");
  },
  vacances(s){
    for(let i = 0; i < 8; i++){ const a = i * Math.PI / 4; svg("path", { d: `M${92 + 13 * Math.cos(a)} ${18 + 13 * Math.sin(a)} L${92 + 17 * Math.cos(a)} ${18 + 17 * Math.sin(a)}`, stroke: "#f2b632", "stroke-width": 2, "stroke-linecap": "round" }, s); }
    svg("circle", { cx: 92, cy: 18, r: 9.5, fill: "#f2b632" }, s);
    svg("path", { d: "M42 14 L42 48", stroke: "var(--deco-tronc)", "stroke-width": 1.6, "stroke-linecap": "round" }, s);
    svg("polygon", { points: "45,16 45,44 64,44", fill: "#fff", stroke: "var(--deco-neige-trait)", "stroke-width": 1, "stroke-linejoin": "round" }, s);
    svg("polygon", { points: "39,20 39,44 26,44", fill: "#ef6f5c", stroke: "#ef6f5c", "stroke-width": 1, "stroke-linejoin": "round" }, s);
    svg("path", { d: "M22 48 L68 48 L60 57 L30 57 Z", fill: "var(--deco-tronc)", stroke: "var(--deco-tronc)", "stroke-width": 1.5, "stroke-linejoin": "round" }, s);
    for(const [y, o] of [[56, .9], [61, .55]]) svg("path", { d: `M2 ${y} q7 -5 14 0 t14 0 t14 0 t14 0 t14 0 t14 0 t14 0 t14 0 L118 64 L2 64Z`, fill: "var(--deco-mer)", opacity: o }, s);
  },
};
function scene(saison){
  const s = svg("svg", { class: "deco-scene", viewBox: "0 0 120 64", "aria-hidden": "true", focusable: "false" });
  SCENE[saison.id](s);
  return s;
}

/* ----- Ce qui tombe : la neige des fêtes, les confettis du carnaval. ----- */
const CHUTE = { neige: { signe: "❄", quoi: "la neige" }, confettis: { signe: "🎉", quoi: "les confettis" } };
function chute(quoi){
  const couche = document.createElement("div"); couche.className = "deco-chute"; couche.setAttribute("aria-hidden", "true");
  flocons(14).forEach((f, n) => {
    const i = document.createElement("i"), confetti = quoi === "confettis";
    i.style.cssText = `left:${f.x}%;width:${confetti ? f.taille + 2 : f.taille}px;height:${confetti ? f.taille - 1 : f.taille}px;animation-duration:${f.duree}s;animation-delay:-${f.avance}s;--deco-derive:${f.derive}px;`
      + (confetti ? `background:${VIVES[n % VIVES.length]};border-radius:1px;rotate:${n * 37}deg` : "background:var(--deco-flocon);border-radius:50%");
    couche.append(i);
  });
  return couche;
}

function pose(){
  const style = document.createElement("style"); style.id = "deco-style"; style.textContent = STYLE; document.head.append(style);
  if(!HIVER) document.documentElement.dataset.saison = SAISON.id;
  const page = document.querySelector(".page"), titre = document.querySelector(".page h1"), theme = document.getElementById("theme");
  if(page){ page.classList.add("deco-page"); document.body.prepend(guirlande(SAISON)); }
  if(titre && titre.parentElement){ titre.parentElement.classList.add("deco-titre"); titre.parentElement.append(scene(SAISON)); }
  if(!SAISON.chute || (moi && moi.dataset.chute === "non")) return;

  // Ce qui tombe se coupe d'un clic, et le choix reste dans ce navigateur ; jamais pendant un cours ouvert pour la classe.
  const mots = CHUTE[SAISON.chute], couche = chute(SAISON.chute), bouton = document.createElement("button"), seance = document.getElementById("maintenant");
  let coupee = false; try { coupee = localStorage.getItem("portail-neige") === "non"; } catch(e) {}
  bouton.type = "button"; bouton.id = "deco-bouton"; bouton.className = "pastille";
  const regle = () => {
    const cours = !!seance && !seance.hidden;
    couche.hidden = coupee || cours; bouton.hidden = cours;
    bouton.textContent = `${mots.signe} ${coupee ? "Remettre" : "Couper"} ${mots.quoi}`;
  };
  bouton.addEventListener("click", () => { coupee = !coupee; try { localStorage.setItem("portail-neige", coupee ? "non" : "oui"); } catch(e) {} regle(); });
  if(seance && typeof MutationObserver === "function") new MutationObserver(regle).observe(seance, { attributes: true, attributeFilter: ["hidden"] });
  regle();
  document.body.prepend(couche);
  if(theme) theme.after(bouton);
}
if(document.readyState === "loading") document.addEventListener("DOMContentLoaded", pose); else pose();
})();
