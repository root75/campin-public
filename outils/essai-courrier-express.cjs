// node outils/essai-courrier-express.cjs · Exercices sur fichiers locaux, aucune requête vers Outlook.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const base = 'https://root75.github.io/campin-public/';
(async () => {
  const b = await chromium.launch({executablePath:process.env.CHROMIUM || undefined});
  try {
    for(const width of [1100,375]){
      const p=await b.newPage({viewport:{width,height:820}});
      const erreurs=[];
      p.on('pageerror',e=>erreurs.push(e.message));
      p.setDefaultTimeout(3500);
      await p.route('**/*',r=>{
        const url=r.request().url();
        if(!url.startsWith(base)) return r.abort();
        const rel=new URL(url).pathname.slice('/campin-public/'.length);
        const file=path.resolve(__dirname,'..',rel,rel.endsWith('/')?'index.html':'');
        if(!fs.existsSync(file)){erreurs.push(rel);return r.abort()}
        return r.fulfill({path:file});
      });
      const clic=regex=>p.getByRole('button',{name:regex}).click();
      const suite=()=>clic(/Mission suivante|Voir mon bilan/);
      const largeur=async()=>assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'débordement '+width);
      await p.goto(base+'jeux/courrier-express/');
      await largeur();
      await clic(/Un courriel/); await suite();
      await clic(/Je laisse le fichier/); await suite();
      const envoi=()=>clic(/Simuler/);
      const testCci=async(champ)=>{
        for(const [nom,v] of Object.entries({Moi:'À',Lina:'Cci','Noé':champ})) await p.getByLabel(nom,{exact:false}).first().selectOption(v);
        await envoi();
      };
      await envoi();
      assert.equal(await p.locator('select:invalid').count(),3);
      await testCci('Cc'); await largeur();
      assert.match(await p.locator('article').innerText(),/Noé/);
      await suite();await clic(/Je rouvre/);await suite();await clic(/Je réponds à Lina/);await suite();
      assert.match(await p.locator('h2').innerText(),/4 \/ 5/);
      await clic(/Reprendre mes erreurs/);
      await testCci('Cci');
      assert.doesNotMatch(await p.locator('article').innerText(),/Noé/);
      await suite();
      assert.match(await p.locator('h2').innerText(),/5 \/ 5/);
      await clic(/Rejouer les cinq/);
      assert.match(await p.locator('#compteur').innerText(),/1 \/ 5/);
      await p.goto(base+'revisions/je-revise/?cours=messagerie-2-1re#quiz');
      for(let i=0;i<6;i++){
        await p.locator('#quiz button[data-k="0"]').click();
        await clic(/Question suivante|Voir mon score/);
      }
      assert.equal(await p.locator('.score').innerText(),'6 / 6');
      await clic(/Réviser avec les cartes/);
      await p.locator('#carte-retourne').click();await p.locator('#carte-apres').click();
      assert.equal(await p.locator('#carte-n').innerText(),'2 / 6');
      await p.locator('#t-resume').click();
      await p.getByText('Faire les mots croisés').click();
      await p.waitForURL(/mots-croises/);
      await p.getByText(/Le titre du courriel/).first().waitFor();
      assert.deepEqual(erreurs,[]);
      console.log(width+' px · Cc visible, Cci caché, reprise des erreurs, quiz, cartes, grille OK');
      await p.close();
    }
  } finally {await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
