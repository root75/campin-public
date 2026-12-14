/* Réponses attendues, pour le professeur seulement (Vincent, 06/12/2026 : « c'est quoi le mot ? »).
   Le tableau les montre dans un volet replié tout en bas (son écran peut être vu par les élèves) : bloc par bloc,
   chaque version de la question (règle anti-recopie : l'élève n'en voit qu'une) et ce qu'elle attend.
   Rien n'est écrit à la main : la fiche du cours (fiche.js, et preuves.json pour les questions corrigées par le
   serveur) est lue dans un cadre isolé (iframe sandbox, sans accès au tableau ni au compte), qui renvoie ses
   questions en données simples. Aucune page élève ne charge ce fichier.
   Ce que chaque type de question attend :
     qcm → c[0] (la bonne réponse est toujours la première) ; saisie → regle.egal / exact (sinon « juste ») ;
     trous → les mots, dans l'ordre ; code → q.solution (un programme modèle, facultatif) puis « juste » ;
     q.pourProf (facultatif) = la réponse à montrer quand la page corrige par une fonction (ok) ;
     enquete (champs) → les champs à relever, non corrigés ; rapport → la case à cocher. */
(function(racine){
"use strict";

/* Exécuté DANS le cadre isolé, après la fiche : BLOCS → données simples. Sa source est copiée telle quelle
   dans le cadre (toString) : rien d'extérieur. Même fusion des versions que blocVu() de blocs.js. */
function serialiseFiche(){
  var simple = function(h){ return String(h == null ? "" : h); };
  var codes = function(h){ var l = [], re = /<pre class="code">([\s\S]*?)<\/pre>/g, m; while((m = re.exec(simple(h)))) l.push(m[1]); return l; };
  var lv = null;
  var remplace = function(o){
    if(typeof o === "string") return lv ? o.replace(/\{([DKR])\}/g, function(_, x){ return lv[x.toLowerCase()]; }) : o;
    if(Array.isArray(o)) return o.map(remplace);
    if(o && typeof o === "object"){ var r = {}; Object.keys(o).forEach(function(k){ r[k] = remplace(o[k]); }); return r; }
    return o;
  };
  var question = function(q){
    if(!q) return null;
    var r = q.regle || {};
    return {
      type: q.type || "", serveur: !!q.serveur, q: simple(q.q),
      c: Array.isArray(q.c) ? q.c.map(simple) : null,
      regle: { egal: r.egal || null, exact: r.exact || null, contient: r.contient || null, motif: r.motif ? String(r.motif) : null },
      fonction: typeof q.ok === "function",
      mots: Array.isArray(q.mots) ? q.mots.map(simple) : null, phrase: q.phrase ? simple(q.phrase) : "",
      juste: simple(q.juste), solution: q.solution ? simple(q.solution) : "",
      pourProf: q.pourProf ? simple(q.pourProf) : "",
      champs: Array.isArray(q.champs) ? q.champs.map(function(c){ return simple(c.nom || c.cle); }) : null,
      confirmation: simple(q.confirmation), depart: q.depart ? simple(q.depart) : ""
    };
  };
  var blocs = (typeof BLOCS !== "undefined" ? BLOCS : []).map(function(B, i){
    var n = 1 + (B.variantes || []).length, versions = [];
    for(var v = 1; v <= n; v++){
      lv = typeof VIES_V !== "undefined" ? (B.cle === "vies" ? VIES_V[v-1] : VIES_V[0]) : null;
      var V = remplace(Object.assign({}, B, v > 1 ? B.variantes[v-2] : {}));
      versions.push({ programmes: codes((V.avant || "") + (V.extra || "")), q: question(V.q) });   // le programme montré : sous les cases (extra) ou dans la consigne en tête (avant, Python 03 depuis le 14/12/2026)
    }
    return { n: i + 1, titre: simple(B.titre), partie: simple(B.partie), versions: versions };
  });
  return { cours: typeof COURS !== "undefined" ? COURS : "", preuves: typeof PREUVES !== "undefined" ? PREUVES : "", blocs: blocs };
}

/* Ce que la question attend, lisible d'un coup d'œil. */
function attendu(q){
  if(!q) return { mot: "", note: "Pas de question à ce bloc." };
  var r = q.regle || {}, liste = r.egal || r.exact;
  if(q.solution) return { code: q.solution, note: q.juste };
  if(q.pourProf) return { mot: q.pourProf, note: q.juste };
  if(q.type === "qcm" && q.c && q.c.length) return { mot: q.c[0], note: q.juste };
  if(q.type === "trous" && q.mots) return { mot: q.mots.join(" · "), note: q.phrase ? "Puis une phrase libre, non corrigée : " + q.phrase : q.juste };
  if(q.type === "saisie" || q.type === "redaction"){
    if(liste && liste.length) return { mot: String(liste[0]), autres: liste.slice(1).map(String), note: q.juste };
    if(r.contient) return { mot: "doit contenir : " + [].concat(r.contient).join(" / "), note: q.juste };
    if(r.motif) return { mot: "", note: (q.juste ? q.juste + " — " : "") + "réponse libre, contrôlée par le motif : " + r.motif };
    return { mot: "", note: q.juste || "Réponse libre, contrôlée par la page." };
  }
  if(q.champs) return { champs: q.champs, note: "À recopier depuis son écran : non corrigé." };
  if(q.type === "rapport") return { mot: "", note: "Une case à cocher" + (q.confirmation ? " : « " + q.confirmation + " »" : ".") };
  if(q.type === "code") return { mot: "", note: (q.juste || "") + " (le programme doit passer le test de la page)" };
  return { mot: "", note: q.juste || "" };
}

/* preuves.json (questions corrigées par le serveur) : la liste des versions d'un bloc remplace sa question. */
function avecPreuves(donnees, preuves){
  if(!preuves || !Array.isArray(preuves.blocs)) return donnees;
  donnees.blocs.forEach(function(b, i){
    var liste = preuves.blocs[i];
    if(!liste || !liste.length || !b.versions[0].q || !b.versions[0].q.serveur) return;
    var prog = b.versions[0].programmes;
    b.versions = liste.map(function(x){
      var r = x.regle || {};
      return { programmes: prog, q: { type: x.type || "", q: String(x.q || ""), c: x.c || null,
        regle: { egal: r.egal || null, exact: r.exact || null, contient: r.contient || null, motif: r.motif || null },
        mots: x.mots || null, juste: String(x.juste || ""), champs: null, solution: "" } };
    });
  });
  return donnees;
}

/* La fiche, lue dans un cadre isolé. Les fonctions du moteur sont neutralisées : la fiche ne démarre pas. */
function lire(urlFiche, delai){
  return new Promise(function(ok, ko){
    var cadre = document.createElement("iframe"), fini = false;
    cadre.setAttribute("sandbox", "allow-scripts");
    cadre.setAttribute("aria-hidden", "true"); cadre.tabIndex = -1;
    cadre.style.cssText = "position:absolute;width:0;height:0;border:0;visibility:hidden";
    var fin = function(f, x){ if(fini) return; fini = true; removeEventListener("message", recu); clearTimeout(t); cadre.remove(); f(x); };
    var recu = function(e){ if(e.source === cadre.contentWindow && e.data && e.data.reponsesProf) fin(ok, e.data.reponsesProf); };
    var t = setTimeout(function(){ fin(ko, new Error("la fiche ne répond pas")); }, delai || 10000);
    addEventListener("message", recu);
    cadre.srcdoc = '<!doctype html><meta charset="utf-8"><script>'
      + 'window.onerror=function(){return true};window.affiche=function(){};'
      + '["editeur","ordre","trace","ligneFautive","demarre"].forEach(function(n){window[n]=function(){}});'
      + '<\/script><script src="' + String(urlFiche).replace(/"/g, "&quot;") + '"><\/script><script>'
      + 'var d;try{d=(' + serialiseFiche.toString() + ')()}catch(e){d={erreur:String(e&&e.message||e),blocs:[]}}'
      + 'parent.postMessage({reponsesProf:d},"*");<\/script>';
    document.body.append(cadre);
  });
}

var CACHE = Object.create(null);
function charger(urlDossier){
  if(!CACHE[urlDossier]) CACHE[urlDossier] = lire(urlDossier + "fiche.js?r=" + Date.now()).then(function(d){
    if(!d.blocs || !d.blocs.length) throw new Error(d.erreur || "aucun bloc lu");
    if(!d.preuves) return d;
    return fetch(d.preuves).then(function(r){ return r.ok ? r.json() : null; }).catch(function(){ return null; })
      .then(function(p){ return avecPreuves(d, p); });
  });
  CACHE[urlDossier].catch(function(){ delete CACHE[urlDossier]; });
  return CACHE[urlDossier];
}

var el = function(tag, cls, t){ var n = document.createElement(tag); if(cls) n.className = cls; if(t != null) n.textContent = t; return n; };
var net = function(h){ return String(h || "").replace(/<br\s*\/?>/gi, " ").replace(/<[^>]+>/g, "").replace(/&nbsp;/g, " ")
  .replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&amp;/g, "&").replace(/\s+/g, " ").trim(); };

/* Bloc par bloc ; chaque version sur une ligne : sa question (et son programme, s'il distingue les versions), puis l'attendu. */
function dessiner(zone, d){
  zone.replaceChildren();
  d.blocs.forEach(function(b){
    var art = el("div", "rp-bloc"); art.dataset.bloc = b.n;
    art.append(el("h3", null, "Bloc " + b.n + " — " + net(b.titre)));
    var memeQ = b.versions.every(function(v){ return v.q && b.versions[0].q && net(v.q.q) === net(b.versions[0].q.q); });
    var ol = el("ol", "rp-versions");
    b.versions.forEach(function(v, k){
      var li = el("li"), a = attendu(v.q);
      if(b.versions.length > 1) li.append(el("span", "rp-v", "V" + (k + 1)));
      var q = el("span", "rp-q", v.q ? net(v.q.q) : ""); li.append(q);
      if(b.versions.length > 1 && memeQ && v.programmes.length) li.append(el("code", "rp-prog", v.programmes[0].replace(/\n/g, " ⏎ ")));
      if(a.mot) li.append(el("b", "rp-mot", a.mot));
      if(a.autres && a.autres.length) li.append(el("span", "rp-autres", "accepté aussi : " + a.autres.join(" · ")));
      if(a.champs) li.append(el("span", "rp-champs", a.champs.map(net).join(" · ")));
      if(a.code) li.append(el("pre", "rp-code", a.code));
      if(a.note && net(a.note) !== a.mot) li.append(el("span", "rp-note", net(a.note)));
      ol.append(li);
    });
    art.append(ol); zone.append(art);
  });
}

var api = { serialiseFiche: serialiseFiche, attendu: attendu, avecPreuves: avecPreuves, charger: charger, dessiner: dessiner };
racine.ReponsesProf = api;
if(typeof module !== "undefined") module.exports = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
