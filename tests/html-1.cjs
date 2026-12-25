// HTML 01 — Les balises (Labo 09, 3e) : l'élève écrit le code dans la page, la page constate, puis la question arrive.
// Une étape = un écran (Vincent, 21/12/2026) : ni gestes à cocher, ni bouton « c'est fait ». Trois versions par question.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const racine=path.join(__dirname,'..'),base=path.join(racine,'html-1/pas-a-pas/');
const lis=f=>fs.readFileSync(path.join(racine,f),'utf8');
const F=require(base+'fiche.js'),H=F.H1,src=fs.readFileSync(base+'fiche.js','utf8'),brut=fs.readFileSync(base+'preuves.json','utf8'),proofs=JSON.parse(brut),page=fs.readFileSync(base+'index.html','utf8');
const N=3;

assert.equal(F.COURS,'html-1');assert.equal(F.BLOCS.length,6);assert.equal(proofs.blocs.length,6);
F.BLOCS.forEach((B,i)=>{const ou='étape '+(i+1);
  for(const k of ['partie','titre','min','veux','fais'])assert.ok(B[k],k+' '+ou);
  assert.ok(B.q&&B.q.serveur,ou+' corrigée par le serveur');assert.ok(B.coince.length>=2,'« Ça coince ? » '+ou);
  assert.ok(!B.gestes&&!B.ensembles&&!B.extra&&!B.avant&&!B.vois,'une seule vue, '+ou);
  assert.ok(!/data-fini|J’ai vérifié|C’est fait/.test(B.fais),'aucun bouton à cocher sans rien faire, '+ou);
  assert.equal(B.exerciceAvantPreuve,'.atelier','la page constate avant la question, '+ou);
  assert.ok(B.fais.includes('class="atelier" data-defi="'+(i+1)+'"'),'un atelier, '+ou);
  assert.ok(H.DEFIS[i+1].points.length,'des points constatés, '+ou);
  // Une balise citée dans une consigne est toujours échappée : sinon le navigateur l'exécute au lieu de la montrer.
  assert.ok(!/<\/?(h[1-6]|li)>(?![^<]*<\/code>)/.test(B.fais.replace(/<code>.*?<\/code>/g,'').replace(/<\/?(li|ul)( class="situations")?>/g,'')),'balise non échappée dans la consigne, '+ou);});
assert.ok(F.BLOCS.reduce((t,B)=>t+B.min,0)<=60,'tient en deux périodes, avec le déroulé et le rituel de fin');
assert.ok(F.BLOCS.every(B=>B.coince.some(c=>/à gauche du W/.test(c))),'les signes au clavier dans chaque « Ça coince ? »');
assert.ok(!/photos?(?![a-zé])|smartphone|l[èe]ve la main|montre à ton voisin/i.test(src+brut+page),'ni photo, ni main levée');
assert.ok(!/\b[1-6][A-F]\b/.test(src.slice(src.indexOf('const BLOCS'))+brut),'pas de nom de classe');assert.ok(!/Maj\b|Entrée|Échap/.test(src+brut+page),'noms des touches en anglais');

// Le contrôle des balises : chaque faute fréquente est relevée, et un code juste ne l'est jamais.
const v=(n,c)=>H.constate(n,c),faute=(c,re)=>assert.ok(re.test(H.lit(c).fautes.join(' | ')),c+' → '+H.lit(c).fautes.join(' | '));
assert.deepEqual(H.lit('<h1>A</h1>\n<p>b c</p>\n<ul>\n <li>x</li>\n</ul>').fautes,[]);assert.deepEqual(H.lit('<H1>A</H1>').fautes,[],'les majuscules sont acceptées');
faute('<h1>A<h1>',/ouvert deux fois/);faute('<h1>A</h1',/finit par le signe >/);faute('h1>A</h1>',/manque un signe </);faute('<h1>A</h2>',/écris <\/h1>/);
faute('<p>A',/jamais fermé/);faute('<h1>A</h1>\nBonjour',/dans aucune balise/);faute('</p>',/pas ouverte/);faute('<hh1>A</hh1>',/n’existe pas/);faute('<h1 >A</h1>',/collée/);
// Rien de ce que l'élève tape n'est exécuté : seules les balises du cours passent, le reste devient du texte.
for(const mal of ['<script>alert(1)</script>','<img src=x onerror=alert(1)>','<p onclick="x()">a</p>','<a href="javascript:x">a</a>','<style>*{display:none}</style>','<iframe src=x></iframe>'])
  assert.ok(!/<(?!\/?(h1|h2|h3|p|ul|ol|li|b|i|strong|em)>)/.test(H.lit(mal).sur),'neutralisé : '+mal+' → '+H.lit(mal).sur);
