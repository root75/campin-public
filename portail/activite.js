(() => {
/* L'activité du jour du portail (Vincent, 28/11/2026) : un jour « Deux minutes de clavier », le lendemain « Une question
   d'avant » (03/12/2026), et ainsi de suite, week-end compris. « Le mot du jour », lui, a quitté cette alternance
   (Vincent, 31/12/2026 : « un mot de vocabulaire à trouver », à côté de l'énigme) : un mot par jour d'école, replié en
   une ligne sous l'énigme du jour, avec un accès direct aux mots croisés du cours d'où il vient.
   - Clavier : l'élève recopie des phrases de son cours pendant deux minutes (portail/clavier.json). La lenteur au clavier
     freine toutes les classes ; c'est aussi une occupation calme pour celui qui a fini.
   - Mot du jour : une définition, il retrouve le mot (les mots des mots croisés, mots-croises/grilles.json).
   - Une question d'avant : une question du quiz « je révise » d'un cours déjà fait par la classe, à choix, avec
     l'explication après la réponse (portail/questions.json, écrit par outils/questions-du-jour.cjs). Révision espacée.
   Rien n'est coté ni envoyé : seul le record de frappe reste dans ce navigateur.
   Le portail (portail.js) dit l'année et les cours de l'élève par l'évènement « portail-classe » ; sans lui (page
   publique), toutes les années sont proposées. Chargé par son adresse absolue, comme les autres scripts du portail. */
const SITE = "https://root75.github.io/campin-public/";
const CLAVIER = SITE + "portail/clavier.json", GRILLES = SITE + "mots-croises/grilles.json", QUESTIONS = SITE + "portail/questions.json";
const ORDRE = ["clavier", "question"];
const DUREE = 120, ESSAIS_MOT = 3;

/* ----- Ce qui se calcule sans page (vérifié par tests/activite.cjs). ----- */
/** Le rang du jour : le nombre de jours depuis le lundi 31/08/2026, week-end compris. */
function rangJour(d){ return Math.round((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(2026, 7, 31)) / 864e5); }
/** Le rang du jour d'école, pour le mot du jour : cinq par semaine depuis le lundi 31/08/2026 ; samedi et dimanche gardent
 *  le vendredi (comme l'énigme du jour). */
function rangEcole(d){
  const j = new Date(d.getFullYear(), d.getMonth(), d.getDate()), s = j.getDay();
  if(s === 6) j.setDate(j.getDate() - 1); else if(s === 0) j.setDate(j.getDate() - 2);
  const jours = rangJour(j), semaines = Math.floor(jours / 7);
  return semaines * 5 + (jours - semaines * 7);
}
/** Le clavier, puis une question d'avant, et on recommence. */
function activiteDuJour(rang){ return ORDRE[((rang % ORDRE.length) + ORDRE.length) % ORDRE.length]; }
/** L'activité qui suit (celle de demain). */
function suivante(quoi){ return ORDRE[(ORDRE.indexOf(quoi) + 1) % ORDRE.length]; }
/** Un mélange toujours le même pour une même graine : tous les postes d'une classe voient la même chose le même jour. */
function melange(liste, graine){
  const t = Array.isArray(liste) ? liste.slice() : [];
  let a = (Number(graine) || 0) + 0x9e3779b9 >>> 0;
  const hasard = () => { a = a + 0x6d2b79f5 >>> 0; let x = Math.imul(a ^ a >>> 15, 1 | a); x = x + Math.imul(x ^ x >>> 7, 61 | x) ^ x; return ((x ^ x >>> 14) >>> 0) / 4294967296; };
  for(let i = t.length - 1; i > 0; i--){ const j = Math.floor(hasard() * (i + 1)); [t[i], t[j]] = [t[j], t[i]]; }
  return t;
}
/** Un mot comme on le compare : sans majuscules, accents, espaces ni ponctuation. */
function normalise(t){ return String(t == null ? "" : t).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]/g, ""); }
/** Les phrases à taper pour une année ("1", "2", "3") ; année inconnue ▸ toutes. Une phrase vide ou trop longue est écartée. */
function phrasesPour(t, annee){
  const par = t && t.phrases && typeof t.phrases === "object" ? t.phrases : {};
  const bonnes = l => (Array.isArray(l) ? l : []).filter(p => typeof p === "string" && p.trim() === p && p.length >= 8 && p.length <= 90);
  const miennes = bonnes(par[annee]);
  return miennes.length ? miennes : Object.keys(par).sort().flatMap(k => bonnes(par[k]));
}
/** Les mots du jour possibles : ceux des cours de la classe ; à défaut ceux de son année ; à défaut tous. Un mot ne revient
 *  pas deux fois (plusieurs cours partagent « trace » ou « SyntaxError »). */
