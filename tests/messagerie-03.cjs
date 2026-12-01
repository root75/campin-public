// Messagerie 03 : preuves (variantes anti-recopie), catalogue, règles des saisies identiques côté serveur.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const base=__dirname+'/../messagerie-3/pas-a-pas/';
const src=fs.readFileSync(base+'fiche.js','utf8');const proofs=JSON.parse(fs.readFileSync(base+'preuves.json'));
const moteur=fs.readFileSync(__dirname+'/../pas-a-pas/blocs.js','utf8');
const fonction=(s,n)=>{const i=s.indexOf('function '+n+'(');let p=s.indexOf('{',i),d=0,j=p;for(;j<s.length;j++){if(s[j]==='{')d++;else if(s[j]==='}'&&--d===0)break;}return s.slice(i,j+1);};
const x=vm.createContext({module:{exports:{}},Map,Set,console});vm.runInContext(src,x);
const F=x.module.exports;
// La règle locale du moteur (blocs.js), la même que regle_() de Code.gs.
vm.runInContext(moteur.slice(moteur.indexOf('const norm ='),moteur.indexOf('const melange'))+'\n'+fonction(moteur,'regle')+';globalThis.regleMoteur=regle;',x);
const regle=x.regleMoteur;

assert.equal(F.COURS,'messagerie-3');
assert.equal(F.BLOCS.length,proofs.blocs.length,'un bloc par liste de preuves');
F.BLOCS.forEach((B,i)=>{
  assert.ok(B.q&&B.q.serveur,'bloc '+(i+1)+' corrigé par le serveur');
  for(const k of ['partie','titre','min','veux'])assert.ok(B[k],k+' '+(i+1));
  // « À vérifier » : pas après une question d'essai (la page y répond elle-même) ; ailleurs, une phrase qui dit où regarder.
  assert.ok(B.essai ? !B.vois : B.vois && B.vois.length<130 && !/^Je sais|^Je peux/.test(B.vois),'à vérifier '+(i+1));
  assert.ok(B.essai?(B.avant&&B.essai.q&&B.essai.choix.length>=2):(B.gestes&&B.gestes.length>=2),'essai sur un exemple, ou des cases '+(i+1));
  assert.ok(B.coince&&B.coince.length>=1,'Ça coince ? '+(i+1));
  // Des blocs courts (Vincent, 12/11/2026) : plutôt un bloc de plus qu'une page chargée de cases.
  assert.ok(!B.gestes||B.gestes.length<=6,'6 cases au plus, bloc '+(i+1)+' : '+(B.gestes||[]).length);
});
const cat=JSON.parse(fs.readFileSync(__dirname+'/../pas-a-pas/cours.json')).cours.find(c=>c.id==='messagerie-3');
assert.ok(cat&&cat.etapes===F.BLOCS.length&&cat.preuves==='messagerie-3/pas-a-pas/preuves.json','catalogue');
const minutes=F.BLOCS.reduce((t,B)=>t+B.min,0);
assert.ok(minutes>=40&&minutes<=55,'une période de 50 min ('+minutes+')');

// Un cours ne dépend pas de l'année : pas de nom de classe, pas de date.
const texte=JSON.stringify(F.BLOCS)+JSON.stringify(F.FIN)+fs.readFileSync(base+'index.html','utf8');
assert.ok(!/\b[123][A-H]\b/.test(texte.replace(/⊞ \+ L|Ctrl \+ [A-Z]/g,'')),'pas de nom de classe');
assert.ok(!/20\d\d|lundi|mardi|mercredi|jeudi|vendredi/i.test(JSON.stringify(F.BLOCS)),'pas de date ni de jour');
// Les touches en anglais, comme sur le clavier.
assert.ok(!/\b(Suppr|Échap|Entrée|Maj)\b/.test(texte),'touches en anglais');

