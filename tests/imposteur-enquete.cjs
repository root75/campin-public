const assert = require('node:assert/strict');
const fs = require('node:fs');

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
      BLOCS[bloc-1].arrive({zone:document.body,suivi:true,serveur:async()=>r,valeurs:()=>etat,garde:(k,v)=>etat[k]=v});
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
  await clic(/Je peux/,/Rappel/,/Je prépare/,/suivant/,/piège/,/mot de passe/,/Je ne donne/,/suivant/,/piège/,/cadeau/,/Je ne donne/);
  await contient('Validé');
  await page.evaluate(()=>ouvrir(4));
  await clic(/vérifier/,/Changement/,/Je vérifie/);
  await contient('12/12');
  await page.evaluate(()=>ouvrir(4));
  await clic(/Je peux/,/Rappel/,/Je prépare/);
  assert.equal(await page.getByText('Validé').count(),0);
  await clic(/Corriger/,/vérifier/,/Changement/,/Je vérifie/);
  await contient('Validé');
  await contient('12/12');
  const js=fs.readFileSync(chemin+'pas-a-pas/tableau.js','utf8');
  const debut=js.indexOf('if(m.bilanImposteur)');
  await page.addScriptTag({content:'{const m={bilanImposteur:true},box=document.body;'+js.match(/const txt = .*$/m)[0]+js.slice(debut,js.indexOf('(m.lignes||[])',debut))+'}'});
  for(const [i,n] of [5,48,18,0,1,2,1].entries())await page.locator('input').nth(i).fill(String(n));
  await contient('Objectif atteint');
  await contient('Cadeau (2)');
  await page.locator('input').nth(1).fill('47');
  await contient('Encore un effort');
 }finally{await browser.close()}
})();