function motsPour(t, annee, cours){
  const grilles = t && t.grilles && typeof t.grilles === "object" ? t.grilles : {};
  const tous = Object.keys(grilles).flatMap(id => (Array.isArray(grilles[id].mots) ? grilles[id].mots : [])
    .filter(m => m && typeof m.mot === "string" && normalise(m.mot).length >= 3 && typeof m.indice === "string" && m.indice.trim())
    .map(m => ({ mot: m.mot, indice: m.indice.trim(), cours: id, titre: String(grilles[id].titre || ""), niveau: String(grilles[id].niveau || ""),
      revision: typeof grilles[id].revision === "string" ? grilles[id].revision : "" })));
  const sans = l => { const vus = new Set(); return l.filter(m => !vus.has(normalise(m.mot)) && vus.add(normalise(m.mot))); };
  const duCours = sans(tous.filter(m => Array.isArray(cours) && cours.includes(m.cours)));
  if(duCours.length >= 5) return duCours;
  const annees = sans(tous.filter(m => annee && m.niveau === String(annee)));
  return annees.length ? annees : sans(tous);
}
/** Le mot d'un jour d'école (rangEcole) : la liste, mélangée une fois pour toutes, avance d'un mot par jour d'école. */
function motDu(mots, rang){ const l = melange(mots, 7); return l.length ? l[((rang % l.length) + l.length) % l.length] : null; }
/** Les questions possibles : celles des cours de la classe ; à défaut celles de son année ; à défaut toutes. */
function questionsPour(t, annee, cours){
  const par = t && t.cours && typeof t.cours === "object" ? t.cours : {};
  const toutes = Object.keys(par).flatMap(id => (Array.isArray(par[id].questions) ? par[id].questions : [])
    .filter(q => q && typeof q.q === "string" && q.q && Array.isArray(q.c) && q.c.length >= 2)
    .map(q => Object.assign({}, q, { cours: id, titre: String(par[id].titre || ""), niveau: String(par[id].niveau || ""),
      revision: typeof par[id].revision === "string" ? par[id].revision : "" })));
  const duCours = toutes.filter(q => Array.isArray(cours) && cours.includes(q.cours));
  if(duCours.length >= 5) return duCours;
  const annees = toutes.filter(q => annee && q.niveau === String(annee));
  return annees.length ? annees : toutes;
}
/** La question d'un jour : même principe que le mot, une question de plus à chaque jour « question ». */
function questionDu(questions, rang){ const l = melange(questions, 11); return l.length ? l[((Math.floor(rang / ORDRE.length) % l.length) + l.length) % l.length] : null; }
/** Ce qui est tapé, comparé à la phrase : combien de caractères justes depuis le début, où est la première faute (-1 :
 *  aucune), et si la phrase est finie. L'apostrophe courbe et l'espace insécable valent leurs touches du clavier. */
