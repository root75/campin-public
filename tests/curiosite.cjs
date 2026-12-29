// Tests sans accès aux services de l'école ni aux musées.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const lire = p => fs.readFileSync(require.resolve("../"+p),"utf8");
const js = lire("portail/decouvertes.js")+"\n"+lire("portail/curiosite.js")
  .replace("const catalogue = prof", "globalThis.cartes=locale; const catalogue = prof");
const dateTest=new Date(2026,1,1);
class Horloge extends Date{constructor(){super(+dateTest);}}
{
  const html = lire("portail/index.html");
  assert.match(html,/id="minute-curiosite"/);
  assert.match(html,/portail\/curiosite\.js"/);
}
// Le coin des enseignants ne porte plus « Curieux de tout » ni ses outils de classe (Vincent, 29/12/2026 : trop de
// lignes, que personne n'utilise). Le portail des élèves le garde.
assert.doesNotMatch(lire("enseignants/index.html"),/minute-curiosite|curiosite\.js|decouvertes\.js|outils-curieux\.js/);
const memoire = new Map();
function ouverture(role, active=false){
  const noeuds = new Map();
  function el(id){
    if(!noeuds.has(id)) noeuds.set(id,{hidden:true,open:false,options:[],style:{},classList:{toggle(){},add(){}},replaceChildren(){},
      setAttribute(){},removeAttribute(){},add(o){this.options.push(o);},
      showModal(){this.open=true;},close(){this.open=false;}});
    return noeuds.get(id);
  }
  const pageProf = role==="enseignants", hote=el("minute-curiosite");
  let suivi,pret;
  hote.hasAttribute = () => pageProf;
  hote.attachShadow = () => hote.shadowRoot={getElementById:el};
  el("maintenant").hidden = !active;
  const ctx = {
    URL, Date:Horloge, CuriositeClasse:{apercu:role==="apercu"}, encodeURIComponent, google: {script:{run:{}}},
    localStorage:{getItem:k=>memoire.get(k)??null,setItem:(k,v)=>memoire.set(k,v)},
    Option:class{constructor(nom){this.nom=nom;}},
    document:{
      createElement:()=>({}),getElementById:el, currentScript:{src:"https://example.org/portail/curiosite.js"},
      documentElement:{hasAttribute:k=>k==="data-prof"&&role==="prof"},
      addEventListener:(nom,f)=>{if(nom==="portail-classe")pret=f;}
    },
    MutationObserver:class{constructor(f){suivi=f;} observe(){} disconnect(){}}
  };
  vm.runInNewContext(js,ctx);
  if(!pageProf){
    assert.ok(hote.hidden);
    ctx.PortailClasse={prof:role!=="eleve"};
    pret();
  }
  if(active){assert.ok(hote.hidden);return;}
  assert.ok(!hote.hidden);
  assert.equal(ctx.cartes.length,365);
  assert.equal(new Set(ctx.cartes.map(o=>o.id)).size,365);
  assert.equal(new Set(ctx.cartes.map(o=>o.b)).size,6);
  for(const o of ctx.cartes){
    assert.ok(o.q && o.texte && o.titre && o.image && o.oui && o.non && o.alt && o.action,o.id);
    assert.notEqual(o.oui,o.non,o.id);
    assert.doesNotMatch(o.image,/^http/);
  }
  const depart=el("titreArt").textContent;
  el("cadre").onclick();
  if(pageProf||role==="prof"){
    assert.equal(el("catalogue").options.length,367);
    assert.ok(el("toile").open);
    el("etape").onclick();el("etape").onclick();
    assert.ok(el("dire").textContent.includes(el("titreArt").textContent));
  }else{
    assert.doesNotMatch(hote.shadowRoot.innerHTML,/<a\s|<select|id="proj"/);
    assert.ok(el("plein").open);
    if(depart==="Un tourbillon bleu"){
      const oui=el("a").textContent==="Un ciel peint"?"a":"b";
      el(oui==="a"?"b":"a").onclick();
      assert.ok(el("suite").hidden);
      el(oui).onclick();
      assert.ok(!el("suite").hidden);
      assert.match(el("bilan").textContent,/1\/6 badges · 1 sur 365/);
      assert.equal(el("titreArt").textContent,"La Nuit étoilée");
    }
    const src = el("imageArt").src;
    if(!src.startsWith("data:")){
      const url=new URL(src);
      assert.equal(url.hostname,"example.org");
      assert.ok(fs.statSync(require.resolve(".."+url.pathname)).size>0);
    }
  }
  el("maintenant").hidden=false;suivi();
  assert.ok(hote.hidden && !el("plein").open && !el("toile").open);
  return depart;
}
const tour = Array.from({length:6},()=>ouverture("eleve"));
assert.equal(new Set(tour).size,6);
memoire.set("campin-curieux-v2-eleve","364");
ouverture("eleve");
assert.equal(ouverture("eleve"),tour[0]);
ouverture("eleve",true);
ouverture("prof");
const avant=[...memoire];
ouverture("apercu");
assert.deepEqual([...memoire],avant);
dateTest.setMonth(6,21);
assert.equal(ouverture("eleve"),"Un premier pas");
assert.notEqual(ouverture("eleve"),"Un premier pas");
ouverture("enseignants");
console.log("365 découvertes et passeport · rotation, séance, aperçu et projection OK");
