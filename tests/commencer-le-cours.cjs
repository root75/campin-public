// « ▶ Commencer le cours » et « ▶ Passer à… » (Vincent, 03/12/2026) : la classe d'abord (plusieurs à la fois), la leçon
// proposée ; une leçon déjà en cours propose la suivante ; la fiche restée sur l'ancienne leçon se couvre et y mène.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const lit=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const html=lit('pas-a-pas/tableau.html'),js=lit('pas-a-pas/tableau.js'),eleve=lit('pas-a-pas/sequence-eleve.js');
for(const id of ['commencer','dlg-go','go-classes','go-prop','go-cours','go-autre','go-sans','go-ok'])assert.match(html,new RegExp('id="'+id+'"'),id);
assert.match(js,/GO\.classes=GO\.classes\.includes\(c\)\?GO\.classes\.filter/,'les pastilles de classe se cochent à plusieurs');
assert.match(js,/d\.active===true\)\{\s*const k=communs\.indexOf\(d\.cours\), apres=communs\[k\+1\]/,'leçon en cours : la suivante est proposée');
assert.match(js,/"▶ Passer à "\+court\(GO\.cours\)/,'le bouton dit « Passer à »');
assert.match(js,/ouvrirPour\(GO\.cours,GO\.classes\.slice\(\),\{cadenas,bouton:\$\("commencer"\)\}\)/,'même chemin que « Ouvrir pour une classe »');
assert.match(eleve,/suite\(m && m\.suite\);/,'la fiche lit « suite » dans moment()');
assert.match(eleve,/a\.target = "_top";/,'le lien sort du cadre Apps Script');
assert.match(eleve,/\.sq-suite\{position:fixed;inset:0;z-index:60;/,'le voile couvre l’ancienne fiche');
assert.match(eleve,/\.sq-lien\{position:fixed;left:12px;bottom:12px;z-index:61;/,'« Ouvrir un lien » passe devant le voile (Vincent : priorité au lien)');
console.log('Commencer le cours, passer à une autre leçon : vérifié.');
