// Messagerie 02, version 1re (sans fichier à modifier, Vincent 29/11/2026) : la pièce jointe se lit dans l'aperçu,
// la réponse s'écrit dans le mail, la pièce jointe repart au transfert. Ni Word en ligne, ni OneDrive, ni « Joindre ».
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const base=__dirname+'/../messagerie-2-1re/pas-a-pas/';
const src=fs.readFileSync(base+'fiche.js','utf8');const brut=fs.readFileSync(base+'preuves.json','utf8');const proofs=JSON.parse(brut);
const page=fs.readFileSync(base+'index.html','utf8'),demos=fs.readFileSync(base+'demos.js','utf8');
const moteur=fs.readFileSync(__dirname+'/../pas-a-pas/blocs.js','utf8');
const fonction=(s,n)=>{const i=s.indexOf('function '+n+'(');let p=s.indexOf('{',i),d=0,j=p;for(;j<s.length;j++){if(s[j]==='{')d++;else if(s[j]==='}'&&--d===0)break;}return s.slice(i,j+1);};
const x=vm.createContext({module:{exports:{}},Map,Set,console});vm.runInContext(src,x);
const F=x.module.exports;
// La règle locale du moteur (blocs.js), la même que regle_() de Code.gs.
vm.runInContext(moteur.slice(moteur.indexOf('const norm ='),moteur.indexOf('const melange'))+'\n'+fonction(moteur,'regle')+';globalThis.regleMoteur=regle;',x);
F.regle=x.regleMoteur;

assert.equal(F.COURS,'messagerie-2-1re');
assert.equal(F.BLOCS.length,8,'huit blocs');assert.equal(F.BLOCS.length,proofs.blocs.length,'un bloc par liste de preuves');
F.BLOCS.forEach((B,i)=>{assert.ok(B.q&&B.q.serveur,'bloc '+(i+1)+' corrigé par le serveur');for(const k of ['partie','titre','min','veux'])assert.ok(B[k],k+' '+(i+1));
  assert.ok(B.essai ? !B.vois : B.vois && B.vois.length<130 && !/^Je sais|^Je peux/.test(B.vois),'à vérifier '+(i+1));
  assert.ok(B.essai?(B.avant&&B.essai.q&&B.essai.choix.length>=3&&B.essai.choix.some(c=>/sais pas/.test(c[0]))):(B.gestes||[]).length>=3,'gestes ou essai '+(i+1));
  assert.ok(B.coince.length,'coince '+(i+1));assert.ok(!B.gestes||B.gestes.length<=6,'6 cases au plus, bloc '+(i+1));});
const minutes=F.BLOCS.reduce((t,B)=>t+B.min,0);assert.ok(minutes<=50,'une période : '+minutes+' min');
assert.equal(F.BLOCS[5].q.type,'redaction');assert.equal(typeof F.BLOCS[5].q.controle,'function');

// Ce qui fait la version 1re : rien du nuage dans ce que l'élève lit ou doit faire.
const lu=src.slice(src.indexOf('const BLOCS = ['))+brut+page+demos;
for(const mot of ['OneDrive','Attachments','Pièces jointes','Joindre un fichier','Partager le lien','Enregistré sur'])assert.ok(!lu.includes(mot),'version 1re : « '+mot+' » ne doit pas apparaître');
assert.ok(!/Modifier dans le navigateur/.test(JSON.stringify(F.BLOCS.map(B=>[B.gestes,B.veux,B.vois]))),'aucun geste ne demande Word en ligne');
assert.match(JSON.stringify(F.BLOCS[3].gestes),/Aperçu/,'bloc 4 : la pièce jointe se lit dans l’aperçu');
assert.match(F.BLOCS[7].veux,/rien à joindre/,'bloc 8 : la pièce jointe repart toute seule');
// Un cours ne dépend pas de l'année : ni nom de classe, ni nom de professeur dans la fiche et la page.
assert.ok(!/\b[1-6][A-F]\b(?!:)/.test((src.slice(src.indexOf('const BLOCS = ['))+page).replace(/<[^>]+>/g,' ')),'pas de nom de classe');
assert.ok(!/Louviaux|Michiels/.test(src+demos+page.replace(/<footer>.*<\/footer>/,'')),'pas de nom de professeur (hors pied de page)');
// Pas de photo, pas de « je lève la main ».
assert.ok(!/photos?(?![a-zé])|smartphone|l[èe]ve la main/i.test(src+brut+page),'ni photo ni main levée');

