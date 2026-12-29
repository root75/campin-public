const assert = require("node:assert/strict");
const {calcul,missions} = require("../pas-a-pas/atelier-code.js");
const programmes = [
  "avance(5)",
  "gauche()\navance(3)\ndroite()\navance(4)",
  "for i in range(3):\n    avance(2)\n    gauche()\n    avance()\n    droite()",
  "for i in range(12):\n    if libre():\n        avance()\n    else:\n        droite()",
  "for i in range(1, 6):\n    avance(i)\n    droite()"
];
for (const [i,code] of programmes.entries()){
  const m=missions[i];
  assert.equal(m.plan.length,6);
  assert.ok(m.plan.every(l=>l.length===7));
  assert.equal(calcul(m,code).fini,true,m.nom);
}
const studio = missions.at(-1), fin = calcul(studio,studio.code).images.at(-1);
assert.deepEqual([fin.x,fin.y,fin.d],[1,4,0]);
assert.equal(calcul(missions[0],"avance(2)").fini,false);
assert.match(calcul(missions[0],"gauche()\navance(3)").images.at(-1).erreur,/bloqué/);
assert.throws(()=>calcul(studio,"for i in range(3):\n  avance()"),e=>e.ligne===2);
assert.throws(()=>calcul(studio,"for i in range(32):\n    for j in range(32):\n        gauche()"),/128|actions/);
for(const c of ["while True:", "print(1)", "avance(4); droite()", "avance(i)", "for i in range(3):", "# vide", "a".repeat(3500)]){
  assert.throws(()=>calcul(studio,c),Error,c.slice(0,50));
}
console.log("Orbite · 5 missions, studio, erreurs et limites OK");

const {modeles,lireProjet,trajet,commandes,bilan}=require("../pas-a-pas/atelier-code.js");
const [course,dedale,chasse]=modeles;
const fichier=p=>JSON.stringify({version:1,...p});
for(const p of modeles){
  assert.deepEqual(lireProjet(fichier(p)),p);
  const {images,fini}=calcul(p,p.code);
  assert.equal(fini,true,p.nom);
  assert.equal(bilan(p,images.at(-1),images.length),"");
  const route=trajet(p);
  assert.equal(route[0],p.plan.join("").indexOf("S"));
  assert.equal(route.at(-1),p.plan.join("").indexOf("G"));
  assert.ok(route.length-1<=images.length);
  let cap=0,code="";
  for(const [i,caseSuivante] of route.slice(1).entries()){
    if(caseSuivante===route[i]) continue;
    const vers=[1,7,-1,-7].indexOf(caseSuivante-route[i]);
    assert.ok(vers>=0);
    code+=commandes(cap,vers)+"\n";
    cap=vers;
  }
  assert.ok(calcul(p,code).fini);
}
assert.equal(commandes(0,2),"droite()\ndroite()\navance()");
assert.throws(()=>trajet({...course,limite:15}),/16 actions/);
assert.match(bilan(course,calcul(course,course.code).images.at(-1),19),/drone/);
const vide=["S.....G",...Array(5).fill(".......")];
assert.throws(()=>trajet({...chasse,plan:vide}),/au moins un cristal/);
assert.throws(()=>trajet({...dedale,plan:["S#####G",...Array(5).fill("#######")]}),/impossible/);
const isole={...chasse,plan:["S.....G","#######","....*..",...vide.slice(3)]};
assert.throws(()=>trajet(isole),/impossible/);
assert.deepEqual(lireProjet(fichier(isole)),isole); // Un brouillon inachevé reste récupérable.
for(const erreur of [{version:2},{type:"inconnu"},{plan:["S.....G"]},{code:[]},{nom:"a".repeat(37)},
  {plan:["S.....S",...vide.slice(1)]},{plan:["S..X..G",...vide.slice(1)]},
  {plan:["S.*...G",...vide.slice(1)]},{limite:0},{limite:129},{limite:1.5}]){
  assert.throws(()=>lireProjet(fichier({...course,...erreur})));
}
const brut=lireProjet(fichier({...course,code:"alert(1)",inconnu:"ignoré"}));
assert.ok(!("inconnu" in brut));
assert.throws(()=>calcul(brut,brut.code),/inconnue/);
console.log("Orbite · 3 projets, trajets, limites et fichiers OK");
