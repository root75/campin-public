/* Les fiches sur GitHub Pages : « Bloc N » ouvre la fiche en aperçu à ce bloc (#bloc=N). */
const FICHES = Object.create(null), NB_BLOCS = Object.create(null), TITRES_COURS = Object.create(null);
const lienBloc = (i, texte) => {
  const url = FICHES[$("cours").value];
  if(!url) return txt("span", null, texte);
  const a = txt("a", null, texte); a.href = url + "#bloc=" + i; a.target = "_blank"; a.rel = "noopener";
  a.title = "Ouvrir le bloc " + i + " en aperçu (rien n'est enregistré)"; return a;
};
/* « 👁 Voir le cours » : le cours choisi, du bloc 1, en aperçu. Navigation libre, rien n'est enregistré.
   Créé ici si le HTML encore en cache chez Apps Script ne l'a pas. */
function majVoirCours(){
  let a = $("voir-cours");
  if(!a){ a = txt("a","btn vide","👁 Voir le cours"); a.id = "voir-cours"; a.target = "_blank"; a.rel = "noopener"; $("cours").after(a); }
  const url = FICHES[$("cours").value];
  a.hidden = !url; if(!url) return;
  a.href = url + "#bloc=1";
  a.title = "Ouvrir « " + (TITRES_COURS[$("cours").value] || $("cours").value) + " » en lecture seule : tous les blocs sont ouverts, rien n'est enregistré";
}
/* Mêmes listes que dans les fiches : l'humeur est enregistrée « emoji libellé ». */
const HUMEURS = [["😄","Super"],["🙂","Bien"],["😐","Bof"],["🙁","Pas top"],["😣","Pas bien"]];
const AVIS = [["🙂","Bien"],["😐","Moyen"],["🙁","Pas bien"]];   // la fin de la fiche : un clic (avis-plu), puis une phrase (avis-progres)
const RAFRAICHIR = 15000;
const INACTIF = 8 * 60000;
/* Coincé sans sonner : 10 min sur le même bloc, encore actif (pas inactif), sans cloche. */
const SILENCIEUX = 10 * 60000;
const SUIVI = typeof google !== "undefined" && google.script && google.script.run;
/* En direct par srv-campin (07/12/2026) : après chaque appel du tableau qui CHANGE quelque chose pour les postes
   (piloter, partager, ouvrir un lien, cadenas, journal…), un signal vide part vers srv-campin, qui dit aux postes
   « relisez » (pas-a-pas/sequence-eleve.js, même réglage DIRECT). Les lectures (donnees, seances, reponses…) n'en
   envoient pas. srv-campin regroupe les signaux rapprochés (un toutes les 1,5 s). Hors de l'école ou serveur éteint,
   l'envoi échoue sans bruit et rien d'autre ne change. srv-campin n'accepte un signal que du poste prof d'EC1
   (adresse) ou avec la clé gardée dans ce navigateur (localStorage « campin-direct-cle »). */
const DIRECT = { essayer: true, adresse: "https://direct.louviaux.com:8443" };
const DIRECT_LECTURES = new Set(["ressourcesProf","catalogueCours","etat","preuve","mesCours","portail","mesDevoirs",
  "devoirsClasse","mesAnnonces","monProgres","progresClasse","listeCours","seances","donnees","classesEtCours","moment",
  "correspondant","expediteur","sequence","reponses","cloches","etatAide","interventionsEleves","chatLire",
  "journalDeClasse","planningDeClasse","prendreMainTableau",
  // Les jeux relus au tableau toutes les 6 s (13/12/2026) : sans ça, chaque relecture renvoyait tous les postes vers
  // Google (moment()) pendant toute la partie. Lancer, arrêter et prolonger un jeu envoient toujours leur signal.
  "plateauClasse","motsCroisesClasse","quizClasse"]);
let prochainEssaiClan = 0;
function envoieSignal(canal){
  if(!DIRECT.essayer || typeof fetch !== "function" || MAIN.veille) return;
  // Hors du labo, espacer les essais des clans. Les clics du professeur passent toujours.
  if(canal && Date.now() < prochainEssaiClan) return;
  let cle = ""; try { cle = localStorage.getItem("campin-direct-cle") || ""; } catch(e){}
  const url = DIRECT.adresse + "/signal" + (canal ? "?canal=" + encodeURIComponent(canal) : "");
  fetch(url, { method:"POST", keepalive:true, headers: cle ? { "X-Direct-Cle": cle } : {} })
    .then(r => { prochainEssaiClan = r.ok ? 0 : Date.now() + 60000; })
    .catch(() => { prochainEssaiClan = Date.now() + 60000; });
}
let signalDirectPrevu = 0;
function signalDirect(){
  if(!DIRECT.essayer || typeof fetch !== "function" || signalDirectPrevu || MAIN.veille) return;
  // Plusieurs appels d'un même clic (une classe et ses classes suivies) : un seul signal.
  signalDirectPrevu = setTimeout(()=>{
    signalDirectPrevu = 0;
    envoieSignal();
  }, 300);
}
if(SUIVI && DIRECT.essayer && typeof Proxy === "function"){
  try {
    const enveloppe = (runner, succes) => new Proxy(runner, { get(cible, nom){
      if(nom === "withSuccessHandler") return h => enveloppe(cible, h);
      if(nom === "withFailureHandler" || nom === "withUserObject") return x => enveloppe(cible[nom](x), succes);
      const v = cible[nom];
      if(typeof v !== "function" || typeof nom !== "string") return v;
      return (...args) => cible.withSuccessHandler((r, u) => {
        if(!DIRECT_LECTURES.has(nom)) signalDirect();
        if(succes) return succes(r, u);
      })[nom](...args);
    }});
    google.script.run = enveloppe(google.script.run, null);
  } catch(e){ /* le tableau garde l'appel d'origine : seul le direct est perdu */ }
}

/* Un seul tableau à la fois (Vincent, 11/12/2026 : « deux tableaux peuvent être ouverts en même temps, il faudrait
   une sécurité »). Deux tableaux ouverts se gênent : celui qui n'a pas suivi renvoie une ancienne étape aux postes.
   Règle : le DERNIER tableau ouvert a la main ; l'autre se met en veille (plus aucun appel au serveur, plus aucun
   signal aux postes, un écran qui le dit). Pour reprendre la main sur un tableau en veille : le recharger (F5), il
   redevient le dernier ouvert. Pas de bouton.
   Deux canaux : entre onglets du même navigateur, un BroadcastChannel (immédiat, sans serveur) ; entre deux postes,
   le serveur (prendreMainTableau à l'ouverture, puis « main » dans chaque réponse de donnees, toutes les 15 s).
   Un serveur antérieur ne connaît ni l'un ni l'autre : seul le canal du navigateur joue. Hors Apps Script
   (aperçu), rien : l'aperçu ne pilote aucun poste. */
const MAIN = { id: Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 10), ouvert: Date.now(), t: 0, veille: false, canal: null };
const heureMain = t => { const d = new Date(t); return d.getHours() + " h " + String(d.getMinutes()).padStart(2, "0"); };
function mainPerdue(quand){
  if(MAIN.veille) return;
  MAIN.veille = true;
  // Plus rien ne part : chaque appel au serveur devient un appel dans le vide, quelle que soit la minuterie qui le lance.
  try {
    const vide = new Proxy(function(){}, { get: () => vide, apply: () => vide });
    google.script.run = vide;
  } catch(e){}
  try { if(MAIN.canal) MAIN.canal.close(); } catch(e){}
  if(typeof document === "undefined") return;
  const d = document.createElement("dialog");
  d.id = "main-veille";
  d.style.cssText = "max-width:34rem;padding:2rem 2.2rem;border:3px solid #b45309;border-radius:14px;font:1.15rem/1.5 system-ui,sans-serif;text-align:center;color:#1f2937;background:#fffbeb";
  const p = (t, gras) => { const n = document.createElement("p"); n.textContent = t; if(gras) n.style.cssText = "font-size:1.5rem;font-weight:700;margin-top:0"; d.append(n); };
  p("⏸ Ce tableau est en veille", true);
  p("Un autre tableau a été ouvert" + (quand ? " à " + heureMain(quand) : "") + " : c'est lui qui pilote les postes. Deux tableaux ouverts en même temps se gênent.");
  p("Pour piloter d'ici : touche F5. L'autre tableau se mettra en veille à son tour.");
  d.addEventListener("cancel", e => e.preventDefault());   // Esc ne le referme pas
  (document.body || document.documentElement).append(d);
  try { d.showModal(); } catch(e){ d.setAttribute("open", ""); d.style.cssText += ";position:fixed;inset:0;margin:auto;z-index:2147483647;height:fit-content"; }
  try { document.title = "⏸ En veille — " + document.title; } catch(e){}
}
/* Ce que le serveur dit de la main (donnees ▸ main) : un autre tableau, annoncé APRÈS le nôtre (heures du serveur). */
function verifieMain(d){
  if(!MAIN.veille && MAIN.t && d && d.main && d.main.id && d.main.id !== MAIN.id && d.main.t > MAIN.t) mainPerdue(d.main.t);
  return MAIN.veille;
}
if(SUIVI){
  try {
    MAIN.canal = new BroadcastChannel("campin-tableau-main");
    MAIN.canal.onmessage = e => { const m = e.data || {}; if(m.id && m.id !== MAIN.id && (m.ouvert > MAIN.ouvert || (m.ouvert === MAIN.ouvert && m.id > MAIN.id))) mainPerdue(m.ouvert); };
    MAIN.canal.postMessage({ id: MAIN.id, ouvert: MAIN.ouvert });
  } catch(e){}
  try { google.script.run.withSuccessHandler(m => { if(m && m.t) MAIN.t = m.t; }).withFailureHandler(()=>{}).prendreMainTableau(MAIN.id); } catch(e){}
}

const $ = id => document.getElementById(id);
const txt = (tag, cls, t) => { const n=document.createElement(tag); if(cls) n.className=cls; if(t!=null) n.textContent=t; return n; };
const nom = email => email.split("@")[0].split(/[._]/).filter(Boolean).map(m=>m[0].toUpperCase()+m.slice(1)).join(" ");
const ilya = ms => {
  const m=Math.max(0,Math.floor(ms/60000));
  if(m<1)return "à l'instant";
  if(m<60)return "il y a "+m+" min";
  if(m<1440)return "il y a "+Math.floor(m/60)+" h"+(m%60?" "+m%60+" min":"");
  return "il y a "+Math.floor(m/1440)+" j";
};
const derniereAction = (t,terminee,maintenant) => !t ? "—" : terminee
  ? new Date(t).toLocaleString("fr-BE",{day:"2-digit",month:"2-digit",year:"numeric",hour:"2-digit",minute:"2-digit"})
  : ilya(maintenant-t);

let SEANCES = [];
/* Filtre de la liste : un compteur cliqué (aide, bute, silencieux, inactif, fini), ou aucun. */
let filtreEleves=null,dernieresDonnees=null;
const estInactif=(e,d)=>!e.fini && d.maintenant - e.derniere > INACTIF;
const estSilencieux=(e,d)=>!e.fini && !e.aide && !!e.depuisBloc && d.maintenant - e.depuisBloc > SILENCIEUX && !estInactif(e,d);
const FILTRES={
  aide:{titre:"Attendent de l'aide", garde:e=>!!e.aide},
  bute:{titre:"Butent (≥ 3 erreurs)", garde:e=>!e.fini && e.erreursIci>=3},
  silencieux:{titre:"Coincés sans sonner (10 min)", garde:estSilencieux},
  inactif:{titre:"Inactifs > 8 min", garde:estInactif},
  fini:{titre:"Ont fini", garde:e=>e.fini}
};
/* « Pas connectés » (Vincent, 11/12/2026) : les élèves de la liste de classe (celle du tirage au sort) qui n'ont
   rien fait sur la fiche pendant la séance. Jamais « absents » : un élève peut travailler dans Docs seul. Rien n'est
   écrit nulle part ; c'est une aide pour l'appel. */
const pasConnectes=(liste,connectes,classes)=>{
  const vus=new Set((connectes||[]).map(e=>String(e.email||"").toLowerCase()));
  return (liste||[]).filter(e=>classes.includes(e.classe) && !vus.has(String(e.email||"").toLowerCase()))
    .sort((a,b)=>String(a.email).localeCompare(String(b.email)));
};
const actifsDuJour=(el,maintenant)=>{ const minuit=new Date(maintenant||Date.now()); minuit.setHours(0,0,0,0);
  return (el||[]).filter(e=>(e.derniere||0)>=minuit.getTime()); };
const TITRE_PAS_CONNECTES="Pas connectés";
function filtreCompteur(cle){
  filtreEleves = filtreEleves===cle ? null : cle;
  if($("filtre-aide")) $("filtre-aide").checked = filtreEleves==="aide";
  if(dernieresDonnees) dessine(dernieresDonnees);
}
const heure = t => new Date(t).toLocaleString("fr-BE",{weekday:"short",day:"numeric",month:"numeric",hour:"2-digit",minute:"2-digit"});
/* Une classe sans séance de cette leçon (option « data-classe », bandeauMontre) : tout son historique, début 0. */
const choisie = () => SEANCES[Number($("seance").value)] || { classe:(($("seance").selectedOptions||[])[0]||{dataset:{}}).dataset.classe || "", debut:0, fin:null };

/* Ressources privées du cours sélectionné : aucune URL Drive dans le site public. */
let demandeRessources = 0;
async function chargeRessourcesProf(){
  const zone = $("ressources-prof");
  if(!zone) return; // compatible avec l'ancien HTML encore en cache
  const demande = ++demandeRessources, cours = $("cours").value;
  zone.replaceChildren();
  if(!SUIVI){ zone.textContent = "Les liens Drive sont disponibles dans le tableau scolaire."; return; }
  zone.textContent = "Chargement de la préparation…";
  try {
    const liens = await new Promise((ok,ko)=>google.script.run.withSuccessHandler(ok).withFailureHandler(ko).ressourcesProf(cours));
    if(demande !== demandeRessources || cours !== $("cours").value) return;
    zone.replaceChildren();
    for(const [cle, libelle] of [["preparation","Fiche professeur — préparation et corrigé"],["dossier","Dossier Drive"]]){
      if(!liens || !liens[cle]) continue;
      const url = new URL(liens[cle]);
      if(url.protocol !== "https:" || !["docs.google.com","drive.google.com","github.com"].includes(url.hostname)) continue;
      const a = txt("a","btn vide",libelle); a.href = url.href; a.target = "_blank"; a.rel = "noopener noreferrer";
      a.title = libelle + " — nouvel onglet"; zone.append(a);
    }
    if(!zone.children.length) zone.textContent = "Préparation non renseignée pour ce cours.";
  } catch(e) {
    if(demande === demandeRessources) zone.textContent = "Préparation indisponible. Recharge le tableau ; si cela persiste, vérifie la version Apps Script.";
  }
}

/* La liste des séances : la plus récente d'abord, sélectionnée par défaut ; `garder` (un début) la garde choisie. */
function remplitSeances(liste, garder){
  SEANCES = liste;
  const sel = $("seance");
  sel.replaceChildren(...(liste.length ? liste : [{classe:"", debut:0}]).map((s,i)=>{
    const o = txt("option", null, s.debut ? (enCours(s,i) ? "En cours · " : "") + s.classe + " · " + heure(s.debut) : "Toutes (aucune séance démarrée)");
    o.value = i; return o; }));
  const k = garder ? liste.findIndex(s=>s.debut===garder) : -1;
  if(k >= 0) sel.value = String(k);
  else if(classeVisee) viseClasse(classeVisee);
  classeVisee = "";
  caseAutresClasses();
  etatTerminer();
  charge();
  chargeSequence();
}
/* Deux classes en même temps dans le local (co-enseignement) : une séance par classe côté serveur, mais UN tableau.
   La case ajoute à la séance choisie les élèves des autres classes dont la séance de ce cours est en cours.
   Rien ne change côté serveur : un appel donnees() par classe, réunis ici. Les boutons d'un élève (Recommencer,
   Aide traitée) agissent sur la séance de SA classe. Cadenas et cours collectif restent ceux de la séance choisie. */
/* Les classes réunies : une case par classe, cochée par le professeur et gardée sur le poste. Une classe proposée =
   une classe qui a ce cours ouvert (panneau « Mes cours ») ou qui a déjà eu une séance de ce cours. Pour chacune : sa
   séance la plus récente, en cours ou non ; sans aucune séance, tout son historique (début 0), comme le fait etat()
   pour ses élèves. Aucune séance n'est créée ni reprise : l'avancement des élèves ne bouge pas. */
let classesVues = [];
try { classesVues = JSON.parse(localStorage.getItem("tableau:classes-vues") || "[]"); } catch(e){}
function classesPossibles(){
  const s = choisie(), cours = $("cours").value, noms = new Set(SEANCES.map(x=>x.classe).filter(Boolean));
  if(CL && CL.classes) Object.keys(CL.classes).forEach(c=>{ if((CL.classes[c]||[]).includes(cours)) noms.add(c); });
  noms.delete(s.classe);
  return [...noms].sort((a,b)=>a.localeCompare(b,"fr",{numeric:true}));
}
const seanceDe = c => { const i = SEANCES.findIndex((x,k)=>x.classe===c && derniere(x,k)); return i>=0 ? SEANCES[i] : { classe:c, debut:0, fin:null, sansSeance:true }; };
const autresSeances = () => { const possibles = classesPossibles(); return classesVues.filter(c=>possibles.includes(c)).map(seanceDe); };
function caseAutresClasses(){
  if(!SUIVI) return;
  let z = $("autres-classes-label");
  if(!z){
    z = txt("div","filtre-aide"); z.id = "autres-classes-label"; z.style.cssText = "display:flex;flex-wrap:wrap;gap:4px 14px;align-items:center;width:100%;font-weight:700";
    if($("quoi")) $("quoi").append(z); else $("seance").after(z);
    $("seance").addEventListener("change", caseAutresClasses);
  }
  const possibles = classesPossibles();
  z.hidden = !SUIVI || !possibles.length || !choisie().debut;
  z.replaceChildren(txt("span",null,"Voir aussi :"), ...possibles.map(c=>{
    const lab = txt("label"), cb = txt("input"), se = seanceDe(c), k = SEANCES.indexOf(se);
    lab.style.cssText = "display:inline-flex;gap:5px;align-items:center;font-weight:400";
    cb.type = "checkbox"; cb.dataset.classe = c; cb.checked = classesVues.includes(c);
    cb.addEventListener("change",()=>{
      classesVues = classesVues.filter(x=>x!==c).concat(cb.checked ? [c] : []);
      try { localStorage.setItem("tableau:classes-vues", JSON.stringify(classesVues)); } catch(e){}
      contexteAffiche = ""; charge();
    });
    lab.title = se.sansSeance ? "Pas de séance pour cette classe : tout son historique sur ce cours." : (k>=0 && enCours(se,k) ? "Séance en cours" : "Dernière séance (pas en cours)") + " : " + heure(se.debut);
    lab.append(cb, txt("span",null,c + (se.sansSeance ? " (sans séance)" : k>=0 && enCours(se,k) ? " (en séance)" : "")));
    return lab; }));
}
/* Une séance par cours ET par classe : `derniere` = la plus récente de sa classe (serveur depuis le
   06/11/2026) ; un ancien serveur ne l'envoie pas, et seule la toute première de la liste compte. */
const derniere = (s,i) => s.derniere !== undefined ? !!s.derniere : i===0 && !s.fin;
const enCours = (s,i) => !!s.debut && derniere(s,i) && s.active!==false;
function chargeSeances(){
  if(!SUIVI){ remplitSeances(demoSeances()); return; }
  google.script.run.withSuccessHandler(remplitSeances).withFailureHandler(erreur).seances($("cours").value);
}
const erreur = err => {let note=$("erreur-tableau");if(!note){note=txt("p");note.id="erreur-tableau";note.setAttribute("role","alert");document.querySelector("header").after(note);}note.textContent="Échec de l’action : "+(err.message||String(err));};

/* Les blocs ouverts à la classe (plafonnerSeance dans Code.gs) : une pastille par bloc, sous les
   commandes de séance. Un clic sur la pastille N ouvre les blocs 1 à N ; les suivants portent un
   cadenas sur les postes, sans rechargement. Passer à un autre moment de la séquence rouvre tout. */
const MESSAGES_PLAFOND = ["On attend la correction ensemble.", "On reprend en séquence collective."];
/* Le plafond que les postes reçoivent vraiment (Code.gs, plafond_) : ton blocage s'il y en a un, sinon l'atelier du
   cours collectif en cours. Vincent, 03/12/2026, en classe : « les blocs s'ouvrent tout le temps » — le tableau
   affichait « Tous les blocs sont ouverts » dès que le collectif changeait de moment (piloter() lève le blocage à la
   main), alors que les fiches restaient plafonnées par l'atelier. */
function blocAtelier(){
  const e = !SEQ.apercu && SEQ.etat ? SEQ.etat.eleve : null;
  return e && e.type === "atelier" && Array.isArray(e.blocs) ? Number(e.blocs[1]) || 0 : 0;
}
let clePlafond = "";
function dessinePlafond(){
  let z = $("plafond-seance");
  if(!z){
    z = txt("div"); z.id = "plafond-seance"; z.style.cssText = "display:flex;gap:6px;flex-wrap:wrap;align-items:center;width:100%;padding:4px 0";
    const titre = txt("strong",null,"Blocs ouverts :"), rang = txt("span"); rang.id = "plafond-blocs"; rang.style.cssText = "display:flex;gap:4px;flex-wrap:wrap";
    const msg = document.createElement("input"); msg.id = "plafond-message"; msg.type = "text"; msg.maxLength = 200; msg.style.cssText = "flex:1;min-width:14rem;font:inherit;padding:6px 10px";
    msg.setAttribute("aria-label","Mon message aux élèves"); msg.placeholder = "Mon message aux élèves";
    const dl = document.createElement("select"); dl.id = "plafond-choix"; dl.setAttribute("aria-label","Message affiché sous le cadenas");
    [...MESSAGES_PLAFOND, "Autre message…"].forEach((m,k)=>{ const o = txt("option",null,m); o.value = k<MESSAGES_PLAFOND.length ? m : ""; dl.append(o); });
    dl.addEventListener("change",()=>{ msg.hidden = !!dl.value; if(dl.value) msg.value = dl.value; else { msg.value = ""; msg.focus(); } });
    const tout = txt("button","btn vide","Tout ouvrir"); tout.type = "button"; tout.id = "plafond-tout";
    const etat = txt("span","astuce"); etat.id = "plafond-etat"; etat.style.width = "100%";
    z.ouvre = n => { const s = choisie(); z.querySelectorAll("button").forEach(b=>b.disabled = true);
      serveur("plafonnerSeance", $("cours").value, s.debut, n, msg.value).then(l=>{ clePlafond = ""; remplitSeances(l, s.debut); })
        .catch(e=>{ clePlafond = ""; dessinePlafond(); erreur(e); }); };
    tout.addEventListener("click",()=>z.ouvre(0));
    z.append(titre, rang, tout, dl, msg, etat); ($("bande") || document.querySelector("header .reglages")).after(z);
  }
  const i = Number($("seance").value), s = SEANCES[i] || {}, cours = $("cours").value;
  z.hidden = !SUIVI || !enCours(s,i);
  if(z.hidden) return;
  /* L'avancement du cours (s.avancement, Code.gs) : le plus loin qu'un atelier a ouvert, ou le bloc 1 d'une séance neuve
     d'un cours à déroulé (Vincent, 07/12/2026 : « tous les blocs sont ouverts au début »). */
  const atelier = s.plafond ? 0 : blocAtelier(), avancement = s.plafond || atelier ? 0 : Number(s.avancement) || 0;
  const plafond = s.plafond || atelier || avancement;
  const n = NB_BLOCS[cours] || 1, cle = [cours, s.debut, s.plafond||0, atelier, avancement, s.messagePlafond||"", n].join("|");
  if(cle === clePlafond) return;          // ne pas défaire ce que le professeur est en train de choisir
  clePlafond = cle;
  const dernier = plafond && plafond<n ? plafond : n;
  z.classList.toggle("limite",dernier<n);
  $("plafond-blocs").replaceChildren(...Array.from({length:n},(_,k)=>{
    const ouvert = k<dernier, b = txt("button","btn "+(ouvert ? "plein" : "vide"),(ouvert ? "" : "🔒 ")+(k+1)); b.type = "button"; b.dataset.bloc = k+1;
    b.style.cssText = "min-width:2.6rem;padding:4px 8px"; b.title = "Ouvrir les blocs 1 à "+(k+1)+(k+1<n ? ", fermer les suivants" : "");
    b.setAttribute("aria-label", b.title); b.setAttribute("aria-pressed", String(ouvert));
    b.addEventListener("click",()=>z.ouvre(k+1<n ? k+1 : 0)); return b; }));
  $("plafond-message").value = s.messagePlafond || MESSAGES_PLAFOND[0];
  $("plafond-choix").value = MESSAGES_PLAFOND.includes($("plafond-message").value) ? $("plafond-message").value : "";
  $("plafond-message").hidden = !!$("plafond-choix").value;
  $("plafond-tout").hidden = dernier===n || !!atelier; $("plafond-tout").disabled = false;   // pendant un atelier, seul un numéro plus loin ouvre davantage
  $("plafond-etat").textContent = atelier && dernier<n ? "🔒 Le déroulé ouvre les blocs 1 à "+dernier+" ; les suivants portent un cadenas sur les postes. Un numéro plus loin les ouvre à la main, jusqu’à la prochaine étape."
    : avancement && dernier<n ? "🔒 Blocs 1 à "+dernier+" ouverts : le déroulé ouvre la suite, étape après étape. « Tout ouvrir » ou un numéro plus loin les ouvre à la main."
    : dernier<n ? "🔒 Blocs 1 à "+dernier+" ouverts ; les suivants portent un cadenas sur les postes."
    : "Tous les blocs sont ouverts. Clique sur un numéro pour fermer les blocs suivants (l’atelier d’une séquence le fait aussi).";
}
/* Les cloches en attente se voient partout : titre de l'onglet (le tableau peut être derrière une autre fenêtre)
   et bandeau de la projection. Un nombre seulement, jamais de nom : la projection est vue par toute la classe. */
