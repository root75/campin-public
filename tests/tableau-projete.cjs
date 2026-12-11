/* Un déroulé projeté seulement, pour une évaluation sur feuille (Vincent, 01/12/2026 : « Projeté seulement »).
   La consigne reste sur la feuille ; le tableau projette le déroulé du jour et le nom du document. Rien ne part aux
   postes, aucune séance n'est nécessaire, et les heures comme la date se calculent au lancement : quatre classes à
   quatre heures différentes, rien à réécrire. Premier conducteur : le Bilan mise en forme des 1res. */
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const js=fs.readFileSync(require.resolve('../pas-a-pas/tableau.js'),'utf8');
const bout=(a,b)=>{const i=js.indexOf(a),j=js.indexOf(b,i);assert.ok(i>=0&&j>i,a);return js.slice(i,j);};

// Les heures et la date : la fonction est sans page, essayée pour de vrai.
const duJour=vm.runInNewContext('('+bout('function duJour','const lancement')+')');
const le=(h,m,j=8)=>new Date(2026,11,j,h,m,20).getTime();
assert.equal(duJour('{h} · Reçois ta feuille.',le(8,12)),'8 h 10 · Reçois ta feuille.','lancé deux minutes après la sonnerie : l’heure de la sonnerie');
assert.equal(duJour('{h}',le(8,8)),'8 h 10','lancé pendant l’installation : arrondi aux cinq minutes les plus proches');
assert.equal(duJour('{h+8} puis {h+46}',le(9,50,9)),'9 h 58 puis 10 h 36','les minutes s’ajoutent, l’heure passe');
assert.equal(duJour('{h} · début',le(11,1,9)),'11 h · début','une heure ronde s’écrit sans minutes');
assert.equal(duJour('{h+50}',le(11,50,9)),'12 h 40');
assert.equal(duJour('{date} Bilan mise en forme – Prénom Nom',le(8,12)),'20261208 Bilan mise en forme – Prénom Nom','AAAAMMJJ, le début du nom du document');
assert.equal(duJour('{date}',new Date(2027,0,5,9,0).getTime()),'20270105','mois et jour sur deux chiffres');
assert.equal(duJour('Une ligne ordinaire, {sans} repère connu.',le(8,12)),'Une ligne ordinaire, {sans} repère connu.','les autres conducteurs ne changent pas');
assert.match(duJour('{h}'),/^\d{1,2} h( \d\d)?$/,'sans heure de lancement (le panneau, avant le cours) : maintenant');

