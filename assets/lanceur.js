(() => {
/* Le lanceur d'applis (Vincent, 27/11/2026) : la grille à 9 points des pages Google, à la même place (en haut à droite),
   pour que l'élève prenne ici le geste qu'il refera sur n'importe quelle page Google. En premier, « Mes cours » et la
   chouette de l'école : de n'importe où, il retrouve son cours. Ce n'est qu'une liste de liens : le poste et l'extension
   bloquent toujours ce que le mode du cours ferme.
   Une page le charge par son adresse absolue (Apps Script abîme un script écrit dans la page) :
     <script defer src="https://root75.github.io/campin-public/assets/lanceur.js"></script>
   Avec un <div data-lanceur-applis></div>, il se pose dedans (le bandeau du portail) ; sans, il flotte en haut à droite,
   à gauche de la cloche 🔔 quand la page en a une. */
if (document.getElementById("applis")) return;
const EXEC = "https://script.google.com/a/macros/arcampin.be/s/AKfycbyOPTaq-L1PuittB1rkkiL9OOtShFc2WpiD8H_pH_INaw9ePWenCzhlIPlHu4zBOgLk/exec";
// Le même ordre que la vraie grille Google d'un compte de l'école (capture de Vincent, 27/11/2026), « Mes cours » à la
// place de « Compte ». Icônes : celles de cette grille, détourées (assets/applis/). Ajouter ou retirer une appli = une ligne.
const ICO = "https://root75.github.io/campin-public/assets/applis/";
const APPLIS = [
  // « Mes cours » mène au portail, pour tout le monde (Vincent, 06/12/2026) : une seule cible. Le portail ouvre lui-même
  // le cours du jour, une fois par jour et dans un seul onglet ; ailleurs, l'élève le voit, son cours en premier.
  ["Mes cours", EXEC + "?vue=portail", "https://root75.github.io/campin-public/assets/logo-campin.png", "chouette"],
  ["Drive", "https://drive.google.com/", ICO + "drive.png"],
  ["Classroom", "https://classroom.google.com/", ICO + "classroom.png"],
  ["Docs", "https://docs.google.com/document/", ICO + "docs.png"],
  ["Sheets", "https://docs.google.com/spreadsheets/", ICO + "sheets.png"],
  ["Slides", "https://docs.google.com/presentation/", ICO + "slides.png"],
  ["Agenda", "https://calendar.google.com/", ICO + "agenda.png"],
  // Gmail ne marche pas pour les élèves et Gemini n'est pas pour eux (Vincent, 27/11/2026) : Forms et la recherche à leur place.
  ["Forms", "https://docs.google.com/forms/", "https://ssl.gstatic.com/images/branding/product/2x/forms_2020q4_48dp.png"],
  ["Recherche", "https://www.google.com/", "https://ssl.gstatic.com/images/branding/product/2x/googleg_48dp.png"]
];
// Les quatre applis Microsoft 365 du compte de l'école (Vincent, 28/11/2026) : la messagerie des élèves est Outlook, et
// leurs fichiers du labo sont dans OneDrive. Une rangée à part, sous la grille Google qui reste carrée. Icônes : celles de
// Microsoft (assets/applis/*.svg). OneDrive ouvre droit celui de l'école, sans passer par le choix d'un compte.
const MICROSOFT = [
  ["Outlook", "https://outlook.cloud.microsoft/mail/", ICO + "outlook.svg"],
  ["OneDrive", "https://arcampinbe-my.sharepoint.com/", ICO + "onedrive.svg"],
  ["Word", "https://word.cloud.microsoft/", ICO + "word.svg"],
  ["Excel", "https://excel.cloud.microsoft/", ICO + "excel.svg"]
];
// L'école (Vincent, 28/11/2026) : École en ligne quitte le haut du portail pour le menu. Une ligne entière, pas une tuile :
// elle dit que l'identifiant n'est pas celui de l'école. Un autre lien de l'école = une ligne de plus.
const ECOLE = [
  ["École en ligne", "http://arcampin.ecoleenligne.be/", ICO + "ecole-en-ligne.svg", "bulletin, journal de classe · autre identifiant"]
];
// Canva (Vincent, 06/12/2026) : les collègues le demandent, il est en bonne place dans le coin des enseignants. Ici, pour les
// élèves, une petite ligne tout en bas, sans mise en avant : qu'ils ne s'y jettent pas à la place du travail.
const AUTRES = [
  ["Canva", "https://www.canva.com/", ICO + "canva.svg", "affiches, présentations"]
];

const css = `
.applis{--g-fond:#e9eef6;--g-carte:#fff;--g-texte:#1f1f1f;--g-survol:#e8ebee;position:relative;flex:none;z-index:40}
.applis.flotte{position:fixed;top:10px;right:max(12px,env(safe-area-inset-right,0px))}
:root[data-theme="dark"] .applis{--g-fond:#1b1c1d;--g-carte:#282a2c;--g-texte:#e3e3e3;--g-survol:#37393b}
@media (prefers-color-scheme:dark){:root:not([data-theme="light"]) .applis.suit-systeme{--g-fond:#1b1c1d;--g-carte:#282a2c;--g-texte:#e3e3e3;--g-survol:#37393b}}
.applis-bouton{width:48px;height:48px;border-radius:50%;border:0;background:transparent;display:grid;place-items:center;cursor:pointer;
  color:var(--lanceur-icone,#5f6368);padding:0}
.applis.flotte .applis-bouton{background:var(--g-carte);box-shadow:0 1px 3px rgba(0,0,0,.25)}
.applis-bouton:hover,.applis-bouton[aria-expanded="true"]{background:rgba(127,140,170,.22)}
.applis-bouton svg{width:24px;height:24px;fill:currentColor}
.applis-panneau{position:absolute;right:0;top:54px;width:min(340px,calc(100vw - 24px));padding:8px;border-radius:28px;
  background:var(--g-fond);box-shadow:0 4px 8px 3px rgba(0,0,0,.15),0 1px 3px rgba(0,0,0,.3);max-height:calc(100vh - 70px);overflow-y:auto}
.applis-panneau[hidden]{display:none}
.applis-grille{list-style:none;margin:0;padding:14px 8px;border-radius:20px;background:var(--g-carte);display:grid;grid-template-columns:repeat(3,1fr);gap:4px}
.applis-grille.microsoft{grid-template-columns:repeat(4,1fr);gap:0;margin-top:8px;padding:8px}
.applis-grille a{display:flex;flex-direction:column;align-items:center;gap:8px;padding:12px 4px 10px;border-radius:16px;text-decoration:none;
  color:var(--g-texte);font:400 14px/1.2 "Google Sans",Roboto,Arial,sans-serif}
.applis-grille a:hover,.applis-grille a:focus-visible{background:var(--g-survol)}
.applis-grille.microsoft a{font-size:13px;padding:10px 0 8px}
.applis-grille img{width:40px;height:40px;object-fit:contain}
.applis-grille.microsoft img{width:44px;height:44px;margin:-2px 0}
.applis-ecole{list-style:none;margin:8px 0 0;padding:6px;border-radius:20px;background:var(--g-carte)}
.applis-ecole a{display:flex;align-items:center;gap:14px;padding:8px 10px;border-radius:14px;text-decoration:none;color:var(--g-texte);font:400 15px/1.2 "Google Sans",Roboto,Arial,sans-serif}
.applis-ecole a:hover,.applis-ecole a:focus-visible{background:var(--g-survol)}
.applis-ecole img{width:40px;height:40px;flex:none}
.applis-ecole small{display:block;font-size:12.5px;opacity:.75;margin-top:2px}
.applis-ecole.autres{background:transparent;margin-top:2px;padding:2px 6px}
.applis-ecole.autres a{font-size:13px;padding:4px 10px;gap:12px;opacity:.85}
.applis-ecole.autres img{width:24px;height:24px;margin:0 8px}
.applis-grille img.chouette{border-radius:50%;background:#fff;padding:2px}
@media print{.applis{display:none}}`;
const st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);

const ici = document.querySelector("[data-lanceur-applis]");
const boite = document.createElement("div");
boite.className = "applis" + (ici ? "" : " flotte suit-systeme");
const tuile = ([nom, url, ico, cl]) =>
  `<li><a target="_blank" rel="noopener" href="${url}"><img src="${ico}" alt="" width="40" height="40" loading="lazy"${cl ? ` class="${cl}"` : ""}>${nom}</a></li>`;
const ligne = ([nom, url, ico, detail]) =>
  `<li><a target="_blank" rel="noopener" href="${url}"><img src="${ico}" alt="" width="40" height="40" loading="lazy"><span>${nom}<small>${detail}</small></span></a></li>`;
const points = [6, 12, 18].flatMap(y => [6, 12, 18].map(x => `<circle cx="${x}" cy="${y}" r="2"/>`)).join("");
boite.innerHTML = `<button class="applis-bouton" id="applis" type="button" aria-label="Applications" title="Applications" aria-expanded="false" aria-controls="applis-panneau">
<svg viewBox="0 0 24 24" aria-hidden="true">${points}</svg></button>
<div class="applis-panneau" id="applis-panneau" hidden><ul class="applis-grille">${APPLIS.map(tuile).join("")}</ul>
<ul class="applis-grille microsoft" aria-label="Microsoft 365">${MICROSOFT.map(tuile).join("")}</ul>
<ul class="applis-ecole" aria-label="L'école">${ECOLE.map(ligne).join("")}</ul>
<ul class="applis-ecole autres" aria-label="Autres">${AUTRES.map(ligne).join("")}</ul></div>`;
(ici || document.body).appendChild(boite);

/* Sur une page de cours, la cloche 🔔 tient déjà le coin : le lanceur se range à sa gauche, centré sur elle.
   Mesuré sur le bouton rond de la cloche, pas sur toute la zone d'aide (Vincent, 08/12/2026 : « le menu gaufre se
   déplace de gauche à droite ») : la bulle « Tu as relu… » qui s'affiche au survol ou cloche allumée élargissait la zone
   et poussait la grille vers la gauche. Cloche cachée un moment : la grille garde sa dernière place. */
function range(){
  if (ici) return;
  const a = document.getElementById("aide"), b = document.getElementById("aide-btn") || a;
  const r = a && b && getComputedStyle(a).position === "fixed" ? b.getBoundingClientRect() : null;
  if (r && r.width) { boite.style.right = Math.round(innerWidth - r.left + 8) + "px"; boite.style.top = Math.round(Math.max(4, r.top + (r.height - 48) / 2)) + "px"; }
}
range(); addEventListener("resize", range); addEventListener("load", range);
{ const a = document.getElementById("aide"); if (a && typeof ResizeObserver === "function") new ResizeObserver(range).observe(a); }

/* Sur une page de cours, seulement les applis que le mode cours de ce cours laisse ouvrir (Vincent, 07/12/2026 : « le
   courrier Outlook ne doit pas être autorisé pendant le mode cours », exemple Python 03). La liste est celle du cadenas,
   pas-a-pas/sites.json (« toujours » + la ligne du cours) ; le cours se reconnaît au dossier de ses propres scripts
   (la page servie par Apps Script n'a pas l'adresse GitHub), relu dans pas-a-pas/cours.json. Un cours sans ligne dans
   sites.json n'a pas de cadenas : toutes les applis restent. Le vrai blocage reste celui de l'extension. */
const SITE = "https://root75.github.io/campin-public/";
function dossierDuCours(){
  for (const sc of document.querySelectorAll("script[src]")) {
    const m = /^https:\/\/root75\.github\.io\/campin-public\/([a-z0-9-]+)\/pas-a-pas\//.exec(sc.src);
    if (m && m[1] !== "pas-a-pas") return m[1] + "/pas-a-pas/";
  }
  return "";
}
/** Les domaines permis pendant le mode cours de cette page, ou null (pas une page de cours, ou cours sans cadenas). */
function sitesPermis(chemin, cours, sites){
  const ids = (cours && Array.isArray(cours.cours) ? cours.cours : []).filter(c => c && c.chemin === chemin).map(c => c.id);
  const lignes = ids.map(id => sites && sites.cours && sites.cours[id]).filter(Array.isArray);
  if (!chemin || !lignes.length) return null;
  return [].concat(sites.toujours || [], ...lignes).map(d => String(d).toLowerCase());
}
function permise(url, sites){
  let h; try { h = new URL(url).hostname.toLowerCase(); } catch (e) { return true; }
  return sites.some(d => h === d || h.endsWith("." + d));
}
globalThis.LanceurEssai = { sitesPermis, permise };
{ const chemin = dossierDuCours();
  if (chemin && typeof fetch === "function")
    Promise.all(["pas-a-pas/cours.json", "pas-a-pas/sites.json"].map(f => fetch(SITE + f).then(r => r.ok ? r.json() : null)))
      .then(([cours, sites]) => {
        const permis = sitesPermis(chemin, cours, sites); if (!permis) return;
        boite.querySelectorAll("#applis-panneau a").forEach(a => { if (!permise(a.href, permis)) a.parentElement.remove(); });
        boite.querySelectorAll("#applis-panneau ul").forEach(ul => { if (!ul.children.length) ul.remove(); });
      }).catch(() => {});
}

const b = boite.querySelector("#applis"), pan = boite.querySelector("#applis-panneau");
// Sur un écran étroit, le panneau se décale pour ne jamais sortir par la gauche.
const ouvre = o => { pan.hidden = !o; b.setAttribute("aria-expanded", String(o)); if (!o) return;
  pan.style.right = ""; const g = pan.getBoundingClientRect().left; if (g < 12) pan.style.right = (parseFloat(getComputedStyle(pan).right) - (12 - g)) + "px";
  pan.querySelector("a").focus(); };
b.addEventListener("click", e => { e.stopPropagation(); ouvre(pan.hidden); });
document.addEventListener("click", e => { if (!pan.hidden && !boite.contains(e.target)) ouvre(false); });
document.addEventListener("keydown", e => { if (e.key === "Escape" && !pan.hidden) { ouvre(false); b.focus(); } });
})();
