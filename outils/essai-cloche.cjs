/* Le vrai moteur avec un serveur simulé. Chaque réponse est libérée par le test. */
const assert=require("node:assert/strict"),path=require("node:path"),fs=require("node:fs");
const { chromium }=require("playwright");
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM || (fs.existsSync("/usr/bin/chromium")?"/usr/bin/chromium":undefined)});
  try{
    const p=await browser.newPage();
    p.setDefaultTimeout(3000);
    const erreurs=[];
    p.on("pageerror",e=>erreurs.push(e.stack));
    await p.route("**/*",route=>route.fulfill({contentType:"text/html",body:'<div id="bloc"></div><p id="qui"></p><p id="pied"></p><button id="memo-btn"></button><section id="aide"><button id="aide-btn">🔔</button><p id="aide-texte"></p></section>'}));
    await p.goto("https://exemple.invalid/");
    await p.evaluate(()=>{
      Object.assign(window,{COURS:"exemple",BLOCS:[{titre:"Essai"}],PRESENTATION:"missions",appels:[]});
      function pont(ok,ko){
        return {withSuccessHandler:f=>pont(f,ko),withFailureHandler:f=>pont(ok,f),
          etat(){},noter(c,e){ appels.push({ok,ko,e}); },motAide(c,n,t){ok(true);}};
      }
      window.google={script:{run:pont()}};
    });
    for(const f of ["cloche.js","blocs.js"]) await p.addScriptTag({path:path.join(__dirname,"../pas-a-pas",f)});
    assert.deepEqual(erreurs,[]);
    const btn=p.locator("#aide-btn"), message=p.locator("#aide-texte");
    await btn.click();
    assert.ok(await btn.isDisabled());
    assert.match(await message.innerText(),/Envoi/);
    await p.evaluate(()=>appels[0].ok());
    assert.match(await message.innerText(),/envoyée/);
    await p.fill(".cloche-mot input","Je cherche le bouton");
    await p.click(".cloche-mot form button");
    assert.match(await p.innerText(".cloche-note"),/Je cherche/);
    await btn.click();
    await p.evaluate(()=>appels[1].ko());
    assert.match(await message.innerText(),/non confirmé/);
    await btn.click();
    await p.evaluate(()=>appels[2].ok());
    assert.match(await message.innerText(),/retirée/);
    await btn.click();
    await p.evaluate(()=>appels[3].ko(new Error("réseau")));
    assert.match(await p.innerText("#aide"),/non transmise/);
    assert.deepEqual(await p.evaluate(()=>appels.map(a=>a.e.type)),["aide","aide-fin","aide-fin","aide"]);
    assert.deepEqual(erreurs,[]);
    console.log("Appel, confirmation, précision, retrait, nouvelle tentative et échec vérifiés.");
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
