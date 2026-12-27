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
