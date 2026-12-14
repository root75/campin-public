/* Compteur « Pas connectés » du tableau prof (Vincent, 11/12/2026) : la liste de classe moins ceux qui ont agi sur la fiche. */
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const source=fs.readFileSync(require.resolve('../pas-a-pas/tableau.js'),'utf8');
const bout=(a,b)=>{const i=source.indexOf(a),j=source.indexOf(b,i);assert.ok(i>=0&&j>i,a);return source.slice(i,j);};
const c=vm.createContext({});
vm.runInContext(bout('const pasConnectes','function filtreCompteur'),c);
const f=vm.runInContext('pasConnectes',c);
const liste=[{email:'sami.benali@arcampin.be',classe:'2B'},{email:'lea.dupont@arcampin.be',classe:'2B'},{email:'noah.martin@arcampin.be',classe:'2E'},{email:'zoe.petit@arcampin.be',classe:'3F'}];
const noms=(l)=>Array.from(l,e=>e.email.split('@')[0]);
assert.deepEqual(noms(f(liste,[{email:'Lea.Dupont@arcampin.be'}],['2B'])),['sami.benali'],'la classe affichée seulement, sans tenir compte de la casse');
assert.deepEqual(noms(f(liste,[],['2B','2E'])),['lea.dupont','noah.martin','sami.benali'],'cours commun : les deux classes, par ordre alphabétique');
assert.deepEqual(noms(f(liste,[{email:'lea.dupont@arcampin.be'},{email:'sami.benali@arcampin.be'}],['2B'])),[],'tout le monde connecté');
assert.deepEqual(noms(f(null,null,['2B'])),[],'liste pas encore lue : rien');
assert.equal(vm.runInContext('TITRE_PAS_CONNECTES',c),'Pas connectés','jamais « absents » : un élève peut travailler dans Docs seul');
assert.match(source,/liste\.length \? \[tuileAbsents\] : \[\]/,'sans liste de classe, pas de compteur');
const html=fs.readFileSync(require.resolve('../pas-a-pas/tableau.html'),'utf8');
assert.match(html,/tableau\.js\?v=jeuxenbas-20261214/,'le tableau charge la version qui porte le compteur');
{ // Séance reprise sur plusieurs jours : seul aujourd'hui compte (1C, 14/12).
  const jour=vm.runInContext('actifsDuJour',c), midi=new Date(2026,11,14,12,0).getTime(), hier=new Date(2026,11,9,10,0).getTime();
  const el=[{email:'lea.dupont@arcampin.be',derniere:midi-3600000},{email:'sami.benali@arcampin.be',derniere:hier}];
  assert.deepEqual(noms(f(liste,jour(el,midi),['2B'])),['sami.benali'],'actif lors d’un cours précédent seulement : pas connecté aujourd’hui');
}
console.log('Pas connectés : liste de classe moins les élèves actifs, classes affichées, libellé vérifiés.');