// Le tableau : un bouton par déroulé, la projection reste sur ce poste.
const etat=bout('function dessineEtatSeq','function finRepetition');
assert.match(etat,/else b\("Projeter le déroulé", "", repeter\);/,'un seul déroulé : un seul bouton, qui ne passe pas par le serveur');
assert.match(etat,/SEQ\.deroules\.forEach\(\(d, k\) => b\("Projeter · " \+ d\.nom, [^)]*\(\) => \{ choisitDeroule\(k\); repeter\(\); \}\)\)/,'plusieurs déroulés : un bouton par déroulé, à son nom');
assert.match(etat,/function repeter\(i\)\{\s*SEQ\.reel = SEQ\.etat; SEQ\.apercu = true;/,'la projection part du chemin local');
assert.ok(etat.indexOf('if(SEQ.contenu.projete){')<etat.indexOf('"Répéter sans les élèves"'),'ni « Pour commencer » ni « Répéter » pour ce conducteur');
assert.match(etat,/"Projection en cours, rien sur les postes"/);
assert.match(js,/const PILOTAGE = \["piloter", "reprendreSequence", "arreterSequence", "reponses", "partagerCommun"\]/,'en projection seule, rien de cela ne part au serveur');
assert.match(js,/\(c\.projete \? "À projeter — " : "Séquence — "\) \+ c\.titre/);
const scene=bout('function scene()','if(m.type === "mots")');
assert.match(scene,/\$\("seq-partage"\)\.parentElement\.hidden = !!SEQ\.contenu\.projete/,'pas de case « Aussi sur les postes »');
assert.match(scene,/SEQ\.apercu && !SEQ\.contenu\.projete \? \[txt\("b","apercu-marque"/,'pas de marque « Répétition » devant la classe');
assert.match(scene,/duJour\(l, lancement\(\)\)/,'les lignes projetées portent les heures du lancement');
assert.match(js,/lignes: \(m\.lignes \|\| \[\]\)\.map\(l => duJour\(l, lancement\(\)\)\)/,'ce qui part aux postes (« Aussi sur les postes ») porte les mêmes heures');

// Le panneau du conducteur : cliquer une étape d'un déroulé projeté ne pilote jamais la classe.
assert.match(js,/if\(!SEQ\.apercu && \(c\.projete \|\| !seanceOuverte\(\)\)\) repeter\(i\); else allerA\(i\);/,'une étape cliquée dans le panneau ouvre la projection locale');
// 04/12/2026 : sans séance ouverte pour la classe, une étape cliquée répète aussi (le serveur refusait « Démarre d'abord une séance »).
assert.match(js,/const seanceOuverte = \(\) => \{ const s = choisie\(\), k = SEANCES\.indexOf\(s\); return !!\(s\.classe && k >= 0 && enCours\(s, k\)\); \};/,'séance ouverte = classe choisie en cours');
// Corriger une feuille ensemble : la question projetée, puis la réponse, sur demande.
assert.match(js,/if\(m\.type === "ecran" && m\.reponse && !SEQ\.montre\)\{ t = "Montrer la réponse";/,'le bouton de la barre');
assert.match(scene,/if\(m\.reponse && SEQ\.montre\) box\.append\(txt\("p","reponse-projetee"/,'la réponse ne s’affiche qu’après le bouton');
assert.match(js,/SEQ\.depuis = Date\.now\(\); SEQ\.montre = false;/,'elle se recache à la question suivante');
assert.match(fs.readFileSync(__dirname+'/../pas-a-pas/tableau.html','utf8'),/\.reponse-projetee\{/);
// « projetes » : un bouton « Projeter · » par déroulé à côté du cours collectif, la projection locale, puis retour au cours collectif.
assert.match(etat,/if\(SEQ\.projetes && !SEQ\.etat\) SEQ\.projetes\.forEach\(d => b\("Projeter · " \+ d\.nom, "vide", \(\) => projeteAussi\(d\)\)\);/);
assert.match(js,/if\(SEQ\.projetes && SEQ\.contenu && SEQ\.contenu\.projete\)\{ SEQ\.contenu = SEQ\.base; dessineConducteur\(\); \}/,'fin de projection : retour au cours collectif');
{
  const SEQ={},ctx={SEQ,dessineConducteur(){},repeter(){ctx.repete=true;}};
  vm.runInNewContext(bout('function avecDeroules','/* Voir la projection'),ctx);
  const c={titre:'Révision',objectif:'O',moments:[{titre:'q'}],projetes:[{nom:'Bilan',moments:[{titre:'a'},{titre:'b'}]}]};
  assert.equal(vm.runInNewContext('avecDeroules',ctx)(c),c,'le cours collectif reste le contenu');
  assert.equal(SEQ.projetes.length,1);
  vm.runInNewContext('projeteAussi',ctx)(c.projetes[0]);
  assert.deepEqual([SEQ.contenu.titre,SEQ.contenu.projete,SEQ.contenu.moments.length,ctx.repete],['Bilan',true,2,true],'le déroulé projeté devient le contenu, le temps de la projection');
  assert.equal(SEQ.base,c);
  vm.runInNewContext('avecDeroules',ctx)({titre:'P',projete:true,moments:[],projetes:[{nom:'x',moments:[]}]});
  assert.equal(SEQ.projetes,null,'« projetes » ne vaut pas pour un conducteur déjà projeté');
}
// Plusieurs déroulés sous un même cours : celui qu'on projette devient le conducteur courant.
{
  const SEQ={},ctx={SEQ,dessineConducteur(){}};
  vm.runInNewContext(bout('function avecDeroules','/* Voir la projection'),ctx);
  const un={titre:'T',projete:true,moments:[{titre:'a'}]};
  assert.equal(vm.runInNewContext('avecDeroules',ctx)(un),un,'un conducteur sans « deroules » ne change pas');
  assert.equal(SEQ.deroules,null);
  const deux={titre:'T',objectif:'O',projete:true,deroules:[{nom:'A',moments:[{titre:'a'}]},{nom:'B',objectif:'P',moments:[{titre:'b'},{titre:'c'}]}]};
  const c0=vm.runInNewContext('avecDeroules',ctx)(deux);
  assert.deepEqual([c0.titre,c0.objectif,c0.projete,c0.moments.length],['A','O',true,1],'le premier déroulé, par défaut');
  vm.runInNewContext('choisitDeroule',ctx)(1);
  assert.deepEqual([SEQ.contenu.titre,SEQ.contenu.objectif,SEQ.contenu.moments.length,SEQ.choix],['B','P',2,1],'le déroulé choisi');
  assert.equal(vm.runInNewContext('avecDeroules',ctx)({titre:'T',deroules:[{nom:'A',moments:[]}]}).deroules.length,1,'« deroules » ne vaut que pour un conducteur projeté');
}

// Les conducteurs.
const brut=fs.readFileSync(__dirname+'/../pas-a-pas/sequences.json','utf8'),S=JSON.parse(brut);
// Le serveur garde en cache le conducteur d'UN cours, plus le fichier entier (Code.gs, sequence_) : c'est lui qui reste sous 90 000.
for(const [id,c] of Object.entries(S))assert.ok(JSON.stringify(c).length<90000,'conducteur '+id+' : '+JSON.stringify(c).length+' caractères, le serveur ne garde en cache que sous 90 000');
const repere=/\{(h(\+\d+)?|date)\}/;
// Vincent, 11/12/2026 : plus d'heure d'horloge dans un déroulé, ni écrite ni calculée ({h}) : elle devient fausse
// dès qu'une autre classe ou un autre créneau lance la séquence. Chaque étape annonce sa durée (« 20 min · … »).
const horloge=/\{h(\+\d+)?\}|\b\d{1,2} ?h ?\d\d\b|\b\d{1,2} h ·/,duree=/^(\d+ min|Ensuite) · /;
for(const [id,c] of Object.entries(S)){
  const tous=(c.moments||[]).concat((c.deroules||[]).flatMap(d=>d.moments),(c.projetes||[]).flatMap(d=>d.moments));
  tous.forEach(m=>(m.lignes||[]).forEach(l=>assert.ok(!horloge.test(l),id+' · '+m.titre+' : une durée, pas une heure (« '+l+' »)')));
  tous.filter(m=>/^(Bilan — )?Aujourd’hui/.test(m.titre||'')).forEach(m=>{
    const etapes=m.lignes.slice(1).filter(l=>!/^Et après : /.test(l));
    assert.ok(etapes.length>=2&&etapes.every(l=>duree.test(l)),id+' · '+m.titre+' : chaque étape commence par sa durée');
  });
  assert.ok(Array.isArray(c.moments)!==Array.isArray(c.deroules),id+' : des moments, ou des déroulés, pas les deux');
  if(c.deroules) assert.ok(c.projete&&c.deroules.every(d=>d.nom&&Array.isArray(d.moments)&&d.moments.length),id+' : chaque déroulé a son nom et ses moments');
  const moments=c.moments||c.deroules.flatMap(d=>d.moments),lignes=moments.flatMap(m=>m.lignes||[]);
  // Le poste élève affiche lui-même les écrans d'un cours « ecransSurPostes » : il ne connaît pas ces repères.
  if(c.ecransSurPostes) assert.ok(!lignes.some(l=>repere.test(l)),id+' : pas de {h} ni de {date} dans un cours dont les écrans s’affichent sur les postes');
  // « reponse » reste au tableau : Code.gs n'envoie le texte d'un écran aux postes que pour « ecransSurPostes ».
  if(c.ecransSurPostes) assert.ok(!moments.some(m=>m.type==='ecran'&&m.reponse),id+' : « reponse » ne va pas dans un cours dont les écrans s’affichent sur les postes');
  if(c.projetes){
    assert.ok(!c.projete&&Array.isArray(c.moments),id+' : « projetes » se range à côté d’un cours collectif ordinaire');
    c.projetes.forEach(d=>{
      assert.ok(d.nom&&d.moments.length&&d.moments.every(m=>m.type==='ecran'),id+' · '+d.nom+' : des écrans seulement');
      assert.ok(!d.moments.flatMap(m=>m.lignes||[]).some(l=>/\d{1,2} h( \d\d)?\b|\b20\d{6}\b/.test(l)),id+' · '+d.nom+' : ni heure ni date écrites');
      assert.equal(d.moments.reduce((n,m)=>n+m.min,0),50,id+' · '+d.nom+' : une période');
    });
  }
  if(c.projete){
    assert.ok(!c.ecransSurPostes,id+' : projeté seulement');
    assert.ok(moments.every(m=>m.type==='ecran'),id+' : des écrans seulement, rien à piloter sur les postes');
    assert.ok(!lignes.some(l=>/\d{1,2} h( \d\d)?\b|\b20\d{6}\b/.test(l)),id+' : ni heure ni date écrites, elles se calculent');
    (c.deroules||[c]).forEach(d=>assert.equal(d.moments.reduce((n,m)=>n+m.min,0),50,id+' · '+(d.nom||c.titre)+' : une période'));
  }
}
// Vincent, 07/12/2026 : la révision est le cours collectif de la leçon (son moment 1 se clique dans le déroulé), le Bilan se projette à côté.
const C=S['rat-de-ville-6'];
assert.ok(C&&!C.projete&&!C.ecransSurPostes&&Array.isArray(C.moments),'la révision est le cours collectif ordinaire de Mise en forme 03');
// Vincent, 08/12/2026 : le Bilan est la dernière partie de la séquence, après les étapes collectives, pas un bouton à part.
assert.ok(!C.projetes,'le Bilan est dans la séquence, pas à côté');
// Vincent, 07/12/2026 : une ouverture (déroulé, but), l'atelier des blocs 1 à 6, puis la révision.
assert.deepEqual(C.moments.slice(0,3).map(m=>m.type),['ecran','ecran','atelier'],'l’ouverture, puis la fiche');
assert.deepEqual(C.moments[2].blocs,[1,6],'l’atelier ouvre les six blocs de la fiche');
const debutRevision=C.moments.findIndex(m=>m.titre==='Aujourd’hui : la révision');
assert.ok(debutRevision>2,'la révision suit l’atelier');
const debutBilan=C.moments.findIndex(m=>m.titre==='Bilan — Aujourd’hui');
assert.equal(debutBilan,C.moments.length-2,'le Bilan termine la séquence, en deux écrans');
assert.equal(C.moments.slice(debutRevision,debutBilan).reduce((n,m)=>n+m.min,0),50,'la révision tient une période');
const B={moments:C.moments.slice(debutBilan)};
assert.ok(B.moments.every(m=>m.type==='ecran'&&!m.reponse),'le Bilan : des écrans seulement');
assert.equal(B.moments.reduce((n,m)=>n+m.min,0),50,'le Bilan tient une période');
assert.ok(!B.moments.flatMap(m=>m.lignes).some(l=>/\d{1,2} h( \d\d)?\b|\b20\d{6}\b/.test(l)),'ni heure ni date écrites');
const [auj,nom]=B.moments;
assert.equal(B.moments.length,2);
assert.equal(auj.titre,'Bilan — Aujourd’hui');
assert.equal(auj.lignes.length,4,'un titre et trois lignes');
assert.ok(auj.lignes.slice(1).every(l=>/^\d+ min · /.test(l)),'chaque ligne commence par sa durée');
assert.equal(auj.lignes.slice(1).reduce((n,l)=>n+parseInt(l),0),50,'les trois durées font la période');
assert.match(nom.lignes[0],/^\{date\} Bilan mise en forme – Prénom Nom$/,'le nom du document, à la date du jour');
// Une sommative : ni icône ni raccourci, ni nom de bouton pour les gestes évalués.
assert.ok(!B.moments.flatMap(m=>m.lignes).some(l=>/Ctrl|Shift|bouton|icône|aligne|centr|police|taille|puce/i.test(l)),'le déroulé ne souffle aucun geste évalué');
// La révision : le déroulé du jour, la feuille seul, puis les cinq questions de la fiche imprimée, une à la fois.
const R={moments:C.moments.slice(debutRevision,debutBilan)},Q=R.moments.filter(m=>m.reponse);
assert.equal(R.moments[0].titre,'Aujourd’hui : la révision');
assert.equal(R.moments[0].lignes.length,4,'un titre et trois lignes');
assert.ok(R.moments[0].lignes.slice(1).every(l=>duree.test(l)),'chaque ligne commence par sa durée');
{ // les durées annoncées sont celles des moments
  const debut=t=>{let n=0;for(const m of R.moments){if(m.titre===t)return n;n+=m.min;}};
  assert.deepEqual(R.moments[0].lignes.slice(1,3).map(l=>parseInt(l)),[debut('Question 1 sur 5'),debut('Et maintenant')-debut('Question 1 sur 5')]);
}
// Le cours suivant varie d'une classe à l'autre : la révision ne le nomme pas (Vincent, 07/12/2026).
assert.ok(!R.moments.flatMap(m=>[m.titre,...(m.lignes||[])]).some(l=>/Messagerie|Python|Labo|Vie en ligne/.test(l)),'la révision n’annonce pas le cours suivant');
assert.equal(Q.length,5);
Q.forEach((m,k)=>{assert.equal(m.titre,'Question '+(k+1)+' sur 5');assert.equal(m.lignes.length,1,'une question à la fois');});
// Les mêmes questions et les mêmes réponses que la fiche de révision imprimée (QUIZ de la page du cours).
{
  const page=fs.readFileSync(__dirname+'/../rat-de-ville/index.html','utf8');
  const QUIZ=vm.runInNewContext('('+page.slice(page.indexOf('[',page.indexOf('const QUIZ')),page.indexOf('];',page.indexOf('const QUIZ'))+1)+')');
  const net=t=>String(t).replace(/<[^>]+>/g,'').replace(/&nbsp;/g,' ').replace(/['’]/g,'’').replace(/\s+/g,' ').trim();
  assert.equal(QUIZ.length,5);
  QUIZ.forEach((q,k)=>{assert.equal(net(Q[k].lignes[0]),net(q.q),'question '+(k+1));assert.equal(net(Q[k].reponse),net(q.c[0]),'réponse '+(k+1));});
}
console.log('OK tableau : déroulés projetés seulement (révision, Bilan), réponse sur demande, heures et date calculées au lancement ; sequences.json '+brut.length+' caractères');
