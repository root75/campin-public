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
// Un brouillon par jeu, en mémoire dans la fiche. Seul un fichier choisi par
// l'élève ou le professeur permet de reprendre sur un autre poste.
const modeles=[
  {type:"course",nom:"Circuit néon",limite:18,
    plan:["...##..","S..#..G","##.#.#.","...#.#.","#....#.","..##..."],
    code:"avance(2)\ndroite()\navance(3)\ngauche()\navance(2)\ngauche()\navance(3)\ndroite()\navance(2)"},
  {type:"labyrinthe",nom:"Le dédale",limite:0,
    plan:["...#..G",".#...#.","##.###.","...#...",".###.#.","S....#."],
    code:"avance(4)\ngauche()\navance(2)\ndroite()\navance(2)\ngauche()\navance(3)"},
  {type:"chasse",nom:"Trésor lunaire",limite:14,
    plan:[".#...#.","...*..G","..*.#..",".#...#.","..*..#.","S...#.."],
    code:"avance(2)\ngauche()\navance(4)\ndroite()\navance(4)"}
];
const jeux=modeles.map(m=>({...m,plan:m.plan.slice()}));
const modifie=new Set();
const cristaux=p=>p.plan.join("").split("*").length-1;
function lireProjet(texte){
  const p=JSON.parse(texte);
  if(p?.version!==1 || !modeles.some(m=>m.type===p.type) ||
     typeof p.nom!=="string" || p.nom.length>36 || /[\x00-\x1f\u202a-\u202e\u2066-\u2069]/.test(p.nom) ||
     typeof p.code!=="string" || p.code.length>3000 ||
     !Array.isArray(p.plan) || p.plan.length!==6 ||
     !p.plan.every(r=>typeof r==="string" && r.length===7 && /^[.#*SG]+$/.test(r)) ||
     !Number.isInteger(p.limite) || (p.type==="labyrinthe" ? p.limite!==0 : p.limite<1 || p.limite>128))
    faute(0,"Format de projet inconnu.");
  const sol=p.plan.join("");
  if(["S","G"].some(c=>sol.split(c).length!==2) || cristaux(p)>(p.type==="chasse"?6:0))
    faute(0,"Carte incorrecte.");
  return {type:p.type,nom:p.nom,code:p.code,plan:p.plan,limite:p.limite};
}
// Plus court chemin en nombre d'actions, rotations comprises. Au plus
// 42 cases × 4 orientations × 64 combinaisons de cristaux.
function trajet(p){
  const sol=p.plan.join(""), bits={};
  let tous=0;
  [...sol].forEach((c,i)=>{ if(c==="*"){ bits[i]=tous+1; tous|=bits[i]; } });
  if(p.type==="chasse" && !tous) faute(0,"Place au moins un cristal sur la carte.");
  const file=[],vus=new Set();
  function ajoute(i,d,pris,parent){
    const cle=(i*4+d)*64+pris;
    if(!vus.has(cle)){ vus.add(cle); file.push({i,d,pris,parent}); }
  }
  ajoute(sol.indexOf("S"),0,0,null);
  for(const s of file){
    if(sol[s.i]==="G" && s.pris===tous){
      const chemin=[];
      for(let a=s;a;a=a.parent) chemin.push(a.i);
      if(chemin.length>129) faute(0,"Trajet trop long. Rapproche les éléments.");
      if(p.limite && chemin.length-1>p.limite)
        faute(0,"Il faut au moins "+(chemin.length-1)+" actions. Augmente la limite ou ouvre un raccourci.");
      return chemin.reverse();
    }
    const [dx,dy]=directions[s.d], cible=s.i+dx+7*dy;
    if(s.i%7+dx>=0 && s.i%7+dx<7 && sol[cible] && sol[cible]!=="#")
      ajoute(cible,s.d,s.pris|(bits[cible]||0),s);
    for(const n of [1,3]) ajoute(s.i,(s.d+n)%4,s.pris,s);
  }
  faute(0,"Passage impossible. Relie le départ, les cristaux éventuels et la balise verte.");
}
function commandes(cap,vers){
  return ["","droite()\n","droite()\ndroite()\n","gauche()\n"][(vers-cap+4)%4]+"avance()";
}
function bilan(p,s,n){
  if(s.erreur) return "Ligne "+s.ligne+" · "+s.erreur;
  if(p.limite && n>p.limite) return p.type==="course"?"Le drone est arrivé avant toi. Raccourcis le trajet.":"Plus d’énergie ! Cherche un raccourci.";
  if(p.plan[s.y][s.x]!=="G") return "Rejoins la balise verte.";
  if(s.prises.length<cristaux(p)) return "Il manque au moins un cristal.";
  return "";
}

if(typeof module!=="undefined" && module.exports){ module.exports={missions,calcul,modeles,lireProjet,trajet,commandes,bilan}; return; }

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
#question{width:min(90vw,440px);padding:20px}
#demande{margin-bottom:15px}
#bascule{color:#ffdc94;border-color:#986b38;background:#3a2c23}
#scene{padding:14px 22px 16px}
#scene main{padding:0;grid-template-columns:1.04fr 1fr}
#scene button,#scene input,#scene select{font-size:14px;padding:8px 10px}
#scene input,#scene select{background:#09182c;border:1px solid #486686;border-radius:8px;color:white;font-family:inherit;font-weight:600;min-width:0}
#scene .rangee{display:flex;align-items:center;gap:7px;flex-wrap:wrap}
#scene .ligne{justify-content:space-between}
#scene .haut{margin-bottom:12px}
#types button{font-size:16px;padding:9px 16px}
#scene h1{overflow-wrap:anywhere}
#regle{font-size:15px;color:#d3e3f5;margin:9px 0 12px}
#nom{width:100%}
#scene label{font-size:14px;color:var(--pale);font-weight:600}
#proprietes label:first-child{flex:1;min-width:120px}
#proprietes input{display:block;margin-top:4px}
#source{min-height:132px;height:clamp(146px,23vh,235px);padding:10px 15px;line-height:1.44}
#scene .actions{padding:9px}
#scene .bar{padding:8px 13px}
#scene .aide{margin-top:12px;border-left:3px solid #868dff;background:#192645;padding:10px 12px;border-radius:3px 10px 10px 3px;flex-wrap:nowrap}
#niveau{flex:0 0 75px}
#conseil,#message,#scene details{font-size:14px}
#plateforme{position:relative;width:min(100%,49vh);margin:auto}
#terrain{width:100%;display:block}
#cases{display:grid;grid-template-columns:repeat(7,1fr);grid-template-rows:repeat(6,1fr);position:absolute;inset:1.09% .935%}
#cases button{padding:0;background:transparent;border:2px solid transparent;cursor:crosshair}
#cases button:hover,#cases button:focus-visible{border-color:#fff6ba;background:#ffda881f;outline-offset:-3px}
#outils{justify-content:center;padding:9px 6px}
#outils button{padding:6px 9px}
#message{padding:9px 14px;color:#ffd391;min-height:56px}
#message[data-ok=true]{color:var(--menthe)}
#scene .bas{border-top:1px solid #304660;margin-top:13px;padding-top:12px}
#scene .bas small{flex:1;min-width:190px}
#fichier{color:#ffda88}
#scene.projection main{display:flex;flex-direction:column;align-items:center;gap:0}
#scene.projection .edition{display:none}
#scene.projection .carte{width:min(100%,750px);text-align:center}
#scene.projection #plateforme{width:min(100%,64vh)}
#scene.projection #message{font-size:18px;min-height:40px}
#scene.projection #regle{margin-top:0}
#scene.projection .haut{justify-content:center}
#pilote{justify-content:center;padding-bottom:8px}
#pilote button{font-size:18px;padding:6px 15px}
#compte.urgent{color:#ffdc94;font-weight:bold}
@media(max-width:790px){
#scene{padding:12px}#scene main{grid-template-columns:minmax(0,1fr);gap:10px}
#scene .aide{align-items:flex-start}#types button{font-size:14px;padding:7px}#scene .ligne{gap:10px}
#scene.projection #plateforme{width:min(100%,50vh)}
}
`;
const gabarit=`
<dialog aria-labelledby="titre">
<header><div class="logo"><svg width="42" height="42" viewBox="0 0 44 44" aria-hidden="true"><circle cx="22" cy="22" r="13" fill="#7d8cff"/><ellipse cx="22" cy="22" rx="22" ry="8" fill="none" stroke="#78f1d8" stroke-width="3" transform="rotate(-32 22 22)"/><circle cx="36" cy="6" r="3" fill="#ffd58a"/></svg>ORBITE<span>ATELIER CODE</span></div><button id="bascule">★ Mes projets</button><div class="actionsH"><small id="compte"></small> &nbsp; <button id="ferme">Retour au cours</button></div></header>
<div id="classique"><nav aria-label="Missions"></nav>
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
</div>
<div id="scene" hidden>
  <div class="rangee ligne haut">
    <div id="types" class="rangee edition" role="group" aria-label="Type de projet">
      <button>⚑ Course</button><button>▦ Labyrinthe</button><button>◆ Chasse aux cristaux</button>
    </div>
    <h1 id="affiche" hidden></h1>
    <div class="rangee"><button id="jouer" class="primary">Jouer aux flèches</button><button id="lecture">▶ Tester le code</button><button id="presenter">Présenter</button></div>
  </div>
  <main>
    <section>
      <div class="rangee edition" id="proprietes">
        <label>Titre du jeu · sans nom d’élève<input id="nom" maxlength="36" autocomplete="off" placeholder="Mon aventure"></label>
        <label id="budget">Actions max.<input id="limite" type="number" min="1" max="128"></label>
      </div>
      <p id="regle"></p>
      <div class="edition">
        <div class="editeur"><div class="bar"><b>mon_jeu.py</b><small>Python guidé</small></div>
          <textarea id="source" aria-label="Programme de mon jeu" spellcheck="false" maxlength="3000" autocapitalize="off" wrap="off"></textarea>
          <div class="actions"><button id="garder" hidden>Voir mon trajet en code</button>
          <small>Modifie le programme ou joue aux flèches pour écrire le tien.</small></div>
        </div>
        <div class="rangee aide">
          <select id="niveau" aria-label="Défi par année"><option>1re</option><option>2e</option><option>3e</option></select><p id="conseil"></p>
        </div>
        <details><summary>Exemples de code et idée de présentation</summary>
          <p><code>avance(3)</code> fait trois pas. <code>droite()</code> et <code>gauche()</code> tournent sur place.</p>
          <p>Répète trois fois le même test, avec quatre espaces par niveau.</p>
          <pre><code>for i in range(3):
    if libre():
        avance()
    else:
        droite()</code></pre>
          <p>En une minute, explique ta règle, invite un camarade à jouer et montre une ligne de code que tu as améliorée.</p>
        </details>
      </div>
    </section>
    <section class="carte">
      <div class="bar"><span id="points"></span><small>◎ Balise verte</small></div>
      <div class="rangee edition" id="outils" role="group" aria-label="Outils de la carte">
        <button value="#">Mur</button><button value=".">Sol</button><button value="S">Départ</button><button value="G">Arrivée</button><button value="*" id="gemme">◆ Cristal</button>
      </div>
      <div id="plateforme"><svg id="terrain" viewBox="0 0 428 368" role="img"></svg><div id="cases"></div></div>
      <div id="message" role="status"></div>
      <div id="pilote" class="rangee" hidden><button value="2" aria-label="Vers la gauche">←</button><button value="3" aria-label="Vers le haut">↑</button><button value="1" aria-label="Vers le bas">↓</button><button value="0" aria-label="Vers la droite">→</button></div>
    </section>
  </main>
  <div class="rangee bas edition">
    <button id="sauver">↓ Enregistrer</button><button id="reprendre">Reprendre un fichier</button>
    <input id="ouvrirFichier" type="file" accept=".json,application/json" hidden>
    <small>Enregistre ton jeu avant de quitter la fiche. Le fichier reste sur ce PC. <span id="fichier" role="status"></span></small>
  </div>
</div>

<dialog id="question" aria-labelledby="demande"><p id="demande"></p>
<button id="non">Annuler</button> <button id="oui" class="primary">Remplacer</button></dialog>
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


function projets($,dialog,pause,fin){
  let index=0,p=jeux[0],outil="#",timer=0,modeScene=false,manuel=false,essai="",chemin=[],lecture=0;
  const ed=$("source"), grille=$("cases"), scene=$("scene"), msg=$("message");
  const noms={"#":"Mur",".":"Sol","S":"Départ","G":"Arrivée","*":"Cristal"};
  const modele=()=>modeles[index];
  const nom=()=>p.nom.trim()||modele().nom;
  const informe=(texte,ok=false)=>{msg.textContent=texte;msg.dataset.ok=String(ok);};
  function arret(){
    clearTimeout(timer); timer=0; manuel=false;
    $("pilote").hidden=true; $("garder").hidden=true; $("lecture").textContent="▶ Tester le code";
    grille.hidden=modeScene;
  }
  function trace(s,n){
    const zone=$("terrain");
    dessine(zone,p,s);
    $("points").textContent=(p.type==="chasse"?"◆ "+s.prises.length+"/"+cristaux(p)+"  ·  ":"")+n+(p.limite?" / "+p.limite:"")+" actions";
    if(p.type==="course" && (chemin.length || n===0)){
      const i=!n?s.y*7+s.x:chemin[Math.min(chemin.length-1,Math.floor(n*(chemin.length-1)/p.limite))];
      zone.insertAdjacentHTML("beforeend",`<g transform="translate(${49+i%7*60} ${18+Math.floor(i/7)*60})"><circle r="11" fill="#ff9540" stroke="#ffe4ad" stroke-width="2"/><path d="M-6 0H6M0 -6V6" stroke="#642500" stroke-width="3"/></g>`);
    }
  }
  function initial(){
    arret(); chemin=[]; trace(etatInitial(p),0);
    [...grille.children].forEach((b,i)=>b.setAttribute("aria-label",noms[p.plan.join("")[i]]+" · colonne "+(1+i%7)+", ligne "+(1+Math.floor(i/7))));
    informe(modeScene?"Présente ta règle. Quel piège as-tu imaginé ?":"Choisis un outil et clique sur une case pour modifier la carte.");
  }
  function change(){ modifie.add(index); initial(); }
  function peins(i){
    const sol=[...p.plan.join("")];
    if(sol[i]===outil) return;
    if("SG".includes(sol[i])) return informe("Pour déplacer le départ ou l’arrivée, place-le sur une autre case.");
    if(outil==="*" && cristaux(p)>=6) return informe("Six cristaux maximum. Retire-en un avec Sol.");
    if("SG".includes(outil)) sol[sol.indexOf(outil)]=".";
    sol[i]=outil; p.plan=sol.join("").match(/.{7}/g); change();
  }
  for(let i=0;i<42;i++){
    const b=document.createElement("button"); b.onclick=()=>peins(i); grille.append(b);
  }
  const pinceaux=[...$("outils").children];
  for(const b of pinceaux) b.onclick=()=>{
    outil=b.value;
    pinceaux.forEach(a=>a.setAttribute("aria-pressed",String(a===b)));
    initial();
  };
  const onglets=[...$("types").children];
  function ouvre(i){
    index=i; p=jeux[i]; lecture++;
    onglets.forEach((b,j)=>b.setAttribute("aria-pressed",String(i===j)));
    $("nom").value=p.nom; $("limite").value=p.limite; $("budget").hidden=!p.limite;
    $("gemme").hidden=p.type!=="chasse";
    ed.value=p.code; $("fichier").textContent="";
    $("regle").textContent=[
      "Bats le drone orange ou arrive à égalité. Chaque pas et chaque quart de tour coûtent une action.",
      "Invente des impasses. Un camarade devra trouver la sortie verte sans voir ton code.",
      "Place de 1 à 6 cristaux. Ramasse-les tous et rejoins la balise. Un pas ou un quart de tour coûte une action."
    ][i];
    pinceaux[0].click();
  }
  onglets.forEach((b,i)=>b.onclick=()=>ouvre(i));
  ed.oninput=()=>{p.code=ed.value;change();};
  $("nom").oninput=()=>{p.nom=$("nom").value;modifie.add(index);};
  $("limite").onchange=()=>{
    p.limite=Math.min(128,Math.max(1,Math.round(Number($("limite").value)||p.limite)));
    $("limite").value=p.limite; change();
  };
  function resultat(s,n){
    arret(); const texte=bilan(p,s,n);
    informe(texte||["Course gagnée !","Sortie trouvée !","Trésor récupéré !"][index]+" En "+n+" actions.",!texte);
  }
  function demarre(aLaMain){
    initial();
    try{
      chemin=trajet(p); trace(etatInitial(p),0); grille.hidden=true;
      if(aLaMain){
        manuel=true; essai=""; $("pilote").hidden=false;
        informe("Utilise les flèches du clavier ou les boutons. Le robot tourne automatiquement.");
        $("pilote").firstElementChild.focus({preventScroll:true}); return;
      }
      const {images}=calcul(p,p.code);
      let n=0;
      function suite(){
        if(n>=images.length || (p.limite && n>p.limite)){
          resultat(images[n-1]||etatInitial(p),n); return;
        }
        const s=images[n++]; trace(s,n);
        if(!modeScene) informe("Ligne "+s.ligne+" · Action "+n);
        if(n===images.length || (p.limite && n>p.limite)) resultat(s,n);
        else timer=setTimeout(suite,300);
      }
      $("lecture").textContent="■ Stop"; suite();
    }catch(e){ arret(); informe((e.ligne?"Ligne "+e.ligne+" · ":"")+e.message); }
  }
  $("lecture").onclick=()=>timer?initial():demarre(false);
  $("jouer").onclick=()=>demarre(true);
  function pilote(vers){
    if(!manuel) return;
    const dernier=essai?calcul(p,essai).images.at(-1):etatInitial(p);
    const code=(essai?essai+"\n":"")+commandes(dernier.d,vers);
    let images;
    try{ images=calcul(p,code).images; }
    catch(e){ arret(); informe(e.message); return; }
    const s=images.at(-1);
    if(s.erreur){ informe("Mur ou bord de carte. Essaie une autre direction."); return; }
    essai=code; trace(s,images.length);
    const texte=bilan(p,s,images.length);
    if(!texte || (p.limite && images.length>=p.limite)){
      resultat(s,images.length);
      if(texte) informe("Limite atteinte. Relance le jeu pour essayer un autre trajet.");
    }else informe(texte);
    $("garder").hidden=modeScene;
  }
  [...$("pilote").children].forEach(b=>b.onclick=()=>pilote(Number(b.value)));
  dialog.addEventListener("keydown",e=>{
    const vers=["ArrowRight","ArrowDown","ArrowLeft","ArrowUp"].indexOf(e.key);
    if(!manuel || vers<0 || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
    e.preventDefault(); if(!e.repeat) pilote(vers);
  });
  // Confirmation dans la fiche, y compris si les boîtes système sont désactivées.
  const question=$("question");
  function confirme(texte){
    return new Promise(resolve=>{
      $("demande").textContent=texte;
      question.onclose=()=>resolve(question.returnValue==="oui" && dialog.open && Date.now()<fin);
      question.oncancel=e=>{e.preventDefault();e.stopPropagation();question.close("non");};
      $("oui").onclick=()=>question.close("oui");
      $("non").onclick=()=>question.close("non");
      question.showModal();
    });
  }
  $("garder").onclick=async ()=>{
    if(p.code.trim() && !await confirme("Remplacer le programme par les commandes de ce trajet ?")) return;
    ed.value=essai; ed.oninput(); informe("Ton trajet est en code. Regroupe plusieurs pas avec avance(3), puis teste.");
  };
  function presente(on){
    modeScene=on; scene.classList.toggle("projection",on);
    $("affiche").textContent=nom(); $("affiche").hidden=!on;
    $("presenter").textContent=on?"Retour à la création":"Présenter";
    $("bascule").hidden=on; initial();
  }
  $("presenter").onclick=()=>presente(!modeScene);
  $("bascule").onclick=()=>{
    const actif=scene.hidden;
    pause(); scene.hidden=!actif; $("classique").hidden=actif;
    $("bascule").textContent=actif?"← Missions":"★ Mes projets";
    dialog.setAttribute("aria-labelledby",actif?"regle":"titre");
    if(actif) ouvre(index); else arret();
  };
  $("sauver").onclick=()=>{
    const a=document.createElement("a");
    a.href=URL.createObjectURL(new Blob([JSON.stringify({version:1,...p})],{type:"application/json"}));
    a.download="orbite-"+p.type+".json"; a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href),30000);
    $("fichier").textContent="Vérifie le fichier dans tes téléchargements avant de quitter.";
  };
  $("reprendre").onclick=()=>$("ouvrirFichier").click();
  $("ouvrirFichier").onchange=async e=>{
    const f=e.target.files[0]; e.target.value=""; if(!f) return;
    const id=++lecture;
    try{
      if(f.size>32768) throw Error();
      const importe=lireProjet(await f.text());
      if(id!==lecture || !dialog.open || Date.now()>=fin || scene.hidden || modeScene) return;
      const i=modeles.findIndex(m=>m.type===importe.type);
      if(modifie.has(i) && !await confirme("Remplacer ton brouillon de "+modeles[i].nom+" par ce fichier ?")) return;
      jeux[i]=importe; modifie.add(i); ouvre(i); $("fichier").textContent="Projet ouvert. Teste-le quand tu veux.";
    }catch{ if(id===lecture) $("fichier").textContent="Choisis un fichier JSON enregistré avec Orbite (32 Ko maximum)."; }
  };
  const aides=[
    "Invente un détour. Joue avec les flèches puis clique sur « Voir mon trajet en code ». Modifie une distance.",
    "Repère un motif qui revient. Remplace-le par une boucle, puis fais tester la carte par un camarade.",
    "Avec if libre(), évite une collision. Déplace un mur, teste à nouveau et explique la différence."
  ];
  $("niveau").onchange=()=>{ $("conseil").textContent=aides[$("niveau").selectedIndex]; };
  $("niveau").onchange();
  return ()=>{ lecture++; if(question.open) question.close("non"); arret(); };
}

let support=null, fermer=()=>{}, choix=0;
const brouillons=missions.map(m=>m.code), reussies=new Set();
function ouvrir(fin,creer=false){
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
  const stopProjet=projets($,d,pause,fin);
  const tic=setInterval(()=>{
    if(Date.now()>=fin) fermer();
    else if(fin-Date.now()<=120000 && !$("scene").hidden){
      $("compte").className="urgent";
      $("compte").textContent="Enregistre ton projet · "+Math.ceil((fin-Date.now())/1000)+" s";
    }
  },1000);
  fermer=()=>{stopProjet();pause(); clearInterval(tic); d.close(); support.remove(); support=null; fermer=()=>{};};
  d.oncancel=e=>{e.preventDefault();fermer();}; $("ferme").onclick=fermer;
  $("compte").textContent=Number.isFinite(fin)?"Jusqu’à "+new Date(fin).toLocaleTimeString("fr-BE",{hour:"2-digit",minute:"2-digit"}):"Démo professeur";
  changer(choix); d.showModal(); if(creer) $("bascule").click();
}
window.Orbite={ouvrir,fermer:()=>fermer()};
})();
