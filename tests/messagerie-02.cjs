// Messagerie 02 : preuves (variantes anti-recopie), contrôle de la réponse au professeur, compatibilité serveur.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const base=__dirname+'/../messagerie-2/pas-a-pas/';
const src=fs.readFileSync(base+'fiche.js','utf8');const proofs=JSON.parse(fs.readFileSync(base+'preuves.json'));
const moteur=fs.readFileSync(__dirname+'/../pas-a-pas/blocs.js','utf8');
const fonction=(s,n)=>{const i=s.indexOf('function '+n+'(');let p=s.indexOf('{',i),d=0,j=p;for(;j<s.length;j++){if(s[j]==='{')d++;else if(s[j]==='}'&&--d===0)break;}return s.slice(i,j+1);};
const x=vm.createContext({module:{exports:{}},Map,Set,console});vm.runInContext(src,x);
const F=x.module.exports;
// La règle locale du moteur (blocs.js), la même que regle_() de Code.gs.
vm.runInContext(moteur.slice(moteur.indexOf('const norm ='),moteur.indexOf('const melange'))+'\n'+fonction(moteur,'regle')+';globalThis.regleMoteur=regle;',x);
F.regle=x.regleMoteur;
assert.equal(F.BLOCS.length,proofs.blocs.length,'un bloc par liste de preuves');
F.BLOCS.forEach((B,i)=>{assert.ok(B.q&&B.q.serveur,'bloc '+(i+1)+' corrigé par le serveur');for(const k of ['partie','titre','min','veux'])assert.ok(B[k],k+' '+(i+1));
  // « À vérifier » : pas après une question d'essai (la page y répond elle-même) ; ailleurs, une phrase qui dit où regarder.
  assert.ok(B.essai ? !B.vois : B.vois && B.vois.length<130 && !/^Je sais|^Je peux/.test(B.vois),'à vérifier '+(i+1));assert.ok(B.essai?(B.avant&&B.essai.q&&B.essai.choix.length>=3&&B.essai.choix.some(c=>/sais pas/.test(c[0]))):(B.gestes||[]).length>=3,'gestes ou essai '+(i+1));assert.ok(B.coince.length,'coince '+(i+1));});
F.BLOCS.forEach((B,i)=>assert.ok(!B.gestes||B.gestes.length<=6,'6 cases au plus, bloc '+(i+1)));   // des blocs courts (12/11/2026)
assert.equal(F.BLOCS[7].q.type,'redaction');assert.equal(typeof F.BLOCS[7].q.controle,'function');
const cat=JSON.parse(fs.readFileSync(__dirname+'/../pas-a-pas/cours.json')).cours.find(c=>c.id==='messagerie-2');
assert.ok(cat&&cat.etapes===F.BLOCS.length&&cat.preuves==='messagerie-2/pas-a-pas/preuves.json','catalogue');
assert.ok(JSON.parse(fs.readFileSync(__dirname+'/../pas-a-pas/sequences.json'))['messagerie-2'].moments.length>=3,'conducteur');
const minutes=F.BLOCS.reduce((t,B)=>t+B.min,0);

