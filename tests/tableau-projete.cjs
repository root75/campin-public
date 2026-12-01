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

// Le tableau : un seul bouton, la projection reste sur ce poste.
const etat=bout('function dessineEtatSeq','function repeter');
assert.match(etat,/if\(SEQ\.contenu\.projete\)\{ b\("Projeter le déroulé", "", repeter\); return; \}/,'un seul bouton, qui ne passe pas par le serveur');
assert.ok(etat.indexOf('SEQ.contenu.projete){ b(')<etat.indexOf('"Lancer le cours collectif"'),'ni « Lancer le cours collectif » ni « Répéter » pour ce conducteur');
assert.match(etat,/"Projection en cours, rien sur les postes"/);
assert.match(js,/const PILOTAGE = \["piloter", "reprendreSequence", "arreterSequence", "reponses", "partagerCommun"\]/,'en projection seule, rien de cela ne part au serveur');
assert.match(js,/\(c\.projete \? "À projeter — " : "Cours collectif — "\) \+ c\.titre/);
const scene=bout('function scene()','if(m.type === "mots")');
assert.match(scene,/\$\("seq-partage"\)\.parentElement\.hidden = !!SEQ\.contenu\.projete/,'pas de case « Aussi sur les postes »');
assert.match(scene,/SEQ\.apercu && !SEQ\.contenu\.projete \? \[txt\("b","apercu-marque"/,'pas de marque « Répétition » devant la classe');
assert.match(scene,/duJour\(l, lancement\(\)\)/,'les lignes projetées portent les heures du lancement');
assert.match(js,/lignes: \(m\.lignes \|\| \[\]\)\.map\(l => duJour\(l, lancement\(\)\)\)/,'ce qui part aux postes (« Aussi sur les postes ») porte les mêmes heures');

// Les conducteurs.
const brut=fs.readFileSync(__dirname+'/../pas-a-pas/sequences.json','utf8'),S=JSON.parse(brut);
// Le serveur garde en cache le conducteur d'UN cours, plus le fichier entier (Code.gs, sequence_) : c'est lui qui reste sous 90 000.
for(const [id,c] of Object.entries(S))assert.ok(JSON.stringify(c).length<90000,'conducteur '+id+' : '+JSON.stringify(c).length+' caractères, le serveur ne garde en cache que sous 90 000');
const repere=/\{(h(\+\d+)?|date)\}/;
for(const [id,c] of Object.entries(S)){
  const lignes=c.moments.flatMap(m=>m.lignes||[]);
  // Le poste élève affiche lui-même les écrans d'un cours « ecransSurPostes » : il ne connaît pas ces repères.
  if(c.ecransSurPostes) assert.ok(!lignes.some(l=>repere.test(l)),id+' : pas de {h} ni de {date} dans un cours dont les écrans s’affichent sur les postes');
  if(c.projete){
    assert.ok(!c.ecransSurPostes,id+' : projeté seulement');
    assert.ok(c.moments.every(m=>m.type==='ecran'),id+' : des écrans seulement, rien à piloter sur les postes');
    assert.ok(!lignes.some(l=>/\d{1,2} h( \d\d)?\b|\b20\d{6}\b/.test(l)),id+' : ni heure ni date écrites, elles se calculent');
  }
}
const B=S['rat-de-ville-6'];
assert.ok(B&&B.projete,'le Bilan mise en forme se projette depuis le cours du Rat de ville, son formatif');
const [auj,nom]=B.moments;
assert.equal(B.moments.length,2);
assert.equal(auj.titre,'Aujourd’hui');
assert.equal(auj.lignes.length,4,'un titre et trois lignes');
assert.ok(auj.lignes.slice(1).every(l=>/^\{h(\+\d+)?\} · /.test(l)),'chaque ligne commence par son heure');
assert.match(nom.lignes[0],/^\{date\} Bilan mise en forme – Prénom Nom$/,'le nom du document, à la date du jour');
assert.equal(B.moments.reduce((n,m)=>n+m.min,0),50,'une période');
// Une sommative : ni icône ni raccourci, ni nom de bouton pour les gestes évalués.
assert.ok(!B.moments.flatMap(m=>m.lignes).some(l=>/Ctrl|Shift|bouton|icône|aligne|centr|police|taille|puce/i.test(l)),'le déroulé ne souffle aucun geste évalué');
console.log('OK tableau : déroulé projeté seulement, heures et date calculées au lancement ; sequences.json '+brut.length+' caractères');
