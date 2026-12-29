(() => {
// Outils ouverts à la demande sur le portail enseignant et dans la vue prof.
// Pas de noms, de résultats individuels ni d’envoi à l’ouverture.
globalThis.OutilsCurieux=function(racine,carte,groupes){
  "use strict";
  const el=id=>racine.getElementById(id);
  const boite=document.createElement("section");
  boite.id="atelier";
  boite.innerHTML=`<style>
  #atelier{font-size:16px;margin-top:12px;min-width:0}
  #atelier details{border-top:1px solid var(--trait);padding:10px 0}
  #atelier summary{font-weight:bold;color:var(--accent)}
  #atelier .ligne{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:10px 0}
  #atelier button,#atelier input,#atelier select{font:inherit;background:var(--carte);color:var(--texte);padding:7px 11px;border:1px solid var(--trait);border-radius:11px;max-width:100%}
  #atelier button:enabled:hover,#atelier button[aria-pressed=true]{color:white;background:#11685a}
  #atelier button:disabled{opacity:.52;cursor:default}
  #atelier input[type=number]{width:5em}
  #atelier input[type=checkbox]{width:1.2em;height:1.2em;vertical-align:middle}
  #atelier output,#atelier strong{font-weight:bold;color:var(--ok)}
  #atelier #temps,#atelier #elu{font:600 clamp(28px,4vw,60px)/1.1 system-ui;font-variant-numeric:tabular-nums}
  #atelier p{margin:10px 0}
  #ardoise{touch-action:none;width:100%;height:auto;border-radius:12px;background:#13374a;display:block}
  #atelier .equipes{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,200px),1fr));gap:10px}
  #atelier .equipe,#relire{border-radius:12px;background:var(--carte);border:1px solid var(--trait);padding:10px;overflow-wrap:anywhere}
  #atelier .equipe button{margin:3px}
  #pixels{width:min(100%,248px);display:grid;grid-template-columns:repeat(8,1fr);gap:2px}
  #atelier #pixels button{aspect-ratio:1;border-radius:4px;padding:0;background:#17334b}
  #atelier #pixels button[aria-pressed=true]{background:#86e6cf}
  #atelier .champs{flex:1 1 270px;min-width:0}
  #atelier .champs input{display:block;width:100%;margin-bottom:6px}
  #atelier #relire canvas{width:160px;image-rendering:pixelated;display:block;margin-bottom:8px}
  #atelier #etat{overflow-wrap:anywhere}
  </style>
  <details><summary>Idée de la semaine et remplacement · 5, 10 ou 20 min</summary>
    <p id="idee"></p>
    <div class="ligne"><label for="duree">Avec la découverte sélectionnée</label>
    <select id="duree"><option>5 min</option><option>10 min</option><option>20 min</option></select>
    <button id="planifier">Préparer l’activité</button></div>
    <div id="activite" aria-live="polite"></div>
  </details>
  <details id="tbi"><summary>Au tableau · groupes, tirage, minuteur, sondage et ardoise</summary>
    <div class="ligne"><label>Élèves présents <input id="effectif" type="number" min="1" max="60" value="24"></label>
    <label>Par groupes de <input id="taille" type="number" min="2" max="12" value="3"></label>
    <button id="former">Former les groupes</button></div>
    <p>Utilise les numéros de 1 au nombre de présents. Sélectionne deux numéros pour les échanger.</p>
    <div class="equipes" id="equipes"></div>
    <div class="ligne"><button id="tirer">Tirer sans remise</button><output id="elu"></output><button id="repartir">Recommencer le tirage</button></div>
    <div class="ligne"><label>Minutes <input id="minutes" type="number" min="1" max="90" value="5"></label>
    <output id="temps" aria-live="off">05:00</output><button id="chrono">Démarrer</button><button id="zero">Réinitialiser</button>
    <span role="status" id="fini"></span></div>
    <p>Sondage à main levée · ajuste le nombre de votes pour chaque choix.</p>
    <div class="ligne" id="votes"></div>
    <div class="ligne"><strong>Ardoise</strong><button id="gomme" aria-pressed="false">Gomme</button><button id="nettoyer">Effacer l’ardoise</button></div>
    <canvas id="ardoise" width="1280" height="510" aria-label="Ardoise pour souris ou stylet"></canvas>
  </details>
  <details id="proposition"><summary>Proposer une découverte · création de la semaine</summary>
  <p>Reprends une création originale avec l’accord de son auteur. Redessine-la sur la grille et enlève tout nom, adresse ou lien. Le fichier peut être transmis au professeur via Classroom pour relecture.</p>
  <div class="ligne"><div id="pixels" aria-label="Grille de 8 sur 8"></div><div class="champs">
    <label>Titre <input id="nomCarte" maxlength="60" autocomplete="off"></label>
    <label>Question <input id="questionCarte" maxlength="160" autocomplete="off"></label>
    <label>Piste <input id="pisteCarte" maxlength="300" autocomplete="off"></label>
    <button id="vide">Vider la grille</button>
    <button id="exporter">Télécharger la proposition</button>
  </div></div>
  <div class="ligne"><label>Importer une proposition <input id="fichier" type="file" accept=".json,application/json"></label>
  <button id="relireCarte">Relire</button></div>
  <div id="relire" hidden><canvas width="8" height="8" id="vignette"></canvas>
  <strong id="luTitre"></strong><p id="luQuestion"></p><details><summary>Piste</summary><p id="luPiste"></p></details>
  <label><input id="accord" type="checkbox"> J’ai relu cette création, vérifié l’accord de l’auteur et retiré les données personnelles.</label></div>
  <div id="partage" hidden><div class="ligne"><label>Classe <select id="classeCarte"></select></label>
  <button id="publier" disabled>Publier 7 jours</button><button id="retirer" disabled>Retirer</button></div><p id="enCours"></p></div>
  <p id="local">Préparation locale. La diffusion à une classe nécessite la vue professeur connectée de Mes cours et la fonction de publication active.</p>
  <p id="etat" role="status"></p></details>`;
  el("infos").insertBefore(boite,el("appui"));
  const idees=[
    "Arts et maths · Isolez une forme dans une image. Faites décrire sa position à un binôme qui doit la reproduire sans voir l’original.",
    "Français et sciences · Séparez observations et hypothèses en deux colonnes. Quelle expérience départagerait deux explications ?",
    "Langues et géographie · Imaginez un message de bienvenue pour un nouvel élève. Ajoutez une salutation en deux langues et un lieu de Tournai.",
    "Histoire et éducation aux médias · Comparez la date d’un événement et celle de sa publication. Rédigez une légende qui distingue les deux.",
    "Informatique et arts · Décrivez une grille de pixels ligne par ligne en 0 et en 1. Le voisin décode et signale la première différence.",
    "Orientation et français · Un binôme joue une interview métier. Les autres relèvent deux compétences et une question sur la formation."
  ];
  const d=new Date(), semaine=Math.floor((Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())+3*86400000)/604800000);
  el("idee").textContent=idees[semaine%idees.length];
  el("planifier").onclick=()=>{
    const o=carte(), n=parseInt(el("duree").value,10);
    const etapes=[
      ["1 min · Ensemble","Projeter sans titre. "+o.q],
      ["2 min · Seul","Note une hypothèse et un indice."],
      ["2 min · À deux","Comparez vos réponses puis vérifiez avec la révélation."]
    ];
    if(n>=10) etapes.push(["5 min · Par groupe",o.action]);
    if(n===20) etapes.push(["6 min · Création","Rédigez une autre question, deux choix et une justification."],["4 min · Retour","Faites tester par un autre groupe et améliorez un indice."]);
    el("activite").replaceChildren(...[["Support",o.titre],...etapes].map(([titre,texte])=>{
      const p=document.createElement("p"),b=document.createElement("strong");
      b.textContent=titre+" · "; p.append(b,texte);return p;
    }));
    el("minutes").value=n;
    if(!intervalle) reset();
  };
  const entier=id=>{
    const i=el(id);
    return i.value=Math.max(Number(i.min),Math.min(Number(i.max),Math.round(Number(i.value)||0)));
  };
  function melange(){
    const liste=Array.from({length:entier("effectif")},(_,i)=>i+1);
    for(let i=liste.length-1;i>0;i--){
      const j=Math.floor(Math.random()*(i+1));
      [liste[i],liste[j]]=[liste[j],liste[i]];
    }
    return liste;
  }
  let sac;
  function repartir(){
    sac=melange();el("elu").textContent="";el("tirer").disabled=false;
  }
  repartir();
  el("repartir").onclick=repartir;
  el("effectif").onchange=()=>{repartir();el("equipes").replaceChildren();};
  el("tirer").onclick=()=>{
    el("elu").textContent="N° "+sac.pop();
    el("tirer").disabled=!sac.length;
  };
  el("former").onclick=()=>{
    const liste=melange();
    let premier=null;
    const cases=Array.from({length:Math.ceil(liste.length/entier("taille"))},(_,i)=>{
      const bloc=document.createElement("div");
      bloc.className="equipe";bloc.textContent="Groupe "+(i+1)+" ";
      return bloc;
    });
    liste.forEach((v,i)=>{
      const btn=document.createElement("button");
      btn.textContent=v;
      btn.onclick=()=>{
        if(!premier){premier=btn;btn.setAttribute("aria-pressed","true");return;}
        [btn.textContent,premier.textContent]=[premier.textContent,btn.textContent];
        premier.removeAttribute("aria-pressed");premier=null;
      };
      cases[i%cases.length].append(btn);
    });
    el("equipes").replaceChildren(...cases);
  };
  let reste,fin,intervalle;
  function afficheTemps(){
    const s=Math.ceil(reste/1000);
    el("temps").textContent=[Math.floor(s/60),s%60].map(i=>String(i).padStart(2,"0")).join(":");
  }
  function stop(){
    clearInterval(intervalle);
    intervalle=null;
    el("chrono").textContent="Reprendre";
  }
  function reset(){
    stop();reste=entier("minutes")*60000;afficheTemps();
    el("fini").textContent="";el("chrono").textContent="Démarrer";
  }
  function avance(){
    reste=Math.max(0,fin-Date.now());afficheTemps();
    if(!reste){ stop();el("chrono").textContent="Relancer";el("fini").textContent="Temps écoulé !"; }
  }
  el("minutes").onchange=el("zero").onclick=reset;
  reset();
  el("chrono").onclick=()=>{
    if(intervalle){avance();stop();return;}
    if(!reste) reset();
    fin=Date.now()+reste;
    intervalle=setInterval(avance,200);
    el("chrono").textContent="Pause";
  };
  const scores=[];
  for(const lettre of "ABC"){
    const score=document.createElement("output");
    score.textContent=0;scores.push(score);
    const bouton=(symbole,v)=>{
      const b=document.createElement("button");b.textContent=symbole;
      b.setAttribute("aria-label",lettre+" "+symbole);
      b.onclick=()=>score.textContent=Math.max(0,Number(score.textContent)+v);
      return b;
    };
    el("votes").append(lettre,bouton("−",-1),score,bouton("+",1));
  }
  const efface=document.createElement("button");
  efface.textContent="Effacer les votes";efface.onclick=()=>scores.forEach(s=>s.textContent=0);
  el("votes").append(efface);
  const dessin=el("ardoise"),crayon=dessin.getContext("2d");
  let gomme=false,doigt=null;
  el("gomme").onclick=()=>el("gomme").setAttribute("aria-pressed",gomme=!gomme);
  el("nettoyer").onclick=()=>crayon.clearRect(0,0,dessin.width,dessin.height);
  function trace(e){
    const r=dessin.getBoundingClientRect();
    crayon.lineTo((e.clientX-r.left)*dessin.width/r.width,(e.clientY-r.top)*dessin.height/r.height);
    crayon.stroke();
  }
  dessin.onpointerdown=e=>{
    if(doigt!==null) return;
    dessin.setPointerCapture(doigt=e.pointerId);
    crayon.beginPath();crayon.lineCap="round";crayon.lineJoin="round";
    crayon.lineWidth=gomme?40:5;crayon.strokeStyle="#fff";
    crayon.globalCompositeOperation=gomme?"destination-out":"source-over";
    trace(e);trace(e);
  };
  dessin.onpointermove=e=>{if(e.pointerId===doigt) trace(e);};
  dessin.onlostpointercapture=e=>{if(doigt===e.pointerId) doigt=null;};
  edition(el,groupes);
  return stop;
};


function edition(el,groupes){
  "use strict";
  const champs={titre:el("nomCarte"),question:el("questionCarte"),piste:el("pisteCarte")};
  const classe=el("classeCarte"), accord=el("accord"),message=el("etat");
  const serveur=Array.isArray(groupes) && groupes.length && globalThis.google?.script?.run;
  let relue=null, occupé=false;
  function selection(){return groupes[classe.selectedIndex];}
  function actualise(){
    if(!serveur)return;
    const c=selection().carte;
    el("enCours").textContent=c?"Affichée jusqu’au "+new Date(c.fin).toLocaleString("fr-BE")+" · "+c.titre+" — "+c.question+" "+c.piste:"Aucune création pour cette classe.";
    el("publier").textContent=c?"Remplacer pour 7 jours":"Publier 7 jours";
    el("publier").disabled=occupé||!relue||!accord.checked;
    el("retirer").disabled=occupé||!c;
    classe.disabled=occupé;
  }
  function invalide(){
    relue=null;accord.checked=false;el("relire").hidden=true;message.textContent="";actualise();
  }
  Object.values(champs).forEach(i=>i.oninput=invalide);
  const grille=Array.from({length:64},(_,i)=>{
    const b=document.createElement("button");
    b.setAttribute("aria-label","Ligne "+(1+Math.floor(i/8))+", colonne "+(1+i%8));
    b.setAttribute("aria-pressed","false");
    b.onclick=()=>{b.setAttribute("aria-pressed",b.getAttribute("aria-pressed")!=="true");invalide();};
    el("pixels").append(b);
    return b;
  });
  const dessiner=s=>grille.forEach((b,i)=>b.setAttribute("aria-pressed",s[i]==="1"));
  el("vide").onclick=()=>{dessiner("");invalide();};
  function valide(c){
    if(typeof c?.pixels!=="string"||!/^[01]{64}$/.test(c.pixels)||!c.pixels.includes("1"))throw Error("Vérifie le dessin de 8 × 8 pixels. Allume au moins une case.");
    const f={pixels:c.pixels};
    for(const [k,i] of Object.entries(champs)){
      const v=c[k];
      if(typeof v!=="string"||!v.trim()||v.length>i.maxLength||/[<>\u0000-\u001f@]|https?:|www\./i.test(v))
        throw Error("Vérifie le champ « "+k+" ». Pas de lien, de balise ni d’adresse.");
      f[k]=v.trim();
    }
    return f;
  }
  function lire(){
    return valide({titre:champs.titre.value,question:champs.question.value,piste:champs.piste.value,
      pixels:grille.map(b=>b.getAttribute("aria-pressed")==="true"?"1":"0").join("")});
  }
  el("exporter").onclick=()=>{
    try {
      const url=URL.createObjectURL(new Blob([JSON.stringify(lire())],{type:"application/json"}));
      const lien=document.createElement("a");
      lien.href=url;lien.download="decouverte.json";lien.click();setTimeout(()=>URL.revokeObjectURL(url),2000);
      message.textContent="Fichier préparé. Aucune publication.";
    }catch(e){message.textContent=e.message;}
  };
  el("fichier").onchange=async e=>{
    const f=e.target.files[0];if(!f)return;
    e.target.value="";invalide();
    try{
      if(f.size>8192)throw Error("Le fichier dépasse 8 Ko.");
      const carte=valide(JSON.parse(await f.text()));
      invalide();
      for(const [k,i] of Object.entries(champs))i.value=carte[k];
      dessiner(carte.pixels);
      message.textContent="Proposition importée. Relis-la avant de la partager.";
    }catch(e){message.textContent=e instanceof SyntaxError?"Fichier JSON illisible.":e.message;}
  };
  el("relireCarte").onclick=()=>{
    invalide();
    try{
      relue=lire();
      el("luTitre").textContent=relue.titre;
      el("luQuestion").textContent=relue.question;
      el("luPiste").textContent=relue.piste;
      const ctx=el("vignette").getContext("2d");
      Array.from(relue.pixels).forEach((v,i)=>{
        ctx.fillStyle=v==="1"?"#86e6cf":"#17334b";ctx.fillRect(i%8,Math.floor(i/8),1,1);
      });
      el("relire").hidden=false;
      el("relire").querySelector("details").open=true;
      actualise();
    }catch(e){message.textContent=e.message;}
  };
  if(!serveur)return;
  el("partage").hidden=false;el("local").hidden=true;
  groupes.forEach(g=>classe.add(new Option(g.classe)));
  classe.onchange=()=>{accord.checked=false;message.textContent="";actualise();};
  accord.onchange=actualise;
  actualise();
  function publier(retrait){
    if(occupé||(!retrait&&(!relue||!accord.checked)))return;
    const g=selection();
    if(!confirm((retrait?"Retirer la création de ":"Publier « "+relue.titre+" » pour 7 jours en ")+g.classe+" ?"))return;
    occupé=true;actualise();message.textContent="Enregistrement…";
    function erreur(e){
      occupé=false;actualise();message.textContent=e.message||"Échec de la publication.";
    }
    try{
      serveur.withSuccessHandler(c=>{
        g.carte=c;occupé=false;accord.checked=false;actualise();
        message.textContent=(c?"Création publiée pour 7 jours en ":"Création retirée en ")+g.classe+".";
      }).withFailureHandler(erreur).publierCuriosite(g.classe,retrait?null:relue,g.carte?.fin||0);
    }catch(e){erreur(e);}
  }
  el("publier").onclick=()=>publier(false);
  el("retirer").onclick=()=>publier(true);
}

})();