// Règle anti-recopie : toutes les étapes sauf le brouillon (8) ont 3 variantes, chacune avec sa bonne réponse.
proofs.blocs.forEach((l,i)=>{
  if(i===7){assert.equal(l.length,1);return;}
  assert.equal(l.length,3,'3 variantes étape '+(i+1));
  assert.equal(new Set(l.map(v=>v.q+'|'+(v.c?v.c[0]:JSON.stringify(v.regle)))).size,3,'variantes distinctes '+(i+1));
  assert.equal(new Set(l.map(v=>v.type)).size,1,'même type '+(i+1));
  l.forEach((v,k)=>{
    if(v.type==='qcm'){
      assert.equal(v.p.length,v.c.length,'p/c '+(i+1)+'.'+(k+1));assert.equal(v.p[0],null);
      v.p.slice(1).forEach(t=>assert.ok(t&&t.length>10,'explication du piège '+(i+1)+'.'+(k+1)));
      assert.equal(new Set(v.c).size,v.c.length,'choix uniques');
      // La bonne réponse d'une variante n'est pas celle des deux autres (sauf étape 1 : même piège impossible).
      l.forEach((w,j)=>{if(j!==k&&w.c.includes(v.c[0]))assert.notEqual(w.c[0],v.c[0],'réponse partagée '+(i+1));});
    }else if(v.type==='trous'){
      // Texte à trous : un mot par trou, banque sans doublon, et la même phrase libre pour les trois variantes.
      assert.equal(v.texte.split('___').length-1,v.mots.length,'un mot par trou '+(i+1)+'.'+(k+1));
      assert.ok(v.mots.length>=2&&v.pieges.length>=2,'trous et pièges '+(i+1)+'.'+(k+1));
      assert.equal(new Set(v.mots.concat(v.pieges)).size,v.mots.length+v.pieges.length,'banque sans doublon '+(i+1)+'.'+(k+1));
      assert.ok(v.phrase&&v.phrase.endsWith('?')&&v.juste&&v.aide,'phrase, juste, aide '+(i+1)+'.'+(k+1));
      assert.equal(v.phrase,l[0].phrase,'même phrase libre '+(i+1));
    }else assert.ok(v.faux&&v.aide,'faux/aide '+(i+1)+'.'+(k+1));
  });
});
// Viser « j'ai compris », pas « j'ai fini » (10/11/2026) : plus aucun QCM ; les étapes 1 et 2 s'expliquent (texte à trous + phrase).
assert.ok(proofs.blocs.every(l=>l.every(v=>v.type!=='qcm')),'aucun QCM');
assert.deepEqual(proofs.blocs.map(l=>l[0].type),['trous','trous','saisie','saisie','saisie','saisie','saisie','saisie','saisie','saisie','saisie']);
// Chaque saisie accepte ce qu'un élève écrit vraiment (plusieurs façons), et refuse les réponses des deux autres variantes.
const BONS={
  4:[['Word','word','Word dans le navigateur','Microsoft Word'],['Enregistré sur OneDrive','enregistre sur onedrive','✓ Enregistré sur OneDrive','Enregisté sur OneDrive','enregisté sur drive','Enregistrer dans OneDrive','enregistré sur one drive'],['Attachments','attachments','OneDrive › Attachments','Pièces jointes','OneDrive › Pièces jointes','pieces jointes']],
  5:[['Mon prénom et ma classe','prénom et classe'],['Le plat que je préfère','le plat que je prefere'],['Ce que j’aimerais apprendre en informatique',"Ce que j'aimerais apprendre en informatique"]],
  6:[['RE:','RE','re :','Re:'],['À','A','la ligne À','dans la ligne À','le champ À'],['au-dessus','Au-dessus du message','au dessus','avant le message','en haut']],
  7:[['Joindre','joindre','Joindre une copie'],['Ma fiche a completer.docx','Ma fiche à compléter.docx'],['Attachments','Fichiers ▸ Attachments','Pièces jointes','Fichiers ▸ Pièces jointes','pieces jointes']],
  9:[['Éléments envoyés','elements envoyes','Éléments envoyés.'],['Brouillons','brouillon','dans Brouillons'],['le trombone','trombone','Un trombone']],
  10:[['TR:','TR','tr :'],['Ma fiche a completer.docx'],['Cc','CC','la ligne Cc','dans Cc']],
  11:[['ana.dubois@arcampin.be','Ana.Dubois@arcampin.be'],['Enregistrer','enregistrer','sur Enregistrer','le bouton Enregistrer'],['Contacts','contacts','Contact','l’application Contacts','dans Contacts']]
};
// Étape 4, variante 2 : les réponses lues au Journal le 01/12/2026 (élèves bloqués). Une faute de frappe passe ; un seul des trois mots, ou un texte pris ailleurs que sur la carte, non.
const MAUVAIS={4:[null,['OneDrive','Enregistré','Mon prénom et ma classe','Bonjour à toutes et à tous,','M LOUVIAUX','retourne sur Windrive'],null],6:[null,['Cc','Objet'],['en dessous','sous le message','au-dessous','en bas']],7:[['Partager le lien','Joindre le lien'],null,null],10:[['RE:'],null,['À','Objet']],9:[null,['Éléments envoyés'],null],11:[['ana.dubois@arcampin.com','ana dubois@arcampin.be','ana.dubois@gmail.com'],['Annuler','Nouveau contact'],['Courrier','Calendrier']]};
for(const [n,listes] of Object.entries(BONS)){
  const l=proofs.blocs[n-1];
  listes.forEach((bons,k)=>{
    bons.forEach(b=>assert.ok(F.regle(l[k].regle,b),'étape '+n+' v'+(k+1)+' doit accepter « '+b+' »'));
    listes.forEach((autres,j)=>{if(j!==k)assert.ok(!F.regle(l[k].regle,autres[0]),'étape '+n+' v'+(k+1)+' ne doit pas accepter la réponse de la v'+(j+1)+' « '+autres[0]+' »');});
    ((MAUVAIS[n]||[])[k]||[]).forEach(m=>assert.ok(!F.regle(l[k].regle,m),'étape '+n+' v'+(k+1)+' ne doit pas accepter « '+m+' »'));
  });
}
// Étape 3 : chaque saisie n'accepte que sa propre réponse.
const bons3=['Ta fiche à compléter','vlouviaux@arcampin.be','Ma fiche a completer.docx'];
proofs.blocs[2].forEach((v,k)=>bons3.forEach((b,j)=>assert.equal(F.regle(v.regle,b),j===k,'étape 3 v'+(k+1)+' / '+b)));
assert.ok(F.regle(proofs.blocs[2][1].regle,'alexia.michiels@arcampin.be'));

