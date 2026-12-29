const assert = require('node:assert/strict');
const fs = require('node:fs');

const {formative}=require('../messagerie-3-imposteur/pas-a-pas/fiche.js');
assert.equal(formative([]),null);
for(let masque=0;masque<32;masque++){
 const essai=[0,1,2,3].map(i=>[!!(masque&(1<<i)),false,i===3 && !!(masque&16)]);
 assert.ok(formative(essai).startsWith('Formative '+(masque.toString(2).split('1').length-1)+'/5'));
}
const chemin = __dirname+'/../';
const seq = require('../pas-a-pas/sequences.json')['messagerie-3-imposteur'];
assert.equal(seq.moments.reduce((total,m)=>total+m.min,0),50);
assert.deepEqual(seq.moments.filter(m=>m.blocs).map(m=>m.blocs[0]),[1,2,3,4]);
// Les tests Node du dépôt tournent sans navigateur. Lancer avec --chromium pour le parcours interactif.
if(process.argv.includes('--chromium')) (async()=>{
 const {chromium}=require('playwright');
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM || '/usr/bin/chromium',args:['--no-sandbox']});
 try{
  const page=await browser.newPage();
  page.setDefaultTimeout(2000);
  await page.addScriptTag({path:chemin+'messagerie-3-imposteur/pas-a-pas/fiche.js'});
  await page.evaluate(()=>{
    const etat={};
    window.ouvrir=(bloc,r)=>{
      document.body.innerHTML=BLOCS[bloc-1].avant;
      document.querySelector('[data-juge]').addEventListener('exercice-reussi',()=>document.body.append('Validé'));
      BLOCS[bloc-1].arrive({zone:document.body,suivi:true,serveur:async(n,c,e)=>{if(n==='noter') {if(e.etape===4) window.cote=e; else window.collectif=e;} else return r;},valeurs:()=>etat,garde:(k,v)=>etat[k]=v});
    };
  });
  const clic=async(...labels)=>{for(const name of labels)await page.getByRole('button',{name}).click()};
  const contient=async s=>assert.ok((await page.locator('body').innerText()).includes(s),s);
  await page.evaluate(()=>ouvrir(2,null));
  await clic(/toujours rien/,/Professeur/,/Je peux/,/Rappel/,/Je prépare/);
  await contient('Validé');
  await page.evaluate(()=>ouvrir(2,{adresse:'test@example.org'}));
  await clic(/Analyser/);
  await contient('Vérifie le nom');
  await page.locator('input').fill(await page.evaluate(()=>repereJeu('test@example.org').slice(-4)));
  await clic(/Analyser/,/vérifier/,/Changement/,/Je vérifie/);
  await contient('Carte prévue');
  await page.evaluate(()=>ouvrir(3));
  await contient('Comment gagner tes 5 points');
  await contient('Ton premier essai compte');
  await clic(/Je peux/,/prendre ta farde/,/Valider le surlignage/,/Je prépare/,/suivant/,/piège/,/mot de passe/,/Valider le surlignage/,/Je ne donne/,/suivant/,/piège/,/gagné une console/,/Donne ton adresse/,/Valider le surlignage/,/Je ne donne/);
  await contient('Validé');
  await page.evaluate(()=>ouvrir(4));
  await clic(/vérifier/,/autre entrée/,/Valider le surlignage/,/Je vérifie/);
  await contient('12/12');
  await page.evaluate(()=>ouvrir(4));
  await clic(/Je peux/,/Préviens les autres/,/Valider le surlignage/,/Je prépare/);
  assert.equal(await page.getByText('Validé').count(),0);
  await clic(/Corriger/,/vérifier/,/autre entrée/,/Valider le surlignage/,/Je vérifie/);
  await contient('Validé');
  await contient('12/12');
  await contient('Formative 5/5');
  await contient('Expert');
  await contient('Persévérance');
  assert.equal(await page.evaluate(()=>collectif.reponse),'Bouclier 111111111111');
  assert.deepEqual(await page.evaluate(()=>[cote.type,cote.etape,cote.reponse.startsWith('Formative 5/5')]),['phrase',4,true]);
  const js=fs.readFileSync(chemin+'pas-a-pas/tableau.js','utf8');
  await page.evaluate(()=>{
    document.body.innerHTML='<input id="cours" value="messagerie-3-imposteur"><section class="panneau"><div id="avis"></div></section>';
  });
  await page.addScriptTag({content:'{const $=id=>document.getElementById(id),nom=x=>x;'+js.match(/const txt = .*$/m)[0]+js.slice(js.indexOf('function phrasesLibres('),js.indexOf('let numeroChargement='))+';phrasesLibres([{email:"Exemple",phrases:{4:cote.reponse}}]);}'});
  assert.equal(await page.locator('#cotes-formatives li').isVisible(),false);
  await page.locator('#cotes-formatives summary').click();
  await contient('Exemple — Formative 5/5');
  await page.evaluate(()=>document.body.replaceChildren());
  const debut=js.indexOf('if(m.bilanImposteur)');
  await page.addScriptTag({content:'{const dernieresDonnees={eleves:[{phrases:{3:collectif.reponse}}]},m={bilanImposteur:true},box=document.body;'+js.match(/const txt = .*$/m)[0]+js.slice(debut,js.indexOf('(m.lignes||[])',debut))+'}'});
  await clic(/Actualiser le bouclier/);
  assert.equal(await page.locator('progress').evaluate(p=>p.value),100);
  await page.locator('summary').click();
  for(const [i,n] of [5,48,18,0,1,2,1].entries())await page.locator('input').nth(i).fill(String(n));
  await contient('Objectif atteint');
  await contient('Cadeau (2)');
  await page.locator('input').nth(1).fill('47');
  await contient('Encore un effort');
 }finally{await browser.close()}
})();