function compare(cible, tape){
  const propre = s => String(s == null ? "" : s).replace(/[’‘]/g, "'").replace(/ | /g, " ");
  const c = propre(cible), v = propre(tape);
  let n = 0; while(n < v.length && n < c.length && v[n] === c[n]) n++;
  return { justes: n, faux: n < v.length ? n : -1, fini: v === c };
}
/** Le bilan des deux minutes : caractères justes par minute et précision (en %), sans décimale. */
function bilan(justes, frappes, fautes, secondes){
  const parMinute = secondes > 0 ? Math.round(justes * 60 / secondes) : 0;
  return { justes, parMinute, precision: frappes > 0 ? Math.max(0, Math.round(100 * (frappes - fautes) / frappes)) : 0 };
}
globalThis.ActiviteEssai = { rangJour, rangEcole, activiteDuJour, suivante, melange, normalise, phrasesPour, motsPour, motDu, questionsPour, questionDu, compare, bilan };

/* ----- La page. ----- */
if(typeof document === "undefined" || typeof fetch !== "function") return;
const boite = document.getElementById("du-jour"), titre = document.getElementById("du-jour-h"), zone = document.getElementById("du-jour-zone");
if(!boite || !titre || !zone) return;

const css = `
.du-jour{border-style:solid;background:var(--carte)}
.du-jour h2{display:flex;flex-wrap:wrap;gap:4px 16px;align-items:baseline;justify-content:space-between}
.dj-demain{font:400 14px var(--corps);color:var(--doux)}
.du-jour .dj-consigne{margin:0;color:var(--texte)}
.dj-cible{font:400 clamp(19px,2.4vw,26px)/1.6 ui-monospace,"Cascadia Mono",Consolas,Menlo,monospace;color:var(--doux);margin:12px 0 10px;padding:12px 16px;
  border-radius:12px;background:var(--fond2);white-space:pre-wrap;overflow-wrap:anywhere}
.dj-cible .ok{color:var(--ok)}
.dj-cible .faux{background:var(--alerte);color:var(--fond);border-radius:3px}
.dj-cible .ici{color:var(--texte);box-shadow:0 3px 0 var(--accent)}
.dj-champ{font:400 20px/1.3 ui-monospace,"Cascadia Mono",Consolas,Menlo,monospace;width:100%;min-height:48px;padding:8px 14px;border-radius:10px;
  border:2px solid var(--trait);background:var(--fond2);color:var(--texte)}
.dj-champ:focus{border-color:var(--accent);outline:none}
.dj-champ.faux{border-color:var(--alerte)}
.dj-pied{display:flex;flex-wrap:wrap;gap:6px 18px;align-items:baseline;margin-top:10px}
.du-jour .dj-temps{font:800 24px/1 var(--titre);color:var(--texte);font-variant-numeric:tabular-nums;margin:0}
.du-jour .dj-conseil{margin:0;font-size:15px}
.du-jour .dj-bilan{font:600 20px/1.35 var(--titre);color:var(--texte);margin:10px 0 0}
.du-jour .dj-bilan b{color:var(--ok)}
.dj-boutons{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px;align-items:center}
.dj-boutons button,.dj-boutons a{font:inherit;font-size:16px;min-height:44px;display:inline-flex;align-items:center;padding:6px 14px;border-radius:10px;border:1px solid var(--trait);
  background:var(--fond2);color:var(--texte);cursor:pointer;text-decoration:none}
.dj-boutons button:hover,.dj-boutons a:hover{border-color:var(--accent)}
.dj-boutons .fort{background:var(--accent);color:var(--sur-accent);border-color:var(--accent);font-weight:700}
.du-jour .dj-retour{color:var(--texte)}.du-jour .dj-retour b{color:var(--ok)}
.du-jour .dj-note{font-size:14px}
.du-jour .dj-question{font:600 clamp(19px,2.2vw,24px)/1.35 var(--titre);color:var(--texte);margin:8px 0 0}
.dj-code{font:400 17px/1.45 ui-monospace,"Cascadia Mono",Consolas,Menlo,monospace;margin:10px 0 0;padding:10px 16px;border-radius:12px;background:var(--fond2);white-space:pre;overflow-x:auto}
.dj-choix{display:grid;gap:8px;margin-top:12px}
.dj-choix button{font:inherit;font-size:17px;text-align:left;min-height:48px;display:flex;gap:12px;align-items:center;padding:8px 14px;border-radius:10px;border:2px solid var(--trait);background:var(--fond2);color:var(--texte);cursor:pointer}
.dj-choix button:hover:not(:disabled){border-color:var(--accent)}
.dj-choix button:disabled{cursor:default}
.dj-choix .lettre{font-weight:800;color:var(--doux);min-width:1.2em}
.dj-choix .juste{border-color:var(--ok);background:color-mix(in srgb,var(--ok) 14%,var(--fond2))}
.dj-choix .faux{border-color:var(--alerte)}`;
{ const st = document.createElement("style"); st.textContent = css; document.head.appendChild(st); }

