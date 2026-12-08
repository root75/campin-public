/* Haut du tableau prof (24/11/2026) : trois onglets, « quoi et qui », une bande de cases (séance, mode cours, chat,
   cours collectif), le trésor avec les compteurs. */
const fs=require('node:fs'),assert=require('node:assert/strict');
const js=fs.readFileSync(require.resolve('../pas-a-pas/tableau.js'),'utf8'),html=fs.readFileSync(require.resolve('../pas-a-pas/tableau.html'),'utf8');
const bout=(a,b)=>{const i=js.indexOf(a),j=js.indexOf(b,i);assert.ok(i>=0&&j>i,a);return js.slice(i,j);};
const tete=html.slice(html.indexOf('<header>'),html.indexOf('</header>'));
// Les onglets : dans l'ordre, et plus de lien caché dans « ⚙ Plus ».
const rang=['id="onglet-seance"','id="gestion-classes-lien"','id="gestion-eleves-lien"','id="plus"'].map(x=>tete.indexOf(x));
assert.ok(rang.every((v,k)=>v>=0&&(!k||v>rang[k-1])),'Séance, Cours et classes, Élèves, puis ⚙ Plus');
assert.doesNotMatch(tete,/target="_blank"[^>]*id="gestion-/,'les onglets ne s’ouvrent plus dans un nouvel onglet du navigateur');
// La bande : une case par geste, dans l'ordre de la séance.
// Le bandeau de séance (Vincent, 03/12/2026) précède la bande ; les anciens menus sont repliés entre les deux.
const bd=tete.indexOf('id="bandeau"'),autre=tete.indexOf('id="autre-seance"'),bande=tete.indexOf('id="bande"');
assert.ok(bd>0&&autre>bd&&bande>autre,'bandeau, puis « Revoir une autre leçon… », puis la bande');
for(const id of ['cours','seance','nouvelle','terminer','reprendre-seance','etat-seance'])assert.ok(tete.indexOf('id="'+id+'"')>autre&&tete.indexOf('id="'+id+'"')<bande,id+' replié dans « Revoir une autre leçon ou une ancienne séance »');
assert.doesNotMatch(tete,/id="case-seance"|id="commencer"/,'plus de case Séance ni de bouton « Commencer le cours »');
const cases=['id="case-mode"','id="case-chat"','id="case-collectif"'].map(x=>tete.indexOf(x));
assert.ok(cases.every((v,k)=>v>=0&&(!k||v>cases[k-1])),'mode cours (caché : le cadenas vit dans le bandeau), chat, cours collectif');
assert.match(html,/#bande #case-mode\{display:none!important\}/,'la case Mode cours ne s’affiche plus');
assert.ok(tete.indexOf('id="chat-seance"')>cases[1]&&tete.indexOf('id="seq-etat"')>cases[2]);
assert.doesNotMatch(tete,/id="tresor"|id="titre-classe"/,'le trésor a rejoint les compteurs, la classe n’est plus répétée dans le titre');
// Un seul bouton plein : celui du geste attendu.
const etat=bout('function etatTerminer','$("seance").addEventListener("change", ()=>{etatTerminer()');
assert.match(etat,/\$\("nouvelle"\)\.classList\.add\("vide"\)/,'« Ouvrir pour une classe… » reste en second (bouton vide)');
assert.match(etat,/dessineBandeau\(\);/,'l’état de la séance redessine le bandeau');
// Vincent, 08/12/2026 : plus de bouton « Lancer le cours collectif », doublon du moment 1 du déroulé.
assert.doesNotMatch(bout('function dessineEtatSeq','function repeter'),/b\("Lancer le cours collectif"/,'plus de bouton « Lancer »');
assert.match(bout('function dessineEtatSeq','function repeter'),/else if\(ouverte\) z\.append\(txt\("span","maj","Pour commencer : cliquer le moment 1 du déroulé, plus bas"\)\)/,'le geste, dit en texte');
// Mode cours et chat de la classe de la séance.
const bloc=bout('function dessineBlocSeance','/* Les devoirs Classroom');
assert.match(bloc,/classList\.contains\("vue-onglet"\) \|\| !\$\("bande"\)/,'pas sur les autres onglets (les cartes y gardent le fil du chat), ni sur une page en cache');
assert.match(bloc,/caseModeCours\(c, d, cours\)/,'le cours du mode cours est celui du menu du haut');
assert.match(bout('function caseModeCours','function chargeChat'),/if\(impose && ouverts\.some\(c=>c\.cle === impose\)\)\{ quoi\.value = impose; quoi\.hidden = true; \}/,'… seulement s’il est ouvert à la classe');
assert.match(bloc,/enSeance \? \[\] : classes\.map\(c=>\{ const b = caseChat\(c, d\)/,'séance en cours : le chat de la séance ; sinon l’interrupteur avec durée');
assert.match(bloc,/Number\(m\.jusqua\) > maintenant/,'un mode cours dont l’heure est passée ne s’affiche plus');
assert.match(bloc,/if\(signature !== signatureBloc\)/,'pas de reconstruction toutes les 15 s : un menu de durée ouvert ne se referme pas');
assert.match(bloc,/\$\("chat-classe-fil"\)/,'le fil du chat prend toute la largeur, sous la bande');
assert.match(bout('function dessineChatSeance','function caseChat'),/z\.replaceChildren\(\.\.\.pieces\);\n  dessineBlocSeance\(\);/);
assert.match(bout('function dessineClasses','function caseRecompense'),/signatureBloc = null;.*\n  dessineBlocSeance\(\);/);
// Changer d'onglet ne recharge pas la page : le suivi et le compte des cloches continuent.
const onglets=bout('function montreOnglet','// L\'URL extérieure');
assert.match(onglets,/ev\.preventDefault\(\);montreOnglet\(nom\)/);
assert.match(onglets,/montreOnglet\(parametres\.onglet\);\n  chargeCatalogue\(\);/,'?onglet=classes ouvre l’onglet, et le tableau démarre quand même');
console.log('Haut du tableau : onglets, bande de cases, mode cours et chat de la séance, trésor avec les compteurs.');
