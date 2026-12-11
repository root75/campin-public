/* Un seul tableau à la fois (Vincent, 11/12/2026) : le dernier tableau ouvert a la main, l'autre se met en veille
   et n'envoie plus rien. Le bloc MAIN de tableau.js est joué ici avec un faux navigateur et un faux serveur. */
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const js=fs.readFileSync(require.resolve('../pas-a-pas/tableau.js'),'utf8'),html=fs.readFileSync(require.resolve('../pas-a-pas/tableau.html'),'utf8');
const i=js.indexOf('const MAIN = '),j=js.indexOf('\nconst $ = ',i);
assert.ok(i>0&&j>i,'le bloc MAIN précède « const $ »');
const bloc=js.slice(i,j);

// Un faux navigateur partagé par tous les onglets (le canal), un faux serveur partagé par tous les postes.
const onglets=new Set();
let horloge=1000,serveurMain=null,appels=[];
function ouvre({ancienServeur=false,sansCanal=false}={}){
  const t=++horloge,poste={appels:[],dialogues:[]};
  class Canal{constructor(n){this.n=n;onglets.add(this);} postMessage(m){for(const c of [...onglets])if(c!==this&&c.n===this.n&&c.onmessage)c.onmessage({data:JSON.parse(JSON.stringify(m))});} close(){onglets.delete(this);}}
  const run=(ok,ko)=>new Proxy({}, {get(_,nom){
    if(nom==='withSuccessHandler')return h=>run(h,ko);
    if(nom==='withFailureHandler')return h=>run(ok,h);
    return (...a)=>{poste.appels.push(nom);appels.push(nom);
      if(nom==='prendreMainTableau'){ if(ancienServeur){ko&&ko(Error('inconnue'));return;} serveurMain={id:a[0],t:++horloge}; ok&&ok(serveurMain); }
      else ok&&ok(null);};
  }});
  const google={script:{run:run(null,null)}};
  const document={title:'Tableau',body:{append:d=>poste.dialogues.push(d)},createElement:()=>({style:{},append(){},addEventListener(){},showModal(){this.ouvert=true;},set textContent(v){poste.texte=(poste.texte||'')+' '+v;}})};
  const ctx=vm.createContext({google,document,Proxy,Date:class extends Date{static now(){return t;}},Math,String,JSON,BroadcastChannel:sansCanal?undefined:Canal,SUIVI:true});
  vm.runInContext(bloc+'\n;globalThis.MAIN=MAIN;globalThis.verifieMain=verifieMain;',ctx);
  poste.ctx=ctx;poste.MAIN=ctx.MAIN;poste.google=google;
  poste.donnees=()=>ctx.verifieMain({eleves:[],main:serveurMain&&{...serveurMain}});
  return poste;
}

// 1. Seul : il prend la main au serveur et ne se met jamais en veille.
let a=ouvre();
assert.deepEqual(a.appels,['prendreMainTableau']);
assert.equal(serveurMain.id,a.MAIN.id);
assert.equal(a.donnees(),false,'le serveur lui renvoie son propre identifiant');
assert.equal(a.MAIN.veille,false);

// 2. Un second onglet du même navigateur : le premier se met en veille tout de suite, sans attendre le serveur.
let b=ouvre();
assert.equal(a.MAIN.veille,true,'le premier ouvert cède');
assert.equal(b.MAIN.veille,false,'le dernier ouvert a la main');
assert.equal(a.dialogues.length,1,'un écran le dit');
assert.match(a.texte,/en veille/);assert.match(a.texte,/F5/);assert.match(a.texte,/\d+ h \d\d/);
// En veille, plus rien ne part : chaque appel tombe dans le vide.
const avant=appels.length;
a.ctx.google.script.run.withSuccessHandler(()=>{throw Error('jamais');}).withFailureHandler(()=>{}).piloter('cours',3);
a.ctx.google.script.run.donnees('cours');
assert.equal(appels.length,avant,'aucun appel au serveur depuis le tableau en veille');
assert.equal(b.donnees(),false);

// 3. Recharger le tableau en veille (F5) : il redevient le dernier ouvert, l'autre cède à son tour.
let a2=ouvre();
assert.equal(b.MAIN.veille,true);assert.equal(a2.MAIN.veille,false);

// 4. Un autre poste (pas de canal commun) : c'est donnees qui l'apprend au premier, au tour suivant.
onglets.clear();
let c=ouvre({sansCanal:true});
assert.equal(a2.MAIN.veille,false,'rien entre deux postes tant que le serveur n’a pas parlé');
assert.equal(a2.donnees(),true,'main d’un autre, plus récente : veille');
assert.equal(c.donnees(),false);
assert.equal(a2.dialogues.length,1);

// 5. Une réponse de donnees partie AVANT notre prise de main (elle nomme l'ancien tableau) ne nous met pas en veille.
let d=ouvre({sansCanal:true});
assert.equal(d.ctx.verifieMain({main:{id:c.MAIN.id,t:d.MAIN.t-1}}),false,'main plus ancienne que la nôtre : ignorée');
assert.equal(d.ctx.verifieMain({}),false,'serveur antérieur : pas de « main », pas de veille');

// 6. Serveur antérieur (prendreMainTableau inconnue) : jamais de veille par le serveur, le canal du navigateur joue seul.
onglets.clear();
let e=ouvre({ancienServeur:true});
assert.equal(e.MAIN.t,0);
assert.equal(e.donnees(),false,'sans prise de main confirmée, donnees ne met pas en veille');
let f=ouvre({ancienServeur:true});
assert.equal(e.MAIN.veille,true);assert.equal(f.MAIN.veille,false);

// Le reste du tableau respecte la veille : rien ne se dessine, la boucle s'arrête, aucun signal aux postes, et la
// prise de main ne réveille pas les postes (elle ne change rien pour eux).
assert.match(js,/function dessine\(d\)\{\n  if\(verifieMain\(d\)\) return;/);
assert.match(js,/function planifieCharge\(\)\{[^}]*MAIN\.veille/);
assert.match(js,/function tourCharge\(\)\{\n  if\(tourEnCours \|\| MAIN\.veille\) return;/);
assert.match(js,/function signalDirect\(\)\{\n  if\([^)]*MAIN\.veille\) return;/);
assert.match(js,/const DIRECT_LECTURES = new Set\(\[[^\]]*"prendreMainTableau"/);
assert.match(bloc,/if\(SUIVI\)\{/,'hors Apps Script (aperçu), rien');
assert.match(html,/tableau\.js\?v=unemain-20261211/,'le tableau charge la version qui porte la veille');
console.log('Un seul tableau à la fois : le dernier ouvert a la main (même navigateur : tout de suite ; autre poste : au tour suivant), l’autre en veille n’envoie plus rien, F5 pour reprendre.');
