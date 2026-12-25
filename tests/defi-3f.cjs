const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path');
(async()=>{
  const browser=await chromium.launch({...(process.env.CHROME ? {executablePath:process.env.CHROME} : {})});
  try {
    const p=await browser.newPage({viewport:{width:950,height:570}});
    const erreurs=[];
    p.on('pageerror',e=>erreurs.push(e.message));
    await p.route('https://cours.test/**',r=>{
      const u=new URL(r.request().url());
      if(u.pathname==='/defi.js')return r.fulfill({path:path.resolve(__dirname,'../pas-a-pas/defi-3f.js')});
      return r.fulfill({contentType:'text/html',body:'<meta charset="utf-8"><body><script defer data-lecon="'+u.pathname.slice(1)+'" src="/defi.js"></script><div class="page"><header class="entete"></header></div></body>'});
    });
    for(const [cours,a,b] of [['python-carte-voeux',1,2],['labo-07',2,0],['labo-07-revision',2,0],['moteur-du-jeu',0,1],['labo-08',1,2]]){
      await p.goto('https://cours.test/'+cours);
      await p.locator('summary').click();
      if(process.env.CAPTURES)await p.locator('#defi-3f').screenshot({path:path.join(process.env.CAPTURES,cours+'.png')});
      await p.setViewportSize({width:360,height:720});
      assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
      await p.setViewportSize({width:950,height:570});
      assert(await p.locator('#indice').isHidden());
      for(const correct of [a,b]){
        const boutons=p.locator('footer button');
        await boutons.nth((correct+1)%3).click();
        await p.locator('#indice').click();
        assert((await p.locator('#retour').innerText()).length>15);
        await boutons.nth(correct).click();
      }
      if(cours==='moteur-du-jeu'){
        await p.emulateMedia({reducedMotion:'reduce'});
        await p.getByText('Tester y = 0',{exact:true}).click();
        assert.equal(await p.locator('svg text').textContent(),'y = -2');
        if(process.env.CAPTURES)await p.locator('#defi-3f').screenshot({path:path.join(process.env.CAPTURES,'essai.png')});
        await p.getByText('Tester y ≤ 0',{exact:true}).click();
        assert.equal(await p.locator('svg text').textContent(),'y = 0');
        await p.locator('input').fill('5');
        await p.getByText('Tester y = 0',{exact:true}).click();
        assert.equal(await p.locator('svg text').textContent(),'y = 0');
      }
      await p.locator('#suivant').click();
      await p.reload();
      assert.match(await p.locator('summary').innerText(),/RÉUSSIE/);
    }
    await p.goto('https://cours.test/evaluation');
    assert.equal(await p.locator('#defi-3f').count(),0);
    assert.deepEqual(erreurs,[]);
    console.log('5 fiches, mobile, indice après essai, deuxième étape, retour, bilan sans défi : OK');
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