// Règle anti-recopie : trois variantes du même type, chacune avec sa bonne réponse.
proofs.blocs.forEach((l,i)=>{
  assert.equal(l.length,3,'3 variantes étape '+(i+1));
  assert.equal(new Set(l.map(v=>v.type)).size,1,'même type '+(i+1));
  assert.equal(new Set(l.map(v=>v.q+'|'+(v.c?v.c[0]:v.mots?v.mots.join('/'):JSON.stringify(v.regle)))).size,3,'variantes distinctes '+(i+1));
  l.forEach((v,k)=>{
    if(v.type==='qcm'){
      assert.equal(v.p.length,v.c.length,'p/c '+(i+1)+'.'+(k+1));assert.equal(v.p[0],null);
      v.p.slice(1).forEach(t=>assert.ok(t&&t.length>10,'explication du piège '+(i+1)+'.'+(k+1)));
      assert.equal(new Set(v.c).size,v.c.length,'choix uniques');
      l.forEach((w,j)=>{if(j!==k)assert.notEqual(w.c[0],v.c[0],'réponse partagée '+(i+1));});
    }else if(v.type==='trous'){
      assert.equal(v.texte.split('___').length-1,v.mots.length,'un mot par trou '+(i+1)+'.'+(k+1));
      assert.ok(v.mots.length>=2&&v.pieges.length>=2,'trous et pièges '+(i+1)+'.'+(k+1));
      assert.equal(new Set(v.mots.concat(v.pieges)).size,v.mots.length+v.pieges.length,'banque sans doublon '+(i+1)+'.'+(k+1));
      assert.ok(v.juste&&v.aide,'juste, aide '+(i+1)+'.'+(k+1));
      assert.equal(v.phrase||'',l[0].phrase||'','même phrase libre pour les trois variantes '+(i+1));
      if(v.phrase)assert.ok(v.phrase.endsWith('?'));
      l.forEach((w,j)=>{if(j!==k)assert.notEqual(w.mots.join('/'),v.mots.join('/'),'mots partagés '+(i+1));});
    }else assert.ok(v.type==='saisie'&&v.faux&&v.aide,'faux/aide '+(i+1)+'.'+(k+1));
  });
});
assert.deepEqual(proofs.blocs.map(l=>l[0].type),['trous','saisie','saisie','qcm','trous','saisie','saisie','trous','qcm','trous']);

// Chaque saisie accepte ce qu'un élève écrit vraiment, et refuse les réponses des deux autres variantes.
const BONS={
  3:[['Une console gratuite pour toi !!!','une console gratuite pour toi'],['mega-promo.biz','@mega-promo.biz','Mega-promo.biz'],['3','trois']],
  2:[['Marquer','marquer'],['bleu','bleue','en bleu','Bleu'],['Boîte de réception','boite de reception','la boîte de réception','dans la Boîte de réception']],
  6:[['À','A','la ligne À','dans la ligne À'],['2','deux'],['Essai de copie cachée','essai de copie cachee','Essai de copie cachée.']],
  7:[['Cci','CCI','la ligne Cci','dans Cci','sur la ligne Cci'],['ana.dubois@arcampin.be','Ana.Dubois@arcampin.be'],['non','Non','non, il ne la voit pas']]
};
const MAUVAIS={3:[['Horaire de la semaine','Ta fiche à compléter'],['arcampin.be','prof@arcampin.be'],['4','2']],2:[['Supprimer','Marquer comme lu'],['gras','rouge','vert'],['Courrier indésirable','Éléments envoyés']],6:[['Cc','Cci','Objet'],['3','1','trois'],['Copie cachée','Essai']],7:[['Cc','À'],['ana.dubois@arcampin.com','ana.dubois@gmail.com','ana dubois@arcampin.be'],['oui','oui il la voit']]};
for(const [n,listes] of Object.entries(BONS)){
  const l=proofs.blocs[n-1];
  listes.forEach((bons,k)=>{
    bons.forEach(b=>assert.ok(regle(l[k].regle,b),'étape '+n+' v'+(k+1)+' doit accepter « '+b+' »'));
    listes.forEach((autres,j)=>{if(j!==k)assert.ok(!regle(l[k].regle,autres[0]),'étape '+n+' v'+(k+1)+' ne doit pas accepter la réponse de la v'+(j+1)+' « '+autres[0]+' »');});
    (MAUVAIS[n][k]||[]).forEach(m=>assert.ok(!regle(l[k].regle,m),'étape '+n+' v'+(k+1)+' ne doit pas accepter « '+m+' »'));
  });
}

