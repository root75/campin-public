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
    const seq=require('../pas-a-pas/sequences.json');
    const catalogue=require('../pas-a-pas/cours.json').cours;
    for(const id of ['moteur-du-jeu','python-carte-voeux']){
      const c=seq[id];
      assert(c.ecransSurPostes);
      const ouverts=c.moments.filter(m=>m.type==='atelier').flatMap(({blocs:[a,b]})=>
        Array.from({length:b-a+1},(_,i)=>a+i));
      assert.deepEqual(ouverts,Array.from({length:catalogue.find(x=>x.id===id).etapes},(_,i)=>i+1));
      assert(!/\.pdf|feuille de révision/i.test(JSON.stringify(c)));
      assert(c.moments.some(x=>x.titre.startsWith('En binôme')));
      assert(c.moments.some(x=>x.type==='vote'));
    }
    for(const [cours,a,b] of [['python-carte-voeux',1,2],['labo-07',2,0],['labo-07-revision',2,0],['moteur-du-jeu',0,1],['labo-08',1,2]]){
      await p.goto('https://cours.test/'+cours);
      assert.match(await p.locator('#fil').innerText(),/FESTIVAL DES JEUX/);
      if(cours==='moteur-du-jeu'||cours==='python-carte-voeux'){
        await p.addScriptTag({path:path.resolve(__dirname,'../pas-a-pas/sequence-eleve.js')});
        await p.evaluate(id=>{
          window.EventSource=undefined;
          window.google={script:{run:{withSuccessHandler(cb){window.piloter=cb;return this;},
            withFailureHandler(){return this;},moment(){}}}};
          window.PasAPasSequence.suivre({cours:id,envoie:()=>{}});
        },cours);
        const moments=seq[cours].moments;
        const passer=m=>p.evaluate(x=>window.piloter(x),{...m,lance:100,n:moments.indexOf(m)+1,total:moments.length,phase:''});
        await passer(moments[0]);
        assert(await p.locator('#seq').isVisible());
        assert(await p.locator('summary').isHidden());
        if(cours==='moteur-du-jeu'){
          await passer(moments.find(m=>m.blocs?.[0]===2));
          assert(await p.locator('summary').isHidden());
        }
        await passer(moments.find(m=>m.titre.startsWith('En binôme')));
        assert.match(await p.locator('#fil').innerText(),/En binôme/);
        assert(await p.locator('summary').isHidden());
        await passer(moments.find(m=>m.blocs?.[0]===(cours==='moteur-du-jeu'?3:1)));
        assert.match(await p.locator('#fil').innerText(),/À toi/);
        assert(await p.locator('summary').isVisible());
      }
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
