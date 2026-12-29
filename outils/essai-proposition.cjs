// node outils/essai-proposition.cjs avec Playwright. Aucun accès aux services de l’école.
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const {chromium}=require("playwright");
const racine=path.resolve(__dirname,".."), site="https://root75.github.io/campin-public/";

const pageOutils=`<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<body><div id="minute-curiosite" data-enseignants hidden></div>
${["decouvertes","outils-curieux","curiosite"].map(f=>`<script defer src="../portail/${f}.js"></script>`).join("")}</body></html>`;

(async()=>{
  const nav=await chromium.launch();
  try{
    const p=await nav.newPage({viewport:{width:375,height:800}});
    const erreurs=[], envois=[];
    p.setDefaultTimeout(5000);
    p.on("pageerror",e=>erreurs.push(e.message));
    await p.route("**/*",route=>{
      const req=route.request(), url=req.url().split("?")[0];
      if(req.method()!=="GET") envois.push(req.method());
      if(!url.startsWith(site))return route.abort();
      // « Le coin des enseignants » ne porte plus « Curieux de tout » ni ses outils (Vincent, 29/12/2026). Les outils de
      // classe vivent encore dans la vue professeur du portail : l'essai les monte sur une page à lui, sans serveur.
      if(url===site+"essai-outils-prof/")return route.fulfill({contentType:"text/html",body:pageOutils});
      const f=path.resolve(racine,url.slice(site.length)+(url.endsWith("/")?"index.html":""));
      if(!f.startsWith(racine+path.sep)||!fs.existsSync(f))return route.abort();
      return route.fulfill({path:f});
    });
    const el=id=>p.locator("#"+id);
    await p.goto(site+"je-m-occupe/");
    assert.equal(await el("exporterDessin").count(),0);
    await p.addInitScript(()=>{
      if(location.pathname.includes("je-m-occupe")) window.google={script:{run:{}}};
    });
    await p.reload();
    await p.getByRole("button",{name:/Pixel mystère/}).click();
    assert.ok(await el("proposition").isHidden());
    await el("creer").click();
    await el("proposition").locator("summary").click();
    await el("exporterDessin").click();
    assert.match(await el("etatDessin").textContent(),/pixel/);
    const pixels=el("grille").locator("button");
    for(const i of [0,21,63,18])await pixels.nth(i).click();
    await el("annuler").click();
    await el("titreDessin").fill("Le ciel");
    await el("questionDessin").fill("Combien d’étoiles ?");
    await el("pisteDessin").fill("https://exemple.invalid");
    await el("exporterDessin").click();
    assert.match(await el("etatDessin").textContent(),/sans lien/);
    await el("pisteDessin").fill("Trois étoiles, dont deux dans les coins.");
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    const [f]=await Promise.all([p.waitForEvent("download"),el("exporterDessin").click()]);
    assert.equal(f.suggestedFilename(),"decouverte.json");
    const fichier=await f.path(), dessin=JSON.parse(fs.readFileSync(fichier,"utf8"));
    assert.deepEqual(dessin,{pixels:"1"+"0".repeat(20)+"1"+"0".repeat(41)+"1",
      titre:"Le ciel",question:"Combien d’étoiles ?",piste:"Trois étoiles, dont deux dans les coins."});
    await el("rejouer").click();
    assert.ok(await el("proposition").isHidden());
    assert.equal(await el("titreDessin").inputValue(),"");
    await p.goto(site+"essai-outils-prof/");
    await el("infos").locator("summary").first().click();
    await el("proposition").locator("summary").first().click();
    await el("fichier").setInputFiles({name:f.suggestedFilename(),mimeType:"application/json",buffer:fs.readFileSync(fichier)});
    await p.getByText(/Proposition importée/).waitFor();
    await el("relireCarte").click();
    assert.equal(await el("luTitre").textContent(),dessin.titre);
    assert.equal(await el("luQuestion").textContent(),dessin.question);
    assert.equal(await el("luPiste").textContent(),dessin.piste);
    const bits=await el("pixels").locator("button").evaluateAll(l=>l.map(b=>b.getAttribute("aria-pressed")==="true"?1:0).join(""));
    assert.equal(bits,dessin.pixels);
    assert.ok(await el("publier").isHidden());
    assert.deepEqual(envois,[]);
    assert.deepEqual(erreurs,[]);
    console.log("Pixel mystère · dessin, export sans identité, import et relecture sans publication OK");
  }finally{await nav.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