const TITRE_PAGE = document.title;
function signaleCloches(n){
  document.title = (n ? "🔔 " + n + " · " : "") + TITRE_PAGE;
  const c = $("seq-cloches"); if(!c) return;
  c.hidden = !n; c.textContent = "🔔 " + n;
  c.title = n + (n > 1 ? " élèves attendent" : " élève attend") + " de l’aide";
}
function dessine(d){
  if(verifieMain(d)) return;
  dernieresDonnees = d;
  actualiseAtelier();
  dessineChatSeance(d);
  signaleCloches((d.eleves||[]).filter(e=>e.aide).length);
  if($("ramener-classe"))$("ramener-classe").hidden=true;
  if(!$("filtre-aide")){
    const label=txt("label","filtre-aide"),filtre=document.createElement("input");filtre.type="checkbox";filtre.id="filtre-aide";filtre.checked=filtreEleves==="aide";
    label.append(filtre,txt("span",null,"Besoin d’aide seulement"));
    filtre.addEventListener("change",()=>{if((filtreEleves==="aide")!==filtre.checked)filtreCompteur("aide");});
    $("filtres-eleves").append(label);
  }

  /* Cours déclaratif (des cases, pas de preuves : d.declaratif) : les deux colonnes d'erreurs deviennent les cases
     cochées et les lettres « Moi » ; la barre montre les étapes terminées et la place de l'élève. */
  const decl = !!d.declaratif, totalCases = decl ? Object.values(d.cases||{}).reduce((a,b)=>a+b,0) : 0;
  const tetes = $("lignes").closest("table").querySelectorAll("thead th");
  if(tetes.length>=6){ tetes[4].textContent = decl ? "Cases cochées" : "Erreurs ici"; tetes[5].textContent = decl ? "Moi" : "Erreurs"; }
  // Pour tous les cours : la classe de la séance choisie revient à l'étape N (ceux qui l'ont dépassée la refont).
  if(!$("ramener-classe")){const b=txt("button","btn vide","Ramener la classe à une étape…");b.type='button';b.id='ramener-classe';b.addEventListener('click',()=>{const s=choisie(),cours=$("cours").value;choisirEtape("Toute la classe "+s.classe,NB_BLOCS[cours]||1,null).then(bloc=>{if(!bloc)return;b.disabled=true;google.script.run.withSuccessHandler(r=>{b.disabled=false;$("maj").textContent=r.repris+' élève(s) ramené(s) à l’étape '+bloc+'. Ils rechargent leur fiche.';charge();}).withFailureHandler(err=>{b.disabled=false;erreur(err);}).noter(cours,{type:'prof-ramener',debut:s.debut,bloc});});});$("gestion-actions").append(b);}
  $("ramener-classe").hidden=!(SUIVI&&d.reprisesParSuivi&&d.peutReprendre);
  dessinePlafond();
  $("gestion-attente").hidden=!SUIVI||!!d.reprisesParSuivi;
  const n = NB_BLOCS[$("cours").value] || Math.max(1, ...d.eleves.map(e=>e.atteint+1));
  const el = d.eleves.slice().sort((a,b)=>
    (!!b.aide - !!a.aide) || (a.aide && b.aide ? a.aide.depuis - b.aide.depuis : 0) ||
    (a.fini - b.fini) || (a.atteint - b.atteint) || (b.erreursIci - a.erreursIci));

  const median = el.length ? el.map(e=>e.atteint).sort((a,b)=>a-b)[Math.floor(el.length/2)] : 0;
  const compte = cle => el.filter(e=>FILTRES[cle].garde(e,d)).length;
  // Un compteur se clique : la liste ne montre plus que ces élèves ; un second clic remet tout.
  // « Coincés sans sonner » n'apparaît qu'avec un serveur qui envoie depuisBloc.
  const cles = ["aide","bute"].concat(el.some(e=>e.depuisBloc) ? ["silencieux"] : [], ["inactif","fini"]);
  // La liste de classe du tirage au sort, pour les classes affichées : sans elle (pas encore lue, classe sans élève classé), pas de compteur.
  const devant = d._classes || [choisie().classe], liste = ((typeof CL !== "undefined" && CL && CL.eleves) || []).filter(e=>devant.includes(e.classe));
  // Aujourd'hui seulement (14/12, 1C : « il met 0 et j'ai un absent ») : une séance reprise court sur plusieurs jours,
  // et l'absent du jour avait agi lors d'un cours précédent de la même séance.
  const manquants = pasConnectes(liste, actifsDuJour(el, d.maintenant), devant);
  if(filtreEleves==="absents" && !liste.length) filtreEleves = null;
  const tuileAbsents = txt("button","chiffre"+(manquants.length ? " alerte" : "")); tuileAbsents.type = "button"; tuileAbsents.id = "pas-connectes";
  tuileAbsents.setAttribute("aria-pressed", String(filtreEleves==="absents"));
  tuileAbsents.title = filtreEleves==="absents" ? "Revoir toute la classe" : "Voir les noms : élèves de la liste de classe sans aucune action sur la fiche aujourd’hui (pas forcément absents)";
  tuileAbsents.append(txt("b",null,manquants.length), txt("span",null,TITRE_PAS_CONNECTES));
  tuileAbsents.addEventListener("click",()=>filtreCompteur("absents"));
  $("chiffres").replaceChildren(txt("div","chiffre"), ...(liste.length ? [tuileAbsents] : []), ...cles.map(cle=>{
    const v = compte(cle), x = txt("button","chiffre"+(v && cle!=="fini" ? " alerte" : ""));
    if(v) x.dataset.etat = cle;
    x.type = "button"; x.setAttribute("aria-pressed", String(filtreEleves===cle));
    x.title = filtreEleves===cle ? "Revoir toute la classe" : "Ne montrer que ces élèves";
    x.append(txt("b",null,v), txt("span",null,FILTRES[cle].titre));
    x.addEventListener("click",()=>filtreCompteur(cle)); return x;
  }), txt("div","chiffre"));
  const [eff, med] = [$("chiffres").firstChild, $("chiffres").lastChild];
  eff.append(txt("b",null,el.length), txt("span",null,"Élèves")); med.append(txt("b",null,median+" / "+n), txt("span",null,"Bloc médian validé"));

  const tb = $("lignes"); tb.replaceChildren();
  if(!el.length && filtreEleves!=="absents"){ const tr=txt("tr"); const td=txt("td","vide","Personne n'a encore ouvert la fiche sur cette période."); td.colSpan=8; tr.append(td); tb.append(tr); }
  const vus = filtreEleves==="absents" ? [] : filtreEleves ? el.filter(e=>FILTRES[filtreEleves].garde(e,d)) : el;
  if(filtreEleves==="absents"){
    if(!manquants.length){ const tr=txt("tr"); const td=txt("td","vide","Toute la liste de classe est connectée. Clique à nouveau sur le compteur pour revoir la classe."); td.colSpan=8; tr.append(td); tb.append(tr); }
    manquants.forEach(e=>{ const tr=txt("tr"); tr.dataset.email=e.email; const n1=txt("td","nom",nom(e.email)); n1.title=e.email;
      if(d._classes) n1.append(txt("span","qui"," · "+e.classe));
      const td=txt("td","vide","Pas connecté : aucune action sur la fiche aujourd’hui"); td.colSpan=7; tr.append(n1,td); tb.append(tr); });
  }
  else if(el.length && !vus.length){ const tr=txt("tr"); const td=txt("td","vide","Personne dans « "+FILTRES[filtreEleves].titre+" ». Clique à nouveau sur le compteur pour revoir toute la classe."); td.colSpan=8; tr.append(td); tb.append(tr); }
  vus.forEach(e=>{
    const tr = txt("tr", e.aide ? "aide" : e.fini ? "fini" : ""); tr.dataset.email = e.email;
    const td = (cls,t) => { const c=txt("td",cls,t); tr.append(c); return c; };
    const n1 = td("nom", nom(e.email)); n1.title = e.email;
    if(d._classes){ const c = txt("span","qui"," · "+e.classe); c.style.cssText = "color:var(--doux);font-weight:400"; n1.append(c); }
    if(SUIVI&&(e._d||d).reprisesParSuivi&&(e._d||d).peutReprendre){const cours=$("cours").value,seance=e._seance||choisie();const r=txt("button","btn vide","Recommencer");r.type="button";r.setAttribute("aria-label","Faire recommencer "+nom(e.email));r.addEventListener("click",()=>{choisirEtape(nom(e.email),NB_BLOCS[cours]||n,e.atteint).then(bloc=>{if(!bloc)return;r.disabled=true;google.script.run.withSuccessHandler(()=>{charge();}).withFailureHandler(err=>{r.disabled=false;erreur(err);}).noter(cours,{type:'prof-reprise',email:e.email,debut:seance.debut,bloc:bloc});});});n1.append(r);}
    const bv = boutonValider(e, d, NB_BLOCS[$("cours").value]||n); if(bv) n1.append(bv);
    n1.append(caseRecompense(e));
    if(SUIVI && e.atelierCode != null) n1.append(boutonAtelierCode(e));
    const bi = boutonIntervention(e, d); if(bi) n1.append(bi);
    const h = td("hum", e.humeur ? e.humeur.split(" ")[0] : ""); if(e.humeur) h.title = e.humeur;
    const b = txt("div","barre");
    for(let i=0;i<n;i++){ const s=txt("span");
      if(e.etapes){ s.className = e.etapes[i] ? "fait" : (i===e.position-1 ? "ici" : ""); s.title = "Étape "+(i+1)+" : "+((e.parts||[])[i]||0)+" / "+((d.cases||{})[i+1]||0)+" cases"+(i===e.position-1 ? " — sa place" : ""); }
      else s.className = i<e.atteint ? "fait" : (i===e.atteint && !e.fini ? "ici" : "");
      if((e.parProf||[]).includes(i+1)){ s.classList.add("prof"); s.title = (s.title ? s.title+" — " : "Étape "+(i+1)+" : ")+"validée par le professeur"; }
      b.append(s); }
    td().append(b);
    const nb = td("num"); nb.append(e.fini ? txt("span",null,"fini") : lienBloc(blocDe(Object.assign({},e,{aide:null})), blocDe(Object.assign({},e,{aide:null}))+" / "+n));
    if(decl){ td("num", (e.cochees||0)+" / "+totalCases); td("num", Array.from({length:d.criteres||0},(_,k)=>(e.moi||{})[k+1]||"—").join(" · ")); }
    else { td("num", e.fini ? "" : e.erreursIci || ""); td("num", e.erreurs || ""); }
    const etat = td();
    // Cours à preuves avec une auto-évaluation de fin (« criteres » au catalogue) : les lettres « Moi », une par question.
    if(!decl && d.criteres && e.moi && Object.keys(e.moi).length){ const m = txt("span","pastille silence","Moi : "+Array.from({length:d.criteres},(_,k)=>e.moi[k+1]||"—").join(" · ")); m.title = "Auto-évaluation de fin de cours : une lettre par question, choisie par l’élève. Non cotée."; etat.append(m, " "); }
    if(e.aide){
      etat.append(txt("span","pastille aide"+(e.aide.motif==="accord" ? " accord" : ""),"🔔 "+(MOTIFS_CLOCHE[e.aide.motif]||"aide")+" · bloc "+e.aide.bloc+" · "+ilya(d.maintenant-e.aide.depuis).replace("il y a ","")));
      if(SUIVI && (e._d||d).peutCloreAide){
        const cours=$("cours").value,seance=e._seance||choisie(),depuis=e.aide.depuis;
        // Motif « accord » (Rat de ville, case de l'accord) : le même geste vaut accord, la case de l'élève se coche seule.
        const acc=e.aide.motif==="accord", mot=acc?"Accord donné":"Aide traitée";
        const b=txt("button","btn vide",acc?"✓ Donner l’accord":mot);b.type="button";
        b.setAttribute("aria-label",(acc?"Donner l’accord de remise à ":"Aide traitée pour ")+nom(e.email));
        if(acc)b.title="J’ai regardé son document : il peut rendre. Sa case « accord » se coche toute seule.";
        b.addEventListener("click",()=>{
          if(b.disabled)return;b.disabled=true;b.textContent="Enregistrement…";
          google.script.run.withSuccessHandler(r=>{
            if(!r?.traitee){b.disabled=false;b.textContent="Réessayer";return;}
            b.textContent="✓ "+mot;charge();
          }).withFailureHandler(err=>{b.disabled=false;b.textContent="Réessayer : "+mot.toLowerCase();erreur(err);}).cloreAide(cours,e.email,seance.debut,depuis);
        });
        etat.append(b);
      }
      /* Écrire au professeur passe par la cloche : le mot de l'élève se lit ici, dans la file, et la réponse part
         d'une petite fenêtre (le tableau se redessine sans cesse : un champ dans la ligne perdrait ce qu'on y tape). */
      if(e.aide.mot) etat.append(txt("span","mot-eleve","« "+e.aide.mot+" »"));
      if(e.aide.reponse) etat.append(txt("span","mot-prof","↳ "+e.aide.reponse));
      if(SUIVI && (e._d||d).peutCloreAide && e.aide.motif!=="accord" && typeof google.script.run.repondreAide==="function"){
        const cours=$("cours").value, r=txt("button","btn vide",e.aide.reponse?"Répondre encore":"Répondre");r.type="button";
        r.setAttribute("aria-label","Répondre par écrit à "+nom(e.email));
        r.title="Une ligne, que cet élève seul lit sous sa cloche. La cloche reste allumée.";
        r.addEventListener("click",()=>{
          const t=(prompt("Réponse à "+nom(e.email)+" (une ligne, 200 caractères au plus) :"+(e.aide.mot?"\n\nSon mot : « "+e.aide.mot+" »":""),"")||"").trim();
          if(!t)return;
          r.disabled=true;
          google.script.run.withSuccessHandler(()=>charge()).withFailureHandler(err=>{r.disabled=false;erreur(err);}).repondreAide(cours,e.email,e.aide.bloc,t.slice(0,200));
        });
        etat.append(r);
      }
    }
    else if(e.fini) etat.append(txt("span","pastille fini","✓ fini"));
    else if(e.erreursIci>=3) etat.append(txt("span","pastille bute","bute"));
    else if(estSilencieux(e,d)) etat.append(txt("span","pastille silence","⏳ "+ilya(d.maintenant-e.depuisBloc).replace("il y a ","")+" sur ce bloc, sans sonner"));
    // « Je demande de l'aide » (21/12/2026) : la demande, qui aide, et chaque indice écrit, pour que le professeur les voie passer.
    (((e._d||d).entraide||{}).demandes||[]).filter(x=>x.email===e.email).forEach(x=>{
      etat.append(txt("span","pastille silence","🙋 demande à "+(x.classe ? "la classe" : "son groupe")+" · bloc "+x.b+(x.aidant ? " · "+x.aidant+(x.debout ? " aide sur place 🚶" : " aide") : "")+((e._d||d).entraide.pause ? " · en pause" : "")));
      if(x.m) etat.append(txt("span","mot-eleve","« "+x.m+" »"));
      x.indices.forEach(i=>etat.append(txt("span","mot-eleve","💡 "+i.n+" : « "+i.x+" »")));
    });
    const der = td("num", derniereAction(e.derniere, !!choisie().fin || e.fini, d.maintenant));
    der.title=e.derniere?new Date(e.derniere).toLocaleString("fr-BE"):"Aucune action";
    if(!e.fini && d.maintenant - e.derniere > INACTIF) der.classList.add("inactif");
    tb.append(tr);
  });

  syntheses(d, el, n);
  ouEstLaClasse(d, el, n);
  if($("titre-classe")){ const s = choisie(); $("titre-classe").textContent = d._classes ? d._classes.join(" + ") + " · " : s.classe ? s.classe + " · " : ""; }   // page en cache
  etatTerminer();
  $("maj").textContent = "Mis à jour à " + new Date(d.maintenant).toLocaleTimeString("fr-BE",{hour:"2-digit",minute:"2-digit",second:"2-digit"}) + mesure(d);
}

/* Mesure (proposition 9 de l'audit) : aller-retour vu du navigateur, et ce qu'en dit le serveur (durée, lignes
   du Journal relues). Si le serveur reste sous la seconde en fin de séquence, le résumé incrémental est inutile. */
const secondes = ms => (ms/1000).toLocaleString("fr-BE",{minimumFractionDigits:1,maximumFractionDigits:1}) + " s";
function mesure(d){
  if(!d._allerRetour) return "";
  const m = d.mesure;
  return " · " + secondes(d._allerRetour) + (m ? " (serveur " + secondes(m.ms) + ", " + m.lignes.toLocaleString("fr-BE") + " lignes lues)" : "");
}
const resume = (id, texte) => { if($(id)) $(id).textContent = "— " + texte; };

/* Où est la classe : élèves sur chaque bloc maintenant, et la part de ceux qui coincent. Et le bandeau
   « N élèves coincés au bloc B — corriger ensemble » dès SEUIL_COMMUN élèves coincés au même bloc. */
const SEUIL_COMMUN = 4;
let bandeauMasque = null;   // {cle, n} : « Pas maintenant » cache le bandeau jusqu'à ce que le nombre augmente
/* Le motif de la cloche (bouton choisi par l'élève). « accord » = il a fini et attend l'accord avant de rendre : il n'est pas coincé. */
const MOTIFS_CLOCHE = {consigne:"consigne", ecran:"écran", accord:"accord"};
const enPanne = e => !!e.aide && e.aide.motif!=="accord";
const estCoince = (e,d) => !e.fini && (enPanne(e) || e.erreursIci>=3 || estSilencieux(e,d));
const blocDe = e => e.aide ? Number(e.aide.bloc) : e.position || e.atteint+1;   // position : la place d'un élève en cours déclaratif
/* « Où est la classe » nomme les élèves : le prénom suffit, deux élèves du même prénom reçoivent l'initiale du nom. */
function prenoms(el){
  const mots = e => nom(e.email).split(" "), vus = {};
  el.forEach(e=>{ const k = mots(e)[0]; vus[k] = (vus[k]||0)+1; });
  return e => { const m = mots(e); return vus[m[0]]>1 && m[1] ? m[0]+" "+m[1][0]+"." : m[0]; };
}
/* Un élève sur son bloc : les couleurs et les signes de la liste (cloche, bute, sans sonner, fini) ; en pointillé, l'inactif. */
function puceEleve(e, d, prenom){
  const accord = !!e.aide && e.aide.motif==="accord", dort = estInactif(e,d) && !e.aide;
  const [cls, signe, quoi] = e.fini ? ["fini","","a fini"] : accord ? ["aide accord","🔔 ","attend ton accord"] : e.aide ? ["aide","🔔 ","attend de l’aide"]
    : e.erreursIci>=3 ? ["bute","",e.erreursIci+" erreurs sur ce bloc"] : estSilencieux(e,d) ? ["silence","⏳ ","longtemps sur ce bloc, sans sonner"] : ["","",""];
  const b = txt("button","pastille puce"+(cls ? " "+cls : "")+(dort ? " dort" : ""), signe+prenom(e)); b.type = "button";
  b.title = [nom(e.email), quoi, dort ? "aucune action "+ilya(d.maintenant-e.derniere) : ""].filter(Boolean).join(" — ")+" · clic : sa ligne";
  b.addEventListener("click",()=>montreEleve(e.email));
  return b;
}
function montreEleve(email){
  if(filtreEleves) filtreCompteur(filtreEleves);   // toute la classe : sous un filtre, sa ligne peut manquer
  const tr = [...$("lignes").rows].find(r=>r.dataset.email===email); if(!tr) return;
  tr.scrollIntoView({block:"center"}); tr.classList.add("vise"); setTimeout(()=>tr.classList.remove("vise"), 2500);
}
function ouEstLaClasse(d, el, n){
  const pli = $("pli-classe"); if(pli) pli.hidden = !d;
  let ban = $("bandeau-commun");
  if(!ban){ ban = txt("div","bandeau-commun"); ban.id = "bandeau-commun"; ban.setAttribute("role","status"); $("chiffres").after(ban); }
  ban.hidden = true;
  if(!d) return;
  const ici = Array(n+1).fill(0), coinces = Array(n+1).fill(0), detail = Array.from({length:n+1},()=>({aide:0,bute:0,silence:0}));
  el.forEach(e=>{
    if(e.fini) return;
    const b = Math.min(n, Math.max(1, blocDe(e))); ici[b]++;
    if(!estCoince(e,d)) return;
    coinces[b]++; detail[b][enPanne(e) ? "aide" : e.erreursIci>=3 ? "bute" : "silence"]++;
  });
  const finis = el.filter(e=>e.fini).length;
  const z = $("ou-classe");
  if(z){
    z.replaceChildren();
    // Ceux dont un indice a permis à un camarade de trouver : nommés ici, sur la vue que le professeur projette.
    const merci = {}; new Set([d].concat(el.map(e=>e._d||d))).forEach(x=>Object.entries((x.entraide||{}).merci||{}).forEach(([p,k])=>{ merci[p] = (merci[p]||0)+k; }));
    if(Object.keys(merci).length) z.append(txt("p","merci-entraide","🤝 Ont aidé un camarade à trouver : "+Object.keys(merci).sort((a,b)=>a.localeCompare(b,"fr")).join(", ")));
    const prenom = prenoms(el), rang = e => estCoince(e,d) ? 0 : estInactif(e,d) ? 2 : 1;
    const ligne = (tete, qui) => {
      const r = txt("div","bl ou"), w = txt("div","qui");
      qui.slice().sort((a,b)=>rang(a)-rang(b)).forEach(e=>w.append(puceEleve(e, d, prenom)));
      r.append(tete, w, txt("span","num",qui.length || "")); z.append(r);
    };
    for(let b=1;b<=n;b++) ligne(lienBloc(b, "Bloc "+b), el.filter(e=>!e.fini && Math.min(n, Math.max(1, blocDe(e)))===b));
    ligne(txt("span",null,"Fini"), el.filter(e=>e.fini));
  }
  let haut = 0; for(let b=1;b<=n;b++) if(ici[b] > ici[haut]) haut = b;   // ici[0] vaut toujours 0
  resume("resume-classe", haut ? "le plus d’élèves : bloc "+haut+" ("+ici[haut]+(coinces[haut] ? ", dont "+coinces[haut]+" coincé"+(coinces[haut]>1?"s":"") : "")+")" : (finis ? "tout le monde a fini" : "personne n’a commencé"));
  // Le bandeau : le bloc où le plus d'élèves coincent, à partir de SEUIL_COMMUN.
  let pire = 0; for(let b=1;b<=n;b++) if(coinces[b] > (coinces[pire]||0)) pire = b;
  if(!pire || coinces[pire] < SEUIL_COMMUN) return;
  const cle = $("cours").value+":"+pire;
  if(bandeauMasque && bandeauMasque.cle===cle && coinces[pire] <= bandeauMasque.n) return;
  const x = detail[pire], parts = [[x.aide,"cloche"],[x.bute,"bute","butent"],[x.silence,"sans sonner","sans sonner"]]
    .filter(([v])=>v).map(([v,un,plus])=>v+" "+(v>1 ? (plus || un+"s") : un));
  const proj = lienBloc(pire, "Corriger ensemble : projeter le bloc "+pire); proj.classList.add("btn");
  const plusTard = txt("button","btn vide","Pas maintenant"); plusTard.type = "button";
  plusTard.addEventListener("click",()=>{ bandeauMasque = {cle, n:coinces[pire]}; ban.hidden = true; });
  const t = txt("span"); t.append("🧩 ", txt("b",null,coinces[pire]+" élèves coincés au bloc "+pire), " ("+parts.join(", ")+")");
  ban.replaceChildren(t, txt("span","espace"), proj, plusTard); ban.hidden = false;
}

/* Les sections repliées : le navigateur retient ce qui est ouvert (confort, rien d'autre). */
function plis(){
  let ouverts = {}; try { ouverts = JSON.parse(localStorage.getItem("tableau-plis") || "{}"); } catch(e) {}
  document.querySelectorAll("details.replie").forEach(p=>{
    if(ouverts[p.id] !== undefined) p.open = !!ouverts[p.id];
    p.addEventListener("toggle",()=>{ ouverts[p.id] = p.open; try { localStorage.setItem("tableau-plis", JSON.stringify(ouverts)); } catch(e) {} });
  });
  // « ⚙ Plus » se ferme d'un clic ailleurs ou avec Esc.
  const plus = $("plus");
  if(plus){
    document.addEventListener("click", e=>{ if(plus.open && !plus.contains(e.target)) plus.open = false; });
    document.addEventListener("keydown", e=>{ if(e.key==="Escape" && plus.open) plus.open = false; });
  }
}
plis();

/* Les trois encadrés communs à tous les cours : où le groupe bute, son humeur, ses avis.
   Cours déclaratif (formatif) : « où ça bute » compte les élèves qui ont sonné la cloche à chaque étape. */
/* ids (formatif) : la jauge k lit parBloc[ids[k]] et s'affiche « Étape k+1 » ; sinon blocs 1 à n. */
function syntheses(d, el, n, ids){
  $("blocs-titre").textContent = d.declaratif ? "Où le groupe bute — cloches par étape" : "Où le groupe bute — erreurs par bloc";
  $("blocs-astuce").textContent = d.declaratif
    ? "Nombre d’élèves qui ont sonné la cloche 🔔 à chaque étape sur la période choisie. Clic sur « Étape N » : la fiche s’ouvre à cette étape, en aperçu."
    : "Clic sur « Bloc N » (ici ou dans la colonne Bloc) : la fiche s’ouvre à ce bloc, en aperçu, pour la projeter. Rien n’y est enregistré. Chaque élève a sa variante de la question : survoler la jauge donne les erreurs par variante.";
  const zb = $("blocs"); zb.replaceChildren();
  const max = Math.max(1, ...Object.values(d.parBloc));
  for(let k=1;k<=n;k++){
    const i = ids ? ids[k-1] : k, v = d.parBloc[i] || 0;
    const r = txt("div","bl"); const j = txt("div","jauge"); j.style.width = (v/max*100)+"%"; if(!v) j.style.opacity=".15";
    const w = txt("div"); w.append(j);
    r.append(lienBloc(i, (d.declaratif ? "Étape " : "Bloc ")+k), w, txt("span","num",v)); zb.append(r);
    /* Cours à variantes : le détail au survol. Une variante qui fait bien plus d'erreurs que les autres est mal écrite. */
    const dv = d.variantes && d.variantes[i];
    if(dv){ r.classList.add("detail"); w.title = r.lastChild.title = dv.map(x=>"Variante "+x.v+" : "+x.erreurs+" erreur"+(x.erreurs>1?"s":"")+", "+x.eleves+" élève"+(x.eleves>1?"s":"")).join(" · "); }
  }
  const zh = $("humeurs"); zh.replaceChildren();
  const parHumeur = HUMEURS.map(([m])=>el.filter(e=>e.humeur.split(" ")[0]===m).length);
  const maxH = Math.max(1, ...parHumeur);
  HUMEURS.forEach(([m,t],i)=>{
    const r = txt("div","hm"); const j = txt("div","jauge"); j.style.width = (parHumeur[i]/maxH*100)+"%"; if(!parHumeur[i]) j.style.opacity=".15";
    const w = txt("div"); w.append(j);
    r.append(txt("span","emoji",m), txt("span",null,t), w, txt("span","num",parHumeur[i])); zh.append(r);
  });
  const sans = el.filter(e=>!e.humeur).length;
  if(sans) zh.append(txt("p","astuce",sans+" élève"+(sans>1?"s n'ont":" n'a")+" pas encore choisi."));
  resume("resume-humeur", HUMEURS.map(([m],i)=>parHumeur[i] ? m+" "+parHumeur[i] : "").filter(Boolean).join(" · ") || "pas encore de réponse");
  const principales = parBloc => Array.from({length:n},(_,k)=>[k+1, parBloc[ids ? ids[k] : k+1] || 0]).filter(x=>x[1]).sort((a,b)=>b[1]-a[1]).slice(0,2);
  const pires = principales(d.parBloc);
  resume("resume-blocs", pires.length ? (d.declaratif ? "le plus de cloches : " : "le plus d’erreurs : ") + pires.map(([k,v])=>(d.declaratif ? "étape " : "bloc ")+k+" ("+v+")").join(", ") : (d.declaratif ? "aucune cloche" : "aucune erreur") + " pour l’instant");

  const bilan = $("bilan"), seance = choisie();
  if(bilan){
    bilan.hidden = !seance.debut || enCours(seance, Number($("seance").value));
    if(!bilan.hidden){
      const groupe = d._classes ? el.filter(e=>e.classe===seance.classe) : el;
      const difficultes = d._blocsSeance ? principales(d._blocsSeance) : pires;
      const finis = groupe.filter(e=>e.fini).length;
      bilan.replaceChildren(txt("strong",null,"Bilan de séance · "+seance.classe),
        txt("p",null,groupe.length ? finis+" sur "+groupe.length+" ont terminé · "+(groupe.length-finis)+" à suivre" : "Aucune activité enregistrée."));
      if(difficultes.length){
        const ligne = txt("p",null,d.declaratif ? "À revoir selon les appels à l’aide — " : "À revoir selon les erreurs — ");
        difficultes.forEach(([k,v],i)=>{
          if(i) ligne.append(" · ");
          ligne.append(lienBloc(ids ? ids[k-1] : k,(d.declaratif ? "Étape " : "Bloc ")+k+" ("+v+")"));
        });
        bilan.append(ligne);
      }
    }
  }
  const za = $("avis"); za.replaceChildren();
  // Une colonne par smiley : qui l'a choisi, et sa phrase. Les réponses d'avant le 22/12/2026 (trois questions) à part.
  const smiley = e => (AVIS.find(([m,t])=>e.avis && e.avis.plu===m+" "+t) || [])[0];
  const colonne = (titre, rep, phrase)=>{
    const col = txt("div"); col.append(txt("h3",null,titre));
    if(!rep.length) col.append(txt("p","vide","Personne."));
    else { const ul = txt("ul"); rep.forEach(e=>{ const p = phrase(e), li = txt("li",null,p ? p+" " : ""); li.append(txt("span","qui",(p ? "— " : "")+nom(e.email))); ul.append(li); }); col.append(ul); }
    za.append(col);
  };
  const ontRepondu = el.filter(e=>e.avis && Object.values(e.avis).some(Boolean));
  const parSmiley = AVIS.map(([m])=>ontRepondu.filter(e=>smiley(e)===m));
  const autres = ontRepondu.filter(e=>!smiley(e));
  if(!ontRepondu.length) za.append(txt("p","vide","Pas encore de réponse."));
  else {
    if(autres.length<ontRepondu.length) AVIS.forEach(([m,t],i)=>colonne(m+" "+t+" · "+parSmiley[i].length, parSmiley[i], e=>e.avis.progres));
    if(autres.length) colonne("Sans smiley", autres, e=>["plu","progres","gene"].map(k=>e.avis[k]).filter(Boolean).join(" · "));
  }
  const nAvis = ontRepondu.length;
  resume("resume-avis", nAvis ? nAvis+(nAvis>1?" élèves ont répondu":" élève a répondu")+AVIS.map(([m],i)=>parSmiley[i].length ? " · "+m+" "+parSmiley[i].length : "").join("") : "pas encore d’avis");
  phrasesLibres(el);
}
/* « Explique avec tes mots » : les phrases libres des blocs à trous, non jugées par la fiche, pour la
   correction ensemble. Sans les noms tant que la case n'est pas cochée : le panneau peut être projeté.
   Le panneau est créé ici (pas dans tableau.html) et reste caché tant qu'aucune phrase n'est arrivée. */
let phrasesAvecNoms = false;
function phrasesLibres(el){
  // Les cotes sont privées, même sur un poste qui projette le tableau.
  let bilan=$("cotes-formatives");
  const coteDe=e=>Object.values(e.phrases || {}).find(t=>/^Formative [0-5]\/5 · /.test(t));
  if(el.some(coteDe)){
    if($("panneau-phrases")) $("panneau-phrases").hidden=true;
    if(!bilan){
      bilan=txt("details","panneau");
      bilan.id="cotes-formatives";
      bilan.append(txt("summary",null,"Évaluation formative sur 5 · ouvrir hors projection"),txt("ul"));
      $("avis").closest(".panneau").before(bilan);
    }
    bilan.hidden=false;
    const liste=bilan.querySelector("ul");
    liste.replaceChildren();
    el.forEach(e=>{
      const resultat=coteDe(e);
      liste.append(txt("li",null,nom(e.email)+" — "+(resultat || "Cote en attente")));
    });
    return;
  }
  if(bilan){ bilan.open=false; bilan.hidden=true; }
  let section = $("panneau-phrases");
  if(!section){
    section = txt("section","panneau"); section.id = "panneau-phrases";
    const titre = txt("h2",null,"Leurs phrases — « Explique avec tes mots »");
    const astuce = txt("p","astuce","La fiche a corrigé le texte à trous, pas ces phrases : elles sont à lire et à corriger ensemble. La dernière phrase de chaque élève, par bloc.");
    const lab = txt("label","astuce"), cb = txt("input"); cb.type = "checkbox"; cb.id = "phrases-noms";
    cb.addEventListener("change",()=>{ phrasesAvecNoms = cb.checked; section.querySelectorAll(".qui").forEach(x=>x.hidden=!phrasesAvecNoms); });
    lab.append(cb," Afficher les noms (à décocher avant de projeter)");
    const zone = txt("div","avis"); zone.id = "phrases";
    section.append(titre, astuce, lab, zone);
    $("avis").closest(".panneau").before(section);
  }
  const parBloc = {};
  el.forEach(e=>Object.keys(e.phrases||{}).forEach(b=>(parBloc[b]||(parBloc[b]=[])).push([e.email, e.phrases[b]])));
  const blocs = Object.keys(parBloc).map(Number).sort((a,b)=>a-b);
  section.hidden = !blocs.length;
  const zone = $("phrases"); zone.replaceChildren();
  blocs.forEach(b=>{
    const col = txt("div"), ul = txt("ul");
    col.append(txt("h3",null,"Bloc "+b+" — "+parBloc[b].length+" phrase"+(parBloc[b].length>1?"s":"")));
    parBloc[b].forEach(([email,phrase])=>{ const li = txt("li",null,phrase+" "); const q = txt("span","qui","— "+nom(email)); q.hidden = !phrasesAvecNoms; li.append(q); ul.append(li); });
    col.append(ul); zone.append(col);
  });
}
let numeroChargement=0,contexteAffiche="";
/* « 🔑 Réponses attendues » (Vincent, 06/12/2026) : ce que chaque question de vérification attend, bloc par bloc et
   version par version, pour répondre vite à « c'est quoi le mot ? ». Tout en bas, REPLIÉ par défaut : l'écran du
   professeur peut être vu par les élèves. Lu dans la fiche de la leçon choisie (pas-a-pas/reponses-prof.js), au
   premier dépliage seulement ; aucune page élève ne charge ce fichier. Créé ici : rien à ajouter au HTML. */
let reponsesCours = "";
function voletReponses(){
  if($("pli-reponses")) return $("pli-reponses");
  const d = txt("details","panneau replie"); d.id = "pli-reponses";
  const sum = txt("summary"); sum.append(txt("h2",null,"🔑 Réponses attendues — questions de vérification"), txt("span","resume","professeur seulement · à déplier"));
  const etat = txt("p","astuce"); etat.id = "reponses-etat"; etat.setAttribute("role","status");
  const zone = txt("div","rp-zone"); zone.id = "reponses-zone";
  const replier = txt("button","btn vide","▴ Replier les réponses"); replier.type = "button";
  replier.addEventListener("click", ()=>{ d.open = false; d.scrollIntoView({block:"nearest"}); });
  d.append(sum, etat, zone, replier);
  const apres = $("pli-avis") || $("pli-blocs");
  if(apres) apres.after(d); else document.querySelector("main, body").append(d);
  const style = txt("style"); style.textContent = ".rp-bloc{border-top:1px solid #dde3e8;padding:6px 0}.rp-bloc h3{margin:4px 0;font-size:1rem}"
    + ".rp-versions{margin:0;padding-left:1.2em}.rp-versions li{margin:3px 0;line-height:1.45}.rp-v{display:inline-block;min-width:2em;font-weight:700;color:#5b6873}"
    + ".rp-q{color:#5b6873}.rp-q::after{content:' → '}.rp-prog{background:#f2f4f6;padding:0 4px;margin-right:6px;font-size:.9em}"
    + ".rp-mot{background:#fff3b0;padding:0 5px;border-radius:4px;font-size:1.08em}.rp-autres,.rp-champs,.rp-note{display:block;font-size:.9em;color:#5b6873}"
    + ".rp-champs{color:#1f2a33}.rp-code{background:#f2f4f6;padding:6px 8px;margin:4px 0;border-radius:6px;white-space:pre-wrap;font-size:.95em}";
  document.head.append(style);
  d.addEventListener("toggle", ()=>{ if(d.open) majReponses(true); });
  return d;
}
function chargeReponsesProf(){
  return globalThis.ReponsesProf ? Promise.resolve(globalThis.ReponsesProf)
    : new Promise((ok,ko)=>{ const s = document.createElement("script"); s.src = "https://root75.github.io/campin-public/pas-a-pas/reponses-prof.js?v=20261214";
        s.onload = ()=>ok(globalThis.ReponsesProf); s.onerror = ()=>ko(Error("le fichier des réponses ne se charge pas")); document.head.append(s); });
}
function majReponses(force){
  const d = $("pli-reponses"); if(!d || !d.open) return;
  const cours = $("cours").value, url = FICHES[cours];
  if(!force && cours === reponsesCours) return;
  reponsesCours = cours;
  const etat = $("reponses-etat"), zone = $("reponses-zone");
  if(!url){ etat.textContent = "Choisis une leçon (« Revoir une autre leçon… ») pour voir ses réponses."; zone.replaceChildren(); return; }
  etat.textContent = "Lecture des questions de « " + (TITRES_COURS[cours] || cours) + " »…";
  chargeReponsesProf().then(R=>R.charger(url).then(data=>{
    if($("cours").value !== cours) return;
    R.dessiner(zone, data);
    etat.textContent = (TITRES_COURS[cours] || cours) + " — " + data.blocs.length + " blocs. V1, V2, V3 = les versions de la question (chaque élève en a une) : repère la sienne à son énoncé.";
  })).catch(e=>{ if($("cours").value === cours){ reponsesCours = ""; zone.replaceChildren(); etat.textContent = "Réponses non disponibles pour cette leçon : " + e.message + "."; } });
}
voletReponses();
$("cours").addEventListener("change", ()=>majReponses());
function charge(){
  if($("bilan") && contexteAffiche!==$("cours").value+":"+choisie().debut) $("bilan").hidden=true;
  if(!SUIVI){ dessine(demo()); return; }
  majReponses();
  const s = choisie();
  const cours=$("cours").value,demande=++numeroChargement;
  const contexte=cours+":"+s.debut;
  if(contexte!==contexteAffiche){$("lignes").replaceChildren();if($("python-plafond"))$("python-plafond").hidden=true;}
  const autres = s.debut ? autresSeances() : [], depart = Date.now();
  if(autres.length){
    return Promise.all([s].concat(autres).map(x=>serveur("donnees", cours, x.debut, x.fin, x.classe))).then(l=>{
      if(demande!==numeroChargement || $("cours").value!==cours || choisie().debut!==s.debut) return;
      const d = l[0]; d._allerRetour = Date.now() - depart; d.eleves.forEach(e=>{ e.classe = s.classe; });
      d._blocsSeance = {...d.parBloc}; // Le bilan reste celui de la séance sélectionnée.
      d._chats = [[s.classe, d]].concat(l.slice(1).map((dk,k)=>[autres[k].classe, dk]));
      l.slice(1).forEach((dk,k)=>{
        dk.eleves.forEach(e=>{ e.classe = autres[k].classe; e._seance = autres[k]; e._d = dk; });
        d.eleves = d.eleves.concat(dk.eleves);
        Object.keys(dk.parBloc||{}).forEach(b=>{ d.parBloc[b] = (d.parBloc[b]||0) + dk.parBloc[b]; });
      });
      d._classes = [s.classe].concat(autres.map(x=>x.classe));
      contexteAffiche = contexte; dessine(d);
    }).catch(err=>{ if(demande===numeroChargement) erreur(err); });
  }
  return new Promise(fin=>google.script.run.withSuccessHandler(d=>{if(demande===numeroChargement&&$("cours").value===cours&&choisie().debut===s.debut){d._allerRetour=Date.now()-depart;contexteAffiche=contexte;dessine(d);}fin();}).withFailureHandler(err=>{if(demande===numeroChargement)erreur(err);fin();}).donnees(cours, s.debut, s.fin, s.classe));
}
/* Rafraîchissement : le tour suivant part RAFRAICHIR après la réponse du précédent, jamais avant — un serveur lent
   n'empile pas les appels. Onglet caché : plus aucun appel ; au retour, un tour tout de suite. Une réponse qui
   n'arrive pas en 60 s n'arrête pas la boucle. */
