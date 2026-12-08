/* « 🎲 Tirer un élève » au tableau prof et cours collectif pour deux classes (Vincent, 01/12/2026).
   « Toujours, c'est nous qui donnons le nom de l'élève » : un prénom en grand, au hasard, sans redite avant que tous
   soient passés. Et le cours collectif pilote aussi les classes cochées dans « Voir aussi » (co-enseignement). */
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const js=fs.readFileSync(require.resolve('../pas-a-pas/tableau.js'),'utf8'),html=fs.readFileSync(require.resolve('../pas-a-pas/tableau.html'),'utf8');
const bout=(src,a,b)=>{const i=src.indexOf(a),j=src.indexOf(b,i);assert.ok(i>=0&&j>i,a);return src.slice(i,j);};

// La ronde, essayée pour de vrai : la fonction est sans page.
const tireEleve=vm.runInNewContext('('+bout(js,'function tireEleve','const classesTirage')+')');
const classe=n=>Array.from({length:n},(_,k)=>({email:'eleve'+k+'@ecole.be',classe:k%2?'2B':'2E'}));
{ // 29 élèves : 29 tirages, 29 élèves différents ; le 30e recommence, sans redonner le dernier
  const el=classe(29);let r={},vus=[];
  for(let k=0;k<29;k++){const t=tireEleve(el,r);r=t.ronde;vus.push(t.eleve.email);}
  assert.equal(new Set(vus).size,29,'personne deux fois avant que tous soient passés');
  for(let k=0;k<50;k++){const t=tireEleve(el,r);assert.notEqual(t.eleve.email,vus[28],'pas deux fois de suite');assert.equal(t.ronde.passes.length,1,'la ronde recommence');}
}
{ // un absent ne sort jamais ; la ronde se fait sans lui
  const el=classe(5),r0={absents:['eleve2@ecole.be']};let r=r0,vus=new Set();
  for(let k=0;k<40;k++){const t=tireEleve(el,r);r=t.ronde;vus.add(t.eleve.email);assert.deepEqual(r.absents,r0.absents,'les absents sont gardés');}
  assert.ok(!vus.has('eleve2@ecole.be'));assert.equal(vus.size,4);
}
{ // cas limites : personne, tous absents, un seul élève, le hasard à ses bornes
  assert.equal(tireEleve([],{}).eleve,null);
  assert.equal(tireEleve(classe(2),{absents:['eleve0@ecole.be','eleve1@ecole.be']}).eleve,null);
  const seul=classe(1);let r={};for(let k=0;k<3;k++){const t=tireEleve(seul,r);r=t.ronde;assert.equal(t.eleve.email,'eleve0@ecole.be');}
  assert.equal(tireEleve(classe(4),{},()=>0).eleve.email,'eleve0@ecole.be');
  assert.equal(tireEleve(classe(4),{},()=>1).eleve.email,'eleve3@ecole.be','un hasard à 1 ne sort pas de la liste');
  assert.equal(tireEleve(classe(3),{passes:['parti@ecole.be','eleve0@ecole.be']}).ronde.passes.includes('parti@ecole.be'),false,'un élève qui a quitté la classe sort de la ronde');
}
// La page : deux boutons posés par le script (une page gardée en cache les a aussi), un prénom en grand.
const t=bout(js,'/* ===== Tirage au sort','/* ===== Mes cours');
assert.match(t,/\$\("quoi"\)\.append\(b\("tirer-eleve", "🎲 Tirer un élève"/,'dans l’en-tête du tableau');
assert.match(t,/\$\("seq-suiv"\)\.before\(b\("seq-tirer"/,'dans la barre de la projection');
assert.match(t,/\(document\.fullscreenElement \|\| document\.body\)\.append\(z\)/,'visible aussi en plein écran');
assert.match(t,/const classesTirage = \(\) => classesDevant\(\);/,'les classes devant le professeur : celles dont la séance tourne, sinon la séance choisie et « Voir aussi » (03/12/2026)');
assert.match(t,/prenoms\(eleves\)/,'le prénom, avec l’initiale du nom pour deux élèves du même prénom');
assert.match(t,/prefers-reduced-motion/,'pas de roulement si le poste demande moins d’animations');
assert.match(t,/"Absent"/);assert.match(t,/"Fermer"/);assert.match(t,/e\.key === "Escape"/);
assert.doesNotMatch(t,/google\.script|serveur\(|fetch\(/,'rien ne part au serveur : aucun nom dans le Journal');
assert.match(js,/if\(TIRAGE\.ouvert \|\| \$\("projection"\)\.hidden/,'pendant un tirage, le clavier ne change pas de moment');
assert.match(js,/e\.key === "t" \|\| e\.key === "T"/,'T tire un élève pendant la projection');
// Le cours collectif pour deux classes : un appel par classe suivie, pour piloter, partager l’écran et arrêter.
const a=bout(js,'const classesSuivies','function ouvreProjection');
assert.match(a,/SEQ\.apercu \|\| !SUIVI \? \[\]/,'jamais en répétition ni dans l’aperçu fictif');
assert.match(a,/!s\.sansSeance && enCours\(s, SEANCES\.indexOf\(s\)\)/,'seulement une classe dont la séance de ce cours est en cours');
assert.match(a,/classesSuivies\(\)\.forEach\(c=>serveur\("piloter", cours, i, phase \|\| "", !!nouvelle, c\)/);
// 08/12/2026 : « Fin de séance » (bandeau) arrête le déroulé de chaque classe de la séance, puis la termine et pose l'accueil.
{ const f=js.slice(js.indexOf('async function terminerTout'),js.indexOf('function bandeauSuitLaSeance'));
  assert.match(f,/enc\.map\(c=>serveur\("arreterSequence", cours, c\)\)/,'« Fin de séance » arrête le déroulé de toutes les classes de la séance');
  assert.match(f,/terminerSeance\(cours, s\.debut\)/,'… termine la séance');
  assert.match(f,/serveurCl\("modeCours", c, "", minutes\)/,'… et garde les postes sur le portail jusqu’à la sonnerie');
  assert.doesNotMatch(js,/b\("Arrêter", "vide"/,'plus de bouton « Arrêter » dans le déroulé'); }
assert.match(js,/classesSuivies\(\)\.forEach\(c=>serveur\("partagerCommun", \$\("cours"\)\.value, c, snap\)/,'« Aussi sur les postes » pour elles aussi');
assert.match(html,/tableau\.js\?v=[a-z]+-\d{8}/,'la page charge le script avec sa version');
console.log('Tableau : « 🎲 Tirer un élève » — ronde sans redite, absents, plein écran ; cours collectif pour les classes de « Voir aussi ».');