const cat=JSON.parse(fs.readFileSync(__dirname+'/../pas-a-pas/cours.json')).cours.find(c=>c.id==='messagerie-2-1re');
assert.ok(cat&&cat.etapes===F.BLOCS.length&&cat.preuves==='messagerie-2-1re/pas-a-pas/preuves.json'&&cat.criteres===4,'catalogue');
const seqs=JSON.parse(fs.readFileSync(__dirname+'/../pas-a-pas/sequences.json'));
assert.ok(seqs['messagerie-2-1re'].moments.length>=3,'conducteur');
assert.ok(!JSON.stringify(seqs['messagerie-2-1re']).includes('fiche a completer'),'conducteur : le document du jour, pas la fiche des 2e');
assert.match(page,/messagerie-2-1re\/pas-a-pas\/fiche\.js\?v=/);assert.match(page,/messagerie-2-1re\/pas-a-pas\/demos\.js\?v=/);
assert.match(src,/messagerie-2-1re\/pas-a-pas\/preuves\.json\?v=/);

// La version des 2e ne bouge pas : mêmes blocs 1 et 2 (entraînement), et elle garde ses onze blocs.
const x2=vm.createContext({module:{exports:{}},Map,Set,console});vm.runInContext(fs.readFileSync(__dirname+'/../messagerie-2/pas-a-pas/fiche.js','utf8'),x2);
const F2=x2.module.exports;assert.equal(F2.BLOCS.length,11,'la version 2e garde 11 blocs');
for(const i of [0,1])assert.equal(JSON.stringify(F.BLOCS[i]),JSON.stringify(F2.BLOCS[i]),'bloc '+(i+1)+' identique à la version 2e');

// Règle anti-recopie : toutes les étapes sauf le brouillon (6) ont 3 variantes du même type, chacune avec sa bonne réponse.
proofs.blocs.forEach((l,i)=>{
  if(i===5){assert.equal(l.length,1);return;}
  assert.equal(l.length,3,'3 variantes étape '+(i+1));
  assert.equal(new Set(l.map(v=>v.q+'|'+JSON.stringify(v.regle||v.mots))).size,3,'variantes distinctes '+(i+1));
  assert.equal(new Set(l.map(v=>v.type)).size,1,'même type '+(i+1));
  l.forEach((v,k)=>{
    if(v.type==='trous'){
      assert.equal(v.texte.split('___').length-1,v.mots.length,'un mot par trou '+(i+1)+'.'+(k+1));
      assert.ok(v.mots.length>=2&&v.pieges.length>=2,'trous et pièges '+(i+1)+'.'+(k+1));
      assert.equal(new Set(v.mots.concat(v.pieges)).size,v.mots.length+v.pieges.length,'banque sans doublon '+(i+1)+'.'+(k+1));
      assert.ok(v.phrase&&v.phrase.endsWith('?')&&v.juste&&v.aide,'phrase, juste, aide '+(i+1)+'.'+(k+1));
      assert.equal(v.phrase,l[0].phrase,'même phrase libre '+(i+1));
    }else{assert.equal(v.type,'saisie');assert.ok(v.faux&&v.aide,'faux/aide '+(i+1)+'.'+(k+1));}
  });
});
assert.deepEqual(proofs.blocs.map(l=>l[0].type),['trous','trous','saisie','saisie','saisie','saisie','saisie','saisie']);
// Chaque saisie accepte ce qu'un élève écrit vraiment (plusieurs façons), et refuse les réponses des deux autres variantes.
const BONS={
  3:[['Cinq questions pour toi','cinq questions pour toi'],['Cinq questions.docx','cinq questions.docx','Cinq questions .docx'],['docx','.docx','DOCX']],
  4:[['Quel est ton plat préféré ?','quel est ton plat prefere'],['Quel métier aimerais-tu faire plus tard ?','quel metier aimerais tu faire plus tard'],['Qu’aimerais-tu apprendre en informatique ?',"Qu'aimerais-tu apprendre en informatique"]],
  5:[['RE:','RE','re :','Re:'],['À','A','la ligne À','dans la ligne À','le champ À'],['au-dessus','Au-dessus du message','au dessus','avant le message','en haut']],
  7:[['Éléments envoyés','elements envoyes','Éléments envoyés.'],['Brouillons','brouillon','dans Brouillons'],['RE:','RE','re :']],
  8:[['TR:','TR','tr :'],['Cinq questions.docx'],['Cc','CC','la ligne Cc','dans Cc']]
};
const MAUVAIS={3:[['Cinq questions','Cinq questions.docx'],['Cinq questions','Cinq questions pour toi'],['doc','Cinq questions.docx']],5:[null,['Cc','Objet'],['en dessous','sous le message','au-dessous','en bas']],7:[null,['Éléments envoyés'],['TR:']],8:[['RE:'],['Cinq questions pour toi'],['À','Objet']]};
for(const [n,listes] of Object.entries(BONS)){
  const l=proofs.blocs[n-1];
  listes.forEach((bons,k)=>{
    bons.forEach(b=>assert.ok(F.regle(l[k].regle,b),'étape '+n+' v'+(k+1)+' doit accepter « '+b+' »'));
    listes.forEach((autres,j)=>{if(j!==k)assert.ok(!F.regle(l[k].regle,autres[0]),'étape '+n+' v'+(k+1)+' ne doit pas accepter la réponse de la v'+(j+1)+' « '+autres[0]+' »');});
    ((MAUVAIS[n]||[])[k]||[]).forEach(m=>assert.ok(!F.regle(l[k].regle,m),'étape '+n+' v'+(k+1)+' ne doit pas accepter « '+m+' »'));
  });
}