let minuterieTableau=0,tourEnCours=false;
function planifieCharge(){clearTimeout(minuterieTableau);minuterieTableau=document.hidden||tourEnCours||MAIN.veille?0:setTimeout(tourCharge,RAFRAICHIR);}
function tourCharge(){
  if(tourEnCours || MAIN.veille) return;
  clearTimeout(minuterieTableau);minuterieTableau=0;tourEnCours=true;
  Promise.race([Promise.resolve(charge()),new Promise(fin=>setTimeout(fin,60000))]).catch(()=>{}).finally(()=>{tourEnCours=false;planifieCharge();});
}
function rafraichitSelonOnglet(){
  if(document.hidden){clearTimeout(minuterieTableau);minuterieTableau=0;}
  else tourCharge();
}


/* Données fictives : l'aperçu hors Apps Script. */
function demo(){
  const t = Date.now(), m = 60000;
  const e = (email, atteint, erreurs, erreursIci, derniere, extra) => DEMO_VALIDEES.applique(Object.assign({email, atteint, erreurs, erreursIci, aide:null, fini:false, derniere:t-derniere*m, humeur:"", avis:null, interventions:DEMO_INTERVENTIONS.par[email]||[]}, extra||{}));
  const vr = (...l) => l.map(([erreurs,eleves],k)=>({v:k+1, erreurs, eleves}));
  return { maintenant:t, parBloc:{1:2,4:5,5:3,6:9,8:4,9:6,10:2,12:1},
    variantes:{1:vr([1,3],[1,2],[0,3]), 4:vr([1,3],[4,3],[0,2]), 6:vr([2,3],[1,2],[6,3]), 9:vr([2,2],[2,3],[2,3])}, eleves:[
    e("lina.dubois@example.invalid",5,7,4,1,{aide:{bloc:6,depuis:t-3*m,motif:"consigne"}, humeur:"🙁 Pas top"}),
    e("noah.martin@example.invalid",9,3,1,0,{depuisBloc:t-2*m, humeur:"🙂 Bien", phrases:{2:"Parce que le message dit la ligne où chercher, sinon je change des trucs au hasard."}}),
    e("ines.lambert@example.invalid",12,2,0,2,{fini:true, humeur:"😄 Super", avis:{plu:"Les questions pour passer au bloc suivant, on sait tout de suite si c'est juste.", progres:"Ça coince ? quand je me trompais.", gene:""}}),
    e("adam.peeters@example.invalid",3,5,3,1,{depuisBloc:t-9*m, humeur:"😣 Pas bien"}),
    e("lucas.renard@example.invalid",4,1,1,2,{depuisBloc:t-14*m, humeur:"😐 Bof"}),
    e("sara.janssens@example.invalid",7,4,0,11,{phrases:{2:"Si je lis pas le message je sais pas quelle erreur c'est."}}),
    e("yanis.leroy@example.invalid",8,6,2,0,{aide:{bloc:9,depuis:t-1*m,motif:"accord"}, humeur:"😐 Bof"}),
    e("emma.dupont@example.invalid",12,1,0,1,{fini:true, humeur:"🙂 Bien", avis:{plu:"Travailler à mon rythme.", progres:"Refaire le programme moi-même.", gene:"Attendre que la page charge au début."}})
  ]};
}

function demoSeances(){
  const t = Date.now(), h = 3600000;
  return [{classe:"1C", debut:t-40*60000, fin:null}, {classe:"1B", debut:t-2*h, fin:t-40*60000}, {classe:"2F", debut:t-26*h, fin:t-2*h}];
}

/* Ouvrir le cours pour une ou plusieurs classes (deux classes prises ensemble) : la séance de cette année de
   chaque classe est reprise, même avancement et même suivi ; la première fois, elle est créée (ouvrirSeances).
   « Recommencer à zéro », rare, crée une nouvelle séance : les élèves repartent du bloc 1 (nouvelleSeance). */
$("nouvelle").addEventListener("click", async()=>{
  const bouton=$("nouvelle");bouton.disabled=true;
  try{
    if(!CL)await chargeClasses();
    const noms=Object.keys(CL?.classes||{}).sort((a,b)=>a.localeCompare(b,'fr',{numeric:true}));
    if(!noms.length){erreur(Error('La liste des classes est vide ou indisponible. Vérifie le panneau Classes et cours.'));return;}
    const zone=$("dlg-classes");
    zone.replaceChildren(txt("legend",null,"Classes"),...noms.map(n=>{
      const lab=txt("label","filtre-aide"),cb=txt("input");
      cb.type="checkbox";cb.name="classe";cb.value=n;lab.append(cb,txt("span",null,n));return lab;}));
    if($("dlg-chat"))$("dlg-chat").checked=false;
    reglageCadenas();
    $("dlg").returnValue="";$("dlg").showModal();zone.querySelector("input").focus();
  }finally{bouton.disabled=false;}
});
/* Le cadenas du mode cours part avec la séance (Vincent, 01/12/2026) : le Chrome des élèves de la classe ne laisse
   passer que ce cours et ses sites, jusqu'à la fin de l'heure de cours — ou de la 2e, de la 3e, pour un cours double.
   Seul un cours dont les sites sont listés (pas-a-pas/sites.json) le reçoit : le serveur envoie « listes ». Sans
   liste, le poser fermerait Outlook ou Classroom au début de l'heure ; on le dit ici au lieu de le poser.
   Un serveur antérieur n'envoie pas « listes » : la ligne reste cachée, rien ne change. */
function reglageCadenas(){
  const ligne=$("dlg-cadenas-ligne"),note=$("dlg-cadenas-note"),sel=$("dlg-cadenas");
  if(!ligne||!note||!sel)return;
  const listes=CL&&Array.isArray(CL.listes)?CL.listes:null;
  ligne.hidden=note.hidden=!listes;
  if(!listes)return;
  const connu=listes.includes($("cours").value);
  sel.disabled=!connu;sel.value=connu?"1":"0";
  note.textContent=connu
    ?"Le Chrome des élèves ne laisse passer que ce cours et ses sites, jusqu'à la sonnerie. Il se lève quand tu termines la séance. Choisis « pas de cadenas » pour une évaluation."
    :"Pas de cadenas pour ce cours : ses sites ne sont pas encore listés (pas-a-pas/sites.json). Le bouton « 🔒 Lancer » reste disponible.";
}
/* Terminer : la séance en cours s'arrête, les élèves ne sont plus envoyés sur ce cours. Rien n'est effacé. */
// Le rafraîchissement périodique conserve le choix du professeur.
let vueSeance = "";
function vueClasse(compacte){
  document.body.classList.toggle("en-classe",compacte);
  $("bande").hidden = compacte;
  $("commandes").textContent = compacte ? "Commandes" : "En classe";
  $("commandes").setAttribute("aria-expanded",String(!compacte));
  ouvreFil(!compacte && !choisie().debut);
}
function ouvreFil(ouvert){
  $("fil").setAttribute("aria-expanded",String(ouvert));
  $("conducteur").hidden = !ouvert || $("fil").hidden;
}
$("commandes")?.addEventListener("click",()=>vueClasse(!$("bande").hidden));
$("fil")?.addEventListener("click",()=>ouvreFil($("conducteur").hidden));

function etatTerminer(){
  const i=Number($("seance").value),s=SEANCES[i]||{};
  $("terminer").hidden=!enCours(s,i);
  /* Reprendre : la plus récente DE SA CLASSE, expirée (3 h) ou terminée, redevient la séance de ses élèves, même suivi. */
  $("reprendre-seance").hidden=!(s.debut && derniere(s,i) && s.active===false);
  $("reprendre-seance").textContent="Rouvrir pour "+(s.classe||"la classe");
  /* La case « Séance » dit l'état ; un seul bouton plein, celui du geste attendu. */
  const cleVue = [$("cours").value,s.debut,s.classe,enCours(s,i)].join("|");
  if($("commandes") && vueSeance!==cleVue){
    vueSeance=cleVue;
    $("commandes").hidden=!enCours(s,i);
    $("bilan").hidden=true;
    vueClasse(enCours(s,i));
  }
  const etat=$("etat-seance");if(!etat)return;
  const ouverte=enCours(s,i),classes=dernieresDonnees&&dernieresDonnees._classes?dernieresDonnees._classes.join(" + "):s.classe;
  etat.textContent=ouverte?"▶ "+classes+" en cours":s.debut?s.classe+" · séance terminée":"Aucune séance pour ce cours";
  etat.classList.toggle("calme",!ouverte);
  $("nouvelle").textContent=ouverte?"Ouvrir pour une autre classe…":"Ouvrir pour une classe…";
  $("nouvelle").classList.add("vide");$("reprendre-seance").classList.add("vide");
  dessineBandeau();
}
$("seance").addEventListener("change", ()=>{etatTerminer();chargeSequence();});
$("terminer").addEventListener("click", ()=>{
  const s=choisie();if(!s||!s.debut)return;
  if(!confirm("Terminer la séance "+s.classe+" ? Les élèves ne seront plus envoyés sur ce cours. Rien n'est effacé."))return;
  if(!SUIVI){ remplitSeances(SEANCES.map(x=>x===s?Object.assign({},x,{active:false}):x),s.debut); return; }
  const b=$("terminer");b.disabled=true;
  google.script.run.withSuccessHandler(l=>{b.disabled=false;remplitSeances(l,s.debut);}).withFailureHandler(e=>{b.disabled=false;erreur(e);}).terminerSeance($("cours").value, s.debut);
});
$("reprendre-seance").addEventListener("click", ()=>{
  const s=choisie();if(!s||!s.debut)return;
  if(!confirm("Reprendre la séance "+s.classe+" du "+heure(s.debut)+" ? Les élèves y sont renvoyés pour 3 h ; leur progression et le suivi restent ceux de cette séance."))return;
  if(!SUIVI){ remplitSeances(SEANCES.map(x=>x===s?Object.assign({},x,{active:true}):x),s.debut); return; }
  const b=$("reprendre-seance");b.disabled=true;
  google.script.run.withSuccessHandler(l=>{b.disabled=false;remplitSeances(l,s.debut);$("maj").textContent="Séance reprise.";}).withFailureHandler(e=>{b.disabled=false;erreur(e);}).reprendreSeance($("cours").value, s.debut);
});
$("dlg").addEventListener("close", async()=>{
  const quoi=$("dlg").returnValue, cours=$("cours").value;
  const choix=[...$("dlg-classes").querySelectorAll("input:checked")].map(c=>c.value);
  if(quoi!=="ok"&&quoi!=="zero")return;
  if(!choix.length){erreur(Error("Coche au moins une classe."));return;}
  const zero=quoi==="zero", qui=choix.join(" et ");
  if(zero&&!confirm("Recommencer à zéro pour "+qui+" ? Les élèves repartent du bloc 1. Rien n'est effacé : l'ancienne séance reste dans la liste."))return;
  /* Le chat se ferme tout seul au démarrage du cours (Vincent, 10/12/2026) ; case cochée, il s'ouvre avec la séance. */
  const sansChat=!!$("dlg-chat")&&!$("dlg-chat").checked;
  /* Le cadenas : nombre d'heures de cours choisi, 0 pour aucun. Ligne cachée (serveur antérieur) : rien n'est envoyé. */
  const cadenas=$("dlg-cadenas-ligne")&&!$("dlg-cadenas-ligne").hidden?Number($("dlg-cadenas").value):null;
  ouvrirPour(cours,choix,{zero,sansChat,cadenas,bouton:$("nouvelle")});
});
/* Ouvrir (reprendre) la séance de ce cours pour ces classes : le dialogue « Ouvrir pour une classe… » et « ▶ Commencer
   le cours » passent par ici. La première classe est la séance affichée ; les autres s'ajoutent à « Voir aussi ». */
async function ouvrirPour(cours,choix,{zero=false,sansChat=true,cadenas=null,bouton=null}={}){
  const qui=choix.join(" et ");
  const affiche=liste=>{
    if(choix.length>1){classesVues=classesVues.filter(c=>!choix.includes(c)).concat(choix.slice(1));
      try{localStorage.setItem("tableau:classes-vues",JSON.stringify(classesVues));}catch(e){}contexteAffiche="";}
    const s=liste.find((x,k)=>x.classe===choix[0]&&derniere(x,k));
    remplitSeances(liste,s?s.debut:undefined);
    $("maj").textContent=(zero?"Nouvelle séance : ":"Cours ouvert : ")+qui+".";
  };
  if(!SUIVI){
    let l=SEANCES.map((x,k)=>Object.assign({},x,{derniere:derniere(x,k)}));
    choix.forEach((c,n)=>{const i=l.findIndex(x=>x.classe===c&&x.derniere);
      if(!zero&&i>=0){l[i]=Object.assign({},l[i],{active:true});return;}
      const t=Date.now()-n;l=[{classe:c,debut:t,fin:null,derniere:true},...l.map(x=>x.classe===c&&x.derniere?Object.assign({},x,{derniere:false,fin:t}):x)];});
    affiche(l);return;
  }
  if(bouton)bouton.disabled=true;
  try{
    let l;
    if(zero)for(const c of choix)l=await serveur("nouvelleSeance",cours,c,sansChat,cadenas);
    else l=await serveur("ouvrirSeances",cours,choix,sansChat,cadenas);
    affiche(l);
    chargeClasses();   // le cadenas vient d'être posé : la case « Mode cours » l'affiche
  }catch(e){
    erreur(/ouvrirSeances/.test(String(e&&e.message||e))?Error("le serveur Apps Script n'est pas à jour : redéploie Code.gs (branche main), puis recharge le tableau."):e);
  }finally{if(bouton)bouton.disabled=false;}
}

/* ===== Bandeau de séance (Vincent, 03/12/2026) =====
   « Juste un bandeau avec les classes devant moi, le mode cours, le cours qui suit, et ça démarre la séance. »
   Vocabulaire de Vincent : le cours = l'heure avec la classe ; la leçon = le contenu (Messagerie 02) ; la séance = la
   leçon donnée à cette classe, qui garde l'avancement.
   Avant : les classes en pastilles (plusieurs à la fois, 2E et 2F sont parfois ensemble), la leçon proposée (la
   dernière de la première classe, CL.derniers), Cadenas ou Libre, ▶ Démarrer (même chemin qu'« Ouvrir pour une
   classe » : ouvrirPour → ouvrirSeances, qui reprend où la classe en était).
   Pendant : « ▶ 2E + 2F · Messagerie 02 », le cadenas (🔒 jusqu'à… / Libre, pour toutes les classes), « Passer à… »
   (la leçon suivante dans la même heure : l'ancienne se ferme, ses fiches encore ouvertes se couvrent et envoient
   vers la nouvelle — Vincent : « la dernière leçon activée est en priorité ») et « Terminer ».
   Les anciens menus (leçon, séance, « Ouvrir pour une classe… » et « Recommencer à zéro ») restent dans « Revoir une
   autre leçon ou une ancienne séance… ». Redessiné seulement quand quelque chose change : un menu ouvert ne se ferme pas. */
const BD = { classes:[], cours:"", quand:0, libre:false, passer:false, vers:"", suivi:false };
let signatureBandeau = null;
const nomsClasses = () => Object.keys(CL?.classes||{}).sort((a,b)=>a.localeCompare(b,"fr",{numeric:true}));
const titreCours = k => TITRES_COURS[k] || ((CL?.cours||[]).find(c=>c.cle===k)||{}).titre || k;
const court = k => String(titreCours(k)).split(" — ")[0];
const heureCourte2 = t => new Date(t).toLocaleTimeString("fr-BE",{hour:"2-digit",minute:"2-digit"}).replace(":"," h ");
/* Les leçons ouvertes pour TOUTES les classes cochées, dans l'ordre de la première. */
/* Seulement les leçons que le serveur connaît (CL.cours, son catalogue) : une leçon retirée du catalogue reste dans la
   liste de la classe, et la démarrer donnait « Cours inconnu. » (11/12/2026, ouvrirSeances). */
const leconConnue = k => !Array.isArray(CL?.cours) || CL.cours.some(c=>c.cle===k);
const coursCommuns = l => l.length ? (CL?.classes?.[l[0]]||[]).filter(k=>leconConnue(k) && l.every(c=>(CL.classes[c]||[]).includes(k))) : [];
/* true : la leçon a ses sites (cadenas possible) ; false : pas de cadenas ; null : serveur trop ancien pour le dire. */
const aSesSites = k => Array.isArray(CL?.listes) ? CL.listes.includes(k) : null;
function leconProposee(l){
  const communs = coursCommuns(l), d = l.length ? CL?.derniers?.[l[0]] : null;
  if(d && communs.includes(d.cours)) return { cours:d.cours, quand:Number(d.quand)||0 };
  return { cours: communs.length ? communs[communs.length-1] : "", quand:0 };
}
/* Les classes dont la séance de la leçon affichée tourne : celle choisie, plus celles de « Voir aussi ». */
function classesEnCours(){
  const i = Number($("seance").value), s = SEANCES[i] || {};
  if(!enCours(s, i)) return [];
  return [s.classe].concat(autresSeances().filter(x=>{ const k = SEANCES.indexOf(x); return k >= 0 && enCours(x, k); }).map(x=>x.classe))
    .filter((c, k, l)=>c && l.indexOf(c) === k);
}
/* Les classes devant le professeur : pendant une séance, celles dont la séance tourne (le bandeau) ; sinon la séance
   affichée et « Voir aussi ». Vincent, 03/12/2026 : 2F seule démarrée, mais la 2E restait cochée dans « Voir aussi »
   depuis une heure précédente, et le chat, « Ouvrir un lien » et le tirage la proposaient encore. */
function classesDevant(){
  const enc = classesEnCours();
  return enc.length ? enc : [choisie().classe].concat(autresSeances().map(x=>x.classe)).filter((c, k, l)=>c && l.indexOf(c) === k);
}
/* Le tableau au repos (Vincent, 06/12/2026, un dimanche soir : « au début, une page un peu bizarre ») : aucune séance
   ne tourne, la page s'ouvrait pourtant sur la dernière séance de la leçon et ses classes « Voir aussi » — « Ouvrir un
   lien » pour 1D et 3F, le cours collectif de vendredi « en cours · moment 2 / 14 » et tout son déroulé. Au repos,
   l'ouverture ne montre que les classes, le chat et le déroulé replié de la leçon (07/12). Le lien et l'état du cours collectif reviennent dès qu'une séance tourne,
   pendant une répétition, ou en ouvrant « Revoir une autre leçon ou une ancienne séance… ». Rien n'est arrêté côté
   serveur : « Reprendre le cours collectif » repart du même moment au cours suivant. */
const auRepos = () => !!SUIVI && !!$("bande") && !SEQ.apercu && !classesEnCours().length && !($("autre-seance") && $("autre-seance").open);
const modesValides = l => l.map(c=>CL?.modes?.[c]).filter(m=>m && Number(m.jusqua) > Date.now());
const bouton = (t, cls, fn, titre) => { const b = txt("button", "btn" + (cls ? " " + cls : ""), t); b.type = "button"; if(titre) b.title = titre; b.addEventListener("click", fn); return b; };
const etiquette = (t, ...enfants) => { const d = txt("div"); d.append(txt("span", "bd-lab", t), ...enfants); return d; };
function segment(choix, actif, libelle){
  const s = txt("span", "bd-seg"); s.setAttribute("role", "group"); s.setAttribute("aria-label", libelle);
  choix.forEach(([t, fn], k)=>{ const b = txt("button", null, t); b.type = "button"; b.setAttribute("aria-pressed", String(k === actif)); b.addEventListener("click", ()=>{ if(k !== actif) fn(); }); s.append(b); });
  return s;
}
/* Démo : le serveur fictif retient ce qu'un vrai serveur retiendrait (dernière leçon, cadenas). */
function demoApres(cours, classes, cadenas){
  if(SUIVI) return;
  const d = DEMO_CL.d, t = Date.now();
  classes.forEach(c=>{ d.derniers[c] = { cours, quand:t, active:true };
    if(cadenas) d.modes[c] = { debut:t, jusqua:t + 40 * 60000, cours, seance:true }; else if(cadenas === 0 && d.modes[c] && d.modes[c].cours !== cours) delete d.modes[c]; });
  dessineClasses(d);
}
async function demarrer(cours, classes, cadenas, b){
  if([...$("cours").options].some(o=>o.value===cours) && $("cours").value !== cours){ $("cours").value = cours; majVoirCours(); chargeRessourcesProf(); }
  BD.passer = false; signatureBandeau = null;
  /* « Classes devant moi » dit tout : « Voir aussi » devient exactement les autres classes choisies. */
  classesVues = classes.slice(1);
  try { localStorage.setItem("tableau:classes-vues", JSON.stringify(classesVues)); } catch(e){}
  // ▶ Démarrer un cours met les jeux en pause sur ces postes (Vincent, 15/12/2026, en 2B : « il relance encore le plateau
  // en plein cours ») : une partie lancée avant tournait encore 45 min et ramenait les postes au plateau.
  const arrets = ["arreterPlateau", "arreterMotsCroises", "arreterQuiz"];
  await Promise.all(arrets.map(f=>serveurCl(f, classes.slice()).catch(()=>{})));
  if(window.Plateau) Plateau.ferme();
  await ouvrirPour(cours, classes.slice(), { cadenas, bouton:b });
  demoApres(cours, classes, cadenas);
}
/* Avant de démarrer, le bas du tableau suit le bandeau (Vincent, 07/12/2026 : « comment je peux voir où en sont mes
   élèves sans démarrer de séance ? » — 3F et Labo 08 choisis, le bas montrait la 1D, la plus récente séance de la
   leçon). Toucher une classe ou une leçon choisit la leçon dans le menu du bas, et la séance la plus récente de la
   première classe ; les autres classes passent dans « Voir aussi ». Lecture seule : rien n'est démarré ni repris,
   aucun cadenas, aucun poste ne change. Une classe qui n'a jamais eu cette leçon : tout son historique (début 0). */
let classeVisee = "";
function viseClasse(c){
  const sel = $("seance"); sel.querySelectorAll("option[data-classe]").forEach(o=>o.remove());
  const i = SEANCES.findIndex((x, k)=>x.classe === c && x.debut && derniere(x, k));
  if(i >= 0){ sel.value = String(i); return; }
  const o = txt("option", null, c + " · pas encore de séance pour cette leçon"); o.value = "-1"; o.dataset.classe = c;
  sel.append(o); sel.value = "-1";
}
function bandeauMontre(){
  if(classesEnCours().length) return;
  const l = BD.classes.filter(c=>nomsClasses().includes(c)), cours = BD.cours;
  if(!l.length || !cours || ![...$("cours").options].some(o=>o.value === cours)) return;
  classesVues = l.slice(1);
  try { localStorage.setItem("tableau:classes-vues", JSON.stringify(classesVues)); } catch(e){}
  contexteAffiche = "";
  if($("cours").value !== cours){ classeVisee = l[0]; $("cours").value = cours; $("cours").dispatchEvent(new Event("change")); return; }
  viseClasse(l[0]); $("seance").dispatchEvent(new Event("change"));
}
/* Cadenas d'accueil (Vincent, 07/12/2026 : « je mets la classe et le cadenas, hop, ils sont sur la page d'accueil »).
   Toucher la classe, cadenas choisi, pose tout de suite le cadenas de la classe : tant que la séance n'est pas démarrée,
   le serveur garde les postes sur le portail de l'élève, chat ouvert ; ▶ Démarrer le remplace par celui de la leçon.
   En journée de classe seulement : préparer le tableau le soir ne bloque le Chrome de personne. Une classe dont un
   cadenas court déjà (séance, ou posé à la main) n'est pas touchée ; décocher la classe ou « Libre » lève l'accueil. */
const DUREE_ACCUEIL = 50;
const journeeDeClasse = t => { const d = new Date(t), h = d.getHours() + d.getMinutes() / 60; return d.getDay() >= 1 && d.getDay() <= 5 && h >= 7.5 && h < 17.5; };
function accueillir(l){
  if(!journeeDeClasse(Date.now()) || !CL?.modes) return;
  const a = l.filter(c=>!CL.modes[c] && !(CL?.derniers?.[c]?.active === true));
  if(a.length) Promise.all(a.map(c=>serveurCl("modeCours", c, "", DUREE_ACCUEIL))).then(r=>{ dessineClasses(r[r.length-1]); dessineBandeau(true); }, erreur);
}
function leverAccueil(l){
  const a = l.filter(c=>CL?.modes?.[c] && !CL.modes[c].seance && !(CL?.derniers?.[c]?.active === true));
  if(a.length) Promise.all(a.map(c=>serveurCl("arreterModeCours", c))).then(r=>{ dessineClasses(r[r.length-1]); dessineBandeau(true); }, erreur);
}
/* Aucune classe choisie (Vincent, 10/12/2026 : « on voit des chiffres, 48 élèves, alors qu'il n'y a aucune séquence en
   cours ni aucun cours sélectionné ») : le tableau ne montre que les puces des classes, et l'horaire (rituel.js) entoure
   celle du moment ou la prochaine du jour. Rien n'est choisi à sa place : aucun cadenas ne se pose sans qu'il touche la
   puce. La séquence, le chat, les chiffres et les panneaux reviennent dès qu'une classe est touchée, qu'une séance
   tourne, ou en ouvrant « Revoir une autre leçon ou une ancienne séance… ». */
