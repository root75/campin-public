// Messagerie 01, version 1re (allégée, Vincent 21/12/2026) : un seul but, un mail correct ; un modèle toujours visible ;
// un vrai mail à chaque séance. Six versions par question de preuve. La version des 2e ne bouge pas.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const racine=path.join(__dirname,'..'),base=path.join(racine,'messagerie-1-1re/pas-a-pas/');
const lis=f=>fs.readFileSync(path.join(racine,f),'utf8');
const F=require(base+'fiche.js'),src=fs.readFileSync(base+'fiche.js','utf8'),brut=fs.readFileSync(base+'preuves.json','utf8'),proofs=JSON.parse(brut);
const page=fs.readFileSync(base+'index.html','utf8'),demos=fs.readFileSync(base+'demos.js','utf8');
const N=6;

assert.equal(F.COURS,'messagerie-1-1re');assert.equal(F.BLOCS.length,7);assert.equal(proofs.blocs.length,7);
F.BLOCS.forEach((B,i)=>{assert.ok(B.q&&B.q.serveur,'bloc '+(i+1)+' corrigé par le serveur');for(const k of ['partie','titre','min','veux'])assert.ok(B[k],k+' '+(i+1));
  assert.ok(B.coince.length,'coince '+(i+1));});
// Trois séances, et chacune tient largement dans une période : la version complète débordait.
const parties=[...new Set(F.BLOCS.map(B=>B.partie))];assert.equal(parties.length,3);
parties.forEach(p=>assert.ok(F.BLOCS.filter(B=>B.partie===p).reduce((t,B)=>t+B.min,0)<=25,p+' : 25 min au plus'));
// Un vrai envoi dans chaque partie.
parties.forEach(p=>assert.ok(F.BLOCS.some(B=>B.partie===p&&/Relis, puis envoie|directement dans <b>Outlook/.test(B.fais||'')),p+' : un mail part'));
// Ni Cc, ni « Répondre à tous », ni vocabulaire de l'adresse, ni fichier à joindre.
const lu=(src.slice(src.indexOf('const BLOCS = ['))+brut+demos).replace(/_lisezmoi[^\n]*/,'');
for(const mot of [/\bCc\b/,/Répondre à tous/,/partie locale/,/domaine/,/Joindre/,/OneDrive/])assert.ok(!mot.test(lu),'version 1re : '+mot+' ne doit pas apparaître');
assert.ok(!/\b[1-6][A-F]\b(?!:)/.test(lu),'pas de nom de classe');assert.ok(!/Louviaux|Michiels/.test(src+demos+brut),'pas de nom de professeur');
assert.ok(!/photos?(?![a-zé])|smartphone|l[èe]ve la main|montre à ton voisin/i.test(src+brut+page),'ni photo, ni main levée');
// Une étape = un écran (Vincent, 21/12/2026) : pas de gestes à cocher, pas de bouton « c'est fait » ou « j'ai vérifié » ; une
// capture d'Outlook avec ses flèches, puis directement la question. Le modèle seulement quand on écrit.
F.BLOCS.forEach((B,i)=>{assert.ok(!B.gestes&&!B.ensembles&&!B.extra&&!B.avant,'une seule vue, bloc '+(i+1));
  assert.equal(!!F.PARTAGE.apercu({},i),[1,3].includes(i),'modèle à côté du brouillon seulement, bloc '+(i+1));
  assert.ok(!/data-fini|J’ai vérifié|C’est fait/.test(B.fais||''),'aucun bouton à cocher sans rien faire, bloc '+(i+1));
  assert.equal(!!B.exerciceAvantPreuve,i===0,'question visible tout de suite, bloc '+(i+1));});
for(const h of [F.PARTAGE.apercu({},1),F.PARTAGE.apercu({},3),F.BLOCS[5].fais])assert.equal((h.match(/class="o-fleche"/g)||[]).length,5,'une flèche par partie');
assert.ok(fs.existsSync(base+'outlook-nouveau-message.webp'));
for(const [i,n] of [[2,1],[4,2]]){const f=F.BLOCS[i].fais;assert.equal((f.match(/class="o-fleche"/g)||[]).length,4,'quatre flèches');
  for(const c of ['objet','mail'])assert.ok(f.includes('data-rappel="'+c+n+'"'),'bloc '+(i+1)+' : '+c+' dans la fenêtre');}

