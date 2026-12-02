(() => {
/* « Plus tard cette année » (Vincent, 02/12/2026) : une petite vue qui dit à l'élève ce que sa classe fera encore, en
   quelques mots. Pas le cahier de matières, « un peu lourd pour eux » : cinq lignes au plus, écrites pour donner envie.
   - Le contenu est dans portail/annee.json, par année (1, 2, 3) : une ligne = une chose à venir ; faite, on la retire.
   - Le portail (portail.js) dit l'année de l'élève par l'évènement « portail-classe » ; sans classe (page publique,
     professeur), le panneau reste caché.
   Chargé par son adresse absolue, comme les autres scripts du portail. */
const SOURCE = "https://root75.github.io/campin-public/portail/annee.json";

/* ----- Ce qui se calcule sans page (vérifié par tests/annee.cjs). ----- */
/** Les lignes d'une année ("1", "2", "3") : cinq au plus, chacune avec son signe et ses quelques mots ; sinon rien. */
function lignesPour(t, annee){
  const l = t && t.annees && t.annees[annee];
  return (Array.isArray(l) ? l : []).filter(x => x && typeof x.quoi === "string" && x.quoi.trim() && x.quoi.length <= 90).slice(0, 5)
    .map(x => ({ signe: typeof x.signe === "string" ? x.signe : "", quoi: x.quoi.trim() }));
}
globalThis.AnneeEssai = { lignesPour };
if(typeof document === "undefined" || typeof fetch !== "function") return;

let fait = false;
function montre(){
  const classe = globalThis.PortailClasse, boite = document.getElementById("cette-annee"), liste = document.getElementById("cette-annee-liste");
  if(fait || !classe || !classe.annee || !boite || !liste) return;
  fait = true;
  fetch(SOURCE).then(r => r.ok ? r.json() : null).then(t => {
    const lignes = lignesPour(t, classe.annee); if(!lignes.length) return;
    liste.replaceChildren(...lignes.map(x => {
      const li = document.createElement("li"), s = document.createElement("span"), q = document.createElement("span");
      s.className = "signe"; s.setAttribute("aria-hidden", "true"); s.textContent = x.signe; q.textContent = x.quoi;
      li.append(s, q); return li;
    }));
    boite.hidden = false;
  }).catch(() => {});
}
document.addEventListener("portail-classe", montre);
montre();
})();