const cree = (balise, classe, texte) => { const e = document.createElement(balise); if(classe) e.className = classe; if(texte != null) e.textContent = texte; return e; };
const NOMS = { clavier: "⌨️ Deux minutes de clavier", question: "🔁 Une question d'avant" };
let CLASSE = globalThis.PortailClasse || null, COMMENCE = false, MONTREE = "";
const lis = url => fetch(url).then(r => r.ok ? r.json() : Promise.reject());

function entete(quoi, duJour){
  const autre = duJour ? suivante(quoi) : DU_JOUR, nom = q => NOMS[q].replace(/^\S+\s/, "");
  titre.replaceChildren(cree("span", "", NOMS[quoi]), cree("span", "dj-demain", (duJour ? "Demain : " : "Aujourd'hui : ") + nom(autre).charAt(0).toLowerCase() + nom(autre).slice(1)));
}

/* ----- Deux minutes de clavier. ----- */
function clavier(t, rang){
  const annee = CLASSE ? CLASSE.annee : "", phrases = melange(phrasesPour(t, annee), rang);
  if(!phrases.length) return false;
  const duree = Number(t.duree) > 0 ? Number(t.duree) : DUREE;
  const conseils = (Array.isArray(t.conseils) ? t.conseils : []).filter(c => typeof c === "string" && c);
  let i = 0, debut = 0, minuterie = 0, acquis = 0, faites = 0, frappes = 0, fautes = 0, enFaute = false, avant = "";
  const consigne = cree("p", "dj-consigne", "Recopie la phrase, sans faute. Le chrono part à ta première touche.");
  const cible = cree("div", "dj-cible"); cible.setAttribute("aria-hidden", "true");
  const champ = cree("input", "dj-champ"); champ.type = "text"; champ.setAttribute("aria-label", "Tape ici la phrase affichée");
  for(const [k, v] of [["autocomplete", "off"], ["autocapitalize", "off"], ["autocorrect", "off"], ["spellcheck", "false"]]) champ.setAttribute(k, v);
  const temps = cree("p", "dj-temps"), conseil = cree("p", "dj-conseil", conseils.length ? "Conseil : " + conseils[((rang % conseils.length) + conseils.length) % conseils.length] : "");
  const pied = cree("div", "dj-pied"); pied.append(temps, conseil);
  const fin = cree("div"); fin.setAttribute("aria-live", "polite");
  const mmss = s => Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
  const phrase = () => phrases[i % phrases.length];
  const peint = () => {
    const c = compare(phrase(), champ.value);
    cible.replaceChildren(...[...phrase()].map((car, k) => {
      const s = cree("span", k < c.justes ? "ok" : c.faux !== -1 && k >= c.faux && k < champ.value.length ? "faux" : k === c.justes && c.faux === -1 ? "ici" : "", car);
      return s;
    }));
    champ.classList.toggle("faux", c.faux !== -1);
    champ.maxLength = phrase().length + 4;
    return c;
  };
  const termine = () => {
    clearInterval(minuterie); minuterie = 0; champ.disabled = true;
    const b = bilan(acquis + compare(phrase(), champ.value).justes, frappes, fautes, duree);
    let record = 0; try { record = Number(localStorage.getItem("portail-clavier-record")) || 0; } catch(e) {}
    const mieux = b.justes > record; if(mieux){ try { localStorage.setItem("portail-clavier-record", String(b.justes)); } catch(e) {} }
    const p = cree("p", "dj-bilan"); p.append("Terminé ! ", cree("b", "", b.justes + " caractères justes"), " en " + (duree % 60 ? duree + " secondes" : duree / 60 + " minutes") + " (" + b.parMinute + " par minute), "
      + faites + (faites > 1 ? " phrases entières" : " phrase entière") + ". Précision : " + b.precision + " %.");
    const r = cree("p", "", mieux ? (record ? "Nouveau record sur ce navigateur : l'ancien était de " + record + "." : "C'est ton premier résultat ici : à battre la prochaine fois.") : "Ton record sur ce navigateur : " + record + ".");
    const boutons = cree("div", "dj-boutons"), encore = cree("button", "fort", "Recommencer"); encore.type = "button";
    encore.addEventListener("click", () => { COMMENCE = false; clavier(t, rang + 1 + Math.floor(Math.random() * 1000)); zone.querySelector(".dj-champ").focus(); });
    boutons.append(encore);
    fin.replaceChildren(p, r, boutons, cree("p", "dj-note", "Rien n'est coté ni envoyé : ce résultat reste sur ce navigateur."));
  };
  const tic = () => { const reste = Math.max(0, duree - Math.floor((Date.now() - debut) / 1000)); temps.textContent = mmss(reste); if(!reste) termine(); };
  const frappe = () => {
    if(champ.disabled) return;
    if(!debut){ debut = Date.now(); COMMENCE = true; minuterie = setInterval(tic, 250); consigne.textContent = "Recopie la phrase, sans faute. Une faute ? Efface-la, puis retape."; }
    const v = champ.value, c = peint();
    if(v.length > avant.length){
      frappes += v.length - avant.length;
      if(c.faux !== -1 && !enFaute){ fautes++; enFaute = true; }
    }
    if(c.faux === -1) enFaute = false;
    avant = v;
    if(c.fini){ acquis += phrase().length; faites++; i++; champ.value = ""; avant = ""; peint(); }
  };
  // Une touche morte (^ puis e) passe par une composition : on attend sa fin pour comparer.
  champ.addEventListener("input", e => { if(!e.isComposing) frappe(); });
  champ.addEventListener("compositionend", frappe);
  for(const ev of ["paste", "drop"]) champ.addEventListener(ev, e => e.preventDefault());
  temps.textContent = mmss(duree);
  zone.replaceChildren(consigne, cible, champ, pied, fin);
  peint();
  return true;
}