// Étape 6 : la réponse au professeur, deux réponses aux questions du document, sans pièce jointe à annoncer.
const ok='Bonjour Monsieur,\nMon plat préféré est la pizza.\nPlus tard, je voudrais devenir vétérinaire.\nBonne journée,\nLina Dupont, 1B';
assert.deepEqual([...F.erreursReponse(ok,'Lina Dupont','1B')],[]);
assert.deepEqual([...F.erreursReponse(ok.replace('Monsieur','Madame'),'Lina Dupont','')],[]);
const cas=[
  [ok.replace('Bonjour Monsieur,','Coucou,'),/salutation/],
  [ok.replace('Bonjour','bonjour'),/« Bonjour » prend une majuscule/],
  [ok.replace('Monsieur,','monsieur,'),/Monsieur.*majuscule/],
  [ok.replace('Monsieur,','Monsieur'),/virgule/],
  [ok.replace('Monsieur,\n','Monsieur, voici\n'),/seulement la salutation/],
  [ok.replace('Plus tard, je voudrais devenir vétérinaire.\n',''),/deux phrases/],
  [ok.replace('Mon plat préféré est la pizza.','[Ma réponse à une question du document, en une phrase.]'),/crochets/],
  [ok.replace('vétérinaire.','vétérinaire'),/point/],
  [ok.replace('Mon plat','mon plat'),/majuscule/],
  [ok.replace('Plus tard, je voudrais devenir vétérinaire.','Jsp quel métier faire.'),/SMS/],
  [ok.replace('Mon plat préféré est la pizza.\nPlus tard, je voudrais devenir vétérinaire.','La pizza. Vétérinaire.'),/trop courtes/],
  [ok.replace('Bonne journée,\n',''),/formule de fin/],
  [ok.replace(', 1B',''),/classe/],
  [ok.replace('Lina Dupont','Lina'),/prénom et ton nom/],
  ['Bonjour Monsieur, mon plat préféré est la pizza.',/plusieurs lignes/]
];
for(const [t,m] of cas)assert.match(F.erreursReponse(t,'Lina Dupont','1B').join(' | '),m,t);
assert.ok(!/pièce jointe|fiche/.test(F.erreursReponse('Bonjour Monsieur,\nOui.\nBonne journée,\nLina Dupont, 1B','Lina Dupont','1B').join(' ')),'aucune erreur ne réclame une pièce jointe');

