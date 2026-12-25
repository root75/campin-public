const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path');
(async()=>{
  const browser=await chromium.launch(process.env.CHROME ? {executablePath:process.env.CHROME} : {});
  try {
    const p=await browser.newPage({viewport:{width:740,height:460}});
    const erreurs=[];
    p.on('pageerror',e=>erreurs.push(e.message));
    p.setDefaultTimeout(4000);
    await p.route('https://cours.test/**',r=>r.fulfill({contentType:'text/html',body:'<meta charset="utf-8"><body data-jdc-eleve="jour">'+
      (r.request().url().endsWith('libre')?'<details><summary>Menu</summary><div class="campin-menu-liens"></div></details>':
      '<nav aria-label="Outils du cours">Séance en cours · <a target="_blank" rel="noopener" href="https://classroom.google.com/">Classroom · Mes devoirs</a></nav>')+
      '<div class="page"><header></header><input value="Essai en cours"></div></body>'}));
    for(const mode of ['libre','cadenas']){
      await p.goto('https://cours.test/'+mode);
      await p.addScriptTag({path:path.resolve(__dirname,'../pas-a-pas/sequence-eleve.js')});
      await p.evaluate(()=>{
        window.EventSource=undefined;
        window.google={script:{run:{withSuccessHandler(cb){
          return {withFailureHandler(echec){
            return {moment(){window.diffusion=cb;},
              relireJournalDuJour(id){
                if(id!=='moteur-du-jeu')throw Error('Mauvais cours');
                if(window.panne)echec();else cb(window.jdc);
              }};
          }};
        }}}};
        window.PasAPasSequence.suivre({cours:'moteur-du-jeu',envoie:()=>{}});
      });
      const lire=async()=>{
        if(mode==='libre')await p.locator('summary').click();
        await p.locator('button.sq-lire-jdc').first().click();
      };
      await lire();
      assert.match(await p.locator('dialog').innerText(),/Aucun journal/);
      await p.keyboard.press('Escape');
      await p.evaluate(()=>{window.panne=true;});
      await lire();
      assert.match(await p.locator('dialog').innerText(),/indisponible/);
      await p.getByText('Retour au cours').click();
      await p.evaluate(()=>{window.panne=false;window.jdc={texte:'Tester la chute dans TurboWarp. <b>Essai</b>'};});
      await lire();
      const dlg=p.locator('#sq-relecture');
      assert.match(await dlg.innerText(),/Tester la chute/);
      assert.equal(await dlg.locator('b').count(),0);
      assert.equal(await p.locator('#sq-journal').count(),0);
      await p.evaluate(id=>window.diffusion({type:'atelier',journal:{id,texte:'Nouvelle consigne'}}),mode);
      await dlg.waitFor({state:'hidden'});
      assert(await p.locator('#sq-journal button').isDisabled());
      assert.equal(await p.locator('.page input').inputValue(),'Essai en cours');
    }
    assert.deepEqual(erreurs,[]);
    console.log('JDC : menu normal et sous cadenas, absence, panne, relecture, priorité automatique et saisie préservée.');
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
