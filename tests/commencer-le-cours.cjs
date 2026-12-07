// Le bandeau de séance (Vincent, 03/12/2026) : « juste un bandeau avec les classes devant moi, le mode cours, le cours qui
// suit, et ça démarre la séance ». Avant : classes (plusieurs à la fois), leçon proposée, Cadenas / Libre, Démarrer.
// Pendant : l'état, le cadenas (Libre l'enlève, 🔒 le remet), Passer à…, Terminer. La fiche restée sur l'ancienne leçon
// se couvre et y mène ; « Ouvrir un lien » passe devant.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const lit=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const html=lit('pas-a-pas/tableau.html'),js=lit('pas-a-pas/tableau.js'),eleve=lit('pas-a-pas/sequence-eleve.js');
const bout=(a,b)=>{const i=js.indexOf(a);assert.ok(i>=0,a);return js.slice(i,js.indexOf(b,i));};
assert.doesNotMatch(html,/id="dlg-go"/,'plus de fenêtre « Commencer le cours » : tout est dans le bandeau');
const avant=bout('function bandeauAvant','function bandeauEnCours'),pendant=bout('function bandeauEnCours','async function terminerTout');
assert.match(avant,/BD\.classes = l\.includes\(c\) \? l\.filter\(x=>x!==c\) : l\.concat\(c\)/,'les classes se cochent à plusieurs');
// Cadenas d'accueil (07/12/2026) : toucher la classe, cadenas choisi, la met sur le portail ; décocher ou « Libre » l'en sort.
assert.match(avant,/if\(ajoute && !BD\.libre\) accueillir\(\[c\]\); else if\(!ajoute\) leverAccueil\(\[c\]\);/,'la classe touchée est accueillie');
assert.match(avant,/"🔒 Cadenas", \(\)=>\{ BD\.libre = false; dessineBandeau\(true\); accueillir\(l\); \}/);
const acc=bout('function accueillir','function bandeauAvant');
assert.match(acc,/journeeDeClasse\(Date\.now\(\)\)/,'jamais le soir ni le week-end');
assert.match(acc,/serveurCl\("modeCours", c, "", DUREE_ACCUEIL\)/); assert.match(acc,/!CL\.modes\[c\]\.seance/,'un cadenas de séance n’est jamais levé ici');
assert.match(avant,/etiquette\("Classes devant moi"/);assert.match(avant,/etiquette\("Leçon"/);assert.match(avant,/"🔒 Cadenas"/);assert.match(avant,/"▶ Démarrer"/);
assert.match(avant,/demarrer\(BD\.cours, l, sites === null \? null : \(BD\.libre \|\| !sites\) \? 0 : 1, go\)/,'Cadenas par défaut, Libre = sans cadenas');
assert.match(bout('function leconProposee','function classesEnCours'),/CL\?\.derniers\?\.\[l\[0\]\]/,'la leçon proposée est la dernière de la classe');
assert.match(pendant,/serveurCl\("arreterModeCours", c\)/,'« Libre » enlève le cadenas de toutes les classes du cours');
assert.match(pendant,/serveurCl\("cadenasSonnerie", c, cours\)/,'« 🔒 » le remet jusqu’à la sonnerie');
assert.match(pendant,/"Passer à…"/);assert.match(pendant,/"▶ Passer à " \+ court\(BD\.vers\)/);assert.match(pendant,/terminerTout\(enc, cours\)/);
assert.match(bout('async function demarrer','function bandeauAvant'),/ouvrirPour\(cours, classes\.slice\(\), \{ cadenas, bouton:b \}\)/,'même chemin que « Ouvrir pour une classe »');
assert.match(js,/bandeauSuitLaSeance\(\);/,'à l’ouverture, le bandeau montre la leçon qui tourne');
assert.match(eleve,/suite\(m && m\.suite\);/,'la fiche lit « suite » dans moment()');
assert.match(eleve,/a\.target = "_top";/,'le lien sort du cadre Apps Script');
assert.match(eleve,/\.sq-suite\{position:fixed;inset:0;z-index:60;/,'le voile couvre l’ancienne fiche');
assert.match(eleve,/\.sq-lien\{position:fixed;left:12px;bottom:12px;z-index:61;/,'« Ouvrir un lien » passe devant le voile (Vincent : priorité au lien)');
// Vincent, 03/12/2026 : 2F seule démarrée, la 2E restée dans « Voir aussi » apparaissait au chat, au lien et au tirage.
assert.match(bout('async function demarrer','function bandeauAvant'),/classesVues = classes\.slice\(1\);/,'Démarrer remplace « Voir aussi » par les classes choisies');
assert.match(bout('function classesDevant','const modesValides'),/const enc = classesEnCours\(\);\n\s+return enc\.length \? enc :/,'pendant une séance : les classes dont la séance tourne');
assert.match(bout('function dessineBlocSeance','const signature'),/classesDevant\(\)\.filter\(c=>CL\.classes\[c\]\)/,'chat, lien, cadenas : les classes devant moi');
assert.match(js,/const classesTirage = \(\) => classesDevant\(\);/,'le tirage aussi');
console.log('Bandeau de séance, passer à une autre leçon : vérifié.');