// Compatibilité avec le serveur : regle_ et norm_ de Code.gs (copie), réponse tronquée à 190 caractères.
let gs='';try{gs=fs.readFileSync(__dirname+'/../../campin-pedagogique/outils/pas-a-pas/Code.gs','utf8');}catch(_){}
const extrait=n=>{const i=gs.indexOf('function '+n+'(');if(i<0)return '';let p=gs.indexOf('{',i),d=0,j=p;for(;j<gs.length;j++){if(gs[j]==='{')d++;else if(gs[j]==='}'&&--d===0)break;}return gs.slice(i,j+1);};
if(gs){
  vm.runInContext(extrait('norm_')+'\n'+extrait('regle_'),x);
  x.rule=proofs.blocs[5][0].regle;x.answer=ok.trim().slice(0,190);
  assert.equal(vm.runInContext('regle_(rule,answer,"")',x),true,'serveur : brouillon');
  for(const [n,listes] of Object.entries(BONS))listes.forEach((bons,k)=>{x.rule=proofs.blocs[n-1][k].regle;x.answer=bons[0];assert.equal(vm.runInContext('regle_(rule,answer,"")',x),true,'serveur étape '+n+' v'+(k+1));});
  console.log('Code.gs lu : règles identiques côté serveur.');
}else console.log('Code.gs absent (campin-pedagogique non cloné à côté) : contrôle serveur sauté.');
assert.ok(F.regle(proofs.blocs[5][0].regle,ok.slice(0,190)),'brouillon : règle locale');
assert.ok(!F.regle(proofs.blocs[5][0].regle,'Salut, voici mes réponses'),'brouillon : règle refuse');
assert.deepEqual([...F.BLOCS[5].q.controle(ok,{nom:'Lina Dupont'},{classe:'1B'})],[]);
assert.ok(F.BLOCS[5].q.controle('Salut',{nom:''},{classe:''}).length>0);