// Étape 8 : la réponse au professeur.
const ok='Bonjour Monsieur,\nVoici ma fiche complétée, en pièce jointe.\nMa réponse préférée est le plat, parce que j’adore les lasagnes.\nBonne journée,\nLina Dupont, 2B';
assert.deepEqual([...F.erreursReponse(ok,'Lina Dupont','2B')],[]);
assert.deepEqual([...F.erreursReponse(ok.replace('Monsieur','Madame'),'Lina Dupont','')],[]);
const cas=[
  [ok.replace('Bonjour Monsieur,','Coucou,'),/salutation/],
  [ok.replace('Bonjour','bonjour'),/« Bonjour » prend une majuscule/],
  [ok.replace('Monsieur,','monsieur,'),/Monsieur.*majuscule/],
  [ok.replace('Monsieur,','Monsieur'),/virgule/],
  [ok.replace('Monsieur,\n','Monsieur, voici\n'),/seulement la salutation/],
  [ok.replace(', en pièce jointe',''),/pièce jointe/],
  [ok.replace('Ma réponse préférée est le plat, parce que j’adore les lasagnes.','[Une phrase]'),/crochets/],
  [ok.replace('lasagnes.','lasagnes'),/point/],
  [ok.replace('Ma réponse','ma réponse'),/majuscule/],
  [ok.replace('parce que','pk'),/SMS/],
  [ok.replace('Bonne journée,\n',''),/formule de fin/],
  [ok.replace(', 2B',''),/classe/],
  [ok.replace('Lina Dupont','Lina'),/prénom et ton nom/],
  ['Bonjour Monsieur, voici ma fiche.',/plusieurs lignes/]
];
for(const [t,m] of cas)assert.match(F.erreursReponse(t,'Lina Dupont','2B').join(' | '),m,t);
// « c’est » ne doit pas être pris pour du langage SMS.
assert.deepEqual([...F.erreursReponse(ok.replace('Ma réponse préférée est le plat','C’est le plat que je préfère'),'Lina Dupont','2B')],[]);

