/* Les ateliers de la récompense « Je m'occupe ». L'accès à ?vue=occupe est
   vérifié par Apps Script. Aucun compte supplémentaire, aucun résultat envoyé. */
(() => {
"use strict";
const hote=document.getElementById("petits-defis");
if(!hote || hote.shadowRoot || !globalThis.google?.script?.run) return;
const images=new URL("../portail/oeuvres/",document.currentScript.src);
const racine=hote.attachShadow({mode:"open"});
const el=id=>racine.getElementById(id);
racine.innerHTML=`
<style>
:host{display:block;margin:22px 0;color:var(--encre);font:17px/1.45 "Segoe UI",system-ui,sans-serif}
*{box-sizing:border-box}
[hidden]{display:none!important}
h2,h3,p{margin:0} h2{font-size:23px;letter-spacing:-.5px} h3{font-size:21px}
button{border-radius:10px;font:inherit;font-weight:600;padding:9px 13px;cursor:pointer;border:1px solid var(--doux);color:inherit;background:var(--carte)}
button:hover{box-shadow:inset 0 0 0 1px currentColor}
:focus-visible{outline:3px solid var(--titre);outline-offset:3px}
button.principal{background:var(--bandeau);color:white;border-color:transparent}
small{font-size:14px;color:var(--doux)}
.ligne{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
.entre{justify-content:space-between}
#choix{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin:13px 0}
#choix button{display:flex;flex-direction:column;align-items:flex-start;border:0;border-radius:15px;padding:15px;text-align:left;font-size:18px;line-height:1.2;color:#fff;gap:6px}
#choix button[aria-pressed="true"]{box-shadow:inset 0 0 0 3px #f5c35e}
#choix button span{font-size:14px;color:#f3f8ff;font-weight:450}
#choix button b{font-size:13px;letter-spacing:.07em;display:flex;justify-content:space-between;width:100%;align-items:center;color:#fff}
#choix svg{width:32px;height:32px;stroke:currentColor;stroke-width:1.9;fill:none;stroke-linecap:round;stroke-linejoin:round}
#choix button:nth-child(1){background:#174871}
#choix button:nth-child(2){background:#126355}
#choix button:nth-child(3){background:#623f89}
section{background:var(--carte);padding:18px;border-radius:16px;box-shadow:0 3px 16px #101c3711}
.activite{display:grid;grid-template-columns:1fr 1fr;gap:18px;margin-top:13px;align-items:start}
#tableau{width:100%;border:0;position:relative;overflow:hidden;padding:0;display:block;background:#0d2337;cursor:zoom-in}
#tableau span{background:#122639ed;border-radius:24px;color:#fff;position:absolute;right:6px;bottom:6px;font-size:13px;padding:4px 10px}
#peinture{width:100%;max-height:350px;object-fit:contain;display:block}
dialog{max-width:96vw;max-height:96dvh;padding:14px;border:0;border-radius:14px;background:var(--carte);color:var(--encre)}
dialog::backdrop{background:#061424eb}
dialog img{max-height:76dvh;max-width:88vw;display:block;margin:auto auto 10px}
.reponses{display:grid;gap:7px;margin:12px 0}
.reponses button{text-align:left;font-weight:500;font-size:16px}
.reponses button[aria-pressed=true]{outline:2px solid var(--titre);color:var(--titre);font-weight:700}
.retour{padding:11px 14px;background:var(--fromage-pale);border-radius:10px;font-size:16px;margin:10px 0}
.retour:empty{display:none}
.fin{font-weight:650;color:var(--titre)}
#courrier{background:var(--papier);padding:14px;border-radius:12px;margin:12px 0}
#courrier p{margin-top:5px}
#grille{display:grid;grid-template-columns:repeat(8,1fr);gap:2px;background:#233453;border:5px solid #233453;border-radius:10px;overflow:hidden}
#grille button{aspect-ratio:1;border:0;border-radius:3px;padding:0;background:#f4f4ed;color:#081738;font:600 13px monospace}
#grille button[aria-pressed=true]{background:#8146bd;color:#fff}
#grille button:focus-visible{outline-offset:-3px;outline:3px solid #faab2d}
pre,textarea{display:block;width:100%;font:600 19px/1.28 monospace;letter-spacing:.22em;background:var(--papier);color:var(--titre);padding:10px 14px;border-radius:9px;border:1px solid var(--doux);margin:8px 0}
textarea{resize:vertical}
#atelier2 .ligne{margin-top:10px}
#proposition{margin:16px 0 10px;padding:12px 14px;border:1px solid var(--doux);border-radius:12px}
#proposition summary{font-weight:650;color:var(--titre);cursor:pointer}
#proposition label{display:block;margin-top:10px;font-weight:600}
#proposition input{display:block;width:100%;margin:4px 0;padding:9px 12px;border:1px solid var(--doux);border-radius:8px;font:inherit;color:var(--encre);background:var(--papier)}
#proposition p{margin-top:8px}
#proposition button{margin-top:12px;max-width:100%}
#stop{margin-top:12px}
@media(max-width:600px){
 #choix{gap:6px}#choix button{font-size:14px;padding:12px 8px}
 #choix button span{display:none}#choix button b{font-size:11px}#choix svg{width:20px;height:20px}
 .activite{grid-template-columns:minmax(0,1fr);gap:10px}
 section{padding:13px}#peinture{max-height:245px}#grille{max-width:350px;margin:auto}
}
</style>
<div class="ligne entre"><h2>Combien de temps as-tu ?</h2><small>Choisis un défi à faire ici.</small></div>
<div id="choix" role="group" aria-label="Choisis un défi">
 <button aria-controls="atelier0"><b>2 MIN <svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="13" cy="13" r="9"/><path d="M20 20L29 29 M9 13q0 -4 4 -4"/></svg></b>Œil de lynx<span>Observe un tableau</span></button>
 <button aria-controls="atelier1"><b>5 MIN <svg viewBox="0 0 32 32" aria-hidden="true"><rect x="2" y="6" width="28" height="20" rx="4"/><path d="M3 8L16 18L29 8"/></svg></b>Message reçu<span>Répare un courriel</span></button>
 <button aria-controls="atelier2"><b>10 MIN <svg viewBox="0 0 32 32" aria-hidden="true"><path d="M4 4H28V28H4ZM12 4V28M20 4V28M4 12H28M4 20H28"/><path fill="currentColor" d="M12 12H20V20H12ZM20 4H28V12H20ZM4 20H12V28H4Z"/></svg></b>Pixel mystère<span>Code ton dessin</span></button>
</div>
<section id="atelier0" hidden>
 <div class="ligne entre"><h3>Un détail pour preuve</h3><small id="compteur"></small></div>
 <div class="activite">
  <div><button id="tableau" aria-label="Agrandir l’image"><img id="peinture" alt=""><span>Agrandir</span></button><small id="credit"></small></div>
  <div><p id="question"></p><div class="reponses" id="propositions"></div>
  <p class="retour" id="indice" role="status"></p><button id="suivant" class="principal" hidden>Image suivante →</button></div>
 </div>
 <dialog id="loupe" aria-label="Image en grand"><img id="zoom" alt=""><button id="fermer">Fermer l’image</button></dialog>
</section>
<section id="atelier1" hidden>
 <h3>Au secours, mon fichier ne s’ouvre pas !</h3>
 <p>Tu veux demander le plan d’une sortie à ton professeur. Remplace les quatre passages maladroits du message.</p>
 <div id="courrier"><b id="objet"></b><p id="debut"></p><p id="texte"></p><p id="fin"></p></div>
 <small id="etape"></small><div id="phrases" class="reponses"></div>
 <p id="avis" role="status" class="retour"></p>
 <button id="continuer" class="principal" hidden>Passage suivant →</button>
 <small>Exercice fictif · aucun message ne sera envoyé.</small>
</section>
<section id="atelier2" hidden>
 <h3>Fais apparaître le dessin</h3>
 <p>Chaque chiffre représente un pixel. Clique sur les cases pour copier le code, ligne par ligne. Un 1 est violet, un 0 reste blanc.</p>
 <div class="activite">
  <div><div id="grille" role="group" aria-label="Dessin de huit lignes et huit colonnes"></div>
    <div class="ligne"><label><input type="checkbox" id="chiffres" checked> Voir les chiffres</label><button id="annuler">Annuler un trait</button></div>
  </div>
  <div><label id="but" for="motif">Code à reproduire</label>
   <textarea id="motif" rows="8" spellcheck="false" readonly wrap="off"></textarea>
   <button class="principal" id="verifier">Vérifier</button>
   <p id="bilan" role="status" class="retour"></p>
  </div>
 </div>
 <div class="ligne"><button id="creer">Créer mon dessin</button><button id="rejouer">Autre dessin mystère</button><button id="pair">Défi d’un camarade</button></div>
 <div id="echange" hidden>
  <label for="recu">Colle les huit lignes de ton camarade, uniquement des 0 et des 1.</label>
  <textarea id="recu" rows="8" maxlength="90" spellcheck="false" autocomplete="off" wrap="off"></textarea>
  <button id="charger" class="principal">Essayer ce code</button>
  <p id="erreur" role="alert" class="retour"></p>
 </div>
 <details id="proposition" hidden>
  <summary>Proposer mon dessin pour « Curieux de tout »</summary>
  <p>Utilise ton propre dessin. Écris une question que la classe pourra résoudre en l’observant. Ne donne ni nom, ni adresse, ni lien.</p>
  <label>Titre <input id="titreDessin" maxlength="60" autocomplete="off" placeholder="Une fusée en pixels"></label>
  <label>Question <input id="questionDessin" maxlength="160" autocomplete="off" placeholder="Combien de pixels forment les ailes ?"></label>
  <label>Réponse expliquée <input id="pisteDessin" maxlength="300" autocomplete="off" placeholder="Explique comment tu as trouvé la réponse."></label>
  <p>Fais essayer ta question à un camarade avant de lui montrer la réponse.</p>
  <button id="exporterDessin" class="principal">Télécharger ma proposition</button>
  <p id="etatDessin" role="status" class="retour"></p>
  <small>Si le professeur le demande, dépose le fichier dans Classroom. Lui seul peut choisir de montrer ta création à la classe.</small>
 </details>
 <small>Rien n’est envoyé automatiquement. Pour conserver ton dessin, copie son code ou télécharge ta proposition avant de fermer.</small>
</section>
<div class="ligne entre" id="stop" hidden><small>Tu peux t’arrêter dès que le professeur te le demande.</small><button id="ranger">Ranger mon défi</button></div>
`;
const choix=[...el("choix").children];
let ouvert=-1;
function ouvrir(n){
 ouvert=n;
 choix.forEach((b,i)=>{
   b.setAttribute("aria-pressed",String(i===n));el("atelier"+i).hidden=i!==n;
 });
 el("stop").hidden=n===-1;
 if(n===0&&!el("peinture").hasAttribute("src")) observer();
}
choix.forEach((b,i)=>b.onclick=()=>ouvrir(i===ouvert?-1:i));
el("ranger").onclick=()=>{choix[ouvert].focus();ouvrir(-1)};
function reponses(id,items,test){
 const zone=el(id);
 zone.replaceChildren();
 items.forEach(([libelle,explication],i)=>{
  const b=document.createElement("button");b.textContent=libelle;
  b.onclick=()=>{
    for(const autre of zone.children)autre.setAttribute("aria-pressed",String(autre===b));
    test(i,explication);
  };
  zone.append(b);
 });
}
const galerie=[
 ["nuit2","Vincent van Gogh · La Nuit étoilée · 1889","Un village et un cyprès sous un ciel étoilé.","Qu’est-ce qui donne l’impression que le ciel bouge ?",1,[
   ["Les clochers du village","Suis du doigt la forme du clocher. Est-ce la même ligne que dans le ciel ?"],
   ["Les courbes autour des étoiles","Bien vu ! Trace une spirale du doigt. Compare-la avec les lignes presque droites des toits."],
   ["La taille de la toile","On ignore ses dimensions en la regardant ici. Observe les coups de pinceau."]]],
 ["cri","Edvard Munch · Le Cri · 1893","Un personnage se tient le visage devant un ciel rouge.","Quelle ligne guide le regard vers les deux silhouettes du fond ?",0,[
   ["La rambarde du pont","Oui ! La rambarde semble se resserrer au loin. C’est un effet de perspective."],
   ["La courbe des mains","Les mains encadrent surtout le visage. Regarde la gauche du tableau."],
   ["La ligne des nuages","Les nuages traversent le ciel. Pars plutôt du coin inférieur droit."]]],
 ["ciel","NASA, ESA et équipe XDF · Hubble · 2012","Un ciel profond rempli de taches lumineuses.","Quelle phrase décrit ce que tu peux constater sur cette image seule ?",2,[
   ["Toutes ces lumières sont proches.","Une lumière brillante peut être lointaine. La distance reste à mesurer."],
   ["Toutes ces lumières sont des étoiles.","Il y a des galaxies entières sur cette image. Cherche des spirales."],
   ["Les taches ont des formes et des couleurs différentes.","Exact ! Montre deux exemples. À ton voisin de distinguer ce qu’il voit de ce qu’il suppose."]]]
];
let vue=0;
function observer(){
 const [nom,credit,alt,q,juste,options]=galerie[vue];
 el("peinture").src=new URL(nom+".jpg",images).href;
 el("peinture").alt=alt;el("credit").textContent=credit;
 el("question").textContent=q;el("compteur").textContent="Image "+(vue+1)+" sur "+galerie.length;
 el("indice").textContent="";el("suivant").hidden=true;
 el("suivant").textContent=vue===galerie.length-1?"Revoir les images":"Image suivante →";
 reponses("propositions",options,(n,explication)=>{
  el("indice").textContent=explication;
  el("suivant").hidden=n!==juste;
 });
}
el("suivant").onclick=()=>{vue=(vue+1)%galerie.length;observer()};
el("tableau").onclick=()=>{
 el("zoom").src=el("peinture").src;el("zoom").alt=el("peinture").alt;el("loupe").showModal();
};
el("fermer").onclick=()=>el("loupe").close();

const passages=[
 ["objet","Objet du message",1,[
  ["Objet · URGENT !!!","Le professeur ne sait pas de quel document tu parles."],
  ["Objet · Plan de la sortie de jeudi illisible","Le sujet et le problème sont visibles dès la boîte de réception."],
  ["Objet · Question","Peux-tu nommer le document concerné ?"]]],
 ["debut","Salutation",2,[
  ["Hé !","Tu t’adresses à un professeur. Essaie une formule polie."],
  ["À demain,","C’est une formule de fin."],
  ["Bonjour Madame,","Une salutation polie convient à la personne qui te lit."]]],
 ["texte","Demande",0,[
  ["Le plan de la sortie de jeudi ne s’ouvre pas sur mon PC. Pourriez-vous me le renvoyer en PDF ?","Tu expliques le problème et tu proposes une solution réalisable."],
  ["Ça ne marche pas.","Qu’est-ce qui ne marche pas ? Explique aussi ce que tu attends."],
  ["Envoyez-moi tout le cours tout de suite !","Demande uniquement le fichier utile et laisse le temps de répondre."]]],
 ["fin","Signature",1,[
  ["Répondez vite.","La personne doit pouvoir identifier l’élève. Termine sans donner d’ordre."],
  ["Merci pour votre aide. Bonne journée, Camille, 1B.","La personne sait qui lui écrit. Explique à un camarade ce que tu changerais si tu écrivais à un ami."],
  ["Camille, mon mot de passe est…","Ne communique jamais ton mot de passe, même à ton professeur."]]]
];
let etape=0;
function courrier(){
 if(etape===0){
  ["Objet · Salut","Yo","Ça bug. Renvoyez le truc.","Vite !"].forEach((texte,i)=>el(passages[i][0]).textContent=texte);
 }
 const [id,nom,juste,options]=passages[etape];
 el("etape").textContent=(etape+1)+" / 4 · "+nom;
 el("avis").textContent="";el("continuer").hidden=true;
 reponses("phrases",options,(i,explication)=>{
   el("avis").textContent=explication;
   el("continuer").hidden=i!==juste;
   el(id).textContent=options[i][0];
   if(i===juste&&etape===3){
     el("phrases").replaceChildren();
     el("etape").textContent="Message réparé ! Relis-le en entier.";
   }
 });
 el("continuer").textContent=etape===3?"Recommencer":"Passage suivant →";
}
el("continuer").onclick=()=>{etape=(etape+1)%4;courrier()};
courrier();

const motifs=[
 ["00100100","00011000","00111100","01111110","11011011","11111111","00100100","01000010"],
 ["00011000","00111100","01111110","01100110","01111110","11111111","10111101","00100100"],
 ["00000000","01100110","11111111","11111111","01111110","00111100","00011000","00000000"]
];
const cases=[];
let numero=0,libre=false,historique=[],valeurs=Array(64).fill(0),cible="";
const code=()=>valeurs.join("").match(/.{8}/g).join("\n");
function affiche(){
 cases.forEach((b,i)=>{
   b.setAttribute("aria-pressed",String(!!valeurs[i]));
   b.textContent=el("chiffres").checked?String(valeurs[i]):"";
 });
 if(libre)el("motif").value=code();
 el("annuler").disabled=!historique.length;
}
function inverse(i){
 valeurs[i]=1-valeurs[i];el("bilan").textContent="";el("etatDessin").textContent="";affiche();
}
for(let i=0;i<64;i++){
 const b=document.createElement("button");
 b.setAttribute("aria-label","Ligne "+(1+Math.floor(i/8))+", colonne "+(1+i%8));
 b.onclick=()=>{historique.push(i);inverse(i)};
 cases.push(b);el("grille").append(b);
}
el("annuler").onclick=()=>{if(historique.length)inverse(historique.pop())};
el("chiffres").onchange=affiche;
// Même format que l’import du portail professeur. Aucun identifiant ni donnée de session.
const champsDessin={titre:el("titreDessin"),question:el("questionDessin"),piste:el("pisteDessin")};
for(const champ of Object.values(champsDessin)) champ.oninput=()=>{el("etatDessin").textContent="";};
el("exporterDessin").onclick=()=>{
 if(!libre || ouvert!==2) return;
 const etat=el("etatDessin"), fiche={pixels:valeurs.join("")};
 if(!valeurs.includes(1)){
   etat.textContent="Allume au moins un pixel sur la grille.";
   cases[0].focus();return;
 }
 for(const [cle,champ] of Object.entries(champsDessin)){
   const texte=champ.value.trim();
   if(!texte || texte.length>champ.maxLength || /[<>\u0000-\u001f@]|https?:|www\./i.test(texte)){
     etat.textContent="Vérifie le champ « "+champ.parentElement.textContent.trim()+" ». Écris du texte sans lien ni adresse.";
     champ.focus();return;
   }
   fiche[cle]=texte;
 }
 const lien=document.createElement("a");
 lien.download="decouverte.json";
 lien.href=URL.createObjectURL(new Blob([JSON.stringify(fiche)],{type:"application/json"}));
 lien.click();
 setTimeout(()=>URL.revokeObjectURL(lien.href),2000);
 etat.textContent="Fichier préparé. Vérifie que decouverte.json se trouve dans tes téléchargements. Rien n’a été envoyé.";
};
function dessiner(creatif,lignes=motifs[numero]){
 libre=creatif;historique=[];valeurs.fill(0);
 el("proposition").hidden=!libre;el("proposition").open=false;
 for(const champ of Object.values(champsDessin)) champ.value="";
 el("etatDessin").textContent="";
 el("echange").hidden=true;
 cible=lignes.join("");
 el("but").textContent=libre?"Ton code à transmettre":"Code à reproduire";
 el("motif").value=lignes.join("\n");
 el("verifier").textContent=libre?"Sélectionner mon code":"Vérifier";
 el("creer").textContent=libre?"Effacer mon dessin":"Créer mon dessin";
 el("atelier2").querySelector("h3").textContent=libre?"Invente une icône":"Fais apparaître le dessin";
 el("atelier2").querySelector("p").textContent=libre?"Dessine une icône. Donne seulement les huit lignes de code à un camarade pour qu’il retrouve ton dessin.":"Chaque chiffre représente un pixel. Clique sur les cases pour copier le code, ligne par ligne. Un 1 est violet, un 0 reste blanc.";
 el("bilan").textContent="";affiche();
}
el("verifier").onclick=()=>{
 if(libre){
   el("motif").select();
   el("bilan").textContent="Copie avec Ctrl + C. Ton camarade peut choisir « Défi d’un camarade » et coller les lignes avec Ctrl + V.";
   return;
 }
 const i=valeurs.findIndex((v,i)=>v!==Number(cible[i]));
 el("bilan").textContent=i===-1?"Bravo ! Tu as décodé 64 bits, soit 8 octets. Invente maintenant ton propre dessin.":"Compare la ligne "+(1+Math.floor(i/8))+", colonne "+(1+i%8)+" avec le code.";
};
el("creer").onclick=()=>dessiner(true);
el("rejouer").onclick=()=>{numero=(numero+1)%motifs.length;dessiner(false)};
el("pair").onclick=()=>{
 el("echange").hidden=!el("echange").hidden;
 if(!el("echange").hidden) el("recu").focus();
};
el("charger").onclick=()=>{
 const lignes=el("recu").value.trim().split("\n");
 if(lignes.length!==8||lignes.some(l=>!/^[01]{8}$/.test(l))){
   el("erreur").textContent="Il faut exactement 8 lignes de 8 chiffres. Utilise seulement 0 et 1.";
   return;
 }
 el("erreur").textContent="";el("recu").value="";
 dessiner(false,lignes);el("atelier2").querySelector("h3").textContent="Le dessin de ton camarade";
 cases[0].focus();
};
dessiner(false);ouvrir(-1);
hote.hidden=false;
})();