// Au moins un mot-clé en gras par case ; un « ne fais pas » = un encadré ⚠️, jamais dans le texte d'une case.
{const cases=[];F.BLOCS.forEach(B=>(B.gestes||[]).forEach(g=>cases.push(typeof g==='string'?g:g.geste)));
assert.equal(cases.length,29,'cases de la version 1re');
cases.forEach(c=>assert.ok(/<b[\s>]/.test(c),'case sans mot en gras : '+c.replace(/<[^>]+>/g,'').slice(0,70)));
const interdit=/(?:^|[.;:!?]\s+)(?:Ne|N[’'])\s?\S+ (?:pas|jamais|ni|aucun|rien)/,sansB=c=>c.replace(/<[^>]+>/g,'').replace(/\s+/g,' ').trim();
cases.forEach(c=>assert.ok(!interdit.test(sansB(c)),'une interdiction dans une case : '+sansB(c).slice(0,70)));
// Un geste de sens par vue : les cases d'un ensemble se suivent.
let vues=0;F.BLOCS.forEach((B,i)=>{if(!B.gestes)return;const vu=new Set();(B.ensembles||[]).forEach(e=>e.forEach((n,k)=>{assert.ok(n>=1&&n<=B.gestes.length&&!vu.has(n),'bloc '+(i+1)+' : case '+n);assert.ok(k===0||n===e[k-1]+1,'bloc '+(i+1)+' : cases qui se suivent');vu.add(n);}));vues+=(B.ensembles||[]).length+B.gestes.length-vu.size;});
assert.equal(vues,12,'vues de la version 1re');
console.log('OK : Messagerie 02 (1re) — '+proofs.blocs.length+' blocs ('+minutes+' min de travail), '+cases.length+' cases en '+vues+' vues, variantes, réponse au professeur, '+cas.length+' erreurs repérées.');}
// Le but en titre de chaque vue, puis les gestes (Vincent, 30/11/2026). Dans un bloc à plusieurs vues, la première case
// de chaque vue porte `but`, et elle seule ; un bloc d'une seule vue est déjà titré par son titre et son « veux ».
{const fsB=require('node:fs'),FB=require('../messagerie-2-1re/pas-a-pas/fiche.js'),pageB=fsB.readFileSync(__dirname+'/../messagerie-2-1re/pas-a-pas/index.html','utf8');let buts=0;
FB.BLOCS.forEach((B,i)=>{if(!B.gestes)return;const premieres=new Set(),dans=new Set();(B.ensembles||[]).forEach(e=>{premieres.add(e[0]);e.forEach(n=>dans.add(n));});
  B.gestes.forEach((g,k)=>{if(!dans.has(k+1))premieres.add(k+1);});
  B.gestes.forEach((g,k)=>{const ou='bloc '+(i+1)+', case '+(k+1),but=g&&g.but;
    if(premieres.size<2||!premieres.has(k+1)){assert.ok(!but,ou+' : pas de but ici (bloc d’une seule vue, ou case qui n’ouvre pas sa vue)');return;}
    assert.ok(typeof but==='string'&&but.trim(),ou+' : la vue n’a pas de but en titre (BUTS de fiche.js)');
    assert.ok(!/[<>]/.test(but)&&!/[.;:]$/.test(but.trim())&&but.length<=60,ou+' : un titre court, en texte, sans point final : '+but);
    assert.ok(!/(^|[.:] )(Je|J’)\b|\b(je|j’|mon|ma|mes)\b/.test(but),ou+' : but pas à l’impératif : '+but);buts++;});});
assert.equal(buts,11,'buts de messagerie-2-1re');
assert.match(pageB,/pas-a-pas\/blocs\.js\?v=[^"]*but-20261130/);assert.match(pageB,/pas-a-pas\/fiche\.css\?v=[^"]*but-20261130/);assert.match(pageB,/messagerie-2-1re\/pas-a-pas\/fiche\.js\?v=[^"]*buts-20261130/);
console.log('OK messagerie-2-1re : '+buts+' vues titrées par leur but.');}

// Les mots croisés s'ouvrent d'office à l'écran de fin (Vincent, 01/12/2026) : la fiche nomme une grille qui existe,
// le moteur la monte dans la page, et les deux fichiers changent de version pour que les postes les rechargent.
{const fsM=require('node:fs'),FM=require('../messagerie-2-1re/pas-a-pas/fiche.js'),pageM=fsM.readFileSync(__dirname+'/../messagerie-2-1re/pas-a-pas/index.html','utf8');
const grilles=JSON.parse(fsM.readFileSync(__dirname+'/../mots-croises/grilles.json','utf8')).grilles,moteur=fsM.readFileSync(__dirname+'/../pas-a-pas/blocs.js','utf8');
assert.equal(FM.FIN.motsCroises,'messagerie-2-1re');assert.ok(grilles[FM.FIN.motsCroises].mots.length>=8,'la grille des mots croisés existe');
assert.match(moteur,/FIN\.motsCroises && \(!DECLARATIF \|\| premierManque\(\)>=BLOCS\.length\) && encartMotsCroises\(\)/);assert.match(moteur,/MotsCroises\.monte\(boite, id, g\[id\]\)/);
assert.match(pageM,/pas-a-pas\/blocs\.js\?v=[^"]*grille-20261201/);assert.match(pageM,/messagerie-2-1re\/pas-a-pas\/fiche\.js\?v=[^"]*grille-20261201/);
console.log('OK messagerie-2-1re : les mots croisés s’ouvrent à l’écran de fin.');}

{
  const id='messagerie-2-1re';
  const revision=require('../messagerie-2-1re/pas-a-pas/revision.json');
  assert.equal(revision.quiz.length,6);
  for(const q of revision.quiz){
    assert.equal(q.c.length,q.p.length);
    assert.ok(q.h && q.e && q.p[0]===null && q.p.slice(1).every(Boolean));
  }
  const grille=require('../mots-croises/grilles.json').grilles[id];
  assert.equal(grille.niveau,1);
  assert.doesNotMatch(JSON.stringify(grille)+JSON.stringify(revision),/OneDrive|Modifier dans le navigateur/i);
  const moments=require('../pas-a-pas/sequences.json')[id].moments;
  const periodes=[];let total=0;
  for(const m of moments){
    total+=m.min;
    if(m.type==='fin'){periodes.push(total);total=0;}
  }
  assert.deepEqual(periodes,[50,50]);
  assert.equal(total,0);
  assert.ok(moments[1].situations.some(s=>s.texte.includes('cadeaux.pdf')&&s.bonne===1));
}