const heureFr = h => Number(h.slice(0, 2)) + " h " + h.slice(3);
function classeSuggeree(){
  const s = typeof Rituel !== "undefined" && Rituel.classeDuMoment ? Rituel.classeDuMoment(Date.now()) : null;
  return s && nomsClasses().includes(s.classe) ? s : null;
}
const sansClasse = () => !!CL && !SEQ.apercu && !classesEnCours().length && !BD.classes.some(c=>nomsClasses().includes(c)) && !($("autre-seance") && $("autre-seance").open);
function bandeauAvant(z){
  const noms = nomsClasses(), l = BD.classes.filter(c=>noms.includes(c)), communs = coursCommuns(l);
  if(BD.cours && !communs.includes(BD.cours)) Object.assign(BD, leconProposee(l));
  const chips = txt("div", "bd-grp"), sugg = l.length ? null : classeSuggeree();
  chips.append(...noms.map(c=>{ const b = txt("button", "go-classe", c); b.type = "button"; b.setAttribute("aria-pressed", String(l.includes(c)));
    if(sugg && sugg.classe === c){ b.classList.add("suggere"); b.title = "D'après l'horaire : " + (sugg.enCours ? "en ce moment" : "prochaine séance, à " + heureFr(sugg.de)); }
    b.addEventListener("click", ()=>{ const ajoute = !l.includes(c); BD.classes = l.includes(c) ? l.filter(x=>x!==c) : l.concat(c); Object.assign(BD, leconProposee(BD.classes)); dessineBandeau(true); bandeauMontre(); dessineBlocSeance();
      if(ajoute && !BD.libre) accueillir([c]); else if(!ajoute) leverAccueil([c]); });
    return b; }));
  if(!noms.length) chips.append(txt("span", "bd-note", "Aucune classe : onglet « Cours et classes »."));
  z.append(etiquette("Classes devant moi", chips));
  if(!l.length){
    const note = txt("span", "bd-note");
    if(sugg){ note.append(txt("b", null, (sugg.enCours ? "En ce moment d'après l'horaire : " + sugg.classe : "Prochaine séance d'après l'horaire : " + sugg.classe + " à " + heureFr(sugg.de))),
      " (" + sugg.matiere + ", jusqu'à " + heureFr(sugg.a) + "). "); }
    note.append("Touche la classe devant toi (deux si elles sont ensemble)."); z.append(note); return; }
  if(!communs.length){ z.append(etiquette("Leçon", txt("span", "bd-note", "Aucune leçon ouverte " + (l.length > 1 ? "à la fois pour " + l.join(" + ") : "pour la " + l[0]) + " : onglet « Cours et classes »."))); return; }
  const sel = txt("select"); sel.setAttribute("aria-label", "Leçon");
  sel.replaceChildren(...communs.map(k=>{ const o = txt("option", null, titreCours(k)); o.value = k; return o; })); sel.value = BD.cours;
  sel.addEventListener("change", ()=>{ BD.cours = sel.value; BD.quand = 0; dessineBandeau(true); bandeauMontre(); });
  const note = txt("span", "bd-note", BD.quand ? "reprend où la classe en était · dernière fois le " + new Date(BD.quand).toLocaleDateString("fr-BE",{day:"2-digit",month:"2-digit"}) : "reprend où la classe en était");
  const lecon = etiquette("Leçon", sel, note); z.append(lecon);
  const sites = aSesSites(BD.cours);
  if(sites === true) z.append(etiquette("Postes", segment([["🔒 Cadenas", ()=>{ BD.libre = false; dessineBandeau(true); accueillir(l); }], ["Libre", ()=>{ BD.libre = true; dessineBandeau(true); leverAccueil(l); }]], BD.libre ? 1 : 0, "Cadenas des postes")));
  const accueillies = l.filter(c=>CL?.modes?.[c] && !CL.modes[c].seance);
  if(accueillies.length && !BD.libre) z.append(txt("span", "bd-note", "🏠 Postes de " + accueillies.join(" + ") + " bloqués sur leur portail, chat ouvert, jusqu'à ▶ Démarrer"));
  else if(sites === false) z.append(etiquette("Postes", txt("span", "bd-note", "pas de cadenas pour cette leçon (sites non listés)")));
  const ailleurs = l.map(c=>CL?.derniers?.[c]).find(d=>d && d.active === true && d.cours !== BD.cours);
  const go = bouton(ailleurs ? "▶ Passer à " + court(BD.cours) : "▶ Démarrer", "bd-go", ()=>{
    demarrer(BD.cours, l, sites === null ? null : (BD.libre || !sites) ? 0 : 1, go); });
  go.id = "bd-demarrer";
  if(ailleurs) note.textContent = court(ailleurs.cours) + " tourne : elle se ferme (avancement gardé), ses fiches ouvertes envoient vers " + court(BD.cours);
  z.append(go);
  // L'espace jeux (13/12/2026) : sans séance, le clic démarre d'abord la leçon choisie (les fiches portent le jeu).
  // En bas de la page (Vincent, 14/12/2026 : la séance d'abord, les jeux à la fin).
  zoneJeux(listeJeux(l, BD.cours, (j, b)=>lanceJeu(j, l, b, ()=>demarrer(BD.cours, l, sites === null ? null : (BD.libre || !sites) ? 0 : 1, go))));
}
function bandeauEnCours(z, enc, cours){
  z.append(txt("span", "bd-etat", "▶ " + enc.join(" + ") + " · " + court(cours)));
  const modes = modesValides(enc), sites = aSesSites(cours);
  if(CL && CL.modes){
    const cadenas = modes.filter(m=>m.cours === cours || !m.cours);
    if(cadenas.length){
      const fin = Math.min(...cadenas.map(m=>Number(m.jusqua)));
      z.append(segment([["🔒 jusqu'à " + heureCourte2(fin), ()=>{}], ["Libre", ()=>{
        Promise.all(enc.map(c=>serveurCl("arreterModeCours", c))).then(r=>dessineClasses(r[r.length-1]), erreur); }]], 0, "Cadenas des postes"));
    } else if(sites === true){
      z.append(segment([["🔒 Cadenas", ()=>{
        Promise.all(enc.map(c=>serveurCl("cadenasSonnerie", c, cours).catch(e=>/cadenasSonnerie/.test(String(e && e.message || e)) ? serveurCl("modeCours", c, cours, 50) : Promise.reject(e))))
          .then(r=>dessineClasses(r[r.length-1]), erreur); }], ["Libre", ()=>{}]], 1, "Cadenas des postes"));
    } else if(sites === false) z.append(txt("span", "bd-note", "pas de cadenas pour cette leçon"));
  }
  const autres = coursCommuns(enc).filter(k=>k !== cours);
  if(autres.length){
    const p = bouton("Passer à…", BD.passer ? "" : "vide", ()=>{ BD.passer = !BD.passer; dessineBandeau(true); }, "Une autre leçon dans la même heure : celle-ci se ferme, son avancement reste");
    p.setAttribute("aria-expanded", String(BD.passer)); z.append(p);
  }
  z.append(bouton("Fin de séance", "vide", ()=>terminerTout(enc, cours), "La séance est finie : l'étape atteinte est gardée, les blocs fermés le restent, les postes retournent sur le portail jusqu'à la sonnerie. Rien n'est effacé."));
  const outils = txt("span", "bd-outils"), voir = $("voir-cours");
  if(voir && !voir.hidden && voir.href){ const a = txt("a", "btn vide", "👁 Voir la leçon"); a.href = voir.href; a.target = "_blank"; a.rel = "noopener"; outils.append(a); }
  outils.append(bouton("🎲 Tirer un élève", "vide", ()=>ouvreTirage(), "Un élève de la classe affichée, au hasard, en grand"));
  z.append(outils);
  zoneJeux(listeJeux(enc, cours, (j, b)=>lanceJeu(j, enc, b, null)));
  if(BD.passer && autres.length){
    const toutes = coursCommuns(enc), k = toutes.indexOf(cours);
    if(!autres.includes(BD.vers)) BD.vers = autres.includes(toutes[k+1]) ? toutes[k+1] : autres[0];
    const ligne = txt("div", "bd-passer"), sel = txt("select"); sel.setAttribute("aria-label", "Leçon suivante");
    sel.replaceChildren(...autres.map(x=>{ const o = txt("option", null, titreCours(x)); o.value = x; return o; })); sel.value = BD.vers;
    const go = bouton("▶ Passer à " + court(BD.vers), "", ()=>{
      const garde = modes.length > 0, s2 = aSesSites(BD.vers);
      demarrer(BD.vers, enc, s2 === null ? null : (garde && s2) ? 1 : 0, go); });
    sel.addEventListener("change", ()=>{ BD.vers = sel.value; go.textContent = "▶ Passer à " + court(BD.vers); });
    ligne.append(txt("span", null, "→"), sel, go, txt("span", "bd-note", court(cours) + " se ferme, son avancement reste ; les fiches encore ouvertes envoient les élèves vers la nouvelle leçon."));
    z.append(ligne);
  }
}
/* « Fin de séance » (Vincent, 08/12/2026 : « arrêter, pour moi, c'est la séance est finie, l'étape sauvegardée et ils
   retournent à la page d'accueil ») : un seul bouton, à la place de « Terminer » et de « Arrêter ». Le déroulé s'arrête
   (son repère, « Dernière fois : étape N », est gardé), la séance se termine (les blocs fermés le restent : atteintCours),
   puis le cadenas d'accueil garde les postes sur le portail jusqu'à la sonnerie (modeCours sans leçon, comme l'accueil
   du matin). Hors des heures de l'école, pas d'accueil : le cadenas se lève comme avant. */
async function terminerTout(enc, cours){
  if(!confirm("Fin de séance " + enc.join(" + ") + " · " + court(cours) + " ? L'étape atteinte est gardée, les blocs fermés le restent, les postes retournent sur le portail. Rien n'est effacé.")) return;
  const seances = enc.map(c=>SEANCES.find((x, k)=>x.classe === c && derniere(x, k))).filter(s=>s && s.debut);
  const f = typeof Rituel === "object" && Rituel.finDuCours ? Rituel.finDuCours(enc, Date.now()) : null;
  const minutes = f && journeeDeClasse(Date.now()) ? Math.min(180, Math.max(5, Math.ceil((f.fin - Date.now()) / 60000))) : 0;
  if(!SUIVI){
    remplitSeances(SEANCES.map(x=>seances.includes(x) ? Object.assign({}, x, { active:false }) : x), choisie().debut);
    if(cours === $("cours").value){ DEMO_ETAT = null; SEQ.etat = null; dessineEtatSeq(); }
    enc.forEach(c=>{ const d = DEMO_CL.d.derniers[c]; if(d) d.active = false; delete DEMO_CL.d.modes[c]; if(minutes) DEMO_CL.modeCours(c, "", minutes); });
    dessineClasses(DEMO_CL.d); return;
  }
  try{
    await Promise.all(enc.map(c=>serveur("arreterSequence", cours, c)));
    if(cours === $("cours").value){ SEQ.etat = null; dessineEtatSeq(); }
    let l = null;
    for(const s of seances) l = await new Promise((ok, ko)=>google.script.run.withSuccessHandler(ok).withFailureHandler(ko).terminerSeance(cours, s.debut));
    if(l) remplitSeances(l, choisie().debut);
    if(minutes) await Promise.all(enc.map(c=>serveurCl("modeCours", c, "", minutes)));
    chargeClasses();
  }catch(e){ erreur(e); }
}
/* À l'ouverture du tableau : si une leçon tourne pour une classe, le bandeau la montre (la leçon du menu la suit). */
function bandeauSuitLaSeance(){
  if(BD.suivi || !CL || !CL.derniers) return;
  BD.suivi = true;
  if(classesEnCours().length) return;
  const actives = Object.entries(CL.derniers).filter(([, d])=>d && d.active === true).sort((a, b)=>b[1].quand - a[1].quand);
  if(!actives.length) return;
  const cours = actives[0][1].cours, memes = actives.filter(([, d])=>d.cours === cours).map(([c])=>c);
  classesVues = [...new Set(classesVues.concat(memes))];
  try { localStorage.setItem("tableau:classes-vues", JSON.stringify(classesVues)); } catch(e){}
  if($("cours").value !== cours && [...$("cours").options].some(o=>o.value===cours)){ $("cours").value = cours; majVoirCours(); chargeRessourcesProf(); chargeSeances(); }
  else { contexteAffiche = ""; caseAutresClasses(); charge(); }
}
// L'espace jeux vit en bas de la page (#espace-jeux), sous la liste des élèves ; sans classe choisie, il se cache.
function zoneJeux(liste){
  const s = $("espace-jeux"), c = $("espace-jeux-liste"); if(!s || !c) return;
  c.replaceChildren(...(liste ? [liste] : [])); s.hidden = !liste;
}
function dessineBandeau(force){
  const z = $("bandeau"); if(!z) return;
  const enc = classesEnCours(), cours = $("cours").value;
  document.body.classList.toggle("sans-classe", sansClasse());
  const sugg = !enc.length && CL ? classeSuggeree() : null;
  const sig = JSON.stringify([!!JEUX.liste, enc, cours, BD, sugg && [sugg.classe, sugg.enCours], CL && [CL.classes, CL.listes, CL.derniers, modesValides(enc.length ? enc : BD.classes).map(m=>[m.cours, m.jusqua])], $("voir-cours") && $("voir-cours").href]);
  if(!force && sig === signatureBandeau) return;
  signatureBandeau = sig;
  z.replaceChildren(); z.classList.toggle("cours", enc.length > 0);
  zoneJeux(null);
  if(!CL){ z.append(txt("span", "bd-note", "Chargement des classes…")); return; }
  if(enc.length) bandeauEnCours(z, enc, cours); else bandeauAvant(z);
  if(typeof Rituel !== "undefined" && Rituel.tour) Rituel.tour();   // le journal de la classe touchée, tout de suite (rituel.js)
}

/* ===== Mode séquence =====
   Le contenu vient de sequences.json (le serveur le lit ; l'aperçu le charge à côté de cette page).
   Le serveur tient le moment en cours : la fiche de l'élève n'affiche que lui.
   À l'écran, rien de nominatif : les noms restent dans l'onglet Journal. */
const SEQ = { contenu:null, etat:null, repere:null, rep:null, depuis:0, montre:false, choisi:null, minuterie:null };
const cleSeq = quoi => "pas-a-pas-seq:" + $("cours").value + ":" + (SEQ.etat ? SEQ.etat.lance : 0) + ":" + quoi;
const litSeq = (quoi, defaut) => { try { return JSON.parse(localStorage.getItem(cleSeq(quoi))) ?? defaut; } catch(e){ return defaut; } };
const ecritSeq = (quoi, v) => { try { localStorage.setItem(cleSeq(quoi), JSON.stringify(v)); } catch(e){} };

/* Un seul chemin vers le serveur ; sans Apps Script, une imitation pour l'aperçu.
   « Répéter sans les élèves » (SEQ.apercu) : le pilotage reste sur ce poste, même dans le tableau scolaire.
   Aucune séance n'est nécessaire, rien n'est écrit, aucun poste élève ne change ; les réponses sont fictives. */
const PILOTAGE = ["piloter", "reprendreSequence", "arreterSequence", "reponses", "partagerCommun"];
function serveur(fn, ...args){
  if(SUIVI && !(SEQ.apercu && PILOTAGE.includes(fn))) return new Promise((ok, ko) => google.script.run.withSuccessHandler(ok).withFailureHandler(ko)[fn](...args));
  return Promise.resolve(DEMO_SEQ[fn](...args));
}
let DEMO_CONTENU = null, DEMO_ETAT = null;
const DEMO_SEQ = {
  sequence: () => fetch("sequences.json").then(r=>r.json()).then(j=>{ DEMO_CONTENU = j; return { sequence: j[$("cours").value] || null, etat: DEMO_ETAT }; }).catch(()=>({ sequence:null, etat:null })),
  piloter: (cours, i, phase, nouvelle) => {
    const m = SEQ.contenu.moments[i];
    DEMO_ETAT = { lance: nouvelle || !DEMO_ETAT ? Date.now() : DEMO_ETAT.lance, i, phase: phase || (m.type==="vote" ? "ouvert" : "") };
    return DEMO_ETAT;
  },
  reprendreSequence: () => DEMO_ETAT,
  partagerCommun: () => false,
  arreterSequence: () => { DEMO_ETAT = null; return null; },
  reponses: (cours, i) => {
    const m = SEQ.contenu.moments[i], t = Math.floor((Date.now() - DEMO_ETAT.lance) / 4000);
    // Réponses fictives : celles du moment (« exemples » dans sequences.json), sinon des réponses neutres.
    const mots = (m.exemples || [["réponse A",5],["réponse B",4],["réponse C",3],["réponse D",2],["réponse E",1]])
      .slice(0, Math.min(12, 3 + t)).map(([texte,n])=>({ cle:texte, texte, n }));
    return { maintenant: Date.now(), repondants: Math.min(21, 4 + 2*t), mots: m.type==="vote" ? [] : mots,
      votes: m.type==="vote" ? m.situations.map((_,k)=>m.choix.map((_,j)=>j===(k % m.choix.length) ? 15 : 3)) : [] };
  }
};

/* Les heures et la date du jour dans les lignes d'un écran (Vincent, 01/12/2026 : un déroulé projeté pendant une
   évaluation sur feuille, quatre classes à quatre heures différentes). `{h}` = l'heure du lancement, arrondie aux
   cinq minutes ; `{h+8}` = huit minutes plus tard ; `{date}` = la date du jour, AAAAMMJJ (le début d'un nom de
   fichier). Rien à réécrire avant le cours, et le conducteur ne porte ni heure ni date. */
function duJour(texte, lance){
  const d0 = new Date(Math.round((lance || Date.now()) / 300000) * 300000), p = n => String(n).padStart(2, "0");
  return String(texte)
    .replace(/\{h(?:\+(\d+))?\}/g, (_, n) => { const d = new Date(d0.getTime() + (Number(n) || 0) * 60000); return d.getHours() + " h" + (d.getMinutes() ? " " + p(d.getMinutes()) : ""); })
    .replace(/\{date\}/g, () => d0.getFullYear() + p(d0.getMonth() + 1) + p(d0.getDate()));
}
const lancement = () => SEQ.etat ? SEQ.etat.lance : 0;

/* L'état dans l'en-tête du tableau : lancer, reprendre, arrêter. */
// Repères locaux du professeur, séparés par cours et par classe.
function cleProf(){
  return ["tableau",SUIVI ? "classe" : "demo",$("cours").value,choisie().classe].join(":");
}
function dernierMoment(){
  try {
    const repere = JSON.parse(localStorage.getItem(cleProf()));
    if(repere && SEQ.contenu.moments[repere.i]?.titre===repere.titre) return repere;
  } catch(e){}
  return null;
}
function notesProf(m){
  const pli = txt("details","repere-prof");
  pli.append(txt("summary",null,"Notes prof · visibles à l’écran si ouvertes"));
  if(m.repere) pli.append(txt("p",null,m.repere));
  const cle = cleProf()+":note:"+m.titre;
  const note = txt("textarea"), etat = txt("small");
  note.rows = 2;
  note.placeholder = "Mon rappel pour cette classe…";
  note.setAttribute("aria-label","Note personnelle pour ce moment");
  pli.addEventListener("toggle",()=>{
    if(!pli.open) return;
    etat.textContent = "Sur ce navigateur uniquement. Évite les données personnelles.";
    try { note.value = localStorage.getItem(cle) || ""; }
    catch(e){ etat.textContent = "Stockage local indisponible."; }
  });
  note.addEventListener("input",()=>{
    try {
      if(note.value) localStorage.setItem(cle,note.value);
      else localStorage.removeItem(cle);
      etat.textContent = "Enregistré sur ce navigateur.";
    } catch(e){ etat.textContent = "Enregistrement impossible."; }
  });
  pli.append(note,etat);
  return pli;
}

// Une seule catégorie par élève, même si plusieurs alertes sont actives.
function bilanAtelier(d,classe,[debut,fin]){
  let finis=0, aides=0, total=0;
  for(const e of d.eleves){
    if(d._classes && e.classe!==classe) continue;
    total++;
    const valide = e.etapes
      ? Array.from({length:fin-debut+1},(_,i)=>e.etapes[debut-1+i]).every(Boolean)
      : e.atteint>=fin;
    if(e.fini || valide) finis++;
    else if(estCoince(e,d)) aides++;
  }
  return {finis,aides,total,encours:total-finis-aides};
}
function actualiseAtelier(){
  const zone = $("suivi-atelier");
  if(!zone || !SEQ.etat || $("projection").hidden) return;
  const d = dernieresDonnees, s = choisie(), m = momentCourant();
  if(!d || (SUIVI && contexteAffiche!==$("cours").value+":"+s.debut)){
    zone.textContent = "Suivi en attente…";
    return;
  }
  const {finis,aides,total,encours} = bilanAtelier(d,s.classe,m.blocs);
  zone.replaceChildren();
  if(!total){ zone.textContent="Aucune activité enregistrée pour cette classe."; return; }
  const barre = txt("progress");
  barre.max=total; barre.value=finis;
  barre.setAttribute("aria-label","Progression de l’atelier");
  zone.append(txt("strong",null,finis+" / "+total+" · atelier terminé"),barre,
    txt("span",null,encours+" en cours · "+aides+" à accompagner"));
  if(finis/total>=.8) zone.append(txt("b",null,"Mise en commun possible"));
}
function defiAtelier(){
  const cours = $("cours").value;
  if(cours==="python-1") return "Change une valeur dans ton exemple. Prédis le résultat, puis vérifie-le.";
  if(cours==="python-2") return "Invente une erreur dans une copie de ton code. Explique comment la repérer.";
  if(cours==="python-3") return "Choisis une autre saisie. Prédis son type et le résultat du programme.";
  if(cours==="python-4") return "Trouve deux valeurs qui font prendre deux chemins différents au programme.";
  if(cours==="labo-07") return "Choisis un indice observé et explique quelle autre cause il permet d’écarter.";
  return "Invente une nouvelle situation où la même règle s’applique. Justifie ton choix.";
}

function reprendreProjection(){
  const demande = demandeSequence;
  serveur("reprendreSequence",$("cours").value,choisie().classe).then(e=>{
    if(demande!==demandeSequence || SEQ.apercu) return;
    if(!e){ chargeSequence(); return; }
    SEQ.etat=e;
    ouvreProjection();
  }).catch(erreur);
}
function dessineEtatSeq(){
  const z = $("seq-etat"); z.replaceChildren();
  dessinePlafond();   // le plafond affiché suit le moment du cours collectif
  dessineConducteur();
  if($("case-collectif")) $("case-collectif").hidden = !SEQ.contenu || auRepos();
  if(!SEQ.contenu){ z.hidden = true; return; }
  z.hidden = false;
  const k = Number($("seance").value), ouverte = !$("bande") || enCours(SEANCES[k] || {}, k);   // hors séance, le bouton plein est « Ouvrir pour une classe… »
  const b = (t, cls, f) => { const x = txt("button", "btn "+cls, t); x.type = "button"; x.addEventListener("click", f); z.append(x); };
  if(SEQ.apercu){ z.append(txt("span","maj",SEQ.contenu.projete ? "Projection en cours, rien sur les postes" : "Répétition en cours, sans les élèves")); return; }
  // « projete » : un déroulé pour le tableau seulement (une évaluation sur feuille). Ni séance, ni poste élève.
  // Un cours peut en porter plusieurs (« deroules ») : un bouton par déroulé, à son nom.
  if(SEQ.contenu.projete){
    if(SEQ.deroules) SEQ.deroules.forEach((d, k) => b("Projeter · " + d.nom, k === SEQ.choix ? "" : "vide", () => { choisitDeroule(k); repeter(); }));
    else b("Projeter le déroulé", "", repeter);
    return;
  }
  if(SEQ.etat){
    z.append(txt("span","maj","Étape "+(SEQ.etat.i+1)+" / "+SEQ.contenu.moments.length+" en cours"));
    b("Reprendre à l’étape "+(SEQ.etat.i+1), "", ()=>serveur("reprendreSequence", $("cours").value, choisie().classe).then(e=>{ SEQ.etat = e; ouvreProjection(); }).catch(erreur));
    // Plus d'« Arrêter » ici (08/12/2026) : « Fin de séance », dans le bandeau, arrête le déroulé et la séance ensemble.
  } else if(SEANCES.length){
    /* Le repère, en texte seulement (Vincent : pas un bouton de plus) ; on reprend en cliquant le moment du déroulé. */
    const k = repereAtteint();
    if(k >= 0) z.append(txt("span","maj","Dernière fois : étape "+(k+1)+" / "+SEQ.contenu.moments.length+(SEQ.repere.quand ? " · "+jourRepere() : "")));
    /* Plus de bouton « Lancer le cours collectif » (Vincent, 08/12/2026 : doublon) : cliquer un moment du déroulé lance
       le cours collectif à ce moment-là, le moment 1 pour commencer. */
    else if(ouverte) z.append(txt("span","maj","Pour commencer : cliquer l’étape 1 du déroulé, plus bas"));
    // Séance ouverte : le déroulé se déplie une fois par séance, le moment voulu est à un clic ; replié à la main, il le reste.
    const cle = $("cours").value + "|" + (SEANCES[Number($("seance").value)] || {}).debut;
    if(ouverte && SEQ.deplie !== cle && $("conducteur-details")){ SEQ.deplie = cle; $("conducteur-details").open = true; }
  }
  else z.append(txt("span","maj","Pour lancer avec la classe : Ouvrir pour une classe…"));
  if(ouverte && !SEQ.etat && !SEQ.repere && !SUIVI){
    const dernier = dernierMoment();
    if(dernier) b("Repartir du moment "+(dernier.i+1)+" · "+dernier.titre,"vide",()=>allerA(dernier.i,"",true));
  }
  b("Répéter sans les élèves", "vide", repeter);
  // « projetes » : à côté du cours collectif de la leçon, des déroulés pour le tableau seulement (une évaluation sur feuille).
  if(SEQ.projetes && !SEQ.etat) SEQ.projetes.forEach(d => b("Projeter · " + d.nom, "vide", () => projeteAussi(d)));
}
/* Un conducteur « projete » qui porte plusieurs déroulés : celui qu'on projette devient le contenu courant
   (ses moments, son nom, son objectif), tout le reste du tableau le lit comme un conducteur ordinaire. */
function avecDeroules(c){
  SEQ.projetes = c && !c.projete && Array.isArray(c.projetes) && c.projetes.length ? c.projetes : null;
  SEQ.deroules = c && c.projete && Array.isArray(c.deroules) && c.deroules.length ? c.deroules : null;
  SEQ.base = c; SEQ.choix = 0;
  return SEQ.deroules ? deroule(0) : c;
}
const deroule = k => Object.assign({}, SEQ.base, { titre: SEQ.deroules[k].nom, objectif: SEQ.deroules[k].objectif || SEQ.base.objectif, moments: SEQ.deroules[k].moments });
/* Un déroulé projeté rangé sous un cours collectif ordinaire (« projetes », Vincent, 07/12/2026 : la révision dans le
   cours collectif de la leçon, le Bilan à côté) : il devient le contenu le temps de la projection, puis on revient au
   cours collectif (finRepetition). Rien ne part au serveur. */
function projeteAussi(d){
  SEQ.contenu = Object.assign({}, SEQ.base, { projete: true, titre: d.nom, objectif: d.objectif || SEQ.base.objectif, moments: d.moments });
  dessineConducteur(); repeter();
}
function choisitDeroule(k){ SEQ.choix = k; SEQ.contenu = deroule(k); dessineConducteur(); }
/* Voir la projection avant le cours : rien ne part au serveur, la séquence réelle de la classe n'est pas touchée. */
/* Une étape du déroulé cliquée sans séance ouverte pour la classe (« Toutes (aucune séance démarrée) ») : on répète à
   partir de cette étape au lieu d'appeler le serveur, qui refusait (Vincent, 04/12/2026 : « Démarre d'abord une séance
   pour cette classe » en voulant revoir Messagerie 03 avant le cours). */
const seanceOuverte = () => { const s = choisie(), k = SEANCES.indexOf(s); return !!(s.classe && k >= 0 && enCours(s, k)); };
function repeter(i){
  SEQ.reel = SEQ.etat; SEQ.apercu = true; SEQ.demoAvant = DEMO_ETAT; SEQ.etat = null; SEQ.depuis = 0;
  allerA(typeof i === "number" ? i : 0, "", true);
}
function finRepetition(){
  DEMO_ETAT = SEQ.demoAvant; SEQ.apercu = false; SEQ.etat = SEQ.reel || null; SEQ.reel = null; SEQ.depuis = 0; SEQ.rep = null;
  if(SEQ.projetes && SEQ.contenu && SEQ.contenu.projete){ SEQ.contenu = SEQ.base; dessineConducteur(); }
  dessineEtatSeq();
}
/* Le repère (Code.gs, cleRepere_ ; Vincent, 06/12/2026 : « savoir où je dois reprendre au cours suivant ») : le dernier
   moment piloté par cette classe, gardé après « Arrêter » et l'arrêt du soir. Dans le déroulé, une coche sur les
   moments faits et « arrêté ici » sur le dernier. Pas de bouton : un clic sur le moment suivant reprend. -1 : rien. */
function repereAtteint(){
  const r = SEQ.repere, n = SEQ.contenu ? SEQ.contenu.moments.length : 0, k = r ? Number(r.i) : -1;
  return !SEQ.etat && !SEQ.apercu && !(SEQ.contenu && SEQ.contenu.projete) && k >= 0 && k < n ? k : -1;
}
const jourRepere = () => new Date(SEQ.repere.quand).toLocaleDateString("fr-BE",{weekday:"long",day:"numeric",month:"numeric"});
function dessineConducteur(){
  const c = SEQ.contenu, panneau = $("conducteur");
  /* Au repos, le déroulé reste visible, replié (Vincent, 07/12/2026 : « les parties cours collectifs hors séances ne
     sont pas visibles » — il voulait lancer les mots croisés ensemble de la leçon). Seul l'état « en cours · moment N »
     (case Cours collectif du bandeau) reste caché au repos, comme décidé le 06/12. */
  panneau.hidden = !c;
  if($("fil")){
    $("fil").hidden = !c;
    const zone = $("fil-actuel"), i = SEQ.etat?.i, m = c?.moments[i];
    zone.replaceChildren();
    zone.hidden = !m || SEQ.apercu || $("terminer").hidden;
    if(!zone.hidden){
      const suivant = c.moments[i+1];
      const blocs = m.blocs ? " · bloc"+(m.blocs[0]===m.blocs[1] ? " "+m.blocs[0] : "s "+m.blocs.join(" à ")) : "";
      const retour = txt("button","btn vide","Reprendre la projection");
      retour.type="button";
      retour.addEventListener("click",reprendreProjection);
      zone.append(txt("strong",null,"Maintenant "+(i+1)+"/"+c.moments.length+" · "+m.titre+blocs),
        txt("span",null,suivant ? "Ensuite · "+suivant.titre : "Dernier moment"),retour);
    }
    ouvreFil($("fil").getAttribute("aria-expanded")==="true" && (SEQ.apercu || m?.type!=="atelier"));
  }
  if(!c) return;
  $("conducteur-titre").textContent = (c.projete ? "À projeter — " : "Séquence — ") + c.titre;
  const duree = c.moments.reduce((n,m)=>n+(m.min||0),0);
  $("conducteur-objectif").textContent = (c.objectif || "") + " · Environ " + duree + " min, à adapter au groupe.";
  const prep = $("conducteur-preparation"); prep.replaceChildren();
  if(c.rappel){ const p = txt("p"), a = txt("a","btn vide","Rappel à projeter en début de cours ↗"); a.href = c.rappel; a.target = "_blank"; a.rel = "noopener"; p.append(a); prep.append(p); }
  (c.preparation || []).forEach(t=>prep.append(txt("p",null,t)));
  (c.competences || []).forEach(t=>prep.append(txt("p","astuce",t)));
  const liste = $("conducteur-liste"); liste.replaceChildren();
  let cumul=0;
  // Pendant un cours collectif en cours, les moments déjà passés sont cochés aussi (Vincent, 07/12/2026 : « je ne vois
  // pas les petites coches »), le moment courant porte « ← en cours ».
  const enCoursI = SEQ.etat && !SEQ.apercu && !c.projete ? Number(SEQ.etat.i) : -1;
  const atteint = enCoursI >= 0 ? enCoursI - 1 : repereAtteint();
  c.moments.forEach((m,i)=>{
    const debut=cumul;cumul+=m.min||0;
    const li = txt("li"), b = txt("button","btn vide",(i <= atteint ? "✓ " : "")+m.titre+" · ≈"+(m.min||0)+" min · repère "+debut+"–"+cumul+" min");
    if(i === enCoursI) b.setAttribute("aria-current","step");
    if(i <= atteint) li.classList.add("fait");
    b.type="button"; b.addEventListener("click",()=>{ if(!SEQ.apercu && (c.projete || !seanceOuverte())) repeter(i); else allerA(i); }); li.append(b);
    if(i === enCoursI) li.append(txt("span","repere-ici","← en cours"));
    else if(i === atteint && enCoursI < 0) li.append(txt("span","repere-ici","← arrêté ici"+(SEQ.repere.quand ? " · "+jourRepere() : "")));
    if(m.type === "atelier") li.append(txt("p","atelier-note","Les élèves travaillent seuls dans leur fiche pendant cette étape."));
    (m.lignes || []).forEach(t=>li.append(txt("p",null,duJour(t))));
    if(m.reponse) li.append(txt("p","astuce","Réponse : "+m.reponse));
    (m.questions || []).forEach(t=>li.append(txt("p",null,"À demander : "+t)));
    if(m.code) li.append(txt("pre","programme-projete",m.code));
    if(m.trace) li.append(tableTrace(m.trace));
    if(m.exemple) li.append(txt("p",null,m.exemple));
    li.append(notesProf(m));
    if(m.blocs){
      const liens = txt("p",null,"Fiche élève : ");
      liens.append(lienBloc(m.blocs[0],"bloc "+m.blocs[0]));
      if(m.blocs[1]!==m.blocs[0]) liens.append(" à ", lienBloc(m.blocs[1],"bloc "+m.blocs[1]));
      li.append(liens);
    }
    liste.append(li);
  });
  // La dernière étape de tout cours collectif (Vincent, 07/12/2026 : « lancer le mot croisé à la fin des séquences,
  // après le journal de classe ») : le journal, puis la révision de la leçon ouverte sur les postes. Pas un moment du
  // conducteur : rien ne change dans sequences.json ni sur le serveur ; « Ouvrir un lien » fait le reste.
  if(!c.projete) liste.append(etapeRevisions());
}
function etapeRevisions(){
  const li = txt("li","etape-revisions"), R = typeof Rituel === "object" ? Rituel : null;
  li.append(txt("p",null,"Fin du cours : le journal de classe, puis les révisions sur les postes."));
  const b = (t, f, titre) => { const x = txt("button","btn vide",t); x.type = "button"; x.title = titre; x.addEventListener("click", f); li.append(x, " "); return x; };
  if(R && R.ouvreFin) b("📓 Journal de classe", ()=>R.ouvreFin(), "Le journal au tableau et sur les postes, puis les mots croisés (comme le bouton du bandeau)");
  // Lue au clic : la liste des grilles arrive après le premier dessin du déroulé.
  const go = b("🧩 Mots croisés / révisions sur les postes", ()=>{
    const act = R && R.activiteDuCours ? R.activiteDuCours() : null;
    if(!act){ erreur(new Error("Pas de mots croisés ni de révision pour cette leçon : chacun reprend son travail.")); return; }
    const cl = [choisie().classe, ...classesSuivies()].filter((x, i, l)=>x && l.indexOf(x) === i);
    if(!cl.length){ erreur(new Error("Choisis d'abord la séance de la classe.")); return; }
    go.disabled = true;
    Promise.all(cl.map(n=>serveurCl("ouvrirLien", n, R.BASE + act.chemin)))
      .then(()=>{ go.textContent = "✓ " + act.titre + " ouverts sur les postes (" + cl.join(", ") + ")"; }, e=>{ go.disabled = false; erreur(e); });
  }, "Ouvre les mots croisés de la leçon (sinon sa révision) sur chaque poste de la classe, à côté du cours, jusqu'à la sonnerie, comme « Ouvrir un lien »");
  // Vincent, 07/12/2026 : « qu'ils soient tous actifs ». Chacun remplit la grille sur son poste, le tableau montre celle
  // de la classe qui se remplit (pas-a-pas/mots-croises-ensemble.js).
  // Vincent, 13/12/2026 (soir) : plus d'alternance décidée par le serveur ; le bouton ouvre la liste des jeux (l'espace
  // jeux du bandeau, en fenêtre) et le professeur choisit. Pas de bouton de plus.
  b("🎲 Le jeu de fin, ensemble", ()=>{
    const cl = [choisie().classe, ...classesSuivies()].filter((x, i, l)=>x && l.indexOf(x) === i);
    if(!cl.length){ erreur(new Error("Choisis d'abord la séance de la classe.")); return; }
    ouvreJeux(cl);
  }, "La liste des jeux de la classe : les mots croisés de la leçon (et des autres), le plateau ; un clic l'ouvre sur les postes");
  return li;
}
/* ===== L'espace jeux (Vincent, 13/12/2026) =====
   « Une fois qu'on a choisi la classe, il y aurait le mode séance et, en dessous, les jeux tous ensemble : je clique
   dessus, automatiquement ça ferme la séance. » Une seule liste, au bandeau sous ▶ Démarrer et derrière « 🎲 Le jeu de
   fin, ensemble » du déroulé : plus d'alternance décidée par le serveur, le professeur choisit. Prêts : une grille de
   mots croisés par leçon du niveau de la classe (celle de la leçon en tête) et le plateau. Bientôt : la banque de jeux
   (pas-a-pas/jeux.json), grisée tant qu'un jeu n'est pas construit.
   Le jeu s'affiche par-dessus la fiche de l'élève (moment() le joint à sa réponse) : la fiche doit rester ouverte.
   Donc « fermer la séance » veut dire ici arrêter le déroulé (son repère est gardé), pas « Fin de séance », qui
   renverrait les postes au portail, où aucun jeu n'arrive. Sans séance en cours, le clic démarre d'abord la leçon. */