// Compatibilité avec le serveur : regle_ et norm_ de Code.gs (copie), réponse tronquée à 190 caractères.
let gs='';try{gs=fs.readFileSync(__dirname+'/../../campin-pedagogique/outils/pas-a-pas/Code.gs','utf8');}catch(_){}
const extrait=n=>{const i=gs.indexOf('function '+n+'(');if(i<0)return '';let p=gs.indexOf('{',i),d=0,j=p;for(;j<gs.length;j++){if(gs[j]==='{')d++;else if(gs[j]==='}'&&--d===0)break;}return gs.slice(i,j+1);};
if(gs){
  vm.runInContext(extrait('norm_')+'\n'+extrait('regle_'),x);
  x.rule=proofs.blocs[7][0].regle;x.answer=ok.trim().slice(0,190);
  assert.equal(vm.runInContext('regle_(rule,answer,"")',x),true,'serveur : brouillon');
  proofs.blocs[2].forEach((v,k)=>{x.rule=v.regle;x.answer=bons3[k];assert.equal(vm.runInContext('regle_(rule,answer,"")',x),true,'serveur étape 3 v'+(k+1));});
  console.log('Code.gs lu : règles identiques côté serveur.');
}else console.log('Code.gs absent (campin-pedagogique non cloné à côté) : contrôle serveur sauté.');
assert.ok(F.regle(proofs.blocs[7][0].regle,ok.slice(0,190)),'brouillon : règle locale');
assert.ok(!F.regle(proofs.blocs[7][0].regle,'Salut, voici ma fiche'),'brouillon : règle refuse');

// Le contrôle du bloc 8, tel que le moteur l'appelle : controle(texte, valeurs, {classe}).
assert.deepEqual([...F.BLOCS[7].q.controle(ok,{nom:'Lina Dupont'},{classe:'2B'})],[]);
assert.ok(F.BLOCS[7].q.controle('Salut',{nom:''},{classe:''}).length>0);
console.log('OK : Messagerie 02 — '+proofs.blocs.length+' blocs ('+minutes+' min de travail), variantes, réponse au professeur, '+cas.length+' erreurs repérées.');

// Avec 29 élèves, la fiche n'envoie pas vers le professeur pour un mail piège : on n'ouvre pas, on supprime.
assert.ok(!/montre[sz]? (le message )?à (mon|ton) professeur/.test(require('fs').readFileSync(__dirname+'/../messagerie-2/pas-a-pas/fiche.js','utf8')+require('fs').readFileSync(__dirname+'/../messagerie-2/pas-a-pas/preuves.json','utf8')),'pas de « je montre à mon professeur »');

