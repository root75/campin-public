// Une seule découverte à la fois. Le passeport reste dans le profil du navigateur.
(() => {
"use strict";
const hote = document.getElementById("minute-curiosite");
if(!hote || hote.shadowRoot) return;
const base = new URL("oeuvres/", document.currentScript.src);
const seance = document.getElementById("maintenant");
const enseignants = hote.hasAttribute("data-enseignants");

function demarre(){
  if(hote.shadowRoot || (seance && !seance.hidden) || !globalThis.BanqueCurieuse) return;
  const contexte = globalThis.CuriositeClasse || {};
  const prof = enseignants || (document.documentElement.hasAttribute("data-prof") && !contexte.apercu);
  const racine = hote.attachShadow({mode:"open"});
  const el = id => racine.getElementById(id);
  racine.innerHTML = style + (prof ? choix : "") + contenu(prof) + (prof ? outils : zoom+passeport) + '<div id="invite" hidden></div>';
  const {construire,badges} = globalThis.BanqueCurieuse;
  const locale = construire(oeuvres,assistances,sources);
  const catalogue = prof ? locale.concat(aDistance.map(([image,type,titre,leg,q,texte,alt],i)=>
    ({image,type,titre,leg,q,texte,alt,action:assistances[6+i],source:sources[6+i]}))) : locale;
  const cle = "campin-curieux-v2-" + (prof ? "prof" : "eleve");
  const journal = "campin-passeport-v1";
  let index = 0, acquis = new Set(), durable = !contexte.apercu;
  const date = new Date();
  const jour = [date.getMonth()+1,date.getDate()].map(x=>String(x).padStart(2,"0")).join("-");
  const anniversaire = locale.findIndex(o=>o.jour===jour);
  const aujourdHui = date.getFullYear()+"-"+jour;
  if(!contexte.apercu){
    try {
      const suivant = Number(localStorage.getItem(cle));
      if(Number.isInteger(suivant) && suivant>=0 && suivant<locale.length) index = suivant;
      if(anniversaire>=0 && localStorage.getItem(cle+"-date")!==aujourdHui && anniversaire!==index){
        index = anniversaire;
      }else{
        if(index===anniversaire && localStorage.getItem(cle+"-date")===aujourdHui) index=(index+1)%locale.length;
        localStorage.setItem(cle,String((index+1)%locale.length));
      }
      if(anniversaire>=0) localStorage.setItem(cle+"-date",aujourdHui);
      if(!prof) acquis = new Set(JSON.parse(localStorage.getItem(journal)||"[]"));
    } catch { durable=false; index=Math.floor(Math.random()*locale.length); }
  }
  function bilan(){
    const bonnes = locale.filter(o=>acquis.has(o.id));
    const familles = new Set(bonnes.map(o=>o.b));
    el("bilan").textContent="Mon passeport · "+familles.size+"/6 badges · "+bonnes.length+" sur "+locale.length;
    el("badges").replaceChildren(...badges.map((nom,i)=>{
      const s=document.createElement("span");
      s.className=familles.has(i)?"gagne":"";
      s.textContent=(familles.has(i)?"✓ ":"○ ")+nom;
      return s;
    }));
    el("stockage").textContent=contexte.apercu?"Aperçu sans enregistrement.":durable?
      "Un badge par famille après une bonne réponse. Ce passeport est partagé si plusieurs personnes utilisent le même profil de navigateur.":"Passeport temporaire. Le stockage est indisponible.";
    el("effacer").hidden=!bonnes.length;
  }
  if(!prof){
    bilan();
    el("effacer").onclick=()=>{
      if(!confirm("Effacer tous les badges de ce navigateur ?")) return;
      acquis.clear();
      try { if(durable) localStorage.removeItem(journal); } catch { durable=false; }
      bilan();
    };
  }
  const dialogue = el(prof ? "toile" : "plein");
  const liste = el("catalogue");
  let courant = index, generation = 0, revele = prof;
  const adresse = o => /^(data:|https:)/.test(o.image) ? o.image : new URL(o.image+".jpg",base).href;
  const masquer = (image,o,secret) => {
    image.style.transformOrigin=o.position||"center";
    image.classList.toggle("detail",!!o.position && secret);
    image.alt=o.position && secret?o.nom:o.alt;
  };
  function cartel(o){
    el("titreArt").textContent=revele?o.titre:o.nom || (o.id.startsWith("mot")?"Le mot mystère":
      o.id.startsWith("geo")?"Où sommes-nous ?":o.id.startsWith("at")?"Au cœur de la matière":
      o.type==="Métiers"?"Enquête métier":o.titre);
    el("leg").textContent=revele && o.leg!==o.type?o.leg:"";
    masquer(el("imageArt"),o,!revele || prof);
  }
  function affiche(n){
    courant=n;
    const o=catalogue[n];
    revele=prof;
    cartel(o);
    el("imageArt").src=adresse(o);
    el("genre").textContent=(prof?"":"Curieux de tout · ")+(o.jour===jour?"Ce jour-là · ":"")+o.type;
    el("regarde").textContent=o.q;
    el("reponse").textContent=o.texte;
    el("suite").open=false;
    el("suite").hidden=!prof;
    if(!prof){
      el("retour").textContent="";
      const boutons=[el("a"),el("b")];
      if(Math.random()<.5) boutons.reverse();
      boutons.forEach((btn,i)=>{
        btn.disabled=false;
        btn.textContent=i?o.non:o.oui;
        btn.onclick=()=>{
          if(revele) return;
          if(i){
            el("retour").textContent="Pas tout à fait. Relis la question et essaie encore.";
            return;
          }
          revele=true;
          cartel(o);
          const nouveau=!locale.some(c=>c.b===o.b && acquis.has(c.id));
          acquis.add(o.id);
          try { if(durable) localStorage.setItem(journal,JSON.stringify([...acquis])); } catch { durable=false; }
          bilan();
          el("retour").textContent="Bien vu ! "+(nouveau?"Badge obtenu · "+badges[o.b]:"");
          boutons.forEach(b=>b.disabled=true);
          btn.classList.add("gagne");
          el("suite").hidden=false;
          el("suite").open=true;
        };
      });
      return;
    }
    liste.value=String(n);
    el("aideProf").textContent=o.action;
    el("solution").textContent=o.oui?"Réponse · "+o.oui:"";
    el("source").hidden=!o.source;
    if(o.source) el("source").href=o.source;
    else el("source").removeAttribute("href");
    el("reseau").textContent=n>=locale.length?"Wikimedia Commons · domaine public":"";
    el("web").hidden=true;
  }

  function agrandir(){
    const o=catalogue[courant], image=el(prof?"panneau":"zoom");
    image.src=adresse(o);
    if(prof){
      const phases=["Observe en silence. Quel détail remarques-tu en premier ?",o.q,o.titre+" · "+(o.oui||o.leg),o.texte];
      const boutons=["Afficher la question","Révéler la réponse","Afficher la piste","Recommencer"];
      function etape(k){
        masquer(image,o,k<2);
        el("dire").textContent=phases[k];
        el("etape").textContent=boutons[k];
        el("etape").onclick=()=>etape((k+1)%4);
      }
      etape(0);
    }else{
      masquer(image,o,!revele);
      el("etiquette").textContent=el("titreArt").textContent;
    }
    dialogue.showModal();
  }
  el("cadre").onclick=agrandir;
  el(prof?"sortir":"ferme").onclick=()=>dialogue.close();
  if(prof){
    el("desc").textContent="Projeter";
    el("cadre").setAttribute("aria-label","Projeter sans le titre");
    el("proj").onclick=agrandir;
    catalogue.forEach((o,n)=>liste.add(new Option(o.type+" · "+o.titre+(n>=locale.length?" · en ligne":""),String(n))));
    el("filtre").oninput=()=>{
      const mots=el("filtre").value.toLocaleLowerCase().trim().split(/\s+/);
      for(const option of liste.options) option.hidden=!mots.every(m=>option.text.toLocaleLowerCase().includes(m));
      const premier=Array.from(liste.options).find(o=>!o.hidden);
      el("trouve").textContent=premier?"":"Aucun résultat";
      if(premier && Number(premier.value)<locale.length && liste.selectedOptions[0].hidden){
        generation++;
        affiche(Number(premier.value));
      }
    };
    liste.onchange=()=>{
      const n=Number(liste.value),ticket=++generation;
      if(n<locale.length){ affiche(n); return; }
      el("web").hidden=true;
      el("reseau").textContent="Chargement depuis Wikimedia Commons…";
      const o=catalogue[n], image=new Image();
      function fin(ok){
        clearTimeout(limite);
        if(ticket!==generation) return;
        generation++;
        if(ok){ affiche(n); return; }
        liste.value=String(courant);
        el("reseau").textContent="Image indisponible. La découverte précédente reste affichée.";
        el("web").hidden=false;
        el("web").href=o.source;
        el("web").textContent="Voir « "+o.titre+" » au musée";
      }
      const limite=setTimeout(()=>fin(false),8000);
      image.referrerPolicy="no-referrer";
      image.onload=()=>fin(true);
      image.onerror=()=>fin(false);
      image.src=adresse(o);
    };
  }
  el("imageArt").onerror=()=>{ if(!el("imageArt").src.startsWith("data:")) affiche(locale.findIndex(o=>o.id==="art0")); };
  affiche(index);
  hote.hidden=false;
  const arreter=prof && globalThis.OutilsCurieux?.(racine,()=>catalogue[courant],contexte.groupes);
  if(!prof && contexte.semaine?.fin>Date.now()){
    const s=contexte.semaine, bloc=el("invite");
    const titre=document.createElement("strong"), question=document.createElement("p");
    const dessin=document.createElement("img"), suite=document.createElement("details"), action=document.createElement("summary");
    titre.textContent="Création de la semaine · "+s.titre;
    question.textContent=s.question;
    dessin.alt="Pixel art de la classe";
    dessin.src=motif(s.pixels);
    action.textContent="Voir la piste";
    suite.append(action,document.createTextNode(s.piste));
    bloc.append(dessin,titre,question,suite);
    bloc.hidden=false;
    setTimeout(()=>{bloc.hidden=true;},Math.max(0,s.fin-Date.now()));
  }
  if(seance){
    const suivi=new MutationObserver(()=>{
      if(seance.hidden) return;
      generation++;
      dialogue.close();
      if(arreter) arreter();
      hote.hidden=true;
      suivi.disconnect();
    });
    suivi.observe(seance,{attributes:true,attributeFilter:["hidden"]});
  }
}
function motif(pixels){
  const cases=Array.from(pixels,(v,i)=>v==="1"?'<rect x="'+(i%8*100+40)+'" y="'+Math.floor(i/8)*85+'" width="95" height="80" fill="#9cf0da"/>':"");
  return svg('<rect width="880" height="700" fill="#132f4a"/>'+cases.join(""));
}

// Image ou identifiant local, domaine, titre, cartel, question, piste, description.
function svg(contenu){
 return "data:image/svg+xml;charset=utf-8,"+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="880" height="700" viewBox="0 0 880 700">'+contenu+'</svg>');
}
function rosace(){
 let formes='<rect width="880" height="700" fill="#102032"/><g transform="translate(440 350)"><circle r="312" fill="#172f47" stroke="#f4c581" stroke-width="4"/>';
 for(let a=0;a<360;a+=30){
  formes+='<g transform="rotate('+a+')"><path d="M0 -302 Q-126 -156 0 0 Q126 -156 0 -302" fill="#137274" stroke="#ffdda1" stroke-width="5"/><path d="M0 -277 Q-58 -183 0 -135 Q58 -183 0 -277" fill="#8adfc8" stroke="#102333" stroke-width="5"/><circle cy="-202" r="13" fill="#13374a"/><circle cx="74" cy="-272" r="14" fill="#e08a5b"/></g>';
 }
 for(let a=0;a<360;a+=30)formes+='<path transform="rotate('+a+')" d="M0 -150 L37 -44 L0 0 L-37 -44Z" fill="#cb594b" stroke="#f5c27e" stroke-width="4"/>';
 return svg(formes+'<circle r="59" stroke="#102032" stroke-width="8" fill="#f3bb64"/><circle r="31" fill="#17344d"/></g>');
}
const vers=['Par les soirs bleus d’été, j’irai dans les sentiers,','Picoté par les blés, fouler l’herbe menue :','Rêveur, j’en sentirai la fraîcheur à mes pieds.','Je laisserai le vent baigner ma tête nue.'];
const poeme=svg('<rect width="880" height="700" fill="#182d50"/><circle cx="692" cy="106" r="54" fill="#ffdb9d"/><path d="M0 470 Q320 410 540 536 T880 500 V700 H0Z" fill="#385a69"/><path d="M0 578 Q340 625 570 518 T880 555 V700 H0Z" fill="#be8448"/><path d="M315 700 Q600 566 425 569 Q650 562 560 700Z" fill="#ffda92"/>'+vers.map((s,i)=>'<text fill="#fff3d3" x="48" y="'+(222+i*62)+'" font-family="Georgia,serif" font-size="35" font-style="italic">'+s+'</text>').join(''));
const oeuvres=[
["nuit2","Peinture et mouvement","La Nuit étoilée","Vincent van Gogh · 1889 · MoMA, New York","Le ciel semble-t-il immobile ou en mouvement ? Quels détails te donnent cette impression ?","Suis les petites touches de peinture autour des étoiles, puis regarde les toits. Les courbes du ciel et les lignes du village donnent deux impressions de mouvement très différentes.","Un cyprès sombre au-dessus d’un village. Des tourbillons bleus entourent des étoiles jaunes."],
["ciel","Photographie et astronomie","Aux confins du ciel","Hubble eXtreme Deep Field · 2012 · NASA, ESA et équipe XDF","Ces petites taches sont-elles toutes des étoiles ?","Beaucoup sont des galaxies entières. Pour révéler les plus pâles, les astronomes ont combiné des images prises par Hubble pendant dix ans. Cherche une spirale et une forme très allongée.","Des milliers de points lumineux et de galaxies de formes différentes sur fond noir."],
[poeme,"Poésie et sensations","Sensation","Arthur Rimbaud · 1870 · Première strophe","Ferme les yeux après la lecture. Que sens-tu sous tes pieds ?","Rimbaud passe d’une couleur, le bleu, au toucher des blés, de l’herbe et du vent. À toi de décrire un lieu familier sans le nommer.",vers.join(' ')],
["cri","Peinture et émotions","Le Cri","Edvard Munch · 1893 · Musée national, Oslo","Cache le personnage au premier plan. Le paysage te semble-t-il encore inquiet ?","Observe les lignes droites de la rambarde, puis les courbes du ciel et de l’eau. Lesquelles donnerais-tu à un son grave ? Un autre élève ferait-il le même choix ?","Un personnage se tient le visage sur un pont sous un ciel rouge et orange aux lignes ondulées."],
[rosace(),"Géométrie et programmation","Douze éclats","Création numérique pour le portail · Motif inspiré des rosaces","Combien de fois le même pétale est-il répété ? Comment demanderais-tu à un ordinateur de refaire le dessin ?","Compte les douze pétales turquoise. Un tour fait 360°. Pour dessiner la couronne, on peut répéter douze fois les mêmes gestes en tournant de 30° après chaque pétale.","Rosace de douze pétales turquoise et or avec un centre rouge sur fond bleu nuit."]
];
const locomotion=['Faster than fairies, faster than witches,','Bridges and houses, hedges and ditches;','And charging along like troops in a battle,','All through the meadows the horses and cattle:'];
const train=svg(`<defs>
<linearGradient id="l" x2="0" y2="1"><stop stop-color="#ffe9b7"/><stop offset="1" stop-color="#eaa152"/></linearGradient>
<g id="arch"><path fill="#14364a" fill-rule="evenodd" d="M0 0h110v246H0ZM14 246V96a41 41 0 0 1 82 0v150Z"/><path d="M5 89a50 50 0 0 1 100 0" fill="none" stroke="#54717a" stroke-width="4"/></g>
<g id="wagon"><rect x="0" y="0" width="109" height="43" rx="3" fill="#ad3e24"/><path d="M-3 -3H112M0 43H110" stroke="#102735" stroke-width="7"/>${Array.from({length:6},(_,i)=>'<rect x="'+(7+i*17)+'" y="6" width="11" height="18" rx="2" fill="#ffe4a0"/>').join('')}<circle cx="18" cy="50" r="8" fill="#112735"/><circle cx="90" cy="50" r="8" fill="#112735"/></g></defs>
<rect width="880" height="700" fill="url(#l)"/>
<circle cx="733" cy="319" r="89" fill="#fff2b0"/>
<path d="M0 400L128 334 198 350 378 258 437 281 491 278 628 366 742 329 880 274V700H0Z" fill="#91aca0"/>
<path d="M0 274L164 394 322 363 477 431 601 403 743 439 880 345V700H0Z" fill="#447677"/>
<path d="M0 403 Q287 492 512 550L880 410V700H0Z" fill="#225464"/>
<path d="M540 540Q280 610 525 604T312 700H674Q835 570 518 589T540 540Z" fill="#90bead"/>
${Array.from({length:8},(_,i)=>'<use href="#arch" x="'+110*i+'" y="456"/>').join('')}
<path stroke="#102735" stroke-width="10" d="M0 456H880"/>
${Array.from({length:4},(_,i)=>'<use href="#wagon" x="'+(115*i+53)+'" y="394"/>').join('')}
<g fill="#102735"><rect x="515" y="387" width="64" height="56"/><rect x="563" y="400" width="127" height="46" rx="13"/><path d="M656 403L649 372H681L673 403M510 386V379H585V386"/><rect x="527" y="394" width="23" height="21" fill="#fff1b1"/>
<path stroke="#102735" stroke-width="7" d="M510 441H704"/>${[542,581,620,663].map(x=>'<circle cx="'+x+'" cy="435" r="17" stroke="#943524" stroke-width="5"/>').join('')}</g>
<g fill="#fff6da" opacity=".85"><path d="M669 366C650 306 573 371 516 317C491 295 458 353 429 317Q320 254 234 306Q348 222 439 274C517 278 528 250 562 299Q637 279 669 366Z"/></g>
${locomotion.map((s,i)=>'<text fill="#14364a" x="48" y="'+(62+i*53)+'" font-family="Georgia,serif" font-size="37" font-style="italic">'+s+'</text>').join('')}`);
oeuvres.unshift([train,"Édimbourg · Anglais et poésie","From a Railway Carriage","Robert Louis Stevenson · 1885 · Extrait","Lis les deux premiers vers à voix haute. Qu’est-ce qui te donne l’impression de rouler en train ?","Dans « faster than fairies, faster than witches », entends-tu le retour de la même cadence ? Essaie de battre la mesure. Stevenson, né à Édimbourg, fait entendre le voyage avec ses mots.",locomotion.join(" ")]);
const assistances=[
"Un groupe lit le premier vers, un autre frappe doucement le rythme. Recommencez en ralentissant. Est-ce encore le même voyage ?",
"Demande à deux élèves de comparer les courbes du ciel et les lignes du village. Qu’est-ce qui semble bouger ?",
"Fais distinguer ce qu’on observe de ce qu’on suppose. Comment plusieurs prises de vue peuvent-elles révéler un objet très peu lumineux ?",
"Un élève lit une ligne. Son voisin cite un sens sollicité par le texte et justifie son choix avec un mot.",
"Chaque groupe choisit une ligne du tableau et lui associe un son. Accepte les interprétations différentes si elles s’appuient sur un détail.",
"En 3F, fais écrire une boucle de douze tours. Quel angle faut-il pour huit pétales ? Pour huit pétales, il faut tourner de 45°."
];
const aDistance=[
["https://thumb.wikimedia.org/wikipedia/commons/thumb/c/cb/Reverend_Robert_Walker_%281755_-_1808%29_Skating_on_Duddingston_Loch.jpg/1280px-Reverend_Robert_Walker_%281755_-_1808%29_Skating_on_Duddingston_Loch.jpg","Édimbourg · Peinture et équilibre","Le Pasteur patineur","Henry Raeburn · Vers 1795 · National Galleries of Scotland","Qu’est-ce qui te donne l’impression qu’il glisse alors que le tableau est immobile ?","Observe sa jambe levée, ses bras croisés et l’inclinaison de son corps. Quelle partie pourrais-tu modifier pour qu’il paraisse sur le point de tomber ?","Un homme vêtu de noir glisse sur un lac gelé, les bras croisés, une jambe tendue vers l’arrière.","https://www.nationalgalleries.org/art-and-artists/5327"],
["https://thumb.wikimedia.org/wikipedia/commons/thumb/f/fb/Frederic_Edwin_Church_-_Niagara_Falls%2C_from_the_American_Side_-_Google_Art_Project.jpg/1280px-Frederic_Edwin_Church_-_Niagara_Falls%2C_from_the_American_Side_-_Google_Art_Project.jpg","Édimbourg · Paysage et sciences","Les chutes du Niagara, côté américain","Frederic Edwin Church · 1867 · National Galleries of Scotland","Où placerais-tu un personnage pour qu’on mesure la taille des chutes ?","Cherche des éléments de taille familière, puis observe l’écume et la brume. Comment l’eau et la lumière peuvent-elles former un arc-en-ciel ?","Les eaux du Niagara se précipitent dans un nuage de brume.","https://artsandculture.google.com/asset/niagara-falls-from-the-american-side/qQE5jAFm16XHjQ?hl=fr"]
];

assistances.push("Montre ensuite la photo de John Patrick. Quels gestes de patinage retrouve-t-on un siècle après le tableau ?","Laisse chacun chercher un détail qui donne l’échelle. Comparez vos indices, puis décrivez le bruit qu’on pourrait entendre.");
const sources=["https://www.scottishpoetrylibrary.org.uk/poem/railway-carriage/","https://www.moma.org/collection/works/79802","https://science.nasa.gov/missions/hubble/hubble-goes-to-the-extreme-to-assemble-farthest-ever-view-of-the-universe/","","","",aDistance[0][7],aDistance[1][7]];

const style = `<style>
:host{display:block;min-width:0;color:var(--texte);font:400 17px/1.4 var(--corps)}
:host([hidden]),[hidden]{display:none!important}
*{box-sizing:border-box}
button,summary{cursor:pointer}
.pastille{font:400 16px var(--corps);border-radius:24px;background:transparent;color:var(--texte);border:1px solid var(--trait);padding:9px 14px}
:focus-visible{outline:3px solid var(--accent);outline-offset:3px}
#coach{margin:0 0 10px}
#appui{margin-top:12px}
#infos{margin:10px 0 0;color:var(--doux);font-size:16px}
#infos summary{font-weight:bold;color:var(--accent)}
#web{color:var(--accent)}
#art{display:grid;grid-template-columns:44% 1fr;border:1px solid var(--trait);background:var(--carte);border-radius:20px;overflow:hidden}
#cadre{cursor:zoom-in;display:grid;position:relative;place-items:center;min-height:320px;background:radial-gradient(ellipse at center,#264358,#102032);padding:0;border:0;color:white}
#cadre img{position:absolute;width:100%;height:100%;object-fit:contain;inset:0}
#cadre:focus-visible{outline-offset:-4px}
#grand{position:absolute;bottom:12px;right:12px;font:600 14px var(--corps);background:#081526db;color:#fff;padding:6px 12px;border:1px solid #ffffff50;border-radius:22px}
#notice{padding:clamp(20px,3vw,36px);align-self:center}
#notice h2{font:500 clamp(30px,3vw,44px)/1.07 Georgia,serif;margin:16px 0 7px;letter-spacing:-.03em}
#notice small, #leg{color:var(--doux);font-size:16px}
#notice p{margin:0}
#notice #regarde{margin:21px 0 17px;font-size:clamp(19px,1.8vw,23px);line-height:1.32}
#genre{font:bold 12px var(--corps);color:var(--ok);letter-spacing:.115em;text-transform:uppercase}
#reponse{margin-top:14px;border-left:3px solid var(--ok);font-size:17px;padding-left:14px}
#art summary{cursor:pointer;color:var(--accent);font-weight:bold;font-size:17px}
#plein{border:0;background:#0d192b;color:white;padding:14px 14px 10px;max-width:96vw;max-height:96vh;border-radius:12px}
#plein::backdrop{background:#010a18e6}
#plein img{display:block;max-height:76vh;max-width:90vw;margin:auto}
#plein div{display:flex;align-items:center;justify-content:space-between;gap:12px;margin:9px auto 0}
#plein button{color:white}
#coach,#appui,#commandes,#choix,#ressources{display:flex;flex-wrap:wrap;align-items:center;gap:12px}
#coach{justify-content:space-between}
#choix{flex:1}
#choix label{color:var(--ok);font-size:16px;font-weight:bold}
#catalogue{font:600 16px var(--corps);background:var(--carte);color:var(--texte);padding:10px;border:1px solid var(--trait);border-radius:11px;width:min(100%,360px)}
#commandes{margin-top:19px}
#proj{background:var(--accent);color:var(--carte);padding:10px 19px;font-weight:bold}
#appui{border-top:1px solid var(--trait);padding-top:16px;align-items:flex-start;gap:14px 32px}
#appui section{flex:1 1 300px;min-width:0}
#appui h3{margin:0 0 6px;font:700 19px var(--titre);color:var(--ok)}
#appui p{font-size:16px;margin:0 0 8px}
#appui a,#source{color:var(--accent);font-size:16px;text-underline-offset:3px}
#ressources{gap:7px 18px}
#toile{padding:0;border:0;background:#0b1525;color:#fcfdff;width:100vw;max-width:100vw;height:100dvh;max-height:100dvh;overflow:auto}
#toile[open]{display:flex;flex-direction:column;justify-content:center;align-items:center;gap:15px;padding:2vh 3vw}
#toile img{width:100%;height:0;min-height:180px;flex:1;object-fit:contain}
#dire{text-align:center;max-width:940px;font-size:clamp(18px,2.1vw,30px);line-height:1.32}
#toile button{color:white;border-color:#94afbe;font-size:17px}
#toile #etape{background:#acecdd;color:#132735;font-weight:bold;border-color:transparent}
#toile footer{display:flex;flex-wrap:wrap;justify-content:center;gap:10px}
#imageArt{display:block}
#reseau{color:var(--doux);font-size:15px}
#catalogue option{font-size:16px}

#coach{justify-content:flex-start}
#cadre{min-height:238px}
#notice{padding:18px 24px}
#notice h2{font-size:clamp(27px,2.5vw,36px);margin-top:8px}
#notice #regarde{margin:12px 0;font-size:clamp(18px,1.6vw,21px)}
#commandes{margin-top:12px}
#choix{min-width:0}
#titreArt,#leg{overflow-wrap:anywhere}
#catalogue{min-width:0}
#plein div{font-size:16px}
@media(max-width:750px){
  #art{grid-template-columns:1fr}
  #cadre{min-height:clamp(225px,68vw,340px)}
  #choix{flex-basis:100%}
  #catalogue{width:100%}
  #notice{padding:16px}
}

#notice{min-width:0;overflow-wrap:anywhere}
#cadre,.loupe{overflow:hidden}
#cadre img.detail,.loupe img.detail{transform:scale(2.7);object-fit:cover}
#toile .loupe{width:100%;flex:1;min-height:180px}
#toile .loupe img{height:100%}
#plein .loupe{background:#102032}
#plein img{object-fit:contain}
#options,#badges{display:flex;flex-wrap:wrap;gap:8px;margin:9px 0}
#options button{border-color:var(--ok);font-weight:bold;max-width:100%;overflow-wrap:anywhere}
#options button:enabled:hover,.gagne{background:#12685b;color:#fff}
#options button:disabled{cursor:default}
#retour,#solution{font-weight:bold;color:var(--ok)}
#solution{display:block;margin-top:8px}
#passeport{padding:10px 0;font-size:16px}
#passeport summary{color:var(--accent);font-weight:bold}
#badges span{padding:5px 11px;border:1px solid var(--trait);border-radius:24px}
#filtre{width:min(100%,150px);border:1px solid var(--trait);border-radius:11px;padding:10px;color:var(--texte);background:var(--carte);font:inherit}
#trouve:empty,#reseau:empty{display:none}
#invite{display:flow-root;overflow-wrap:anywhere;background:var(--carte);border-radius:16px;padding:16px;border:1px solid var(--trait)}
#invite img{float:left;width:min(36%,160px);margin-right:15px}
</style>`;

const choix = `<div id="coach"><div id="choix"><label for="catalogue">Curieux de tout</label><input id="filtre" type="search" aria-label="Filtrer les découvertes" placeholder="Thème, titre…"><span role="status" id="trouve"></span><select id="catalogue"></select></div>
<span id="reseau" role="status">Découvertes à projeter · 1 minute</span><a id="web" hidden target="_blank" rel="noopener noreferrer"></a></div>`;

const commandes = `<div id="commandes"><button class="pastille" id="proj">Projeter sans le titre</button><a id="source" target="_blank" rel="noopener noreferrer">Voir la source</a></div>`;

function contenu(prof){ return `<section id="art" aria-labelledby="titreArt">
<button id="cadre" aria-label="Agrandir l’œuvre"><img referrerpolicy="no-referrer" id="imageArt" alt=""><span id="grand">⤢ &nbsp; <span id="desc">Agrandir</span></span></button>
<div id="notice" aria-live="polite">
<div id="genre"></div>
<h2 id="titreArt"></h2>
<p id="leg"></p>
<p id="regarde"></p>
${prof ? "" : '<div id="options"><button class="pastille" id="a"></button><button class="pastille" id="b"></button></div><p role="status" id="retour"></p>'}
<details id="suite"><summary>Pour comprendre</summary>${prof?'<strong id="solution"></strong>':""}<div id="reponse"></div></details>${prof ? commandes : ""}
</div>
</section>`; }

const outils = `<dialog id="toile" aria-label="Observer ensemble"><div class="loupe"><img referrerpolicy="no-referrer" id="panneau" alt=""></div><div id="dire" aria-live="polite"></div><footer><button class="pastille" id="etape">Afficher la question</button><button class="pastille" id="sortir">Fin de la projection</button></footer></dialog>
<details id="infos"><summary>Outils de classe · tableau, groupes, remplacement, créations et pistes pédagogiques</summary><div id="appui"><section><h3>Pour lancer la discussion</h3><p id="aideProf"></p></section>
<section><h3>Escales à Édimbourg</h3><p>Sur Google Arts & Culture, en ligne</p><div id="ressources">
<a target="_blank" rel="noopener noreferrer" href="https://artsandculture.google.com/asset/edinburgh-castle-from-the-foot-of-the-vennel-horatio-mcculloch/JAFNzcLdqCRKUg?hl=fr">Le château en 1845</a>
<a target="_blank" rel="noopener noreferrer" href="https://artsandculture.google.com/asset/skating-duddingston-loch-john-patrick/_wEIbvHLS9_bmA?hl=fr">Les patineurs vers 1900</a>
<a target="_blank" rel="noopener noreferrer" href="https://artsandculture.google.com/partner/scottish-national-gallery?hl=fr">Visiter la collection</a></div></section></div></details>`;

const passeport = `<details id="passeport"><summary id="bilan"></summary><div id="badges"></div>
<p id="stockage"></p><button class="pastille" id="effacer" hidden>Effacer le passeport</button></details>`;
const zoom = `<dialog id="plein"><section class="loupe"><img referrerpolicy="no-referrer" id="zoom" alt=""></section><div><span id="etiquette"></span><button class="pastille" id="ferme">Fermer</button></div></dialog>`;

// Sur Apps Script attendre la réponse de portail() avant de choisir la vue.
// La page publique statique propose la découverte sans les outils professeur.
if(enseignants || !globalThis.google?.script?.run || globalThis.PortailClasse) demarre();
else document.addEventListener("portail-classe",demarre,{once:true});
})();
