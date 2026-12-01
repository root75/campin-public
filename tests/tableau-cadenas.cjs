/* Le cadenas du mode cours part avec la séance (Vincent, 01/12/2026) : le choix se fait dans « Ouvrir le cours »,
   et seul un cours dont les sites sont listés (pas-a-pas/sites.json) le reçoit. */
const fs=require('node:fs'),assert=require('node:assert/strict');
const js=fs.readFileSync(require.resolve('../pas-a-pas/tableau.js'),'utf8'),html=fs.readFileSync(require.resolve('../pas-a-pas/tableau.html'),'utf8');
const bout=(a,b)=>{const i=js.indexOf(a),j=js.indexOf(b,i);assert.ok(i>=0&&j>i,a);return js.slice(i,j);};
// Le dialogue : une ligne cachée tant que le serveur ne dit pas quels cours ont leur liste, quatre choix, 1 heure d'abord.
const dlg=html.slice(html.indexOf('<dialog id="dlg">'),html.indexOf('</dialog>',html.indexOf('<dialog id="dlg">')));
assert.match(dlg,/id="dlg-cadenas-ligne" hidden/,'ligne cachée par défaut : un serveur antérieur ne change rien');
assert.deepEqual([...dlg.matchAll(/<option value="(\d)">/g)].map(m=>m[1]),['1','2','3','0'],'1, 2, 3 heures de cours, puis « pas de cadenas »');
assert.ok(dlg.indexOf('id="dlg-chat"')<dlg.indexOf('id="dlg-cadenas"')&&dlg.indexOf('id="dlg-cadenas"')<dlg.indexOf('value="ok"'),'après le chat, avant « Ouvrir »');
// Le réglage : rien sans « listes » ; cours sans liste = choix grisé sur « pas de cadenas », et la raison est écrite.
const reglage=bout('function reglageCadenas','function etatTerminer');
assert.match(reglage,/ligne\.hidden=note\.hidden=!listes/);
assert.match(reglage,/sel\.disabled=!connu;sel\.value=connu\?"1":"0"/);
assert.match(reglage,/ses sites ne sont pas encore listés/);
assert.match(bout('$("nouvelle").addEventListener','function reglageCadenas'),/reglageCadenas\(\);/,'réglé à chaque ouverture du dialogue');
// L'envoi : le nombre d'heures part avec les deux gestes, jamais « undefined » ; puis le tableau relit les cadenas.
const envoi=bout('$("dlg").addEventListener("close"','/* ===== Mode séquence');
assert.match(envoi,/\$\("dlg-cadenas-ligne"\)\.hidden\?Number\(\$\("dlg-cadenas"\)\.value\):null/);
assert.match(envoi,/serveur\("nouvelleSeance",cours,c,sansChat,cadenas\)/);
assert.match(envoi,/serveur\("ouvrirSeances",cours,choix,sansChat,cadenas\)/);
assert.match(envoi,/affiche\(l\);\s*chargeClasses\(\);/);
// Un cours sans ligne dans sites.json ne reçoit pas le cadenas : ce n'est pas une faute (un cours tout neuf), on le dit.
const sites=JSON.parse(fs.readFileSync(require.resolve('../pas-a-pas/sites.json'),'utf8')).cours;
const cours=JSON.parse(fs.readFileSync(require.resolve('../pas-a-pas/cours.json'),'utf8')).cours.map(c=>c.id);
const sans=cours.filter(c=>!Object.prototype.hasOwnProperty.call(sites,c));
console.log('Cadenas à l’ouverture : choix dans le dialogue, envoi au serveur. '+(cours.length-sans.length)+' cours sur '+cours.length+' ont leur liste de sites'+(sans.length?' ; sans cadenas automatique : '+sans.join(', '):'')+'.');