// Les six défis : le départ n'est jamais déjà réussi ; un travail juste l'est ; le travail de l'étape d'avant ne suffit pas.
const T='<h1>Super Lave</h1>',P1='<p>Dans mon jeu, le héros traverse un volcan.</p>',S='<h2>Les règles</h2>\n<p>Il faut sortir.</p>\n<h2>Les touches</h2>\n<p>Les flèches.</p>',L='<ul>\n<li>Droite</li>\n<li>Gauche</li>\n<li>Espace</li>\n</ul>';
const mem={1:T+'\n<p>x</p>',2:T+'\n'+P1,3:T+'\n'+P1+'\n'+S};
for(let n=1;n<=6;n++)assert.equal(v(n,H.DEFIS[n].depart(mem)).reussi,false,'départ du défi '+n);
for(let n=1;n<=6;n++)assert.equal(v(n,H.DEFIS[n].depart({})).reussi,false,'départ du défi '+n+', sans mémoire (autre poste)');
assert.ok(v(1,T+'\n<p>x</p>').reussi);assert.ok(!v(1,'<h1>Le jeu de Lina</h1>').reussi,'le titre de Lina ne compte pas');
assert.equal(H.DEFIS[2].depart(mem),T+'\n','le titre de l’élève le suit à l’étape 2');assert.equal(H.DEFIS[2].depart({1:'<h1>A & <b></h1>'}).includes('<b>'),false);
assert.ok(v(2,mem[2]).reussi);assert.ok(!v(2,T+'\n<p>Trop court</p>').reussi);assert.ok(!v(2,T+'\nDans mon jeu on saute partout.').reussi);
assert.ok(v(3,mem[3]).reussi);assert.ok(!v(3,mem[2]).reussi);assert.ok(!v(3,T+'\n<h2>A</h2>\n<h2>B</h2>\n<p>c</p>').reussi,'un paragraphe sous CHAQUE sous-titre');assert.ok(!v(3,mem[3]+'\n<h1>Encore</h1>').reussi,'un seul h1');
const d4=H.DEFIS[4].depart({}),r4=[['</h1\n','</h1>\n'],['règles<h2>','règles</h2>'],['\np>','\n<p>']];
assert.ok(v(4,r4.reduce((c,[a,b])=>c.replace(a,b),d4)).reussi);
r4.forEach((x,k)=>assert.ok(!v(4,r4.filter((_,j)=>j!==k).reduce((c,[a,b])=>c.replace(a,b),d4)).reussi,'deux réparations sur trois ne suffisent pas ('+k+')'));
// La page attendue de l'étape 4 est bien celle du code réparé.
assert.equal(H.lit(H.DEFIS[4].but).sur.replace(/\s/g,''),H.lit(r4.reduce((c,[a,b])=>c.replace(a,b),d4)).sur.replace(/\s/g,''));
assert.ok(v(5,mem[3]+'\n'+L).reussi);assert.ok(!v(5,mem[3]).reussi);assert.ok(!v(5,mem[3]+'\n<li>a</li><li>b</li><li>c</li>').reussi,'des <li> sans <ul> ne font pas une liste');assert.ok(!v(5,mem[3]+'\n<ul><li>a</li><li>b</li></ul>').reussi);
const p6=T+'\n<h2>A</h2>\n'+P1+'\n<h2>B</h2>\n<p>Il faut un ballon rond.</p>\n';assert.ok(v(6,p6+L).reussi);assert.ok(!v(6,p6).reussi);assert.ok(!v(6,T+'\n'+S+'\n'+L).reussi,'deux paragraphes de quatre mots');