// Compatibilité avec le serveur : regle_ et norm_ de Code.gs (copie), sur les mêmes réponses.
let gs='';try{gs=fs.readFileSync(__dirname+'/../../campin-pedagogique/outils/pas-a-pas/Code.gs','utf8');}catch(_){}
const extrait=n=>{const i=gs.indexOf('function '+n+'(');if(i<0)return '';let p=gs.indexOf('{',i),d=0,j=p;for(;j<gs.length;j++){if(gs[j]==='{')d++;else if(gs[j]==='}'&&--d===0)break;}return gs.slice(i,j+1);};
if(gs){
  vm.runInContext(extrait('norm_')+'\n'+extrait('regle_'),x);
  for(const [n,listes] of Object.entries(BONS))listes.forEach((bons,k)=>bons.forEach(b=>{
    x.rule=proofs.blocs[n-1][k].regle;x.answer=b;
    assert.equal(vm.runInContext('regle_(rule,answer,"")',x),true,'serveur étape '+n+' v'+(k+1)+' « '+b+' »');
  }));
  console.log('Code.gs lu : règles identiques côté serveur.');
}else console.log('Code.gs absent (campin-pedagogique non cloné à côté) : contrôle serveur sauté.');
console.log('OK : Messagerie 03 — '+proofs.blocs.length+' blocs ('+minutes+' min de travail), 3 variantes par preuve.');

