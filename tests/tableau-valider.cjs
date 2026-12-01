/* « ✓ Valider » au tableau prof (Vincent, 01/12/2026) : le professeur valide lui-même les étapes 1 à N d'un élève
   (il bute sur une preuve alors que le geste est fait ; le cours a été refondu). Le serveur, le vrai tableau et la
   vraie fiche sont essayés ensemble dans campin-pedagogique (outils/pas-a-pas/essai-valider.cjs). */
const fs=require('node:fs'),assert=require('node:assert/strict');
const js=fs.readFileSync(require.resolve('../pas-a-pas/tableau.js'),'utf8'),html=fs.readFileSync(require.resolve('../pas-a-pas/tableau.html'),'utf8'),blocs=fs.readFileSync(require.resolve('../pas-a-pas/blocs.js'),'utf8');
const bout=(src,a,b)=>{const i=src.indexOf(a),j=src.indexOf(b,i);assert.ok(i>=0&&j>i,a);return src.slice(i,j);};
const ligne=bout(js,'vus.forEach(e=>{','const h = td("hum"');
assert.match(ligne,/boutonValider\(e, d, /,'un bouton sur chaque ligne');
const b=bout(js,'function boutonValider','function annonceValidation');
assert.match(b,/typeof google\.script\.run\.validerEleve !== "function"/,'serveur antérieur : pas de bouton');
assert.match(b,/peutReprendre\)\) return null/,'séance terminée : pas de bouton');
assert.match(b,/if\(e\.fini \|\| e\.atteint >= n\) return null/,'élève qui a fini : pas de bouton');
assert.match(b,/validerEleve\(cours, e\.email, seance\.debut, bloc\)/);
assert.match(b,/e\._seance \|\| choisie\(\)/,'« Voir aussi » : la séance de SA classe');
const a=bout(js,'function annonceValidation','function choisirValidation');
assert.match(a,/\$\("chiffres"\)\.before\(z\)/,'le bandeau est hors de la ligne : il survit au rafraîchissement');
assert.match(a,/recharger sa page \(touche F5\)/,'ce qu’il reste à dire à l’élève');
const f=bout(js,'function choisirValidation','const DEMO_VALIDEES');
assert.match(f,/createElement\("dialog"\)/,'une fenêtre : le tableau se redessine toutes les 15 s');
assert.match(f,/length:n-fait/,'seulement les étapes pas encore validées');
assert.match(f,/sans preuve/);assert.match(f,/Recommencer/,'le retour en arrière est dit');
assert.match(js,/\(e\.parProf\|\|\[\]\)\.includes\(i\+1\)/,'barre : les étapes validées par le professeur');
assert.match(html,/\.barre span\.prof\{/,'hachurées, pour ne pas les confondre avec une preuve réussie');
// La fiche de l'élève : elle avance quand l'état de la cloche dit « valide », sans jamais reculer.
const v=bout(blocs,'function valideParProf','/* Redessine');
assert.match(v,/if\(n<=etat\.atteint\) return;/,'ne recule pas');
assert.match(v,/etat\.cases\[k\] = true/,'cours à cases : les cases se cochent');
assert.match(blocs,/if\(r && r\.valide\) valideParProf\(r\.valide\);/,'lu avec l’état de la cloche, sans appel de plus');
console.log('Tableau : « ✓ Valider » — bouton par ligne, fenêtre, bandeau, barre hachurée, fiche qui avance.');