/* ----- Le mot du jour : une ligne repliée sous l'énigme du jour, un mot par jour d'école. -----
   La définition se lit dans la ligne ; un clic l'ouvre. Trois essais, puis « Voir le mot ». Ce qui est trouvé reste noté
   dans ce navigateur pour la journée ; rien n'est coté ni envoyé. « Mots croisés » ouvre la grille du cours d'où vient
   le mot, dans le portail (portail.js : PortailJoue) ou, à défaut, dans sa page. */
const ligneMot = document.getElementById("mot-jour"), zoneMot = document.getElementById("mot-jour-zone");
const titreMot = document.getElementById("mot-jour-titre"), etatMot = document.getElementById("mot-jour-etat");
function motDuJour(t, rang){
  if(!ligneMot || !zoneMot || !titreMot || !etatMot) return false;
  const m = motDu(motsPour(t, CLASSE ? CLASSE.annee : "", CLASSE ? CLASSE.cours : []), rang);
  if(!m) return false;
  const lettres = normalise(m.mot).length, cle = rang + ":" + normalise(m.mot);
  const lu = () => { try { const x = JSON.parse(localStorage.getItem("portail-mot") || "null"); if(x && x.cle === cle) return x; } catch(e) {} return { cle, essais: 0, fini: "" }; };
  const garde = x => { try { localStorage.setItem("portail-mot", JSON.stringify(x)); } catch(e) {} };
  const croises = () => {
    const url = SITE + "mots-croises/?cours=" + encodeURIComponent(m.cours), texte = "Les mots croisés de ce cours ▸";
    if(typeof globalThis.PortailJoue !== "function"){ const a = cree("a", "", texte); a.href = url; a.target = "_top"; return a; }
    const b = cree("button", "lien", texte); b.type = "button";
    b.addEventListener("click", () => globalThis.PortailJoue(m.cours, m.titre, url));
    return b;
  };
  const peint = () => {
    const x = lu();
    titreMot.textContent = m.indice;
    etatMot.textContent = x.fini === "trouve" ? "✅ trouvé" : x.fini === "vu" ? "· réponse dans le cadre" : "";
    const indice = cree("div", "defi-enonce"); indice.append(cree("p", "", m.indice));
    const pied = cree("p"); pied.append(m.titre ? "Un mot de « " + m.titre + " ». " : "", croises());
    if(x.fini){
      const p = cree("p", "defi-retour " + (x.fini === "trouve" ? "bravo" : "encore"));
      p.append(cree("b", "", x.fini === "trouve" ? "Bravo, c'est bien " + m.mot + " ! " : "Le mot était : " + m.mot + ". "), "Un nouveau mot t'attend au prochain jour d'école.");
      if(m.revision){ const a = cree("a", "", "Revoir ce cours ▸"); a.href = SITE + m.revision; a.target = "_top"; pied.append(" · ", a); }
      zoneMot.replaceChildren(indice, p, pied);
      return;
    }
    const form = cree("form", "defi-reponse"); form.autocomplete = "off";
    const champ = cree("input"); champ.type = "text"; champ.setAttribute("aria-label", "Ta réponse"); champ.placeholder = "Le mot (" + lettres + " lettres)";
    for(const [k, v] of [["autocomplete", "off"], ["autocapitalize", "off"], ["autocorrect", "off"], ["spellcheck", "false"]]) champ.setAttribute(k, v);
    const valider = cree("button", "valider", "Vérifier"); valider.type = "submit";
    const voir = cree("button", "", "Voir le mot"); voir.type = "button"; voir.hidden = x.essais < ESSAIS_MOT;
    form.append(champ, valider, voir);
    const retour = cree("p", "defi-retour encore"); retour.setAttribute("aria-live", "polite"); retour.hidden = true;
    form.addEventListener("submit", e => {
      e.preventDefault();
      if(!normalise(champ.value)) return;
      const y = lu();
      if(normalise(champ.value) === normalise(m.mot)){ y.fini = "trouve"; garde(y); return peint(); }
      y.essais++; garde(y);
      retour.replaceChildren(cree("b", "", "Pas encore. "), y.essais === 1 ? "Indice : il commence par « " + [...m.mot][0].toUpperCase() + " »." : "Relis la définition, mot par mot.");
      retour.hidden = false;
      if(y.essais >= ESSAIS_MOT) voir.hidden = false;
      champ.select();
    });
    voir.addEventListener("click", () => { const y = lu(); y.fini = "vu"; garde(y); peint(); });
    zoneMot.replaceChildren(indice, form, retour, pied);
  };
  peint();
  ligneMot.hidden = false;
  return true;
}

