(() => {
/* La couleur du portail, au choix de l'élève (Vincent, 02/12/2026) : un bouton « 🎨 Couleur » à côté de « Mode sombre »
   ouvre six pastilles ; celle qu'il choisit colore le titre, les ronds des portes, les boutons, les liens et les
   titres de rubrique de son portail.
   - Le choix reste dans son navigateur (profil Chrome), jamais sur le serveur : `localStorage`, `portail-couleur`.
   - Chaque couleur a sa version claire et sa version sombre, toutes deux lisibles : tests/couleur.cjs calcule les
     contrastes (texte sur fond, texte sur bouton) et refuse une couleur sous 4,5 pour 1.
   - Le portail seulement : les cours et les révisions gardent leurs couleurs.
   Chargé par son adresse absolue, comme les autres scripts du portail. */

/** id, nom lu à l'élève, accent en clair, accent en sombre, texte posé sur l'accent en sombre (en clair : blanc).
 *  La première est celle de la page, sans rien changer : le bleu de l'école en clair, l'or en sombre. */
const COULEURS = [
  { id: "ecole", nom: "Les couleurs de l'école", clair: "#1f4e79", sombre: "#ffbe2e", sur: "#1a1400" },
  { id: "vert", nom: "Vert", clair: "#17694c", sombre: "#6fdc9f", sur: "#06281a" },
  { id: "turquoise", nom: "Turquoise", clair: "#0b6674", sombre: "#62d5e8", sur: "#04262c" },
  { id: "violet", nom: "Violet", clair: "#5b3a9e", sombre: "#c9b0ff", sur: "#1f1040" },
  { id: "framboise", nom: "Framboise", clair: "#a3245a", sombre: "#ff9fc6", sur: "#3d0a22" },
  { id: "orange", nom: "Orange", clair: "#9a4410", sombre: "#ffa868", sur: "#351600" },
];
globalThis.CouleurEssai = { COULEURS };
if(typeof document === "undefined" || document.getElementById("couleur-style")) return;

const racine = document.documentElement, autres = COULEURS.slice(1);
const STYLE = autres.map(c => `:root[data-couleur=${c.id}]{--accent:${c.clair};--sur-accent:#ffffff}`
    + `:root[data-theme=dark][data-couleur=${c.id}]{--accent:${c.sombre};--sur-accent:${c.sur}}`).join("")
  + COULEURS.map(c => `.couleur-choix[data-c=${c.id}]{background:${c.clair}}:root[data-theme=dark] .couleur-choix[data-c=${c.id}]{background:${c.sombre}}`).join("")
  // Une couleur choisie doit se voir tout de suite, dès le haut de la page (Vincent, 02/12/2026 : « le choix des couleurs ne
  // fonctionne pas » ; mesuré : sur le portail d'un élève, seuls deux contours d'icône et de petits liens changeaient avant
  // de défiler). Le titre, « Mon portail », les titres de rubrique et les ronds des deux portes prennent donc la couleur.
  // Sans choix (les couleurs de l'école), la page reste telle quelle.
  + ":root[data-couleur] .page h1,:root[data-couleur] .page h2,:root[data-couleur] .marque b{color:var(--accent)}"
  + ":root[data-couleur] .porte .rond{background:var(--accent);border-color:var(--accent)}:root[data-couleur] .porte .rond svg{stroke:var(--sur-accent)}"
  // Les pastilles s'ouvrent sous le bouton, par-dessus la page : le bandeau ne bouge pas, la grille à 9 points reste à sa place.
  + "#couleur{position:relative;display:inline-flex}"
  + "#couleurs{position:absolute;top:calc(100% + 8px);right:0;z-index:6;display:flex;gap:8px;padding:10px 12px;border-radius:14px;"
  + "background:var(--carte);border:1px solid var(--trait);box-shadow:0 6px 18px rgba(10,20,45,.18)}"
  + ".couleur-choix{width:30px;height:30px;border-radius:50%;border:2px solid var(--carte);box-shadow:0 0 0 1px var(--trait);padding:0;cursor:pointer}"
  + ".couleur-choix[aria-pressed=true]{box-shadow:0 0 0 3px var(--texte)}"
  // Sur un téléphone, deux rangées de trois : le bouton n'est plus au bord gauche du bandeau, six de front dépassaient la page.
  + "@media (max-width:820px){#couleur{order:5}#couleurs{right:auto;left:0}}@media (max-width:480px){#couleurs{flex-wrap:wrap;width:132px}}@media print{#couleur{display:none!important}}";

function pose(){
  const theme = document.getElementById("theme"); if(!theme) return;
  const style = document.createElement("style"); style.id = "couleur-style"; style.textContent = STYLE; document.head.append(style);
  const boite = document.createElement("span"), bouton = document.createElement("button"), groupe = document.createElement("span");
  boite.id = "couleur";
  bouton.type = "button"; bouton.id = "couleur-bouton"; bouton.className = "pastille"; bouton.textContent = "🎨 Couleur"; bouton.setAttribute("aria-expanded", "false"); bouton.setAttribute("aria-controls", "couleurs");
  groupe.id = "couleurs"; groupe.hidden = true; groupe.setAttribute("role", "group"); groupe.setAttribute("aria-label", "La couleur de mon portail");
  const choix = COULEURS.map(c => {
    const b = document.createElement("button"); b.type = "button"; b.className = "couleur-choix"; b.dataset.c = c.id; b.title = c.nom; b.setAttribute("aria-label", c.nom);
    b.addEventListener("click", () => { applique(c.id); try { localStorage.setItem("portail-couleur", c.id); } catch(e) {} });
    groupe.append(b); return b;
  });
  function applique(id){
    const c = autres.find(x => x.id === id);
    if(c) racine.dataset.couleur = c.id; else delete racine.dataset.couleur;
    for(const b of choix) b.setAttribute("aria-pressed", String(b.dataset.c === (c ? c.id : "ecole")));
  }
  let garde = ""; try { garde = localStorage.getItem("portail-couleur") || ""; } catch(e) {}
  applique(garde);
  const ouvre = oui => { groupe.hidden = !oui; bouton.setAttribute("aria-expanded", String(oui)); };
  bouton.addEventListener("click", () => ouvre(groupe.hidden));
  // Un clic ailleurs ou la touche Esc referme les pastilles.
  document.addEventListener("click", e => { if(!groupe.hidden && !boite.contains(e.target)) ouvre(false); });
  document.addEventListener("keydown", e => { if(e.key === "Escape" && !groupe.hidden){ ouvre(false); bouton.focus(); } });
  boite.append(bouton, groupe); theme.after(boite);
}
if(document.readyState === "loading") document.addEventListener("DOMContentLoaded", pose); else pose();
})();