// Au moins un mot-clé en gras par case à cocher : l'œil accroche le geste avant de lire la phrase (Vincent, 13/11/2026).
{const casesDe=(racine)=>{const vus=new Set(),cases=[];const lis=o=>{if(typeof o==='string'){for(const m of o.matchAll(/type="checkbox">(?:<span>)?([\s\S]*?)<\/label>/g))cases.push(m[1]);}else if(o&&typeof o==='object'&&!vus.has(o)){vus.add(o);if(Array.isArray(o.gestes))cases.push(...o.gestes.map(g=>typeof g==='string'?g:g.geste));Object.values(o).forEach(lis);}};lis(racine);return cases;};
const cases=casesDe(F.BLOCS);assert.ok(cases.length>=44,'Messagerie 02 : '+cases.length+' cases lues');
cases.forEach(c=>assert.ok(/<b[\s>]/.test(c),'Messagerie 02, case sans mot en gras : '+c.replace(/<[^>]+>/g,'').slice(0,70)));
// Un « ne fais pas » = un encadré ⚠️ à côté du geste, jamais dans le texte d'une case (règle du 12/11/2026, comme le Labo 07).
const interdit=/(?:^|[.;:!?]\s+)(?:Ne|N[’'])\s?\S+ (?:pas|jamais|ni|aucun|rien)/,sansB=c=>c.replace(/<[^>]+>/g,'').replace(/\*\*/g,'').replace(/\s+/g,' ').trim();
cases.forEach(c=>assert.ok(!interdit.test(sansB(c))&&!/^⚠|class="attention"/.test(sansB(c)+c),'Messagerie 02, une interdiction dans une case : '+sansB(c).slice(0,70)));
console.log('OK Messagerie 02 : '+cases.length+' cases, chacune avec son mot-clé en gras.');}
// Un geste de sens par vue (Vincent, 25/11/2026) : survoler la carte, ▾, Modifier dans le navigateur = une vue.
{let vues=0;F.BLOCS.forEach((B,i)=>{if(!B.gestes)return;const vu=new Set();(B.ensembles||[]).forEach(e=>e.forEach((n,k)=>{assert.ok(n>=1&&n<=B.gestes.length&&!vu.has(n),'bloc '+(i+1)+' : case '+n);assert.ok(k===0||n===e[k-1]+1,'bloc '+(i+1)+' : cases qui se suivent');vu.add(n);}));vues+=(B.ensembles||[]).length+B.gestes.length-vu.size;});
assert.equal(vues,17,'vues de Messagerie 02');console.log('OK Messagerie 02 : '+vues+' vues.');}
// Le but en titre de chaque vue, puis les gestes (Vincent, 30/11/2026). Dans un bloc à plusieurs vues, la première case
// de chaque vue porte `but`, et elle seule ; un bloc d'une seule vue est déjà titré par son titre et son « veux ».
{const fsB=require('node:fs'),FB=require('../messagerie-2/pas-a-pas/fiche.js'),pageB=fsB.readFileSync(__dirname+'/../messagerie-2/pas-a-pas/index.html','utf8');let buts=0;
FB.BLOCS.forEach((B,i)=>{if(!B.gestes)return;const premieres=new Set(),dans=new Set();(B.ensembles||[]).forEach(e=>{premieres.add(e[0]);e.forEach(n=>dans.add(n));});
  B.gestes.forEach((g,k)=>{if(!dans.has(k+1))premieres.add(k+1);});
  B.gestes.forEach((g,k)=>{const ou='bloc '+(i+1)+', case '+(k+1),but=g&&g.but;
    if(premieres.size<2||!premieres.has(k+1)){assert.ok(!but,ou+' : pas de but ici (bloc d’une seule vue, ou case qui n’ouvre pas sa vue)');return;}
    assert.ok(typeof but==='string'&&but.trim(),ou+' : la vue n’a pas de but en titre (BUTS de fiche.js)');
    assert.ok(!/[<>]/.test(but)&&!/[.;:]$/.test(but.trim())&&but.length<=60,ou+' : un titre court, en texte, sans point final : '+but);
    assert.ok(!/(^|[.:] )(Je|J’)\b|\b(je|j’|mon|ma|mes)\b/.test(but),ou+' : but pas à l’impératif : '+but);buts++;});});
assert.equal(buts,15,'buts de messagerie-2');
assert.match(pageB,/pas-a-pas\/blocs\.js\?v=[^"]*but-20261130/);assert.match(pageB,/pas-a-pas\/fiche\.css\?v=[^"]*but-20261130/);assert.match(pageB,/messagerie-2\/pas-a-pas\/fiche\.js\?v=[^"]*buts-20261130/);
console.log('OK messagerie-2 : '+buts+' vues titrées par leur but.');}

// Les mots croisés s'ouvrent d'office à l'écran de fin (Vincent, 01/12/2026) : la fiche nomme une grille qui existe,
// le moteur la monte dans la page, et les deux fichiers changent de version pour que les postes les rechargent.
{const fsM=require('node:fs'),FM=require('../messagerie-2/pas-a-pas/fiche.js'),pageM=fsM.readFileSync(__dirname+'/../messagerie-2/pas-a-pas/index.html','utf8');
const grilles=JSON.parse(fsM.readFileSync(__dirname+'/../mots-croises/grilles.json','utf8')).grilles,moteur=fsM.readFileSync(__dirname+'/../pas-a-pas/blocs.js','utf8');
assert.equal(FM.FIN.motsCroises,'messagerie-2');assert.ok(grilles[FM.FIN.motsCroises].mots.length>=8,'la grille des mots croisés existe');
assert.match(moteur,/FIN\.motsCroises && \(!DECLARATIF \|\| premierManque\(\)>=BLOCS\.length\) && encartMotsCroises\(\)/);assert.match(moteur,/MotsCroises\.monte\(boite, id, g\[id\]\)/);
assert.match(pageM,/pas-a-pas\/blocs\.js\?v=[^"]*grille-20261201/);assert.match(pageM,/messagerie-2\/pas-a-pas\/fiche\.js\?v=[^"]*grille-20261201/);
console.log('OK messagerie-2 : les mots croisés s’ouvrent à l’écran de fin.');}

// Le cours collectif « un bloc à la fois » (Vincent, 02/12/2026, pour une classe qui reprend la leçon en ordre
// dispersé) : « Aujourd'hui » sur les postes, la règle et le vote, les blocs 1 à 3 libres, puis un atelier par bloc
// de 4 à 11, qui pose le cadenas après ce bloc, puis la fin. Le conducteur reste sous le seuil du cache serveur.
{const fsC=require('node:fs'),assertC=require('node:assert/strict'),brut=fsC.readFileSync(__dirname+'/../pas-a-pas/sequences.json','utf8');
const C=JSON.parse(brut)['messagerie-2'],FC=require('../messagerie-2/pas-a-pas/fiche.js'),M=C.moments;
assertC.ok(C.ecransSurPostes===true&&Array.isArray(C.preparation)&&C.objectif,'conducteur messagerie-2 : écrans sur les postes, préparation en liste');
assertC.equal(M[0].type,'ecran');assertC.equal(M[0].titre,'Aujourd’hui');
assertC.ok(M[0].lignes.slice(1,4).every(l=>/^\d{1,2} h \d{2} · /.test(l)),'trois lignes avec leur heure');
assertC.ok(/^Et après : /.test(M[0].lignes[4]),'« Et après » : la séquence suivante');
assertC.ok(!/\{h/.test(JSON.stringify(C)),'pas de {h} dans un cours aux écrans sur les postes');
assertC.deepEqual(M.slice(1,3).map(m=>m.type),['ecran','vote'],'la règle et le vote, gardés');
assertC.deepEqual(M[3].blocs,[1,3],'blocs 1 à 3 libres : chacun se met à jour');
const ateliers=M.slice(4,-1);assertC.equal(M[M.length-1].type,'fin');
assertC.equal(ateliers.length,FC.BLOCS.length-3,'un atelier par bloc, de 4 à '+FC.BLOCS.length);
ateliers.forEach((m,i)=>{const n=i+4;assertC.equal(m.type,'atelier');assertC.deepEqual(m.blocs,[n,n],'atelier '+n+' : un seul bloc ouvert de plus');
  assertC.equal(m.titre,'Bloc '+n+' — '+FC.BLOCS[n-1].titre,'le titre du bloc est celui de la fiche');
  assertC.ok(m.lignes.length===1&&m.lignes[0].length<=90&&m.repere&&m.questions.length>=1&&m.min===FC.BLOCS[n-1].min,'atelier '+n+' : une phrase projetée, une question, un repère, la durée de la fiche');});
assertC.ok(!/\b(Maj|Échap|Suppr|Entrée)\b/.test(JSON.stringify(C)),'noms des touches en anglais');
assertC.ok(JSON.stringify(C).length<90000,'conducteur messagerie-2 sous le seuil du cache serveur');
console.log('OK messagerie-2 : cours collectif, blocs 1 à 3 libres puis '+ateliers.length+' blocs ouverts un par un ('+JSON.stringify(C).length+' caractères).');}
/* Courrier à droite du cours (Vincent, 02/12/2026) : comme Rat de ville et Messagerie 03, l'extension ouvre Courrier en
   vue fractionnée, tout seul au premier chargement ; au travail, le lien passe dans « Ça coince ? » (.aide-outils). */
{const assertA=require('assert'),fsA=require('fs');const H=fsA.readFileSync(__dirname+'/../messagerie-2/pas-a-pas/index.html','utf8');
assertA.ok(/<div class="actions"[^>]*><a [^>]*href="https:\/\/outlook\.cloud\.microsoft\/mail\/"[^>]*data-a-cote data-auto/.test(H),'Courrier en haut, data-a-cote data-auto');
assertA.ok(/id="coince"[\s\S]*<div class="aide-outils">/.test(H),'« Ça coince ? » reçoit le lien au travail');
const J=fsA.readFileSync(__dirname+'/../messagerie-2/pas-a-pas/fiche.js','utf8');
assertA.ok(/data-a-cote href="https:\/\/outlook/.test(J)&&/nouvelle vue fractionnée/.test(J),'bloc 3 : bouton côte à côte et geste manuel');
console.log('OK messagerie-2 : Courrier à droite du cours.');}