/* ----- Une question d'avant. ----- */
function questionDuJour(t, rang){
  const q = questionDu(questionsPour(t, CLASSE ? CLASSE.annee : "", CLASSE ? CLASSE.cours : []), rang);
  if(!q) return false;
  const consigne = cree("p", "dj-consigne", "Une question d'un cours déjà fait" + (q.titre ? " (« " + q.titre + " »)" : "") + ". Rien n'est coté.");
  const enonce = cree("p", "dj-question", q.q);
  const morceaux = [consigne, enonce];
  if(q.code) morceaux.push(cree("pre", "dj-code", q.code));
  const choix = cree("div", "dj-choix"), retour = cree("div", "dj-retour"); retour.setAttribute("aria-live", "polite");
  // Le même ordre pour toute la classe ce jour-là : on peut en parler ensemble.
  const ordre = melange(q.c.map((x, k) => k), rang), boutons = [];
  ordre.forEach((k, pos) => {
    const b = cree("button"); b.type = "button"; b.append(cree("span", "lettre", "ABCDEFGH"[pos]), cree("span", "", q.c[k]));
    b.addEventListener("click", () => {
      COMMENCE = true; boutons.forEach(x => { x.disabled = true; });
      boutons[ordre.indexOf(0)].classList.add("juste"); if(k !== 0) b.classList.add("faux");
      const p = cree("p"); if(k === 0) p.append(cree("b", "", "✓ Juste !"));
      else { p.append("Pas tout à fait. "); if(q.p && q.p[k]) p.append(q.p[k] + " "); p.append("La bonne réponse : ", cree("b", "", q.c[0]), "."); }
      const suite = [p];
      if(q.e) suite.push(cree("p", "", q.e));
      const liens = cree("div", "dj-boutons");
      if(q.revision){ const a = cree("a", "", "Revoir ce cours ▸"); a.href = SITE + q.revision; a.target = "_top"; liens.append(a); }
      suite.push(liens);
      retour.replaceChildren(...suite);
    });
    boutons.push(b); choix.append(b);
  });
  zone.replaceChildren(...morceaux, choix, retour);
  return true;
}