// Au moins un mot-clé en gras par case à cocher : l'œil accroche le geste avant de lire la phrase (Vincent, 13/11/2026).
{const casesDe=(racine)=>{const vus=new Set(),cases=[];const lis=o=>{if(typeof o==='string'){for(const m of o.matchAll(/type="checkbox">(?:<span>)?([\s\S]*?)<\/label>/g))cases.push(m[1]);}else if(o&&typeof o==='object'&&!vus.has(o)){vus.add(o);if(Array.isArray(o.gestes))cases.push(...o.gestes.map(g=>typeof g==='string'?g:g.geste));Object.values(o).forEach(lis);}};lis(racine);return cases;};
const cases=casesDe(F.BLOCS);assert.ok(cases.length>=26,'Messagerie 03 : '+cases.length+' cases lues');
cases.forEach(c=>assert.ok(/<b[\s>]/.test(c),'Messagerie 03, case sans mot en gras : '+c.replace(/<[^>]+>/g,'').slice(0,70)));
// Un « ne fais pas » = un encadré ⚠️ à côté du geste, jamais dans le texte d'une case (règle du 12/11/2026, comme le Labo 07).
const interdit=/(?:^|[.;:!?]\s+)(?:Ne|N[’'])\s?\S+ (?:pas|jamais|ni|aucun|rien)/,sansB=c=>c.replace(/<[^>]+>/g,'').replace(/\*\*/g,'').replace(/\s+/g,' ').trim();
cases.forEach(c=>assert.ok(!interdit.test(sansB(c))&&!/^⚠|class="attention"/.test(sansB(c)+c),'Messagerie 03, une interdiction dans une case : '+sansB(c).slice(0,70)));
console.log('OK Messagerie 03 : '+cases.length+' cases, chacune avec son mot-clé en gras.');}
// Un but par vue, en titre, puis les gestes (Vincent, 30/11 et 01/12/2026). Les gestes d'un même but sont regroupés
// (« ensembles ») ; dans un bloc à plusieurs vues, la première case de chaque vue porte `but`, et elle seule.
{const fsB=require('node:fs'),assertB=require('node:assert/strict'),FB=require('../messagerie-3/pas-a-pas/fiche.js'),pageB=fsB.readFileSync(__dirname+'/../messagerie-3/pas-a-pas/index.html','utf8');let buts=0,vues=0;
FB.BLOCS.forEach((B,i)=>{if(!B.gestes)return;const premieres=new Set(),dans=new Set();
  (B.ensembles||[]).forEach(e=>{premieres.add(e[0]);e.forEach((n,k)=>{assertB.ok(n>=1&&n<=B.gestes.length&&!dans.has(n),'bloc '+(i+1)+' : case '+n+' hors du bloc ou dans deux vues');assertB.ok(k===0||n===e[k-1]+1,'bloc '+(i+1)+' : une vue = des cases qui se suivent');dans.add(n);});});
  B.gestes.forEach((g,k)=>{if(!dans.has(k+1))premieres.add(k+1);});vues+=premieres.size;
  assertB.ok(premieres.size<B.gestes.length,'bloc '+(i+1)+' : les gestes d’un même but sont regroupés');
  B.gestes.forEach((g,k)=>{const ou='bloc '+(i+1)+', case '+(k+1),but=g&&g.but;
    if(premieres.size<2||!premieres.has(k+1)){assertB.ok(!but,ou+' : pas de but ici (case qui n’ouvre pas sa vue)');return;}
    assertB.ok(typeof but==='string'&&but.trim(),ou+' : la vue n’a pas de but en titre (BUTS de fiche.js)');
    assertB.ok(!/[<>]/.test(but)&&!/[.;:]$/.test(but.trim())&&but.length<=60,ou+' : un titre court, en texte, sans point final : '+but);
    assertB.ok(!/(^|[.:] )(Je|J’)\b|\b(je|j’|mon|ma|mes)\b/.test(but),ou+' : but pas à l’impératif : '+but);buts++;});});
assertB.equal(buts,13,'buts de messagerie-3');assertB.equal(vues,13,'vues de messagerie-3');
assertB.match(pageB,/pas-a-pas\/blocs\.js\?v=[^"]*but-20261130/);assertB.match(pageB,/pas-a-pas\/fiche\.css\?v=[^"]*but-20261130/);assertB.match(pageB,/messagerie-3\/pas-a-pas\/fiche\.js\?v=[^"]*buts-20261201/);
console.log('OK messagerie-3 : '+vues+' vues, chacune titrée par son but.');}

// Le cours collectif « un bloc à la fois » (Vincent, 01/12/2026) : un écran, puis un atelier par bloc de la fiche,
// qui pose le cadenas après ce bloc, puis la fin. Et le conducteur reste sous le seuil du cache serveur.
{const fsC=require('node:fs'),assertC=require('node:assert/strict'),brut=fsC.readFileSync(__dirname+'/../pas-a-pas/sequences.json','utf8');
const C=JSON.parse(brut)['messagerie-3'],FC=require('../messagerie-3/pas-a-pas/fiche.js');
assertC.ok(C&&Array.isArray(C.preparation)&&C.objectif,'conducteur messagerie-3');
const ateliers=C.moments.filter(m=>m.type==='atelier');
assertC.equal(C.moments[0].type,'ecran');assertC.equal(C.moments[C.moments.length-1].type,'fin');
assertC.equal(ateliers.length,FC.BLOCS.length,'un atelier par bloc');assertC.equal(C.moments.length,FC.BLOCS.length+2);
ateliers.forEach((m,i)=>{assertC.deepEqual(m.blocs,[i+1,i+1],'atelier '+(i+1)+' : un seul bloc ouvert de plus');
  assertC.equal(m.titre,'Bloc '+(i+1)+' — '+FC.BLOCS[i].titre,'le titre du bloc est celui de la fiche');
  assertC.ok(m.lignes.length===1&&m.lignes[0].length<=80&&m.repere&&m.questions.length>=1&&m.min>0,'atelier '+(i+1)+' : une phrase projetée, une question, un repère');});
assertC.ok(!/\b(Maj|Échap|Suppr|Entrée)\b/.test(JSON.stringify(C)),'noms des touches en anglais');
// Le serveur garde en cache le conducteur d'UN cours, plus le fichier entier (Code.gs, sequence_) : c'est lui qui reste sous 90 000.
assertC.ok(JSON.stringify(C).length<90000,'conducteur messagerie-3 : '+JSON.stringify(C).length+' caractères, le serveur ne garde en cache que sous 90 000');
console.log('OK messagerie-3 : cours collectif, '+ateliers.length+' blocs ouverts un par un ; sequences.json '+brut.length+' caractères.');}
