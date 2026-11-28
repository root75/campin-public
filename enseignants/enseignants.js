/* Le coin des enseignants : la page se remplit depuis liens.json (une ligne = un lien). Aucun serveur, aucune identité.
   Tout est écrit par textContent : un lien mal saisi dans liens.json ne peut pas glisser de code dans la page. */
(function(){
  const racine = document.documentElement, bouton = document.getElementById("theme");
  let garde = ""; try { garde = localStorage.getItem("enseignants-theme") || ""; } catch(e) {}
  const sombre = () => racine.dataset.theme ? racine.dataset.theme === "dark" : matchMedia("(prefers-color-scheme:dark)").matches;
  function theme(t){ if(t) racine.dataset.theme = t; bouton.textContent = sombre() ? "Mode clair" : "Mode sombre"; }
  theme(garde === "dark" || garde === "light" ? garde : "");
  bouton.hidden = false;
  bouton.addEventListener("click", () => { const t = sombre() ? "light" : "dark"; theme(t); try { localStorage.setItem("enseignants-theme", t); } catch(e) {} });

  const date = document.getElementById("date");
  const jour = new Date().toLocaleDateString("fr-BE", { weekday:"long", day:"numeric", month:"long", year:"numeric" });
  date.textContent = jour.charAt(0).toUpperCase() + jour.slice(1); date.hidden = false;

  const el = (nom, classe, texte) => { const e = document.createElement(nom); if(classe) e.className = classe; if(texte) e.textContent = texte; return e; };
  // Seules les adresses http(s) deviennent des liens : rien d'autre ne doit pouvoir s'ouvrir depuis liens.json.
  const sure = a => /^https?:\/\//.test(String(a || ""));
  function tuile(l){
    const a = el("a", "lien"); a.href = l.adresse; a.target = "_blank"; a.rel = "noopener";
    const rond = el("span", "rond"); rond.setAttribute("aria-hidden", "true");
    if(l.ico && /^[a-z0-9-]+\.(svg|png)$/.test(l.ico)){ const i = el("img"); i.src = "../assets/applis/" + l.ico; i.alt = ""; i.width = 28; i.height = 28; rond.append(i); }
    else rond.textContent = l.signe || "🔗";
    a.append(rond, el("b", "", l.nom), el("span", "", l.quoi || ""));
    const li = el("li"); li.append(a); return li;
  }
  function affiche(donnees){
    const blocs = document.getElementById("blocs"), morceaux = [];
    (donnees.blocs || []).forEach((b, n) => {
      const liens = (b.liens || []).filter(l => l && l.nom && sure(l.adresse));
      if(!liens.length) return;
      const s = el("section", "bloc"), h = el("h2", "", b.titre), ul = el("ul", "liens");
      h.id = "bloc-" + (n + 1); s.setAttribute("aria-labelledby", h.id);
      ul.append(...liens.map(tuile)); s.append(h, ul); morceaux.push(s);
    });
    if(!morceaux.length) throw new Error("aucun lien");
    blocs.style.cssText = "display:flex;flex-direction:column;gap:22px";
    blocs.replaceChildren(...morceaux);
  }
  fetch("liens.json", { cache: "no-cache" }).then(r => { if(!r.ok) throw new Error(r.status); return r.json(); }).then(affiche)
    .catch(() => { document.getElementById("panne").hidden = false; });
})();
