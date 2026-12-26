// Essai local, sans compte ni serveur. node outils/essai-escales.cjs
const assert = require("node:assert/strict");
const path = require("node:path");
const { chromium } = require("playwright");
const racine = path.resolve(__dirname, ".."), base = "https://root75.github.io/campin-public/";
(async () => {
  const b = await chromium.launch();
  try {
    const p = await b.newPage({ viewport: {width:1366,height:768} });
    p.setDefaultTimeout(5000);
    const erreurs = [];
    p.on("pageerror", e => erreurs.push(e.message));
    await p.route("**/*", r => {
      const url = r.request().url();
      if(!url.startsWith(base)) return r.abort();
      const f = path.resolve(racine, new URL(url).pathname.slice("/campin-public/".length));
      if(!f.startsWith(racine + path.sep) || !require("fs").existsSync(f)) return r.abort();
      return r.fulfill({ path:f });
    });
    await p.addInitScript(() => { localStorage.setItem("plateau-essai-prof","1"); });
    const demo = base + "plateau/index.html";
    await p.goto(demo);
    await p.getByText("Essayer les 7 escales",{exact:false}).click();
    const carnet = p.locator("#sq-pl .pl-escales");
    await p.locator("#sq-pl .pl-escale[data-escale=\"0\"]").first().click();
    assert.ok(await carnet.evaluate(d=>d.open));
    const cliquer = t => carnet.getByRole("button",{name:t,exact:true}).click();
    const nav = carnet.locator(".pl-esc-nav button");
    assert.equal(await nav.count(),7);
    await cliquer("18");
    assert.equal(await carnet.locator(".pl-esc-ok").count(),0);
    await cliquer("32");
    await nav.nth(1).click(); await cliquer("Regarde les symboles deux par deux.");
    await nav.nth(2).click(); await cliquer("13");
    await nav.nth(3).click(); await cliquer("Cacher sans chrono"); await cliquer("🍎 Pomme");
    await nav.nth(4).click(); await cliquer("Je vois trois paires, donc 3 × 2.");
    await nav.nth(5).click();
    await cliquer("Haut"); await cliquer("Droite");
    assert.match(await carnet.locator(".pl-esc-retour").innerText(),/Rocher/);
    if(process.argv[2]) await carnet.screenshot({path:process.argv[2]+"/robot.png"});
    await p.keyboard.press("ArrowUp"); await p.keyboard.press("ArrowRight"); await p.keyboard.press("ArrowRight");
    await nav.nth(6).click(); await cliquer("🟡 🔴 🔵");
    assert.match(await carnet.locator("summary").innerText(),/7 \/ 7/);
    await nav.nth(0).click(); await cliquer("32");
    assert.equal(await carnet.locator(".pl-esc-ok").count(),7);
    await nav.nth(3).click(); await cliquer("8 secondes");
    await carnet.getByText("🍎 Pomme").waitFor({timeout:11000});
    await cliquer("🍎 Pomme");
    await cliquer("Retour à l’entraide");
    assert.equal(await carnet.evaluate(d=>d.open),false);
    assert.equal(await p.evaluate(()=>localStorage.getItem("plateau-essai-60")),null);
    await p.goto(demo); await p.getByText("Voir le cap des 80 %",{exact:false}).click();
    const cap=p.locator(".pl-cap");
    await cap.waitFor();
    assert.match(await cap.innerText(),/Victoire collective/);
    assert.equal(await cap.locator("progress").getAttribute("value"),"9");
    if(process.argv[2]) await p.screenshot({path:process.argv[2]+"/tableau.png"});
    assert.equal(await p.evaluate(()=>localStorage.getItem("plateau-essai-60")),null);
    // Chaque joueur ne compte qu'une fois, quel que soit son nombre de réussites.
    for(const [presents,n,ok] of [[0,0,false],[5,3,false],[5,4,true],[21,16,false],[21,17,true]]){
      await p.evaluate(([presents,n])=>{
        const serveur = async () => ({ id:"t", cases:60, pions:[{p:"🦊",c:51}], presents,
          fil:Array.from({length:n},()=>({prenom:"Camille",n:7,t:1})) });
        Plateau.tableau({classes:["Essai"],serveur,erreur:e=>{throw e;}});
      },[presents,n]);
      await p.locator(".pl-plateau").waitFor();
      assert.equal(await p.locator(".pl-cap-ok").count(),Number(ok));
      assert.equal(await p.locator(".pl-escale").count(),7);
      if(!presents) assert.equal(await cap.count(),0);
      else assert.equal(await cap.locator("progress").getAttribute("value"),String(n));
    }
    // Même si le plateau est encore ouvert, les postes reçoivent le JDC après la pause.
    await p.evaluate(() => {
      window.$ = id => document.getElementById(id);
      window.txt = (tag,cls,t) => {const e=document.createElement(tag);e.className=cls||"";e.textContent=t||"";return e};
      window.SUIVI = true;
      window.classesEnCours = () => ["1C","1D"];
      window.ordres = [];
      window.google = {script:{run:{
        journalDeClasse(){},
        withSuccessHandler(ok){ return {withFailureHandler(ko){return {
          journalDeClasse(){ok({"1C":{texte:"Apporter sa feuille de révision."}})},
          arreterPlateau(...args){
            ordres.push(["pause",...args]);
            if(window.panne) ko("indisponible"); else window.finPause=ok;
          },
          journalSurPostes(cls){ordres.push(["journal",cls]);ok(cls)}
        }}}}
      }}};
      window.erreur = () => {};
    });
    await p.addScriptTag({url:base+"pas-a-pas/rituel.js"});
    await p.evaluate(()=>Rituel.tour());
    await p.evaluate(()=>Rituel.ouvreFin());
    assert.match(await p.locator("#rituel-fin").innerText(),/journal papier/);
    assert.equal(await p.locator("#pl-ensemble").count(),0);
    assert.deepEqual(await p.evaluate(()=>ordres),[["pause",["1C"]]]);
    await p.evaluate(()=>window.finPause(true));
    assert.deepEqual(await p.evaluate(()=>ordres),[["pause",["1C"]],["journal",["1C"]]]);
    await p.evaluate(()=>Rituel.ouvreFin("journal"));
    assert.equal(await p.evaluate(()=>ordres.length),2);
    await p.evaluate(()=>{window.panne=true; Rituel.ouvreFin()});
    await p.getByText(/Envoi aux postes non confirmé/).waitFor();
    assert.equal(await p.evaluate(()=>ordres.length),3);
    await p.evaluate(()=>{ window.classesEnCours = () => []; Rituel.ouvreFin(undefined,true) });
    assert.equal(await p.evaluate(()=>ordres.length),3);
    assert.deepEqual(erreurs,[]);
    console.log("Sept escales, clavier, chrono, aide, seuil de 80 % et démos isolées OK");
  } finally { await b.close(); }
})().catch(err=>{ console.error(err); process.exitCode=1; });