/* ----- Laquelle aujourd'hui, et pour quelle classe. ----- */
const RANG = rangJour(new Date()), DU_JOUR = activiteDuJour(RANG);
function montre(quoi){
  MONTREE = quoi; COMMENCE = false;
  return lis({ clavier: CLAVIER, question: QUESTIONS }[quoi]).then(t => {
    if(MONTREE !== quoi) return;
    if(!({ clavier, question: questionDuJour }[quoi])(t, RANG)) return;
    entete(quoi, quoi === DU_JOUR);
    // Le professeur peut regarder les autres activités (les élèves, eux, les trouvent les jours suivants).
    if(CLASSE && CLASSE.prof){
      const p = cree("p", "dj-note"), b = cree("button", "lien", "Voir l'activité suivante (professeur)"); b.type = "button";
      b.addEventListener("click", () => montre(suivante(quoi))); p.append(b); zone.append(p);
    }
    boite.hidden = false;
  }).catch(() => {});
}
// Le portail connecté dit la classe un peu après le chargement : on l'attend (4 s au plus) plutôt que de changer de phrase sous les yeux.
const connecte = typeof google !== "undefined" && google.script && google.script.run;
let parti = false;
// Le mot du jour suit la classe tant que l'élève n'a rien tapé dedans (la ligne est repliée : il ne voit pas le changement).
const montreMot = () => { if(ligneMot && ligneMot.open) return; lis(GRILLES).then(t => motDuJour(t, rangEcole(new Date()))).catch(() => {}); };
const part = () => { CLASSE = globalThis.PortailClasse || CLASSE; montreMot(); if(parti && COMMENCE) return; parti = true; montre(MONTREE || DU_JOUR); };
document.addEventListener("portail-classe", part);
if(CLASSE || !connecte) part(); else setTimeout(() => { if(!parti) part(); }, 4000);
globalThis.PortailActivite = { montre, montreMot };
})();
