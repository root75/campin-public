/* Parcours hors ligne sur les données fictives du tableau. */
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { chromium } = require("playwright");
const sequences = require("../pas-a-pas/sequences.json");

(async()=>{
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM || (fs.existsSync("/usr/bin/chromium") ? "/usr/bin/chromium" : undefined)});
  try {
    const page = await browser.newPage({viewport:{width:1366,height:768}});
    await page.clock.setFixedTime(new Date("2026-12-20T06:00:00Z"));
    page.setDefaultTimeout(4000);
    const erreurs = [];
    page.on("pageerror", e=>erreurs.push(e.message));
    page.on("dialog", d=>d.accept());
    const base = "https://root75.github.io/campin-public/";
    await page.route("**/*",route=>{
      const url = new URL(route.request().url());
      if(!url.href.startsWith(base)) return route.abort();
      const fichier = path.join(__dirname,"..",url.pathname.slice("/campin-public/".length));
      return fs.existsSync(fichier) ? route.fulfill({path:fichier}) : route.abort();
    });
    await page.goto(base+"pas-a-pas/tableau.html");
    await page.waitForSelector("#lignes tr");
    assert.ok((await page.locator("#lignes tr").first().boundingBox()).y < 720);
    assert.ok(await page.isHidden("#bande"));
    await page.click('[data-etat="aide"]');
    assert.equal(await page.locator("#lignes tr").count(),2);
    await page.click('[data-etat="aide"]');
    await page.click(".menu-classe summary");
    await page.getByText("Former des groupes",{exact:true}).click();
    assert.equal(await page.locator(".equipes li").count(),4);
    await page.keyboard.press("Escape");
    await page.click("#autre-seance summary");
    await page.selectOption("#cours","python-1");
    await page.click("#fil");
    if(!await page.locator("#conducteur-details").evaluate(el=>el.open)) await page.click("#conducteur-details summary");
    const atelier = sequences["python-1"].moments.findIndex(m=>m.type==="atelier");
    await page.locator("#conducteur-liste li > button").nth(atelier).click();
    const notes = page.locator("#scene .repere-prof");
    assert.equal(await notes.evaluate(el=>el.open),false);
    assert.match(await page.innerText("#suivi-atelier"),/7 \/ 8.*Mise en commun possible/s);
    assert.doesNotMatch(await page.innerText("#projection"),/Lina|Adam|@arcampin/);
    assert.match(await page.innerText("#seq-chrono"),/reste 10 min/);
    await page.click(".outils-atelier summary");
    assert.match(await page.innerText(".outils-atelier"),/Change une valeur/);
    await notes.locator("summary").click();
    await notes.locator("textarea").fill("Rappel de test");
    await page.click("#seq-tableau");
    assert.ok(await page.isHidden("#conducteur"));
    assert.match(await page.innerText("#fil-actuel"),/blocs 1 à 4[\s\S]*Ensuite/);
    await page.getByText("Vue à projeter",{exact:true}).click();
    assert.ok(await page.isHidden("#lignes"));
    assert.doesNotMatch(await page.innerText("body"),/Lina|Adam|Rappel de test/);
    await page.click(".ecran-classe .btn:not(.vide)");
    await page.waitForSelector("#projection");
    assert.ok(await notes.isHidden());
    await page.click("#seq-tableau");
    assert.ok(await page.isHidden("#lignes"));
    await page.click(".ecran-classe .vide");
    await page.click("#fil-actuel button");
    assert.equal(await notes.evaluate(el=>el.open),false);
    await notes.locator("summary").click();
    await page.waitForFunction(()=>document.querySelector("#scene textarea").value==="Rappel de test");
    await page.click("#seq-suiv");
    assert.equal(await notes.evaluate(el=>el.open),false);
    assert.ok(await page.isHidden("#suivi-atelier"));
    await page.click("#seq-prec");
    assert.deepEqual(await page.evaluate(()=>bilanAtelier({_classes:["1C","1B"],eleves:[
      {classe:"1C",etapes:[false,true,true]}, {classe:"1B",fini:true},
      {classe:"1C",etapes:[true,false,true],erreursIci:3},
      {classe:"1C",atteint:1}]}, "1C",[2,3])),{total:3,finis:1,aides:1,encours:1});
    assert.match(await page.innerText("#seq-ou"),new RegExp((atelier+1)+" / "));
    await page.click("#seq-tableau");
    await page.click("#commandes");
    await page.click("#terminer");
    assert.match(await page.innerText("#bilan"),/2 sur 8[\s\S]*Bloc 6/);
    await page.click("#reprendre-seance");
    assert.ok(await page.isHidden("#bilan"));
    assert.deepEqual(erreurs,[]);
    console.log("Vue en classe, filtre, atelier, reprise et bilan vérifiés.");
  } finally { await browser.close(); }
})().catch(e=>{ console.error(e); process.exitCode=1; });
