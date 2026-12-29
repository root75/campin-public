/* Moteur commun des fiches pas à pas (Python 1-3, Labo 07, Messagerie 02…).
   Une fiche = des DONNÉES (COURS, BLOCS, FIN, et au choix PRESENTATION, PARCOURS, PREUVES, PARTAGE, SEQUENCE) ;
   le moteur fait l'affichage, les preuves, le suivi, la cloche, l'humeur et l'avis.
   Mode d'emploi pour un nouveau cours : pas-a-pas/MOTEUR.md (modèle : pas-a-pas/modele/). */
/* ===== Moteur ===== */
const LETTRES = "ABCDEFGH";
const norm = s => (s||"").normalize("NFD").replace(/[̀-ͯ]/g,"").toLowerCase()
  .replace(/[’']/g,"'").replace(/[«»"“”.]/g,"").replace(/\s+/g," ").trim();
const melange = a => { const b=a.slice(); for(let i=b.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[b[i],b[j]]=[b[j],b[i]];} return b; };
const el = (tag, cls, html) => { const n=document.createElement(tag); if(cls) n.className=cls; if(html!=null) n.innerHTML=html; return n; };
const txt = (tag, cls, t) => { const n=document.createElement(tag); if(cls) n.className=cls; n.textContent=t; return n; };

/* Suivi : servie par Apps Script (outils/pas-a-pas), la page envoie chaque événement
   au tableau de bord du professeur. Ouverte depuis GitHub Pages, rien ne part. */
const SUIVI = typeof google !== "undefined" && google.script && google.script.run;
/* Aperçu professeur : l'adresse finit par #bloc=7. La fiche s'ouvre à ce bloc, la navigation est
   libre et rien n'est enregistré, ni dans le journal ni sur l'ordinateur. Lien depuis le tableau de bord. */
const APERCU = /^#bloc=\d+$/.test(location.hash);
addEventListener("hashchange", () => location.reload());
function envoie(evt){
  if(!SUIVI || APERCU) return;
  google.script.run.withFailureHandler(()=>{}).noter(COURS, evt);
}
/* Avancement local, seulement sans suivi : avec le suivi, il vient du serveur et de la séance,
   pour qu'un poste partagé n'hérite pas de l'élève de l'heure précédente. */
const CLE = "pas-a-pas:"+COURS+(typeof VERSION_PARCOURS!=="undefined" ? ":"+VERSION_PARCOURS : "");
const lit = () => { if(SUIVI || APERCU) return {}; try { return JSON.parse(localStorage.getItem(CLE)) || {}; } catch(e){ return {}; } };
const ecrit = o => { if(SUIVI || APERCU) return; try { localStorage.setItem(CLE, JSON.stringify(o)); } catch(e){} };

let etat = Object.assign({ atteint:0, erreurs:0 }, lit());   // atteint = premier bloc non validé
let ici = Math.min(etat.atteint, BLOCS.length);
let enAide = false;
let etatEnvoi = "", numeroAide = 0, blocAide = 0, annulerApresEnvoi = false;
function transitionAide(phase,texte){
  etatEnvoi = phase;
  const zone = document.getElementById("aide"), b = document.getElementById("aide-btn");
  b.disabled = !!phase;
  zone.classList.toggle("transmission",!!phase);
  zone.setAttribute("aria-busy",String(!!phase));
  if(texte) document.getElementById("aide-texte").textContent=texte;
}
/* Opt-in de la fiche : const PRESENTATION = "missions" (cloche, bulle, bravo). Les fiches Python n'en ont pas. */
const MISSIONS = typeof PRESENTATION!=="undefined" && PRESENTATION==="missions";

/* Mode déclaratif — opt-in de la fiche : const MODE = "declaratif" (le Rat de ville). Pas de question de preuve :
   une étape est terminée quand toutes ses cases (B.gestes) sont cochées. Les cases sont enregistrées par le
   serveur (une ligne « case » par geste), donc gardées d'une période à l'autre et d'un poste à l'autre ; la
   navigation est libre, sauf au-delà du cadenas « Blocs ouverts ». Avec const GRILLE = { intro, niveaux:{A:"dépasse",…},
   criteres:[{ n, inc, regarde, A, B, C, D }], legende }, l'écran de fin porte la grille d'auto-évaluation « Moi ».
   const REPRISE = { titre, html, demos } : l'encadré affiché en haut quand l'élève rouvre le cours après une pause.
   État : etat.cases = { "étape.rang": true } (étape et rang à partir de 1), etat.moi = { critère: lettre }. */
const DECLARATIF = typeof MODE!=="undefined" && MODE==="declaratif";
/* const ECRAN_LEGER = true dans la fiche (Rat de ville, Vincent, 25/11/2026) : pendant l'action, le moins possible
   d'autres éléments au-dessus de la case. Le titre de l'étape n'est écrit qu'une fois (plus sous les pastilles), la
   ligne « Bloc N sur M · Partie » disparaît, et « À observer » (B.avant) se replie dès la première case cochée de
   l'étape (un clic le rouvre). Les autres cours gardent leur affichage. */
const LEGER = typeof ECRAN_LEGER!=="undefined" && ECRAN_LEGER;
if(LEGER) document.documentElement.classList.add("ecran-leger");   // « À toi de jouer » mis en évidence (fiche.css, 26/11/2026)
/* Méthode « je fais, la page constate, bravo » (Vincent, 23/11/2026), au choix de la fiche : const METHODE = 'constate'.
   Présentation « missions » seulement. Trois changements, et rien d'autre (le suivi, les preuves, le tableau restent) :
   - une case peut se cocher toute seule quand la page voit le geste : {geste:'…', compte:{sel:'.emo-part', attr:'data-emo', n:3}}
     = n éléments différents (par leur attribut attr) cliqués dans le bloc. La case affiche « 1 sur 3 » et ne se coche pas à la main.
     Un geste que la page ne voit pas (lire, réfléchir, agir dans une autre application) garde sa case ordinaire ;
   - plus de bouton « ✅ C'est vérifié » ni d'encadré « ✅ À vérifier » : la question arrive d'elle-même dès que toutes
     les cases sont cochées (ou que l'essai a reçu une réponse) ;
   - le bravo vient après la preuve, et nomme ce qui est vérifié : B.bravo = 'tu sais …' → « Bravo, tu as vérifié : tu sais … ». */
const CONSTATE = typeof PRESENTATION!=="undefined" && PRESENTATION==="missions" && typeof METHODE!=="undefined" && METHODE==="constate";
let finBloc = null;   // coupe, à chaque nouvel affichage, les écoutes posées sur #bloc par l'affichage d'avant
/* Les cases que la page coche elle-même. Appelé à chaque affichage du bloc ; z = la zone du bloc. */
function constateCases(z, B){
  if(!document.getElementById("style-constate")){
    const st = el("style"); st.id = "style-constate";
    st.textContent = "ol.etapes li.auto label{cursor:default}ol.etapes li.auto input[type=checkbox]{cursor:default;border-style:dashed}ol.etapes li.auto input[type=checkbox]:checked{border-style:solid}"
      +".compteur{display:inline-block;margin-left:8px;padding:1px 9px;border-radius:999px;border:2px solid var(--encre-bouton);font-weight:700;font-size:.9rem;white-space:nowrap}"
      +"ol.etapes li:has(:checked) .compteur{border-color:var(--vert,#1f7a4d)}.a-toi{font-weight:700;margin:0}";
    document.head.append(st);
  }
  const cases = [...z.querySelectorAll(".faire > ol.etapes > li")];
  (B.gestes||[]).forEach((g,k)=>{
    const C = g && g.compte, li = cases[k]; if(!C || !li) return;
    const cb = li.querySelector("input[type=checkbox]"), vus = new Set(), dit = txt("span","compteur","0 sur "+C.n);
    li.classList.add("auto"); li.querySelector("label > span").append(dit);
    cb.setAttribute("aria-label","Se coche toute seule"); cb.tabIndex = -1;
    cb.addEventListener("click", e=>{ e.preventDefault(); });   // jamais à la main : c'est le geste qui coche
    const maj = () => { dit.textContent = cb.checked ? "✓ "+C.n+" sur "+C.n : vus.size+" sur "+C.n; };
    cb.addEventListener("change", maj);   // une case recochée au retour sur le bloc
    const voit = e => {
      if(cb.checked || (e.type==="keydown" && e.key!=="Enter" && e.key!==" ")) return;
      const cible = e.target.closest && e.target.closest(C.sel); if(!cible || !z.contains(cible)) return;
      vus.add(C.attr ? cible.getAttribute(C.attr) : cible); maj();
      if(vus.size>=C.n){ cb.checked = true; cb.dispatchEvent(new Event("change",{bubbles:true})); }
    };
    z.addEventListener("click", voit, {signal:finBloc.signal}); z.addEventListener("keydown", voit, {signal:finBloc.signal});
  });
}
if(DECLARATIF){ etat.cases = etat.cases || {}; etat.moi = etat.moi || {}; ici = Math.min(BLOCS.length-1, Number(etat.ici)||0); }
/* La grille « Moi » sert aussi à un cours à preuves (les Messagerie) : const GRILLE dans la fiche, « criteres » au catalogue. */
if(typeof GRILLE!=="undefined") etat.moi = etat.moi || {};
const nbCases = i => (BLOCS[i].gestes||[]).length;
const cochees = i => { let n = 0; for(let j=1;j<=nbCases(i);j++) if(etat.cases[(i+1)+"."+j]) n++; return n; };
/* Bloc terminé : toutes ses cases en mode déclaratif, sinon sa preuve réussie. */
const complet = i => DECLARATIF ? i<BLOCS.length && cochees(i)===nbCases(i) : i<etat.atteint;
const premierManque = () => { const k = BLOCS.findIndex((_,i)=>!complet(i)); return k<0 ? BLOCS.length : k; };
let repriseVue = false, placeNotee = -1;
/* Une déclaration (case, lettre « Moi ») part au serveur dans l'ordre, une à la fois, et se réessaie seule : la
   fiche ne dit « Enregistré » qu'après une réponse positive. Deux changements de la même case en attente n'en font qu'un. */