const JEUX = { liste: null, grilles: null, charge: null };
const SITE_JEUX = "https://root75.github.io/campin-public/";
function chargeJeux(){
  if(JEUX.charge || typeof fetch !== "function") return JEUX.charge;
  const lis = u => fetch(u).then(r=>r.ok ? r.json() : Promise.reject(new Error(u)));
  JEUX.charge = Promise.all([lis(SITE_JEUX + "pas-a-pas/jeux.json?v=" + Date.now().toString(36).slice(0, -4)), lis(SITE_JEUX + "mots-croises/grilles.json")])
    .then(([j, g])=>{ JEUX.liste = j.jeux || []; JEUX.grilles = g.grilles || {}; signatureBandeau = null; dessineBandeau(true); })
    .catch(()=>{ JEUX.charge = null; });
  return JEUX.charge;
}
const niveauClasse = c => Number(String(c || "").charAt(0)) || 0;
/* Les jeux prêts pour ces classes : [{ type, id, titre, icone, note }], la grille de la leçon en tête. */
function jeuxPrets(classes, cours){
  const niv = niveauClasse(classes[0]), g = JEUX.grilles || {};
  const R = typeof Rituel === "object" ? Rituel : null, ids = Object.keys(g);
  const dela = R && R.grilleDe && cours ? R.grilleDe(cours, ids) : "";
  const mc = ids.filter(k=>!niv || Number(g[k].niveau) === niv).sort((a, b)=>(b === dela) - (a === dela))
    .map(k=>({ type:"mc", id:k, titre:g[k].titre, icone:"🧩", note:"Mots croisés · " + (g[k].sujet || "") + (k === dela ? " · la leçon du jour" : "") }));
  // Un jeu « quiz » (jeux/quiz/quiz.json) ; « niveaux » le réserve à certaines années (le quiz Python aux 3e).
  const autres = (JEUX.liste || []).filter(j=>j.pret && (!j.niveaux || !niv || j.niveaux.includes(niv))).map(j=>({ type:j.lien ? "lien" : j.quiz ? "quiz" : j.id, id:j.id, quiz:j.quiz || "", titre:j.titre, icone:j.icone || "🎲",
    lien: j.lien ? (/^https:\/\//.test(j.lien) ? j.lien : SITE_JEUX + j.lien) : "", note:j.titre + " · " + (j.duree || "") + (j.lien ? " · s'ouvre sur les postes comme « Ouvrir un lien »" : "") }));
  return { mc, autres, dela };
}
/* La liste, au bandeau ou dans la fenêtre du déroulé. lancer(jeu, bouton) fait le reste. */
function listeJeux(classes, cours, lancer){
  const z = txt("div", "bd-jeux");
  if(!JEUX.liste){ chargeJeux(); z.append(txt("span", "bd-note", "Chargement des jeux…")); return z; }
  const p = jeuxPrets(classes, cours), prets = txt("div", "bd-grp");
  [...p.mc, ...p.autres].forEach(j=>{
    const b = bouton(j.icone + " " + j.titre, j.type === "mc" && j.id !== p.dela ? "vide" : "", ()=>lancer(j, b), j.note);
    prets.append(b);
  });
  z.append(etiquette("🎲 Jeux · un clic : le déroulé s'arrête, le jeu s'ouvre sur les postes", prets));
  const bientot = (JEUX.liste || []).filter(j=>!j.pret);
  if(bientot.length){
    const l = txt("div", "bd-bientot");
    bientot.forEach(j=>{ const s = txt("span", "bd-jeu-bientot", j.titre); s.title = "Bientôt · " + (j.duree || ""); l.append(s); });
    z.append(etiquette("Bientôt (" + bientot.length + ")", l));
  }
  return z;
}
/* Lance le jeu sur les postes de ces classes. avant() : ce qui met les fiches devant les élèves (démarrer la leçon),
   ou rien si la séance tourne déjà. */
async function lanceJeu(j, classes, b, avant){
  const cl = classes.filter((x, i, l)=>x && l.indexOf(x) === i);
  if(!cl.length){ erreur(new Error("Choisis d'abord la classe.")); return; }
  const enc = classesEnCours(), cours = $("cours").value;
  if(enc.length && !confirm("Arrêter le déroulé de " + enc.join(" + ") + " et lancer « " + j.titre + " » sur les postes ? L'étape atteinte est gardée.")) return;
  if(b) b.disabled = true;
  try{
    if(enc.length){
      if(SUIVI) await Promise.all(enc.map(c=>serveur("arreterSequence", cours, c)));
      SEQ.etat = null; dessineEtatSeq();
    } else if(avant && j.type !== "lien") await avant();
    // Un jeu qui est une page (« lien » dans jeux.json) : « Ouvrir un lien » sur chaque classe, rien d'autre. La page se
    // charge seulement sur les postes, au lancement ; le tableau n'en porte que le nom.
    if(j.type === "lien"){
      // Une page de ce site porte la clé du jour (jeux/garde.js) : sans elle, la page reste fermée (Vincent, 15/12/2026).
      const adresse = j.lien.indexOf(SITE_JEUX) === 0 ? j.lien + (j.lien.includes("?") ? "&" : "?") + "cle=" + cleJeuxJour() : j.lien;
      await Promise.all(cl.map(c=>serveurCl("ouvrirLien", c, adresse)));
      if(j.lien.indexOf(SITE_JEUX) === 0) cadenasJeu(cl, cours);
      if(b) b.textContent = "✓ " + j.icone + " " + j.titre + " ouvert sur les postes (" + cl.join(", ") + ")";
      fermeJeux(); return;
    }
    // Un seul jeu à la fois sur les postes (relancer le même jeu garde sa partie : on n'arrête que les autres).
    const arrets = { mc:"arreterMotsCroises", plateau:"arreterPlateau", quiz:"arreterQuiz" };
    await Promise.all(Object.keys(arrets).filter(k=>k !== j.type).map(k=>serveurCl(arrets[k], cl).catch(()=>{})));
    if(window.Plateau) Plateau.ferme();
    if(window.MotsCroisesEnsemble) MotsCroisesEnsemble.ferme();
    if(window.Quiz) Quiz.ferme();
    if(j.type === "mc"){
      if(!window.MotsCroisesEnsemble) throw new Error("Les mots croisés ne se sont pas chargés : recharge le tableau (F5).");
      const parties = await serveurCl("motsCroisesEnsemble", cl, j.id), servies = Object.keys(parties || {});
      if(!servies.length) throw new Error("Aucune classe servie.");
      MotsCroisesEnsemble.ouvre({ classes: servies, grille: j.id, base: SITE_JEUX, serveur: serveurCl, erreur });
    } else if(j.type === "plateau"){
      await chargePlateau();
      const parties = await serveurCl("plateauEnsemble", cl, "lancer"), servies = Object.keys(parties || {});
      if(!servies.length) throw new Error("Aucune classe servie.");
      // Deux classes lancées ensemble peuvent partager le même numéro de partie.
      Plateau.tableau({ classes: servies, serveur: serveurCl, erreur,
        signaleClan: SUIVI && servies.length === 1 ? envoieSignal : null });
    } else if(j.type === "quiz"){
      // Le quiz de la classe (Vincent, 14/12/2026) : quiz.js n'est chargé qu'ici, au premier lancement.
      await chargeQuiz();
      // Le même quiz déjà en cours (fenêtre réduite pour revoir le tableau) : on y revient, sans remettre les points à zéro.
      if(Quiz.reprend && Quiz.reprend(j.quiz)){ fermeJeux(); return; }
      if(!SUIVI) await Quiz.charge();
      const parties = await serveurCl("quizEnsemble", cl, j.quiz), servies = Object.keys(parties || {});
      if(!servies.length) throw new Error("Aucune classe servie.");
      Quiz.tableau({ classes: servies, quiz: j.quiz, titre: j.titre, serveur: serveurCl, erreur });
    } else throw new Error("« " + j.titre + " » n'est pas encore construit.");
    cadenasJeu(cl, cours);
    fermeJeux();
  }catch(e){ erreur(e); }
  finally{ if(b) b.disabled = false; }
}
/* Le cadenas d'office pendant un jeu (Vincent, 15/12/2026 : « on va mettre d'office le cadenas dès qu'on est en mode
   jeu, c'est collectif, on est ensemble ») : les postes de la classe restent sur la fiche (ou la page du jeu, sur ce
   site), comme avec 🔒 Cadenas du bandeau, jusqu'à la sonnerie. Un site extérieur (OpenGuessr) n'en a pas : il serait bloqué. */
function cadenasJeu(cl, cours){
  if(!cours) return;
  Promise.all(cl.map(c=>serveurCl("cadenasSonnerie", c, cours).catch(e=>/cadenasSonnerie/.test(String(e && e.message || e)) ? serveurCl("modeCours", c, cours, 50) : Promise.reject(e))))
    .then(r=>{ if(typeof dessineClasses === "function" && r.length) dessineClasses(r[r.length - 1]); }, erreur);
}
/* La clé du jour des pages de jeu, calculée comme jeux/garde.js (cleJour) : une page lancée hier ne s'ouvre plus. */
function cleJeuxJour(){
  let j; try { j = new Intl.DateTimeFormat("fr-CA", { timeZone:"Europe/Brussels" }).format(new Date()); } catch(e){ j = new Date().toISOString().slice(0, 10); }
  const s = "campin-jeux|" + j; let h = 2166136261;
  for(let i = 0; i < s.length; i++){ h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
  return h.toString(36);
}
let quizOutil = null;
/* Le plateau (300 Ko) n'est chargé qu'au premier lancement, comme le quiz : le tableau s'ouvre plus vite (19/12/2026). */
let plateauOutil = null;
function chargePlateau(){
  if(window.Plateau) return Promise.resolve();
  return plateauOutil || (plateauOutil = new Promise((oui, non)=>{ const x = document.createElement("script");
    x.src = SITE_JEUX + "pas-a-pas/plateau.js?v=escales-20261226-clans-20261227"; x.onload = oui; x.onerror = ()=>{ plateauOutil = null; non(new Error("Le plateau ne se charge pas : recharge le tableau (F5).")); }; document.head.append(x); }));
}
function chargeQuiz(){
  if(window.Quiz) return Promise.resolve();
  return quizOutil || (quizOutil = new Promise((oui, non)=>{ const x = document.createElement("script");
    x.src = SITE_JEUX + "pas-a-pas/quiz.js?v=quiz-20261214"; x.onload = oui; x.onerror = ()=>{ quizOutil = null; non(new Error("Le quiz ne se charge pas : recharge le tableau (F5).")); }; document.head.append(x); }));
}
/* La même liste en fenêtre, pour « 🎲 Le jeu de fin, ensemble » du déroulé (séance en cours). */
function ouvreJeux(classes){
  fermeJeux(); chargeJeux();
  const fond = txt("div", "jeux-fond"); fond.id = "jeux-fenetre"; fond.setAttribute("role", "dialog"); fond.setAttribute("aria-label", "Jeux de la classe");
  const boite = txt("div", "jeux-boite"), tete = txt("div", "jeux-tete");
  tete.append(txt("h2", null, "🎲 Le jeu de fin · " + classes.join(" + ")), bouton("✕ Fermer", "vide", fermeJeux));
  const corps = txt("div");
  const dessine = ()=>corps.replaceChildren(listeJeux(classes, $("cours").value, (j, b)=>lanceJeu(j, classes, b, null)));
  dessine(); if(!JEUX.liste && JEUX.charge) JEUX.charge.then(()=>{ if(fond.isConnected) dessine(); });
  boite.append(tete, corps); fond.append(boite);
  fond.addEventListener("click", e=>{ if(e.target === fond) fermeJeux(); });
  document.body.append(fond);
}
function fermeJeux(){ const f = $("jeux-fenetre"); if(f) f.remove(); }
function tableTrace(lignes){
  const table = txt("table","trace-projetee");
  lignes.forEach((ligne,i)=>{ const tr=txt("tr"); ligne.forEach(t=>tr.append(txt(i ? "td" : "th",null,t))); table.append(tr); });
  return table;
}
/* Le cours collectif de la classe de la séance choisie : chaque classe a le sien. */
let demandeSequence = 0;
function chargeSequence(frais = false){
  const demande = ++demandeSequence;
  SEQ.contenu = null; SEQ.etat = null; SEQ.repere = null; dessineEtatSeq();
  serveur("sequence", $("cours").value, frais, choisie().classe).then(r=>{ if(demande !== demandeSequence) return; SEQ.contenu = avecDeroules(r.sequence); SEQ.etat = r.etat; SEQ.repere = r.repere || null; dessineEtatSeq(); }).catch(e=>{ if(demande === demandeSequence) erreur(e); });
}

/* Co-enseignement (Vincent, 01/12/2026) : le cours collectif pilote aussi les classes cochées dans « Voir aussi » dont
   la séance de ce cours est en cours. Un appel piloter() par classe, le serveur ne change pas. Sans cela, ces élèves
   n'ont ni les écrans collectifs ni l'arrêt de la fiche au bloc de l'atelier. Les réponses projetées (mots, vote)
   restent celles de la classe choisie. */
const classesSuivies = () => SEQ.apercu || !SUIVI ? [] : autresSeances().filter(s=>!s.sansSeance && enCours(s, SEANCES.indexOf(s))).map(s=>s.classe);
function allerA(i, phase, nouvelle){
  const n = SEQ.contenu.moments.length;
  if(i < 0 || i >= n) return;
  const cours = $("cours").value;
  serveur("piloter", cours, i, phase || "", !!nouvelle, choisie().classe).then(e=>{
    classesSuivies().forEach(c=>serveur("piloter", cours, i, phase || "", !!nouvelle, c).catch(erreur));
    if(!SEQ.etat || e.i !== SEQ.etat.i || nouvelle){ SEQ.depuis = Date.now(); SEQ.montre = false; SEQ.choisi = null; SEQ.rep = null; }
    SEQ.etat = e; if(!SEQ.apercu) SEQ.repere = { i:e.i, quand:e.activite || Date.now() }; if(!SEQ.apercu) dessineEtatSeq(); ouvreProjection();
    const s = choisie(); if(!SEQ.apercu && s.plafond){ delete s.plafond; delete s.messagePlafond; dessinePlafond(); }   // piloter() a levé le blocage
  }).catch(erreur);
}
function ouvreProjection(){
  $("projection").hidden = false; document.body.style.overflow = "hidden";
  const cle = cleProf()+":"+SEQ.etat.lance+":"+SEQ.etat.i;
  if(!SEQ.depuis || cle!==SEQ.horloge) SEQ.depuis = Date.now();
  SEQ.horloge = cle;
  if(!SUIVI && !SEQ.apercu && choisie().classe){
    try { localStorage.setItem(cleProf(),JSON.stringify({i:SEQ.etat.i,titre:momentCourant().titre})); } catch(e){}
  }
  document.querySelector(".page").inert = true;
  dessineEtatSeq(); scene(); rafraichitReponses();
  clearInterval(SEQ.minuterie);
  SEQ.minuterie = setInterval(()=>{ chrono(); rafraichitReponses(); }, 3000);
}
function fermeProjection(){
  if(SUIVI && !confirm("Le tableau de bord affiche les noms et le suivi individuel. As-tu coupé la projection de l’écran partagé ?")) return;
  document.querySelector(".page").inert = false;
  $("scene").querySelectorAll(".repere-prof").forEach(pli=>pli.open=false);
  $("projection").hidden = true; document.body.style.overflow = "";
  clearInterval(SEQ.minuterie);
  if(document.fullscreenElement) document.exitFullscreen().catch(()=>{});
  if(SEQ.apercu) finRepetition();
}
const momentCourant = () => SEQ.contenu.moments[SEQ.etat.i];
/* Le moment dont on lit les réponses : le tri range les mots récoltés plus tôt. */
const momentLu = () => { const m = momentCourant(); return m.type === "tri" ? m.source : ["mots","vote"].includes(m.type) ? SEQ.etat.i : null; };

/* Toutes les 3 s en projection, mais pas tant que la réponse précédente n'est pas revenue, ni onglet caché. */
function rafraichitReponses(){
  /* Une lecture sans réponse ne bloque pas les suivantes (2F, 10/12/2026 : le compteur restait sur « … » jusqu'au F5).
     google.script.run n'a pas de délai : un appel perdu ne rappelle jamais. Passé 15 s, on relance ; la réponse
     tardive de l'ancien appel est ignorée (jeton). */
  if(!SEQ.etat || $("projection").hidden || document.hidden || (SEQ.lecture && Date.now() - SEQ.lecture < 15000)) return;
  const i = momentLu(); if(i == null) return;
  const avant = SEQ.etat.i, jeton = SEQ.lecture = Date.now();
  /* Cours commun (2B + 2E, Vincent 08/12/2026) : chaque classe a sa séance ; la mise en commun additionne leurs réponses. */
  // La classe affichée d'abord, même vide (le serveur prend alors la classe pilotée), puis les autres classes de l'heure.
  const ch = choisie().classe, cl = [ch, ...classesSuivies().filter((x, k, l)=>x && x !== ch && l.indexOf(x) === k)];
  Promise.all(cl.map((c, k)=>{ const p = serveur("reponses", $("cours").value, i, c); return k ? p.catch(()=>null) : p; }))   // une autre classe en panne ne bloque pas la première
    .then(rs=>{ rs = rs.filter(Boolean); if(SEQ.lecture === jeton && SEQ.etat && SEQ.etat.i === avant){ SEQ.rep = fusionReponses(rs); scene(); } }).catch(e=>{ if(SEQ.lecture === jeton) erreur(e); }).finally(()=>{ if(SEQ.lecture === jeton) SEQ.lecture = 0; });
}
function fusionReponses(rs){
  if(rs.length === 1) return rs[0];
  const mots = {}, votes = [];
  rs.forEach(r=>{
    (r.mots || []).forEach(m=>{ const x = mots[m.cle] || (mots[m.cle] = { cle:m.cle, texte:m.texte, n:0 }); x.n += m.n; });
    (r.votes || []).forEach((c, k)=>{ if(!c) return; const t = votes[k] || (votes[k] = []); c.forEach((n, j)=>{ if(n) t[j] = (t[j] || 0) + n; }); });
  });
  return { maintenant: Math.max(...rs.map(r=>r.maintenant || 0)), repondants: rs.reduce((a, r)=>a + (r.repondants || 0), 0),
    mots: Object.values(mots).sort((a, b)=>b.n - a.n || a.cle.localeCompare(b.cle)), votes };
}

function chrono(){
  const m = momentCourant(), s = Math.floor((Date.now() - SEQ.depuis)/1000);
  const c = $("seq-chrono");
  c.textContent = Math.floor(s/60) + ":" + String(s%60).padStart(2,"0") + (m.min ? " / ≈" + m.min + " min" : "");
  const ecart = s - m.min*60;
  c.classList.toggle("depasse", ecart>0 && !!m.min);
  if(m.min) c.textContent += ecart>0 ? " · +"+Math.ceil(ecart/60)+" min" : " · reste "+Math.ceil(-ecart/60)+" min";
}

/* L'action propre au moment, dans la barre du bas. */
function action(){
  const m = momentCourant(), a = $("seq-action"), ph = SEQ.etat.phase;
  let t = "", f = null;
  if(m.type === "mots" && !SEQ.montre){ t = "Montrer les mots"; f = ()=>{ SEQ.montre = true; scene(); }; }
  // Corriger une feuille ensemble : la question projetée, un élève tiré au sort répond, puis la réponse s'affiche.
  if(m.type === "ecran" && m.reponse && !SEQ.montre){ t = "Montrer la réponse"; f = ()=>{ SEQ.montre = true; scene(); }; }
  if(m.type === "vote" && ph === "ouvert"){ t = "Clore le vote"; f = ()=>allerA(SEQ.etat.i, "clos"); }
  if(m.type === "vote" && ph === "clos"){ t = m.situations.some(s => s.bonne != null) ? "Montrer la bonne réponse" : "Montrer la mise en commun"; f = ()=>allerA(SEQ.etat.i, "corrige"); }
  if(m.saisie){   // réponse écrite (saisie « texte ») : afficher, clore, corriger
    if(ph === 'corrige'){ t=''; f=null; }
    else if(ph === 'clos'){ t='Corriger ensemble'; f=()=>allerA(SEQ.etat.i,'corrige'); }
    else if(SEQ.montre){ t='Clore les réponses'; f=()=>allerA(SEQ.etat.i,'clos'); }
    else { t='Afficher les réponses'; f=()=>{ SEQ.montre=true; scene(); }; }
  }
  a.hidden = !f; a.textContent = t; a.onclick = f;
}

/* « Aussi sur les postes » : ce qui est projeté part aussi vers les postes des élèves (cours à distance, ou élève
   qui voit mal le tableau). Exactement l'écran projeté, rien de plus : les mots seulement une fois montrés, sans les
   mots masqués ; les barres seulement une fois le vote clos. Éteint, les postes ne reçoivent rien.
   Le choix est gardé sur ce navigateur ; allumé par défaut (Vincent, 24/11/2026). */
const PARTAGE = { actif: true, dernier: "" };
try { PARTAGE.actif = localStorage.getItem("pas-a-pas-partage") !== "non"; } catch(e){}
function communCourant(){
  if(!PARTAGE.actif || !SEQ.etat) return null;
  const m = momentCourant(), r = SEQ.rep, ph = SEQ.etat.phase || "", c = { i: SEQ.etat.i, phase: ph };
  const masques = litSeq("masques", []), visibles = r ? r.mots.filter(x=>!masques.includes(x.cle) && garde(m, x)) : [];
  const mot = x => ({ texte: x.texte, n: x.n });
  if(m.type === "ecran" && !m.visuel && !SEQ.contenu.ecransSurPostes)
    c.ecran = { lignes: (m.lignes || []).map(l => duJour(l, lancement())), questions: m.questions || [], paires: m.paires || [], exemple: m.exemple || "" };
  if(m.type === "mots" && SEQ.montre && r) c.mots = visibles.map(mot);
  if(m.type === "tri" && r){
    const place = litSeq("tri", {});
    c.tri = { reserve: visibles.filter(x=>place[x.cle] == null).map(mot),
      colonnes: m.colonnes.map((titre, k)=>({ titre, mots: visibles.filter(x=>place[x.cle] === k).map(mot) })) };
  }
  if(m.type === "vote" && ph !== "ouvert" && r) c.votes = m.situations.map((_, k)=>m.choix.map((_, j)=>(r.votes[k] || [])[j] || 0));
  return c;
}
function pousseCommun(){
  if(!SEQ.etat || SEQ.apercu) return;
  // Un serveur pas encore republié ne connaît pas partagerCommun : on se tait.
  if(SUIVI && typeof google.script.run.partagerCommun !== "function") return;
  const snap = communCourant(), cle = $("cours").value + "|" + choisie().classe + "|" + SEQ.etat.lance + "|" + JSON.stringify(snap);
  if(cle === PARTAGE.dernier) return;
  PARTAGE.dernier = cle;
  serveur("partagerCommun", $("cours").value, choisie().classe, snap).catch(()=>{ PARTAGE.dernier = ""; });
  classesSuivies().forEach(c=>serveur("partagerCommun", $("cours").value, c, snap).catch(()=>{}));
}
/* L'interrupteur vit dans la barre de commande de la projection ; posé ici pour qu'une page gardée en cache l'ait aussi. */
function interrupteurPartage(){
  if($("seq-partage") || !$("seq-action")) return;
  const l = txt("label", "partage"), cb = txt("input"); cb.type = "checkbox"; cb.id = "seq-partage"; cb.checked = PARTAGE.actif;
  l.title = "Ce qui est projeté s’affiche aussi sur les postes des élèves. Décoche pour garder tous les regards au tableau.";
  cb.addEventListener("change", ()=>{ PARTAGE.actif = cb.checked; try { localStorage.setItem("pas-a-pas-partage", cb.checked ? "oui" : "non"); } catch(e){} pousseCommun(); });
  l.append(cb, document.createTextNode(" Aussi sur les postes"));
  $("seq-action").before(l);
}

function scene(){
  const m = momentCourant(), n = SEQ.contenu.moments.length, r = SEQ.rep;
  interrupteurPartage();
  if($("seq-partage")) $("seq-partage").parentElement.hidden = !!SEQ.contenu.projete;   // rien ne part aux postes
  const box = txt("div");
  if(SEQ.contenu.classe) box.classList.add(SEQ.contenu.classe);   // l'habillage du cours (sequences.json)
  // Un moment peut porter un « visuel » (Visuels[nom], chargé par la page) : il remplace ses lignes et sa correction,
  // qui en sont la version texte, lue si le visuel n'est pas chargé.
  const vis = m.visuel && window.Visuels && Visuels[m.visuel] ? Visuels[m.visuel]({ corrige: SEQ.etat.phase === "corrige" }) : null;
  box.append(txt("p","sur", m.titre));
  $("seq-ou").replaceChildren(...(SEQ.apercu && !SEQ.contenu.projete ? [txt("b","apercu-marque","Répétition — rien n’est envoyé, réponses fictives · ")] : []), txt("b",null,(SEQ.etat.i+1)+" / "+n+" · "+m.titre), " — "+(m.methode||""));
  $("seq-prec").disabled = SEQ.etat.i === 0;
  $("seq-suiv").disabled = SEQ.etat.i === n-1;
  if(vis && m.type === "ecran") box.append(...(m.question ? [txt("h2","grand",m.question)] : []), vis);
  if(!vis && (m.type === "ecran" || m.type === "fin" || m.type === "atelier")){
    if(m.bilanImposteur){
      const bilan = txt("div","moyen"), sortie = txt("p","reponse-projetee");
      const noms = ["Rappel","Mot de passe","Cadeau","Changement"];
      const champs = ["Séries complètes","Points","Verdicts justes",...noms.map(n=>"Oublis · "+n)].map(n=>{
        const label = txt("label",null,n+" "), input = document.createElement("input");
        input.type="number"; input.min="0"; input.style.cssText="width:5em;font:inherit;margin:0 .6em .4em 0";
        label.append(input); bilan.append(label); return input;
      });
      bilan.oninput=()=>{
        const [n,p,v,...oublis]=champs.map(c=>c.valueAsNumber);
        const manque=oublis.reduce((a,b)=>a+b,0), max=Math.max(...oublis);
        if(!n || champs.some(c=>!c.checkValidity() || !c.value) || v>4*n || max>n ||
           p<v+4*n-manque || p>v+8*n-manque){
          jauge.removeAttribute("value"); etatBouclier.textContent="";
          sortie.textContent="Complète les totaux et vérifie leur cohérence (0 si aucun oubli)."; return;
        }
        jauge.value=100*p/(12*n);
        etatBouclier.textContent="🛡 Protection de la classe · "+n+" séries complètes · objectif 80 %";
        sortie.textContent=(p*5>=48*n?"🎉 Objectif atteint ! Badge collectif « Gardiens de la classe » ":"Encore un effort ! ")+
          (100*p/(12*n)).toFixed(1)+" % · "+v+"/"+(4*n)+" verdicts justes · "+(2*n)+" pièges présentés · "+
          (max?"À revoir : "+noms.filter((_,i)=>oublis[i]===max).join(", ")+" ("+max+")":"Tous les indices repérés !");
      };
      const jauge=document.createElement("progress");
      jauge.max=100;
      jauge.style.cssText="width:100%;height:28px;accent-color:#078577";
      jauge.setAttribute("aria-label","Protection de la classe");
      const charger=txt("button","btn","Actualiser le bouclier");
      charger.type="button";
      const etatBouclier=txt("p","moyen");
      const secours=document.createElement("details");
      secours.append(txt("summary",null,"Totaux anonymes · saisie de secours"),bilan);
      charger.onclick=()=>{
        const series=(dernieresDonnees?.eleves||[]).map(e=>e.phrases?.[3]).filter(v=>/^Bouclier [01]{12}$/.test(v)).map(v=>v.slice(-12));
        if(!series.length){
          etatBouclier.textContent="Aucune série complète reçue. Actualise le suivi ou utilise les totaux de secours.";
          return;
        }
        const total=i=>series.filter(v=>v[i]==="1").length;
        const valeurs=[series.length,series.reduce((a,v)=>a+v.split("1").length-1,0),
          total(0)+total(3)+total(6)+total(9),...[1,4,7,10].map(i=>series.length-total(i))];
        champs.forEach((c,i)=>c.value=valeurs[i]);
        bilan.oninput();
      };
      box.append(etatBouclier,jauge,sortie,charger,secours);
      if(typeof dernieresDonnees!=="undefined" && dernieresDonnees && typeof contexteAffiche!=="undefined" && contexteAffiche===$("cours").value+":"+choisie().debut) charger.click();

    }
    (m.lignes||[]).forEach((l,k)=>box.append(txt(k ? "p" : "h2", k ? "moyen" : "grand", duJour(l, lancement()))));
    if(m.alerteMission){
      const enveloppe=txt("div",null,"✉  ALERTE   /   MISSION 03");
      enveloppe.style.cssText="background:#122e48;color:#b4f4dd;border-radius:16px;padding:24px;font:bold 1.3em system-ui;letter-spacing:.08em";
      const son=txt("button","btn","♫ Écouter le signal");
      son.type="button";
      son.onclick=()=>{
        const ctx=new AudioContext(), gain=ctx.createGain();
        gain.gain.value=.045;
        gain.connect(ctx.destination);
        [440,660,880].forEach((hz,i)=>{
          const o=ctx.createOscillator();
          o.frequency.value=hz;
          o.connect(gain); o.start(ctx.currentTime+i*.16); o.stop(ctx.currentTime+i*.16+.12);
          if(i===2) o.onended=()=>ctx.close();
        });
      };
      box.append(enveloppe,son);
      if(!matchMedia("(prefers-reduced-motion: reduce)").matches){
        enveloppe.animate([{transform:"perspective(500px) rotateX(-80deg)",opacity:0},{transform:"none",opacity:1}],{duration:670});
        [...box.querySelectorAll("h2,p")].forEach((l,i)=>l.animate([{opacity:0},{opacity:1}],{delay:400+i*480,duration:450,fill:"backwards"}));
      }
    }
    if(m.paires){ const g = txt("div","paires"); m.paires.forEach(([a,b])=>{ const c = txt("div","paire"); c.append(txt("b",null,a), txt("span",null,b)); g.append(c); }); box.append(g); }
    if(m.exemple && !m.trace) box.append(txt("p","exemple", m.exemple));   // avec un tableau (trace), l'exemple est la version texte des postes élèves
    if(m.reponse && SEQ.montre) box.append(txt("p","reponse-projetee", duJour(m.reponse, lancement())));
  }
  if(m.code) box.append(txt("pre","programme-projete",m.code));
  if(m.trace) box.append(tableTrace(m.trace));
  if(m.questions){
    const q = txt("div","questions-orales");
    m.questions.forEach(t=>q.append(txt("p",null,t))); box.append(q);
  }
  if(m.type === "atelier"){
    box.classList.add("atelier");
    if(m.blocs){
      const suivi = txt("div");
      suivi.id="suivi-atelier";
      if(!SEQ.apercu) box.append(suivi);
      const outils = txt("div","outils-atelier");
      const defi = txt("details");
      defi.append(txt("summary",null,"Défi facultatif"),txt("p",null,defiAtelier()));
      outils.append(lienBloc(m.blocs[0],"Aperçu du bloc "+m.blocs[0]),defi);
      box.append(outils);
    }
    const suite = SEQ.contenu.moments[SEQ.etat.i+1];
    if(suite) box.append(txt("p","suite-atelier","Ensuite · "+suite.titre));
  }
  if(m.type === "mots"){
    box.append(txt("h2","grand", m.question));
    if(m.saisie === 'texte'){   // la situation (ou son visuel), les champs à remplir, puis la correction
      if(vis) box.append(vis); else (m.lignes||[]).forEach(l=>box.append(txt('p','ecrire-situation',l)));
      if(m.champs && m.champs.length > 1) box.append(txt('p','ecrire-situation','À remplir : '+m.champs.join(' · ')));
      box.append(txt('p','moyen',SEQ.etat.phase==='corrige'?'ENSEMBLE — compare ta réponse à la correction.':SEQ.etat.phase==='clos'?'RÉPONSES FERMÉES — juste ou faux ? Explique avec la règle.':'À TOI D’ÉCRIRE — chacun seul, sur ton écran.'));
    }
    const masques = litSeq("masques", []);
    const mots = r ? r.mots.filter(x=>!masques.includes(x.cle) && garde(m, x)) : [];
    // Saisie écrite à plusieurs champs : l'ordre des champs (Salutation, Formule de fin, Signature), puis le
    // nombre d'élèves. Le serveur trie par nombre puis par ordre alphabétique (« Formule » avant « Salutation »).
    if(m.saisie === 'texte' && m.champs && m.champs.length > 1){
      const rang = x => { const k = m.champs.findIndex(c => x.texte.startsWith(c + ' :')); return k < 0 ? m.champs.length : k; };
      mots.sort((a, b) => rang(a) - rang(b) || b.n - a.n);
    }
    if(!SEQ.montre){
      box.append(txt("div","compteur", r ? r.repondants : "…"), txt("p","moyen", (r && r.repondants === 1 ? "élève a" : "élèves ont") + (m.saisie === "texte" ? " répondu. Écris ta réponse sur ton poste." : " répondu. Tape tes mots sur ton poste.")));
    } else {
      const max = Math.max(1, ...mots.map(x=>x.n)), nu = txt("div","nuage");
      if(!mots.length) nu.append(txt("p","moyen","Pas encore de mot."));
      mots.forEach(x=>{
        const s = habilleAppli(txt("span","mot", x.texte), x.texte, m); s.style.fontSize = "clamp(1.2rem," + (1.6 + 2.6*x.n/max).toFixed(2) + "vw,5rem)";
        if(x.n > 1) s.append(txt("sup",null,"×"+x.n));
        const k = txt("button","masquer","×"); k.type = "button"; k.title = "Masquer ce mot (il reste dans le Journal)";
        k.addEventListener("click", ()=>{ ecritSeq("masques", [...litSeq("masques", []), x.cle]); scene(); });
        s.append(k); nu.append(s);
      });
      box.append(nu);
    }
    // « On écrit ensemble » corrigé : la correction sous les réponses, qui restent visibles pour la discussion.
    if(m.saisie === 'texte' && SEQ.etat.phase === 'corrige' && !vis){ const c=txt('div','correction-texte'); (m.correction||[]).forEach(l=>c.append(txt('p',null,l))); box.append(c); }
  }
  if(m.type === "tri") box.append(tri(m, r));
  if(m.type === "vote") box.append(vote(m, r, SEQ.etat.phase));
  box.append(notesProf(m));
  const ancien = $("scene").querySelector(".repere-prof");
  const identifiant = cleProf()+":"+SEQ.etat.lance+":"+SEQ.etat.i+":"+SEQ.etat.phase;
  const meme = $("scene").dataset.moment===identifiant;
  const saisie = meme && ancien?.contains(document.activeElement) ? document.activeElement : null;
  if(meme && ancien && ancien.open) box.querySelector(".repere-prof").replaceWith(ancien);
  $("scene").dataset.moment=identifiant;
  if(typeof Rituel !== "undefined") Rituel.surScene(box, SEQ.etat.i, m);   // le journal du jour sous l'écran « Aujourd'hui » (rituel.js)
  $("scene").replaceChildren(box);
  if(!meme) $("scene").scrollTop=0;
  if(saisie?.isConnected) saisie.focus({preventScroll:true});
  actualiseAtelier();
  action(); chrono(); pousseCommun();
}

/* Un moment « applis » (Messagerie 01, 04/12/2026) : l'icône de l'appli devant son nom, dans le nuage et dans le tri
   qui range ces mots (messagerie/pas-a-pas/applis.js, chargé par la page). Sans applis.js, le nom seul. */
const momentApplis = m => !!(m && (m.applis || (m.type === "tri" && SEQ.contenu && (SEQ.contenu.moments[m.source] || {}).applis)));
/* Un moment « applis » ne montre que des applis de la liste : les mots d'une ancienne séance reprise (la récolte
   « Un e-mail, c'est… » avait le même numéro de moment) ou une réponse tapée à la main ne s'y glissent pas
   (Vincent, 04/12/2026 : « j'ai pour le moment les mots du dernier cours »). */
const garde = (m, x) => !momentApplis(m) || !window.Applis || !!Applis.cherche(x.texte);
const habilleAppli = (e, texte, m) => { if(momentApplis(m) && window.Applis) Applis.habille(e, texte); return e; };

/* Mise en commun : glisser un mot dans une colonne, ou cliquer le mot puis la colonne. */
function tri(m, r){
  const masques = litSeq("masques", []), place = litSeq("tri", {});
  const mots = r ? r.mots.filter(x=>!masques.includes(x.cle) && garde(m, x)) : [];
  const ranger = (cle, col) => { const p = litSeq("tri", {}); if(col == null) delete p[cle]; else p[cle] = col; ecritSeq("tri", p); SEQ.choisi = null; scene(); };
  const jeton = x => {
    const j = habilleAppli(txt("button","jeton"+(SEQ.choisi === x.cle ? " choisi" : ""), x.texte), x.texte, m); j.type = "button"; j.draggable = true;
    j.addEventListener("dragstart", e=>{ e.dataTransfer.setData("text/plain", x.cle); });
    j.addEventListener("click", e=>{ e.stopPropagation(); SEQ.choisi = SEQ.choisi === x.cle ? null : x.cle; scene(); });
    return j;
  };
  const cible = (zone, col) => {
    zone.addEventListener("dragover", e=>{ e.preventDefault(); zone.classList.add("cible"); });
    zone.addEventListener("dragleave", ()=>zone.classList.remove("cible"));
    zone.addEventListener("drop", e=>{ e.preventDefault(); ranger(e.dataTransfer.getData("text/plain"), col); });
    zone.addEventListener("click", ()=>{ if(SEQ.choisi) ranger(SEQ.choisi, col); });
  };
  const t = txt("div","tri"), res = txt("div","reserve");
  const libres = mots.filter(x=>place[x.cle] == null);
  if(!libres.length) res.append(txt("span","maj", mots.length ? "Tous les mots sont rangés." : "Pas de mot récolté."));
  libres.forEach(x=>res.append(jeton(x)));
  cible(res, null);
  const cols = txt("div","colonnes");
  m.colonnes.forEach((c,k)=>{
    const z = txt("div","colonne"+(m.colonnes.length === 3 && k === 1 ? " milieu" : "")), l = txt("div","liste");
    z.append(txt("h3",null,c), l);
    mots.filter(x=>place[x.cle] === k).forEach(x=>l.append(jeton(x)));
    cible(z, k); cols.append(z);
  });
  t.append(res, cols);
  return t;
}

/* Vote : le nombre de votants pendant le vote, les barres après la clôture, la bonne réponse ensuite. */
/* Une seule situation : pas de numéro. Sans texte (un quiz : la question suffit), rien n'est affiché. */
function situationVote(texte, numero, seule){
  if(!$("cours").value.startsWith("python-")){ const p = txt("p","moyen",(seule ? "" : numero+". ")+(texte || "")); p.hidden = !texte; return p; }
  const zone = txt("div","situation");
  const pre = txt("pre","programme-projete");
  pre.append(txt("code",null,texte));
  zone.append(txt("p","moyen","Programme "+numero),pre);
  return zone;
}
function vote(m, r, phase){
  const z = txt("div","situations");
  z.append(txt("h2","grand", m.question));
  if(phase === "ouvert"){
    z.style.textAlign = "center";
    z.append(txt("div","compteur", r ? r.repondants : "…"), txt("p","moyen", (r && r.repondants === 1 ? "élève a" : "élèves ont") + " voté. Vote sur ton poste."));
    m.situations.forEach((s,k)=>z.append(situationVote(s.texte,k+1,m.situations.length===1)));
    return z;
  }
  m.situations.forEach((s,k)=>{
    const d = txt("div","situation"); d.append(situationVote(s.texte,k+1,m.situations.length===1));
    const c = (r && r.votes[k]) || [], tot = m.choix.reduce((a,_,j)=>a+(c[j]||0), 0), b = txt("div","barres"+(m.choix.some(ch=>ch.length>30) ? " longs" : ""));
    m.choix.forEach((ch,j)=>{
      const v = c[j] || 0, bon = phase === "corrige" && s.bonne === j;
      const l = txt("div","vb"+(bon ? " bonne" : "")), w = txt("div"), g = txt("div","jauge");
      g.style.width = (tot ? v/tot*100 : 0) + "%"; w.append(g);
      l.append(txt("span",null,(bon ? "✓ " : "")+ch), w, txt("span","num", v+(tot ? " · "+Math.round(v/tot*100)+" %" : "")));
      b.append(l);
    });
    d.append(b);if(phase === "corrige" && s.explication)d.append(txt("p","moyen",s.explication));z.append(d);
  });
  return z;
}

$("seq-prec").addEventListener("click", ()=>allerA(SEQ.etat.i-1));
$("seq-suiv").addEventListener("click", ()=>allerA(SEQ.etat.i+1));
$("seq-tableau").addEventListener("click", fermeProjection);
$("seq-plein").addEventListener("click", ()=>document.fullscreenElement ? document.exitFullscreen() : $("projection").requestFullscreen().catch(()=>{}));
/* Clavier et télécommande de présentation (elle envoie Page suivante / Page précédente). */
document.addEventListener("keydown", e=>{
  if(TIRAGE.ouvert || $("projection").hidden || e.target.closest("input,select,textarea")) return;
  if(e.key === "t" || e.key === "T"){ e.preventDefault(); ouvreTirage(); return; }
  if(["ArrowRight","PageDown"].includes(e.key) || (e.key === " " && e.target === document.body)){ e.preventDefault(); allerA(SEQ.etat.i+1); }
  else if(["ArrowLeft","PageUp"].includes(e.key)){ e.preventDefault(); allerA(SEQ.etat.i-1); }
  else if(e.key === "f" || e.key === "F") $("seq-plein").click();
});

$("conducteur-actualiser").addEventListener("click",()=>chargeSequence(true));

/* ===== Tirage au sort : un élève, nommé au projecteur (Vincent, 01/12/2026) =====
   « Toujours, c'est nous qui donnons le nom de l'élève. » Le tirage sert là où personne ne se déplace : qui répond.
   Les élèves : ceux des classes affichées (la séance choisie et « Voir aussi »), d'après « Mes cours » (CL.eleves),
   présents ou non : « Absent » sort un élève de la ronde du jour. Une ronde : personne n'est tiré deux fois avant que
   tous soient passés. Tout reste sur ce poste : rien ne part au serveur, rien n'est écrit au Journal. */
const TIRAGE = { ouvert: false, eleve: null, minuterie: 0 };
/* La ronde, sans la page : `ronde` = { passes, absents } (des adresses). Rend l'élève tiré et la ronde suivante.
   Tous passés : on recommence, sans redonner tout de suite le dernier. */
function tireEleve(eleves, ronde, hasard = Math.random){
  const absents = (ronde && ronde.absents) || [], presents = eleves.filter(e=>!absents.includes(e.email));
  if(!presents.length) return { eleve: null, ronde: { passes: [], absents } };
  let passes = ((ronde && ronde.passes) || []).filter(m=>presents.some(e=>e.email === m));
  let reste = presents.filter(e=>!passes.includes(e.email));
  if(!reste.length){ const dernier = passes[passes.length-1]; passes = []; reste = presents.length > 1 ? presents.filter(e=>e.email !== dernier) : presents; }
  const eleve = reste[Math.min(reste.length-1, Math.floor(hasard()*reste.length))];
  return { eleve, ronde: { passes: passes.concat(eleve.email), absents } };
}
const classesTirage = () => classesDevant();
const elevesTirage = () => { const cl = classesTirage(); return ((CL && CL.eleves) || []).filter(e=>cl.includes(e.classe)); };
const cleTirage = () => "tableau:tirage:" + new Date().toLocaleDateString("fr-BE") + ":" + classesTirage().slice().sort().join("+");
const litRonde = () => { try { return JSON.parse(localStorage.getItem(cleTirage())) || {}; } catch(e){ return {}; } };
const ecritRonde = r => { try { localStorage.setItem(cleTirage(), JSON.stringify(r)); } catch(e){} };
function styleTirage(){
  if($("style-tirage")) return;
  const st = txt("style"); st.id = "style-tirage";
  st.textContent = ".tirage{position:fixed;inset:0;z-index:40;background:var(--papier);color:var(--encre);display:grid;grid-template-rows:auto 1fr auto;justify-items:center;align-items:center;gap:12px;padding:24px;text-align:center}"
    + ".tirage .sur{font-weight:700;color:var(--doux);font-size:clamp(1.1rem,2.4vw,2rem);margin:0}"
    + ".tirage .prenom{font-family:var(--display);font-weight:800;font-size:clamp(3rem,13vw,13rem);line-height:1.05;margin:0;overflow-wrap:anywhere}"
    + ".tirage .prenom.roule{color:var(--doux)}"
    + ".tirage .qui{font-size:clamp(1rem,2vw,1.6rem);color:var(--doux);margin:0;min-height:1.4em}"
    + ".tirage .ligne{display:flex;flex-wrap:wrap;gap:10px;justify-content:center}"
    + ".tirage .btn{font-size:1.1rem;padding:8px 18px}";
  document.head.append(st);
}
function fermeTirage(){
  clearInterval(TIRAGE.minuterie); TIRAGE.ouvert = false; TIRAGE.eleve = null;
  if($("tirage")) $("tirage").remove();
}
function ouvreTirage(){
  styleTirage(); fermeTirage();
  const z = txt("section","tirage"); z.id = "tirage"; z.setAttribute("role","dialog"); z.setAttribute("aria-modal","true"); z.setAttribute("aria-label","Tirage au sort d’un élève");
  const sur = txt("p","sur","🎲 C’est à…"), prenom = txt("p","prenom","…"), qui = txt("p","qui"), ligne = txt("div","ligne");
  prenom.setAttribute("aria-live","assertive");
  const b = (t, cls, titre, f) => { const x = txt("button","btn "+cls,t); x.type = "button"; x.title = titre; x.addEventListener("click", f); ligne.append(x); return x; };
  const autre = b("🎲 Un autre", "", "Tirer un autre élève (Enter ou barre d’espace)", ()=>tirage());
  const absent = b("Absent", "vide", "Cet élève n’est pas là : il sort du tirage pour aujourd’hui", ()=>{
    if(!TIRAGE.eleve) return;
    const r = litRonde(); r.absents = [...(r.absents || []), TIRAGE.eleve.email]; r.passes = (r.passes || []).filter(m=>m !== TIRAGE.eleve.email); ecritRonde(r); tirage(); });
  b("Fermer", "vide", "Fermer le tirage (Esc)", fermeTirage);
  z.append(sur, prenom, qui, ligne);
  // En plein écran, seule la projection se voit : le tirage s'y pose.
  (document.fullscreenElement || document.body).append(z);
  TIRAGE.ouvert = true;
  function tirage(){
    clearInterval(TIRAGE.minuterie);
    const eleves = elevesTirage(), dit = prenoms(eleves), plusieurs = new Set(eleves.map(e=>e.classe)).size > 1;
    const t = tireEleve(eleves, litRonde());
    TIRAGE.eleve = t.eleve; absent.hidden = !t.eleve; autre.hidden = !t.eleve;
    if(!t.eleve){
      prenom.classList.remove("roule"); prenom.textContent = "—";
      qui.textContent = !classesTirage().length ? "Choisis d’abord une séance : le tirage prend les élèves de la classe affichée."
        : !eleves.length ? "Aucun élève connu dans " + classesTirage().join(" et ") + " : la liste est celle de l’onglet « Élèves »."
        : "Tous les élèves sont marqués absents aujourd’hui.";
      return;
    }
    ecritRonde(t.ronde);
    const montre = () => { prenom.classList.remove("roule"); prenom.textContent = dit(t.eleve);
      const presents = eleves.length - t.ronde.absents.filter(m=>eleves.some(e=>e.email === m)).length;
      qui.textContent = (plusieurs ? t.eleve.classe + " · " : "") + t.ronde.passes.length + " sur " + presents + (t.ronde.passes.length > 1 ? " sont passés" : " est passé"); };
    // Un court roulement de prénoms avant le nom tiré ; rien ne roule si le poste demande moins d'animations.
    if(eleves.length < 3 || (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches)){ montre(); return; }
    let k = 0; prenom.classList.add("roule"); qui.textContent = "";
    TIRAGE.minuterie = setInterval(()=>{
      if(++k > 10){ clearInterval(TIRAGE.minuterie); montre(); return; }
      prenom.textContent = dit(eleves[Math.floor(Math.random()*eleves.length)]);
    }, 80);
  }
  const lance = () => { tirage(); autre.focus(); };
  if(CL) lance(); else { qui.textContent = "Je lis la liste des élèves…"; chargeClasses().then(()=>{ if(TIRAGE.ouvert) lance(); }); }
}
document.addEventListener("keydown", e=>{
  if(!TIRAGE.ouvert) return;
  if(e.key === "Escape"){ e.preventDefault(); fermeTirage(); }
});
/* Les deux boutons, posés ici pour qu'une page gardée en cache par le serveur les ait aussi : dans l'en-tête du
   tableau, à côté du cours et de la séance, et dans la barre de la projection. */
(function boutonsTirage(){
  const b = (id, t, titre) => { const x = txt("button","btn vide",t); x.type = "button"; x.id = id; x.title = titre; x.addEventListener("click", ouvreTirage); return x; };
  if($("quoi") && !$("tirer-eleve")) $("quoi").append(b("tirer-eleve", "🎲 Tirer un élève", "Un élève de la classe affichée, au hasard, en grand : pour répondre à voix haute"));
  if($("seq-suiv") && !$("seq-tirer")) $("seq-suiv").before(b("seq-tirer", "🎲", "Tirer un élève au sort (T)"));
})();

/* ===== Mes cours : classes, cours ouverts, classe de chaque élève ===== */
let CL = null;
const DEMO_MC = {};   // démo du tableau : les mots de chaque grille, lus dans grilles.json au premier besoin
if(typeof fetch === "function" && typeof location !== "undefined" && !/script\.google/.test(location.host))
  fetch("../mots-croises/grilles.json").then(r=>r.json()).then(d=>Object.keys(d.grilles || {}).forEach(k=>{
    DEMO_MC[k] = d.grilles[k].mots.map(m=>String(m.mot).normalize("NFD").replace(/[\u0300-\u036f]/g,"").toUpperCase().replace(/[^A-Z0-9]/g,"")); })).catch(()=>{});
const DEMO_CL = {
  fil: [],
  d: { cours:[],
       classes:{ "1C":["messagerie-1"], "2B":["messagerie-1","messagerie-2"], "2E":["messagerie-1","messagerie-2"], "3F":["python-1"] },
       modes:{}, listes:["messagerie-1","messagerie-2"], chats:{}, liens:{}, classroom:["2B","3F"], progres:true,
       derniers:{ "2B":{ cours:"messagerie-1", quand:Date.now() - 7 * 86400000, active:false }, "2E":{ cours:"messagerie-1", quand:Date.now() - 20 * 60000, active:true }, "3F":{ cours:"python-1", quand:Date.now() - 2 * 86400000, active:false } },
       eleves:[{email:"lea.dupont@example.invalid",classe:"2B"},{email:"noah.martin@example.invalid",classe:"2E"},{email:"sami.benali@example.invalid",classe:"2B"}] },
  classesEtCours(){ return this.d; },
  devoirsClasse(c){ const j = 86400000, t = Date.now();
    return { classe:c, lien:"https://classroom.google.com/", travaux:[
        { id:"b", titre:"Mon premier message", echeance:t + 2 * j, sur:10, lien:"" }, { id:"a", titre:"Le tour de Drive", echeance:t - 5 * j, sur:20, lien:"" }],
      eleves:[{ nom:"Léa Dupont", remises:{ a:{ etat:"corrige", note:16.5 }, b:{ etat:"rendu" } } },
        { nom:"Noah Martin", remises:{ a:{ etat:"retard" }, b:{ etat:"a-rendre" } } },
        { nom:"Sami Benali", remises:{ a:{ etat:"corrige", note:11 } } }] }; },
  progresClasse(c){ return { classe:c, activites:["mots-croises:messagerie-1","quiz:messagerie-1","quiz:python-1"], eleves:[
      { nom:"Léa Dupont", etats:{ "quiz:messagerie-1":"fait", "mots-croises:messagerie-1":"fait", "quiz:python-1":"commence" } },
      { nom:"Noah Martin", etats:{ "quiz:messagerie-1":"commence" } }, { nom:"Sami Benali", etats:{} }] }; },
  ajouterClasse(c){ this.d.classes[c] = this.d.classes[c] || []; return this.d; },
  retirerClasse(c){ delete this.d.classes[c]; return this.d; },
  activerCours(c, k, oui){ const l = this.d.classes[c].filter(x=>x!==k); if(oui) l.push(k); this.d.classes[c] = l; return this.d; },
  modeCours(c, k, min){ this.d.modes[c] = { debut: Date.now(), jusqua: Date.now() + min * 60000, cours: k }; return this.d; },
  arreterModeCours(c){ delete this.d.modes[c]; return this.d; },
  cadenasSonnerie(c, k){ this.d.modes[c] = { debut: Date.now(), jusqua: Date.now() + 40 * 60000, cours: k, seance: true }; return this.d; },
  chatOuvrir(c, min){ this.d.chats[c] = { debut: Date.now(), jusqua: Date.now() + min * 60000, muets: [] }; this.fil = []; return this.d.chats; },
  chatFermer(c){ delete this.d.chats[c]; return this.d.chats; },
  ouvrirLien(c, u){ if(!/^https:\/\/[^\s/]+\.[^\s/]+/.test(String(u).trim())) throw new Error("Colle une adresse complète qui commence par https://");
    const h = new URL(String(u).trim()); this.d.liens[c] = { id: Date.now(), url: h.href, domaine: h.hostname.replace(/^www\./, ""), jusqua: Date.now() + 35 * 60000 }; return this.d.liens; },
  fermerLien(c){ delete this.d.liens[c]; return this.d.liens; },
  mc: {},
  motsCroisesEnsemble(cl, g){ const r = {}; cl.forEach(c=>{ this.mc[c] = this.mc[c] || { id:String(Date.now()), grille:g, debut:Date.now() }; r[c] = this.mc[c].id; }); return r; },
  arreterMotsCroises(cl){ cl.forEach(c=>delete this.mc[c]); return true; },
  // Démo du plateau : douze personnages qui avancent, une séance sur deux à la place des mots croisés.
  pl: {}, finDernier: "",
  finEnsemble(cl, g){ const jeu = this.finDernier || "plateau"; this.finDernier = jeu;
    if(jeu === "mc" && g) return { jeu, parties: this.motsCroisesEnsemble(cl, g) };
    const parties = {}; cl.forEach(c=>{ this.pl[c] = this.pl[c] || { id:String(Date.now()), debut:Date.now() }; parties[c] = this.pl[c].id; }); return { jeu:"plateau", parties }; },
  plateauEnsemble(cl){ const r = {}; cl.forEach(c=>{ this.pl[c] = this.pl[c] || { id:String(Date.now()), debut:Date.now() }; r[c] = this.pl[c].id; }); return r; },
  arreterPlateau(cl){ cl.forEach(c=>delete this.pl[c]); return true; },
  // Démo du quiz : douze joueurs qui répondent peu à peu, les questions de jeux/quiz/quiz.json (Quiz.charge()).
  qz: null,
  quizEnsemble(cl, quiz){ const b = (window.Quiz && Quiz.banque) || {}, src = b[quiz] || {};
    const qs = src.de ? [].concat(...src.de.map(k=>(b[k] && b[k].questions) || [])) : (src.questions || []);
    this.qz = { cl, titre:src.titre, qs:qs.slice().sort(()=>Math.random() - .5).slice(0, 12), n:0, phase:"attente", debut:0, scores:{} };
    return Object.fromEntries(cl.map(c=>[c, "demo"])); },
  arreterQuiz(){ this.qz = null; return true; },
  quizPilote(cl, a){ const z = this.qz; if(!z) return { ferme:true };
    if(a === "suivante" && z.phase !== "question"){ if(z.n >= z.qs.length) z.phase = "fin"; else { z.n++; z.phase = "question"; z.debut = Date.now(); } }
    else if(a === "resultat" && z.phase === "question"){ z.phase = "resultat";
      const q = this.quizQ(); ["Léa","Noah","Sami","Inès","Tom","Lina","Adam","Yasmine"].forEach((p, k)=>{ if((k + z.n) % 3) z.scores[p] = (z.scores[p] || 0) + 600 + (k * 37) % 400; }); q.fait = true; }
    return this.quizClasse(cl); },
  quizQ(){ const z = this.qz, x = z.qs[z.n - 1]; if(!x) return null;
    return z.cache && z.cache.n === z.n ? z.cache.q : (z.cache = { n:z.n, q:{ t:x.t, q:x.q, img:x.img || "", choix:x.t === "vf" ? ["Vrai","Faux"] : x.c.slice().reverse(), bonne:x.t === "vf" ? ["Vrai","Faux"].indexOf(x.c[0]) : x.c.length - 1, x:x.x || "", duree:{ vf:12, img:15 }[x.t] || 20 } }).q; },
  quizClasse(){ const z = this.qz; if(!z) return { ferme:true };
    const r = { titre:z.titre, n:z.n, total:z.qs.length, phase:z.phase, maintenant:Date.now(), debut:z.debut, joueurs:12, repondu:0, lecture:5000,
      classement: z.phase === "fin" || (z.phase === "resultat" && (z.n % 3 === 0 || z.n >= z.qs.length)) };
    if(z.n){ r.q = this.quizQ(); r.repondu = z.phase === "question" ? Math.max(0, Math.min(11, Math.floor((Date.now() - z.debut - 5000) / 1500))) : 11;
      if(z.phase !== "question"){ r.compte = r.q.choix.map((c, i)=>i === r.q.bonne ? 7 : i === 0 ? 3 : 1).slice(0, r.q.choix.length); r.justes = ["Inès","Noah","Léa"]; } }
    r.podium = !r.classement ? [] : Object.entries(z.scores).sort((a, b)=>b[1] - a[1]).slice(0, 5).map(([prenom, s])=>({ prenom, s }));
    return r; },
  plateauClasse(c){ const p = this.pl[c]; if(!p) return { ferme:true };
    const n = Math.floor((Date.now() - p.debut) / 6000), persos = ["🦊","🐼","🦉","🐙","🦖","🐝","🐢","🦄","🐧","🦁","🐸","🦋"];
    const bonnes = persos.map((x, k)=>3 + (k * 5) % 8 + (k < n ? 1 : 0)), cles = bonnes.reduce((a, x)=>a + x, 0), besoin = 7 * persos.length;
    const limite = cles < besoin ? 10 : 20, prenoms = ["Léa","Noah","Sami","Inès","Tom","Lina"];
    return { id:p.id, cases:30, portes:[10,20], cles, porte: cles < besoin ? { c:10, besoin } : { c:20, besoin: 15 * persos.length }, joueurs:persos.length, presents:persos.length,
      carte:"tire", tire:"Léa", pions: persos.map((x, k)=>({ p:x, c:Math.min(bonnes[k], limite) })),
      fil: prenoms.slice(0, Math.min(n, prenoms.length)).map((prenom, k)=>({ prenom, n:1, t:p.debut + k * 6000 })).reverse() }; },
  // Démo : trois élèves qui trouvent un mot de la grille toutes les 20 s à peu près.
  motsCroisesClasse(c){ const p = this.mc[c]; if(!p) return { ferme:true };
    const mots = (window.GrilleMotsCroises && DEMO_MC[p.grille]) || [], n = Math.floor((Date.now() - p.debut) / 7000);
    const eleves = ["Léa","Noah","Sami"].map((prenom, k)=>({ prenom, mots:Object.fromEntries(mots.filter((m, i)=>i % 3 === k && i < n).map((m, i)=>[m, p.debut + (i * 3 + k + 1) * 7000])) }));
    return { grille:p.grille, id:p.id, eleves }; },
  chatLire(depuis, c){ const s = this.d.chats[c]; if(!s) return { ouvert:false };
    return { ouvert:true, classe:c, salon:s.debut, jusqua:s.jusqua, muet:false, muets:s.muets, dernier:this.fil.length,
      masques:this.fil.filter(m=>m.masque).map(m=>m.id), messages:this.fil.filter(m=>m.id > depuis).map(m=>({ ...m })) }; },
  chatEcrire(t, depuis, c){ this.fil.push({ id:this.fil.length + 1, t:Date.now(), nom:"Le professeur", email:"prof@example.invalid", texte:t, moi:true, masque:false }); return this.chatLire(depuis, c); },
  chatMasquer(c, id, oui){ this.fil.find(m=>m.id === id).masque = oui; return this.chatLire(0, c); },
  chatParole(c, e, oui){ const s = this.d.chats[c]; s.muets = s.muets.filter(x=>x !== e); if(oui) s.muets.push(e); return this.chatLire(0, c); },
  interventionsEleves(){ const t = Date.now(), j = 86400000;
    return { depuis: t - 80 * j, eleves: { "lea.dupont@example.invalid":[{ t:t - 2 * j, cours:"messagerie-1", bloc:4, motif:"consigne" }, { t:t - 9 * j, cours:"messagerie-1", bloc:2, motif:"cloche" }, { t:t - 9 * j + 600000, cours:"messagerie-1", bloc:3, motif:"comportement" }] } }; },
  changerClasse(e, c){ if(c) this.d.eleves.find(x=>x.email===e).classe = c; else this.d.eleves = this.d.eleves.filter(x=>x.email!==e); return this.d; }
};
function serveurCl(fn, ...args){
  if(SUIVI) return new Promise((ok, ko) => google.script.run.withSuccessHandler(ok).withFailureHandler(ko)[fn](...args));
  return Promise.resolve(DEMO_CL[fn](...args));
}
const appelCl = (fn, ...args) => serveurCl(fn, ...args).then(dessineClasses, erreur);
/* Mode cours (extension Chrome « Campin — cours ») : pendant ce temps, le Chrome des élèves de la classe ouvre le
   cours et ne laisse passer que ses sites (pas-a-pas/sites.json). On choisit une durée, pas une heure à taper :
   passé ce délai le mode tombe seul, un élève ne reste jamais bloqué au cours suivant. « Arrêter » le lève tout de suite.
   Un serveur antérieur n'envoie pas « modes » : la colonne reste vide, sans erreur. */
const DUREES_MODE = [25, 50, 100];
const libelleMode = m => "🔒 jusqu’à " + new Date(m.jusqua).toLocaleTimeString("fr-BE",{hour:"2-digit",minute:"2-digit"});
function caseModeCours(n, d, impose){
  const boite = txt("div", "cl-mode"), m = d.modes && d.modes[n];
  if(!d.modes) return null;
  if(m){
    const b = txt("button", "btn vide", "Arrêter"); b.type = "button";
    const c = m.cours && d.cours.find(x=>x.cle === m.cours);
    b.setAttribute("aria-label", "Arrêter le mode cours de " + n);
    b.addEventListener("click", ()=>{ b.disabled = true; appelCl("arreterModeCours", n); });
    boite.classList.add("actif");
    boite.append(txt("span", "mode-actif", libelleMode(m)), ...(c ? [txt("span", "cl-mode-cours", c.titre)] : []), b);
    return boite;
  }
  /* Le cours se choisit ici, parmi ceux ouverts à la classe : sur cette page, le menu du haut du tableau n'est pas affiché. */
  const ouverts = d.cours.filter(c=>d.classes[n].includes(c.cle));
  const quoi = txt("select", "cl-mode-quoi"), sel = txt("select"), b = txt("button", "btn vide", "🔒 Lancer"); b.type = "button";
  quoi.replaceChildren(...(ouverts.length ? ouverts.map(c=>[c.cle, c.titre]) : [["", "Aucun cours ouvert"]]).map(([v, t])=>{ const o = txt("option", null, t); o.value = v; return o; }));
  const haut = $("cours") ? $("cours").value : "", garde = CHOIX_MODE[n];
  quoi.value = ouverts.some(c=>c.cle === garde) ? garde : ouverts.some(c=>c.cle === haut) ? haut : ouverts.length ? ouverts[ouverts.length - 1].cle : "";
  /* Vue cours : le cours est celui du menu du haut, on ne le redemande pas (s'il est ouvert à la classe). */
  if(impose && ouverts.some(c=>c.cle === impose)){ quoi.value = impose; quoi.hidden = true; }
  quoi.addEventListener("change", ()=>{ CHOIX_MODE[n] = quoi.value; });
  quoi.setAttribute("aria-label", "Cours du mode cours pour " + n);
  sel.replaceChildren(...DUREES_MODE.map(v=>{ const o = txt("option", null, v + " min"); o.value = v; return o; }));
  sel.value = 50; sel.setAttribute("aria-label", "Durée du mode cours pour " + n);
  b.setAttribute("aria-label", "Lancer le mode cours pour " + n);
  b.title = "Le Chrome des élèves de " + n + " ouvre ce cours et ne laisse passer que ses sites.";
  b.addEventListener("click", ()=>{ b.disabled = true; appelCl("modeCours", n, quoi.value, Number(sel.value)); });
  boite.append(txt("span", "cl-etiquette", "Mode cours"), quoi, sel, b);
  return boite;
}
/* Le chat de classe : un interrupteur par classe, rangé à côté du mode cours. Rend null tant que le serveur
   n'envoie pas « chats » : rien ne s'affiche, la place reste prête. */
const DUREES_CHAT = [15, 25, 50, 100], CHATS_VUS = new Set();
let filChat = null;
function chargeChat(){
  if(window.CampinChat) return Promise.resolve();
  return new Promise((ok, ko) => { const s = document.createElement("script");
    s.src = "https://root75.github.io/campin-public/chat/chat.js?v=filtre-20261210"; s.onload = ok; s.onerror = ko; document.head.append(s); });
}
/* Vue cours : le chat suit la séance (Vincent, 24/11/2026). Ouvrir ou rouvrir une séance ouvre le chat de sa classe ;
   l'interrupteur est ici, à côté de « Terminer la séance », avec « Lire et modérer ». Une ligne par classe affichée.
   Le serveur dit l'état dans donnees() (d.chat) : rien ne s'affiche tant qu'il n'est pas republié. */
var chatSeance = null, chatSeanceVu = "";
function arreteChatSeance(){ if(chatSeance){ chatSeance.fil.arrete(); chatSeance = null; } $("chat-seance-fil").hidden = true; $("chat-seance-fil").replaceChildren(); }
function dessineChatSeance(d){
  const z = $("chat-seance"); if(!z) return;
  const liste = SUIVI && typeof google.script.run.chatFermer === "function"
    ? (d._chats || [[(choisie()||{}).classe, d]]).filter(x=>x[0] && x[1] && x[1].peutCloreAide && "chat" in x[1]) : [];
  z.hidden = !liste.length;
  const plusieurs = liste.length > 1, pieces = [];
  liste.forEach(([n, dk])=>{
    const boite = txt("span", "chat-seance-classe");
    const agit = (b, fn, ...args)=>{ b.disabled = true; serveurCl(fn, n, ...args).then(()=>charge(), e=>{ b.disabled = false; erreur(e); }); };
    if(!dk.chat){
      if(chatSeanceVu === n) chatSeanceVu = "";
      const b = txt("button", "btn vide", "💬 Ouvrir le chat" + (plusieurs ? " " + n : "")); b.type = "button";
      b.title = "Les élèves de " + n + " voient le chat sur leur portail et dans leurs cours. Il se ferme quand tu termines la séance.";
      b.addEventListener("click", ()=>agit(b, "chatOuvrir", 180));
      boite.append(b);
    } else {
      const vu = chatSeanceVu === n;
      const voir = txt("button", "btn vide", vu ? "Replier" : "Lire et modérer"), fermer = txt("button", "btn vide", "Fermer le chat"); voir.type = fermer.type = "button";
      voir.setAttribute("aria-label", (vu ? "Replier" : "Lire et modérer") + " le chat de " + n); fermer.setAttribute("aria-label", "Fermer le chat de " + n);
      fermer.title = "Les élèves ne voient plus le chat ni ses messages. Tout reste dans la feuille « Chat ».";
      voir.addEventListener("click", ()=>{ chatSeanceVu = vu ? "" : n; dessineChatSeance(dernieresDonnees); });
      fermer.addEventListener("click", ()=>{ if(chatSeanceVu === n) chatSeanceVu = ""; agit(fermer, "chatFermer"); });
      boite.append(txt("span", "mode-actif", "💬 Chat " + (plusieurs ? n + " " : "") + "ouvert"), voir, fermer);
    }
    pieces.push(boite);
  });
  z.replaceChildren(...pieces);
  dessineBlocSeance();
  /* Le fil vit dans sa propre boîte, gardée d'un dessin à l'autre : le tableau se redessine sans cesse. */
  const ouvert = liste.some(([n, dk])=>n === chatSeanceVu && dk.chat);
  if(!ouvert){ if(chatSeance || !$("chat-seance-fil").hidden) arreteChatSeance(); return; }
  if(chatSeance && chatSeance.classe === chatSeanceVu) return;
  arreteChatSeance();
  const n = chatSeanceVu, zone = txt("div", "cl-chat-fil"); chatSeance = { classe: n, fil: { arrete(){} } };
  $("chat-seance-fil").replaceChildren(txt("h2", null, "Chat de la classe " + n), zone); $("chat-seance-fil").hidden = false;
  chargeChat().then(()=>{ if(chatSeance && chatSeance.classe === n) chatSeance.fil = window.CampinChat.monte(zone, { appel: serveurCl, classe: n, prof: true }); }, erreur);
}
function caseChat(n, d){
  if(!d.chats) return null;
  const boite = txt("div", "cl-mode cl-chat"), c = d.chats[n];
  if(!c){
    CHATS_VUS.delete(n);
    const sel = txt("select"), b = txt("button", "btn vide", "💬 Ouvrir"); b.type = "button";
    sel.replaceChildren(...DUREES_CHAT.map(v=>{ const o = txt("option", null, v + " min"); o.value = v; return o; }));
    sel.value = 50; sel.setAttribute("aria-label", "Durée du chat pour " + n);
    b.setAttribute("aria-label", "Ouvrir le chat de " + n);
    b.title = "Les élèves de " + n + " voient le chat sur leur portail. Il se ferme seul à la fin de la durée, ou quand tu termines la séance.";
    b.addEventListener("click", ()=>{ b.disabled = true; CHATS_VUS.add(n); serveurCl("chatOuvrir", n, Number(sel.value)).then(chats=>{ CL.chats = chats; dessineClasses(CL); }, erreur); });
    boite.append(txt("span", "cl-etiquette", "Chat de la classe"), sel, b);
    return boite;
  }
  const fermer = txt("button", "btn vide", "Fermer"), voir = txt("button", "btn vide", CHATS_VUS.has(n) ? "Replier" : "Lire et modérer"); fermer.type = voir.type = "button";
  fermer.setAttribute("aria-label", "Fermer le chat de " + n); voir.setAttribute("aria-label", (CHATS_VUS.has(n) ? "Replier" : "Lire et modérer") + " le chat de " + n);
  fermer.addEventListener("click", ()=>{ fermer.disabled = true; CHATS_VUS.delete(n); serveurCl("chatFermer", n).then(chats=>{ CL.chats = chats; dessineClasses(CL); }, erreur); });
  voir.addEventListener("click", ()=>{ if(CHATS_VUS.has(n)) CHATS_VUS.delete(n); else CHATS_VUS.add(n); dessineClasses(CL); });
  boite.classList.add("actif");
  boite.append(txt("span", "cl-etiquette", "Chat de la classe"),
    txt("span", "mode-actif", "💬 ouvert jusqu’à " + new Date(c.jusqua).toLocaleTimeString("fr-BE",{hour:"2-digit",minute:"2-digit"})), voir, fermer);
  if(CHATS_VUS.has(n)){
    /* Le fil vit dans sa propre boîte, gardée d'un dessin à l'autre : redessiner les cartes ne le vide pas. */
    if(!filChat || filChat.classe !== n){
      if(filChat) filChat.fil.arrete();
      const zone = txt("div", "cl-chat-fil"); filChat = { classe: n, zone, fil: { arrete(){} } };
      chargeChat().then(()=>{ if(filChat && filChat.zone === zone) filChat.fil = window.CampinChat.monte(zone, { appel: serveurCl, classe: n, prof: true }); }, erreur);
    }
    boite.append(filChat.zone);
  } else if(filChat && filChat.classe === n){ filChat.fil.arrete(); filChat = null; }
  return boite;
}
/* « Ouvrir un lien » (Vincent, 03/12/2026 : « un peu comme dans Veyon, le bouton ouvrir le lien sur chaque poste ») :
   l'adresse collée ici s'ouvre sur les postes de la classe qui ont un cours ouvert, à côté du cours, cadenas compris
   (le serveur ajoute son domaine aux sites permis). Pas lié à un cours : un formulaire, Khan Academy, un site à
   montrer. Elle tombe avec le cadenas de la classe, sinon à la sonnerie ; « Fermer » la retire tout de suite.
   Rend null tant que le serveur n'envoie pas « liens » (pas encore republié) : la case reste cachée. */
const LIEN_SAISI = {};
const heureCourte = t => new Date(t).toLocaleTimeString("fr-BE",{hour:"2-digit",minute:"2-digit"});
function caseLien(n, d){
  if(!d.liens) return null;
  const boite = txt("div", "cl-mode cl-lien"), l = d.liens[n];
  const fini = liens => { CL.liens = liens; dessineBlocSeance(); };
  if(l){
    const fermer = txt("button", "btn vide", "Fermer"); fermer.type = "button";
    fermer.setAttribute("aria-label", "Fermer le lien ouvert pour " + n);
    fermer.title = "Les postes ne l'ouvrent plus ; sous cadenas, le site se referme.";
    fermer.addEventListener("click", ()=>{ fermer.disabled = true; serveurCl("fermerLien", n).then(fini, e=>{ fermer.disabled = false; erreur(e); }); });
    const a = txt("a", "mode-actif", "🔗 " + l.domaine); a.href = l.url; a.target = "_blank"; a.rel = "noopener"; a.title = l.url;
    boite.classList.add("actif");
    boite.append(txt("span", "cl-etiquette"), a, txt("span", null, "jusqu’à " + heureCourte(l.jusqua)), fermer);
    return boite;
  }
  const champ = txt("input", "cl-lien-champ"); champ.type = "url"; champ.placeholder = "https://…"; champ.value = LIEN_SAISI[n] || "";
  champ.setAttribute("aria-label", "Adresse à ouvrir sur les postes de " + n);
  champ.addEventListener("input", ()=>{ LIEN_SAISI[n] = champ.value; });
  const b = txt("button", "btn vide", "🔗 Ouvrir sur les postes"); b.type = "button";
  b.setAttribute("aria-label", "Ouvrir ce lien sur les postes de " + n);
  b.title = "Chaque poste de " + n + " qui a un cours ouvert ouvre ce site à côté du cours, même sous cadenas, jusqu'à la sonnerie.";
  const envoie = ()=>{
    const v = champ.value.trim(); if(!v){ champ.focus(); return; }
    b.disabled = true;
    Promise.resolve().then(()=>serveurCl("ouvrirLien", n, v)).then(liens=>{ LIEN_SAISI[n] = ""; fini(liens); }, e=>{ b.disabled = false; erreur(e); });
  };
  b.addEventListener("click", envoie);
  champ.addEventListener("keydown", e=>{ if(e.key === "Enter"){ e.preventDefault(); envoie(); } });
  boite.append(txt("span", "cl-etiquette"), champ, b);
  return boite;
}
/* Vue cours : les cases « Mode cours » et « Chat de la classe » de la bande du haut (Vincent, 24/11/2026 : « la même
   vue sur la page qui lance les cours », puis la refonte du menu). Mêmes commandes que sur la carte de classe, pour la
   classe de la séance choisie et celles de « Voir aussi ». Le cours du mode cours est celui du menu du haut.
   Séance en cours : le chat est celui de la séance (« Fermer le chat ») ; sinon l'interrupteur avec durée.
   Reconstruit seulement si quelque chose a changé : le tableau se redessine toutes les 15 s, et un menu de durée en
   train d'être choisi ne doit pas se refermer. Une page gardée en cache (10 min) n'a pas la bande : rien ne s'affiche. */
let signatureBloc = null;
function dessineBlocSeance(){
  if(document.body.classList.contains("vue-onglet") || !$("bande")) return;
  const enSeance = !$("chat-seance").hidden, cours = $("cours").value, maintenant = Date.now();
  const classes = CL && CL.classes ? classesDevant().filter(c=>CL.classes[c]) : [], repos = auRepos();
  /* Un mode cours dont l'heure est passée est tombé seul : on ne l'affiche plus, sans attendre le serveur. */
  const d = CL ? Object.assign({}, CL, CL.modes ? { modes: Object.fromEntries(Object.entries(CL.modes).filter(([, m])=>Number(m.jusqua) > maintenant)) } : {},
    CL.liens ? { liens: Object.fromEntries(Object.entries(CL.liens).filter(([, l])=>Number(l.jusqua) > maintenant)) } : {}) : null;
  /* Sans séance (Vincent, 13/12/2026 : « quand on n'a pas spécialement de séance de cours prévue […] imposer une
     ouverture de lien, tout le monde en même temps ») : au repos, « Ouvrir un lien » revient pour les classes touchées
     dans « Classes devant moi », et pour celles qui ont déjà un lien ouvert. Rien d'autre ne revient (06/12). */
  const devant = repos && d ? BD.classes.filter(c=>d.classes[c]) : [];
  const pourLiens = repos ? devant.concat(classes.filter(c=>!devant.includes(c) && d.liens && d.liens[c])) : classes;
  const signature = JSON.stringify([cours, enSeance, repos, pourLiens.map(c=>[c, d.liens && d.liens[c]]), classes.map(c=>[c, d.classes[c], d.modes && d.modes[c], !enSeance && d.chats && d.chats[c], CHATS_VUS.has(c), d.liens && d.liens[c]])]);
  if(signature !== signatureBloc){
    signatureBloc = signature;
    /* La case porte déjà le titre : l'étiquette de chaque ligne ne dit plus que la classe, s'il y en a plusieurs. */
    const plusieurs = classes.length > 1, nomme = (boite, c)=>{
      let e = boite.querySelector(".cl-etiquette");
      if(!e){ e = txt("span", "cl-etiquette"); boite.prepend(e); }
      e.textContent = plusieurs ? c : ""; return boite; };
    $("bloc-seance-modes").replaceChildren(...classes.map(c=>{ const b = caseModeCours(c, d, cours); return b && nomme(b, c); }).filter(Boolean));
    $("bloc-seance-chats").replaceChildren(...(enSeance ? [] : classes.map(c=>{ const b = caseChat(c, d); return b && nomme(b, c); }).filter(Boolean)));
    if($("bloc-seance-liens")) $("bloc-seance-liens").replaceChildren(...pourLiens.map(c=>{ const b = caseLien(c, d); if(b && repos){ nomme(b, c).querySelector(".cl-etiquette").textContent = c; return b; } return b && nomme(b, c); }).filter(Boolean));
    /* « Lire et modérer » hors séance : le fil prend toute la largeur, sous la bande, pas la case étroite. */
    const fil = $("bloc-seance-chats").querySelector(".cl-chat-fil"), large = $("chat-classe-fil");
    if(large){ large.hidden = !fil; large.replaceChildren(...(fil ? [txt("h2", null, "Chat de la classe " + filChat.classe), fil] : [])); }
  }
  const modes = $("bloc-seance-modes"), chats = $("bloc-seance-chats");
  $("case-mode").hidden = !modes.childNodes.length; $("case-chat").hidden = !enSeance && !chats.childNodes.length;
  $("case-mode").classList.toggle("actif", !!modes.querySelector(".actif"));
  const liens = $("bloc-seance-liens");
  if(liens){ $("case-lien").hidden = !liens.childNodes.length; $("case-lien").classList.toggle("actif", !!liens.querySelector(".actif")); }
  $("case-chat").classList.toggle("actif", !!chats.querySelector(".actif") || !!$("chat-seance").querySelector(".mode-actif"));
  dessineBandeau();
}
/* Les devoirs Classroom de la classe : qui a rendu quoi. Le tableau se projette parfois devant la classe : les
   points sont cachés tant que la case « Montrer les points » n'est pas cochée, et elle repart décochée à chaque
   ouverture de la page. Rend null tant que le serveur n'envoie pas « classroom », ou pour une classe sans cours noté. */
const DEVOIRS_VUS = new Set(), DEVOIRS = {}, MOTS_REMISE = { "retard":"En retard", "a-rendre":"À rendre", "rendu":"Rendu", "corrige":"Corrigé" };
let POINTS_VISIBLES = false;
const RAISONS_DEVOIRS = {
  "sans-cours": "Cette classe n’a pas de cours Classroom noté sur le serveur.",
  "service": "Le service Classroom n’est pas ajouté au projet : Apps Script ▸ Services ▸ + ▸ Google Classroom API ▸ Ajouter.",
  "refus": "Classroom n’a pas répondu. La première fois, il faut accepter l’autorisation : éditeur Apps Script ▸ choisir la fonction « devoirsClasse » ▸ Exécuter ▸ Examiner les autorisations ▸ Autoriser."
};
const frCote = v => String(Math.round(v * 100) / 100).replace(".", ",");
/** Ce que le tableau écrit : par devoir, le compte des rendus ; par élève et par devoir, un mot et une classe.
 *  La cote ne remplace « Corrigé » que si « points » est vrai. */
/* Un seul devoir choisi dans la liste déroulante (Vincent, 24/11/2026 : « choisir le devoir à vérifier pour avoir une
   vue directement, sinon je passe par Classroom ») : sa colonne seule, et les élèves rangés par ce qu'il reste à
   faire, ceux qui n'ont pas rendu en haut. Le choix est gardé par classe, le temps que la page reste ouverte. */
const DEVOIR_CHOISI = {}, ORDRE_REMISE = { "retard":0, "a-rendre":1, "rendu":2, "corrige":3, "absent":4 };
function grilleDevoirs(r, points, choisi){
  const seul = choisi && (r.travaux || []).some(w=>String(w.id) === String(choisi));
  const travaux = (r.travaux || []).filter(w=>!seul || String(w.id) === String(choisi)).map(w=>{
    const cases = (r.eleves || []).map(e=>e.remises && e.remises[w.id]).filter(Boolean);
    return { ...w, attendus: cases.length, rendus: cases.filter(c=>c.etat === "rendu" || c.etat === "corrige").length };
  });
  // Classroom rend le nom du compte, suffixe compris : « Prénom NOM (élève) », « (student) » sur les anciens comptes.
  const eleves = (r.eleves || []).map(e=>({ nom: String(e.nom || "").replace(/\s*\((élève|eleve|student)\)\s*$/i, ""), cases: travaux.map(w=>{
    const c = e.remises && e.remises[w.id];
    if(!c || !MOTS_REMISE[c.etat]) return { mot: "—", classe: "absent" };
    const note = points && c.etat === "corrige" && typeof c.note === "number" && w.sur > 0 ? frCote(c.note) + " / " + frCote(w.sur) : "";
    return { mot: note || MOTS_REMISE[c.etat], classe: c.etat };
  }) }));
  if(!seul) return { travaux, eleves };
  const rang = e=>ORDRE_REMISE[e.cases[0].classe];
  eleves.sort((a, b)=>rang(a) - rang(b) || a.nom.localeCompare(b.nom, "fr"));
  const compte = c=>eleves.filter(e=>e.cases[0].classe === c).length;
  const bilan = [["retard", "en retard"], ["a-rendre", "à rendre"], ["rendu", "rendu"], ["corrige", "corrigé"]]
    .map(([c, mot])=>[compte(c), mot]).filter(x=>x[0]).map(x=>x[0] + " " + x[1] + (x[0] > 1 && !/retard|rendre/.test(x[1]) ? "s" : "")).join(" · ");
  return { travaux, eleves, seul: travaux[0], bilan };
}
function chargeDevoirs(n, frais){
  DEVOIRS[n] = { attente: true };
  serveurCl("devoirsClasse", n, !!frais).then(r=>{ DEVOIRS[n] = r || { travaux: null, raison: "refus" }; dessineClasses(CL); },
    ()=>{ DEVOIRS[n] = { travaux: null, raison: "refus" }; dessineClasses(CL); });
}
function caseDevoirs(n, d){
  if(!Array.isArray(d.classroom) || !d.classroom.includes(n)) return null;
  const boite = txt("div", "cl-mode cl-devoirs"), ouvert = DEVOIRS_VUS.has(n);
  const voir = txt("button", "btn vide", ouvert ? "Replier" : "📋 Qui a rendu ?"); voir.type = "button";
  voir.setAttribute("aria-label", (ouvert ? "Replier les devoirs de " : "Voir les devoirs de ") + n);
  voir.addEventListener("click", ()=>{ if(ouvert) DEVOIRS_VUS.delete(n); else { DEVOIRS_VUS.add(n); chargeDevoirs(n); } dessineClasses(CL); });
  boite.append(txt("span", "cl-etiquette", "Devoirs Classroom"), voir);
  if(!ouvert) return boite;
  const r = DEVOIRS[n] || { attente: true }, zone = txt("div", "cl-devoirs-zone");
  boite.append(zone);
  if(r.attente){ zone.append(txt("p", "moyen", "Lecture de Classroom…")); return boite; }
  if(!Array.isArray(r.travaux)){ zone.append(txt("p", "moyen", RAISONS_DEVOIRS[r.raison] || RAISONS_DEVOIRS.refus)); return boite; }
  const outils = txt("div", "cl-devoirs-outils"), l = txt("label", "cl-points"), cb = txt("input"), relire = txt("button", "btn vide", "Relire Classroom");
  cb.type = "checkbox"; cb.checked = POINTS_VISIBLES; relire.type = "button";
  cb.addEventListener("change", ()=>{ POINTS_VISIBLES = cb.checked; dessineClasses(CL); });
  relire.addEventListener("click", ()=>{ chargeDevoirs(n, true); dessineClasses(CL); });
  l.append(cb, document.createTextNode("Montrer les points"));
  outils.append(l, relire);
  if(r.lien){ const a = txt("a", null, "Ouvrir dans Classroom ▸"); a.href = r.lien; a.target = "_blank"; a.rel = "noopener"; outils.append(a); }
  if(r.travaux.length > 1){
    const choix = txt("select"); choix.setAttribute("aria-label", "Devoir à vérifier pour " + n);
    choix.append(new Option("Tous les devoirs", ""), ...r.travaux.map(w=>new Option(w.titre, w.id)));
    choix.value = r.travaux.some(w=>String(w.id) === String(DEVOIR_CHOISI[n])) ? DEVOIR_CHOISI[n] : "";
    choix.addEventListener("change", ()=>{ DEVOIR_CHOISI[n] = choix.value; dessineClasses(CL); });
    outils.prepend(choix);
  }
  zone.append(outils);
  const g = grilleDevoirs(r, POINTS_VISIBLES, DEVOIR_CHOISI[n]);
  if(g.seul){
    const p = txt("p", "cl-devoirs-bilan", g.bilan || "Personne n’a encore ce devoir.");
    if(g.seul.lien){ const a = txt("a", null, "Ouvrir ce devoir dans Classroom ▸"); a.href = g.seul.lien; a.target = "_blank"; a.rel = "noopener"; p.append(" ", a); }
    zone.append(p);
  }
  if(!g.travaux.length || !g.eleves.length){ zone.append(txt("p", "moyen", g.travaux.length ? "Aucun élève dans ce cours Classroom." : "Aucun devoir publié dans ce cours.")); return boite; }
  const table = txt("table", "cl-devoirs-table"), tete = txt("tr");
  tete.append(txt("th", null, "Élève"), ...g.travaux.map(w=>{
    const th = txt("th"), quand = w.echeance ? new Date(w.echeance).toLocaleDateString("fr-BE", { day: "numeric", month: "short" }) : "sans date";
    // Titre sur deux lignes au plus (le titre entier au survol) : douze devoirs tiennent à l'écran sans mot coupé.
    th.title = w.titre;
    th.append(txt("b", null, w.titre), txt("span", "maj", quand), txt("span", "maj", w.rendus + " / " + w.attendus + " rendus")); return th; }));
  table.append(tete, ...g.eleves.map(e=>{
    const tr = txt("tr"); tr.append(txt("th", null, e.nom), ...e.cases.map(c=>txt("td", "remise " + c.classe, c.mot))); return tr; }));
  const defile = txt("div", "cl-devoirs-defile"); defile.append(table); zone.append(defile);
  return boite;
}
/* Les révisions de la classe (Vincent, 24/11/2026) : où en est chaque élève dans ce qu'il révise seul sur le site
   (quiz, mots croisés, « Associe l'image »…), d'après la feuille « Progrès ». Ce n'est pas une cote : une case dit
   seulement « fait » ou « commencé ». Les élèves les plus avancés en haut ; ceux qui n'ont rien ouvert ferment la
   liste. Rend null sur un serveur qui n'envoie pas « progres ». */
const REVISIONS_VUES = new Set(), REVISIONS_CL = {};
let NOMS_REVISIONS = null;
/** clé de suivi ▸ { cours, genre }, lu une fois dans revisions/revisions.json ; sans lui, la clé s'affiche telle quelle. */
function nomsRevisions(table){
  const noms = {};
  for(const c of Object.values((table && table.cours) || {})) for(const a of (c && c.activites) || [])
    if(a && typeof a.suivi === "string") noms[a.suivi] = { cours: String(c.titre || "").split(" — ")[0], genre: String(a.genre || "") };
  for(const a of (table && table.autres) || []) if(a && typeof a.suivi === "string") noms[a.suivi] = { cours: String(a.titre || ""), genre: "" };
  return noms;
}
function grilleRevisions(r, noms){
  // Les défis du jour du portail (clés « defi:AAAAMMJJ ») ne sont pas des révisions : une seule colonne, le nombre réussi.
  const activites = (r.activites || []).filter(cle=>!/^defi:/.test(cle)).map(cle=>{
    const n = (noms || {})[cle], faits = (r.eleves || []).filter(e=>e.etats && e.etats[cle] === "fait").length;
    return { cle, cours: n ? n.cours : cle, genre: n ? n.genre : "", faits };
  }).sort((a, b)=>a.cours.localeCompare(b.cours, "fr") || a.genre.localeCompare(b.genre, "fr"));
  const eleves = (r.eleves || []).map(e=>{
    const cases = activites.map(a=>{ const x = e.etats && e.etats[a.cle]; return x === "fait" ? { mot: "✓ Fait", classe: "corrige" } : x === "commence" ? { mot: "Commencé", classe: "a-rendre" } : { mot: "—", classe: "absent" }; });
    const defis = Object.keys(e.etats || {}).filter(k=>/^defi:\d{8}$/.test(k) && e.etats[k] === "fait").length;
    return { nom: e.nom, cases, defis, faits: cases.filter(c=>c.classe === "corrige").length, ouverts: cases.filter(c=>c.classe !== "absent").length };
  }).sort((a, b)=>b.faits - a.faits || b.ouverts - a.ouverts || a.nom.localeCompare(b.nom, "fr"));
  return { activites, eleves, muets: eleves.filter(e=>!e.ouverts).length, defis: eleves.some(e=>e.defis) };
}
function chargeRevisions(n){
  REVISIONS_CL[n] = { attente: true };
  if(!NOMS_REVISIONS) NOMS_REVISIONS = (typeof fetch === "function" ? fetch("https://root75.github.io/campin-public/revisions/revisions.json").then(r=>r.ok ? r.json() : {}) : Promise.resolve({})).then(nomsRevisions, ()=>({}));
  Promise.all([serveurCl("progresClasse", n), NOMS_REVISIONS]).then(([r, noms])=>{ REVISIONS_CL[n] = r ? { r, noms } : { refus: true }; dessineClasses(CL); },
    ()=>{ REVISIONS_CL[n] = { refus: true }; dessineClasses(CL); });
}
function caseRevisions(n, d){
  if(!d.progres) return null;
  const boite = txt("div", "cl-mode cl-devoirs cl-revisions"), ouvert = REVISIONS_VUES.has(n);
  const voir = txt("button", "btn vide", ouvert ? "Replier" : "📈 Où en sont-ils ?"); voir.type = "button";
  voir.setAttribute("aria-label", (ouvert ? "Replier les révisions de " : "Voir les révisions de ") + n);
  voir.addEventListener("click", ()=>{ if(ouvert) REVISIONS_VUES.delete(n); else { REVISIONS_VUES.add(n); chargeRevisions(n); } dessineClasses(CL); });
  boite.append(txt("span", "cl-etiquette", "Révisions sur le site"), voir);
  if(!ouvert) return boite;
  const x = REVISIONS_CL[n] || { attente: true }, zone = txt("div", "cl-devoirs-zone");
  boite.append(zone);
  if(x.attente){ zone.append(txt("p", "moyen", "Lecture de la feuille « Progrès »…")); return boite; }
  if(x.refus){ zone.append(txt("p", "moyen", "La feuille « Progrès » n’a pas répondu. Réessaie dans un instant.")); return boite; }
  const outils = txt("div", "cl-devoirs-outils"), relire = txt("button", "btn vide", "Relire"); relire.type = "button";
  relire.addEventListener("click", ()=>{ chargeRevisions(n); dessineClasses(CL); });
  outils.append(relire); zone.append(outils);
  const g = grilleRevisions(x.r, x.noms);
  if(!g.eleves.length){ zone.append(txt("p", "moyen", "Aucun élève dans cette classe.")); return boite; }
  if(!g.activites.length && !g.defis){ zone.append(txt("p", "moyen", "Personne dans cette classe n’a encore ouvert une révision.")); return boite; }
  zone.append(txt("p", "cl-devoirs-bilan", (g.eleves.length - g.muets) + " élève" + (g.eleves.length - g.muets > 1 ? "s ont" : " a") + " ouvert au moins une révision · " + g.muets + " n’" + (g.muets > 1 ? "ont" : "a") + " encore rien ouvert"));
  const table = txt("table", "cl-devoirs-table"), tete = txt("tr");
  tete.append(txt("th", null, "Élève"), ...g.activites.map(a=>{
    const th = txt("th"); th.title = a.cours + (a.genre ? " · " + a.genre : "");
    th.append(txt("b", null, a.cours), txt("span", "maj", a.genre || " "), txt("span", "maj", a.faits + " / " + g.eleves.length + " faits")); return th; }));
  if(g.defis){ const th = txt("th"); th.title = "Défis du jour réussis sur le portail : un point chacun, jamais coté";
    th.append(txt("b", null, "🧩 Défis"), txt("span", "maj", "du jour"), txt("span", "maj", "réussis")); tete.append(th); }
  table.append(tete, ...g.eleves.map(e=>{
    const tr = txt("tr"); tr.append(txt("th", null, e.nom), ...e.cases.map(c=>txt("td", "remise " + c.classe, c.mot)));
    if(g.defis) tr.append(txt("td", "remise " + (e.defis ? "corrige" : "absent"), e.defis ? String(e.defis) : "—"));
    return tr; }));
  const defile = txt("div", "cl-devoirs-defile"); defile.append(table); zone.append(defile);
  return boite;
}
/* Une carte par classe : le nom, puis les actions (mode cours, chat, devoirs), puis ses cours ouverts. La liste complète
   des cours reste repliée : elle s'allonge au fil de l'année, les actions ne doivent pas partir au bout de la ligne. */
const CHOIX_MODE = {}, PLIS_CL = new Set();
function carteClasse(n, d){
  const carte = txt("article", "cl-carte"), tete = txt("div", "cl-tete"), actions = txt("div", "cl-actions");
  const ouverts = d.cours.filter(c=>d.classes[n].includes(c.cle)), nb = d.eleves.filter(e=>e.classe === n).length;
  const x = txt("button", "retirer", "Retirer"); x.type = "button";
  x.setAttribute("aria-label", "Retirer la classe " + n);
  x.addEventListener("click", ()=>{ if(confirm("Retirer la classe " + n + " ? Ses élèves ne verront plus aucun cours tant que tu ne les as pas déplacés.")) appelCl("retirerClasse", n); });
  tete.append(txt("h3", "nom", n), txt("span", "maj", nb + " élève" + (nb > 1 ? "s" : "")), x);
  actions.append(...[caseModeCours(n, d), caseChat(n, d), caseDevoirs(n, d), caseRevisions(n, d)].filter(Boolean));
  if(DEVOIRS_VUS.has(n)) carte.classList.add("large");   // le tableau des devoirs prend toute la largeur
  const puces = txt("ul", "cl-ouverts");
  puces.replaceChildren(...ouverts.map(c=>{ const li = txt("li", null, c.titre); li.title = c.cle; return li; }));
  if(!ouverts.length) puces.append(txt("li", "vide", "Aucun cours ouvert pour l’instant."));
  const pli = txt("details", "cl-tous"), resume = txt("summary", null, "Choisir les cours — " + ouverts.length + " ouvert" + (ouverts.length > 1 ? "s" : "") + " sur " + d.cours.length);
  pli.open = PLIS_CL.has(n);
  pli.addEventListener("toggle", ()=>{ if(pli.open) PLIS_CL.add(n); else PLIS_CL.delete(n); });
  const choix = txt("div", "cl-choix");
  choix.replaceChildren(...d.cours.map(c=>{
    const l = txt("label"), cb = txt("input"); cb.type = "checkbox"; cb.checked = d.classes[n].includes(c.cle);
    l.title = c.cle;
    cb.setAttribute("aria-label", c.titre + " pour " + n);
    cb.addEventListener("change", ()=>appelCl("activerCours", n, c.cle, cb.checked));
    l.append(cb, document.createTextNode(c.titre)); return l; }));
  pli.append(resume, choix);
  carte.append(tete, ...(actions.childNodes.length ? [actions] : []), puces, pli);
  if(d.modes && d.modes[n]) carte.classList.add("en-mode");
  return carte;
}
function dessineClasses(d){
  CL = d;
  if($("seance")) caseAutresClasses();   // les classes qui ont ce cours ouvert viennent d'arriver
  const noms = Object.keys(d.classes).sort();
  /* Une page gardée en cache par le serveur porte encore l'ancien tableau : on le remplace sur place. */
  let liste = $("cl-liste");
  if(!liste){ liste = txt("div", "cl-liste"); liste.id = "cl-liste"; $("cl-corps").closest(".defile").replaceWith(liste); }
  liste.replaceChildren(...noms.map(n=>carteClasse(n, d)));
  if(!noms.length) liste.replaceChildren(txt("p", "vide", "Aucune classe : ajoute-en une ci-dessous."));
  const filtre = $("el-filtre"), avant = filtre.value;
  filtre.replaceChildren(...[["", "Toutes les classes"], ...noms.map(n=>[n, n]), ["?", "Classe retirée"]].map(([v, t])=>{ const o = txt("option", null, t); o.value = v; return o; }));
  filtre.value = [...filtre.options].some(o=>o.value===avant) ? avant : "";
  dessineEleves();
  $("panneau-classes").hidden = false;
  signatureBloc = null;   // les cartes viennent de reprendre le fil du chat : le bloc de la vue cours le récupère
  dessineBlocSeance();
  bandeauSuitLaSeance();
  $("eleves-statut").textContent="Liste à jour. Les changements de classe sont enregistrés après confirmation du serveur.";
}
/* « Je m'occupe » : une case 🎁 à côté du nom. Cochée = la récompense est ouverte une heure pour cet élève.
   Partagée par le suivi en direct et la liste des élèves. */
function boutonAtelierCode(e){
  const seance = e._seance || choisie(), cours = $("cours").value;
  const fin = Number(e.atelierCode), actif = fin > Date.now();
  const heure = new Date(fin).toLocaleTimeString("fr-BE",{hour:"2-digit",minute:"2-digit"});
  const b = txt("button","btn vide",actif ? "Retirer Code · " + heure : "Code · 15 min");
  b.type = "button";
  b.title = actif ? "Fermer l’atelier sur la fiche de cet élève" : "Autoriser uniquement l’atelier de programmation, pendant le travail individuel";
  b.setAttribute("aria-label", b.title + " · " + nom(e.email));
  b.addEventListener("click", async () => {
    if(MAIN.veille) return;
    b.disabled = true;
    try {
      await serveur("autoriserAtelierCode", cours, seance.classe, seance.debut, e.email, !actif);
      charge();
    } catch(err){ b.disabled = false; erreur(err); }
  });
  return b;
}
function caseRecompense(e, apres){
  const fin = Number(e.recompense) || 0, l = txt("label", "recompense"), c = txt("input");
  c.type = "checkbox"; c.checked = !!fin;
  l.title = fin ? "Je m’occupe ouvert jusqu’à " + new Date(fin).toLocaleTimeString("fr-BE",{hour:"2-digit",minute:"2-digit"}) + " — décocher pour retirer" : "Cocher pour ouvrir Je m’occupe (1 h)";
  c.setAttribute("aria-label", (fin ? "Retirer Je m’occupe à " : "Ouvrir Je m’occupe pour ") + nom(e.email));
  l.append(c, document.createTextNode("🎁"));
  if(fin) l.append(txt("span", null, new Date(fin).toLocaleTimeString("fr-BE",{hour:"2-digit",minute:"2-digit"})));
  c.addEventListener("change", ()=>{
    if(!SUIVI){ c.checked = !c.checked; return; }
    c.disabled = true;
    google.script.run.withSuccessHandler(()=>{ (apres || charge)(); })
      .withFailureHandler(err=>{ c.disabled = false; c.checked = !c.checked; erreur(err); })
      .recompenser(e.email, c.checked);
  });
  return l;
}
function dessineEleves(){
  const noms = Object.keys(CL.classes).sort(), f = $("el-filtre").value;
  const liste = CL.eleves.filter(e => !f || (f === "?" ? !CL.classes[e.classe] : e.classe === f))
    .sort((a, b) => a.classe.localeCompare(b.classe) || nom(a.email).localeCompare(nom(b.email)));
  $("el-compte").textContent = liste.length + " élève" + (liste.length > 1 ? "s" : "");
  $("el-corps").replaceChildren(...liste.map(e=>{
    const tr = txt("tr"), td = txt("td"), sel = txt("select");
    const nomEl = txt("td", "nom", nom(e.email)); nomEl.title = e.email; nomEl.append(caseRecompense(e, chargeClasses));
    const options = [["", "À choisir"], ...(CL.classes[e.classe] ? [] : [[e.classe, e.classe + " (retirée)"]]), ...noms.map(n=>[n, n])];
    sel.replaceChildren(...options.map(([v, t])=>{ const o = txt("option", null, t); o.value = v; return o; }));
    sel.value = e.classe; sel.setAttribute("aria-label", "Classe de " + nom(e.email));
    sel.addEventListener("change", ()=>appelCl("changerClasse", e.email, sel.value));
    td.append(sel); tr.append(nomEl, td);
    if(INTERV) tr.append(caseInterventions(e.email));
    return tr; }));
  const th = $("el-corps").closest("table").querySelector("thead tr");   // la page en cache n'a pas la colonne
  if(th && INTERV && th.children.length < 3) th.append(txt("th", null, "Interventions"));
  if(th && th.children[2]) th.children[2].hidden = !INTERV;
}
/* Onglet Élèves : les interventions de l'année, par élève (« J'ai intervenu » et « Aide traitée »). Lues à l'ouverture
   de l'onglet, une minute de cache côté serveur. Un clic sur le nombre déplie la liste. */
let INTERV = null; const INTERV_VUS = new Set();
const DATE_COURTE = t => new Date(t).toLocaleString("fr-BE",{weekday:"short",day:"numeric",month:"numeric",hour:"2-digit",minute:"2-digit"});
function caseInterventions(email){
  const td = txt("td"), l = (INTERV.eleves[email] || []).slice().sort((a, b)=>b.t - a.t);
  if(!l.length){ td.append(txt("span", "vide", "—")); return td; }
  const parMotif = Object.keys(MOTIFS_INTERVENTION).map(m=>[m, l.filter(x=>x.motif === m).length]).filter(x=>x[1]);
  const b = txt("button", "btn vide", "🤝 " + l.length); b.type = "button";
  b.setAttribute("aria-expanded", String(INTERV_VUS.has(email)));
  b.addEventListener("click", ()=>{ if(INTERV_VUS.has(email)) INTERV_VUS.delete(email); else INTERV_VUS.add(email); dessineEleves(); });
  td.append(b, txt("span", "maj", " " + parMotif.map(([m, k])=>MOTIFS_INTERVENTION[m].toLowerCase() + " " + k).join(" · ")));
  if(INTERV_VUS.has(email)){
    const ul = txt("ul", "liste-interventions");
    ul.replaceChildren(...l.map(x=>txt("li", null, DATE_COURTE(x.t) + " · " + (TITRES_COURS[x.cours] || x.cours) + (x.bloc ? " · bloc " + x.bloc : "") + " · " + (MOTIFS_INTERVENTION[x.motif] || x.motif))));
    td.append(ul);
  }
  return td;
}
function chargeInterventions(){
  if(SUIVI && typeof google.script.run.interventionsEleves !== "function") return;
  serveurCl("interventionsEleves").then(r=>{ INTERV = r; if(CL) dessineEleves(); }, erreur);
}
$("el-filtre").addEventListener("change", dessineEleves);
$("cl-ajout").addEventListener("submit", ev=>{ ev.preventDefault(); const n = $("cl-nom").value.trim(); if(n){ $("cl-nom").value = ""; appelCl("ajouterClasse", n); } });
/* Un déploiement antérieur ne connaît pas classesEtCours : le panneau reste caché, sans erreur. */
const chargeClasses = () => serveurCl("classesEtCours").then(dessineClasses, ()=>{
  $("eleves-statut").textContent="La liste ne se charge pas. Recharge cette page avec le compte professeur.";
});

function lecteurCatalogue(){
  return globalThis.CatalogueCours ? Promise.resolve(globalThis.CatalogueCours)
    : new Promise((ok,ko)=>{const s=document.createElement('script');s.src='https://root75.github.io/campin-public/pas-a-pas/catalogue.js';s.onload=()=>ok(globalThis.CatalogueCours);s.onerror=()=>ko(Error('Le lecteur du catalogue ne se charge pas.'));document.head.append(s);});
}
function cataloguePublic(frais=false){return lecteurCatalogue().then(c=>c.charger(frais));}

let tableauDemarre=false;
function demarre(cours){
  const avant=$("cours").value;
  $("cours").replaceChildren(...cours.map(c=>{const o=txt("option",null,TITRES_COURS[c]||c);o.value=c;return o;}));
  const meme=cours.includes(avant);
  if(meme) $("cours").value=avant;
  if(!tableauDemarre){
    $("cours").addEventListener("change",()=>{majVoirCours();chargeRessourcesProf();chargeSeances();});
    $("seance").addEventListener("change",charge);
    document.addEventListener("visibilitychange",rafraichitSelonOnglet);planifieCharge();tableauDemarre=true;
  }
  if(!meme || !$("seance").options.length) chargeSeances(); else charge();
  majVoirCours();chargeRessourcesProf();chargeSequence();chargeClasses();
}
function appliqueCatalogue(data){
  for(const obj of [FICHES,NB_BLOCS,TITRES_COURS]) Object.keys(obj).forEach(k=>delete obj[k]);
  data.cours.forEach(c=>{FICHES[c.id]=CatalogueCours.BASE+c.chemin;NB_BLOCS[c.id]=c.etapes;TITRES_COURS[c.id]=c.titre;});
  DEMO_CL.d.cours=data.cours.map(c=>({cle:c.id,titre:c.titre}));
}
// Compatibilité avec le HTML gardé temporairement en cache par Apps Script.
function prepareOutils(){
 const header=document.querySelector("header");
 for(const [id,titre] of [["gestion","Gestion des parcours"],["ressources","Ressources professeur"]]){
  if(!$(id+"-menu")){const d=txt("details"),corps=txt("div","contenu-menu");d.id=id+"-menu";d.append(txt("summary",null,titre),corps);header.append(d);}
 }
 if(!$("gestion-actions")){const d=txt("div");d.id="gestion-actions";$("gestion-menu").querySelector(".contenu-menu").append(d);}
 if(!$("gestion-attente")){const d=txt("p","astuce","Les commandes de reprise attendent la confirmation du serveur.");d.id="gestion-attente";d.hidden=true;$("gestion-menu").querySelector(".contenu-menu").append(d);}
 if(!$("filtres-eleves")){const d=txt("div");d.id="filtres-eleves";$("lignes").closest("section").prepend(d);}
}
prepareOutils();
const actualiser=txt("button","btn vide","Actualiser le catalogue");actualiser.type="button";actualiser.id="catalogue-actualiser";
$("gestion-actions").append(actualiser);
const catalogueEtat=txt("p","astuce");catalogueEtat.id="catalogue-etat";catalogueEtat.setAttribute("role","status");
$("gestion-menu").querySelector(".contenu-menu").append(catalogueEtat);
async function chargeCatalogue(frais=false){
  actualiser.disabled=true;catalogueEtat.textContent="Chargement du catalogue…";
  try{
    let data, liste, avertissement="";
    if(SUIVI){
      try{
        const d=await new Promise((ok,ko)=>google.script.run.withSuccessHandler(ok).withFailureHandler(ko).catalogueCours(frais));
        // Le même schéma est vérifié dans le navigateur ; le serveur garde son contrôle indépendant.
        await lecteurCatalogue(); // ne relit pas le JSON : le serveur peut utiliser son dernier catalogue valide
        data=CatalogueCours.valider({version:d.version,cours:d.cours});liste=data.cours.map(c=>c.id);
        avertissement=d.avertissement||"";
      }catch(e){
        // Ancien serveur : garder uniquement ses cours réellement reconnus, jamais en inventer.
        liste=await new Promise((ok,ko)=>google.script.run.withSuccessHandler(ok).withFailureHandler(ko).listeCours());
        data=await cataloguePublic(frais);
        liste=liste.filter(id=>data.cours.some(c=>c.id===id));
        avertissement="Le serveur utilise encore sa liste fixe : mettre à jour Code.gs une fois pour activer le catalogue dynamique.";
      }
    }else{
      data=await cataloguePublic(frais);liste=data.cours.map(c=>c.id);
    }
    appliqueCatalogue(data);demarre(liste);
    catalogueEtat.textContent=avertissement || ("Catalogue à jour · "+data.cours.length+" cours. Actualiser ne modifie ni les ouvertures ni la séance.");
  }catch(e){catalogueEtat.textContent="Catalogue non actualisé : "+e.message+" Les réglages et la séance sont conservés.";}
  finally{actualiser.disabled=false;}
}
actualiser.addEventListener("click",()=>chargeCatalogue(true));
if(!SUIVI){document.title="APERÇU FICTIF — tableau professeur";$("demo").hidden=false;}
// Le raccourci public reste la source de l'adresse du tableau pour les nouveaux onglets.
const ACCES_PROF = "https://root75.github.io/campin-public/prof/";
async function liensProf(){
  try {
    const reponse = await fetch(ACCES_PROF,{credentials:"omit"});
    if(!reponse.ok) return;
    const doc = new DOMParser().parseFromString(await reponse.text(),"text/html");
    const url = new URL(doc.querySelector("main a[href]").href);
    if(url.protocol!=="https:" || url.hostname!=="script.google.com" || url.searchParams.get("vue")!=="prof") return;
    for(const [nom,o] of Object.entries(ONGLETS)){
      if(o.id) url.searchParams.set("onglet",nom); else url.searchParams.delete("onglet");
      if($(o.lien)) $(o.lien).href=url.href;
    }
  } catch(e){ /* Le clic ordinaire reste sur place et le raccourci ouvre la séance. */ }
}
/* Trois onglets dans la même page : Séance (le tableau du cours), Cours et classes, Élèves. On passe de l'un à
   l'autre sans recharger : le suivi continue, et les cloches restent comptées dans le titre de l'onglet du navigateur.
   ?onglet=classes ou ?onglet=eleves ouvre directement cet onglet. Même script, mêmes droits professeur. */
const ONGLETS={seance:{lien:'onglet-seance'},classes:{id:'panneau-classes',lien:'gestion-classes-lien'},eleves:{id:'gestion-eleves',lien:'gestion-eleves-lien'}};
function montreOnglet(nom){
  const o=ONGLETS[nom]||ONGLETS.seance;
  document.body.classList.toggle('vue-onglet',!!o.id);
  Object.values(ONGLETS).forEach(x=>{
    if(x.id){$(x.id).classList.toggle('onglet-actif',x===o);if(x===o)$(x.id).hidden=false;}
    const a=$(x.lien);if(a){a.classList.toggle('ici',x===o);if(x===o)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');}
  });
  /* Le fil du chat n'existe qu'une fois : il suit l'onglet affiché (carte de classe ou case du haut). */
  signatureBloc=null;
  if(CL){if(o.id)dessineClasses(CL);else dessineBlocSeance();}
  else if(o.id)chargeClasses();   // même si le catalogue ne répond pas
  if(nom==='eleves')chargeInterventions();
  /* « vue: prof » reste dans l'adresse : sans lui, un rafraîchissement (F5) rouvrait /exec, l'accueil élève, et pendant
     une séance la fiche de la classe (Vincent, 03/12/2026). */
  try{if(SUIVI&&google.script.history)google.script.history.replace(null,o.id?{vue:'prof',onglet:nom}:{vue:'prof'},'');}catch(e){}
}
function ouvreVueProf(parametres){
  if(SUIVI) liensProf();
  const lien=o=>SUIVI?ACCES_PROF:location.pathname+(o?'?onglet='+o:'');
  for(const [nom,o] of Object.entries(ONGLETS)){
    const a=$(o.lien);if(!a)continue;
    a.href=lien(o.id?nom:'');a.target='_top';
    /* Avec la bande du haut, un clic change d'onglet sur place ; sur une page en cache, le lien recharge. */
    if($("onglets"))a.addEventListener('click',ev=>{if(ev.ctrlKey||ev.metaKey||ev.shiftKey)return;ev.preventDefault();montreOnglet(nom);});
  }
  montreOnglet(parametres.onglet);
  chargeCatalogue();
}
// L'URL extérieure est obtenue par le pont Apps Script, sans modifier les droits professeur.
if(SUIVI&&google.script.url?.getLocation)google.script.url.getLocation(l=>ouvreVueProf(l.parameter||{}));
else ouvreVueProf(Object.fromEntries(new URLSearchParams(location.search)));




/* « J'ai intervenu » (Vincent, 25/11/2026) : sur chaque ligne, qu'il ait sonné ou non. Un clic, puis le motif dans
   une petite fenêtre (le tableau se redessine toutes les 15 s : un menu dans la ligne se refermerait). Pendant
   10 s, « Annuler » sous le menu. « 🤝 n » = les passages de la séance, cloches traitées comprises. Un serveur
   antérieur ne connaît pas intervenir : pas de bouton. */
const MOTIFS_INTERVENTION = { consigne:"Consigne", technique:"Technique", comportement:"Comportement", cloche:"Sur cloche" };
function boutonIntervention(e, d){
  if(SUIVI && typeof google.script.run.intervenir !== "function") return null;
  const liste = e.interventions || [], b = txt("button", "btn vide intervenir", "🤝" + (liste.length ? " " + liste.length : ""));
  b.type = "button";
  const parMotif = Object.keys(MOTIFS_INTERVENTION).map(m=>[m, liste.filter(x=>x.motif === m).length]).filter(x=>x[1]);
  b.title = "J’ai intervenu auprès de cet élève" + (liste.length ? " — déjà " + parMotif.map(([m, k])=>MOTIFS_INTERVENTION[m].toLowerCase() + " " + k).join(", ") : "");
  b.setAttribute("aria-label", "J’ai intervenu auprès de " + nom(e.email) + (liste.length ? " (" + liste.length + " cette séance)" : ""));
  b.addEventListener("click", ()=>choisirMotif(nom(e.email)).then(motif=>{
    if(!motif) return;
    const cours = $("cours").value, seance = e._seance || choisie(), bloc = blocDe(Object.assign({}, e, { aide:null }));
    b.disabled = true;
    const appel = SUIVI ? new Promise((ok, ko)=>google.script.run.withSuccessHandler(ok).withFailureHandler(ko).intervenir(cours, e.email, seance.debut, bloc, motif))
      : Promise.resolve(DEMO_INTERVENTIONS.ajoute(e, motif));
    appel.then(r=>{ annonceIntervention(e, cours, r.id, motif); charge(); }, err=>{ b.disabled = false; erreur(err); });
  }));
  return b;
}
function choisirMotif(qui){
  let d = $("dlg-intervention");
  if(!d){
    d = document.createElement("dialog"); d.id = "dlg-intervention";
    d.innerHTML = '<form method="dialog"><h2>J’ai intervenu</h2><p id="dlg-intervention-qui"></p><div class="reglages">'
      + '<button class="btn" value="consigne">Consigne</button><button class="btn" value="technique">Technique</button>'
      + '<button class="btn" value="comportement">Comportement</button></div>'
      + '<p class="astuce">Consigne : il ne savait pas quoi faire. Technique : un clic, un menu, l’ordinateur. Comportement : un recadrage.</p>'
      + '<div class="reglages"><button class="btn vide" value="" formnovalidate>Annuler</button></div></form>';
    document.body.append(d);
  }
  d.querySelector("#dlg-intervention-qui").textContent = "Auprès de " + qui + ". Pourquoi ?";
  return new Promise(ok=>{ d.onclose = ()=>ok(d.returnValue || ""); d.returnValue = ""; d.showModal(); d.querySelector("button").focus(); });
}
/* Le bandeau « Annuler » vit sous le menu, pas dans la ligne : il survit au rafraîchissement. */
let minuterieIntervention = 0;
function annonceIntervention(e, cours, id, motif){
  let z = $("intervention-notee");
  if(!z){ z = txt("p", "demo"); z.id = "intervention-notee"; z.setAttribute("role", "status"); $("chiffres").before(z); }
  const annuler = txt("button", "btn vide", "Annuler"); annuler.type = "button";
  z.replaceChildren(document.createTextNode("🤝 Intervention notée pour " + nom(e.email) + " (" + MOTIFS_INTERVENTION[motif].toLowerCase() + "). "), annuler);
  z.hidden = false; clearTimeout(minuterieIntervention);
  minuterieIntervention = setTimeout(()=>{ z.hidden = true; }, 10000);
  annuler.addEventListener("click", ()=>{
    annuler.disabled = true; clearTimeout(minuterieIntervention);
    const appel = SUIVI ? new Promise((ok, ko)=>google.script.run.withSuccessHandler(ok).withFailureHandler(ko).annulerIntervention(cours, e.email, id))
      : Promise.resolve(DEMO_INTERVENTIONS.retire(e, id));
    appel.then(()=>{ z.textContent = "Intervention annulée."; minuterieIntervention = setTimeout(()=>{ z.hidden = true; }, 3000); charge(); }, erreur);
  });
}
/* Aperçu fictif : les interventions restent dans la page. */
const DEMO_INTERVENTIONS = { par:{ "adam.peeters@example.invalid":[{ t:Date.now() - 600000, motif:"technique", id:"i1" }, { t:Date.now() - 300000, motif:"cloche", id:"" }] },
  ajoute(e, motif){ const id = "i" + Date.now(); (this.par[e.email] = this.par[e.email] || []).push({ t:Date.now(), motif, id }); return { id }; },
  retire(e, id){ this.par[e.email] = (this.par[e.email] || []).filter(x=>x.id !== id); return { annulee:true }; } };

/* « ✓ Valider » (Vincent, 01/12/2026) : le professeur valide lui-même les étapes 1 à N d'un élève. Deux usages : il a
   fait le geste mais bute sur la preuve ; le cours a été refondu et il avait déjà fait ces étapes. Une ligne
   « valide-prof » au Journal, rien d'effacé, pas d'étoile au trésor ; les étapes validées ainsi sont hachurées dans
   sa barre. Pour revenir en arrière : « Recommencer ». Pas de bouton pour un élève qui a fini, sur une séance
   terminée, ni avec un serveur antérieur qui ne connaît pas validerEleve. */
function boutonValider(e, d, n){
  if(SUIVI && (typeof google.script.run.validerEleve !== "function" || !(e._d||d).peutReprendre)) return null;
  if(e.fini || e.atteint >= n) return null;
  const b = txt("button", "btn vide valider", "✓ Valider"); b.type = "button";
  b.title = "Valider moi-même des étapes pour cet élève, sans preuve";
  b.setAttribute("aria-label", "Valider des étapes pour " + nom(e.email));
  b.addEventListener("click", ()=>choisirValidation(nom(e.email), n, e).then(bloc=>{
    if(!bloc) return;
    const cours = $("cours").value, seance = e._seance || choisie();
    b.disabled = true;
    const appel = SUIVI ? new Promise((ok, ko)=>google.script.run.withSuccessHandler(ok).withFailureHandler(ko).validerEleve(cours, e.email, seance.debut, bloc))
      : Promise.resolve(DEMO_VALIDEES.ajoute(e, bloc));
    appel.then(()=>{ annonceValidation(e, bloc); charge(); }, err=>{ b.disabled = false; erreur(err); });
  }));
  return b;
}
/* Ce qu'il reste à dire à l'élève, sous le menu et pas dans la ligne : le bandeau survit au rafraîchissement. */
let minuterieValidation = 0;
function annonceValidation(e, bloc){
  let z = $("validation-notee");
  if(!z){ z = txt("p", "demo"); z.id = "validation-notee"; z.setAttribute("role", "status"); $("chiffres").before(z); }
  z.textContent = "✓ "+nom(e.email)+" : validé jusqu’à l’étape "+bloc+". Sa fiche avance seule s’il a sonné la cloche ; sinon, dis-lui de recharger sa page (touche F5).";
  z.hidden = false; clearTimeout(minuterieValidation);
  minuterieValidation = setTimeout(()=>{ z.hidden = true; }, 20000);
}
/* La petite fenêtre : jusqu'à quelle étape valider. Proposée d'office : l'étape où il est. Rend le numéro, ou 0. */
function choisirValidation(qui, n, e){
  let d = $("dlg-valider");
  if(!d){
    d = document.createElement("dialog"); d.id = "dlg-valider";
    d.innerHTML = '<form method="dialog"><h2>Valider des étapes</h2><p id="dlg-valider-qui"></p>'
      +'<label>Valider jusqu’à l’étape <select id="dlg-valider-etape" aria-label="Dernière étape à valider"></select></label>'
      +'<p class="astuce" id="dlg-valider-effet"></p>'
      +'<div class="reglages"><button class="btn" value="ok">Valider</button><button class="btn vide" value="annuler" formnovalidate>Annuler</button></div></form>';
    document.body.append(d);
  }
  const sel = d.querySelector("#dlg-valider-etape"), effet = d.querySelector("#dlg-valider-effet"), fait = Math.min(e.atteint, n);
  const ici = Math.min(n, Math.max(fait+1, blocDe(Object.assign({}, e, { aide:null }))));
  sel.replaceChildren(...Array.from({length:n-fait},(_,i)=>{ const k = fait+1+i, o = txt("option",null,"Étape "+k+(k===ici ? " (il y est)" : "")); o.value = k; return o; }));
  sel.value = String(ici);
  const dit = () => { const k = Number(sel.value);
    effet.textContent = (k>fait+1 ? "Les étapes "+(fait+1)+" à "+k+" sont validées" : "L’étape "+k+" est validée")
      +" sans preuve"+(k<n ? ", il continue à l’étape "+(k+1) : ", il arrive à la fin du cours")+". Rien n’est effacé ; pour revenir en arrière : « Recommencer »."; };
  sel.onchange = dit; dit();
  d.querySelector("#dlg-valider-qui").textContent = qui+" : jusqu’ici, "+fait+" étape(s) validée(s) sur "+n+".";
  return new Promise(ok=>{ d.onclose = ()=>ok(d.returnValue==="ok" ? Number(sel.value) : 0); d.returnValue = ""; d.showModal(); });
}
/* Aperçu fictif : les validations restent dans la page. */
const DEMO_VALIDEES = { par:{ "lucas.renard@example.invalid":4 },
  ajoute(e, bloc){ this.par[e.email] = bloc; return { valide:true, bloc }; },
  applique(e){ const k = this.par[e.email]; if(!k) return e;
    if(k > e.atteint){ e.parProf = Array.from({length:k-e.atteint},(_,i)=>e.atteint+1+i); e.atteint = k; e.erreursIci = 0; if(e.aide && e.aide.bloc<=k) e.aide = null; }
    else e.parProf = [k];
    return e; } };

/* « Recommencer » : une petite fenêtre demande à quelle étape l'élève reprend. Les étapes d'avant restent validées ;
   celle-ci et les suivantes sont à refaire. Rend le numéro choisi, ou 0 si on annule. */
function choisirEtape(qui, n, atteint){
  let d = document.getElementById("dlg-reprise");
  if(!d){
    d = document.createElement("dialog"); d.id = "dlg-reprise";
    d.innerHTML = '<form method="dialog"><h2>Faire recommencer</h2><p id="dlg-reprise-qui"></p>'
      +'<label>Reprendre à l’étape <select id="dlg-reprise-etape" aria-label="Étape de reprise"></select></label>'
      +'<p class="astuce" id="dlg-reprise-effet"></p>'
      +'<div class="reglages"><button class="btn" value="ok">Recommencer</button><button class="btn vide" value="annuler" formnovalidate>Annuler</button></div></form>';
    document.body.append(d);
  }
  const sel = d.querySelector("#dlg-reprise-etape"), effet = d.querySelector("#dlg-reprise-effet");
  sel.replaceChildren(...Array.from({length:n},(_,i)=>{ const o = txt("option",null,"Étape "+(i+1)+(i+1<=atteint ? " ✓" : "")); o.value = i+1; return o; }));
  sel.value = "1";
  const dit = () => { const k = Number(sel.value);
    effet.textContent = (k>1 ? "Les étapes 1 à "+(k-1)+" restent validées. " : "")+"L’étape "+k+" et les suivantes sont à refaire. L’historique est conservé."; };
  sel.onchange = dit; dit();
  d.querySelector("#dlg-reprise-qui").textContent = atteint == null ? qui+" : ceux qui ont dépassé l’étape choisie la refont, les autres ne changent rien."
    : qui+" : jusqu’ici, "+Math.min(atteint,n)+" étape(s) validée(s) sur "+n+".";
  return new Promise(ok => { d.onclose = () => ok(d.returnValue==="ok" ? Number(sel.value) : 0); d.returnValue = ""; d.showModal(); });
}
/* « Revoir une autre leçon… » ouvert ou refermé : le tableau au repos montre ou cache le lien et le cours collectif. */
if($("autre-seance")) $("autre-seance").addEventListener("toggle", ()=>{ document.body.classList.toggle("sans-classe", sansClasse()); dessineEtatSeq(); dessineBlocSeance(); });