// Trois versions par question, du même type, toutes différentes, chacune avec sa bonne réponse.
const norm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[’']/g,"'").replace(/[«»"“”.]/g,'').replace(/\s+/g,' ').trim();   // norm_ de Code.gs
const regle=(r,x)=>new RegExp(r.motif).test(norm(x));
proofs.blocs.forEach((l,i)=>{
  assert.equal(l.length,N,N+' versions, étape '+(i+1));assert.equal(new Set(l.map(q=>q.type)).size,1,'même type, étape '+(i+1));
  assert.equal(new Set(l.map(q=>q.q+(q.texte||'')+(q.c||[]).join())).size,N,'énoncés distincts '+(i+1));
  assert.equal(new Set(l.map(q=>q.type==='qcm'?q.c[0]:q.type==='trous'?q.mots.join():q.regle.motif)).size,N,'bonnes réponses distinctes '+(i+1));
  l.forEach((q,k)=>{const ou=(i+1)+'.'+(k+1);
    if(q.type==='qcm'){assert.equal(q.c.length,4);assert.equal(new Set(q.c).size,4,ou);assert.equal(q.p.length,4);q.p.forEach((p,j)=>assert.equal(!!p,j>0,'explication '+ou));assert.ok(q.juste);
      q.p.slice(1).forEach(p=>assert.ok(!norm(p).includes(norm(q.c[0]))||q.c[0].length<3,'l’explication donne la réponse, '+ou));}
    else if(q.type==='trous'){assert.equal(q.texte.split('___').length-1,q.mots.length,ou);assert.equal(new Set(q.mots.concat(q.pieges)).size,q.mots.length+q.pieges.length,ou);assert.equal(q.phrase,l[0].phrase);assert.ok(q.juste&&q.aide);}
    else assert.ok(q.faux&&q.aide,ou);});});
const FERME=[['</p>','</P>','< / p >'],['</h1>'],['</h2>']];
FERME.forEach((bons,k)=>{bons.forEach(b=>assert.ok(regle(proofs.blocs[1][k].regle,b),'2.'+(k+1)+' accepte '+b));
  for(const m of ['<p>','p','/p','</h3>','<p/>',...FERME.filter((_,j)=>j!==k).map(a=>a[0])])assert.ok(!regle(proofs.blocs[1][k].regle,m),'2.'+(k+1)+' refuse '+m);});

// L'auto-évaluation de fin, et les lignes du référentiel citées mot pour mot.
assert.equal(F.GRILLE.criteres.length,3);
for(const mot of ['En utilisant une version mise à jour du langage HTML, insérer des titres hiérarchisés, des blocs de texte','Utiliser les langages HTML et CSS','Communiquer en utilisant le vocabulaire spécifique et le langage adéquat'])
  assert.ok(F.GRILLE.criteres.some(c=>c.regarde.endsWith(mot)),'référentiel : '+mot);
assert.ok(F.FIN.citation.auteur&&F.FIN.citation.source);
const cat=JSON.parse(lis('pas-a-pas/cours.json')).cours.find(c=>c.id===F.COURS);
assert.ok(cat&&cat.etapes===6&&cat.preuves==='html-1/pas-a-pas/preuves.json'&&cat.criteres===3,'catalogue');
const seq=JSON.parse(lis('pas-a-pas/sequences.json'))[F.COURS];
assert.deepEqual(seq.moments.filter(m=>m.type==='atelier').map(m=>m.blocs),[[1,3],[4,5],[6,6]]);assert.ok(!/\b\d{1,2} ?h ?\d\d/.test(JSON.stringify(seq)),'jamais une heure d’horloge');
assert.ok(/aujourd’hui/i.test(seq.moments[0].titre)&&/Et après/.test(seq.moments[0].lignes.join()),'l’écran Aujourd’hui dit « Et après »');
assert.ok(page.includes('html-1/pas-a-pas/fiche.js')&&!page.includes('REMPLACER'));
// Le travail en groupe : un sujet par membre du groupe, et les critères que le camarade relecteur coche.
assert.equal(H.SUJETS.length,4,'un sujet par membre d’un groupe de quatre');
assert.equal(new Set([0,1,2,3].map(r=>H.sujet(r).nom)).size,4,'quatre rangs, quatre sujets');
const R=F.RELECTURE;assert.ok(R.bloc===6&&R.criteres.length>=2&&R.criteres.length<=3&&R.reponses.length===2&&R.conseil&&R.sujets.length===4,'deux ou trois critères de relecture');
assert.equal(R.copie(),'','sans navigateur, pas de copie');assert.ok(!/<script|<h1 onclick/i.test(R.rendu('<h1 onclick="x()">A</h1><script>x()</script>'))&&R.rendu('<h1>A</h1>').includes('<h1>'),'le rendu envoyé au relecteur est nettoyé');
assert.ok(F.BLOCS[5].fais.includes('h1-sujet')&&!/Choisis/.test(F.BLOCS[5].fais),'étape 6 : le sujet est donné, pas choisi');
console.log('html-1 : OK (6 étapes, '+N+' versions par question)');