const fileDecl = []; let envoiDecl = false;
const ditDecl = t => { const n = document.getElementById("pied"); if(n) n.textContent = t; };
function declare(evt){
  if(!SUIVI || APERCU) return;
  const cle = e => e.type+"|"+e.etape+"|"+String(e.reponse).split(":")[0];
  const k = fileDecl.findIndex((e,i)=>cle(e)===cle(evt) && !(i===0 && envoiDecl));
  if(k>=0) fileDecl[k] = evt; else fileDecl.push(evt);
  videDecl(0);
}
function videDecl(essai){
  if(envoiDecl || !fileDecl.length) return;
  envoiDecl = true; ditDecl("Enregistrement…");
  google.script.run.withSuccessHandler(()=>{
    fileDecl.shift(); envoiDecl = false;
    if(fileDecl.length) videDecl(0); else ditDecl(DECLARATIF ? "✓ Enregistré avec ton compte scolaire. Tes cases sont gardées d’une période à l’autre." : "✓ Enregistré avec ton compte scolaire.");
  }).withFailureHandler(()=>{
    envoiDecl = false;
    if(essai<3){ ditDecl("Enregistrement : nouvel essai dans un instant…"); setTimeout(()=>videDecl(essai+1), [2000,5000,10000][essai]); return; }
    fileDecl.push(fileDecl.shift());   // une déclaration refusée ne bloque pas les suivantes
    ditDecl("⚠ "+fileDecl.length+(fileDecl.length>1 ? " choix ne sont pas encore enregistrés" : " choix n’est pas encore enregistré")+". Garde cette page ouverte : nouvel essai à ta prochaine case.");
  }).noter(COURS, fileDecl[0]);
}
/* Une étape terminée se fête : quarante confettis, sauf si l'élève a demandé moins d'animations. */
function confettis(){
  if(matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  if(!document.getElementById("style-confettis")){
    const st = el("style"); st.id = "style-confettis";
    st.textContent = ".confetti{position:fixed;top:-20px;width:10px;height:14px;z-index:29;pointer-events:none;animation:confetti-tombe 1.6s linear forwards}@keyframes confetti-tombe{to{transform:translateY(105vh) rotate(540deg)}}";
    document.head.append(st);
  }
  const couleurs = ["#ffcf3f","#2fa36b","#e3a922","#7cc3de","#f2a7b5","#e8742a"];
  for(let k=0;k<40;k++){
    const c = el("span","confetti"); c.style.left = Math.random()*100+"vw"; c.style.background = couleurs[k%couleurs.length];
    c.style.animationDelay = (Math.random()*.5)+"s"; c.style.animationDuration = (1.2+Math.random())+"s";
    document.body.append(c); setTimeout(()=>c.remove(), 2800);
  }
}
const BRAVOS = ["Bravo !","Bien joué !","Une case de plus !","Continue comme ça !","Ça avance !"];
let recoche = false;   // vrai pendant que la fiche recoche elle-même les cases gardées
function declareCase(cb){
  if(recoche || ici>=BLOCS.length) return;
  const j = casesIci().indexOf(cb)+1; if(!j) return;
  const cle = (ici+1)+"."+j, avant = complet(ici);
  if(cb.checked) etat.cases[cle] = true; else delete etat.cases[cle];
  ecrit(etat); barre();
  declare({ etape:ici+1, type:"case", reponse:j+":"+(cb.checked ? 1 : 0) });
  if(!cb.checked) return;
  if(!avant && complet(ici)){ bravo("⭐ Étape "+(ici+1)+" réussie : « "+BLOCS[ici].titre+" » !", true); decouvreEtape(ici); confettis(); }
  else bravo(BRAVOS[Math.floor(Math.random()*BRAVOS.length)], false);
}

/* Le bloc tel que CET élève le voit : sa version, et les nombres de « Les vies ». */
const apercuV = {};
/* Ce que les premières fiches devaient fournir elles-mêmes : repris ici quand la fiche ne le fait pas.
   hache = FNV-1a brassé, comme hache_() dans Code.gs ; tirage = la version d'une question pour CET élève. */
let emailMoteur = "", classeMoteur = "";
const hacheMoteur = typeof hache!=="undefined" ? hache : s => {
  let h = 2166136261;
  for(let i=0;i<s.length;i++){ h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
  h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); h ^= h >>> 16;
  return h >>> 0;
};
const tirageMoteur = typeof tirage!=="undefined" ? tirage : (cle, n) => n<2 || !emailMoteur ? 1 : 1 + hacheMoteur(emailMoteur.toLowerCase()+"|"+cle) % n;
const avecLV = () => typeof VIES_V!=="undefined" && typeof LV!=="undefined";
const remplace = o => typeof o==="string" ? (avecLV() && LV ? o.replace(/\{([DKR])\}/g, (_,x)=>LV[x.toLowerCase()]) : o)
  : Array.isArray(o) ? o.map(remplace)
  : o && typeof o==="object" ? Object.fromEntries(Object.entries(o).map(([k,x])=>[k, remplace(x)])) : o;
function blocVu(i){
  const B = BLOCS[i];
  if(B.q && B.q.serveur) return blocServeur(i, B);
  const n = 1 + (B.variantes||[]).length;
  const v = APERCU ? (apercuV[i] || 1) : tirageMoteur(B.cle || COURS+"|"+(i+1), n);
  if(avecLV()) LV = B.cle==="vies" ? VIES_V[v-1] : VIES_V[tirageMoteur("vies", 3)-1];
  return remplace(Object.assign({}, B, v>1 ? B.variantes[v-2] : {}, { _v:v, _n:n }));
}

/* ===== Preuves corrigées par le serveur (const PREUVES = adresse du preuves.json) =====
   Un bloc dont la question porte « serveur:true » prend sa question dans preuves.json (une liste
   par bloc, la variante 1 d'abord ; QCM : la bonne réponse en premier). Avec le suivi, le serveur
   tire la variante de l'élève (preuve()) et corrige (verifier()) : la réponse du voisin ne vaut rien.
   Sans suivi : la variante 1, corrigée ici. La question du bloc peut ajouter rendu (choix → HTML)
   et, pour une rédaction, ses propres champs et son contrôle. */
let preuvesData = null, preuvesRatees = "";
const varianteServeur = {};
function blocServeur(i, B){
  const liste = (preuvesData && preuvesData.blocs[i]) || [];
  const n = Math.max(1, liste.length);
  const v = APERCU ? Math.min(apercuV[i] || 1, n) : (varianteServeur[i] || 1);
  /* « mixte » : l'activité (B.q.activite) est contrôlée dans la page ; seule la question de validation vient de preuves.json. */
  if(B.q.type==="mixte") return Object.assign({}, B, { _v:v, _n:n,
    q:Object.assign({}, B.q, { validation:Object.assign({}, liste[v-1] || {}, B.q.validation, { serveur:true }) }) });
  const q = Object.assign({}, liste[v-1] || {}, B.q, { serveur:true });
  if(B.q.type) q.type = B.q.type;          // une rédaction reste une rédaction
  return Object.assign({}, B, { q, _v:v, _n:n });
}
function chargePreuves(){
  if(typeof PREUVES==="undefined") return Promise.resolve();
  return fetch(PREUVES).then(r=>{ if(!r.ok) throw new Error(); return r.json(); }).then(d=>{ preuvesData = d; })
    .catch(()=>{ preuvesRatees = "⚠ Les questions n’ont pas pu se charger : recharge la page (F5). Ton travail validé est gardé."; qui.textContent = preuvesRatees; });
}
/* La variante de l'élève : demandée au serveur pour le bloc affiché, puis d'avance pour le suivant.
   Jusqu'au 28/11/2026, elle était demandée pour TOUS les blocs au démarrage, en une fois : dix appels de plus par
   élève à l'ouverture de Messagerie 02, et la fiche attendait le plus lent. Un seul essai par bloc et par
   chargement de page, comme avant ; sans réponse du serveur, la version 1. */
const varianteDemandee = {}, varianteSue = {};
const besoinVariante = i => !!(SUIVI && !APERCU && preuvesData && BLOCS[i] && BLOCS[i].q && BLOCS[i].q.serveur && (preuvesData.blocs[i]||[]).length>=2);
function varianteDuBloc(i){
  if(!besoinVariante(i)) return Promise.resolve();
  const l = preuvesData.blocs[i];
  return varianteDemandee[i] || (varianteDemandee[i] = new Promise(ok=>google.script.run.withSuccessHandler(a=>{
      const k = a && l[a.v-1] && l[a.v-1].q===a.q ? a.v : l.findIndex(x=>a && x.q===a.q)+1;
      if(k>0) varianteServeur[i] = k; varianteSue[i] = true; ok();
    }).withFailureHandler(()=>{ varianteSue[i] = true; ok(); }).preuve(COURS, i+1)));
}
function variantesServeur(){ return varianteDuBloc(Math.min(ici, BLOCS.length-1)); }
/* Au moment d'afficher un bloc : true = sa version est en route, affiche() sera rappelée à son arrivée. */
function attendVariante(){
  const i = ici;
  if(!besoinVariante(i) || varianteSue[i]){ varianteDuBloc(i+1); return false; }
  varianteDuBloc(i).then(()=>{ if(ici===i) affiche(); });
  return true;
}
function correctionServeur(Q, reponse, essais){
  return new Promise((ok, ko)=>google.script.run.withSuccessHandler(r=>ok(r||{})).withFailureHandler(()=>ko(new Error("Le suivi ne répond pas. Ta réponse reste ici : réessaie dans un instant."))).verifier(COURS, ici+1, reponse, essais));
}
/* Mêmes règles que regle_() dans Code.gs : egal, exact, contient, motif, sauf. */
function regle(r, rep){
  const n = norm(rep); if(!n) return false;
  return (!r.sauf || !new RegExp(r.sauf).test(n)) && (!r.egal || r.egal.some(x=>norm(x)===n))
    && (!r.exact || r.exact.includes(String(rep).trim().toLowerCase()))
    && (!r.contient || r.contient.some(x=>n.includes(norm(x)))) && (!r.motif || new RegExp(r.motif).test(n));
}

function groupeCourant(i=ici){
  return typeof PARCOURS!=="undefined" ? PARCOURS.find(g=>i>=g.debut && i<g.fin) : null;
}
function suite(){
  if(DECLARATIF) return ici+1<BLOCS.length ? "Étape suivante →" : (FIN.bouton || FIN.titre+" →");
  if(typeof PARCOURS==="undefined") return ici+1<BLOCS.length ? "Bloc suivant →" : "J'ai fini ✓";
  if(ici+1>=BLOCS.length) return "J’ai terminé l’enquête ✓";
  const avant=groupeCourant(), apres=groupeCourant(ici+1);
  // Un groupe peut donner son propre libellé (bouton:"…") ; sinon le dernier groupe est le défi final.
  return avant===apres ? "Continuer →" : apres.bouton || (apres===PARCOURS[PARCOURS.length-1] ? "Défi final →" : "Mission suivante →");
}
function bulle(){
  const b = document.getElementById("bulle"), g = groupeCourant();
  if(b) b.textContent = ici>=BLOCS.length ? (FIN.bulle || FIN.titre) : (g && g.bulle) || (BLOCS[ici] && BLOCS[ici].bulle) || b.textContent;
}
// Une découverte par étape terminée (jamais à la simple coche d'un geste).
const decouvertesVues = new Set();
function decouvreEtape(i){
  if(typeof DECOUVERTES==="undefined" || !DECOUVERTES[i] || decouvertesVues.has(i)) return;
  decouvertesVues.add(i);
  const [icone,legende] = DECOUVERTES[i];
  bravo(legende,true);
  const b = document.getElementById("bravo");
  if(b){ const image = txt("span","decouverte-icone",icone); image.setAttribute("aria-hidden","true"); b.prepend(image); }
}
let minuterieBravo;
function bravo(t, grand){
  const b = document.getElementById("bravo"); if(!b) return;
  b.textContent = t; b.classList.toggle("grand", !!grand); b.classList.add("vu");
  clearTimeout(minuterieBravo); minuterieBravo = setTimeout(()=>b.classList.remove("vu"), grand ? 3200 : 1800);
  const m = document.getElementById("mascotte"); if(m){ m.classList.remove("saute"); void m.offsetWidth; m.classList.add("saute"); }
}
/* Le menu des étapes, repris du Rat de ville : une pastille ronde par bloc (par groupe avec PARCOURS), qui se
   remplit comme un camembert selon les cases cochées, ✓ sur fond vert une fois validée. Le nom est dans
   l'infobulle (survol) ; celui de l'étape affichée reste écrit sous les pastilles. Cliquable jusqu'au premier
   bloc non validé : on revient relire, puis on repart en avant.
   PARCOURS : g.rond = ce qui s'écrit dans la pastille du groupe (sinon son numéro). */
let partIci = null;   // part des cases cochées dans le bloc affiché, de 0 à 1 ; null tant qu'aucune case n'a bougé à l'affichage
/* Le bloc affiché suit ses cases, même déjà validé : décocher fait reculer la pastille (Vincent, 27/11/2026, en classe :
   « les ronds jaunes en haut ne reculent pas quand on décoche »). La mission validée garde son ✓ vert. */
function barre(){
  const b = document.getElementById("progres"); b.replaceChildren();
  const groupes = typeof PARCOURS!=="undefined";
  styleBarre();
  b.classList.add("nav"); b.removeAttribute("aria-hidden"); b.setAttribute("role","navigation"); b.setAttribute("aria-label", groupes ? "Mes missions" : "Mes blocs");
  let nomIci = "";
  const rond = (signe, nom, debut, fin, cible) => {
    let fait = etat.atteint>=fin;
    if(DECLARATIF){ fait = true; for(let i=debut;i<fin;i++) fait = fait && complet(i); }
    const ferme = !!plafond && !APERCU && !fait && debut>=plafond.bloc && (DECLARATIF || debut>=etat.atteint);   // pas encore ouvert par le professeur
    let p = 0; for(let i=debut;i<fin;i++) p += DECLARATIF ? cochees(i)/Math.max(1,nbCases(i)) : i===ici && partIci!==null ? partIci : i<etat.atteint ? 1 : partCases(i);
    const n = txt("button", fait ? "fait" : ferme ? "ferme" : "", fait ? "✓" : signe);
    n.type = "button"; n.title = nom+(ferme ? " — pas encore ouvert" : "");
    n.style.setProperty("--p", Math.round(100*p/(fin-debut)));
    n.setAttribute("aria-label", n.title+(fait ? (DECLARATIF ? " — terminé" : " — validé") : ""));
    if(ici>=debut && ici<fin){ n.setAttribute("aria-current","step"); nomIci = nom; }
    n.disabled = !APERCU && !DECLARATIF && debut>etat.atteint;   // le premier bloc fermé reste cliquable : il dit pourquoi ; déclaratif : navigation libre
    n.addEventListener("click",()=>{ if(ici===cible) return; ici = cible; affiche(); scrollTo(0,0); });
    b.append(n);
  };
  if(groupes) PARCOURS.forEach((g,k)=>rond(g.rond || String(k+1), g.titre, g.debut, g.fin,
    !APERCU && etat.atteint>g.debut && etat.atteint<g.fin ? etat.atteint : g.debut));   // groupe en cours : là où j'en suis
  else BLOCS.forEach((B,i)=>rond(String(i+1), (i+1)+". "+B.titre, i, i+1, i));
  if(DECLARATIF && typeof GRILLE!=="undefined"){   // la grille « Moi » : une pastille de plus, après les étapes
    const g = txt("button", plafond && !APERCU && plafond.bloc<BLOCS.length ? "ferme" : "", "📋"); g.type = "button"; g.title = FIN.titre; g.setAttribute("aria-label", FIN.titre);
    if(ici>=BLOCS.length){ g.setAttribute("aria-current","step"); nomIci = FIN.titre; }
    g.addEventListener("click",()=>{ if(ici>=BLOCS.length) return; ici = BLOCS.length; affiche(); scrollTo(0,0); });
    b.append(g);
  }
  if(nomIci && !LEGER) b.append(txt("p","nom-etape",nomIci));
  /* Les étapes de la mission affichée, par leur nom : un clic mène droit à « Relever la mémoire » sans passer par
     « Étape précédente ». Seulement quand la mission a plusieurs étapes. Nom court : B.court, sinon le titre
     jusqu'au premier « : » ou à la première virgule. */
  const g = groupes && ici<BLOCS.length ? groupeCourant() : null;
  if(g && g.fin-g.debut>1){
    const ligne = el("div","sous-etapes"); ligne.setAttribute("role","group"); ligne.setAttribute("aria-label","Les étapes de "+(g.court || g.titre));
    for(let i=g.debut;i<g.fin;i++){
      const fait = DECLARATIF ? complet(i) : etat.atteint>i, nom = BLOCS[i].court || BLOCS[i].titre.split(/ : |, /)[0];
      const n = txt("button", fait ? "fait" : "", (fait ? "✓ " : (i-g.debut+1)+". ")+nom); n.type = "button"; n.title = BLOCS[i].titre;
      if(i===ici) n.setAttribute("aria-current","step");
      n.disabled = !APERCU && !DECLARATIF && i>etat.atteint;
      n.addEventListener("click",()=>{ if(ici===i) return; ici = i; affiche(); scrollTo(0,0); });
      ligne.append(n);
    }
    b.append(ligne);
  }
}
function styleBarre(){
  if(document.getElementById("style-barre-blocs")) return;
  const st = el("style"); st.id = "style-barre-blocs";
  st.textContent = ".progres.nav{flex-wrap:wrap;gap:8px;align-items:center}"
    +".progres.nav button{font:inherit;font-weight:800;font-size:1.05rem;line-height:1;width:46px;height:46px;min-width:0;min-height:0;flex:none;padding:0;border-radius:50%;border:3px solid var(--encre-bouton);background:conic-gradient(var(--fromage) calc(var(--p,0)*1%),var(--carte) 0);color:var(--encre);position:relative;cursor:pointer;transition:transform .15s}"
    +".progres.nav button:hover:not(:disabled){transform:scale(1.12);box-shadow:0 2px 6px #0003}"
    +".progres.nav button[aria-current]{outline:3px solid var(--fromage);outline-offset:2px;transform:scale(1.1)}"
    +".progres.nav button.fait{background:var(--juste);border-color:var(--juste);color:var(--carte)}"
    +".progres.nav button:disabled{opacity:.5;cursor:default}"
    +".progres.nav button.ferme{border-style:dashed}"
    +".progres.nav button.ferme::after{content:'🔒';position:absolute;right:-8px;top:-10px;font-size:.85rem}"
    +".progres.nav button:focus-visible{outline:3px solid var(--fromage,#b7791f);outline-offset:2px}"
    +".progres.nav .nom-etape{flex:1 1 100%;margin:2px 0 0;font-weight:700;color:var(--encre)}"
    +".progres.nav .sous-etapes{flex:1 1 100%;display:flex;flex-wrap:wrap;gap:6px}"
    +".progres.nav .sous-etapes button{flex:0 1 auto;max-width:100%;line-height:1.25;width:auto;height:auto;min-height:40px;padding:6px 14px;border-radius:20px;border-width:2px;font-size:.95rem;font-weight:700;background:var(--carte);color:var(--encre);text-align:left}"
    +".progres.nav .sous-etapes button.fait{background:var(--carte);border-color:var(--juste);color:var(--encre)}"
    +".progres.nav .sous-etapes button[aria-current]{background:var(--encre-bouton);border-color:var(--encre-bouton);color:var(--carte);outline:none;transform:none}"
    +".progres.nav .sous-etapes button:hover:not(:disabled){transform:none}";
  document.head.append(st);
}
/* Les cases cochées de la consigne, gardées sur le poste et rangées sous l'adresse de l'élève, comme le
   programme validé : aucun appel au serveur (un appel par case ralentissait la classe, mesure du 10/11/2026).
   Le camembert survit au changement de bloc et au rechargement ; un autre élève sur le même poste ne voit pas
   ces cases. Sur un autre poste, les blocs validés reviennent du serveur, pas les cases du bloc en cours.
   Format : { "i": { n: nombre de cases, c: [rangs cochés] } }, i = rang du bloc à partir de 0. */
const cleCases = () => CLE+":"+(emailMoteur||"")+":cases";
let casesGardees = null, casesDe = null;
function lisCases(){
  if(casesDe!==cleCases()){ casesDe = cleCases(); casesGardees = {};
    if(!APERCU) try{ casesGardees = JSON.parse(localStorage.getItem(casesDe)) || {}; }catch(e){} }
  return casesGardees;
}
const partCases = i => { const g = lisCases()[i]; return g && g.n ? Math.min(1, g.c.length/g.n) : 0; };
const casesIci = () => [...document.querySelectorAll(DECLARATIF ? "#bloc .faire > ol.etapes > li > label input[type=checkbox]" : "#bloc ol.etapes input[type=checkbox]")];
/* Une case cochée ou décochée dans la consigne : le camembert du bloc affiché suit, et la case est gardée. */
document.getElementById("bloc").addEventListener("change", e=>{
  if(!e.target.matches || !e.target.matches("ol.etapes input[type=checkbox]")) return;
  if(DECLARATIF){ declareCase(e.target); return; }
  const c = casesIci(), g = lisCases();
  partIci = c.filter(x=>x.checked).length/c.length;
  if(ici<BLOCS.length) g[ici] = { n:c.length, c:c.map((x,k)=>x.checked ? k : -1).filter(k=>k>=0) };
  if(!APERCU) try{ localStorage.setItem(casesDe, JSON.stringify(g)); }catch(e){}
  barre();
});
/* Rappels (Vincent, 12/11/2026) : une information demandée plus tôt revient d'elle-même, au lieu d'un « retiens ».
   - Une réponse « enquete » enregistrée est gardée sur le poste, sous l'adresse de l'élève, comme les cases :
     { "5": { H:"…", F:"…" } }, 5 = numéro du bloc (à partir de 1), H, F = les clés des champs.
   - Dans le texte d'un bloc (ou de la page) : <span data-rappel="5:F">le fichier choisi</span> affiche le champ F
     du bloc 5 ; <span data-rappel="nom">…</span> affiche RAPPELS.nom() de la fiche (calculé de l'adresse, par exemple).
     Sans valeur (autre poste, aperçu, fiche hors suivi), le texte d'origine reste : il doit se lire tel quel.
   - B.rappel = [{ de:"2:H", titre:"Ton hypothèse de départ" }] : un encadré 🔁 sous le but du bloc. */
const cleReponses = () => CLE+":"+(emailMoteur||"")+":reponses";
const reponsesGardees = () => { if(APERCU) return {}; try{ return JSON.parse(localStorage.getItem(cleReponses())) || {}; }catch(e){ return {}; } };
function gardeReponse(bloc, valeurs){
  if(APERCU) return;
  const r = reponsesGardees(); r[bloc] = valeurs;
  try{ localStorage.setItem(cleReponses(), JSON.stringify(r)); }catch(e){}
}
function rappelDe(ref){
  const [b, c] = String(ref).split(":");
  if(c===undefined){
    const f = typeof RAPPELS!=="undefined" && RAPPELS[b];
    try{ return f ? String(f(lisPartage(), { classe:classeMoteur, email:emailMoteur }) || "") : String(lisPartage()[b] || "").trim(); }catch(e){ return ""; }
  }
  const r = reponsesGardees()[b];
  return r && r[c] ? String(r[c]) : "";
}
function remplitRappels(racine){
  racine.querySelectorAll("[data-rappel]").forEach(s=>{
    if(!("origine" in s.dataset)) s.dataset.origine = s.textContent;
    const v = rappelDe(s.dataset.rappel);
    s.textContent = v || s.dataset.origine; s.classList.toggle("rappele", !!v);
  });
}
function encadreRappel(B){
  if(!B.rappel || !B.rappel.length) return null;
  const a = el("aside","repere rappel"); a.append(txt("h3",null,"🔁 Ce que tu as écrit plus tôt"));
  B.rappel.forEach(r=>{
    const v = rappelDe(r.de), p = el("p");
    p.append(txt("b",null,r.titre+" : "), v ? txt("q",null,v) : txt("span","note",r.sinon || "écrite sur un autre poste. Relis-la dans ta mémoire, ou demande au professeur : il la voit au tableau."));
    a.append(p);
  });
  return a;
}
/* État partagé entre les blocs (Messagerie 01, 16/11/2026) : ce que l'élève écrit dans un bloc sert aux suivants
   (un mail construit champ par champ, relu en entier, puis une réponse qui reprend son objet). Gardé sur le poste,
   sous l'adresse de l'élève, comme les cases : { cle: texte }. Y écrivent les rédactions « commun:true ».
   La fiche peut déclarer  const PARTAGE = { depart, apercu } :
   - depart(email) → les valeurs de départ quand rien n'est encore gardé (un brouillon d'avant, par exemple) ;
   - apercu(valeurs, i, { classe }) → le HTML de l'aperçu en direct (#apercu-direct dans la page), redessiné à chaque
     frappe et à chaque bloc ; i = rang du bloc affiché, à partir de 0 ; "" = aperçu caché.
   Les rappels lisent aussi cet état : <span data-rappel="objet">…</span>, et RAPPELS.x(valeurs, { classe, email }). */
const clePartage = () => CLE+":"+(emailMoteur||"")+":partage";
let partage = null, partageDe = null;
function lisPartage(){
  if(partageDe===clePartage() && partage) return partage;
  partageDe = clePartage(); partage = null;
  if(!APERCU) try{ partage = JSON.parse(localStorage.getItem(partageDe)); }catch(e){}
  if(!partage || typeof partage!=="object"){
    partage = {};
    if(!APERCU && typeof PARTAGE!=="undefined" && PARTAGE.depart) try{ partage = PARTAGE.depart(emailMoteur) || {}; }catch(e){ partage = {}; }
  }
  return partage;
}
function gardePartage(k, v){
  lisPartage()[k] = v;
  if(!APERCU) try{ localStorage.setItem(partageDe, JSON.stringify(partage)); }catch(e){}
  apercuDirect();
}
function apercuDirect(){
  const n = document.getElementById("apercu-direct");
  if(!n || typeof PARTAGE==="undefined" || !PARTAGE.apercu) return;
  const h = PARTAGE.apercu(lisPartage(), ici, { classe:classeMoteur }) || "";
  n.hidden = !h; n.innerHTML = h;
}
/* Une rédaction (ou l'activité d'une question « mixte ») dont la zone est déjà commencée : elle se rouvre seule (q.ouvre). */
const commencee = Q => !!Q && (Q.type==="mixte" ? commencee(Q.activite) : !!(Q.commun && Q.zone && String(lisPartage()[Q.zone.cle || "texte"] || "").trim()));

/* À l'affichage d'un bloc : on recoche ses cases gardées. L'événement « change » rejoue ce qu'une coche fait
   (animation de la case suivante, camembert). */
function recocheCases(){
  if(DECLARATIF){   // les cases viennent du serveur (ou du poste, hors suivi) : rien n'est renvoyé
    recoche = true;
    casesIci().forEach((x,k)=>{ if(etat.cases[(ici+1)+"."+(k+1)] && !x.checked){ x.checked = true; x.dispatchEvent(new Event("change",{bubbles:true})); } });
    recoche = false; return;
  }
  const g = lisCases()[ici], c = casesIci();
  if(!g || !c.length || g.n!==c.length) return;   // la consigne a changé : on ne recoche rien
  g.c.forEach(k=>{ const x = c[k]; if(x && !x.checked){ x.checked = true; x.dispatchEvent(new Event("change",{bubbles:true})); } });
}

/* Les blocs ouverts : le professeur (ou le moment « atelier » de la séquence) ouvre la classe
   jusqu'à un bloc ; les suivants portent un cadenas dans la barre. Il arrive avec etat() au démarrage, puis avec moment() toutes les 5 s
   (sequence-eleve.js appelle PAS_A_PAS.plafond). Les blocs déjà validés restent lisibles. */
let plafond = null;
const enPause = () => !!plafond && !APERCU && plafond.bloc<BLOCS.length && ici>=plafond.bloc && (DECLARATIF ? !complet(ici) : ici>=etat.atteint);
function recoitPlafond(p){
  p = p && Number(p.bloc)>0 ? { bloc:Number(p.bloc), message:String(p.message||"") } : null;
  if(JSON.stringify(p)===JSON.stringify(plafond)) return;
  const avant = enPause(); plafond = p;
  if(avant || enPause()) affiche(); else barre();
}
function pause(z){
  z.append(txt("div","numero","🔒 Blocs 1 à "+plafond.bloc+" ouverts"), txt("h2",null,"Le bloc "+(plafond.bloc+1)+" n’est pas encore ouvert"),
    txt("p","stop",plafond.message || "On attend la correction ensemble."),
    txt("p",null,"En attendant, reviens sur tes blocs : clique sur une pastille ✓, juste au-dessus. Pour chacun, sais-tu expliquer l’erreur à ton voisin, sans lire l’explication ?"),
    txt("p","note","Le professeur ouvre la suite : le cadenas 🔒 disparaîtra tout seul, sans recharger la page."));
  const nav = el("div","actions"), avant = txt("button","btn vide","← Bloc précédent"); avant.type = "button";
  avant.addEventListener("click",()=>{ ici = Math.min(ici, BLOCS.length, plafond.bloc)-1; affiche(); });
  nav.append(avant);
  /* Les prolongements vivent hors du fil des blocs (<details id="plus-loin"> de la page) : l'attente y mène. */
  const loin = document.getElementById("plus-loin");
  if(loin){ loin.hidden = false; const b = txt("button","btn vide","⚡ En attendant : un prolongement"); b.type = "button";
    b.addEventListener("click",()=>{ loin.open = true; loin.scrollIntoView({ behavior:matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block:"start" }); }); nav.append(b); }
  z.append(nav);
  document.body.dataset.pret = "1";
}

/* B.gestes = une liste de consignes (HTML permis) : une case à cocher par geste, à l'impératif.
   Un geste peut porter son « ne fais pas » : {geste:'…', attention:'⚠️ …'}, un encadré sous la case, jamais dans son texte.
   {geste:'…', sous:'<img …>'} : du HTML sous la case (un extrait à recopier, une aide repliée).
   {geste:'…', trous:{ titre, intro, bravo, variantes:[{ texte, mots, pieges }] }} : un texte à trous d'entraînement sous
   la case, corrigé dans la page. En mode déclaratif, sa réussite permet de cocher le geste effectué dans Docs.
   {geste:'…', accord:true} (mode déclaratif) : la case de l'accord du professeur, voir accordCases().
   {geste:'…', but:'Passe à la page suivante'} : le but, en titre au-dessus du geste (Vincent, 30/11/2026 : « d'abord
   dire "passe à la page suivante", puis le comment »). Il se pose sur la première case d'une vue (`ensembles`) : le
   titre dit ce qu'on obtient, les gestes numérotés en dessous disent comment. Du texte, sans étiquette « quoi / comment ». */
const gestesHtml = l => !l ? "" : '<ol class="etapes">'+l.map(g=>{const [t,a,s,b]=typeof g==="string"?[g,"","",""]:[g.geste,g.attention,g.sous,g.but];
  return '<li>'+(b?'<p class="but-geste">'+b+'</p>':'')+'<label><input type="checkbox"><span>'+t+'</span></label>'+(a?'<p class="attention">'+a+'</p>':'')+(s?'<div class="sous-case">'+s+'</div>':'')+'</li>';}).join("")+'</ol>';
/* « 🔊 Écouter la consigne » (idée 5 des améliorations, 03/12/2026) : la synthèse vocale du navigateur lit le but et le
   geste affiché, pas les animations ni la question de preuve. Pour l'élève qui lit lentement ou décroche à la lecture.
   Rien n'est envoyé ni gardé : Chrome lit avec une voix française du poste, ou sa voix en ligne. Sans synthèse vocale,
   pas de bouton. Changer d'étape coupe la lecture.
   Désactivé le 03/12/2026 (Vincent) : la voix de Chrome est trop mauvaise, et en classe les élèves n'ont pas l'occasion
   d'écouter. Le code reste : remettre ECOUTER_ACTIF à true suffit pour que le bouton revienne sous le titre de l'étape.
   En contrepartie, le but de l'étape (.but) est mis en évidence dans fiche.css. */
const ECOUTER_ACTIF = false;
const VOIX = ECOUTER_ACTIF && typeof speechSynthesis !== "undefined" && typeof SpeechSynthesisUtterance !== "undefined";
const ECOUTER = "🔊 Écouter la consigne";
/** Ce qui se lit : le but de l'étape, puis, pour chaque geste visible, son but, son texte et son « attention ». */
function texteAEcouter(z){
  const vu = n => !!n && n.offsetParent !== null, morceaux = [];
  const but = z.querySelector(":scope > .but"); if(vu(but)) morceaux.push(but.innerText);
  const lignes = [...z.querySelectorAll(".faire ol.etapes > li")].filter(vu);
  if(lignes.length) lignes.forEach(li=>[".but-geste", "label > span", ".attention"].forEach(sel=>{ const n = li.querySelector(sel); if(vu(n)) morceaux.push(n.innerText); }));
  else { const f = z.querySelector(".faire"); if(vu(f)) morceaux.push(f.innerText); }
  return morceaux.join(". ").replace(/\p{Extended_Pictographic}|\uFE0F/gu, "").replace(/\s*[▸›→]\s*/g, ", puis ")
    .replace(/\s*\n+\s*/g, ". ").replace(/\s+/g, " ").replace(/([.!?:])\s*\./g, "$1").replace(/^[.\s]+/, "").trim();
}
function boutonEcouter(z){
  if(!VOIX) return;
  const h = z.querySelector(":scope > h2"); if(!h || !z.querySelector(".faire")) return;
  const b = txt("button", "btn vide ecouter", ECOUTER); b.type = "button";
  b.style.cssText = "width:auto;justify-self:start;align-self:flex-start;display:inline-flex;align-items:center;gap:6px;font-size:.95rem;padding:6px 14px;margin:0 0 10px";   // toutes les fiches, avec ou sans fiche.css
  b.addEventListener("click", ()=>{
    if(speechSynthesis.speaking){ speechSynthesis.cancel(); return; }
    const t = texteAEcouter(z); if(!t) return;
    const u = new SpeechSynthesisUtterance(t); u.lang = "fr-BE"; u.rate = 0.95;
    const fr = speechSynthesis.getVoices().filter(v=>/^fr/i.test(v.lang));
    u.voice = fr.find(v=>/^fr-BE/i.test(v.lang)) || fr.find(v=>/^fr-FR/i.test(v.lang)) || fr[0] || null;
    u.onend = u.onerror = ()=>{ b.textContent = ECOUTER; };
    b.textContent = "⏹ Arrêter la lecture";
    speechSynthesis.speak(u);
  });
  h.after(b);
}
/* Un geste à la fois : les cases et leurs aides restent les mêmes, seul leur affichage change.
   La vue complète est toujours accessible ; aucune validation supplémentaire ni appel au serveur. */
let tousLesGestes = false;
function rythmeGestes(z, navEtape){
  const liste = z.querySelector(".faire > ol.etapes, .fais ol.etapes");
  if(!liste || liste.children.length<2) return;
  liste.classList.add("gestes-progressifs");
  const lignes = [...liste.children];
  const cases = lignes.map(li=>li.querySelector("label input[type=checkbox]"));
  if(cases.some(c=>!c)) return;
  const outils = el("div","rythme-gestes");
  const statut = txt("p","rythme-statut",""); statut.setAttribute("role","status");
  const piste = el("div","piste-gestes");
  piste.setAttribute("aria-hidden","true"); // Le statut annonce déjà la progression.
  const segments = cases.map(()=>el("span","segment-geste"));
  const etoile = txt("span","etoile-gestes","★");
  piste.append(...segments, etoile);
  const actions = el("div","actions");
  const vue = txt("button","btn vide",""); vue.type = "button";
  const aide = txt("button","btn vide","Un coup de pouce"); aide.type = "button";
  /* Écran léger (Vincent, 25/11/2026 : « que l'élève n'ait que la consigne ») : ni « Voir tous les gestes », qui
     prêtait à confusion (ce qui doit se voir ensemble est regroupé en une vue), ni « Un coup de pouce », qui faisait
     double emploi : l'animation du geste en cours est déjà ouverte, et l'aide écrite reste « Ça coince ? », puis la cloche. */
  /* Revenir à un geste déjà coché (Vincent, 27/11/2026, en classe : « impossible de retourner sur geste 2 ») : sans
     « Voir tous les gestes », l'écran léger n'avait aucun chemin vers un geste fait. « ← Geste précédent » le remontre,
     avec sa case : on le relit, on peut le décocher ; « Geste suivant → » ramène au geste en cours. */
  const recul = el("div","recul-gestes");
  const avant = txt("button","btn vide","← Geste précédent"); avant.type = "button";
  const apres = txt("button","btn vide","Geste suivant →"); apres.type = "button";
  /* Un seul bouton de retour (Vincent, 02/12/2026 : les élèves confondaient « ← Geste précédent », en haut, et
     « ← Étape précédente », en bas ; « étape devient geste jusqu'à l'étape »). En écran léger, les deux boutons des
     gestes prennent la place des boutons d'étape, en bas : tant qu'un geste précède, on lit « ← Geste précédent » ;
     au premier geste de l'étape, le même emplacement redevient « ← Étape précédente ». Idem à droite pendant une
     relecture : « Geste suivant → », puis « Étape suivante → ». */
  /* Écran léger, depuis le 07/12/2026 (Vincent : « ← Geste précédent », en bas sous la question, restait introuvable,
     et deux paires de boutons avancer / reculer à deux endroits déroutent) : plus de bouton de geste. Les gestes
     cochés restent à l'écran, repliés sur une ligne, et un clic sur la ligne les rouvre (voir maj) ; la rangée du
     bas ne porte plus que les boutons d'étape. */
  const enBas = false;
  if(!LEGER) recul.append(avant, apres);
  if(LEGER) outils.append(statut, piste);
  else { actions.append(avant, apres, vue, aide); outils.append(statut, piste, actions); }
  liste.before(outils);
  const consignes = BLOCS[ici].libelleConsigne;
  /* B.ensembles = [[1,2,3],[4],[5,6,7]] : les cases d'un même geste de sens s'affichent ensemble, sur une seule vue
     (Rat de ville, Vincent, 25/11/2026 : « je complète la phrase puis je la recopie » tient sur la même vue). Les
     cases restent les mêmes, avec les mêmes clés « étape.rang » : rien ne change au Journal ni à cours.json.
     Une case absente des ensembles forme une vue à elle seule. */
  const vues = []; const vueDe = cases.map(()=>-1);
  (BLOCS[ici].ensembles||[]).forEach(e=>{ const v = e.map(n=>n-1).filter(k=>k>=0 && k<cases.length && vueDe[k]<0); if(v.length){ v.forEach(k=>{ vueDe[k] = vues.length; }); vues.push(v); } });
  cases.forEach((c,k)=>{ if(vueDe[k]<0){ vueDe[k] = vues.length; vues.push([k]); } });
  /* Une seule vue (Vincent, 01/12/2026, mini-cours d'évaluation : « la bande avec partie 1/1 est ici inutile ») : tout
     est déjà à l'écran, la bande d'avancement ne dit rien. Le bouton « C'est fait » porte l'état. */
  if(vues.length===1) outils.hidden = true;
  vues.sort((a,b)=>a[0]-b[0]); vues.forEach((v,i)=>v.forEach(k=>{ vueDe[k] = i; }));
  /* Une seule case par vue (Vincent, 25/11/2026) : dans une vue de plusieurs cases, les gestes sont numérotés sans
     case, et un seul bouton « C'est fait » coche en coulisse toutes les cases de la vue. Les cases d'origine restent
     (clés « étape.rang », serveur, tableau) : seule leur case disparaît de l'écran. Une vue qui porte un accord du
     professeur garde ses cases. Le bouton est grisé tant qu'une case de la vue est verrouillée (accord, texte à trous). */
  const boutonDe = cases.map(()=>null), majBoutons = [], demoDe = cases.map(()=>null);
  const fusionneDemos = (v, b)=>{
    const demos = BLOCS[ici].demos||{}, avec = v.filter(k=>demos[String(k+1)] && lignes[k].querySelector(":scope > details.demo-case"));
    if(avec.length<2 || typeof Demo==="undefined" || !Demo.cree) return;
    const morceaux = [];
    avec.forEach(k=>{ const [cle, images] = demos[String(k+1)], dernier = morceaux[morceaux.length-1];
      if(dernier && dernier[0]===cle && dernier[1] && images) dernier[1] = dernier[1].concat(images); else morceaux.push([cle, images ? images.slice() : images]);
      lignes[k].querySelector(":scope > details.demo-case").remove(); });
    const d = el("details","demo-case demo-vue"); let boites = null;
    d.append(txt("summary",null,"👀 Regarde comment faire"));
    d.addEventListener("toggle",()=>{
      if(d.open){ if(typeof DemoLecteur!=="undefined" && DemoLecteur.arrete) DemoLecteur.arrete();
        if(!boites){ boites = morceaux.map(([cle, images])=>Demo.cree(cle, true, images)).filter(Boolean); d.append(...boites); } else boites.forEach(x=>x.joue()); }
      else if(boites) boites.forEach(x=>x.stop());
    });
    b.before(d); v.forEach(k=>{ demoDe[k] = d; });
  };
  vues.forEach(v=>{
    if(v.length<2 || v.some(k=>{ const g = (BLOCS[ici].gestes||[])[k]; return g && g.accord; })) return;
    v.forEach((k,r)=>{ lignes[k].classList.add("sous-geste"); lignes[k].querySelector(":scope > label").dataset.n = (r+1)+"."; });
    const b = el("button","fait-vue"); b.type = "button"; b.setAttribute("role","checkbox");
    b.append(el("span","boite"), txt("span",null,"C’est fait")); b.firstChild.setAttribute("aria-hidden","true");
    lignes[v[v.length-1]].append(b); v.forEach(k=>{ boutonDe[k] = b; });
    /* Un seul bloc par vue (Vincent, 25/11/2026 : « fait qu'un seul bloc pour les 3 et un regarde comment faire avec
       les 2 ») : les lignes de la vue se soudent en une carte, et leurs « Regarde comment faire » n'en font qu'un, placé
       au-dessus du bouton. Deux animations de la même clé se mettent bout à bout (images [0,1] + [2,3]). */
    v.forEach((k,r)=>{ if(r>0) lignes[k].classList.add("vue-suite"); if(r<v.length-1) lignes[k].classList.add("vue-avant"); });
    fusionneDemos(v, b);
    const etatBouton = ()=>{ const tout = v.every(k=>cases[k].checked); b.setAttribute("aria-checked",String(tout)); b.classList.toggle("coche",tout);
      b.disabled = !tout && v.some(k=>cases[k].disabled && !cases[k].checked); };
    b.addEventListener("click",()=>{
      const val = !v.every(k=>cases[k].checked);
      v.forEach(k=>{ if(cases[k].checked!==val && !cases[k].disabled){ cases[k].checked = val; cases[k].dispatchEvent(new Event("change",{bubbles:true})); } });
      etatBouton(); maj(true, val ? cases[v[v.length-1]] : null);
      if(val){ const suite = cases.findIndex(c=>!c.checked); if(suite>=0 && demoDe[suite] && !demoDe[suite].open) demoDe[suite].open = true; }
    });
    const obs = new MutationObserver(etatBouton); v.forEach(k=>obs.observe(cases[k],{attributes:true,attributeFilter:["disabled"]}));
    majBoutons.push(etatBouton);
  });
  /* Décocher une case ne replie pas la liste : les autres gestes restent visibles, seule la case cliquée change
     (Vincent, 27/11/2026, en classe : « tout le bloc se replie »). Vaut jusqu'au prochain affichage de l'étape. */
  let garderTout = false, relue = null;   // relue = la vue d'un geste déjà fait, remontrée par « ← Geste précédent »
  const maj = (deplace=false, gesteCoche=null)=>{
    const courant = cases.findIndex(c=>!c.checked), faits = cases.filter(c=>c.checked).length;
    if(gesteCoche || courant<0 || garderTout || (relue!==null && relue>=vueDe[courant])) relue = null;
    const enCours = courant<0 ? -1 : vueDe[courant], vue_ = relue!==null ? relue : enCours, groupe = vues.length<cases.length;
    const vuesFaites = vues.filter(v=>v.every(k=>cases[k].checked)).length;
    statut.textContent = courant<0 ? (consignes ? "Toutes les consignes sont cochées." : "Tous les gestes sont cochés.")
      : groupe ? "Partie "+(vue_+1)+" sur "+vues.length+" · "+vuesFaites+" faite"+(vuesFaites>1 ? "s" : "")+". Fais les gestes dans l’ordre, puis coche."
      : (consignes || "Geste")+" "+(courant+1)+" sur "+cases.length+" · "+faits+(consignes ? " accomplie" : " accompli")+(faits>1 ? "s" : "")+". Coche après avoir fait l’action.";
    /* Pendant une relecture, le statut ne change pas (Vincent, 07/12/2026 : « garder toujours l'essentiel à l'écran »,
       pas d'explication de plus) : la ligne rouverte et le geste en cours, replié en dessous, se suffisent. */
    if(relue!==null && !LEGER) statut.textContent = "Tu relis "+(groupe ? "la partie "+(relue+1) : (consignes ? "la consigne " : "le geste ")+(vues[relue][0]+1))+" (case déjà cochée). Pour le refaire, décoche sa case.";
    avant.hidden = tousLesGestes || garderTout || courant<0 || vue_<=0;
    apres.hidden = relue===null;
    if(enBas){ navEtape.avant.hidden = !avant.hidden; if(navEtape.suite) navEtape.suite.hidden = !apres.hidden; }
    vue.textContent = tousLesGestes ? (consignes ? "Une consigne à la fois" : "Un geste à la fois") : (consignes ? "Voir toutes les consignes" : "Voir tous les gestes");
    vue.setAttribute("aria-pressed",String(tousLesGestes));
    lignes.forEach((li,k)=>{
      li.value = k+1;
      const ailleurs = !tousLesGestes && !garderTout && courant>=0 && vueDe[k]!==vue_;
      /* Les gestes déjà cochés restent à l'écran, repliés sur une ligne : un clic les rouvre (Vincent, 07/12/2026,
         3F Labo 08 : « les élèves ne savent pas revenir en arrière […] on ne voit que le dernier geste par bloc » ;
         « ← Geste précédent », sous la preuve, était trop loin des gestes). Pas de libellé « Revoir » : un clic sur la
         ligne suffit (Vincent, même jour). Pendant une relecture, le geste en cours reste visible, replié : un clic y
         ramène. */
      const replie = ailleurs && (cases[k].checked || (relue!==null && vueDe[k]===enCours));
      li.hidden = ailleurs && !replie;
      li.classList.toggle("geste-replie",replie);
      if(replie){ li.tabIndex = 0; li.setAttribute("role","button"); li.setAttribute("aria-label",(cases[k].checked ? "Rouvrir le geste " : "Revenir au geste ")+(k+1)+" : "+li.querySelector("label > span").innerText); }
      else { li.removeAttribute("tabindex"); li.removeAttribute("role"); li.removeAttribute("aria-label"); }
      if(li.hidden || replie) li.querySelectorAll("details.demo-case[open]").forEach(d=>{ d.open = false; });
      li.classList.toggle("geste-actuel",k===courant && !boutonDe[k]);
      li.classList.toggle("geste-accompli",cases[k].checked);
    });
    segments.forEach((segment,k)=>{
      segment.classList.toggle("rempli",cases[k].checked);
      segment.classList.toggle("vient-de-remplir",cases[k]===gesteCoche);
    });
    majBoutons.forEach(f=>f());
    if(gesteCoche){ const av = z.querySelector("details.avant-repliable"); if(av) av.open = false; }
    /* Écran léger : tant qu'il reste des gestes, la question d'après (« À toi de jouer ») reste en retrait ; le dernier
       geste coché, elle passe au premier plan (Vincent, 26/11/2026 : « on met en avant la tâche actuelle, puis le bloc
       suivant est mis en évidence »). Une hypothèse (type enquete) se pose avant d'agir : jamais en retrait. */
    if(LEGER){
      z.classList.toggle("gestes-en-cours",courant>=0);
      const p = courant<0 && gesteCoche ? z.querySelector(".preuve.apres-gestes") : null;
      if(p) setTimeout(()=>p.scrollIntoView({block:"center",behavior:matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth"}),350);
    }   // écran léger : « À observer » se replie au premier geste
    etoile.classList.toggle("complete",courant<0);
    etoile.classList.toggle("celebre",courant<0 && gesteCoche!==null);
    aide.hidden = courant<0;
    if(deplace && !tousLesGestes){
      const cible = courant<0 ? (LEGER ? null : vue) : boutonDe[courant] && !boutonDe[courant].disabled ? boutonDe[courant] : cases[courant].disabled ? lignes[courant].querySelector("button") || vue : cases[courant];
      if(cible) cible.focus({preventScroll:true});
    }
  };
  vue.addEventListener("click",()=>{ tousLesGestes = !tousLesGestes; maj(); });
  const enCoursVue = ()=>{ const c = cases.findIndex(x=>!x.checked); return c<0 ? -1 : vueDe[c]; };
  avant.addEventListener("click",()=>{ const v = (relue!==null ? relue : enCoursVue())-1; if(v<0) return; relue = v; maj(); (avant.hidden ? apres : avant).focus({preventScroll:true}); });
  apres.addEventListener("click",()=>{ if(relue===null) return; relue = relue+1>=enCoursVue() ? null : relue+1; maj(); (apres.hidden ? avant : apres).focus({preventScroll:true}); });
  /* Un geste replié se rouvre d'un clic, sans toucher à sa case (capture : le clic n'atteint jamais la case). */
  const rouvre = li=>{ const k = lignes.indexOf(li), v = vueDe[k]; relue = v===enCoursVue() ? null : v; maj(); li.focus({preventScroll:true}); };
  liste.addEventListener("click",e=>{ const li = e.target.closest("li.geste-replie"); if(!li || li.parentNode!==liste) return;
    e.preventDefault(); e.stopPropagation(); rouvre(li); },true);
  liste.addEventListener("keydown",e=>{ if(e.key!=="Enter" && e.key!==" ") return; const li = e.target;
    if(!li.classList || !li.classList.contains("geste-replie") || li.parentNode!==liste) return; e.preventDefault(); rouvre(li); });
  aide.addEventListener("click",()=>{
    const courant = cases.findIndex(c=>!c.checked);
    const demo = courant<0 ? null : demoDe[courant] || lignes[courant].querySelector("details.demo-case");
    const cible = demo || document.getElementById("coince");
    if(cible){ cible.open = true; const titre = cible.querySelector("summary"); if(titre) titre.focus(); cible.scrollIntoView({block:"nearest",behavior:matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth"}); }
  });
  liste.addEventListener("change",e=>{
    /* Écran léger : décocher ne fige plus la liste ouverte (Vincent, 07/12/2026 : après décocher puis recocher, le geste
       ne se repliait plus). Les gestes faits restant à l'écran, repliés, rien n'est perdu ; le geste décoché redevient
       celui en cours, et se replie de nouveau quand on le recoche. */
    if(cases.includes(e.target)){ if(e.isTrusted && !e.target.checked && !LEGER) garderTout = true; maj(e.isTrusted && !garderTout, e.isTrusted && e.target.checked ? e.target : null); }
  });
  maj();
  /* Écran léger : à l'ouverture, seule l'animation de la case à faire est ouverte. Le lecteur ouvre la première
     animation de la liste, qui peut être celle d'une case cochée ou d'une autre case de la vue (25/11/2026). */
  if(LEGER){
    const c = cases.findIndex(x=>!x.checked);
    lignes.forEach((li,k)=>{ const d = li.querySelector(":scope > details.demo-case"); if(d && d.open && k!==c) d.open = false; });
    const d0 = c<0 ? null : demoDe[c] || lignes[c].querySelector(":scope > details.demo-case"); if(d0 && !d0.open) d0.open = true;
  }
}
/* Une seule fois : copie du lien data-a-cote du haut de page dans « Ça coince ? » (.aide-outils), en petit.
   La copie garde data-a-cote (l'extension écoute les clics sur tout le document) mais perd data-auto. */
function rangeLienDocument(){
  const haut = document.querySelector(".page > .actions > a[data-a-cote]"), outils = document.querySelector("#coince .aide-outils");
  if(!haut || !outils || outils.querySelector("a[data-a-cote]")) return;
  haut.parentNode.classList.add("lien-document");
  const c = haut.cloneNode(true); c.removeAttribute("data-auto"); c.className = "btn vide";
  const d = el("div","actions"); d.append(c); outils.prepend(d);
}
/* La case de l'accord du professeur (mode déclaratif, Rat de ville, Vincent, 20/11/2026) : {geste:'…', accord:true}.
   L'élève ne la coche pas lui-même : le bouton « Je demande l'accord du professeur » sonne la cloche avec le motif
   « accord » (pastille verte au tableau, hors « Où le groupe bute », hors limite des 3 sonneries). Quand le professeur
   clique « Accord donné » sur sa ligne du tableau, la case se coche toute seule (au plus 15 s après, ou à la
   prochaine ouverture de la fiche) et elle est enregistrée comme les autres. Tant qu'elle n'est pas cochée, les
   cases suivantes de l'étape restent grisées 🔒 (impossibles à cocher), mais leur consigne et leurs animations restent
   lisibles : l'élève doit pouvoir lire la procédure, et rendre, même sans avoir montré (Vincent, 20/11/2026). Éteindre la cloche (« Je me suis débloqué ») retire la demande.
   Hors suivi ou en aperçu, il n'y a pas de professeur au bout : la case se coche à la main.
   Ce verrou est dans la page seulement : Classroom, lui, laisse rendre à tout moment. */
/* accord:true, ou accord:{ bouton, attente, ok } pour d'autres mots que ceux-ci. */
const ACCORD_TEXTES = { bouton:"🔔 Je demande l’accord du professeur", attente:"✋ Ton professeur sait que tu attends son accord. En attendant, relis ton document : cette case se cochera toute seule.", ok:"✅ Le professeur a donné son accord : tu peux rendre." };
const ACCORD_ATTEND = "✋ Ton professeur sait que tu attends qu’il regarde ton document.";
let attendAccord = null;   // "étape.rang" de la case d'accord en attente
/* La demande est-elle arrivée au serveur ? Tant que non, l'état lu par la relève des 15 s est celui d'AVANT le clic :
   un accord déjà donné à une autre étape, ou une ancienne cloche fermée. Le 24/11/2026, chez eleve.test, la case 10.1
   s'est cochée seule ainsi : le Journal montre « aide accord » à 14:40:27 et « case 1:1 » à 14:40:28, l'état lu étant
   celui de sa cloche éteinte à l'étape 2 ({active:false}, que la page prenait pour un accord). */
let accordPose = false;
/* L'état rendu par etatAide vaut-il accord pour la case `cle` ? Le serveur dit « accord » et l'étape : un accord donné
   pour une autre étape ne compte pas. Un serveur d'avant le 20/11/2026 ne dit pas « accord » : fermé = accordé. */
const accordPour = (r, cle) => !!r && r.accord!==false && (r.accord!==true || !r.bloc || String(r.bloc)===String(cle).split(".")[0]);
/* Plusieurs étapes peuvent porter une case d'accord (Rat de ville : après la structure, puis avant la remise).
   casesAccord() = leurs clés ; caseAccord(bloc) = celle de l'étape `bloc` donnée par le serveur (etatAide), sinon,
   pour un serveur qui ne la donne pas : la seule case d'accord du cours, ou rien (on ne devine pas laquelle). */
const casesAccord = () => { const l = []; BLOCS.forEach((B,i)=>{ const k = (B.gestes||[]).findIndex(g=>g && g.accord); if(k>=0) l.push((i+1)+"."+(k+1)); }); return l; };
const caseAccord = bloc => { const l = casesAccord(); return bloc ? l.find(c=>c.split(".")[0]===String(bloc)) || null : l.length===1 ? l[0] : null; };
function accordCases(z, B){
  if(!DECLARATIF || ici>=BLOCS.length) return;
  const k = (B.gestes||[]).findIndex(g=>g && g.accord); if(k<0) return;
  const lis = [...z.querySelectorAll(".faire > ol.etapes > li")], li = lis[k]; if(!li) return;
  if(!document.getElementById("style-accord")){
    const st = el("style"); st.id = "style-accord";
    st.textContent = ".zone-accord{margin:8px 0 4px}.zone-accord p{margin:0}"
      +".faire li.ferme-accord>label{cursor:default}.faire li.ferme-accord input{cursor:not-allowed;opacity:.45}"
      +".note-accord{margin:6px 0;padding:8px 12px;border-radius:10px;border:2px dashed var(--doux,#5b6873);font-weight:700}";
    document.head.append(st);
  }
  const cle = (ici+1)+"."+(k+1), ok = !!etat.cases[cle], T = Object.assign({}, ACCORD_TEXTES, typeof B.gestes[k].accord==="object" ? B.gestes[k].accord : null);
  if(SUIVI && !APERCU){
    li.querySelector("input[type=checkbox]").disabled = true;
    const zone = el("div","zone-accord");
    if(ok) zone.append(txt("p","retour juste",T.ok));
    else if(attendAccord===cle && enAide) zone.append(txt("p","note",T.attente));
    else { const b = txt("button","btn plein",T.bouton); b.type = "button"; b.addEventListener("click",()=>demandeAccord(cle)); zone.append(b); }
    li.querySelector("label").after(zone);
  }
  if(ok) return;
  let ferme = 0;
  lis.slice(k+1).forEach((x,j)=>{ if(etat.cases[(ici+1)+"."+(k+j+2)]) return; x.querySelector("input[type=checkbox]").disabled = true; x.classList.add("ferme-accord"); ferme++; });
  if(ferme) li.append(txt("p","note-accord","🔒 Les cases suivantes se cochent quand le professeur a donné son accord. Tu peux déjà lire la suite."));
}
/* Le professeur a validé lui-même les étapes 1 à n (tableau ▸ « ✓ Valider », validerEleve dans Code.gs) : la fiche
   avance sans preuve. La nouvelle arrive avec l'état de la cloche (etatAide, { valide:n }) quand elle est allumée ;
   sans cloche, c'est etat() qui le dit au rechargement de la page. Ne recule jamais, et ne fait rien si l'élève en
   est déjà là. Cours à cases : toutes les cases de ces étapes se cochent (le serveur les compte déjà). */
function valideParProf(n){
  n = Math.min(Math.floor(Number(n))||0, BLOCS.length); if(n<1) return;
  if(DECLARATIF){
    let neuf = 0;
    for(let i=0;i<n;i++) for(let j=1;j<=nbCases(i);j++){ const k = (i+1)+"."+j; if(!etat.cases[k]){ etat.cases[k] = true; neuf++; } }
    if(!neuf) return;
    if(ici<n) ici = Math.min(n, BLOCS.length-1);
  } else {
    if(n<=etat.atteint) return;
    etat.atteint = n; ici = Math.min(n, BLOCS.length);
  }
  ecrit(etat); affiche(); scrollTo(0,0);
  bravo("✅ Ton professeur a validé "+(n>1 ? "les étapes 1 à "+n : "l’étape 1")+" : continue !", true);
}
/* Redessine l'étape affichée sans perdre la place dans la page. */
const redessine = () => { const y = scrollY; affiche(); scrollTo(0, y); };
function demandeAccord(cle){
  if(etatEnvoi || (enAide && attendAccord===cle)) return;
  numeroAide++;
  const ancre = document.getElementById("aide"), commun = typeof Cloche!=="undefined";
  if(commun) Cloche.ferme(ancre);
  blocAide=Number(cle.split(".")[0]);
  attendAccord = cle; accordPose = false; allumeAide(true);
  document.getElementById("aide-texte").textContent = ACCORD_ATTEND;
  redessine();
  google.script.run.withSuccessHandler(()=>{ if(attendAccord===cle) accordPose = true; })
    .withFailureHandler(err=>{
      attendAccord = null; allumeAide(false); redessine();
      if(commun) Cloche.refuse({ ancre, plein: /sonneries/.test(String(err && err.message || "")), coince: document.getElementById("coince"),
        info: new Promise(ok=>google.script.run.withSuccessHandler(ok).withFailureHandler(()=>ok(null)).cloches(COURS)) });
    })
    .noter(COURS, { etape:Number(cle.split(".")[0]), type:"aide", reponse:"accord" });
}
/* Le professeur a donné son accord : la case se coche et s'enregistre comme si l'élève l'avait cochée. */
function accordRecu(cle){
  attendAccord = null;
  if(!cle || etat.cases[cle]) return;
  const [e, r] = cle.split(".").map(Number);
  const avant = complet(e-1);
  etat.cases[cle] = true; ecrit(etat); barre();
  declare({ etape:e, type:"case", reponse:r+":1" });
  if(!avant && complet(e-1)){ bravo("⭐ Étape "+e+" réussie : « "+BLOCS[e-1].titre+" » !", true); decouvreEtape(e-1); confettis(); }
  else bravo("✅ Le professeur a regardé ton document : accord donné !", true);
  if(ici===e-1) redessine();
}
function entrainements(z, B){
  const lis = z.querySelectorAll(".faire > ol.etapes > li");
  (B.gestes||[]).forEach((g,k)=>{
    const T = g && g.trous; if(!T || !lis[k]) return;
    const V = T.variantes[Math.floor(Math.random()*T.variantes.length)];
    const boite = el("div","trous-bloc"), zone = el("div"), dit = txt("p","note",""); dit.setAttribute("role","status");
    if(T.titre) boite.append(txt("h3",null,T.titre));
    if(T.intro) boite.append(txt("p",null,T.intro));
    boite.append(zone, dit); lis[k].append(boite);
    const caseDocs = lis[k].querySelector("label input[type=checkbox]");
    if(T.ligneDocs){
      const etiquette = caseDocs.closest("label");
      const titre = txt("h3",null,"Ici · Complète la phrase");
      boite.prepend(titre);
      const dansDocs = (annoncer)=>{
        let mot = 0;
        const phrase = V.texte.replace(/___/g,()=>V.mots[mot++]).replace(/ +([.,])/g,"$1");
        titre.textContent = "Dans Docs · Écris cette phrase à la ligne "+T.ligneDocs;
        zone.replaceChildren(txt("p","phrase-a-reporter",phrase));
        if(T.modeleApres) zone.append(el("div",null,T.modeleApres));
        dit.textContent = "";
        etiquette.querySelector("span").textContent = "Ma ligne "+T.ligneDocs+" est écrite";
        caseDocs.disabled = false; etiquette.hidden = false;
        if(annoncer){ titre.tabIndex=-1; titre.focus({preventScroll:true}); }
      };
      boite.after(etiquette);
      if(etat.cases[(ici+1)+"."+(k+1)]){ dansDocs(false); return; }
      etiquette.hidden = true; caseDocs.disabled = true;
      trous(zone,V,()=>dansDocs(true),message=>{ dit.textContent=message; });
      return;
    }
    if(DECLARATIF && !etat.cases[(ici+1)+"."+(k+1)]){
      caseDocs.disabled = true;
      dit.textContent = "Complète la phrase pour pouvoir cocher le geste réalisé dans Docs.";
    }
    /* T.effacer = du HTML qui remplace la phrase réussie : l'élève écrit ensuite avec ses mots, sans l'avoir sous les yeux. */
    const efface = () => { if(!T.effacer) return; zone.replaceChildren(el("div","apres-trous",T.effacer)); boite.querySelectorAll(":scope>p:not(.note)").forEach(p=>p.remove()); };
    if(T.effacer && (etat.cases||{})[(ici+1)+"."+(k+1)]){ efface(); dit.textContent = T.bravo || "Juste !"; boite.classList.add("reussi"); return; }
    trous(zone, V, ()=>{ caseDocs.disabled = false; dit.textContent = T.bravo || "Juste !"; boite.classList.add("reussi"); efface(); }, m=>{ dit.textContent = m; });
  });
}
/* const REPRISE (voir le mode déclaratif) : les gestes pour retrouver son travail, puis un bouton vers la première étape pas finie. */
function boiteReprise(){
  const k = Math.min(premierManque(), BLOCS.length-1), box = el("aside","repere reprendre");
  box.append(txt("h3",null,REPRISE.titre), el("div",null,REPRISE.html));
  const b = txt("button","btn plein","C’est fait : je reprends à l’étape "+(k+1)+" — "+BLOCS[k].titre); b.type = "button";
  b.addEventListener("click",()=>{ repriseVue = false; ici = k; affiche(); scrollTo(0,0); });
  box.append(b); return box;
}
/* E = { q:"question", choix:[["libellé","retour"],…], apres:"<p>l'analyse</p>", suite:"libellé du bouton de preuve" } */
function essaiHtml(E, fini){
  if(!document.getElementById("style-essai")){
    const st = el("style"); st.id = "style-essai";
    st.textContent = ".essai{display:grid;gap:10px}.essai .q-essai{font-weight:700;margin:0}.essai .choix-essai{display:flex;flex-wrap:wrap;gap:8px}.essai .retour-essai{display:grid;gap:6px;border-left:4px solid var(--accent,#1f5c73);padding:8px 12px;background:var(--fond-doux,rgba(31,92,115,.07));border-radius:8px}.essai .retour-essai p{margin:0}";
    document.head.append(st);
  }
  const d = el("div","faire essai"), ch = el("div","choix-essai"), r = el("div","retour-essai"); r.hidden = true;
  d.append(el("p","q-essai",E.q));
  E.choix.forEach(c=>{ const b = txt("button","btn vide",c[0]); b.type = "button";
    b.addEventListener("click",()=>{ ch.querySelectorAll("button").forEach(x=>{ x.className = "btn vide"; }); b.className = "btn plein";
      r.replaceChildren(el("p",null,"<b>"+c[1]+"</b>"), el("div",null,E.apres||"")); r.hidden = false; fini(); });
    ch.append(b); });
  d.append(ch, r); return d;
}
// La séance suivie est identifiée par le serveur. En accès libre, une séance dure le temps de l’onglet.
let seanceDuRappel, rappelCourant = null;
const rappelsAffiches = new Set();
function rappelDeSeance(debut){
  if(typeof RAPPEL_DEBUT_SEANCE==="undefined") return;
  if(debut) seanceDuRappel = debut;
  const place = document.getElementById("rappel-debut-seance");
  if(!place || (SUIVI && !APERCU && !emailMoteur)) return;
  const suivi = SUIVI && !APERCU;
  if(suivi && seanceDuRappel===undefined) return;
  const cle = CLE+":rappel:"+(suivi ? emailMoteur : APERCU ? "apercu" : "libre");
  const session = String(suivi && seanceDuRappel ? seanceDuRappel : "onglet");
  const identifiant = cle+":"+session;
  if(rappelCourant && rappelCourant.id===identifiant && rappelCourant.bloc===ici){
    if(!place.firstChild) place.innerHTML = RAPPEL_DEBUT_SEANCE;
    return;
  }
  if(rappelsAffiches.has(identifiant)) return;
  try {
    const stockage = suivi && seanceDuRappel ? localStorage : sessionStorage;
    if(stockage.getItem(cle)===session) return;
    stockage.setItem(cle,session);
  } catch(e){ /* Stockage indisponible : une fois pendant cette ouverture de la fiche. */ }
  rappelsAffiches.add(identifiant);
  rappelCourant = {id:identifiant, bloc:ici};
  place.innerHTML = RAPPEL_DEBUT_SEANCE;
}

let blocOuverture;
/* Sablier de l'étape (Vincent, 26/11/2026 ; aménagement DYS « sablier à disposition pour structurer son temps »).
   À disposition, jamais imposé : la durée du bloc (B.min) s'affiche sur un bouton, l'élève le lance s'il le veut.
   Le temps restant se vide dans une barre ; à zéro, un rappel doux, rien de bloquant ni de sonore.
   Le départ est gardé par bloc dans sessionStorage : un nouvel affichage du bloc ne remet pas le sablier à zéro.
   Une fiche peut le retirer : const SABLIER = false. */
const SAB_CLE = "sablier:"+COURS;
function sabDeparts(){ try{ return JSON.parse(sessionStorage.getItem(SAB_CLE))||{}; }catch(e){ return {}; } }
function sabEcrit(d){ try{ sessionStorage.setItem(SAB_CLE, JSON.stringify(d)); }catch(e){} }
let sabDepartsMem = sabDeparts(), sabTic = null;
function sablier(B){
  if((typeof SABLIER!=="undefined" && !SABLIER) || !(B.min>0)) return null;
  if(!document.getElementById("sablier-style")){
    const st = document.createElement("style"); st.id = "sablier-style";
    st.textContent = ".sablier{display:inline-flex;align-items:center;gap:8px;font:inherit;font-weight:700;letter-spacing:inherit;text-transform:none;color:inherit;background:none;border:1px solid currentColor;border-radius:999px;padding:2px 12px;cursor:pointer}"
      + ".sablier .barre{display:inline-block;width:70px;height:8px;border-radius:4px;background:color-mix(in srgb,currentColor 20%,transparent);overflow:hidden}"
      + ".sablier .barre i{display:block;height:100%;background:currentColor;transition:width 1s linear}"
      + ".sablier.fini{border-style:dashed}";
    document.head.append(st);
  }
  const cle = String(ici), b = el("button","sablier"); b.type = "button"; b.dataset.cle = cle; b.dataset.min = B.min;
  b.addEventListener("click",()=>{
    if(sabDepartsMem[cle]) delete sabDepartsMem[cle]; else sabDepartsMem[cle] = Date.now();
    sabEcrit(sabDepartsMem); sabMaj();
  });
  if(!sabTic) sabTic = setInterval(sabMaj, 1000);
  queueMicrotask(sabMaj);
  return b;
}
function sabMaj(){
  document.querySelectorAll("button.sablier").forEach(b=>{
    const min = Number(b.dataset.min), depart = sabDepartsMem[b.dataset.cle];
    b.classList.remove("fini");
    if(!depart){ b.innerHTML = "⏳ "+min+" min · Lancer le sablier"; b.title = "Un minuteur pour cette étape, si tu veux t'en servir."; return; }
    const reste = Math.max(0, Math.round((depart + min*60000 - Date.now())/1000));
    if(!reste){ b.classList.add("fini"); b.innerHTML = "⌛ Temps prévu écoulé : finis ta case, puis passe à la suite"; b.title = "Clique pour remettre le sablier à zéro."; return; }
    const mm = Math.floor(reste/60), ss = String(reste%60).padStart(2,"0");
    b.innerHTML = "⏳ "+mm+":"+ss+' <span class="barre"><i style="width:'+(100*reste/(min*60)).toFixed(1)+'%"></i></span>';
    b.title = "Clique pour arrêter le sablier.";
  });
}

function affiche(){
  if(attendVariante()) return;
  if(blocOuverture!==undefined && blocOuverture!==ici) blocOuverture = null;
  if(rappelCourant && rappelCourant.bloc!==ici) rappelCourant = null;
  if(DECLARATIF && ici!==placeNotee){   // la place de l'élève : gardée, et visible au tableau (« ouvert »)
    if(placeNotee>=0) envoie({ etape:Math.min(ici,BLOCS.length-1)+1, type:"ouvert" });
    placeNotee = ici; etat.ici = ici; ecrit(etat);
  }
  partIci = null; barre(); if(MISSIONS) bulle(); apercuDirect();
  queueMicrotask(recocheCases);   // une fois le bloc construit, ses animations comprises
  if(VOIX) speechSynthesis.cancel();
  const z = document.getElementById("bloc"); z.replaceChildren(); z.classList.remove("gestes-en-cours");
  if(CONSTATE){ if(finBloc) finBloc.abort(); finBloc = new AbortController(); }
  const liste = document.getElementById("coince-liste"); liste.replaceChildren();
  document.getElementById("coince").open = false;
  if(typeof DemoLecteur!=="undefined" && DemoLecteur.arrete) DemoLecteur.arrete();
  /* Les prolongements (#plus-loin) ne s'affichent que lorsqu'on attend (cadenas) ou qu'on a fini (Vincent, 12/11/2026). */
  const loin = document.getElementById("plus-loin"); if(loin){ loin.hidden = true; loin.open = false; }
  /* « Comment ça marche ? » (#intro) : sur la première page seulement, pour ne garder à l'écran que le nécessaire (Vincent, 20/11/2026). */
  const intro = document.getElementById("intro"); if(intro){ intro.hidden = ici!==0; if(ici!==0) intro.open = false; }
  /* Écran léger : passé la première page, l'en-tête se resserre (petite mascotte, ni surtitre) pour que l'étape
     monte en haut de l'écran (Vincent, 27/11/2026 : trop de choses en haut). */
  if(LEGER) document.documentElement.classList.toggle("au-travail", ici!==0);
  /* Le gros bouton « Retrouver mon document » (un lien data-a-cote posé au-dessus des étapes) ne sert qu'avant de
     commencer : au travail, le document est déjà ouvert à côté. Il passe dans « Ça coince ? », où on le cherche quand
     on a perdu son onglet (Vincent, 27/11/2026 : « le bouton retrouver mon doc reste apparent »). */
  if(LEGER) rangeLienDocument();
  if(enPause()){ pause(z); return; }
  if(ici >= BLOCS.length){ fin(z); return; }
  const B = blocVu(ici);
  if(CONSTATE && B.bravo) B._bravo = "Bravo, tu as vérifié : "+B.bravo+".";   // dit après la preuve, et au retour sur le bloc
  let apresEssai = null;

  const num = el("div","numero");
  const groupe=groupeCourant();
  if(groupe){
    num.append(txt("span",null,groupe.titre));
    if(groupe.fin-groupe.debut>1)num.append(txt("span",null,"Étape "+(ici-groupe.debut+1)+" sur "+(groupe.fin-groupe.debut)));
  }
  else num.append(txt("span",null,"Bloc "+(ici+1)+" sur "+BLOCS.length+" · Partie "+B.partie.split(" — ")[0]));
  const sab = sablier(B); if(sab) num.append(sab);
  if(!LEGER || groupe) z.append(num); else if(sab) z.append(sab);
  z.append(txt("h2",null,groupe ? B.titre : (ici+1)+". "+B.titre));
  /* Un panneau de la page marqué data-etapes="2 3" ne s'affiche qu'à ces étapes (le texte à recopier du Rat). */
  document.querySelectorAll("[data-etapes]").forEach(d=>{ const vu = d.dataset.etapes.split(/\s+/).includes(String(ici+1)); d.hidden = !vu; if(!vu && d.open) d.open = false; });
  if(typeof RAPPEL_DEBUT_SEANCE!=="undefined"){
    const place = el("div"); place.id = "rappel-debut-seance"; z.append(place); rappelDeSeance();
  }
  const avecReprise = repriseVue && typeof REPRISE!=="undefined";
  if(avecReprise) z.append(boiteReprise());
  if(APERCU && B._n>1){
    const sel = el("div","actions"); sel.append(txt("span","note","Version de la preuve :"));
    for(let k=1;k<=B._n;k++){ const b = txt("button","btn "+(k===B._v ? "plein" : "vide"),String(k)); b.type="button";
      b.addEventListener("click",()=>{ apercuV[ici]=k; affiche(); }); sel.append(b); }
    z.append(sel);
  }

  if(MISSIONS){
    /* Présentation « missions » (Labo 07) : le but en une phrase, les cases, puis ce qu'on vérifie.
       Pas d'étiquettes répétées à chaque bloc. */
    if(B.veux) z.append(el("p","but",B.veux));
    const rappel = encadreRappel(B); if(rappel) z.append(rappel);
    /* B.avant = ce qu'il faut avoir sous les yeux AVANT de cocher (un exemple analysé, un tableau à lire) : les
       cases ne demandent jamais de lire ce qui n'est pas encore à l'écran, comme la question de preuve. */
    if(B.avant && LEGER && B.gestes && !B.avantOuvert){   // avantOuvert : une consigne (nouveau-cours.cjs, « consigne »), jamais repliée
      /* Écran léger : replié dès qu'une case de l'étape est cochée ; l'élève l'a lu avant de commencer. */
      const d = el("details","avant avant-repliable"), s = txt("summary",null,B.avantTitre || "À observer");   // avantTitre : « À lire » pour une consigne
      d.open = !B.gestes.some((g,k)=>(etat.cases||{})[(ici+1)+"."+(k+1)]);   // hors mode déclaratif, pas de etat.cases : ouvert
      d.append(s, el("div",null,B.avant)); z.append(d);
    }
    else if(B.avant) z.append(el("div","avant",B.avant));
    /* Démo animée « Regarde comment faire ». Deux façons, au choix de la fiche :
       - un bloc porte `demos` (Labo 07) : une animation sous chaque case qu'elle montre (voir demosSousCases) ;
       - sinon, une démo par étape avant les cases : Demo.pour (Python, pas-a-pas/demos-python.js).
       Le lecteur lui-même est commun à tous les cours : pas-a-pas/demo-lecteur.js. */
    const demo = !B.demos && typeof Demo!=="undefined" && Demo.pour ? Demo.pour(ici) : null;
    if(demo) z.append(demo);
    /* B.essai = une question d'essai sur ce qui est montré dans `avant`, À LA PLACE des cases : l'élève se prononce
       (« Je ne sais pas » compris), puis lit l'analyse. Rien n'est noté ni envoyé : la preuve vient après. */
    if(B.essai) z.append(essaiHtml(B.essai, ()=>{ if(apresEssai){ apresEssai(); apresEssai = null; } }));
    else { z.append(el("div","faire",B.fais || gestesHtml(B.gestes))); entrainements(z, B); accordCases(z, B); }
    if(CONSTATE && !B.essai) constateCases(z, B);
  } else {
    const dl = el("dl","lignes");
    [["🎯 Je veux","veux",B.veux],["👉 Je fais","fais",B.fais],["👀 Je vois","vois",B.vois]].forEach(([t,c,h])=>{
      const d = el("div","ligne "+c); d.append(txt("dt",null,t), el("dd",null,h)); dl.append(d);
    });
    z.append(dl);
  }
  if(B.extra) z.append(el("div",null,B.extra));
  if(MISSIONS && B.vois){
    const repere = el("li");
    repere.append(txt("strong",null,"Résultat attendu. "), el("span",null,B.vois));
    liste.append(repere);
  }

  B.coince.forEach((c,i)=>{
    if(!B.indices){ liste.append(c && c.html ? el("li",null,c.html) : txt("li",null,c)); return; }   // {html:'…'} : une aide avec du gras ou des touches
    const li=el("li"), d=el("details");
    d.append(txt("summary",null,"Indice "+(i+1)+(i===0 ? " — une piste" : " — un geste précis")),txt("p",null,c));
    li.append(d); liste.append(li);
  });

  const pr = el("div","preuve");
  if(!(B.q && B.q.type==="enquete")) pr.classList.add("apres-gestes");
  const fait = DECLARATIF || (!APERCU && etat.atteint > ici);   // en aperçu, chaque version reste à essayer
  /* q.ouvre = le libellé d'un bouton à cliquer pour faire apparaître la question (« ↶ Répondre à Camille ») ;
     une rédaction déjà commencée se rouvre seule. */
  const direct = () => {
    if(!B.q.ouvre || commencee(B.q)){ preuve(pr,B); return; }
    const go = txt("button","btn plein ouvre-preuve",B.q.ouvre); go.type = "button";
    go.addEventListener("click",()=>{ go.remove(); preuve(pr,B); }); pr.append(go);
  };
  const declare_ = ["enquete","rapport"].includes(B.q && B.q.type==="mixte" && B.q.validation ? B.q.validation.type : B.q && B.q.type);   // étape déclarée, pas corrigée
  if(DECLARATIF){
    /* Pas de preuve : les cases sont la déclaration, et on avance librement. */
  } else if(!fait && B.exerciceAvantPreuve){
    const exercice = z.querySelector(B.exerciceAvantPreuve);
    exercice.addEventListener("exercice-reussi",direct,{once:true});
  } else if(!fait && ["enquete","rapport","mixte"].includes(B.q.type)){
    direct();
  } else if(fait && B.q.type==="code"){
    relecture(pr, B);
  } else if(fait){
    pr.append(txt("p","retour juste",declare_ ? "✅ Étape déjà enregistrée. Les preuves du rapport restent à examiner par le professeur." : B._bravo ? "✅ "+B._bravo : "✅ Bloc déjà validé."));
  } else if(B.cases){
    pr.append(txt("div","etiquette","✅ Les cinq points (mon message est noté sur 5)"));
    const ul = el("ul","cases");
    B.cases.forEach(c=>{ const li=el("li"); const lab=el("label"); const cb=el("input"); cb.type="checkbox";
      lab.append(cb, txt("span",null,c)); li.append(lab); ul.append(li); });
    const go = txt("button","btn plein","Les cinq points sont bons, j'ai cliqué sur Envoyer"); go.type="button"; go.disabled=true;
    ul.addEventListener("change",()=>{ go.disabled = [...ul.querySelectorAll("input")].some(x=>!x.checked); });
    go.addEventListener("click",()=>{ ul.remove(); go.remove(); preuve(pr,B); });
    pr.append(ul, go);
  } else if(["code","ordre","trace","ligne","redaction"].includes(B.q.type)){
    direct();
  } else if(CONSTATE){
    /* La question arrive d'elle-même : après l'essai, ou quand toutes les cases sont cochées (par le geste ou à la main). */
    const attente = txt("p","note attente-preuve",B.essai ? "👆 Réponds d’abord à la question ci-dessus : la suite arrive ensuite." : "👆 Fais d’abord ce qui est demandé ci-dessus : la question arrive ensuite.");
    let ouverte = false;
    const ouvre = () => { if(ouverte) return; ouverte = true; attente.remove(); pr.prepend(txt("p","a-toi","👉 À toi maintenant")); preuve(pr,B); };
    pr.append(attente);
    if(B.essai) apresEssai = ouvre;
    else {
      const toutes = () => { const c = [...z.querySelectorAll(".faire > ol.etapes input[type=checkbox]")]; if(c.every(x=>x.checked)) ouvre(); };
      z.addEventListener("change", toutes, {signal:finBloc.signal}); toutes();
    }
  } else if(MISSIONS && B.essai){
    apresEssai = direct;
  } else {
    direct();
  }
  /* q.colle (12/11/2026) : la question et sa zone de réponse juste sous les cases, sans « À vérifier » ni encadrés
     entre les deux : « à ton avis… » et « mon hypothèse » se lisent d'un seul tenant. Le reste du bloc suit. */
  if(B.q && B.q.colle && MISSIONS && !B.essai){
    const faire = z.querySelector(".faire");
    if(faire) faire.after(pr);
  }
  remplitRappels(document.body);   // le bloc, et la page autour (fenêtre « Mon rapport »)
  document.body.dataset.pret = "1";
  if(!fait && SUIVI && !APERCU && B._n>1) pr.append(txt("p","note","Ton voisin a peut-être une autre version que toi : c'est normal, chacun a la sienne."));
  if(!DECLARATIF && !pr.parentNode) z.append(pr);   // déjà placé sous les cases (q.colle)

  const nav = el("div","actions");
  const avant = txt("button","btn vide",groupe || DECLARATIF ? "← Étape précédente" : "← Bloc précédent"); avant.type="button"; avant.disabled = ici===0;
  avant.addEventListener("click",()=>{ ici--; affiche(); });
  nav.append(avant, el("span","espace"));
  let boutonSuite = null;
  if(fait || (APERCU && ici+1<BLOCS.length)){ const s=txt("button","btn plein",suite()); s.type="button"; s.addEventListener("click",()=>{ici++;affiche();if(DECLARATIF)scrollTo(0,0);}); nav.append(s); boutonSuite = s; }
  demosSousCases(z, Object.assign({}, B.demos, avecReprise ? REPRISE.demos : null));
  // Avec l'encadré « Je reprends », aucune animation de case ne s'ouvre seule : pas deux animations à la fois.
  if(avecReprise) z.querySelectorAll(".faire details.demo-case[open]").forEach(d=>{ d.open = false; });
  rythmeGestes(z, { avant, suite:boutonSuite });
  boutonEcouter(z);
  z.append(nav);
  basEtape(z);
  if(typeof B.arrive==="function"){ try { B.arrive(apiBloc(z)); } catch(e){} }   // au choix du bloc : brancher un jeu, demander une donnée au serveur
  liensClassroom(z);
  /* La phrase sous les boutons d'une étape déclarative ; une fiche dit la sienne par const NOTE_ETAPE (un mail, pas un document). */
  if(DECLARATIF) nav.after(txt("p","note",typeof NOTE_ETAPE!=="undefined" ? NOTE_ETAPE : "Tu peux continuer même si une case reste vide. Coche quand tu as terminé ; le professeur examine ton document."));
}

/* Lien vers « Travaux et devoirs » de la classe (Rat de ville, étape 10, Vincent, 24/11/2026 : la gaufre n'est pas
   toujours visible chez les élèves). La fiche écrit <a data-classroom="travaux" href="https://classroom.google.com/">.
   Chaque classe a son cours Classroom, donc son adresse : le serveur la donne à l'élève (portail().devoirs, la même
   que la porte « Mes devoirs » du portail). Hors suivi, aperçu, serveur muet ou classe sans cours : le lien garde
   son adresse d'origine, l'accueil de Classroom, et l'aide sous la case donne le chemin. */
const lienTravaux = d => d && typeof d.devoirs === "string" && d.devoirs.startsWith("https://classroom.google.com/") ? d.devoirs : "";
let TRAVAUX_CLASSE = null;
function liensClassroom(z){
  let liens = [];
  try { liens = [...z.querySelectorAll('a[data-classroom="travaux"]')]; } catch(e){}
  if(!liens.length) return;
  TRAVAUX_CLASSE = TRAVAUX_CLASSE || apiBloc(z).serveur("portail");
  TRAVAUX_CLASSE.then(d => {
    const l = lienTravaux(d);
    if(!l){ TRAVAUX_CLASSE = null; return; }   // pas de réponse utile : on redemandera au prochain affichage
    liens.forEach(a => { a.href = l; });
  }).catch(() => { TRAVAUX_CLASSE = null; });
}

/* Ce qu'un bloc reçoit dans B.arrive(api), à chaque affichage : sa zone, l'état partagé, les rappels à redessiner,
   et un appel au serveur par son nom — refusé hors suivi, en aperçu, ou si le serveur déployé ne connaît pas encore
   cette fonction (Code.gs pas recollé) : le bloc garde alors son texte d'origine. */
const apiBloc = z => ({ zone:z, suivi:!!SUIVI && !APERCU, valeurs:lisPartage, garde:gardePartage, rappels:()=>remplitRappels(document.body),
  serveur:(nom, ...a)=>new Promise((ok, ko)=>{
    if(!SUIVI || APERCU || typeof google.script.run[nom]!=="function") return ko(new Error("hors suivi"));
    google.script.run.withSuccessHandler(ok).withFailureHandler(ko)[nom](...a);
  }) });

/* Encadrés de bas d'étape, facultatifs : la fiche les décrit dans BAS_ETAPE (Labo 07 : « À la sonnerie » et
   « Je reprends mon cours », comme dans Le rat de ville). Fermer et rouvrir ne sont pas des étapes : chacun le
   fait à la sonnerie, où qu'il en soit. Pas de case à cocher, rien d'enregistré.
   BAS_ETAPE = [{ classe, titre, gestes:[{ texte (HTML), note, demo (clé de Demo.cree) }] }]. */
function basEtape(z){
  if(typeof BAS_ETAPE==="undefined") return;
  // La première étape réellement affichée peut être celle que le serveur a gardée.
  if(blocOuverture===undefined) blocOuverture = ici;
  BAS_ETAPE.forEach(E=>{
    if(E.classe==="reprise" && ici!==blocOuverture) return;
    const sonnerie = E.classe==="sonnerie";
    const a = el(sonnerie ? "details" : "aside","repere "+E.classe), ol = el("ol");
    E.gestes.forEach(g=>{
      const li = el("li",null,g.texte);
      if(g.note) li.append(txt("p","note",g.note));
      if(g.demo && typeof Demo!=="undefined" && Demo.cree){
        const d = el("details","demo-case"); let box = null;
        d.append(txt("summary",null,"👀 Regarde comment faire"));
        d.addEventListener("toggle",()=>{
          if(d.open){ if(!box){ box = Demo.cree(g.demo,false); if(box) d.append(box); } if(box) setTimeout(()=>box.joue(),80); }
          else if(box) box.stop();
        });
        li.append(d);
      }
      ol.append(li);
    });
    a.append(txt(sonnerie ? "summary" : "h3",null,E.titre), ol); z.append(a);
    if(sonnerie) a.addEventListener("toggle",()=>{
      if(!a.open) ol.querySelectorAll("details[open]").forEach(d=>{ d.open = false; });
    });
  });
}

/* Un programme validé reste lisible quand on revient sur le bloc : le code de départ, le programme
   de l'élève, les lignes changées surlignées et l'explication (Q.juste) — pour pouvoir expliquer
   l'erreur, à son voisin ou au professeur. Le programme est gardé sur le poste, par élève. */
const programmesValides = {};
const cleProgramme = i => CLE+":"+(emailMoteur||"")+":"+(i+1)+":valide";
function gardeProgramme(i, code){
  programmesValides[i] = code;
  if(APERCU) return; try{ localStorage.setItem(cleProgramme(i), code); }catch(e){}
}
function programmeValide(i){
  if(programmesValides[i]!=null) return programmesValides[i];
  try{ return localStorage.getItem(cleProgramme(i)); }catch(e){ return null; }
}
/* Les essais ratés d'un bloc « code » : le programme, ce que Python a affiché, l'explication de la fiche.
   Les 12 derniers, gardés comme le programme validé. */
const essaisRates = {};
const cleEssais = i => CLE+":"+(emailMoteur||"")+":"+(i+1)+":essais";
function essaisDe(i){
  if(essaisRates[i]) return essaisRates[i];
  let l = []; try{ l = JSON.parse(localStorage.getItem(cleEssais(i))) || []; }catch(e){}
  return essaisRates[i] = Array.isArray(l) ? l : [];
}
function gardeEssai(i, essai){
  const l = essaisDe(i); l.push(essai); if(l.length>12) l.splice(0, l.length-12);
  if(APERCU) return; try{ localStorage.setItem(cleEssais(i), JSON.stringify(l)); }catch(e){}
}
function oublieProgrammes(){
  BLOCS.forEach((_,i)=>{ delete essaisRates[i]; delete programmesValides[i];
    try{ localStorage.removeItem(cleEssais(i)); localStorage.removeItem(cleProgramme(i)); }catch(e){} });
}
function relecture(pr, B){
  const Q = B.q, mien = programmeValide(ici), depart = Q.depart || "";
  const net = t => t.replace(/\s+$/,"").split("\n");
  const cadre = (titre, code, autre, couleur) => {
    const hors = new Set(autre==null ? [] : net(autre).map(l=>l.trim()));
    const pre = el("pre","console relu");
    net(code).forEach(l=>{
      const s = txt("span",null,l || " "); s.style.display = "block";
      if(autre!=null && l.trim() && !hors.has(l.trim())){
        s.className = "change"; s.style.background = "var(--"+couleur+"-pale)";
        s.style.boxShadow = "-4px 0 0 var(--"+couleur+")"; s.style.fontWeight = "700";
      }
      pre.append(s);
    });
    pr.append(txt("div","etiquette",titre), pre);
  };
  const rates = () => essaisDe(ici).forEach((e,k)=>{
    cadre("Essai raté "+(k+1), e.code, depart || null, "faux");
    if(e.ecran){ pr.append(txt("pre","console",e.ecran)); }
    const r = el("div","retour faux"); r.append(txt("strong",null,"Pourquoi ça ne passait pas"));
    [].concat(e.pourquoi||[]).forEach(x=>r.append(txt("p",null,x))); pr.append(r);
  });
  pr.append(txt("p","retour juste","✅ Bloc déjà validé."));
  if(mien==null){
    if(depart) cadre("Le code de départ", depart, null);
    rates();
    pr.append(txt("p","note","Ton programme validé n’est pas gardé sur ce poste."));
  } else if(depart && net(depart).join("\n")!==net(mien).join("\n")){
    cadre("Le code de départ — en gras, ce qui a changé", depart, mien, "faux");
    rates();
    cadre("Mon programme validé — en gras, ce que j’ai écrit", mien, depart, "juste");
  } else { rates(); cadre("Mon programme validé", mien, null); }
  if(Q.juste){ const r = el("div","retour juste"); r.append(txt("strong",null,"L’explication"), txt("p",null,Q.juste)); pr.append(r); }
}

/* « Regarde comment faire » sous chaque case : le volet est commun à tous les moteurs (DemoLecteur.sousCases,
   pas-a-pas/demo-lecteur.js). La fiche décrit seulement les données, dans le bloc :
     demos: { "3": ["gestionnaire", [4]], "incident 2.4": ["fenetres", [3]] } */
function demosSousCases(z, demos){
  if(!Object.keys(demos).length || typeof Demo==="undefined" || !Demo.cree || typeof DemoLecteur==="undefined" || !DemoLecteur.sousCases) return;
  DemoLecteur.sousCases(z, demos, Demo.cree);
}

/* Texte à trous — « Explique avec tes mots », en deux temps (Vincent, 10/11/2026).
   1. Q.texte porte un trou par « ___ » ; Q.mots = le bon mot de chaque trou, dans l'ordre ;
      Q.pieges = les intrus de la banque. Corrigé ici : c'est la preuve du bloc. Trois versions du
      même bloc par `variantes`, comme les autres questions.
   2. Q.phrase (facultatif) = la question à laquelle l'élève répond par une phrase libre. Elle est
      enregistrée SANS verdict (événement « phrase » du Journal) : le professeur la lit au tableau,
      panneau « Leurs phrases », pour la correction ensemble. Le bloc s'ouvre après la phrase. */
function styleTrous(){
  if(document.getElementById("style-trous")) return;
  const st = el("style"); st.id = "style-trous";
  st.textContent = ".trous{line-height:2.5;margin:0}"
    +".trous .trou{font:inherit;font-weight:700;min-width:5.5rem;min-height:2.2rem;margin:0 3px;padding:2px 10px;border-radius:8px;border:2px dashed var(--doux);background:var(--papier);color:var(--encre);cursor:pointer;vertical-align:baseline}"
    +".trous .trou.plein{border-style:solid;border-color:var(--encre-bouton);background:var(--carte)}"
    +".trous .trou.ici{outline:3px solid var(--fromage,#b7791f);outline-offset:2px}"
    +".trous .trou.faux{border-style:solid;border-color:var(--faux);background:var(--faux-pale)}"
    +".trous .trou.juste{border-style:solid;border-color:var(--juste);background:var(--juste-pale);cursor:default}"
    +".banque{display:flex;flex-wrap:wrap;gap:8px;padding:10px 12px;border:1px dashed var(--trait);border-radius:10px}"
    +".banque button{font:inherit;font-weight:700;min-height:2.4rem;padding:4px 14px;border-radius:1.2rem;border:2px solid var(--encre-bouton);background:var(--carte);color:var(--encre-bouton);cursor:pointer}"
    +".banque button:disabled{opacity:.35;cursor:default;border-style:dashed}"
    +".banque button:focus-visible,.trous .trou:focus-visible{outline:3px solid var(--fromage,#b7791f);outline-offset:2px}"
    +".phrase-libre textarea{width:100%;box-sizing:border-box;font:inherit;padding:10px;border:2px solid var(--trait);border-radius:8px}";
  document.head.append(st);
}
function trous(zone, Q, reussi, rate){
  styleTrous();
  const morceaux = Q.texte.split("___"), n = Q.mots.length;
  const banque = melange(Q.mots.concat(Q.pieges || []));
  const places = Q.mots.map(()=>null);   // pour chaque trou : le numéro du mot de la banque posé dedans
  let vise = 0, fige = false, rouges = [];
  const p = el("p","trous"), boite = el("div","banque");
  boite.setAttribute("role","group"); boite.setAttribute("aria-label","Banque de mots");
  const boutonsTrous = [], boutonsMots = [];
  morceaux.forEach((m,i)=>{
    p.append(m);
    if(i>=n) return;
    const b = el("button","trou"); b.type = "button";
    b.addEventListener("click",()=>{ if(fige) return; places[i] = null; vise = i; rouges = rouges.filter(x=>x!==i); dessine(); });
    boutonsTrous.push(b); p.append(b);
  });
  banque.forEach((mot,k)=>{
    const b = txt("button",null,mot); b.type = "button";
    b.addEventListener("click",()=>{
      if(fige) return;
      places[vise] = k; rouges = rouges.filter(x=>x!==vise);
      const libre = places.indexOf(null); if(libre>=0) vise = libre;
      dessine();
    });
    boutonsMots.push(b); boite.append(b);
  });
  const ok = txt("button","btn plein","Vérifier ma phrase"); ok.type = "button";
  const actions = el("div","actions"); actions.append(ok);
  const consigne = txt("p","note","Clique sur un mot : il va dans le trou entouré. Clique sur un trou pour le vider.");
  function dessine(){
    boutonsTrous.forEach((b,i)=>{
      const plein = places[i]!=null;
      b.textContent = plein ? banque[places[i]] : "…";
      b.className = "trou" + (plein ? " plein" : "") + (fige ? " juste" : rouges.includes(i) ? " faux" : "") + (!fige && i===vise ? " ici" : "");
      b.setAttribute("aria-label","Trou "+(i+1)+" : "+(plein ? banque[places[i]] : "vide"));
      b.disabled = fige;
    });
    boutonsMots.forEach((b,k)=>{ b.disabled = fige || places.includes(k); });
    ok.disabled = fige || places.includes(null);
  }
  dessine();
  zone.append(p, boite, consigne, actions);
  let tentatives = 0;
  ok.addEventListener("click",async ()=>{
    if(ok.disabled) return;
    const choisis = places.map(k=>banque[k]), reponse = choisis.join(" | ");
    rouges = choisis.map((m,i)=>norm(m)===norm(Q.mots[i]) ? -1 : i).filter(i=>i>=0);
    /* Question « serveur » (preuves.json), fiche suivie : c'est Code.gs qui tranche et écrit juste / faux au Journal. */
    const serveur = Q.serveur && SUIVI && !APERCU;
    if(serveur){
      ok.disabled = true;
      try { const r = await correctionServeur(Q, reponse, ++tentatives); rouges = r.juste ? [] : (Array.isArray(r.rouges) && r.rouges.length ? r.rouges : (rouges.length ? rouges : [0])); }
      catch(e){ ok.disabled = false; consigne.textContent = e.message; return; }
      ok.disabled = false;
    }
    if(rouges.length){
      dessine();
      rate(Q.faux || (rouges.length===1 ? "Un mot n’est pas à sa place : le trou rouge." : rouges.length+" mots ne sont pas à leur place : les trous rouges.")
        +" Clique sur un trou rouge pour le vider, puis choisis un autre mot. Relis la phrase entière à voix basse.", reponse, serveur);
      return;
    }
    fige = true; dessine(); consigne.remove(); actions.remove();
    if(!Q.phrase){ reussi(reponse); return; }
    // Deuxième temps : la phrase libre. Ni juste ni faux ici ; on vérifie seulement qu'il y a une phrase.
    const f = el("form","bilan phrase-libre"), lab = el("label"), ta = el("textarea");
    ta.rows = 3; ta.maxLength = 200; ta.required = true; ta.setAttribute("autocapitalize","sentences");
    lab.append(txt("span",null,"✅ Les mots sont à leur place. Maintenant, avec tes mots : "+Q.phrase), ta);
    { const sc = zone.parentNode && zone.parentNode.querySelector(".scene-bloc"); if(sc && sc.joue) sc.joue("juste");
      const vieux = zone.parentNode && zone.parentNode.querySelector(".retour.faux"); if(vieux) vieux.hidden = true; }   // le « Pas encore » d'avant ne vaut plus   // les mots sont justes : le décor le montre sans attendre la phrase libre
    const statut = txt("p","note","La fiche ne dit ni juste ni faux à ta phrase. Ton professeur la lit, et la classe corrige ensemble.");
    const go = txt("button","btn plein","Enregistrer ma phrase"); go.type = "submit";
    f.append(lab, statut, go); zone.append(f); ta.focus();
    f.addEventListener("submit",e=>{
      e.preventDefault(); if(go.disabled) return;
      const t = ta.value.trim().replace(/\s+/g," ");
      if(t.split(" ").length<4){ statut.textContent = "Écris une phrase complète : au moins quatre mots."; return; }
      go.disabled = true; ta.readOnly = true; go.remove();
      statut.textContent = SUIVI && !APERCU ? "Phrase enregistrée. Ton professeur la lira avec la classe." : "Phrase gardée pour cet essai (rien n’est envoyé).";
      envoie({ etape:ici+1, type:"phrase", reponse:t });
      reussi(reponse);
    });
  });
}

/* Scène de bloc (17/11/2026) : la scène de l'éditeur Python (python-editeur.js) réagit à ce que le programme
   affiche ; celle-ci sert aux blocs SANS code (QCM, texte à trous, saisie) et réagit au verdict de la preuve.
     B.scene = { avant:["📪","Le message attend…"], juste:["📬","Bien arrivé !"], faux:["📭","Perdu en route."] }
   Chaque état : une image (émojis) et une courte phrase. Elle ne juge rien et ne dit jamais la réponse : le retour
   écrit, en dessous, reste la seule explication (aria-hidden : un lecteur d'écran lit le retour, pas le décor). */
function sceneBloc(S){
  if(!document.getElementById("style-scene-bloc")){
    const st = el("style"); st.id = "style-scene-bloc";
    st.textContent = `.scene-bloc{display:flex;align-items:center;gap:14px;margin:12px 0;padding:10px 14px;border-radius:14px;border:2px dashed var(--trait,#d5dce2);background:var(--papier,#f3f5f7);min-height:64px}
.scene-bloc .scene-image{font-size:2.4rem;line-height:1;white-space:nowrap}
.scene-bloc .scene-dit{font-weight:700;color:var(--doux,#5b6873)}
.scene-bloc[data-etat="juste"]{border-style:solid;border-color:#2e8b57;background:#e3f4e9}
.scene-bloc[data-etat="juste"] .scene-dit{color:#1d5c39}
.scene-bloc[data-etat="juste"] .scene-image{animation:scene-saut .8s ease-out}
.scene-bloc[data-etat="faux"]{border-color:#b23a2e}
.scene-bloc[data-etat="faux"] .scene-image{filter:grayscale(.8);animation:scene-secoue .5s ease-in-out}
@keyframes scene-saut{0%{transform:scale(.6)}50%{transform:scale(1.35) rotate(-8deg)}100%{transform:scale(1)}}
@keyframes scene-secoue{0%,100%{transform:none}20%,60%{transform:translateX(-7px)}40%,80%{transform:translateX(7px)}}
@media (prefers-color-scheme:dark){.scene-bloc[data-etat="juste"]{background:#1d3a2a}.scene-bloc[data-etat="juste"] .scene-dit{color:#a9e0bf}}
@media (prefers-reduced-motion:reduce){.scene-bloc .scene-image{animation:none !important}}
@media print{.scene-bloc{display:none}}`;
    document.head.append(st);
  }
  const zone = el("div","scene-bloc"), image = el("span","scene-image"), dit = el("span","scene-dit");
  zone.setAttribute("aria-hidden","true"); zone.append(image, dit);
  const joue = etat => {
    const e = S[etat] || S.avant || ["",""];
    zone.dataset.etat = "";                      // rejouer l'animation à chaque nouvelle erreur
    image.textContent = e[0] || ""; dit.textContent = e[1] || "";
    void zone.offsetWidth; zone.dataset.etat = etat;
  };
  joue("avant"); zone.joue = joue;   // trous() le retrouve par la page : il n'a pas la scène sous la main
  return { zone, joue };
}

/* L'aide du groupe passe par la cloche (Vincent, 21/12/2026) : au choix du cours, « "entraide": true » en tête de son
   preuves.json. entraide.js n'est chargé que là, en suivi, et seulement si le serveur connaît la fonction. */
const entraidePossible = () => { try { return !!(SUIVI && !APERCU && preuvesData && preuvesData.entraide===true && typeof google.script.run.entraideGroupe==="function"); } catch(e){ return false; } };
/* Le bloc à l'écran, et si sa question de preuve attend une réponse : c'est elle que l'aidant verra, sa réponse protégée. */
function ouJeBute(){
  if(ici>=BLOCS.length) return null;
  const f = document.querySelector("#bloc .preuve"), Q = BLOCS[ici].q || {};
  return { bloc:ici+1, question: !!(Q.serveur && f && f.getClientRects().length && !f.querySelector(".retour.juste") && !f.closest(".gestes-en-cours") && !["mixte","redaction"].includes(Q.type)) };
}
function chargeEntraide(){
  if(!entraidePossible() || document.getElementById("script-entraide")) return;
  const s = el("script"); s.id = "script-entraide"; s.src = "https://root75.github.io/campin-public/pas-a-pas/entraide.js?v=debout-20261222";
  s.onload = () => {
    if(!window.Entraide) return;
    Entraide.demarre({ cours:COURS, sous:qui, atteint:()=>etat.atteint, ou:ouJeBute, cherche:()=>ici<BLOCS.length && ici>=etat.atteint && !enPause(), minutes:b=>Number((BLOCS[b-1]||{}).min)||0, titre:b=>(BLOCS[b-1]||{}).titre||"", profSait:()=>enAide,
      sonne:(bloc,mot)=>{ if(!enAide && !etatEnvoi) basculeAide({ bloc, mot }); }, eteint:()=>{ if(enAide && !attendAccord) basculeAide(); },
      appel:(f,...args)=>new Promise((ok,ko)=>google.script.run.withSuccessHandler(ok).withFailureHandler(ko)[f](...args)) });
  };
  document.head.append(s);
}
/* La question de preuve. Faux : on explique, on compte, et on recommence. */
function preuve(pr, B, apres){
  const Q = B.q;
  const v = r => (B._n>1 ? "v"+B._v+":" : "") + (r==null ? "" : r);   // le Journal note la version
  if(Q.type!=="mixte") pr.append(txt("div","etiquette", Q.etiquette ? Q.etiquette : ["code","ordre"].includes(Q.type) ? "Mon programme" : Q.type==="trous" ? "J’explique" : Q.type==="rapport" ? "Mon rapport individuel" : typeof PARCOURS!=="undefined" ? "Je vérifie mon raisonnement" : "À toi de jouer"));
  if(Q.q) pr.append(txt("p","question",Q.q));
  if(Q.serveur && Q.aide) pr.append(txt("p","note",Q.aide));
  const retour = el("div","retour"); retour.hidden = true;
  const zone = el("div");
  // Scène de bloc (B.scene) : un petit décor qui réagit à juste / faux. Pas sur l'exercice préparatoire d'un bloc mixte.
  const scene = B.scene && !apres ? sceneBloc(B.scene) : null;
  pr.append(zone, ...(scene ? [scene.zone] : []), retour);
  let essais = 0, derniereErreur = null, termine = false;

  const reussi = (reponse) => {
    if(termine)return;termine=true;
    retour.className="retour juste"; retour.replaceChildren(txt("strong",null,Q.type==="rapport" ? "Étape déclarée faite." : Q.type==="enquete" ? (SUIVI && !APERCU ? "Réponse enregistrée." : "Réponse saisie pour cet essai.") : !apres && B._bravo ? "✅ "+B._bravo : "Oui, c'est ça."));
    if(Q.juste) retour.append(txt("p",null,Q.juste));
    retour.hidden=false;
    if(!apres && window.Entraide) Entraide.reussi(ici+1);
    if(scene) scene.joue("juste");
    if(apres){
      envoie({etape:ici+1,type:"ouvert",reponse:"activité:"+v(reponse)});
      apres();return; // L’exercice prépare la mission ; sa réussite ne valide pas le rapport.
    }
    if(Q.type==="code" && !apres) gardeProgramme(ici, String(reponse));
    if(!["enquete","rapport"].includes(Q.type) && !Q.serveur) envoie({ etape:ici+1, type:"juste", essais:essais, reponse:v(reponse) });   // serveur : verifier() l'a écrit
    const g0 = groupeCourant(), avant = etat.atteint;
    etat.atteint = Math.max(etat.atteint, ici+1); ecrit(etat); barre();
    if(MISSIONS && etat.atteint>avant){
      if(g0 && etat.atteint===g0.fin) bravo("⭐ "+g0.titre+" : terminé !", true);
      else bravo(["Bien joué !","C’est enregistré, continue !","Une étape de plus !"][ici%3], false);
    }
    if(etat.atteint>avant) decouvreEtape(ici);
    if(etat.atteint>avant && typeof CONFETTIS!=="undefined" && CONFETTIS) confettis();   // au choix de la fiche : const CONFETTIS = true
    if(etat.atteint>avant && typeof BLOCS[ici].fete==="function"){ try { BLOCS[ici].fete(); } catch(e){} }   // au choix du bloc : une animation à sa première réussite
    if(enAide) basculeAide();
    const s = txt("button","btn plein",typeof PARCOURS!=="undefined" ? suite() : (ici+1<BLOCS.length ? "Bloc suivant →" : "J'ai fini ✓")); s.type="button";
    s.addEventListener("click",()=>{ ici++; affiche(); });
    if(ici+1<BLOCS.length) pr.append(txt("p","prochaine-etape","À suivre : "+BLOCS[ici+1].titre));
    pr.append(s); s.focus();
  };
  /* contenu (facultatif) = tout ce que l'élève a écrit, quand la réponse notée n'en est qu'une partie : une
     tentative n'est « identique » que si rien n'a changé. */
  const rate = (explication, reponse, dejaNote, contenu) => {
    if(termine)return;
    const empreinte=String(contenu ?? reponse ?? "");
    if(empreinte===derniereErreur){retour.hidden=false;if(!retour.querySelector(".sans-doublon"))retour.append(txt("p","sans-doublon","Modifie ta réponse avant de vérifier à nouveau. Cette tentative identique ne compte pas une erreur de plus."));return;}
    derniereErreur=empreinte;
    essais++; etat.erreurs++; ecrit(etat);
    if(Q.type==="code" && !apres){ const c = zone.querySelector("pre.console"); gardeEssai(ici, { code:String(reponse ?? ""), ecran:c && !c.hidden ? c.innerText.trim() : "", pourquoi:explication }); }
    if(!dejaNote) envoie({ etape:ici+1, type:"faux", essais:essais, reponse:v(reponse) });
    const expl = Array.isArray(explication) ? el("ul") : txt("p",null,explication);
    if(Array.isArray(explication)) explication.forEach(x=>expl.append(txt("li",null,x)));
    retour.className="retour faux"; retour.replaceChildren(txt("strong",null,"Pas encore."), expl);
    if(scene) scene.joue("faux");
    if(essais>=2){ retour.append(txt("p",null,"Ouvre « Ça coince ? » juste en dessous.")); document.getElementById("coince").open = true; }
    if(essais>=3) retour.append(txt("p",null,window.Entraide && Entraide.ouverte() ? "Toujours bloqué : sonne la cloche 🔔, ton groupe peut t’aider." : "Toujours bloqué : demande à ton voisin, puis clique sur « J'attends de l'aide »."));
    retour.hidden=false;
  };

  if(Q.type==="mixte"){
    preuve(zone,Object.assign({},B,{q:Q.activite}),()=>{
      const validation=el("div");pr.append(validation);
      preuve(validation,Object.assign({},B,{q:Q.validation}));
    });
    return;
  }
  if(Q.type==="ordre-gestes"){
    let cartes=melange(Q.cartes);
    if(cartes.join("|")===Q.cartes.join("|")) cartes=cartes.slice(1).concat(cartes[0]);
    const liste=el("ol","ordre"), verifier=txt("button","btn plein","Vérifier mon ordre");verifier.type="button";
    const dessine=()=>{
      liste.replaceChildren();
      cartes.forEach((t,i)=>{
        const li=el("li"),texte=txt("span",null,t);
        const haut=txt("button","fleche","▲"),bas=txt("button","fleche","▼");haut.type=bas.type="button";
        haut.setAttribute("aria-label","Monter l’étape "+(i+1));bas.setAttribute("aria-label","Descendre l’étape "+(i+1));
        haut.disabled=i===0;bas.disabled=i===cartes.length-1;
        const bouge=j=>{[cartes[i],cartes[j]]=[cartes[j],cartes[i]];dessine();liste.children[j].querySelector("button:not(:disabled)").focus();};
        haut.addEventListener("click",()=>bouge(i-1));bas.addEventListener("click",()=>bouge(i+1));
        li.append(texte,haut,bas);liste.append(li);
      });
    };
    dessine();zone.append(liste,verifier);
    verifier.addEventListener("click",()=>{
      const reponse=cartes.join(" | ");
      if(cartes.every((x,i)=>x===Q.cartes[i])){verifier.disabled=true;liste.querySelectorAll("button").forEach(b=>b.disabled=true);reussi(reponse);}
      else rate(Q.faux || "Quel élément faut-il formuler AVANT de tester ? La conclusion vient après l’indice observé.",reponse);
    });
    return;
  }
  if(Q.type==="rapport"){
    // Déclaration d’avancement uniquement : aucun document ni fichier n’est lu par le site.
    // Q.liste (facultatif) = ce que l'élève vérifie dans son document, une case par point ; sinon la seule Q.confirmation.
    // Un essai d'enregistrer avec des cases vides les nomme TOUTES d'un coup (12/11/2026) : jamais un manque à la fois.
    const f=el("form","bilan"), items=Q.liste && Q.liste.length ? Q.liste : [Q.confirmation];
    const cbs=items.map(t=>{ const label=el("label"), cb=el("input"); cb.type="checkbox"; label.append(cb,txt("span",null,t)); f.append(label); return cb; });
    const note=txt("p","note","Le site enregistre seulement cette déclaration. Il ne lit pas ton document et ne vérifie ni la pièce jointe ni la remise Classroom.");
    const manque=el("div","retour faux manques"); manque.hidden=true;
    const ok=txt("button","btn plein","Enregistrer cette étape");ok.type="submit";
    f.append(manque,note,ok);zone.append(f);
    f.addEventListener("change",()=>{ if(!manque.hidden && cbs.every(c=>c.checked)) manque.hidden=true; });
    f.addEventListener("submit",e=>{
      e.preventDefault();
      const vides=cbs.map((c,k)=>c.checked ? null : items[k]).filter(x=>x!==null);
      cbs.forEach(c=>c.closest("label").classList.toggle("manque",!c.checked));
      if(vides.length){
        const ul=el("ul"); vides.forEach(t=>ul.append(txt("li",null,t)));
        manque.replaceChildren(txt("strong",null,vides.length===1 ? (items.length===1 ? "Coche la case quand c’est fait." : "Il reste un point à vérifier :") : "Il reste "+vides.length+" points à vérifier :"), ...(items.length>1 ? [ul] : []));
        manque.hidden=false; return;
      }
      ok.disabled=true;
      const fini=()=>{note.textContent="";cbs.forEach(c=>c.disabled=true);reussi(Q.trace);};
      if(!SUIVI || APERCU){fini();return;}
      note.textContent="Enregistrement en cours…";
      google.script.run.withSuccessHandler(fini).withFailureHandler(()=>{
        ok.disabled=false;note.textContent="Étape non enregistrée. Ton rapport reste dans Docs. Réessaie, puis clique sur « J'attends de l'aide » si nécessaire.";
      }).noter(COURS,{etape:ici+1,type:"juste",reponse:Q.trace});
    });
    return;
  }
  if(Q.type==="enquete"){
    // Réutilise noter() et le Journal (200 caractères). « juste » = étape faite, jamais une cote.
    // Chaque champ dit, pendant la frappe, s'il est rempli ; un envoi incomplet nomme TOUS les manques d'un coup
    // (12/11/2026, après l'étape 8 de Messagerie 01 : un manque à la fois fait buter de correction en correction).
    // Trois caractères au moins par défaut ; un champ à réponse courte (une lettre, un numéro : « AV », « 2 ») porte
    // son propre « minimum » (06/12/2026, Labo 08 : « AV » refusé, 2 / 4 caractères). tests/champs-courts.cjs le garde.
    const MIN=3, propre=t=>t.value.trim().replace(/\s+/g," "), minDe=c=>Number.isInteger(c.minimum) && c.minimum>=1 ? c.minimum : Math.min(MIN,c.max||MIN);
    const valide = (ta,i)=> Q.champs[i].pourcent
      ? /^\d{1,3}(?:[.,]\d+)?\s*%?$/.test(propre(ta)) && parseFloat(propre(ta).replace(",","."))<=100
      : propre(ta).length>=minDe(Q.champs[i]);
    const f=el("form","bilan"), etats=[], champs=Q.champs.map((c,i)=>{
      const label=el("label"), ta=el("textarea"), signe=txt("small","etat-champ",""); ta.rows=2; ta.maxLength=c.max; ta.placeholder=c.exemple || "";
      if(c.pourcent) ta.inputMode = "decimal";
      const suit=()=>{ const n=propre(ta).length, ok=valide(ta,i); signe.textContent=c.pourcent ? (ok ? "✓ Valeur saisie" : "Entre une valeur entre 0 et 100 %.") : (ok ? "✓ écrit" : n ? "✗ trop court, "+minDe(c)+" caractères au moins" : "✗ encore vide")+" · "+n+" / "+c.max+" caractères"; signe.classList.toggle("ok",ok); if(ok) label.classList.remove("manque"); };
      ta.addEventListener("input",suit); suit();
      label.append(txt("span",null,c.nom),ta,signe);
      f.append(label); etats.push(label); return ta;
    });
    const ok=txt("button","btn plein",SUIVI && !APERCU ? "Enregistrer ma réponse" : "Garder pour cet essai"); ok.type="submit";
    const manque=el("div","retour faux manques"); manque.hidden=true;
    const statut=txt("p","note",Q.champs.some(c=>c.pourcent) ? "Utilise les valeurs de ton propre poste." : "La fiche vérifie seulement que les champs sont remplis. Le professeur examine ton raisonnement.");
    f.append(manque,statut,ok); zone.append(f);
    f.addEventListener("input",()=>{ if(!manque.hidden && champs.every(valide)) manque.hidden=true; });
    /* c.sous = n : le champ se remplit juste sous le geste n de l'étape (1 = le premier), là où la valeur se lit
       (Vincent, 14/12/2026, Labo 08 : la taille sous « Coller dans Paint », la suivante sous « Redimensionner »).
       Le bouton d'envoi reste dans la preuve ; les valeurs sont lues dans les mêmes champs. */
    if(Q.champs.some(c=>c.sous)) requestAnimationFrame(()=>{
      const lis = document.querySelectorAll("#bloc .faire > ol.etapes > li");
      Q.champs.forEach((c,i)=>{ const li = c.sous && lis[c.sous-1]; if(!li) return;
        etats[i].classList.add("champ-sous-geste"); li.append(etats[i]);
        champs[i].addEventListener("input",()=>{ if(!manque.hidden && champs.every(valide)) manque.hidden=true; }); });
    });
    f.addEventListener("submit",e=>{
      e.preventDefault();
      const r=champs.map((t,i)=>Q.champs[i].cle+":"+propre(t)).join(" | ");
      const manques=champs.map((t,i)=>!valide(t,i) ? "« "+Q.champs[i].nom+" » : "+(Q.champs[i].pourcent ? "indique un pourcentage de 0 à 100." : propre(t).length ? "trop court, "+minDe(Q.champs[i])+" caractères au moins." : "encore vide.") : null).filter(Boolean);
      if(r.length>200) manques.push("Trop long : "+r.length+" caractères au total, 200 au plus. Raccourcis "+(champs.length>1 ? "un des champs." : "ta réponse."));
      etats.forEach((l,i)=>l.classList.toggle("manque",!valide(champs[i],i)));
      if(manques.length){
        const ul=el("ul"); manques.forEach(t=>ul.append(txt("li",null,t)));
        manque.replaceChildren(txt("strong",null,manques.length===1 ? "Il manque une chose :" : "Il manque "+manques.length+" choses :"), ul);
        manque.hidden=false; return;
      }
      ok.disabled=true;
      const fini=()=>{ statut.textContent=""; champs.forEach(t=>t.disabled=true);
        gardeReponse(ici+1, Object.fromEntries(Q.champs.map((c,i)=>[c.cle, propre(champs[i])])));   // rappelée plus loin (data-rappel)
        reussi(r); };
      if(!SUIVI || APERCU){fini();return;}
      statut.textContent="Enregistrement en cours…";
      google.script.run.withSuccessHandler(fini).withFailureHandler(()=>{
        ok.disabled=false;statut.textContent="Réponse non enregistrée. Garde cette page ouverte et réessaie, puis clique sur « J'attends de l'aide » si nécessaire.";
      }).noter(COURS,{etape:ici+1,type:"juste",reponse:r});
    });
    return;
  }
  /* Corrigé ici, ou par le serveur pour une question « serveur » quand la fiche est suivie. */
  const juge = (reponse, juste, explication) => Q.serveur && SUIVI && !APERCU
    ? correctionServeur(Q, reponse, essais+1).then(r=>({ juste:!!r.juste, texte:r.texte || explication, note:true }))
    : Promise.resolve({ juste, texte:explication, note:false });
  if(Q.type==="redaction"){
    zone.addEventListener("input",()=>{ if(!termine && retour.classList.contains("faux")) retour.hidden = true; });   // on corrige : le refus d'avant s'efface
    redaction(zone, Q, reussi, rate, juge); return;
  }
  if(typeof Q.guide==="function"){Q.guide(zone,Q,reussi,rate,()=>{retour.hidden=true;});return;}
  if(Q.type==="trous"){ trous(zone, Q, reussi, rate); return; }
  if(Q.type==="code"){ editeur(zone, Q, reussi, rate); return; }
  if(Q.type==="ordre"){ ordre(zone, Q, reussi, rate); return; }
  if(Q.type==="trace"){ trace(zone, Q, reussi, rate); return; }
  if(Q.type==="ligne"){ ligneFautive(zone, Q, reussi, rate); return; }
  if(Q.type==="qcm"){
    const tour = () => {
      zone.replaceChildren();
      const liste = el("div","choix"); const boutons=[];
      melange(Q.c.map((_,k)=>k)).forEach((k,pos)=>{
        const b = el("button"); b.type="button";
        b.append(txt("span","lettre",LETTRES[pos]), typeof Q.rendu==="function" ? el("span",null,Q.rendu(Q.c[k])) : txt("span",null,Q.c[k]));
        b.addEventListener("click",()=>{
          boutons.forEach(x=>x.disabled=true);
          juge(Q.c[k], k===0, Q.p && Q.p[k]).then(r=>{
            if(r.juste){ b.classList.add("juste"); boutons.forEach(x=>{ if(x!==b) x.classList.add("estompe"); }); reussi(Q.c[k]); return; }
            b.classList.add("faux"); rate(r.texte || "Ce n’est pas la bonne réponse. Relis la question.", Q.c[k], r.note);
            const re = txt("button","btn vide","Réessayer"); re.type="button";
            re.addEventListener("click",()=>{ re.remove(); retour.hidden=true; tour(); });
            zone.append(re);
          }).catch(e=>{ boutons.forEach(x=>x.disabled=false); retour.className="retour faux"; retour.replaceChildren(txt("p",null,e.message)); retour.hidden=false; });
        });
        boutons.push(b); liste.append(b);
      });
      zone.append(liste);
    };
    tour();
  } else {
    const f = el("form","saisie"); const inp = el("input"); inp.type="text"; inp.autocomplete="off"; inp.spellcheck=false;
    inp.setAttribute("aria-label", Q.q);
    const ok = txt("button","btn plein","Vérifier"); ok.type="submit";
    f.append(inp, ok);
    f.addEventListener("submit", e=>{
      e.preventDefault(); const r = inp.value.trim(); if(!r || ok.disabled) return;
      const bon = Q.regle ? regle(Q.regle, r) : Q.ok(r);
      ok.disabled = true;
      juge(r, bon, typeof Q.faux==="function" ? Q.faux(r) : Q.faux).then(x=>{
        if(x.juste){ inp.disabled=true; reussi(r); } else { ok.disabled=false; rate(x.texte, r, x.note); inp.select(); }
      }).catch(e=>{ ok.disabled=false; retour.className="retour faux"; retour.replaceChildren(txt("p",null,e.message)); retour.hidden=false; });
    });
    zone.append(f); inp.focus();
  }
}

/* Rédaction guidée (type "redaction") : l'élève prépare un texte ici, la fiche contrôle la forme
   (Q.controle(texte, valeurs, {classe}) → liste d'erreurs, vide si tout va bien), puis il le copie
   ailleurs (Outlook, Docs). Champs : Q.champs [{cle, nom, aide, max}], Q.zone {nom, aide, lignes, max},
   Q.modele (texte affiché), Q.copier (bouton « Copier »). Le brouillon reste sur le poste.
   Depuis le 16/11/2026 (Messagerie 01), au choix de la question :
   - commun:true : champs et zone (Q.zone.cle) lisent et écrivent l'état partagé entre les blocs (PARTAGE) ; le
     contrôle reçoit alors toutes les valeurs partagées, et l'aperçu en direct suit la frappe ;
   - zone:false : pas de grande zone, seulement des champs ; un champ {lignes:3} est une zone de plusieurs lignes ;
     un champ {siVide:true} n'est demandé que si sa valeur partagée manque (reprise sur un autre poste) ;
   - criteres(texte, valeurs, {classe}) → [{nom, err}] : la liste des critères, cochée pendant la frappe ; « Vérifier »
     donne toutes les erreurs d'un coup, jamais une à la fois ;
   - reponse(valeurs, texte, {classe, refus}) → ce qui part au serveur et au Journal (sinon le texte de la zone) ;
     refus = vrai quand la page vient de refuser : la fiche peut alors nommer les champs en cause pour le tableau ;
   - bouton : le libellé de « Vérifier ». */
function redaction(zone, Q, reussi, rate, juge){
  const cle = k => CLE+":"+(emailMoteur||"")+":"+(ici+1)+":"+k;
  const garde = (k, v) => { if(Q.commun){ gardePartage(k, v); return; } if(APERCU) return; try{ localStorage.setItem(cle(k), v); }catch(e){} };
  const relit = k => { if(Q.commun) return String(lisPartage()[k] || ""); try{ return localStorage.getItem(cle(k)) || ""; }catch(e){ return ""; } };
  if(Q.modele){ const m = el("div","modele"); m.append(txt("span","etiquette","Modèle"), txt("pre",null,Q.modele)); zone.append(m); }
  const f = el("form","redaction");
  let suit = () => {};
  const liste = (Q.champs||[]).filter(c=>!(c.siVide && relit(c.cle).trim()));
  const champs = liste.map(c=>{
    const lab = el("label"), inp = el(c.lignes ? "textarea" : "input"); if(c.lignes) inp.rows = c.lignes; else inp.type="text";
    inp.maxLength = c.max || 80; inp.value = relit(c.cle);
    inp.addEventListener("input",()=>{ garde(c.cle, inp.value); suit(); });
    lab.append(txt("span",null,c.nom)); if(c.aide) lab.append(txt("small","note",c.aide)); lab.append(inp); f.append(lab); return inp;
  });
  const Z = Q.zone===false ? null : (Q.zone || {}), ta = Z ? el("textarea") : null;
  if(Z){
    const lab = el("label"), kz = Z.cle || "texte";
    ta.rows = Z.lignes || 8; ta.maxLength = Z.max || 700; ta.value = relit(kz);
    ta.addEventListener("input",()=>{ garde(kz, ta.value); suit(); });
    lab.append(txt("span",null,Z.nom || "Mon texte")); if(Z.aide) lab.append(txt("small","note",Z.aide)); lab.append(ta); f.append(lab);
  }
  const texte = () => ta ? ta.value : "", ctx = () => ({ classe:classeMoteur });
  const valeurs = () => { const v = Q.commun ? Object.assign({}, lisPartage()) : {}; liste.forEach((c,i)=>{ v[c.cle] = champs[i].value.trim(); }); return v; };
  if(typeof Q.criteres==="function"){
    if(!document.getElementById("style-criteres")){
      const st = el("style"); st.id = "style-criteres";
      st.textContent = ".criteres{list-style:none;padding-left:0;margin:0;display:grid;gap:2px}.criteres li{color:var(--doux)}.criteres li.ok{color:var(--juste);font-weight:700}";
      document.head.append(st);
    }
    const ul = el("ul","criteres"); ul.setAttribute("aria-live","polite"); f.append(ul);
    suit = () => ul.replaceChildren(...Q.criteres(texte(), valeurs(), ctx()).map(c=>txt("li", c.err ? "" : "ok", (c.err ? "○ " : "✓ ")+c.nom)));
    suit();
  }
  const act = el("div","actions"), ok = txt("button","btn plein",Q.bouton || "Vérifier"); ok.type="submit"; act.append(ok);
  if(Q.copier && ta){
    const c = txt("button","btn vide","📋 Copier mon texte"), dit = txt("span","note",""); c.type="button";
    c.addEventListener("click",()=>{
      const fait = () => dit.textContent = "✓ Copié. Colle-le : Ctrl+V.";
      if(navigator.clipboard) navigator.clipboard.writeText(ta.value).then(fait, ()=>{ ta.select(); dit.textContent = "Texte sélectionné : Ctrl+C."; });
      else { ta.select(); dit.textContent = "Texte sélectionné : Ctrl+C."; }
    });
    act.append(c, dit);
  }
  f.append(act); zone.append(f);
  f.addEventListener("submit", e=>{
    e.preventDefault(); if(ok.disabled) return;
    const v = valeurs(), t = texte(), tout = JSON.stringify([v, t]);
    const erreurs = (typeof Q.criteres==="function" ? Q.criteres(t, v, ctx()).filter(c=>c.err).map(c=>c.err) : [])
      .concat(typeof Q.controle==="function" ? Q.controle(t, v, ctx()) : []);
    const r = String(typeof Q.reponse==="function" ? Q.reponse(v, t, Object.assign(ctx(), { refus:erreurs.length>0 })) : t).trim().slice(0,190);
    if(erreurs.length){ rate(erreurs, r, false, tout); return; }
    ok.disabled = true;
    const fige = () => { if(Q.commun) f.querySelectorAll("input,textarea").forEach(x=>{ x.readOnly = true; }); };
    juge(r, Q.regle ? regle(Q.regle, r) : true, Q.faux || "Relis le modèle.").then(x=>{
      if(x.juste){ fige(); reussi(r); } else { ok.disabled = false; rate(x.texte, r, x.note, tout); }
    }).catch(err=>{ ok.disabled = false; rate(err.message, r, true, tout); });
  });
}

/* La phrase de la fin : code commun à tous les cours, pas-a-pas/phrase-fin.js (PhraseFin.figure).
   Si une page ancienne ne charge pas ce fichier, l'écran de fin s'affiche sans la citation. */
function citation(c){ return typeof PhraseFin!=="undefined" ? PhraseFin.figure(c) : null; }

/* Fin de séquence : les révisions du cours, telles que le site les connaît (revisions/revisions.json, le catalogue de
   « Révisions et entraînements ») : mots croisés, quiz, cartes, jeux. Une activité ajoutée au catalogue apparaît ici sans
   toucher à la fiche. Catalogue illisible ou cours sans révision : il reste le lien écrit dans la fiche (FIN.revision),
   s'il y en a un. Le catalogue n'est demandé qu'ici, à l'écran de fin, une fois. */
const SITE_REVISIONS = "https://root75.github.io/campin-public/";
let revisionsDuCours = null;
function encartRevisions(){
  const R = FIN.revision, zone = el("div","encart revisions"), liens = el("div","actions");
  const bouton = (titre, url) => { const a = txt("a","btn vide",titre); a.href = url; a.target = "_blank"; a.rel = "noopener"; return a; };
  zone.append(txt("h3",null,MISSIONS ? "🧩 Révise en jouant" : "🧩 Je révise en jouant"),
    txt("p",null,R && R.texte || "Pour retenir ce cours, choisis une activité. Rien n’est coté."), liens);
  if(R) liens.append(bouton(R.titre, R.url)); else zone.hidden = true;
  (revisionsDuCours || (revisionsDuCours = fetch(SITE_REVISIONS+"revisions/revisions.json").then(r=>r.ok ? r.json() : {})
    .then(d=>(((d.cours||{})[COURS]||{}).activites||[]).filter(a=>a && a.genre && /^[\w\-./?=#]+$/.test(a.chemin||""))).catch(()=>[])))
    .then(a=>{ if(!a.length) return; liens.replaceChildren(...a.map(x=>bouton(x.genre+" ↗", SITE_REVISIONS+x.chemin))); zone.hidden = false; });
  return zone;
}

/* Les mots croisés du cours, ouverts d'office à l'écran de fin pour l'élève qui a fini (Vincent, 01/12/2026).
   Au choix de la fiche : FIN.motsCroises = l'identifiant d'une grille de mots-croises/grilles.json (true = celle du
   cours). Le jeu se monte dans la page, comme au portail (mots-croises/jeu.js) : un nouvel onglet ouvert sans clic
   serait refusé par le navigateur. Rien n'est envoyé ni coté ; les lettres restent sur le poste. */
let outilsMotsCroises = null;
function encartMotsCroises(){
  const id = FIN.motsCroises === true ? COURS : FIN.motsCroises;
  if(typeof id !== "string" || !/^[\w-]+$/.test(id)) return null;
  const JEU = SITE_REVISIONS+"mots-croises/", zone = el("div","encart mots-croises-fin"), boite = el("div");
  zone.append(txt("h3",null,"🧩 Les mots croisés du cours"),
    txt("p",null,"Le parcours est terminé : remplis la grille en attendant la suite. Rien n’est coté."), boite);
  boite.textContent = "La grille arrive…";
  if(!outilsMotsCroises){
    const script = src => new Promise((oui,non)=>{ const s = document.createElement("script"); s.src = src; s.onload = oui; s.onerror = non; document.head.append(s); });
    const style = document.createElement("link"); style.rel = "stylesheet"; style.href = JEU+"jeu.css"; document.head.append(style);
    outilsMotsCroises = Promise.all([fetch(JEU+"grilles.json").then(r=>r.ok ? r.json() : Promise.reject()), script(JEU+"grille.js").then(()=>script(JEU+"jeu.js"))])
      .then(([d])=>d.grilles||{});
    outilsMotsCroises.catch(()=>{ outilsMotsCroises = null; });
  }
  outilsMotsCroises.then(g=>{
    if(!Object.prototype.hasOwnProperty.call(g,id)) throw new Error("grille absente");
    MotsCroises.monte(boite, id, g[id]);
  }).catch(()=>{   // le jeu ne se charge pas ici : il reste sa page
    const a = txt("a","btn vide","Ouvrir les mots croisés ↗"); a.href = JEU+"?cours="+id; a.target = "_blank"; a.rel = "noopener";
    boite.replaceChildren(a);
  });
  return zone;
}

function fin(z){
  const loin = document.getElementById("plus-loin"); if(loin) loin.hidden = false;
  if(DECLARATIF) z.append(txt("div","numero",BLOCS.length>1 ? "Étape finale · après les "+BLOCS.length+" étapes" : "Étape finale"));
  z.append(txt("h2",null,FIN.titre), txt("p",null,FIN.texte));
  if(typeof FIN.diplome==="function"){ try { const d = FIN.diplome({ email:emailMoteur, classe:classeMoteur, valeurs:lisPartage() }); if(d) z.append(d); } catch(e){} }   // au choix de la fiche : un élément de plus sous le titre
  if(typeof GRILLE!=="undefined") z.append(grilleMoi());
  // L'avis avant les mots croisés : placé dessous, à quatre ou cinq écrans du haut, 4 élèves sur 52 l'ont rempli
  // (Messagerie 03, décembre 2026), contre 37 sur 41 dans Python où il se voyait en arrivant.
  z.append(bilan());
  // Déclaratif : comme la phrase de la fin, la grille attend que toutes les étapes soient terminées.
  const jeu = FIN.motsCroises && (!DECLARATIF || premierManque()>=BLOCS.length) && encartMotsCroises(); if(jeu) z.append(jeu);
  z.append(encartRevisions());
  // Déclaratif : la phrase de la fin attend que toutes les étapes soient terminées (on vient ici librement).
  const phrase = FIN.citation && (!DECLARATIF || premierManque()>=BLOCS.length) && citation(FIN.citation); if(phrase) z.append(phrase);
  const plus = el("div","encart");
  if(FIN.plus) plus.append(txt("h3",null,MISSIONS ? "⚡ Fini avant les autres ?" : "⚡ J'ai fini avant les autres"), txt("p",null,FIN.plus));
  if(FIN.lien) plus.append(el("p",null,(MISSIONS ? "Puis révise : " : "Puis je révise : ")+FIN.lien+"."));
  if(!plus.children.length) plus.hidden = true;
  const nav = el("div","actions");
  const avant = txt("button","btn vide",DECLARATIF ? "← Étape "+BLOCS.length : "← Revoir les blocs"); avant.type="button";
  avant.addEventListener("click",()=>{ ici=DECLARATIF ? BLOCS.length-1 : 0; affiche(); });
  nav.append(avant);
  if(!SUIVI){
    const zero = txt("button","btn vide","Recommencer à zéro"); zero.type="button";
    zero.addEventListener("click",()=>{ etat = { atteint:0, erreurs:0, cases:{}, moi:{} }; ecrit(etat); oublieProgrammes(); try{ localStorage.removeItem(cleCases()); }catch(e){} casesDe = null; ici=0; humeur(); affiche(); });
    nav.append(zero);
  }
  z.append(plus, nav);
  if(!DECLARATIF && !etat.fini){ etat.fini = true; ecrit(etat); envoie({ etape:BLOCS.length, type:"fini" }); }
}
/* La grille d'auto-évaluation « Moi » (const GRILLE) : une lettre par critère, enregistrée comme une case.
   Une carte par critère, les niveaux l'un sous l'autre : on choisit sa lettre en cliquant sur la phrase qui
   décrit son travail. Pas de tableau : à cinq colonnes il dépassait la page et demandait un défilement de côté. */
function grilleMoi(){
  if(!document.getElementById("style-grille-moi")){
    const st = el("style"); st.id = "style-grille-moi";
    st.textContent = ".grille-moi{display:grid;gap:16px}.grille-moi fieldset{margin:0;min-width:0;border:1px solid var(--trait);border-radius:10px;padding:12px 14px;display:grid;gap:8px;background:var(--carte)}"
      +".grille-moi legend{font-weight:700;padding:0 6px}.grille-moi .etat{font-weight:400;color:var(--doux)}.grille-moi .regarde{margin:0;color:var(--doux);font-size:.95em}"
      +".grille-moi .niveau{display:grid;grid-template-columns:auto 2rem 1fr;gap:10px;align-items:start;padding:8px 10px;border:2px solid var(--trait);border-radius:8px;cursor:pointer}"
      +".grille-moi .niveau:hover{border-color:var(--encre-bouton)}.grille-moi .niveau:has(input:checked){border-color:var(--encre-bouton);background:var(--fromage-pale)}"
      +".grille-moi .niveau input{margin:.35em 0 0;width:1.1em;height:1.1em;accent-color:var(--encre-bouton)}"
      +".grille-moi .lettre{font-weight:700;text-align:center;border-radius:6px;background:var(--papier);border:1px solid var(--trait)}"
      +".grille-moi .niveau:has(input:checked) .lettre{background:var(--encre-bouton);border-color:var(--encre-bouton);color:var(--carte)}"
      // Les points (facultatifs, « points » d'un critère) : à droite de chaque niveau, puis le total « Moi » sous les cartes.
      +".grille-moi .avec-points .niveau{grid-template-columns:auto 2rem 1fr auto}.grille-moi .pts{font-weight:700;white-space:nowrap;color:var(--doux)}"
      +".grille-moi .niveau:has(input:checked) .pts{color:inherit}"
      +".grille-moi .total-moi{margin:0;padding:10px 14px;border:2px solid var(--encre-bouton);border-radius:10px;background:var(--carte);font-weight:700}"
      +".grille-moi .total-moi small{display:block;font-weight:400;color:var(--doux);font-size:.9em}"
      // Légende des couleurs du bulletin : <ul class="couleurs"> et <span class="couleur bleu|vert|jaune|orange">. Texte foncé ou blanc selon le fond, pour rester lisible.
      +".grille-moi .couleurs{list-style:none;margin:0;padding:0;display:grid;gap:8px}.grille-moi .couleurs li{display:grid;grid-template-columns:5.5rem 1fr;gap:10px;align-items:start}"
      +".grille-moi .couleur{font-weight:700;text-align:center;border-radius:6px;padding:1px 8px}"
      +".grille-moi .bleu{background:#1f6fb5;color:#fff}.grille-moi .vert{background:#1f7a4d;color:#fff}.grille-moi .jaune{background:#f2c230;color:#1f2a33}.grille-moi .orange{background:#e8862a;color:#1f2a33}";
    document.head.append(st);
  }
  const G = GRILLE, lettres = Object.keys(G.niveaux), d = el("div","grille-moi");
  /* « points » d'un critère (facultatif) : { A:4, B:3, C:2, D:1 }. Chaque niveau montre alors ses points, le titre de
     la carte dit « sur 4 », et une ligne sous les cartes additionne les points des lettres « Moi ». */
  const aPoints = G.criteres.some(c=>c.points), surDe = c=>Math.max(...Object.values(c.points));
  const mots = n=>n+(n>1 ? " points" : " point"), total = el("p","total-moi");
  const ditTotal = ()=>{
    const pts = G.criteres.map((c,i)=>c.points && etat.moi[i+1] ? c.points[etat.moi[i+1]] : null);
    const sur = G.criteres.reduce((s,c)=>s+(c.points ? surDe(c) : 0),0);
    total.replaceChildren(pts.every(p=>p!==null)
      ? "Mes points « Moi » : "+pts.join(" + ")+" = "+pts.reduce((a,b)=>a+b,0)+" sur "+sur
      : "Mes points « Moi » : je choisis une lettre par critère pour voir mon total sur "+sur+".");
    if(G.total) total.append(txt("small",null,G.total));
  };
  if(G.intro) d.append(el("div",null,G.intro));
  G.criteres.forEach((c,i)=>{
    const carte = el("fieldset"), titre = el("legend"), etatMoi = txt("span","etat","");
    if(c.points) carte.className = "avec-points";
    const dit = ()=>{ etatMoi.textContent = etat.moi[i+1] ? " · Moi : "+etat.moi[i+1] : " · à choisir"; };
    titre.append(c.n+(c.inc ? " ★" : "")+(c.points ? " · sur "+surDe(c) : ""), etatMoi); dit();
    carte.append(titre, txt("p","regarde",c.regarde));
    lettres.forEach(k=>{
      const ligne = el("label","niveau"), rond = el("input"), phrase = el("span");
      rond.type = "radio"; rond.name = "moi-"+(i+1); rond.value = k; rond.dataset.critere = i+1;
      rond.checked = etat.moi[i+1]===k;
      rond.addEventListener("change",()=>{
        etat.moi[i+1] = k; dit(); if(aPoints) ditTotal();
        ecrit(etat); declare({ etape:0, type:"moi", reponse:(i+1)+":"+k });
      });
      if(G.niveaux[k]) phrase.append(txt("b",null,G.niveaux[k]), " — ");
      phrase.append(c[k]);
      ligne.append(rond, txt("span","lettre",k), phrase);
      if(c.points){ ligne.dataset.points = c.points[k]; ligne.append(txt("span","pts",mots(c.points[k]))); }
      carte.append(ligne);
    });
    d.append(carte);
  });
  if(aPoints){ ditTotal(); d.append(total); }
  if(G.legende) d.append(el("div",null,G.legende));
  return d;
}

/* Humeur du jour : un clic, au-dessus du bloc 1. Ce n'est pas un bloc : rien n'est compté,
   rien n'est bloqué. Même liste dans pas-a-pas/tableau.html. */
const HUMEURS = [["😄","Super"],["🙂","Bien"],["😐","Bof"],["🙁","Pas top"],["😣","Pas bien"]];
function humeur(changer){
  const h = document.getElementById("humeur"); h.replaceChildren(); h.hidden = false;
  if(etat.humeur && !changer){
    /* Une fois choisie, l'humeur n'est plus qu'un petit smiley dans le coin : un clic pour la changer
       (Vincent, 27/11/2026 : une ligne entière, c'était trop). */
    h.className = "humeur faite";
    const c = txt("button","coin",etat.humeur.split(" ")[0]); c.type="button";
    c.title = "Mon humeur du jour : "+etat.humeur+" — cliquer pour la changer";
    c.setAttribute("aria-label", c.title);
    c.addEventListener("click",()=>humeur(true));
    h.append(c); return;
  }
  h.className = "humeur";
  h.append(txt("p","question","Comment je me sens aujourd'hui ?"));
  const l = el("div","smileys");
  HUMEURS.forEach(([e,t])=>{
    const b = el("button", etat.humeur===e+" "+t ? "choisi" : ""); b.type="button";
    b.append(txt("span","emoji",e), txt("span",null,t));
    b.addEventListener("click",()=>{ etat.humeur = e+" "+t; ecrit(etat); envoie({ etape:0, type:"humeur", reponse:etat.humeur }); humeur(); });
    l.append(b);
  });
  h.append(l, txt("p","note", SUIVI && !APERCU ? "Un clic, puis je commence. Mon professeur voit l'humeur de la classe." : "Un clic, puis je commence."));
}

/* Mon avis, à la fin : un clic, puis une phrase facultative (Vincent, 22/12/2026 : avec trois cases à écrire,
   101 réponses sur 261 étaient « rien », « tout » ou un point). Le clic part tout de suite.
   Les noms du journal restent ceux d'avant, connus du serveur : avis-plu = le smiley, avis-progres = la phrase.
   Même liste dans pas-a-pas/tableau.js. */
const AVIS = [["🙂","Bien"],["😐","Moyen"],["🙁","Pas bien"]];
function bilan(){
  const f = el("form","encart bilan"), suivi = SUIVI && !APERCU;
  const a = etat.avis = Object.assign({}, etat.avis);
  const merci = txt("p","note","");
  merci.setAttribute("role","status");
  const dit = ()=>{ merci.textContent = suivi ? "✅ Envoyé à ton professeur. Merci !" : "✅ Merci ! (Rien n'est envoyé : la fiche n'est pas suivie.)"; };
  const l = el("div","smileys");
  AVIS.forEach(([e,t])=>{
    const v = e+" "+t, b = el("button", a.plu===v ? "choisi" : ""); b.type="button";
    b.setAttribute("aria-pressed", String(a.plu===v));
    b.append(txt("span","emoji",e), txt("span",null,t));
    b.addEventListener("click",()=>{
      if(a.plu!==v){ a.plu = v; ecrit(etat); envoie({ etape:BLOCS.length, type:"avis-plu", reponse:v }); }
      [...l.children].forEach(x=>{ x.classList.toggle("choisi", x===b); x.setAttribute("aria-pressed", String(x===b)); });
      dit();
    });
    l.append(b);
  });
  const lab = el("label"), ta = el("textarea"); ta.rows = 2; ta.maxLength = 200; ta.value = a.progres || "";
  lab.append(txt("span",null,"Qu'est-ce qui t'a aidé ou bloqué ? (facultatif)"), ta);
  const ok = txt("button","btn vide","Envoyer ma phrase"); ok.type="submit";
  const act = el("div","actions"); act.append(ok, merci);
  f.append(txt("h3",null,"💬 C'était comment ?"), txt("p","note", suivi ? "Un clic suffit. Ton professeur lit les réponses : réponds franchement, ce n'est pas coté." : "Un clic suffit."), l, lab, act);
  f.addEventListener("submit", e=>{
    e.preventDefault();
    const t = ta.value.trim();
    if(!t && !a.progres){ merci.textContent = "Écris d'abord quelques mots."; return; }
    if(t!==a.progres){ a.progres = t; ecrit(etat); envoie({ etape:BLOCS.length, type:"avis-progres", reponse:t }); }
    dit();
  });
  if(AVIS.some(([e,t])=>a.plu===e+" "+t)) dit();
  return f;
}

/* « J'attends de l'aide » : l'équivalent de la case entourée, et le signal pour le professeur.
   Un clic sonne, tout de suite : plus de question ni de motif avant (17/11/2026 — les élèves ouvraient le
   panneau sans aller au bout et croyaient la cloche active). 3 sonneries par heure au plus : le serveur
   compte et refuse la 4e ; un refus ou une demande non transmise s'affiche dans un panneau (pas-a-pas/cloche.js).
   Se débloquer ne demande rien et ne compte pas ; éteinte dans la minute, la sonnerie elle-même ne compte pas. */
function allumeAide(on){
  enAide = on;
  document.getElementById("aide").classList.toggle("active", enAide);
  document.getElementById("aide-texte").textContent = enAide
    ? (MISSIONS ? "🔔 Le professeur sait que tu attends" : "✋ Ton professeur sait que tu attends")+" "+(groupeCourant() ? "dans « "+groupeCourant().titre+" »" : "au bloc "+(ici+1))+". "+(MISSIONS ? "Continue ce qui reste possible et relis « Ça coince ? »." : "Je continue ailleurs, et en attendant je relis « Ça coince ? ».")
    : (MISSIONS ? AIDE_REPOS : "Je suis bloqué malgré « Ça coince ? » et mon voisin :");
  libelleAide(enAide ? "Je me suis débloqué" : "J'attends de l'aide");
  motCloche();
}
/* « Un mot pour le professeur » : seulement sous une cloche allumée, jamais pour une demande d'accord, et seulement
   si le serveur connaît motAide (un serveur pas encore republié : rien ne s'affiche). r = l'état rendu par etatAide. */
function motCloche(r){
  if(typeof Cloche==="undefined" || !Cloche.mot) return;
  const ancre = document.getElementById("aide");
  let ok = enAide && !attendAccord && SUIVI && !APERCU;
  try { ok = ok && typeof google.script.run.motAide==="function"; } catch(e) { ok = false; }
  Cloche.mot(ancre, ok ? { mot: r && r.mot, reponse: r && r.reponse,
    envoie: t => new Promise((oui,non)=>google.script.run.withSuccessHandler(oui).withFailureHandler(non).motAide(COURS, blocAide || Math.min(ici,BLOCS.length-1)+1, t)) } : null);
  if(!ok && r && r.reponse) Cloche.reponse(ancre, r.reponse);
}
/* À la sonnerie, « Ça coince ? » de l'étape s'ouvre dans une fenêtre (Vincent, 20/11/2026 : replié en bas de page,
   il n'était jamais lu). La cloche reste allumée ; l'élève ferme la fenêtre quand il veut. Rien si l'étape n'a pas d'aide. */
function fenetreCoince(){
  const liste = document.getElementById("coince-liste"); if(!liste || !liste.children.length) return;
  let d = document.getElementById("coince-fenetre");
  if(!d){
    d = el("dialog"); d.id = "coince-fenetre";
    const st = el("style"); st.textContent = "#coince-fenetre h2{margin:0 0 4px;font-size:1.2rem}#coince-fenetre ul{margin:10px 0;padding-left:1.2rem}#coince-fenetre li{padding:8px 0;line-height:1.5}";
    document.head.append(st); document.body.append(d);
  }
  const copie = liste.cloneNode(true); copie.removeAttribute("id");
  const ferme = txt("button","btn plein","J’ai lu : je ferme (ma cloche reste allumée)"); ferme.type = "button"; ferme.addEventListener("click",()=>d.close());
  const pied = el("div","actions"); pied.append(ferme);
  d.replaceChildren(txt("h2",null,SUIVI && !APERCU ? "🔔 Demande envoyée au professeur" : "🔔 Aperçu · aucune demande envoyée"), txt("p",null,"En attendant qu’il arrive, je lis « Ça coince ? » : la réponse est peut-être ici."), copie, pied);
  if(!d.open){ if(d.showModal) d.showModal(); else d.setAttribute("open",""); }
}
const fermeCoince = () => { const d = document.getElementById("coince-fenetre"); if(d && d.open) d.close(); };
/* appel = { bloc, mot } : la cloche sonnée par entraide.js, quand le groupe n'a pas suffi ; ce que l'élève a écrit la suit. */
function basculeAide(appel){
  const ancre = document.getElementById("aide"), etape = appel ? appel.bloc : Math.min(ici,BLOCS.length-1)+1, commun = typeof Cloche!=="undefined";
  if(commun) Cloche.ferme(ancre);
  if(etatEnvoi){
    // L’élève a réussi son bloc pendant l'envoi. Attendre la confirmation avant de retirer l'appel.
    if(etatEnvoi==="appel") annulerApresEnvoi=true;
    return;
  }
  numeroAide++;
  if(enAide){
    const termine=()=>{
      transitionAide("");
      allumeAide(false);
      if(commun && Cloche.eteinte) Cloche.eteinte();
      if(attendAccord){ attendAccord=null; redessine(); }
      blocAide=0;
      document.getElementById("aide-texte").textContent="Demande retirée. Tu peux continuer.";
    };
    if(!SUIVI || APERCU){
      termine();
      return;
    }
    transitionAide("retrait","Retrait en cours…");
    google.script.run.withSuccessHandler(termine).withFailureHandler(()=>{
      transitionAide("","Retrait non confirmé. Réessaie ou préviens ton professeur.");
    }).noter(COURS,{etape:blocAide||etape,type:"aide-fin"});
    return;
  }
  blocAide=etape;
  annulerApresEnvoi=false;
  const refus = plein => {
    transitionAide(""); allumeAide(false); fermeCoince();
    if(!commun){ document.getElementById("aide-texte").textContent = plein ? "Déjà 3 sonneries en une heure." : "Cloche non transmise. Réessaie dans un instant."; return; }
    Cloche.refuse({ ancre, plein, coince: document.getElementById("coince"),
      info: plein && SUIVI && !APERCU ? new Promise(ok=>google.script.run.withSuccessHandler(ok).withFailureHandler(()=>ok(null)).cloches(COURS)) : null });
  };
  if(!SUIVI || APERCU){
    if(commun && Cloche.restantes().n<=0){ refus(true); return; }
    allumeAide(true); if(commun) Cloche.sonnee();
    document.getElementById("aide-texte").textContent="Aperçu · aucune demande envoyée au professeur.";
    fenetreCoince(); return;
  }
  if(commun && Cloche.oublie) Cloche.oublie(ancre);   // nouvelle sonnerie : le mot et la réponse d'avant s'effacent
  enAide=true;
  transitionAide("appel","Envoi de ta demande au professeur…");
  google.script.run.withSuccessHandler(()=>{
    transitionAide("");
    if(commun) Cloche.sonnee();
    allumeAide(true);
    document.getElementById("aide-texte").textContent="✓ Demande envoyée · bloc "+etape+". Continue ce que tu peux. Inutile de sonner à nouveau.";
    if(annulerApresEnvoi) basculeAide();
    else if(appel){ try { google.script.run.withSuccessHandler(()=>{}).withFailureHandler(()=>{}).motAide(COURS, etape, appel.mot); } catch(e){} }
    else if(ici+1===etape) fenetreCoince();
  })
    .withFailureHandler(err=>refus(/sonneries/.test(String(err && err.message || ""))))
    .noter(COURS, { etape, type:"aide", reponse:"" });
}
/* En mode missions, le bouton est une cloche : l'icône reste, le mot passe dans l'étiquette accessible. */
const AIDE_REPOS = MISSIONS ? document.getElementById("aide-texte").textContent : "";
function libelleAide(mot){
  const b = document.getElementById("aide-btn");
  b.setAttribute("aria-pressed",String(enAide));
  if(enAide) mot=attendAccord?"Annuler ma demande d’accord":window.Entraide && Entraide.demande()?"Ma demande":"Je n’ai plus besoin d’aide";   // « Ma demande » : le clic rouvre le panneau d'entraide.js
  if(!MISSIONS){ b.textContent = mot; return; }
  b.replaceChildren("🔔", txt("span","mot",mot)); b.setAttribute("aria-label",mot); b.title = enAide ? mot : AIDE_REPOS;
}
document.getElementById("aide-texte").setAttribute("role","status");
document.getElementById("aide-btn").addEventListener("click", ()=>{ if(!etatEnvoi && !attendAccord && window.Entraide && Entraide.cloche()) return; basculeAide(); });
document.getElementById("memo-btn").addEventListener("click",()=>document.getElementById("memo").showModal());

/* Démarrage. Avec le suivi : on reprend où le serveur s'est arrêté (autre poste, onglet fermé). */
const qui = document.getElementById("qui"), pied = document.getElementById("pied");
/* Sans fichier de preuves, tout reste synchrone, comme avant ; avec, on attend preuves.json. */
const pretPreuves = chargePreuves();
const quandPret = f => typeof PREUVES==="undefined" ? f() : pretPreuves.then(f);
/* La cloche reste allumée après un rechargement (autre poste, onglet fermé). */
function restaureAide(){
  const numero=numeroAide;
  google.script.run.withSuccessHandler(r=>{
    if(numero!==numeroAide) return;
    if(r && r.active===false && r.accord===true && DECLARATIF) accordRecu(caseAccord(r.bloc));   // accordé pendant que la fiche était fermée
    if(!r || r.active!==true || enAide) return;
    blocAide=Number(r.bloc)||0;
    if(r.motif==="accord" && DECLARATIF){ const c = caseAccord(r.bloc) || caseAccord(ici+1); if(c && !etat.cases[c]){ attendAccord = c; accordPose = true; allumeAide(true); document.getElementById("aide-texte").textContent = ACCORD_ATTEND; redessine(); return; } }
    enAide = true; document.getElementById("aide").classList.add("active"); libelleAide("Je me suis débloqué");
    document.getElementById("aide-texte").textContent = (MISSIONS ? "🔔 Le professeur sait que tu attends. " : "✋ Ton professeur sait que tu attends. ")+"Continue ce qui reste possible.";
    motCloche(r);
  }).withFailureHandler(()=>{}).etatAide(COURS);
}
if(APERCU){
  ici = Math.max(0, Math.min(BLOCS.length-1, parseInt(location.hash.slice(6),10)-1));
  qui.textContent = "👁 Aperçu professeur : navigation libre, rien n'est enregistré.";
  pied.textContent = "Aperçu : les réponses ne sont ni envoyées ni gardées.";
  document.getElementById("aide").hidden = true;
  humeur();
  quandPret(affiche);
} else if(SUIVI){
  pied.textContent = "Ton avancement est visible par ton professeur.";
  /* Le suivi peut caler quelques secondes (verrou du Journal, 12/11/2026) : etat() est redemandé deux fois
     (après 2 s, puis 5 s) avant d'afficher la fiche sans la reprise du serveur. */
  const chargeEtat = essai => google.script.run.withSuccessHandler(s=>{
    if(s && s.email){ emailMoteur = s.email; if(typeof EMAIL!=="undefined") EMAIL = s.email; }
    if(s && seanceDuRappel===undefined) seanceDuRappel = s.debutSeance || 0;
    if(s && s.classe) classeMoteur = String(s.classe).trim();
    if(s && s.email){ qui.textContent = "Connecté : "; qui.append(txt("strong",null,s.email)); if(s.classe) qui.append(" · "+s.classe); }
    if(preuvesRatees) qui.append(" — "+preuvesRatees);   // l'avertissement ne disparaît pas quand le suivi répond après lui
    if(s && s.humeur) etat.humeur = s.humeur;
    if(s && s.avis) etat.avis = s.avis;
    humeur();
    if(s && s.plafond) plafond = { bloc:Number(s.plafond.bloc), message:String(s.plafond.message||"") };
    if(DECLARATIF && s){   // cases et lettres de toutes les périodes ; la place : la dernière connue, sinon la première étape pas finie
      etat.cases = s.cases || {}; etat.moi = s.moi || {};
      ici = s.position>=1 && s.position<=BLOCS.length ? s.position-1 : Math.min(premierManque(), BLOCS.length-1);
      repriseVue = Object.keys(etat.cases).length>0 && !!s.derniere && Date.now()-s.derniere > 5*60000;
      placeNotee = ici;   // demarre() l'envoie (« ouvert »)
    } else { if(s && s.moi && typeof GRILLE!=="undefined") etat.moi = s.moi;
      /* Les réponses à champs déjà envoyées reviennent du Journal (etat().reponses) : un rappel (data-rappel) les
         retrouve sur n'importe quel poste (Labo 07, 27/11/2026 : « aucun aller-retour dans le site »). Le poste garde
         la priorité, il est le plus récent ; le serveur comble ce qui manque. */
      if(s && s.reponses && !APERCU){ const r = reponsesGardees(); Object.entries(s.reponses).forEach(([b,v])=>{ r[b] = Object.assign({}, v, r[b]||{}); });
        try{ localStorage.setItem(cleReponses(), JSON.stringify(r)); }catch(e){} }
      if(s && s.atteint){ etat.atteint = s.atteint; etat.fini = s.atteint >= BLOCS.length; ici = Math.min(s.atteint, BLOCS.length); } }
    const demarre = () => { affiche(); envoie({ etape:Math.min(ici,BLOCS.length-1)+1, type:"ouvert" }); restaureAide(); chargeEntraide(); };
    if(typeof PREUVES==="undefined") demarre(); else pretPreuves.then(variantesServeur).then(demarre);
  }).withFailureHandler(()=>{
    if(essai < 2){ qui.textContent = "Connexion au suivi du professeur…"; setTimeout(()=>chargeEtat(essai+1), [2000,5000][essai]); return; }
    qui.textContent = "Le suivi du professeur ne répond pas : recharge la page (F5) dans un moment.";
    humeur(); quandPret(affiche);
  }).etat(COURS);
  chargeEtat(0);
  /* const SEQUENCE = { contenus:true, classe:"…" } dans la fiche : les champs facultatifs décrits en tête de sequence-eleve.js. */
  window.PAS_A_PAS = Object.assign({ cours: COURS, envoie, plafond: recoitPlafond, rappelDeSeance }, typeof SEQUENCE!=="undefined" ? SEQUENCE : null);   // lu par sequence-eleve.js (chargé en différé : il ne bloque jamais la fiche)
} else {
  qui.textContent = typeof HORS_SUIVI!=="undefined" ? HORS_SUIVI : "Garde deux fenêtres : cette fiche, et Thonny quand elle le demande.";
  pied.textContent = "Ton avancement reste sur cet ordinateur. Aucune donnée n'est envoyée.";
  if(DECLARATIF) repriseVue = location.hash==="#reprise";
  humeur();
  quandPret(affiche);
}


/* Le serveur renvoie un petit état mis en cache, sans relire le journal à chaque poste. */
if(SUIVI && !APERCU){
  setInterval(()=>{
    if(!enAide || etatEnvoi)return;
    const numero=numeroAide;
    const poseAvant = accordPose;   // la demande d'accord était-elle écrite AVANT cette lecture ? (une lecture lancée plus tôt peut répondre après)
    google.script.run.withSuccessHandler(r=>{
      if(numero!==numeroAide || etatEnvoi)return;
      if(r && r.active===true && enAide && r.reponse) motCloche(r);   // la réponse du professeur, cloche encore allumée
      if(r && r.valide) valideParProf(r.valide);   // le professeur a validé des étapes depuis le tableau
      if(!r || r.active!==false || !enAide)return;
      if(attendAccord && !poseAvant)return;   // la demande d'accord n'est pas encore écrite : cet état date d'avant le clic
      enAide=false; blocAide=0; motCloche(r);
      document.getElementById("aide").classList.remove("active");
      libelleAide("J’attends de l’aide");
      if(window.Entraide) Entraide.profPasse();
      document.getElementById("aide-texte").textContent="Demande traitée. Tu peux sonner à nouveau si besoin.";
      // Fermée par le professeur pendant une demande d'accord : c'est l'accord. Un serveur d'avant le 20/11/2026 ne dit pas « accord ».
      if(attendAccord){ if(accordPour(r, attendAccord)) accordRecu(attendAccord); else { attendAccord = null; redessine(); } }
    }).withFailureHandler(()=>{}).etatAide(COURS);
  },15000);
}

/* Le chat de la classe, dans le cours (Vincent, 24/11/2026). Rien tant que le professeur ne l'a pas ouvert : ni
   bouton, ni script chargé. La fiche pose UNE question par minute (onglet visible) ; chat ouvert, un bouton
   « 💬 Chat » apparaît en bas à droite, et le fil ne se relit toutes les 5 s que panneau ouvert (chat/chat.js).
   Un serveur pas encore republié ne connaît pas chatLire : il ne se passe rien. */
if(SUIVI && !APERCU){
  let bulleChat = null, charge = null, connu = false;
  try { connu = typeof google.script.run.chatLire==="function"; } catch(e) {}
  const appel = (fn, ...args) => new Promise((ok,ko)=>google.script.run.withSuccessHandler(ok).withFailureHandler(ko)[fn](...args));
  const retire = () => { if(bulleChat){ bulleChat.retire(); bulleChat = null; } };
  const regarde = () => {
    if(document.hidden) return;
    appel("chatLire", 1e9).then(r=>{
      if(!r || !r.ouvert) return retire();
      if(bulleChat) return bulleChat.signale(r.dernier);
      charge = charge || new Promise((ok,ko)=>{ if(window.CampinChat) return ok();
        const s = document.createElement("script"); s.src = "https://root75.github.io/campin-public/chat/chat.js?v=filtre-20261210"; s.onload = ok; s.onerror = ko; document.head.append(s); });
      charge.then(()=>{ if(!bulleChat){ bulleChat = window.CampinChat.bulle({ appel, surFerme: retire }); bulleChat.signale(r.dernier); } }, ()=>{ charge = null; });
    }, ()=>{});
  };
  if(connu){ regarde(); setInterval(regarde, 60000); }
}