// Les cinq points du brouillon : chaque faute fréquente des copies est relevée, et elle seule.
const ko=(t,o={})=>F.M1R.criteres(t,'Lina Dupont','1Z',{objet:'Un chat',qui:'prof',question:false,...o}).map((c,k)=>c.err?k:-1).filter(k=>k>=0);
const bon='Bonjour Monsieur,\nJ’aimerais avoir un chat, car il est calme.\nBonne journée,\nLina Dupont, 1Z';
const cam='Bonjour Élise,\nQuel est ton sport préféré ?\nÀ bientôt,\nLina Dupont, 1Z',C={qui:'camarade',question:true,objet:'Ton sport'};
assert.deepEqual(ko(bon),[]);assert.deepEqual(ko(bon.replace('Monsieur','Madame')),[]);assert.deepEqual(ko(bon.replace(/\n/g,'\n\n')),[]);assert.deepEqual(ko(cam,C),[]);
assert.deepEqual(ko(bon,{objet:''}),[0]);assert.deepEqual(ko(bon,{objet:'Bonjour'}),[0]);
assert.deepEqual(ko(bon.replace('Bonjour Monsieur,\n','')),[1]);assert.deepEqual(ko(bon.replace('Monsieur,','monsieur,')),[1]);
assert.deepEqual(ko(bon.replace('Monsieur,\n','Monsieur, ')),[1],'salutation et message sur une ligne : une seule erreur');
assert.deepEqual(ko(bon.replace('J’aimerais','j’aimerais')),[2]);assert.deepEqual(ko(bon.replace('calme.','calme')),[2]);assert.deepEqual(ko(bon.replace('car','pk')),[2]);
assert.deepEqual(ko(bon.replace('Bonne journée,\n','')),[3]);assert.deepEqual(ko(bon.replace(', 1Z','')),[4]);
assert.deepEqual(ko(cam.replace(' ?','.'),C),[2]);assert.deepEqual(ko(cam.replace(' Élise',''),C),[1]);

// Six versions par question (Vincent, 21/12/2026 : « on peut en faire plus »), du même type, toutes différentes.
const norm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[’']/g,"'").replace(/[«»"“”.]/g,'').replace(/\s+/g,' ').trim();   // norm_ de Code.gs
const regle=(r,x)=>new RegExp(r.motif).test(norm(x));
proofs.blocs.forEach((l,i)=>{
  if(i===1||i===3){assert.equal(l.length,1);assert.ok(regle(l[0].regle,i===1?bon:cam),'brouillon accepté '+(i+1));return;}
  assert.equal(l.length,N,N+' versions, étape '+(i+1));assert.equal(new Set(l.map(v=>v.type)).size,1);
  assert.equal(new Set(l.map(v=>v.q+(v.texte||''))).size,N,'énoncés distincts '+(i+1));
  assert.equal(new Set(l.map(v=>v.type==='qcm'?v.c[0]:v.type==='trous'?v.mots.join():v.regle.motif)).size,N,'bonnes réponses distinctes '+(i+1));
  l.forEach((v,k)=>{const ou=(i+1)+'.'+(k+1);
    if(v.type==='qcm'){assert.equal(v.c.length,4);assert.equal(new Set(v.c).size,4,ou);assert.equal(v.p.length,4);v.p.forEach((p,j)=>assert.equal(!!p,j>0,'explication '+ou));assert.ok(v.juste);}
    else if(v.type==='trous'){assert.equal(v.texte.split('___').length-1,v.mots.length,ou);assert.equal(new Set(v.mots.concat(v.pieges)).size,v.mots.length+v.pieges.length);assert.equal(v.phrase,l[0].phrase);assert.ok(v.juste&&v.aide);}
    else assert.ok(v.faux&&v.aide,ou);});
});
// « Je demande de l'aide » (entraide) n'a de sens que si ni l'erreur ni l'aide ne donnent la réponse.
assert.equal(proofs.entraide,true);
proofs.blocs.forEach((l,i)=>{if(i===1||i===3)return;l.forEach((v,k)=>{const dit=norm((v.faux||'')+' '+(v.aide||'')+' '+(v.type==='qcm'?v.p.join(' '):''));
  const rep=v.type==='trous'?v.mots:v.type==='qcm'?[v.c[0]]:[];rep.forEach(m=>assert.ok(!dit.includes(norm(m)),'la réponse est dite, '+(i+1)+'.'+(k+1)+' : '+m));
  if(v.type==='saisie')for(const m of ['envoyes','brouillon','bouton envoyer','nouveau message','reception','supprimes','arobase','enter','ctrl + v','arcampin'])if(regle(v.regle,m))assert.ok(!dit.includes(m),'la réponse est dite, '+(i+1)+'.'+(k+1));});});
