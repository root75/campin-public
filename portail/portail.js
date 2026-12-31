(() => {
/* Mon portail — le script de portail/index.html.
   Servie par Apps Script, la page demande « portail » au serveur et se remplit avec l'élève reconnu.
   Ouverte sur GitHub Pages, elle reste publique et pose une seule question au serveur : « ce navigateur
   a-t-il un compte de l'école ? » (réponse oui / non, sans identité). Si oui, elle passe à la page connectée. */
const EXEC = "https://script.google.com/a/macros/arcampin.be/s/AKfycbyOPTaq-L1PuittB1rkkiL9OOtShFc2WpiD8H_pH_INaw9ePWenCzhlIPlHu4zBOgLk/exec";
const SUIVI = typeof google !== "undefined" && google.script && google.script.run;
const $ = id => document.getElementById(id);

/* ----- Mode clair / sombre : un confort par navigateur, la page marche sans. Clair par défaut (Vincent, 01/12/2026) :
   seul l'élève qui a choisi le sombre avec le bouton le retrouve. ----- */
const racine = document.documentElement;
function theme(t){ racine.dataset.theme = t; $("theme").textContent = t === "light" ? "Mode sombre" : "Mode clair"; }
let garde = ""; try { garde = localStorage.getItem("portail-theme") || ""; } catch(e) {}
theme(garde === "dark" ? "dark" : "light");
$("theme").addEventListener("click", () => {
  const t = racine.dataset.theme === "light" ? "dark" : "light";
  theme(t); try { localStorage.setItem("portail-theme", t); } catch(e) {}
});

/* ----- La date du jour, en toutes lettres, et sous la forme qui sert à nommer un travail. ----- */
function dateNom(d){ return String(d.getFullYear()) + String(d.getMonth() + 1).padStart(2, "0") + String(d.getDate()).padStart(2, "0"); }
function dateJour(d){ const t = d.toLocaleDateString("fr-BE", { weekday:"long", day:"numeric", month:"long", year:"numeric" }); return t.charAt(0).toUpperCase() + t.slice(1); }
{ const d = new Date(); $("date-jour").textContent = dateJour(d); $("date-nom").textContent = dateNom(d); $("date").hidden = false; }

/* Les cours (identifiants de pas-a-pas/cours.json) où l'élève crée un document et le nomme « AAAAMMJJ Titre – Prénom Nom ».
   Ajouter un cours ici = la ligne « Pour nommer ton travail » apparaît pour les classes qui le suivent. */
const NOMMER = ["rat-de-ville-formatif", "rat-de-ville-6"];

/* ----- État connecté : tout vient du serveur. ----- */
function affiche(d){
  if(!d || !d.email){ mathsAnnee(""); defiAnnee(""); return; }   // compte hors école : la page reste dans son état public
  $("non-connecte").hidden = true;
  $("bonjour").textContent = "Bonjour " + (d.prenom || "") + ", par où commences-tu ?";
  /* Élève sans classe : aucun lien pour choisir une classe (Vincent, 15/12/2026). Les élèves des autres professeurs
     passent par ce portail, et le premier choix est définitif côté serveur ; les siens arrivent par le lien de « Mes cours » donné au cours. */
  $("compte").replaceChildren("Connecté avec ", gras(d.email), d.prof ? " · professeur" : d.classe ? " · classe " : "", d.prof ? "" : d.classe ? gras(d.classe) : "");
  if(d.apercu) $("compte").replaceChildren("Aperçu : tu vois le portail comme un élève de ", gras(d.apercu), " (rien n'est enregistré)");
  $("compte").hidden = false;
  voirEnTantQue(d);
  $("porte-cours").href = d.mesCours;
  // Les blocs des cours (class « du-cours ») : pour le professeur et pour un élève de ses classes, pas pour les autres.
  if(d.prof || d.classe) racine.dataset.mesCours = "oui";
  /* Professeur (pas en « Voir en tant que ») : les portes « Mes cours » / « Je révise » et les révisions sont pour les
     élèves ; le professeur a le lien « Tableau du professeur » et voit leur portail par « Voir en tant que »
     (Vincent, 19/12/2026 : « trop de boutons »). */
  if(d.prof && !d.apercu) racine.dataset.prof = "oui";
  if(d.devoirs){
    $("porte-devoirs").href = d.devoirs;
    $("devoirs-detail").textContent = "Ouvrir le Classroom de " + d.classe + " ▸";
  }
  if(d.seance) montreSeance(d.seance, d);
  if(!d.prof && !d.apercu) lienPortail(d.lien);
  if(d.prof && d.tableau){ $("lien-prof").href = d.tableau; $("lien-prof").hidden = false; }
  const annee = /^[123]/.test(d.classe || "") ? d.classe[0] : "";
  // « Je révise », la seconde porte, et « Toutes les révisions », plus bas : l'année de la classe. (Une page servie
  // depuis le cache du serveur peut ne pas encore avoir le second lien : d'où le contrôle.)
  if(annee) for(const id of ["porte-revise", "toutes-revisions"]){ const a = $(id); if(a) a.href = SITE + "revisions/?niveau=" + annee; }
  mathsAnnee(annee, d.prof || d.apercu ? "" : d.classe);
  defiAnnee(annee);
  // L'activité du jour (portail/activite.js) choisit ses phrases et ses mots d'après l'année et les cours de la classe.
  globalThis.CuriositeClasse = { apercu:!!d.apercu, semaine:d.curiosite||null,
    groupes:d.prof&&!d.apercu?d.selectionsCurieuses:null };
  globalThis.PortailClasse = { annee, cours: Array.isArray(d.cours) ? d.cours : [], prof: !!d.prof };
  try { document.dispatchEvent(new CustomEvent("portail-classe")); } catch(e) {}
  if(!d.prof || d.apercu) mesRevisions(d.cours);
  // La date sous la forme AAAAMMJJ : seulement pour une classe qui suit un cours où l'on crée et nomme un document.
  if(Array.isArray(d.cours) && d.cours.some(c => NOMMER.includes(c))) $("date-nommer").hidden = false;
  if((!d.prof || d.apercu) && d.devoirs && SUIVI){
    // Un serveur pas encore republié ne connaît pas mesDevoirs : la porte « Mes devoirs » suffit alors.
    // En « Voir en tant que », le professeur reçoit les devoirs publiés du cours de la classe, sans remise de personne.
    try {
      const appel = google.script.run.withSuccessHandler(r => montreDevoirs(r && r.liste)).withFailureHandler(() => {});
      if(typeof appel.mesDevoirs === "function") appel.mesDevoirs(d.apercu || "");
    } catch(e) {}
    // Les dernières annonces du flux du cours ; même prudence pour un serveur qui ne connaît pas mesAnnonces.
    try {
      const appel = google.script.run.withSuccessHandler(r => montreAnnonces(r && r.liste, d.devoirs)).withFailureHandler(() => {});
      if(typeof appel.mesAnnonces === "function") appel.mesAnnonces();
    } catch(e) {}
  }
  // Le cours s'ouvre seul : ni chat ni défi du portail derrière lui (le cours a les siens).
  const suite = () => { chatPortail(d); defiConnecte(d); guetteSeance(d); };
  if(seanceAOuvrir(d)) ouvreSeance(d.seance).then(ouvert => { if(!ouvert) suite(); });
  else suite();
}

/* ----- La séance s'ouvre seule (Vincent, 26/11/2026 : « la séance devrait s'ouvrir », pas attendre un clic sur
   « Ouvrir ma séance »). Les élèves arrivent ici par ?vue=portail (lien « Me connecter », page publique redirigée) :
   ce n'est pas un choix de quitter le cours. Donc :
   - séance déjà ouverte au chargement ▸ le cours s'ouvre tout de suite ;
   - séance ouverte APRÈS l'arrivée ▸ en journée de classe, une question toutes les 30 s pendant l'heure qui suit le
     chargement, onglet visible seulement (même appel que « Mes cours », qui le fait toutes les 5 s).
   Le cours revient devant à CHAQUE arrivée sur le portail tant que la séance court (Vincent, 01/12/2026, après une
   évaluation : les élèves « se sont retrouvés sur la page mais ils ne savaient pas quoi faire »). Avant, il ne s'ouvrait
   qu'une fois par jour dans l'onglet : le cours ouvert ici garde l'adresse du portail, donc une page rechargée ou
   rouverte retombait sur le portail, sans rien rouvrir.
   Une seule exception : l'élève qui a cliqué « Mon portail » dans son cours a choisi de venir ici. Il y reste, pour ce
   cours et pour la journée dans cet onglet, avec son cours en grand, en premier (« Continuer mon cours ▸ »). */
const GUET_SEANCE = 15000, GUET_SEANCE_MAX = 60 * 60000;
const heureDeClasse = t => { const d = new Date(t), h = d.getHours() + d.getMinutes() / 60; return d.getDay() >= 1 && d.getDay() <= 5 && h >= 7.5 && h < 17.5; };
const appelServeur = fn => new Promise((ok, ko) => {
  const pont = google.script.run.withSuccessHandler(ok).withFailureHandler(ko);
  if(typeof pont[fn] === "function") pont[fn](); else ko(new Error(fn));
});
const cleChoisi = s => "portail-choisi:" + s.url + ":" + new Date().toDateString();
function portailChoisi(s){ try { return sessionStorage.getItem(cleChoisi(s)) === "1"; } catch(e) { return false; } }
/* Le cours ouvert dans cette page (elle garde l'adresse du portail). Un clic sur un lien vers le portail, dans ce
   cours, note le choix de l'élève : ce script survit au remplacement de la page, l'écouteur aussi. */
const VERS_PORTAIL = /\/campin-public\/portail\/?([?#].*)?$|[?&]vue=portail\b/;
let seanceOuverte = null;
if(document.addEventListener) document.addEventListener("click", e => {
  const a = seanceOuverte && e && e.target && e.target.closest ? e.target.closest("a[href]") : null;
  if(a && VERS_PORTAIL.test(a.getAttribute("href") || "")) try { sessionStorage.setItem(cleChoisi(seanceOuverte), "1"); } catch(x) {}
}, true);
/* Le cours ne s'ouvre seul que dans UN onglet par jour et par poste (Vincent, 04/12/2026, en 3F : « chaque retour sur le
   portail, même sur un autre onglet, lance le cours, donc impossible pour les élèves de voir le portail »). Même règle
   que le serveur pour ?vue=accueil (dejaAccueilli_). Ensuite, le portail s'affiche, le cours en premier et en grand
   (« Continuer mon cours ▸ »). La fiche servie directement par le serveur pose la même marque
   (pas-a-pas/sequence-eleve.js). */
const cleAuto = cle => "campin-cours-auto:" + cle + ":" + new Date().toDateString();
// La marque porte l'onglet qui a montré le cours : rechargé, CET onglet retrouve son cours ; les autres, le portail.
function dejaOuvert(s){ try { const v = s && localStorage.getItem(cleAuto(s.cle || s.url)); return !!(v && v !== idOnglet()); } catch(e) { return false; } }
function noteOuvert(s){ try { localStorage.setItem(cleAuto(s.cle || s.url), idOnglet() || "?"); } catch(e) {} }
function ouvreSeance(s){
  if(portailChoisi(s) || coursAilleurs() || dejaOuvert(s)) return Promise.resolve(false);
  return appelServeur("rejoindreSeance").then(html => html ? ouvreFiche(html).then(() => { seanceOuverte = s; noteOuvert(s); marqueCours(); return true; }) : false).catch(() => false);
}
/* Un seul onglet porte le cours (Vincent, 03/12/2026 : « le site continue à ouvrir le cours dans chaque nouvel onglet,
   ce qui empêche de voir le portail ; le cours automatique doit se limiter au premier onglet »). Le portail est la page
   de chaque nouvel onglet : sans cette règle, il rouvrait le cours à chaque fois. L'onglet où un cours est ouvert le
   marque dans localStorage (ici, ou pas-a-pas/sequence-eleve.js pour une fiche servie directement par ?vue=accueil) :
   une marque rafraîchie toutes les 30 s, retirée quand l'onglet se ferme ou change de page. Un autre onglet qui voit une
   marque fraîche reste sur le portail, son cours en premier (« Continuer mon cours ▸ »). L'onglet du cours, lui, le
   retrouve toujours : rechargé ou revenu d'une évaluation, il a retiré sa marque en partant (01/12/2026). */
const MARQUE = "campin-cours-ouvert", MARQUE_VIE = 3 * 60000;
function idOnglet(){
  try { let i = sessionStorage.getItem("campin-onglet"); if(!i){ i = Date.now().toString(36) + Math.random().toString(36).slice(2, 8); sessionStorage.setItem("campin-onglet", i); } return i; }
  catch(e) { return ""; }
}
function coursAilleurs(){
  try { const m = JSON.parse(localStorage.getItem(MARQUE) || "null"); return !!(m && m.onglet && m.onglet !== idOnglet() && Date.now() - Number(m.t) < MARQUE_VIE); }
  catch(e) { return false; }
}
function marqueCours(){
  const moi = idOnglet(); if(!moi) return;
  const pose = () => { try { localStorage.setItem(MARQUE, JSON.stringify({ onglet: moi, t: Date.now() })); } catch(e) {} };
  pose(); setInterval(pose, 30000);
  if(typeof addEventListener === "function") addEventListener("pagehide", () => {
    try { const m = JSON.parse(localStorage.getItem(MARQUE) || "null"); if(m && m.onglet === moi) localStorage.removeItem(MARQUE); } catch(e) {}
  });
}
const seanceAOuvrir = d => !!(SUIVI && d.seance && !d.prof && d.classe && !d.apercu && !portailChoisi(d.seance) && !coursAilleurs() && !dejaOuvert(d.seance));
/* Le cours de la classe, en premier et en grand ; le titre de la page le dit aussi à l'élève. */
function montreSeance(s, d){
  $("seance-titre").textContent = s.titre; $("seance-lien").href = s.url; $("maintenant").hidden = false;
  if(d && d.classe && !d.prof && !d.apercu) $("bonjour").textContent = "Bonjour " + (d.prenom || "") + ", ton cours t'attend.";
}
function guetteSeance(d){
  if(!SUIVI || d.prof || !d.classe || d.seance || d.apercu) return;
  const depart = Date.now();
  let enCours = false, minuterie = 0;
  const regarde = () => {
    if(enCours || document.hidden || !heureDeClasse(Date.now())) return;
    if(Date.now() - depart > GUET_SEANCE_MAX){ clearInterval(minuterie); return; }
    enCours = true;
    appelServeur("mesCours").then(r => {
      if(r) lienPortail(r.lien);
      if(!r || !r.seance) return;
      clearInterval(minuterie);
      montreSeance(r.seance, d);
      return ouvreSeance(r.seance).then(ouvert => { if(!ouvert) chatPortail(Object.assign({}, d, { seance: r.seance })); });
    }).catch(() => {}).finally(() => { enCours = false; });
  };
  minuterie = setInterval(regarde, GUET_SEANCE);
  // L'élève revient sur l'onglet du portail : on regarde tout de suite, sans attendre le tour suivant (15/12/2026).
  document.addEventListener("visibilitychange", () => { if(!document.hidden) regarde(); });
}
/* La fiche remplace la page sans document.open : le pont Google garde ses écouteurs (même geste que « Mes cours »). */
async function ouvreFiche(html){
  const page = new DOMParser().parseFromString(html, "text/html");
  const scripts = [...page.querySelectorAll("script")];
  scripts.forEach(s => s.remove());
  document.head.replaceChildren(...page.head.childNodes);
  document.body.replaceChildren(...page.body.childNodes);
  for(const original of [...scripts.filter(s => !s.defer), ...scripts.filter(s => s.defer)]){
    const s = document.createElement("script");
    for(const a of original.attributes) s.setAttribute(a.name, a.value);
    s.removeAttribute("defer"); s.async = false;
    s.textContent = original.textContent;
    if(s.src) await new Promise((ok, ko) => { s.onload = ok; s.onerror = ko; document.body.append(s); });
    else document.body.append(s);
  }
}

/* ----- Le chat de la classe : ouvert et fermé par le professeur. -----
   Comme dans les cours (Vincent, 24/11/2026 : « en bas à droite aussi là ») : un bouton « 💬 Chat » en bas à droite,
   qui ouvre le fil dans un panneau par-dessus la page ; une pastille dit qu'il y a du nouveau.
   Le portail est la page d'accueil de toute l'école : il ne doit pas interroger le serveur en continu. Donc :
   chat ouvert ou séance en cours ▸ une question par minute (le fil, lui, ne se relit toutes les 5 s que panneau
   ouvert) ; ni l'un ni l'autre ▸ rien du tout (l'élève recharge la page quand le professeur ouvre). */
const GUET_CHAT = 60000;
function chatPortail(d){
  if(!SUIVI || d.prof || !d.classe || (!d.chat && !d.seance)) return;
  let bulle = null, charge = null;
  const appel = (fn, ...args) => new Promise((ok, ko) => {
    const pont = google.script.run.withSuccessHandler(ok).withFailureHandler(ko);
    // Un serveur pas encore republié ne connaît pas le chat : on se tait.
    if(typeof pont[fn] === "function") pont[fn](...args); else ko(new Error("Le chat n'est pas encore disponible."));
  });
  const retire = () => { if(bulle){ bulle.retire(); bulle = null; } };   // fermé : le bouton disparaît, messages compris
  function montre(dernier){
    if(bulle) return bulle.signale(dernier);
    charge = charge || new Promise((ok, ko) => {
      if(window.CampinChat) return ok();
      const s = document.createElement("script");
      s.src = SITE + "chat/chat.js?v=filtre-20261210"; s.onload = ok; s.onerror = ko;
      document.head.append(s);
    });
    charge.then(() => { if(!bulle){ bulle = window.CampinChat.bulle({ appel, surFerme: retire }); bulle.signale(dernier); } }, () => { charge = null; });
  }
  const regarde = () => { if(!document.hidden) appel("chatLire", 1e9).then(r => { if(r) lienPortail(r.lien); if(r && r.ouvert) montre(r.dernier); else retire(); }, () => {}); };
  setInterval(regarde, GUET_CHAT);
  if(d.chat) montre(0);
}

/* ----- Mes devoirs : la liste lue par le serveur dans le cours Classroom de la classe. ----- */
/* "passe" ne vient que dans un aperçu (professeur en « Voir en tant que », compte d'essai basculé dans une classe) :
   un devoir publié dont l'échéance est passée, sans remise de personne. Ni en retard, ni rendu. */
const MOTS_DEVOIR = { "retard": "En retard", "a-rendre": "À rendre", "rendu": "Rendu", "corrige": "Corrigé", "passe": "Passé" };
/* Un retard de plus de deux semaines (Vincent, 04/12/2026 : « des travaux de septembre, clôturés depuis longtemps ») ne
   s'affiche plus dans le bandeau rouge : il descend, en gris, « Non rendu », dans la liste du bas. Classroom ne dit pas
   si un devoir est clôturé : on se fie au délai depuis l'échéance. */
const CLOS_APRES = 14 * 86400000;
/** Une cote comme on l'écrit en classe : « 7,5 / 10 ». Rend "" si ce n'est pas une cote sur un total. */
function cote(note, sur){
  const n = Number(note), t = Number(sur);
  if(typeof note !== "number" || !Number.isFinite(n) || n < 0 || !Number.isFinite(t) || t <= 0) return "";
  const fr = v => String(Math.round(v * 100) / 100).replace(".", ",");
  return fr(n) + " / " + fr(t);
}
/** Ce que le portail écrit pour chaque devoir : [{ titre, lien, classe, mot, quand, cote }]. Un état inconnu ou un titre
 *  vide sont écartés ; un lien qui ne mène pas à Classroom est retiré (la ligne reste, sans lien). La cote ne s'écrit
 *  que sur un devoir corrigé : c'est celle que le professeur a rendue dans Classroom. */
function devoirsA(liste, maintenant){
  const sortie = [];
  for(const x of Array.isArray(liste) ? liste : []){
    if(!x || typeof x.titre !== "string" || !x.titre.trim() || !Object.prototype.hasOwnProperty.call(MOTS_DEVOIR, x.etat)) continue;
    const fait = x.etat === "rendu" || x.etat === "corrige";
    const e = Number(x.echeance) || 0;
    if(x.etat === "retard" && e && maintenant - e > CLOS_APRES){
      sortie.push({ titre: x.titre.trim(), lien: typeof x.lien === "string" && x.lien.startsWith("https://classroom.google.com/") ? x.lien : "",
        classe: "clos", mot: "Non rendu", quand: "", cote: "" });
      continue;
    }
    let quand = "";
    if(e && !fait){
      const jour = new Intl.DateTimeFormat("fr-BE", { weekday: "long", day: "numeric", month: "long", timeZone: "Europe/Brussels" }).format(new Date(e));
      const cle = t => new Intl.DateTimeFormat("fr-CA", { timeZone: "Europe/Brussels" }).format(new Date(t));
      quand = cle(e) === cle(maintenant) ? "pour aujourd'hui" : cle(e) === cle(maintenant + 86400000) ? "pour demain" : (e < maintenant ? "c'était pour le " : "pour le ") + jour;
    }
    sortie.push({ titre: x.titre.trim(), lien: typeof x.lien === "string" && x.lien.startsWith("https://classroom.google.com/") ? x.lien : "",
      classe: fait ? "fait" : x.etat, mot: MOTS_DEVOIR[x.etat], quand, cote: x.etat === "corrige" ? cote(x.note, x.sur) : "" });
  }
  return sortie;
}
/* Les points sont repliés à chaque ouverture de la page (Vincent, 24/11/2026 : « ils vont être trop focus sur leurs
   points ») : le devoir et son état restent visibles, la cote n'apparaît qu'après « Voir mes points ». */
let POINTS_VUS = false, DEVOIRS_LUS = null;
/* « À faire » en haut (Vincent, 04/12/2026) : les retards en grand, puis « À rendre bientôt ». Trois de chaque au plus,
   pour l'élève qui en a beaucoup ; « Voir… » déplie le reste. Ce qui est déplié le reste quand la liste est redessinée. */
const MONTRES = 3;
const DEPLIE = { retards: false, bientot: false };
/** La ligne d'un devoir : un lien vers Classroom (ou une boîte sans lien). grand = la carte du bandeau des retards. */
function ligneDevoir(d, grand){
  const li = document.createElement("li"); li.className = d.classe;
  const boite = document.createElement(d.lien ? "a" : "div");
  if(d.lien){ boite.href = d.lien; boite.target = "_top"; } else boite.className = "devoir";
  const etat = document.createElement("span"); etat.className = "etat"; etat.textContent = d.mot;
  const b = document.createElement("b"); b.textContent = d.titre;
  boite.append(etat, b);
  if(d.quand){ const q = document.createElement("span"); q.className = "quand"; q.textContent = d.quand; boite.append(q); }
  if(d.cote && POINTS_VUS){ const c = document.createElement("span"); c.className = "cote"; c.textContent = d.cote; boite.append(c); }
  if(grand && d.lien){ const o = document.createElement("span"); o.className = "ouvrir"; o.textContent = "Ouvrir dans Classroom ▸"; boite.append(o); }
  li.append(boite); return li;
}
/** Remplit une liste repliable : les MONTRES premiers, et le bouton qui montre ou cache le reste. */
function listeRepliable(cle, lignes, grand, mots){
  const ul = $(cle + "-liste"), plus = $(cle + "-plus"), voir = $(cle + "-voir");
  const montre = DEPLIE[cle] ? lignes : lignes.slice(0, MONTRES);
  ul.replaceChildren(...montre.map(d => ligneDevoir(d, grand)));
  const reste = lignes.length - MONTRES;
  if(plus) plus.hidden = reste <= 0;
  if(voir && reste > 0){
    voir.textContent = DEPLIE[cle] ? "Montrer moins" : mots(reste);
    if(voir.setAttribute) voir.setAttribute("aria-expanded", String(DEPLIE[cle]));
    voir.onclick = () => { DEPLIE[cle] = !DEPLIE[cle]; montreDevoirs(DEVOIRS_LUS); };
  }
}
function montreDevoirs(liste){
  if(!Array.isArray(liste)) return;   // service Classroom absent ou en panne : la porte « Mes devoirs » suffit
  DEVOIRS_LUS = liste;
  const toutes = devoirsA(liste, Date.now());
  // Le serveur range déjà : en retard (le plus ancien d'abord), à rendre (le plus proche d'abord), puis le reste.
  const retards = toutes.filter(d => d.classe === "retard"), bientot = toutes.filter(d => d.classe === "a-rendre");
  // En bas : rendus et corrigés (les plus récents d'abord), puis les vieux retards « Non rendu ».
  const lignes = toutes.filter(d => d.classe !== "retard" && d.classe !== "a-rendre" && d.classe !== "clos")
    .concat(toutes.filter(d => d.classe === "clos"));
  if($("a-faire")){
    $("retards-titre").textContent = retards.length === 1 ? "Tu as 1 travail en retard" : "Tu as " + retards.length + " travaux en retard";
    listeRepliable("retards", retards, true, n => n === 1 ? "Voir l'autre ▸" : "Voir les " + n + " autres ▸");
    listeRepliable("bientot", bientot, false, n => "Voir tout (" + (n + MONTRES) + ") ▸");
    $("retards").hidden = !retards.length;
    $("bientot").hidden = !bientot.length;
    $("a-jour").hidden = !toutes.length || retards.length + bientot.length > 0 || toutes.some(d => d.classe === "clos");   // aucun devoir, ou un vieux retard : rien à fêter
    $("a-faire").hidden = false;
  }
  const ul = $("devoirs-liste");
  if(!lignes.length){
    const li = document.createElement("li"); li.className = "devoir";
    li.textContent = toutes.length ? "Rien de rendu pour le moment." : "Aucun devoir pour le moment dans ce cours.";
    ul.replaceChildren(li);
  } else ul.replaceChildren(...lignes.map(d => ligneDevoir(d, false)));
  // Dès qu'une cote est affichée, la page dit d'où elle vient et où lire le commentaire.
  const cotes = lignes.some(d => d.cote), voir = $("devoirs-voir");
  if($("devoirs-points")) $("devoirs-points").hidden = !(cotes && POINTS_VUS);
  if($("devoirs-plie")) $("devoirs-plie").hidden = !cotes;
  if(voir){
    voir.textContent = POINTS_VUS ? "Cacher mes points" : "Voir mes points";
    if(voir.setAttribute) voir.setAttribute("aria-expanded", String(POINTS_VUS));
    voir.onclick = () => { POINTS_VUS = !POINTS_VUS; montreDevoirs(DEVOIRS_LUS); };
  }
  $("devoirs").hidden = false;
}

/* ----- Les annonces : les dernières du flux Classroom du cours, lues par le serveur. ----- */
/** Ce que le portail écrit : [{ texte, quand, lien }], trois au plus. Une annonce sans texte est écartée ; un lien
 *  qui ne mène pas à Classroom est retiré (l'annonce reste, sans lien). */
function annoncesA(liste){
  const sortie = [];
  for(const x of Array.isArray(liste) ? liste : []){
    if(!x || typeof x.texte !== "string" || !x.texte.trim()) continue;
    const t = Number(x.date) || 0;
    sortie.push({ texte: x.texte.trim(),
      quand: t ? new Intl.DateTimeFormat("fr-BE", { weekday: "long", day: "numeric", month: "long", timeZone: "Europe/Brussels" }).format(new Date(t)) : "",
      lien: typeof x.lien === "string" && x.lien.startsWith("https://classroom.google.com/") ? x.lien : "" });
  }
  return sortie.slice(0, 3);
}
/** La mise en page d'une annonce, sans jamais lire son texte comme du HTML : des blocs { type: "p" | "ul", lignes },
 *  chaque ligne étant une suite de morceaux { t: "texte" | "gras" | "lien", v }. Reconnus : **gras**, les lignes qui
 *  commencent par « - », « * » ou « • » (une liste), les adresses http(s) (un lien), une ligne vide (un nouveau paragraphe). */
function morceaux(ligne){
  const sortie = [], motif = /\*\*([^*\n]+?)\*\*|https?:\/\/[^\s<>"']+/g;
  let fin = 0, m;
  const texte = v => { if(v) sortie.push({ t: "texte", v }); };
  while((m = motif.exec(ligne))){
    texte(ligne.slice(fin, m.index));
    if(m[1] !== undefined){ sortie.push({ t: "gras", v: m[1].trim() }); fin = motif.lastIndex; }
    else {
      const url = m[0].replace(/[.,;:!?)»…]+$/, "");   // la ponctuation de la phrase n'appartient pas à l'adresse
      sortie.push({ t: "lien", v: url }); fin = m.index + url.length; motif.lastIndex = fin;
    }
  }
  texte(ligne.slice(fin));
  return sortie;
}
function miseEnForme(texte){
  const blocs = [];
  let courant = null;
  for(const brute of String(texte || "").split("\n")){
    const ligne = brute.trim();
    if(!ligne){ courant = null; continue; }
    const puce = /^[-*•]\s+(.*)$/.exec(ligne);
    const type = puce ? "ul" : "p";
    if(!courant || courant.type !== type){ courant = { type, lignes: [] }; blocs.push(courant); }
    courant.lignes.push(morceaux(puce ? puce[1] : ligne));
  }
  return blocs;
}
function ecrisLigne(parent, ligne){
  for(const x of ligne){
    if(x.t === "gras"){ const b = document.createElement("b"); b.textContent = x.v; parent.append(b); }
    else if(x.t === "lien"){ const a = document.createElement("a"); a.href = x.v; a.target = "_top"; a.rel = "noopener"; a.textContent = x.v; parent.append(a); }
    else parent.append(x.v);
  }
}
function montreAnnonces(liste, cours){
  const lignes = annoncesA(liste);
  if(!lignes.length) return;          // rien à lire, ou service en panne : pas de panneau vide
  $("annonces-liste").replaceChildren(...lignes.map(a => {
    const li = document.createElement("li");
    // Une boîte, pas un lien : l'annonce porte ses propres liens, et un lien dans un lien ne marche pas.
    const boite = document.createElement("div"); boite.className = "annonce";
    if(a.quand){ const q = document.createElement("span"); q.className = "quand"; q.textContent = a.quand; boite.append(q); }
    const corps = document.createElement("div"); corps.className = "texte";
    for(const bloc of miseEnForme(a.texte)){
      const b = document.createElement(bloc.type);
      bloc.lignes.forEach((ligne, i) => {
        if(bloc.type === "ul"){ const item = document.createElement("li"); ecrisLigne(item, ligne); b.append(item); }
        else { if(i) b.append(document.createElement("br")); ecrisLigne(b, ligne); }
      });
      corps.append(b);
    }
    boite.append(corps);
    if(a.lien){ const s = document.createElement("a"); s.className = "suite"; s.href = a.lien; s.target = "_top"; s.textContent = "Lire dans Classroom"; boite.append(s); }
    li.append(boite); return li;
  }));
  $("annonces").hidden = false;
}

/* ----- Mes révisions : celles des cours ouverts pour la classe, dans l'ordre des cours. ----- */
const REVISIONS = "https://root75.github.io/campin-public/revisions/revisions.json";
const SITE = "https://root75.github.io/campin-public/";
/** Les révisions à proposer : seulement les cours de l'élève, sans doublon, et des chemins du site (jamais une autre adresse).
 *  Rend [{ id, titre, activites: [{ genre, url, jeu, suivi }] }] ; « jeu » = l'activité s'ouvre dans le portail,
 *  « suivi » = la clé de son « fait / à faire ». */
function revisionsDe(cours, table){
  const vus = new Set(), liste = [];
  for(const id of Array.isArray(cours) ? cours : []){
    if(vus.has(id) || !table || !Object.prototype.hasOwnProperty.call(table, id)) continue;
    vus.add(id);
    const c = table[id];
    if(!c || typeof c.titre !== "string" || !c.titre) continue;
    const activites = [];
    for(const x of Array.isArray(c.activites) ? c.activites : []){
      if(!x || typeof x.genre !== "string" || !x.genre || typeof x.chemin !== "string") continue;
      if(!/^[a-z0-9][a-z0-9\-\/.]*(\?(cours|jeu)=[a-z0-9\-]+)?(#[a-z]+)?$/.test(x.chemin) || x.chemin.includes("..")) continue;
      activites.push({ genre: x.genre, url: SITE + x.chemin, jeu: x.jeu === "mots-croises" ? "mots-croises" : "",
        suivi: typeof x.suivi === "string" && /^[a-z0-9:\-]{1,80}$/.test(x.suivi) ? x.suivi : "" });
    }
    if(activites.length) liste.push({ id, titre: c.titre, activites });
  }
  return liste;
}
/* Le « fait / à faire » de l'élève (Vincent, 24/11/2026 : « les 2 », dans « Mes révisions » et dans son tableau).
   Il vient du serveur (monProgres : ce qu'il a fait sur n'importe quel poste) et de ce navigateur (assets/progres.js,
   quand une grille vient d'être jouée ici). Une activité faite porte « ✓ », chaque carte dit où il en est. */
let PROGRES_SERVEUR = {}, REVISIONS_PEINTES = [];
function etatRevision(cle){
  let ici = ""; try { if(globalThis.Progres) ici = globalThis.Progres.etat(cle); } catch(e) {}
  const la = PROGRES_SERVEUR[cle];
  return ici === "fait" || la === "fait" ? "fait" : ici === "commence" || la === "commence" ? "commence" : "";
}
function peintRevisions(){
  for(const c of REVISIONS_PEINTES){
    let faits = 0;
    for(const a of c.activites){
      const e = etatRevision(a.suivi); if(e === "fait") faits++;
      a.noeud.textContent = (e === "fait" ? "✓ " : "") + a.texte;
      a.noeud.className = [a.classe, e].filter(Boolean).join(" ");
    }
    const total = c.activites.length;
    c.avancement.hidden = !total;
    c.avancement.textContent = faits === total ? "✓ Tout est fait" : faits + " sur " + total + " fait" + (faits > 1 ? "s" : "");
    c.avancement.className = "revision-avancement" + (faits === total ? " complet" : "");
  }
}
/** Note sur le serveur (« a~fait,b~commence », ou rien pour seulement lire) et repeint avec la réponse. */
function monProgres(m){
  return new Promise((ok, ko) => {
    let pont = null; try { pont = google.script.run.withSuccessHandler(ok).withFailureHandler(ko); } catch(e) {}
    if(pont && typeof pont.monProgres === "function") pont.monProgres(m || ""); else ko(new Error("pas de serveur"));   // serveur pas encore republié
  }).then(r => { if(r && typeof r === "object") { PROGRES_SERVEUR = r; peintRevisions(); } return r; });
}
function mesRevisions(cours){
  if(!Array.isArray(cours) || !cours.length || typeof fetch !== "function") return;
  fetch(REVISIONS).then(r => r.ok ? r.json() : Promise.reject()).then(t => {
    const liste = revisionsDe(cours, t.cours);
    if(!liste.length) return;
    REVISIONS_PEINTES = [];
    $("revisions-liste").replaceChildren(...liste.map(c => {
      const carte = document.createElement("div"); carte.className = "revision";
      const b = document.createElement("b"); b.textContent = c.titre;
      const acts = document.createElement("div"); acts.className = "revision-activites";
      const avancement = document.createElement("span"), suivies = [];
      REVISIONS_PEINTES.push({ avancement, activites: suivies });
      const suit = (noeud, a, classe) => { if(a.suivi) suivies.push({ noeud, suivi: a.suivi, texte: noeud.textContent, classe }); };
      for(const a of c.activites){
        if(a.jeu){
          // Les mots croisés se jouent ici même : l'élève ne quitte pas son portail.
          const bouton = document.createElement("button"); bouton.type = "button"; bouton.className = "jouer"; bouton.textContent = a.genre + " ▸ jouer ici";
          bouton.addEventListener("click", () => joue(c.id, c.titre, a.url));
          acts.append(bouton); suit(bouton, a, "jouer");
        } else {
          const lien = document.createElement("a"); lien.target = "_top"; lien.href = a.url; lien.textContent = a.genre;
          acts.append(lien); suit(lien, a, "");
        }
      }
      carte.append(b, avancement, acts); return carte;
    }));
    $("revisions").hidden = false;
    peintRevisions();
    versMesRevisions();
    if(SUIVI){
      monProgres("").catch(() => {});
      // Une grille finie ici : assets/progres.js l'envoie par ce pont, et la carte se met à jour.
      globalThis.ProgresPont = m => monProgres(m);
      if(document.addEventListener) document.addEventListener("campin-progres", peintRevisions);
    }
  }).catch(() => {});
}

/* « Mes révisions » (Vincent, 03/12/2026) : les liens des fiches et « Je révise » mènent ici, aux révisions des cours de
   la classe, plutôt qu'à la page de toutes les révisions où l'élève devait chercher son année. Le lien arrive par
   « #revisions » (page publique) ou « ?voir=revisions » (page connectée, lu par google.script.url). Sans révisions
   pour la classe, la section reste cachée et « Je révise » garde la page de l'année. */
let voirRevisions = location.hash === "#revisions";
if(SUIVI && google.script.url && google.script.url.getLocation) google.script.url.getLocation(l => {
  if(l && l.parameter && l.parameter.voir === "revisions"){ voirRevisions = true; versMesRevisions(); } });
function descendRevisions(){ const z = $("revisions"); if(z && !z.hidden && z.scrollIntoView) z.scrollIntoView({ behavior: "smooth", block: "start" }); }
function versMesRevisions(){
  const z = $("revisions"); if(!z || z.hidden) return;
  const porte = $("porte-revise");
  if(porte && !porte.dataset.mesRevisions){
    porte.dataset.mesRevisions = "1";
    porte.addEventListener("click", ev => { if($("revisions").hidden) return; ev.preventDefault(); descendRevisions(); });
  }
  if(voirRevisions){ voirRevisions = false; descendRevisions(); }
}

/* ----- Jouer dans le portail : la grille du cours s'ouvre sous « Mes révisions ». ----- */
const JEU = SITE + "mots-croises/";
let outils = null;
/** Charge une seule fois le jeu (ses styles, le calcul de la grille, l'écran) et les mots de tous les cours. */
function outilsDuJeu(){
  if(outils) return outils;
  const script = src => new Promise((oui, non) => { const s = document.createElement("script"); s.src = src; s.onload = oui; s.onerror = non; document.head.append(s); });
  const style = document.createElement("link"); style.rel = "stylesheet"; style.href = JEU + "jeu.css"; document.head.append(style);
  outils = Promise.all([
    fetch(JEU + "grilles.json").then(r => r.ok ? r.json() : Promise.reject()),
    script(SITE + "assets/progres.js"), script(JEU + "grille.js").then(() => script(JEU + "jeu.js"))
  ]).then(([d]) => d.grilles).catch(e => { outils = null; throw e; });
  return outils;
}
function joue(id, titre, secours){
  const zone = $("jeu-portail");
  $("jeu-titre").textContent = "Mots croisés · " + titre;
  $("jeu-zone").textContent = "Chargement…";
  zone.hidden = false;
  if(zone.scrollIntoView) zone.scrollIntoView({ behavior: "smooth", block: "start" });
  outilsDuJeu().then(grilles => {
    if(!Object.prototype.hasOwnProperty.call(grilles, id)) throw new Error("grille absente");
    MotsCroises.monte($("jeu-zone"), id, grilles[id]);
  }).catch(() => {
    // Le jeu ne se charge pas ici : il reste sa page.
    const a = document.createElement("a"); a.target = "_top"; a.href = secours; a.textContent = "Ouvrir la grille dans sa page ▸";
    $("jeu-zone").replaceChildren("La grille ne s'ouvre pas ici. ", a);
  });
}
globalThis.PortailJoue = joue;   // « Le mot du jour » (activite.js) ouvre la grille du cours de son mot
$("jeu-fermer").addEventListener("click", () => { $("jeu-portail").hidden = true; $("jeu-zone").replaceChildren(); });
function gras(t){ const b = document.createElement("b"); b.textContent = t; return b; }

/* ----- L'énigme du jour (Vincent, 16/12/2026 ; « défi du jour » depuis le 25/11/2026). -----
   Une énigme maison (devinette ou logique), plus facile en 1re (29/12/2026), qui change chaque jour d'école (lundi-vendredi ; le
   week-end garde celui du vendredi). Corrigé ici, sur la page : trois essais, puis la solution. Connecté, un défi
   réussi est noté sur le serveur (monProgres, clé « defi:AAAAMMJJ ») : un point portail, que l'élève et le
   professeur voient, et qui ne compte jamais dans une cote. « Pour aller plus loin » : une tâche du lab beOI,
   une par jour à tour de rôle (un lien, rien n'est recopié). */
const DEFIS = SITE + "defi/defis.json", DEFI_ESSAIS = 3;
/** Le jour d'école dont c'est le défi (samedi et dimanche ▸ le vendredi) et son rang depuis le lundi 31/08/2026. */
function jourDefi(d){
  const j = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const s = j.getDay(); if(s === 6) j.setDate(j.getDate() - 1); else if(s === 0) j.setDate(j.getDate() - 2);
  const jours = Math.round((Date.UTC(j.getFullYear(), j.getMonth(), j.getDate()) - Date.UTC(2026, 7, 31)) / 864e5);
  const semaines = Math.floor(jours / 7);
  return { jour: j, rang: semaines * 5 + (jours - semaines * 7), cle: "defi:" + dateNom(j) };
}
function aTour(liste, rang){ const n = Array.isArray(liste) ? liste.length : 0; return n ? liste[((rang % n) + n) % n] : null; }
/** Une réponse comme on la compare : sans majuscules, accents, espaces ni ponctuation. */
function normalise(t){ return String(t == null ? "" : t).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]/g, ""); }
/** Un mot sans son article (« un clavier », « l'avenir » ▸ « clavier », « avenir »), pour les devinettes. */
function sansArticle(t){ return normalise(String(t == null ? "" : t).trim().replace(/^(?:(?:les|le|la|une|un|des|du)\s+|[ld]['’]\s*)/i, "")); }
function reponseJuste(defi, r){
  if(!defi) return false;
  if(defi.type === "choix") return r === defi.reponse;
  if(defi.type === "nombre"){ const m = String(r).trim().match(/^(\d+(?:[.,]\d+)?)\s*[a-zà-ÿ]*\s*\.?$/i); return !!m && Number(m[1].replace(",", ".")) === Number(defi.reponse); }   // « 9 moutons », « 2 kg » : l'unité est acceptée
  const bonnes = [defi.reponse].concat(Array.isArray(defi.accepte) ? defi.accepte : []);
  return sansArticle(r) !== "" && bonnes.some(b => normalise(r) === normalise(b) || sansArticle(r) === sansArticle(b));
}
/** Le nombre de défis réussis, d'après ce que le serveur sait de l'élève. */
function pointsDefis(etats){ return Object.keys(etats || {}).filter(k => /^defi:\d{8}$/.test(k) && etats[k] === "fait").length; }

let DEFI = null, DEFI_ELEVE = false;
function etatDefiLocal(){ try { const x = JSON.parse(localStorage.getItem("portail-defi") || "null"); if(x && DEFI && x.cle === DEFI.cle && x.id === DEFI.defi.id) return x; } catch(e) {} return DEFI ? { cle: DEFI.cle, id: DEFI.defi.id, essais: 0, fini: "" } : null; }
function gardeDefi(x){ try { localStorage.setItem("portail-defi", JSON.stringify(x)); } catch(e) {} }
function peintDefi(){
  if(!DEFI) return;
  /* « Une autre énigme ▸ » (Vincent, 30/12/2026 : l'élève qui revient à sa deuxième heure trouve du neuf). Après l'énigme
     du jour, trouvée ou non, deux autres au plus, sans point ; « n » dit laquelle il regarde (0 = celle du jour). */
  const local = etatDefiLocal(), n = Math.min(local.n || 0, DEFI.autres.length), d = n ? DEFI.autres[n - 1] : DEFI.defi;
  const serveur = !n && PROGRES_SERVEUR[DEFI.cle] === "fait";
  const fini = serveur ? "reussi" : local.fini, form = $("defi-form"), retour = $("defi-retour");
  $("defi-titre").textContent = d.titre;
  $("defi-etat").textContent = (n ? "· en plus " : "") + (fini === "reussi" ? "✅ trouvée" : fini === "rate" ? "· réponse dans le cadre" : "");
  if(DEFI.hier){ $("defi-hier").replaceChildren("La réponse " + DEFI.quand + " (« " + DEFI.hier.titre + " ») : ", gras(DEFI.hier.reponse), ". " + (DEFI.hier.explication || "")); $("defi-hier").hidden = false; }
  $("defi-enonce").replaceChildren(...d.enonce.map(l => { const p = document.createElement("p"); p.textContent = l; return p; }));
  if(fini){
    form.replaceChildren(); form.hidden = true;
    retour.className = "defi-retour " + (fini === "reussi" ? "bravo" : "encore");
    retour.replaceChildren(gras(fini === "reussi" ? "Bravo, tu as trouvé ! " : "La réponse était : " + d.reponse + ". "), d.explication || "",
      fini === "reussi" && !n && !DEFI_ELEVE ? " Connecte-toi avec ton compte de l'école pour gagner ton point." : "",
      n < DEFI.autres.length ? " " : " Une nouvelle énigme t'attend au prochain jour d'école.");
    if(n < DEFI.autres.length){
      const b = document.createElement("button"); b.type = "button"; b.className = "lien"; b.textContent = "Une autre énigme ▸";
      b.addEventListener("click", () => { const x = etatDefiLocal(); x.n = n + 1; x.essais = 0; x.fini = ""; gardeDefi(x); peintDefi(); });
      retour.append(b);
    }
    retour.hidden = false;
  } else {
    form.hidden = false; retour.hidden = true;   // le « Bravo » de l'énigme d'avant ne reste pas sous la nouvelle
    let champ = null;
    const valide = r => {
      const x = etatDefiLocal();
      if(reponseJuste(d, r)){
        x.fini = "reussi"; gardeDefi(x);
        if(DEFI_ELEVE && !n) monProgres(DEFI.cle + "~fait").catch(() => {});   // le point : l'énigme du jour seulement
      } else {
        x.essais++; if(x.essais >= DEFI_ESSAIS) x.fini = "rate"; gardeDefi(x);
        if(!x.fini){
          retour.className = "defi-retour encore";
          retour.replaceChildren(gras("Pas encore. "), "Indice : " + (d.indice || "relis l'énoncé ligne par ligne.") + " (" + (DEFI_ESSAIS - x.essais) + " essai" + (DEFI_ESSAIS - x.essais > 1 ? "s" : "") + " restant" + (DEFI_ESSAIS - x.essais > 1 ? "s" : "") + ")");
          retour.hidden = false;
          if(champ){ champ.value = ""; if(champ.focus) champ.focus(); }
          return;
        }
      }
      peintDefi();
    };
    if(d.type === "choix"){
      form.replaceChildren(...d.choix.map(c => { const b = document.createElement("button"); b.type = "button"; b.textContent = c; b.addEventListener("click", () => valide(c)); return b; }));
      form.onsubmit = e => e.preventDefault();
    } else {
      champ = document.createElement("input"); champ.type = "text"; champ.setAttribute("aria-label", "Ta réponse");
      if(d.type === "nombre") champ.setAttribute("inputmode", "numeric");
      champ.placeholder = d.type === "nombre" ? "Ta réponse (un nombre)" : "Ta réponse";
      const b = document.createElement("button"); b.type = "submit"; b.className = "valider"; b.textContent = "Vérifier";
      form.replaceChildren(champ, b);
      form.onsubmit = e => { e.preventDefault(); valide(champ.value); };
    }
  }
  const pts = pointsDefis(PROGRES_SERVEUR);
  $("defi-points").textContent = "🧩 " + pts + " énigme" + (pts > 1 ? "s" : "") + " trouvée" + (pts > 1 ? "s" : "") + " · elles ne comptent pas dans tes cotes";
  $("defi-points").hidden = !DEFI_ELEVE || !pts;
  $("defi").hidden = false;
}
/** Les énigmes d'une année, dans l'ordre du fichier : « 1re » (plus facile) aussi quand la classe n'est pas connue. */
function defisDe(t, annee){
  const ids = (t && t.listes || {})[annee === "2" || annee === "3" ? "2e-3e" : "1re"];
  return (Array.isArray(ids) ? ids : []).map(id => (t.defis || []).find(d => d.id === id)).filter(Boolean);
}
/** Les deux énigmes en plus du jour : prises loin dans la liste (un tiers, deux tiers), pour ne dévoiler ni celle
    de demain ni celles des semaines qui viennent ; chaque jour en donne deux autres. */
function autresDefis(liste, rang){
  const pas = Math.floor(liste.length / 3);
  return pas < 5 ? [] : [aTour(liste, rang + pas), aTour(liste, rang + 2 * pas)];
}
/** Ce que l'on dit de l'énigme d'avant : le lundi, c'est celle de vendredi ; le week-end garde l'énigme du vendredi. */
function quandAvant(d){ const s = d.getDay(); return s === 1 ? "de vendredi" : s === 0 || s === 6 ? "de jeudi" : "d'hier"; }
/** L'énigme attend l'année de la classe (defiAnnee) : sinon un élève de 2e verrait d'abord celle des 1res. */
let DEFIS_LUS = null, DEFI_ANNEE = SUIVI ? null : "";
function choisitDefi(maintenant){
  const t = DEFIS_LUS; if(!t || DEFI_ANNEE === null) return;
  const j = jourDefi(maintenant), liste = defisDe(t, DEFI_ANNEE), defi = aTour(liste, j.rang);
  if(!defi || typeof defi.titre !== "string" || !Array.isArray(defi.enonce)) return;
  const hier = aTour(liste, j.rang - 1);
  DEFI = { cle: j.cle, defi, hier: hier && hier !== defi ? hier : null, quand: quandAvant(maintenant), autres: autresDefis(liste, j.rang) };
  const b = aTour(t.beoi, j.rang);   // l'Olympiade d'informatique : à partir de la 2e
  if((DEFI_ANNEE === "2" || DEFI_ANNEE === "3") && b && typeof b.url === "string" && b.url.startsWith("https://lab.be-oi.be/")){
    $("defi-beoi").href = b.url; $("defi-beoi").textContent = b.titre + (b.annee ? " (Olympiade " + b.annee + ")" : "") + " ▸";
    $("defi-plus").hidden = false;
  }
  peintDefi();
}
function defiAnnee(annee){ DEFI_ANNEE = annee || ""; choisitDefi(new Date()); }
function chargeDefi(){
  if(typeof fetch !== "function") return;
  fetch(DEFIS).then(r => r.ok ? r.json() : Promise.reject()).then(t => { DEFIS_LUS = t; choisitDefi(new Date()); }).catch(() => {});
}
/** Professeur : « Voir en tant que » une classe, sous la ligne du compte. Chaque lien recharge le portail en aperçu. */
function voirEnTantQue(d){
  if(!d.prof || !Array.isArray(d.classes) || !d.classes.length || !d.mesCours) return;
  const p = document.createElement("p"); p.className = "compte voir-comme";
  p.append("Voir en tant que : ");
  const lien = (texte, url, actif) => { const a = document.createElement("a"); a.textContent = texte; a.href = url; a.target = "_top";
    if(actif) a.setAttribute("aria-current", "true"); p.append(a, " "); };
  d.classes.forEach(c => lien(c, d.mesCours + "?vue=portail&classe=" + encodeURIComponent(c), c === d.apercu));
  if(d.apercu) lien("Moi (professeur)", d.mesCours + "?vue=portail", false);
  $("compte").after(p);
}
/** Connecté : l'élève gagne son point ; ses points viennent du serveur. Un professeur joue sans point. */
function defiConnecte(d){
  if(d.prof || !SUIVI) return;
  DEFI_ELEVE = true;
  monProgres("").then(peintDefi, () => {});
  peintDefi();
}
chargeDefi();

/* ----- Un coup de pouce en maths (Vincent, 28/11/2026) : droit au cours de Khan Academy de son année. -----
   Une 1re voit le cours de 1re, une 2e le cours de 2e et les révisions pour le CE1D, une 3e le cours de 3e
   (portail/maths.json). Pas de quiz : le lien est direct, pour s'entraîner à son rythme en plus du cours de maths,
   avec une phrase d'encouragement qui change à chaque visite. Rien n'est coté ni enregistré. Sans classe connue
   (page publique, professeur), tous les cours sont proposés.
   Sous le cours, un petit échauffement se joue dans la tuile (« exercices » du fichier, écrits pour le site) : un
   chapitre du cours tiré au sort à chaque visite (« Un autre chapitre » en donne un autre), une question à la fois,
   un indice si ça coince, l'explication quand c'est trouvé, puis ce chapitre chez Khan Academy.
   Ni score ni trace : rien n'est compté, rien n'est gardé. */
const MATHS = SITE + "portail/maths.json", KHAN = "https://fr.khanacademy.org/math/";
/* Rejoindre sa classe sur Khan Academy (Vincent, 02/12/2026) : « rejoindre » du fichier donne, par classe de l'école,
   le code de la classe créée par le professeur chez Khan Academy. L'élève y crée son compte avec « Continuer avec
   Google », sans adresse d'un parent (l'inscription ordinaire en demande une). Une classe sans code : pas de lien. */
const KHAN_REJOINDRE = "https://www.khanacademy.org/join/";
/** L'adresse pour rejoindre la classe de Khan Academy de cette classe de l'école ("" : aucune, ou un code mal écrit). */
function rejoindrePour(t, classe){
  const code = t && t.rejoindre && classe && Object.prototype.hasOwnProperty.call(t.rejoindre, classe) ? t.rejoindre[classe] : "";
  return typeof code === "string" && /^[A-Z0-9]{6,12}$/.test(code) ? KHAN_REJOINDRE + code : "";
}
function anneeDe(classe){ return /^[123]/.test(classe || "") ? classe[0] : ""; }
/** Du fichier, ce qui est sûr : des cours de Khan Academy seulement (jamais une autre adresse). */
function mathsLues(t){
  const cours = {};
  Object.keys((t && t.cours) || {}).forEach(c => { const x = t.cours[c]; if(x && typeof x.titre === "string" && typeof x.url === "string" && x.url.startsWith(KHAN)) cours[c] = x; });
  if(!Object.keys(cours).length) return null;
  const exercices = {};
  Object.keys(t.exercices || {}).forEach(a => { const l = (Array.isArray(t.exercices[a]) ? t.exercices[a] : []).filter(echauffementValide); if(l.length) exercices[a] = l; });
  return { cours, annees: t.annees || {}, rejoindre: t.rejoindre || {}, exercices, encouragements: Array.isArray(t.encouragements) ? t.encouragements.filter(x => typeof x === "string") : [] };
}
/** Un échauffement qui tient debout : un titre, une suite chez Khan Academy, des questions dont chaque variante a sa réponse parmi ses choix. */
function echauffementValide(e){
  return !!e && typeof e.titre === "string" && typeof e.suite === "string" && e.suite.startsWith(KHAN) && Array.isArray(e.questions) && e.questions.length > 0 &&
    e.questions.every(q => q && Array.isArray(q.variantes) && q.variantes.length > 0 && q.variantes.every(x => x && typeof x.q === "string" && Array.isArray(x.choix) && x.choix.includes(x.reponse)));
}
/** L'échauffement d'une année, tiré au sort à chaque visite : un chapitre, jamais « sauf » quand il y en a d'autres (null : aucun). */
function echauffementPour(t, annee, hasard = Math.random, sauf){
  const tous = (t && t.exercices && t.exercices[annee]) || [], l = tous.length > 1 ? tous.filter(e => e !== sauf) : tous;
  return l.length ? l[Math.min(l.length - 1, Math.floor(hasard() * l.length))] : null;
}
/** Les questions d'un passage : pour chaque question la variante de ce tour, ses choix mélangés. */
function questionsEchauffement(e, tour, hasard = Math.random){
  const melange = l => { const a = l.slice(); for(let i = a.length - 1; i > 0; i--){ const j = Math.floor(hasard() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  return e.questions.map(q => { const x = aTour(q.variantes, tour); return { q: x.q, choix: melange(x.choix), reponse: x.reponse, explication: x.explication || "", indice: q.indice || "" }; });
}
/** Les cours d'une année, dans l'ordre du fichier ; sans année connue (ou sans cours pour elle) : aucun, tout est proposé. */
function coursPour(t, annee){ const l = t && t.annees && t.annees[annee]; return Array.isArray(l) ? l.filter(c => t.cours[c]) : []; }

/** L'échauffement dans la tuile : l'invitation, les questions une à la fois, puis la suite chez Khan Academy.
    « autre » (s'il y a d'autres chapitres) rend la boîte d'un autre chapitre, qui prend la place de celle-ci. */
function echauffement(exo, cree, autre){
  const boite = cree("div", "maths-exo"), n = exo.questions.length;
  const bouton = (classe, texte, action) => { const b = cree("button", classe, texte); b.type = "button"; b.addEventListener("click", action); return b; };
  let tour = Math.floor(Math.random() * 3);
  const change = () => { const p = cree("p", "maths-liens"); if(autre) p.append(bouton("lien", "Un autre chapitre ▸", () => boite.replaceWith(autre(exo)))); return p; };
  const invite = () => boite.replaceChildren(cree("p", "maths-pas", "Pour t'échauffer"), cree("p", "maths-exo-titre", exo.titre),
    bouton("maths-jouer", "Essayer " + n + " question" + (n > 1 ? "s" : "") + " ▸", () => question(questionsEchauffement(exo, tour), 0)), change());
  const fin = () => {
    const a = cree("a", "bouton", "Continuer sur Khan Academy ↗"); a.href = exo.suite; a.target = "_blank"; a.rel = "noopener";
    const p = change(); p.prepend(bouton("lien", "Recommencer avec d'autres nombres", () => { tour++; question(questionsEchauffement(exo, tour), 0); }), autre ? " · " : "");
    boite.replaceChildren(cree("p", "maths-exo-titre", "Bravo, tu es échauffé !"), cree("p", null, "La suite est sur Khan Academy : les leçons et les exercices de ce chapitre, à ton rythme."), a, p);
  };
  const question = (liste, i) => {
    const x = liste[i], choix = cree("div", "maths-choix"), retour = cree("p", "maths-retour");
    retour.setAttribute("aria-live", "polite"); retour.hidden = true;
    x.choix.forEach(c => { const b = bouton("", c, () => {
      if(c !== x.reponse){ b.disabled = true; b.className = "non"; retour.replaceChildren(gras("Pas encore. "), x.indice); retour.hidden = false; return; }
      [...choix.children].forEach(k => { k.disabled = true; }); b.className = "oui";
      retour.replaceChildren(gras("Oui ! "), x.explication); retour.hidden = false;
      boite.append(bouton("maths-jouer", i + 1 < n ? "Question suivante ▸" : "Terminer ▸", () => i + 1 < n ? question(liste, i + 1) : fin()));
    }); choix.append(b); });
    boite.replaceChildren(cree("p", "maths-pas", exo.titre + " · question " + (i + 1) + " sur " + n), cree("p", "maths-question", x.q), choix, retour);
  };
  invite();
  return boite;
}

// Servie par Apps Script, la tuile attend de savoir la classe de l'élève ; publique, elle s'affiche tout de suite.
let MATHS_T = null, MATHS_ANNEE = "", MATHS_CLASSE = "", MATHS_PRET = !SUIVI;
function peintMaths(){
  if(!MATHS_T || !MATHS_PRET || !$("maths")) return;
  const t = MATHS_T, zone = $("maths-zone"), miens = coursPour(t, MATHS_ANNEE), autres = Object.keys(t.cours).filter(c => !miens.includes(c));
  const cree = (tag, classe, texte) => { const e = document.createElement(tag); if(classe) e.className = classe; if(texte != null) e.textContent = texte; return e; };
  const versKhan = (c, classe) => { const a = cree("a", classe, t.cours[c].titre + " ↗"); a.href = t.cours[c].url; a.target = "_blank"; a.rel = "noopener"; return a; };
  const liste = (cours, classe) => { const d = cree("div", "maths-cours"); cours.forEach(c => d.append(versKhan(c, classe))); return d; };
  const mot = t.encouragements.length ? t.encouragements[Math.floor(Math.random() * t.encouragements.length)] : "";
  const suite = [cree("p", null, "Pour t'entraîner à ton rythme, en plus de ton cours de maths. " + mot)];
  if(miens.length && autres.length){
    const p = cree("p", "maths-liens"), b = cree("button", "lien", "Voir les autres cours"); b.type = "button";
    b.addEventListener("click", () => p.replaceWith(liste(autres, "")));
    p.append(b); suite.push(p);
  }
  const rejoindre = rejoindrePour(t, MATHS_CLASSE);
  if(rejoindre){
    const p = cree("p", "maths-liens"), a = cree("a", "maths-rejoindre", "Rejoindre la classe " + MATHS_CLASSE + " sur Khan Academy ↗"); a.href = rejoindre; a.target = "_blank"; a.rel = "noopener";
    p.append("Première fois ? ", a, " puis « Continuer avec Google », avec ton compte de l'école."); suite.push(p);
  }
  const plusieurs = (t.exercices[MATHS_ANNEE] || []).length > 1;
  const boite = e => echauffement(e, cree, plusieurs ? courant => boite(echauffementPour(t, MATHS_ANNEE, Math.random, courant)) : null);
  const exo = echauffementPour(t, MATHS_ANNEE);
  if(exo) suite.push(boite(exo));
  zone.replaceChildren(cree("p", "maths-pas", !miens.length ? "Choisis ton cours sur Khan Academy" : miens.length > 1 ? "Tes cours de maths sur Khan Academy" : "Ton cours de maths sur Khan Academy"),
    miens.length ? liste(miens, "bouton") : liste(autres, ""), ...suite);
  $("maths").hidden = false;
}
/** La classe est connue (ou ne le sera pas) : la tuile peut s'afficher pour cette année. */
function mathsAnnee(annee, classe){ MATHS_ANNEE = annee || ""; MATHS_CLASSE = classe || ""; MATHS_PRET = true; peintMaths(); }
function chargeMaths(){
  if(typeof fetch !== "function") return;
  fetch(MATHS).then(r => r.ok ? r.json() : Promise.reject()).then(t => { MATHS_T = mathsLues(t); peintMaths(); }).catch(() => {});
}
chargeMaths();

/* ----- « Ouvrir un lien » du tableau, aussi sur le portail (Vincent, 11/12/2026 : « il faut vraiment qu'il reste visible
   sur le portail et le cours ») -----
   Avant, seule une fiche de cours ouverte recevait le lien : un élève resté sur le portail ne voyait rien. Le serveur le
   joint maintenant à ce que le portail demande déjà (portail() à l'ouverture, puis mesCours ou chatLire : aucune question
   de plus). La carte reste en bas à gauche, en grand, tant que le lien court : jusqu'à la fin du créneau de la classe, un
   nouveau lien ou « Fermer » au tableau. Avec l'extension, le site s'ouvre une fois à côté (même mémoire que la fiche :
   le cours ouvert ensuite ne le rouvre pas). Une fiche ouverte dans cet onglet porte sa propre carte : ici, plus rien. */
const STYLE_LIEN = ".pt-lien{position:fixed;left:12px;bottom:12px;z-index:61;display:grid;gap:4px;max-width:min(26rem,calc(100vw - 24px));padding:14px 22px;border:4px solid #e3a922;border-radius:14px;background:#fff;color:#1f2a33;box-shadow:0 8px 28px rgba(0,0,0,.3);text-decoration:none;line-height:1.25;font-size:1.2rem}"
  + ".pt-lien small{font-size:1rem;font-weight:700}.pt-lien b{overflow-wrap:anywhere}.pt-lien i{font-style:normal;font-size:1rem;color:#5b6873}.pt-lien:hover b,.pt-lien:focus b{text-decoration:underline}";
let carteLien = null, lienMontre = "", finLien = 0;
const demandeExtension = (action, url) => new Promise(ok => {
  if(!document.documentElement.dataset.campinExtension || typeof postMessage !== "function") return ok({ ok: false });
  const id = "lien-" + Date.now() + "-" + Math.random().toString(36).slice(2);
  const fin = setTimeout(() => { removeEventListener("message", ecoute); ok({ ok: false }); }, 3000);
  function ecoute(ev){
    if(ev.source !== window || !ev.data || ev.data.campin !== "reponse" || ev.data.id !== id) return;
    clearTimeout(fin); removeEventListener("message", ecoute); ok(ev.data);
  }
  addEventListener("message", ecoute);
  postMessage({ campin: "demande", id, action, url }, "*");
});
/* « 🧮 Noter les points » du tableau, sur le portail aussi (Vincent, 15/12/2026, en classe avec la 1B : « il faudrait que
   ça marche sur le portail directement »). Le signal arrive par le lien de la classe ; les points de l'élève sont lus par
   moment() d'un de ses cours (le serveur les y joint déjà : rien à publier), puis affichés ici comme sur la fiche. Une
   fois par signal ; « J'ai noté ✓ » range ce contenu (même mémoire que la fiche : il ne revient pas dans le cours). */
const STYLE_POINTS = "#pt-resultats{position:fixed;inset:0;z-index:91;display:grid;place-items:center;padding:16px;background:rgba(20,28,36,.55)}"
  + "#pt-resultats .pt-r{box-sizing:border-box;width:min(52rem,100%);max-height:calc(100vh - 32px);overflow:auto;display:grid;gap:14px;padding:24px clamp(16px,4vw,36px);border:4px solid #e3a922;border-radius:16px;background:#fff;color:#1f2a33;box-shadow:0 12px 40px rgba(0,0,0,.35)}"
  + "#pt-resultats h2{margin:0;text-align:center;font-size:clamp(1.4rem,4vw,2rem)}"
  + "#pt-resultats table{width:100%;border-collapse:collapse;background:#fff;color:#1f2a33;font-size:clamp(1rem,2.4vw,1.3rem);line-height:1.4}"
  + "#pt-resultats th,#pt-resultats td{border:1.5px solid #6b7680;padding:.4em .6em;text-align:left;vertical-align:top;overflow-wrap:anywhere}"
  + "#pt-resultats th{background:#c9ced3}#pt-resultats th.pt-r-titre{background:#1f2a33;color:#fff}"
  + "#pt-resultats .pt-r-res{font-weight:800;font-size:1.2em;white-space:nowrap}"
  + "#pt-resultats .pt-r-couleur{display:inline-block;padding:.05em .7em;border-radius:8px;color:#fff;text-shadow:0 1px 1px rgba(0,0,0,.45)}"
  + "#pt-resultats .pt-r-note{margin:0;text-align:center;color:#5b6873}"
  + "#pt-resultats button{justify-self:center;font:inherit;font-weight:700;font-size:1.1rem;padding:10px 20px;border-radius:12px;cursor:pointer;border:2px solid #1f4e79;background:#1f4e79;color:#fff}"
  + "#pt-resultats button:disabled{opacity:.6;cursor:default}"
  + "#pt-resultats th{font-size:.8em}#pt-resultats td.pt-r-date{white-space:nowrap}#pt-resultats td.pt-r-date,#pt-resultats td.pt-r-motif{color:#1a3fa0;font-weight:700;text-align:center;vertical-align:middle}#pt-resultats td.pt-r-prof{color:#5b6873;font-style:italic;font-size:.8em;text-align:center;vertical-align:middle}#pt-resultats .pt-r-res{margin-top:.2em;color:#1f2a33}#pt-resultats tr.pt-r-com td{font-size:.85em;color:#1f2a33;background:#f4f6f8}";
const COULEURS_POINTS = { bleu: "#1f5fa8", vert: "#2e9e5b", jaune: "#e3a922", orange: "#d9691e" };
let pointsVus = "";
function pointsPortail(l){
  if(pointsVus === String(l.id)) return;
  pointsVus = String(l.id);
  const lit = (fn, ...a) => new Promise((ok, ko) => { const pont = google.script.run.withSuccessHandler(ok).withFailureHandler(ko); if(typeof pont[fn] === "function") pont[fn](...a); else ko(new Error(fn)); });
  lit("mesCours").then(r => { const c = r && Array.isArray(r.cours) && r.cours[0]; if(!c || !c.cle) throw new Error("aucun cours"); return lit("moment", c.cle); })
    .then(m => montrePoints(m && m.resultats, String(l.id)), () => { pointsVus = ""; });   // raté : le prochain tour réessaie
}
/* « J'ai noté ✓ » vaut pour CE clic du professeur (l'id du signal) : un nouveau « 🧮 Noter les points » remontre les
   points à tout le monde (Vincent, 15/12/2026 : « si l'élève clique sur noté il ne peut pas revoir les points »). */
function montrePoints(r, signal){
  if(!r || !r.id || !Array.isArray(r.lignes) || !r.lignes.length || document.getElementById("pt-resultats")) return;
  try { if(localStorage.getItem("campin-resultats:" + r.id) === String(signal)) return; } catch(e) {}
  if(!document.getElementById("style-pt-points")){ const st = document.createElement("style"); st.id = "style-pt-points"; st.textContent = STYLE_POINTS; document.head.append(st); }
  const el = (b, c, t) => { const e = document.createElement(b); if(c) e.className = c; if(t !== undefined) e.textContent = t; return e; };
  const fond = el("div"); fond.id = "pt-resultats"; fond.setAttribute("role", "dialog"); fond.setAttribute("aria-modal", "true"); fond.setAttribute("aria-label", "Mes résultats");
  const boite = el("div", "pt-r"), t = el("table"), page = (r.lignes.find(x => x.page) || {}).page;
      // La vue de l'élève ressemble à la ligne modèle du tableau (Vincent, 16/12/2026) : la page « Communication(s) » de son
      // JDC, une ligne par évaluation, déjà remplie comme il doit l'écrire. Date du jour ; Motif : « NUMÉRIQUE » (Form. Num.)
      // ou « INFO », le titre de l'évaluation, sa cote en dessous. Le commentaire se lit, il ne se recopie pas.
      const jour = (d => ("0" + d.getDate()).slice(-2) + "/" + ("0" + (d.getMonth() + 1)).slice(-2))(new Date());
      const noms = el("tr"); ["Date", "Motif", "Nom et paraphe", "Signature du responsable de l’élève"].forEach(x => noms.append(el("th", null, x))); t.append(noms);
      r.lignes.forEach(x => {
        const tr = el("tr"), motif = el("td", "pt-r-motif"), res = el("div", "pt-r-res"), mc = /^(bleu|vert|jaune|orange)\b\s*(.*)$/i.exec(String(x.resultat || "").trim());
        if(mc){ const p = el("span", "pt-r-couleur", mc[1]); p.style.background = COULEURS_POINTS[mc[1].toLowerCase()]; res.append(p); if(mc[2]) res.append(document.createTextNode(" " + mc[2])); } else res.textContent = x.resultat || "";
        motif.append(el("b", null, (/^form/i.test(x.cours || "") ? "NUMÉRIQUE" : "INFO") + " : "), document.createTextNode(x.evaluation || ""), res);
        tr.append(el("td", "pt-r-date", jour), motif, el("td", "pt-r-prof", "M. Louviaux paraphe"), el("td", "pt-r-prof", "à faire signer")); t.append(tr);
        if(x.commentaire){ const tc = el("tr", "pt-r-com"), td = el("td"); td.colSpan = 4; td.append(el("b", null, "Commentaire du professeur (à lire, pas à recopier) : "), document.createTextNode(x.commentaire)); tc.append(td); t.append(tc); }
      });
      const ok = el("button", null, ""); ok.type = "button"; ok.disabled = true;
  let reste = 20;
  const compte = () => { ok.textContent = reste > 0 ? "J'ai noté ✓ (dans " + reste + " s)" : "J'ai noté ✓"; ok.disabled = reste > 0; };
  compte();
  const minuterie = setInterval(() => { reste -= 1; compte(); if(reste <= 0) clearInterval(minuterie); }, 1000);
  ok.addEventListener("click", () => { try { localStorage.setItem("campin-resultats:" + r.id, String(signal)); } catch(e) {} clearInterval(minuterie); fond.remove(); });
  boite.append(el("h2", null, "🧮 Mes résultats"), t,
    el("p", "pt-r-note", "Recopie chaque ligne dans ton journal de classe, à la page « Communication(s) »" + (page ? ", p. " + page : "") + ", comme au tableau."), ok);
  fond.append(boite); document.body.append(fond);
}
function lienPortail(l){
  if(seanceOuverte) return;
  // L'adresse de points/ n'est pas un lien à ouvrir : c'est le signal « on note ses points » du tableau. Les points
  // s'affichent ici aussi (pointsPortail, 15/12/2026, 1B : les élèves étaient sur le portail).
  const pts = l && typeof l.url === "string" && /^https:\/\/(?:root75\.github\.io|louviaux\.com)\/campin-public\/points\/(?:[?#].*)?$/.test(l.url) && l.id && !(Number(l.jusqua) <= Date.now());
  if(pts){ pointsPortail(l); return; }
  const bon = l && typeof l.url === "string" && /^https:\/\//.test(l.url) && l.id && !(Number(l.jusqua) <= Date.now());
  if(!bon){ if(carteLien){ carteLien.remove(); carteLien = null; } lienMontre = ""; return; }
  const id = String(l.id);
  if(lienMontre === id) return;
  lienMontre = id;
  if(carteLien) carteLien.remove();
  if(!document.getElementById("style-pt-lien")){ const st = document.createElement("style"); st.id = "style-pt-lien"; st.textContent = STYLE_LIEN; document.head.append(st); }
  const carte = carteLien = document.createElement("a"); carte.className = "pt-lien"; carte.href = l.url; carte.target = "_blank"; carte.rel = "noopener";
  carte.setAttribute("role", "status");
  const ligne = (balise, texte) => { const e = document.createElement(balise); e.textContent = texte; return e; };
  carte.append(ligne("small", "Ton professeur t'ouvre ce site"), ligne("b", "🔗 " + (l.domaine || "Le site") + " ↗"), ligne("i", "Clique ici pour l'ouvrir."));
  carte.addEventListener("click", ev => {
    if(!document.documentElement.dataset.campinExtension) return;   // sans extension, le lien fait son travail
    ev.preventDefault(); demandeExtension("ouvrir-a-cote", l.url);
  });
  document.body.append(carte);
  // Il tombe seul à son heure, sans reposer de question au serveur.
  clearTimeout(finLien);
  const reste = Number(l.jusqua) - Date.now();
  if(reste > 0 && reste < 4 * 3600000) finLien = setTimeout(() => { if(lienMontre === id) lienPortail(null); }, reste);
  let vu = true;
  try { vu = localStorage.getItem("campin-lien:" + id) === "1"; localStorage.setItem("campin-lien:" + id, "1"); } catch(e) { /* pas de mémoire : la carte suffit */ }
  if(vu || !document.documentElement.dataset.campinExtension) return;
  // Comme la fiche : l'extension relit ses sites (le cadenas) avant d'ouvrir, et une deuxième fois à 16 s.
  demandeExtension("bonjour").then(() => setTimeout(() => demandeExtension("ouvrir-a-cote", l.url), 2500));
  setTimeout(() => demandeExtension("bonjour"), 16000);
}

if(SUIVI){
  google.script.run.withSuccessHandler(affiche).withFailureHandler(() => { mathsAnnee(""); defiAnnee(""); }).portail((document.body && document.body.dataset && document.body.dataset.apercu) || "");
} else if(location.protocol === "https:" && !/[?&]public\b/.test(location.search)){
  // « ?public » garde la page publique, pour la montrer sans être redirigé.
  // Sans compte de l'école, Google répond par sa page de connexion : le navigateur la refuse comme script, rien ne se passe.
  // « #revisions » (le lien « Mes révisions » des fiches, Vincent 03/12/2026) suit l'élève sur la page connectée.
  window.campinConnecte = oui => { if(oui === true) location.replace(EXEC + "?vue=portail" + (location.hash === "#revisions" ? "&voir=revisions" : "")); };
  const s = document.createElement("script");
  s.src = EXEC + "?vue=connecte"; s.async = true; s.onerror = () => {};
  document.head.append(s);
}

/* ----- Météo : dans portail/meteo.js depuis le 06/12/2026. ----- */
/* ----- Quelques nouvelles : le titre le plus récent d'abord, « Une autre » remonte vers les plus anciens. -----
   Jusqu'au 28/11/2026 la page tirait un titre au hasard : avec deux journaux qui publient un article par jour à eux
   deux, trois visites sur quatre retombaient sur un vieux titre (mesuré : 4 titres neufs sur 16 en cinq jours). */
const ACTUS = "https://root75.github.io/campin-public/portail/actus.json";
/** Les titres à montrer, du plus récent au plus ancien (sans date : à la fin, dans l'ordre du fichier). Seuls les liens
 *  https passent, et un même lien ne revient pas deux fois. */
function nouvelles(actus){
  const vus = new Set();
  return (Array.isArray(actus) ? actus : [])
    .filter(a => a && typeof a.titre === "string" && a.titre && /^https:\/\//.test(a.lien || "") && !vus.has(a.lien) && vus.add(a.lien))
    .map((a, i) => ({ a, i, d: /^\d{4}-\d{2}-\d{2}$/.test(a.date || "") ? a.date : "" }))
    .sort((x, y) => y.d.localeCompare(x.d) || x.i - y.i).map(x => x.a);
}
/** Quand le titre est paru, dit simplement : « aujourd'hui », « hier », sinon le jour (« vendredi 27 novembre ») ; "" sans date. */
function quandNouvelle(date, maintenant){
  if(!/^\d{4}-\d{2}-\d{2}$/.test(date || "")) return "";
  const cle = t => new Intl.DateTimeFormat("fr-CA", { timeZone: "Europe/Brussels" }).format(new Date(t));
  if(date === cle(maintenant)) return "aujourd'hui";
  if(date === cle(maintenant - 86400000)) return "hier";
  return new Intl.DateTimeFormat("fr-BE", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" }).format(new Date(date + "T12:00:00Z"));
}
if(typeof fetch === "function"){
  fetch(ACTUS).then(r => r.ok ? r.json() : Promise.reject()).then(d => {
    const liste = nouvelles(d.actus); if(!liste.length) return;
    let rang = 0;
    const montre = () => {
      const a = liste[rang % liste.length];
      $("nouvelle-lien").textContent = a.titre; $("nouvelle-lien").href = a.lien;
      $("nouvelle-source").textContent = a.source || "";
      const q = quandNouvelle(a.date, Date.now());
      if($("nouvelle-quand")) $("nouvelle-quand").textContent = q ? ", " + q : "";
      $("nouvelle").hidden = false; $("nouvelle-repli").hidden = true;
    };
    $("nouvelle-autre").addEventListener("click", () => { rang++; montre(); });
    if(liste.length < 2) $("nouvelle-autre").hidden = true;
    montre();
  }).catch(() => {});
}
globalThis.PortailEssai = { nouvelles, quandNouvelle, dateNom, dateJour, revisionsDe, devoirsA, annoncesA, miseEnForme, cote, jourDefi, aTour, reponseJuste, normalise, sansArticle, defisDe, quandAvant, autresDefis, pointsDefis,
  anneeDe, rejoindrePour, mathsLues, coursPour, echauffementValide, echauffementPour, questionsEchauffement };
})();
