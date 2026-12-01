(() => {
/* Mes cours — le script de mes-cours.html. Dans un fichier à part, chargé par son adresse absolue :
   Apps Script abîme le script écrit dans la page (voir outils/pas-a-pas/LISEZMOI.md, « Ajouter un cours »). */
const SUIVI = typeof google !== "undefined" && google.script && google.script.run;
const $ = id => document.getElementById(id);
const txt = (tag, cls, t) => { const n=document.createElement(tag); if(cls) n.className=cls; if(t!=null) n.textContent=t; return n; };

/* Un seul chemin vers le serveur ; sans Apps Script, une imitation pour l'aperçu. */
const DEMO = { classe:"", ouverts:{ "2B":["messagerie-1"], "2E":["messagerie-1"], "3F":["python-1","python-2","labo-07"] }, cours:[] };
function lecteurCatalogue(){
  return globalThis.CatalogueCours ? Promise.resolve(globalThis.CatalogueCours)
    : new Promise((ok,ko)=>{const s=document.createElement('script');s.src='https://root75.github.io/campin-public/pas-a-pas/catalogue.js';s.onload=()=>ok(globalThis.CatalogueCours);s.onerror=()=>ko(Error('Le lecteur du catalogue ne se charge pas.'));document.head.append(s);});
}
function cataloguePublic(frais=false){return lecteurCatalogue().then(c=>c.charger(frais));}
const catalogueDemo=SUIVI ? Promise.resolve() : cataloguePublic().then(d=>{DEMO.cours=d.cours;});
const DEMO_FN = {
  mesCours: () => ({ email:"eleve@arcampin.be", classe:DEMO.classe, classes:Object.keys(DEMO.ouverts),
    cours:DEMO.cours.filter(c=>(DEMO.ouverts[DEMO.classe]||[]).includes(c.id)).map(c=>({ cle:c.id, titre:c.titre, url:"https://root75.github.io/campin-public/"+c.chemin })) }),
  choisirClasse: c => { DEMO.classe = c; return DEMO_FN.mesCours(); }
};
function serveur(fn, ...args){
  if(SUIVI) return new Promise((ok, ko) => google.script.run.withSuccessHandler(ok).withFailureHandler(ko)[fn](...args));
  return catalogueDemo.then(()=>DEMO_FN[fn](...args));
}

const choixExplicite = document.body?.dataset?.choixCours === "true";
let choisie = "", consultation = false, rejoint = false, seanceAuChargement = null;
async function actualise(){
  if(consultation || rejoint || !$("confirmer").hidden) return;
  consultation = true;
  try {
    const d = await serveur("mesCours");
    /* « Mes cours » choisi exprès (?vue=cours) : l'élève peut y regarder un autre cours pendant la séance. Mais une
       séance ouverte APRÈS l'arrivée sur la page l'y emmène quand même (Vincent, 26/11/2026 : « ouvrir ma séance ne se
       fait pas automatiquement ») : l'élève attendait le professeur, il n'a rien choisi. */
    if(d.seance && (!choixExplicite || !seanceAuChargement)){
      const html = await serveur("rejoindreSeance");
      if(html){
        rejoint = true;
        clearInterval(minuterie);
        await ouvreFiche(html);
        return;
      }
    }
    affiche(d);
  } catch(e) { /* Une coupure passagère sera retentée sans masquer le choix de cours. */ }
  finally { consultation = false; }
}
// Remplacer le contenu sans document.open : le pont Google conserve ses écouteurs sur window.
async function ouvreFiche(html){
  const page = new DOMParser().parseFromString(html, "text/html");
  const scripts = [...page.querySelectorAll("script")];
  scripts.forEach(s=>s.remove());
  document.head.replaceChildren(...page.head.childNodes);
  document.body.replaceChildren(...page.body.childNodes);
  // Comme lors d'un chargement normal, la fiche précède les scripts différés de suivi.
  for(const original of [...scripts.filter(s=>!s.defer), ...scripts.filter(s=>s.defer)]){
    const s = document.createElement("script");
    for(const a of original.attributes) s.setAttribute(a.name, a.value);
    s.removeAttribute("defer"); s.async = false;
    s.textContent = original.textContent;
    if(s.src){
      await new Promise((ok, ko)=>{ s.onload=ok; s.onerror=ko; document.body.append(s); });
    } else document.body.append(s);
  }
}
function affiche(d){
  // L’identité et la classe confirmée viennent du serveur.
  if(d.identite){
    document.querySelectorAll(".compte-adresse").forEach(n => n.textContent = d.identite.email || "Adresse indisponible");
    document.querySelectorAll(".compte-role").forEach(n => n.textContent = d.identite.libelle);
  }
  ["attente","choisir","confirmer","mes-cours","seance-en-cours","je-m-occupe","erreur"].forEach(id => { const n = $(id); if(n) n.hidden = true; });
  if(!d.email){ montreErreur("Ouvre ce lien avec ton compte de l'école (arcampin.be)."); return; }
  if(!d.classe){
    if(!d.classes.length){ montreErreur("Ton professeur n'a pas encore créé les classes. Attends sa consigne."); return; }
    $("classes").replaceChildren(...d.classes.map(c=>{
      const b = txt("button", "btn vide", c); b.type = "button";
      b.addEventListener("click", ()=>{ choisie = c; $("classe-choisie").textContent = c; $("choisir").hidden = true; $("confirmer").hidden = false; });
      return b; }));
    $("titre-classe").textContent = "";
    $("choisir").hidden = false;
    return;
  }
  $("titre-classe").textContent = " · " + d.classe;
  // Après le premier choix, le lien _top ouvre la séance avec un geste explicite,
  // nécessaire pour quitter l'iframe Google. Aux visites suivantes, doGet sert la fiche directement.
  // L'ancien HTML peut rester dix minutes dans le cache du serveur pendant la publication.
  let seanceMontree = false;
  if($("seance-en-cours") && $("seance")){
    $("seance").replaceChildren();
    if(d.seance){
      const a = txt("a", "btn cours", "Ouvrir ma séance · " + d.seance.titre + " ▸");
      a.href = d.seance.url; a.target = "_top"; $("seance").append(a);
      seanceMontree = true;
    }
    $("seance-en-cours").hidden = !d.seance;
  }
  // Trier une copie pour conserver les données du serveur ; ignorer casse et accents.
  const cours = [...d.cours].sort((a,b)=>a.titre.localeCompare(b.titre, "fr", { sensitivity:"base", numeric:true }));
  $("cours").replaceChildren(...cours.map(c=>{
    const a = txt("a", "btn cours", c.titre + " ▸"); a.href = c.url; a.target = "_top"; return a; }));
  $("aucun").hidden = d.cours.length > 0;
  /* Pendant la séance, la page ne montre que le cours du jour (Vincent, 01/12/2026 : au milieu d'une révision de
     Python, des élèves ont ouvert un labo qu'ils voyaient dans la liste). Les autres cours reviennent dès que la
     séance est terminée ou expirée ; la liste reste là si la séance n'a pas pu être montrée (ancienne page en cache). */
  $("mes-cours").hidden = seanceMontree;
  // La récompense n'apparaît que si le professeur l'a ouverte pour cet élève (tableau ▸ 🎁).
  const jusqua = Number(d.recompense) || 0;
  if($("je-m-occupe") && jusqua){
    $("occupe-lien").href = d.occupe;
    $("occupe-fin").textContent = new Date(jusqua).toLocaleTimeString("fr-BE", { hour:"2-digit", minute:"2-digit" });
    $("je-m-occupe").hidden = false;
  }
}
function montreErreur(m){ ["attente","choisir","confirmer","mes-cours","seance-en-cours","je-m-occupe"].forEach(id => { const n = $(id); if(n) n.hidden = true; }); $("erreur").textContent = m; $("erreur").hidden = false; }
const echec = err => montreErreur("Erreur : " + err.message + " — recharge la page (F5).");

$("non").addEventListener("click", ()=>{ $("confirmer").hidden = true; $("choisir").hidden = false; });
$("oui").addEventListener("click", ()=>{
  $("oui").disabled = true;
  serveur("choisirClasse", choisie).then(affiche, echec).finally(()=>{ $("oui").disabled = false; });
});

if(!SUIVI) $("demo").hidden = false;
let minuterie;
serveur("mesCours").then(d=>{
  seanceAuChargement = d.seance || null;
  affiche(d);
  if(SUIVI) minuterie = setInterval(actualise, 5000);
}, echec);
})();