const BONS={
  3:[['Éléments envoyés','elements envoyes','dans Éléments envoyés'],['Brouillons','brouillon'],['Courrier indésirable','indésirables'],['Archive','Archives'],['Boîte de réception','boite de reception'],['Éléments supprimés','elements supprimes']],
  5:[['À','a','la ligne À','dans À','À :'],['Objet','ajouter un objet'],['arcampin.be','@arcampin.be','Arcampin.be'],['@','arobase','le signe @','l’arobase'],['Enter','la touche Enter','entrée'],['?','un point d’interrogation','le ?']],
  6:[['Mon sport préféré','il manque'],['Bonjour Élise,','elle manque'],['Quel est ton sport préféré ?','elle manque'],['Bonne journée,','À bientôt,','elle manque'],['1Z','1 z','elle manque'],['5','4 sur 5','3/5']]};
// Bloc 6 : la question porte sur le mail reçu, il faut l'ouvrir pour répondre ; jamais le nom de l'expéditeur.
proofs.blocs[5].forEach((v,k)=>{assert.ok(/mail que tu as reçu/.test(v.q),'6.'+(k+1));for(const m of ['je sais pas','oui','rien'])assert.ok(!regle(v.regle,m),'6.'+(k+1)+' refuse « '+m+' »');});
for(const [n,listes] of Object.entries(BONS))listes.forEach((bons,k)=>{const l=proofs.blocs[n-1];
  bons.forEach(b=>assert.ok(regle(l[k].regle,b),n+'.'+(k+1)+' doit accepter « '+b+' »'));
  if(n!=='6')listes.forEach((a,j)=>{if(j!==k)assert.ok(!regle(l[k].regle,a[0]),n+'.'+(k+1)+' ne doit pas accepter « '+a[0]+' »');});});

const cat=JSON.parse(lis('pas-a-pas/cours.json')).cours.find(c=>c.id===F.COURS);
assert.ok(cat&&cat.etapes===7&&cat.preuves==='messagerie-1-1re/pas-a-pas/preuves.json'&&cat.criteres===F.GRILLE.criteres.length,'catalogue');
assert.ok(JSON.parse(lis('pas-a-pas/sites.json')).cours[F.COURS].includes('outlook.office.com'),'Outlook autorisé');
const seq=JSON.parse(lis('pas-a-pas/sequences.json'))[F.COURS],ateliers=seq.moments.filter(m=>m.type==='atelier').map(m=>m.blocs);
assert.deepEqual(ateliers,[[1,3],[4,6],[7,7]]);assert.ok(!/\b\d{1,2} ?h ?\d\d/.test(JSON.stringify(seq)),'jamais une heure d’horloge');
assert.equal(seq.moments.filter(m=>/aujourd’hui/.test(m.titre)&&/Et après/.test(m.lignes.join())).length,3,'trois écrans Aujourd’hui');
// La version des 2e garde ses douze blocs.
assert.equal(require('../messagerie/pas-a-pas/fiche.js').BLOCS.length,12);
console.log('messagerie-01-1re : OK (7 blocs, '+N+' versions par question)');
