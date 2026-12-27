/* Atelier individuel de la fiche. Les commandes sont interprétées localement, jamais
   transmises à Apps Script. Le professeur choisit l'élève et la durée vient de moment(). */
(function(){
"use strict";
const missions = [
  { nom:"Premier signal", but:"Ramasse les deux cristaux et rejoins la balise. Change le nombre de pas.",
    plan:[".......","..#..#.","S.*.*G.",".#...#.","...#...","......."],
    code:"# Teste, puis modifie la distance\navance(2)", piste:"Chaque point et chaque cristal valent une case. La balise aussi." },
  { nom:"Virage en orbite", but:"Passe par le couloir du haut. Le robot regarde vers la droite.",
    plan:[".......",".*..*G.","..###..","..#....",".S#....","......."],
    code:"gauche()\navance(3)\n# Tourne vers la balise", piste:"Après trois pas vers le haut, tourne à droite. Compte les cases jusqu’à la balise." },
  { nom:"Les trois marches", but:"Repère le motif qui se répète trois fois et termine la boucle.",
    plan:[".......",".......","....#.G","..#.*..","..*..#.","S*.#..."],
    code:"for i in range(3):\n    avance(2)\n    gauche()\n    # Monte, puis retrouve ton cap", piste:"À chaque marche, monte d’une case puis tourne à droite. Garde les quatre espaces." },
  { nom:"Pilote automatique", but:"Teste le passage avant d’avancer. Si un obstacle bloque le robot, tourne à droite.",
    plan:[".......",".S..*.#","..###..","..###*.","..G*...",".....#."],
    code:"for i in range(8):\n    if libre():\n        avance()\n    else:\n        # Que faire devant le mur ?", piste:"Ajoute droite() sous else. Compte aussi les deux tours sur place dans le nombre de répétitions." },
  { nom:"Spirale", but:"Parcours des segments de 1, 2, 3, 4 puis 5 cases. Utilise la variable i.",
    plan:["..*..G.","....#..","..S*...","....#..","*..*...","......."],
    code:"for i in range(1, 6):\n    avance(1)\n    droite()", piste:"Dans avance(), remplace la distance fixe par le nom du compteur de la boucle." },
  { nom:"Studio libre", but:"Dessine une forme avec la trace du robot. Défi bonus : reviens sur la case de départ avec le même cap.",
    plan:[".......",".......",".......",".......",".S.....","......."],
    code:"# Quelle forme obtiens-tu ?\nfor i in range(4):\n    avance(3)\n    gauche()", piste:"Essaie un rectangle avec deux grands côtés et deux petits. Limite la boucle à deux tours." }
];
const directions = [[1,0],[0,1],[-1,0],[0,-1]];
const etatInitial = m => {
  const depart = m.plan.join("").indexOf("S");
  return { x:depart%7, y:Math.floor(depart/7), d:0, prises:[], trace:[depart], ligne:0 };
};
function faute(ligne, message){ throw Object.assign(new Error(message), { ligne }); }

// Petit sous-ensemble Python. Pas d'évaluation de texte libre. Taille et coût bornés.
function analyse(code){
  if(code.length > 3000) faute(1,"Programme trop long. Essaie une boucle.");
  const racine = [], niveaux = [racine];
  code.split("\n").forEach((brut,k) => {
    const ligne = k+1, s = brut.split("#")[0].replace(/\s+$/,"");
    if(!s) return;
    const espaces = s.match(/^ */)[0].length, niveau = espaces/4, mot = s.trim();
    if(s.includes("\t") || !Number.isInteger(niveau)) faute(ligne,"Décale chaque bloc de quatre espaces.");
    if(niveau > 4 || niveau >= niveaux.length) faute(ligne,"Vérifie le décalage. Une boucle ou un test ouvre un bloc.");
    niveaux.length = niveau+1;
    const bloc = niveaux[niveau];
    const courant = { ligne };
    let r;
    if(/^else\s*:$/.test(mot)){
      const precedent = bloc[bloc.length-1];
      if(!precedent || precedent.op !== "si" || precedent.sinon) faute(ligne,"Aligne else avec son if.");
      precedent.sinon = []; niveaux.push(precedent.sinon); return;
    }
    if((r=/^for +([ijk]) +in +range\(\s*(\d{1,2})\s*(?:,\s*(\d{1,2})\s*)?\)\s*:$/.exec(mot))){
      courant.op="boucle"; courant.nom=r[1]; courant.min=r[3]?Number(r[2]):0; courant.max=Number(r[3]||r[2]);
      if(courant.max <= courant.min || courant.max-courant.min>32) faute(ligne,"Choisis entre 1 et 32 tours.");
    } else if(/^if +libre\(\)\s*:$/.test(mot)) courant.op="si";
    else if((r=/^avance\(\s*(\d{1,2}|[ijk])?\s*\)$/.exec(mot))){
      courant.op="avance"; courant.n=r[1]||"1";
    } else if(/^(gauche|droite)\(\)$/.test(mot)) courant.op=mot.split("(")[0];
    else faute(ligne,/^(for |if |else)/.test(mot) ? "Vérifie la syntaxe et les deux-points. Regarde le mémo." : "Commande inconnue. Essaie avance(), gauche() ou droite().");
    if(courant.op==="si" || courant.op==="boucle"){ courant.corps=[]; niveaux.push(courant.corps); }
    bloc.push(courant);
  });
  function verifie(bloc, ligne, noms){
    if(!bloc.length) faute(ligne,ligne ? "Ajoute une commande décalée sous cette ligne." : "Écris une première commande.");
    for(const c of bloc){
      if(c.op==="avance" && isNaN(c.n) && !noms.includes(c.n)) faute(c.ligne,"Cette variable doit venir d’une boucle.");
      if(c.corps) verifie(c.corps,c.ligne,c.nom ? noms.concat(c.nom) : noms);
      if(c.sinon) verifie(c.sinon,c.ligne,noms);
    }
  }
  verifie(racine,0,[]);
  return racine;
}
function calcul(m, code){
  const arbre=analyse(code), s=etatInitial(m), images=[], vars={};
  let cout=0;
  function voisin(){
    const [dx,dy]=directions[s.d], x=s.x+dx, y=s.y+dy;
    return x<0 || x>=7 || y<0 || y>=6 || m.plan[y][x]==="#" ? null : {x,y};
  }
  function execute(bloc){
    for(const c of bloc){
      if(++cout>512 || images.length>=128) faute(c.ligne,"Trop d’actions. Raccourcis tes boucles.");
      if(c.op==="si"){ if(!execute(voisin()?c.corps:(c.sinon||[]))) return false; continue; }
      if(c.op==="boucle"){
        for(let i=c.min;i<c.max;i++){ vars[c.nom]=i; if(!execute(c.corps)) return false; }
        continue;
      }
      const n=c.op==="avance" ? Number(vars[c.n] ?? c.n) : 1;
      if(n>32) faute(c.ligne,"Choisis une distance de 32 cases maximum.");
      for(let a=0;a<n;a++){
        if(images.length>=128) faute(c.ligne,"Limite ton programme à 128 mouvements.");
        let erreur="";
        if(c.op==="avance"){
          const v=voisin();
          if(!v) erreur="Passage bloqué. Tourne ou change la distance.";
          else {
            Object.assign(s,v);
            const place=s.y*7+s.x;
            s.trace.push(place);
            if(m.plan[s.y][s.x]==="*" && !s.prises.includes(place)) s.prises.push(place);
          }
        } else s.d=(s.d+(c.op==="droite"?1:3))%4;
        images.push({...s,trace:s.trace.slice(),prises:s.prises.slice(),ligne:c.ligne,erreur});
        if(erreur) return false;
      }
    }
    return true;
  }
  execute(arbre);
  const fini=m.plan[s.y][s.x]==="G" && s.prises.length===m.plan.join("").split("*").length-1;
  return {images,fini};
}
if(typeof module!=="undefined" && module.exports){ module.exports={missions,calcul}; return; }

const style=`
:host{all:initial;color-scheme:dark}
*{box-sizing:border-box}
dialog{--menthe:#6af0ce;--pale:#b5c9db;color:#edf6ff;background:#0c1629;overflow:auto;width:min(1110px,97vw);max-width:98vw;max-height:96dvh;padding:0;border:1px solid #37516b;border-radius:21px;box-shadow:0 25px 90px #02071166;font:16px/1.45 system-ui,sans-serif}
dialog::backdrop{background:#071328d9}
header,nav,.bar,.etat,footer,.actions{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
header,.bar,.etat,footer{justify-content:space-between}
header{padding:17px 24px;border-bottom:1px solid #293d55;background:linear-gradient(112deg,#112344,#132135)}
.logo{display:flex;align-items:center;gap:12px;font-size:23px;font-weight:800;letter-spacing:.1em}
.logo span{font:600 12px system-ui;letter-spacing:.1em;color:var(--menthe)}
button{background:#1c2e47;color:#e9f4ff;font:650 15px/1.3 system-ui;padding:10px 13px;border:1px solid #38526e;border-radius:10px;cursor:pointer}
button:disabled{cursor:default;opacity:.5}
button:not(:disabled):hover,button[aria-pressed=true]{border-color:var(--menthe);color:var(--menthe);background:#143f49}
button.primary,button.primary:not(:disabled):hover{background:var(--menthe);color:#052e34;border-color:transparent}
:focus-visible{outline:3px solid #ffcd73;outline-offset:3px}
nav{padding:14px 24px 0;gap:7px}nav button{padding:8px 13px;font-size:14px}
h1{font-size:clamp(21px,2vw,26px);margin:0 0 4px}
p{margin:0}small,#compte{color:var(--pale);font-size:14px}
.mission{padding:13px 24px 17px}
.mission p{color:#c3d8e7}
main{display:grid;grid-template-columns:1fr 1.06fr;gap:19px;padding:0 24px 14px}
section{min-width:0}
.editeur,.carte{border:1px solid #304660;border-radius:15px;overflow:hidden;background:#081222}
.bar,.etat{padding:11px 15px;background:#15263e;font-weight:650;font-size:14px}
.bar b{color:#96caff;font:600 14px ui-monospace,monospace}
.bar span{color:var(--menthe)}
textarea{width:100%;display:block;background:#081222;color:#e4f4ff;border:0;padding:17px 17px;font:16px/1.68 ui-monospace,Consolas,monospace;tab-size:4;resize:vertical;min-height:165px;height:clamp(196px,32vh,338px);white-space:pre;caret-color:#7cf4d4}
textarea:focus-visible{outline-offset:-3px}
.actions{padding:12px;border-top:1px solid #263a51;gap:7px}
.actions button{flex:1 0 auto}
#plan{width:100%;display:block;max-height:clamp(270px,42vh,426px);background:radial-gradient(ellipse at center,#152d49,#0a172b)}
details{margin-top:11px;color:#c5dbee;font-size:15px}
summary{cursor:pointer;color:#9ed3ff;font-weight:650}
code{color:var(--menthe);font-size:15px}
details p{padding-top:6px}
#retour{padding:12px 15px;min-height:64px;color:#c1d9ec;font-size:15px}
#retour[data-ton=ok]{color:var(--menthe)}#retour[data-ton=erreur]{color:#ffc184}
footer{padding:0 24px 18px}#piste{color:#ffd690;flex:1;min-width:170px}
[hidden]{display:none!important}
@media(max-width:735px){main{grid-template-columns:1fr;gap:10px}header,nav,.mission,main,footer{padding-left:13px;padding-right:13px}.logo span{display:none}#plan{max-height:29vh}textarea{height:165px}header{padding-block:10px}nav{gap:4px}nav button{padding:6px 9px}}
`;
const gabarit=`
<dialog aria-labelledby="titre">
<header><div class="logo"><svg width="42" height="42" viewBox="0 0 44 44" aria-hidden="true"><circle cx="22" cy="22" r="13" fill="#7d8cff"/><ellipse cx="22" cy="22" rx="22" ry="8" fill="none" stroke="#78f1d8" stroke-width="3" transform="rotate(-32 22 22)"/><circle cx="36" cy="6" r="3" fill="#ffd58a"/></svg>ORBITE<span>ATELIER CODE</span></div><div class="actionsH"><small id="compte"></small> &nbsp; <button id="ferme">Retour au cours</button></div></header>
<nav aria-label="Missions"></nav>
<div class="mission"><h1 id="titre"></h1><p id="but"></p></div>
<main>
<section><div class="editeur">
<div class="bar"><b>robot.py</b><small>Python guidé</small></div>
<textarea id="code" aria-label="Ton programme" maxlength="3000" spellcheck="false" autocorrect="off" autocapitalize="off" wrap="off"></textarea>
<div class="actions"><button id="lance" class="primary">▶ Exécuter</button><button id="pas">Pas à pas</button><button id="debut">↺ Départ</button></div></div>
<details><summary>Mémo des commandes</summary>
<p><code>avance(2)</code> avance de deux cases. <code>avance()</code> fait un pas.</p>
<p><code>gauche()</code> et <code>droite()</code> tournent sur place d’un quart de tour.</p>
<p><code>for i in range(3):</code> répète trois fois le bloc décalé de quatre espaces. Avec <code>range(1, 4)</code>, i vaut 1, 2 puis 3. Essaie <code>avance(i)</code>.</p>
<p><code>if libre():</code> teste la case devant le robot. Le bloc sous <code>else:</code> s’exécute si le passage est bloqué.</p>
<p>Ce petit interpréteur comprend ces commandes et les commentaires après #. Il fonctionne dans ta fiche. Ctrl + Entrée exécute le programme.</p></details>
</section>
<section><div class="carte"><div class="bar"><span id="score"></span><small id="cap"></small></div>
<svg id="plan" viewBox="0 0 428 368" role="img"></svg>
<div id="retour" role="status" aria-live="polite"></div></div></section>
</main>
<footer><button id="indice">Un indice</button><p id="piste"></p><button id="suivant" class="primary" hidden>Mission suivante →</button></footer>
</dialog>`;
function dessine(zone, m, s){
  const px=i=>34+60*(i%7), py=i=>34+60*Math.floor(i/7);
  const notes=[];
  let svg='';
  m.plan.join("").split("").forEach((c,i)=>{
    const x=px(i),y=py(i), cristal=c==="*"&&!s.prises.includes(i);
    svg+=`<g transform="translate(${x} ${y})"><rect x="-27" y="-27" width="54" height="54" rx="11" fill="${c==="#"?"#1a2132":"#18344e"}" stroke="#2b4963"/><circle r="2" fill="#476381"/>`;
    if(c==="#") svg+='<path d="M-23 3 -14 -17 2 -21 19 -11 22 8 7 20 -13 16Z" fill="#596782"/><path d="M-23 3 -14 -17 2 -21 19 -11 -4 -5 -13 16Z" fill="#8795ab"/><path d="M-4 -5 19 -11 22 8 7 20Z" fill="#455470"/>';
    if(cristal) svg+='<path d="M0 -18 13 0 0 18 -13 0Z" fill="#ffc65b"/><path d="M0 -18 0 0 -13 0Z" fill="#fff5c8"/><path d="M0 0 13 0 0 18Z" fill="#ef882e"/>';
    if(c==="G") svg+='<circle r="22" fill="#084049" stroke="#5ff6c8" stroke-width="2"/><circle r="15" fill="none" stroke="#5ff6c8" stroke-width="3" stroke-dasharray="5 4"/><circle r="7" fill="#80ffe1"/>';
    if(cristal||c==="#"||c==="G") notes.push((cristal?"Cristal":c==="G"?"Balise":"Rocher")+" "+(i%7+1)+","+(1+Math.floor(i/7)));
    svg+='</g>';
  });
  const points=s.trace.map(i=>px(i)+","+py(i)).join(" ");
  zone.innerHTML=svg+`<polyline fill="none" stroke="#67e1cb" opacity=".75" stroke-width="5" stroke-linejoin="round" stroke-linecap="round" points="${points}"/>
    <g transform="translate(${px(s.x)} ${py(7*s.y)}) rotate(${s.d*90})">
    <rect x="-16" y="-19" width="29" height="38" rx="7" fill="#8991ff"/><rect x="-19" y="-14" width="35" height="28" rx="9" fill="#e8efff"/>
    <rect x="-6" y="-11" width="17" height="22" rx="6" fill="#0b2444"/><circle cx="3" cy="5" r="3" fill="#65fadc"/><circle cx="3" cy="-5" r="3" fill="#65fadc"/>
    <path d="M19 -7 27 0 19 7Z" fill="#b4fff1"/><rect x="-15" y="-5" width="4" height="10" rx="2" fill="#6276c8"/></g>`;
  zone.setAttribute("aria-label","Colonnes et lignes depuis le coin haut gauche. Robot "+(s.x+1)+","+(s.y+1)+". "+notes.join(". "));
}

let support=null, fermer=()=>{}, choix=0;
const brouillons=missions.map(m=>m.code), reussies=new Set();
function ouvrir(fin){
  if(support || fin<=Date.now()) return;
  support=document.createElement("div");
  const racine=support.attachShadow({mode:"open"});
  racine.innerHTML="<style>"+style+"</style>"+gabarit;
  document.body.append(support);
  const $=nom=>racine.querySelector("#"+nom), d=racine.querySelector("dialog"), nav=racine.querySelector("nav"), ed=$("code");
  let film=null,index=0,auto=0,termine=false;
  function dit(texte,ton=""){ $("retour").textContent=texte; $("retour").dataset.ton=ton; }
  function pause(){
    clearTimeout(auto); auto=0; $("lance").textContent="▶ Exécuter"; $("pas").disabled=false;
  }
  function marque(){
    [...nav.children].forEach((b,i)=>{
      b.textContent=(i===missions.length-1?"Studio libre":String(i+1).padStart(2,"0"))+(reussies.has(i)?" ✓":"");
      b.setAttribute("aria-pressed",String(i===choix));
    });
  }
  function montre(s){
    const m=missions[choix], nb=m.plan.join("").split("*").length-1;
    dessine($("plan"),m,s);
    $("score").textContent=nb ? "◆  "+s.prises.length+" / "+nb+" cristaux" : (s.trace.length-1)+" pas";
    $("cap").textContent="Cap "+["→ droite","↓ bas","← gauche","↑ haut"][s.d];
  }
  function debut(){
    pause(); film=null; index=0; termine=false; $("suivant").hidden=true;
    montre(etatInitial(missions[choix]));
    dit("Prêt. Lance ton programme ou avance pas à pas.");
  }
  function changer(i){
    choix=i; const m=missions[i]; ed.value=brouillons[i];
    $("titre").textContent=m.nom; $("but").textContent=m.but;
    $("piste").textContent=""; marque(); debut();
  }
  function ligne(n){
    const lignes=ed.value.split("\n"), a=lignes.slice(0,n-1).reduce((v,t)=>v+t.length+1,0);
    ed.setSelectionRange(a,a+(lignes[n-1]||"").length);
    ed.scrollTop=Math.max(0,(n-4)*27);
  }
  function avance(){
    const m=missions[choix];
    if(termine) debut();
    if(!film){
      try { film=calcul(m,ed.value); }
      catch(e){ pause(); if(e.ligne) ligne(e.ligne); dit((e.ligne?"Ligne "+e.ligne+" · ":"")+e.message,"erreur"); return false; }
    }
    const s=film.images[index++] || etatInitial(m);
    if(s.ligne) ligne(s.ligne);
    montre(s);
    if(index<film.images.length){ dit("Ligne "+s.ligne+" · Action "+index+" sur "+film.images.length); return true; }
    termine=true; pause();
    if(s.erreur) dit("Ligne "+s.ligne+" · "+s.erreur,"erreur");
    else if(film.fini){
      reussies.add(choix); marque(); $("suivant").hidden=false;
      dit("Mission réussie ! Explique ton trajet à un camarade.","ok");
    } else if(!m.plan.join("").includes("G")) dit("Tracé terminé. Change un nombre et prédis le résultat.","ok");
    else dit(m.plan[s.y][s.x]==="G"?"Tu as atteint la balise. Il te manque un cristal.":"Programme terminé. Rejoins la balise verte pour valider.","erreur");
    return false;
  }
  function joue(){
    if(auto){ pause(); return; }
    function tour(){
      if(!avance()) return;
      $("lance").textContent="Ⅱ Pause"; $("pas").disabled=true;
      auto=setTimeout(tour,330);
    }
    tour();
  }
  missions.forEach((m,i)=>{
    const b=document.createElement("button"); b.title=m.nom;
    b.setAttribute("aria-label",(i+1)+" · "+m.nom); b.onclick=()=>changer(i); nav.append(b);
  });
  $("lance").onclick=joue; $("pas").onclick=avance; $("debut").onclick=debut;
  $("indice").onclick=()=>{ $("piste").textContent=missions[choix].piste; };
  $("suivant").onclick=()=>changer(choix+1);
  ed.oninput=()=>{ brouillons[choix]=ed.value; debut(); };
  ed.onkeydown=e=>{
    if(e.key==="Enter" && (e.ctrlKey||e.metaKey)){ e.preventDefault(); joue(); }
    else if(e.key==="Enter"){
      const avant=ed.value.slice(0,ed.selectionStart).split("\n").pop();
      e.preventDefault();
      ed.setRangeText("\n"+avant.match(/^ */)[0]+(/:\s*$/.test(avant)?"    ":""),ed.selectionStart,ed.selectionEnd,"end");
      ed.oninput();
    }
  };
  // Les touches de l'éditeur ne doivent pas piloter la fiche en dessous.
  d.addEventListener("keydown",e=>e.stopPropagation());
  const tic=setInterval(()=>{ if(Date.now()>=fin) fermer(); },1000);
  fermer=()=>{pause(); clearInterval(tic); d.close(); support.remove(); support=null; fermer=()=>{};};
  d.oncancel=e=>{e.preventDefault();fermer();}; $("ferme").onclick=fermer;
  $("compte").textContent=Number.isFinite(fin)?"Jusqu’à "+new Date(fin).toLocaleTimeString("fr-BE",{hour:"2-digit",minute:"2-digit"}):"Démo professeur";
  changer(choix); d.showModal();
}
window.Orbite={ouvrir,fermer:()=>fermer()};
})();
