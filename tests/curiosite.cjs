// Tests sans accès aux services de l'école ni aux musées.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const lire = p => fs.readFileSync(require.resolve("../"+p),"utf8");
const js = lire("portail/curiosite.js");
for(const page of ["portail","enseignants"]){
  const html = lire(page+"/index.html");
  assert.match(html,/id="minute-curiosite"/);
  assert.match(html,/portail\/curiosite\.js"/);
}
const memoire = new Map();
function ouverture(role, active=false){
  const noeuds = new Map();
  function el(id){
    if(!noeuds.has(id)) noeuds.set(id,{hidden:true,open:false,options:[],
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
    URL, encodeURIComponent, google: {script:{run:{}}},
    localStorage:{getItem:k=>memoire.get(k)??null,setItem:(k,v)=>memoire.set(k,v)},
    Option:class{constructor(nom){this.nom=nom;}},
    document:{
      getElementById:el, currentScript:{src:"https://example.org/portail/curiosite.js"},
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
  el("cadre").onclick();
  if(pageProf||role==="prof"){
    assert.equal(el("catalogue").options.length,8);
    assert.ok(el("toile").open);
    el("etape").onclick();el("etape").onclick();
    assert.ok(el("dire").textContent.includes(el("titreArt").textContent));
  }else{
    assert.doesNotMatch(hote.shadowRoot.innerHTML,/<a\s|<select|id="proj"/);
    assert.ok(el("plein").open);
    const src = el("imageArt").src;
    if(!src.startsWith("data:")){
      const url=new URL(src);
      assert.equal(url.hostname,"example.org");
      assert.ok(fs.statSync(require.resolve(".."+url.pathname)).size>0);
    }
  }
  el("maintenant").hidden=false;suivi();
  assert.ok(hote.hidden && !el("plein").open && !el("toile").open);
  return el("titreArt").textContent;
}
const tour = Array.from({length:6},()=>ouverture("eleve"));
assert.equal(new Set(tour).size,6);
assert.equal(ouverture("eleve"),tour[0]);
ouverture("eleve",true);
ouverture("prof");
ouverture("apercu");
ouverture("enseignants");
console.log("La minute curiosité · rotation, séance, aperçu et projection OK");
