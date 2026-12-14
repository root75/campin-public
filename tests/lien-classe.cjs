/* « Ouvrir un lien » (Vincent, 03/12/2026, « un peu comme dans Veyon ») : le tableau envoie une adresse à une classe,
   la fiche de chaque poste l'ouvre une fois à côté du cours, et garde une petite carte pour la rouvrir. */
const fs=require('node:fs'),assert=require('node:assert/strict');
const js=fs.readFileSync(require.resolve('../pas-a-pas/tableau.js'),'utf8'),html=fs.readFileSync(require.resolve('../pas-a-pas/tableau.html'),'utf8');
const seq=fs.readFileSync(require.resolve('../pas-a-pas/sequence-eleve.js'),'utf8');
const bout=(t,a,b)=>{const i=t.indexOf(a),j=t.indexOf(b,i);assert.ok(i>=0&&j>i,a);return t.slice(i,j);};
// Tableau : une case cachée tant que le serveur ne connaît pas les liens (serveur pas encore republié).
const tete=html.slice(html.indexOf('<header>'),html.indexOf('</header>'));
assert.match(tete,/<div class="case" id="case-lien" hidden><span class="cl-etiquette">Ouvrir un lien<\/span><div class="cl-actions" id="bloc-seance-liens"><\/div><\/div>/);
assert.ok(tete.indexOf('id="case-chat"')<tete.indexOf('id="case-lien"'),'après le chat de la classe');
const c=bout(js,'function caseLien','/* Vue cours');
assert.match(c,/if\(!d\.liens\) return null;/,'rien sans « liens » du serveur');
assert.match(c,/serveurCl\("ouvrirLien", n, v\)/); assert.match(c,/serveurCl\("fermerLien", n\)/);
assert.match(c,/champ\.type = "url"/); assert.match(c,/e\.key === "Enter"/,'Enter envoie');
assert.match(c,/LIEN_SAISI\[n\]/,'ce qui est tapé survit au redessin');
const bloc=bout(js,'function dessineBlocSeance','/* Les devoirs Classroom');
assert.match(bloc,/Number\(l\.jusqua\) > maintenant/,'un lien dont l’heure est passée ne s’affiche plus');
assert.match(bloc,/d\.liens && d\.liens\[c\]\]\)\]\)/,'la signature suit les liens : pas de redessin pendant la saisie');
assert.match(bloc,/caseLien\(c, d\)/);
// Sans séance (13/12/2026) : au repos, le lien revient pour les classes touchées dans « Classes devant moi ».
assert.match(bloc,/const devant = repos && d \? BD\.classes\.filter\(c=>d\.classes\[c\]\) : \[\];/,'au repos : les classes touchées');
assert.match(bloc,/const pourLiens = repos \? devant\.concat\(classes\.filter\(c=>!devant\.includes\(c\) && d\.liens && d\.liens\[c\]\)\) : classes;/,'et celles qui ont déjà un lien');
assert.match(bloc,/pourLiens\.map\(c=>\[c, d\.liens && d\.liens\[c\]\]\)/,'la signature suit les classes touchées');
assert.match(js,/bandeauMontre\(\); dessineBlocSeance\(\);/,'toucher une classe redessine la case tout de suite');
// Démo : le faux serveur sait ouvrir et fermer, et refuse une adresse sans https.
assert.match(js,/liens:\{\}/); assert.match(js,/ouvrirLien\(c, u\)\{/); assert.match(js,/fermerLien\(c\)\{/);
// Fiche : le lien arrive avec moment(), s'ouvre une fois par poste, sans extension seulement par un clic.
const l=bout(seq,'const ouverts = new Set();','function recoit');
assert.match(seq,/function recoit\(m\)\{\n(?:\s+(?:\/\/[^\n]*|cadenas\(m && m\.cad\);|if\(m && m\.journal && [^\n]*retourAuCours\(m\.journal\);|points\(m && m\.lien, m && m\.resultats\);|rythme = [^\n]*|if\(m && m\.repos\)[^\n]*)\n)*\s+courant = m;\n(?:\s+\/\/[^\n]*\n)*\s+if\(m && \(\(m\.mc && m\.mc\.id\) \|\| \(m\.pl && m\.pl\.id\) \|\| \(m\.qz && m\.qz\.id\)\)\) sansJournal\(m\.journal\); else journal\(m && m\.journal\);\n\s+lien\(m && signalPoints\(m\.lien\) \? null : m && m\.lien\);/);
// Hors séance (« repos » du serveur) : une question par minute ; la réponse se lit ensuite comme « rien » (04/12/2026).
assert.match(seq,/if\(m && m\.repos\)\{ reposDepuis = reposDepuis \|\| Date\.now\(\); m = m\.plafond \? \{ type: \"atelier\", plafond: m\.plafond \} : null; \} else reposDepuis = 0;/);   // le repos garde le cadenas des blocs (07/12/2026)assert.match(seq,/REPOS = 60000, REPOS_APRES = 15 \* 60000/);
assert.match(l,/\/\^https:\\\/\\\/\/\.test\(l\.url\)/,'https seulement');
assert.match(l,/localStorage\.getItem\("campin-lien:" \+ id\)/,'un rechargement ne rouvre pas');
assert.match(l,/if\(vu \|\| !document\.documentElement\.dataset\.campinExtension\) return;/,'sans extension, jamais d’onglet sans clic');
assert.match(l,/extension\("bonjour"\)\.then\(\(\) => setTimeout\(\(\) => extension\("ouvrir-a-cote", l\.url\)/,'l’extension relit ses sites (cadenas) avant d’ouvrir');
assert.match(l,/setTimeout\(\(\) => extension\("bonjour"\), 16000\)/,'une deuxième relecture à 16 s : l’extension ne relit qu’une fois par 15 s');
assert.match(l,/"sq-lien" \+ \(range \? "" : " grand"\)/,'la carte arrive en grand');
assert.match(seq,/\.sq-lien\.grand\{left:50%;/,'en grand : en haut au milieu');
assert.match(l,/localStorage\.setItem\("campin-lien-clic:" \+ id, "1"\)/,'un clic la range, même après un rechargement');
assert.doesNotMatch(l,/innerHTML/,'rien n’est lu comme du HTML');
assert.match(seq,/\.sq-lien\{[^}]*max-width:min\(22rem,[^}]*font-size:1\.1rem;border:3px/,'rangée, la carte reste lisible (11/12/2026)');

/* Le portail montre le même lien (Vincent, 11/12/2026) : à l'ouverture, puis avec mesCours et chatLire ; il tombe seul. */
{ const vm=require('node:vm'), script=fs.readFileSync(require.resolve('../portail/portail.js'),'utf8');
  const FORMS='https://forms.office.com/e/abc';
  function lance(reponse,{extension=false,suites={}}={}){
    let t=Date.UTC(2026,11,11,7,20);
    const els=new Map(), corps=[], tete=[], minuteries=[], messages=[], memoire=new Map();
    const noeud=(tag,id)=>({tag,id,hidden:false,textContent:'',dataset:{},classList:{toggle(){},add(){},remove(){}},enfants:[],attrs:{},
      append(...e){this.enfants.push(...e);},replaceChildren(...e){this.enfants=e;},setAttribute(k,v){this.attrs[k]=v;},
      addEventListener(n,f){(this.ecoutes=this.ecoutes||{})[n]=f;},remove(){const i=corps.indexOf(this);if(i>=0)corps.splice(i,1);}});
    const $=id=>{if(id==='style-pt-lien')return tete.find(e=>e.id===id)||null;if(!els.has(id))els.set(id,noeud('div',id));return els.get(id);};
    const pont={withSuccessHandler(f){this.f=f;return this;},withFailureHandler(){return this;},portail(){this.f(reponse);},
      mesCours(){this.f(suites.mesCours);},chatLire(){this.f(suites.chatLire);}};
    class Horloge extends Date{constructor(...a){if(a.length)super(...a);else super(t);}static now(){return t;}}
    const ctx={Date:Horloge,document:{documentElement:{dataset:extension?{campinExtension:'1'}:{}},hidden:false,getElementById:$,addEventListener(){},
        createElement:tag=>noeud(tag),head:{append:e=>tete.push(e)},body:{dataset:{},append:e=>corps.push(e)}},
      location:{protocol:'https:',search:'',hash:'',replace(){}},
      localStorage:{getItem:k=>memoire.has(k)?memoire.get(k):null,setItem:(k,v)=>memoire.set(k,String(v)),removeItem:k=>memoire.delete(k)},
      sessionStorage:{getItem:()=>null,setItem(){}},
      setInterval:(f,ms)=>minuteries.push({f,ms,boucle:true}),clearInterval(){},setTimeout:(f,ms)=>minuteries.push({f,ms})-1,clearTimeout(){},
      addEventListener(){},removeEventListener(){},postMessage:m=>messages.push(m),google:{script:{run:pont}}};
    ctx.window=ctx;ctx.globalThis=ctx;
    vm.runInNewContext(script,ctx);
    return {corps,tete,minuteries,messages,memoire,avance:ms=>{t+=ms;}};
  }
  const lien={id:'1765437600000',url:FORMS,domaine:'forms.office.com',jusqua:Date.UTC(2026,11,11,8,50)};
  const base={email:'eleve@example.test',prenom:'Camille',classe:'3F',prof:false,mesCours:'https://x/exec',tableau:'',devoirs:'',seance:null,chat:false};
  // À l'ouverture du portail : la carte, avec le site ; sans extension, un simple lien dans un nouvel onglet.
  let p=lance({...base,lien});
  assert.equal(p.corps.length,1,'la carte du lien est sur le portail');
  assert.equal(p.corps[0].className,'pt-lien'); assert.equal(p.corps[0].href,FORMS); assert.equal(p.corps[0].target,'_blank');
  assert.deepEqual(p.corps[0].enfants.map(e=>e.textContent),["Ton professeur t'ouvre ce site",'🔗 forms.office.com ↗',"Clique ici pour l'ouvrir."]);
  assert.equal(p.tete.filter(e=>e.id==='style-pt-lien').length,1,'son style est posé par le script (la page peut venir du cache)');
  assert.equal(p.messages.length,0,'sans extension : aucun onglet sans clic');
  // Il tombe seul à la fin du créneau, sans question au serveur.
  const fin=p.minuteries.find(m=>!m.boucle&&m.ms===90*60000); assert.ok(fin,'une minuterie jusqu’à 9 h 50');
  p.avance(90*60000); fin.f(); assert.equal(p.corps.length,0,'fin du créneau : la carte part');
  // Pas de lien : rien. Lien déjà fini, adresse non https : rien.
  assert.equal(lance({...base}).corps.length,0);
  assert.equal(lance({...base,lien:{...lien,jusqua:Date.UTC(2026,11,11,7,0)}}).corps.length,0,'heure passée');
  assert.equal(lance({...base,lien:{...lien,url:'javascript:alert(1)'}}).corps.length,0,'https seulement');
  assert.equal(lance({...base,prof:true,lien}).corps.length,0,'jamais pour le professeur');
  // Chat ouvert (cadenas d'accueil) : chatLire le porte ; un nouveau lien remplace l'ancien ; fermé au tableau, il part.
  { const suites={chatLire:{ouvert:false,lien}}; p=lance({...base,chat:true},{suites});
    const guet=p.minuteries.find(m=>m.boucle&&m.ms===60000); assert.ok(guet,'le guet du chat');
    globalThis.__p=p; globalThis.__guet=guet; globalThis.__suites=suites; }
  // Avec l'extension : le site s'ouvre une fois à côté, et la fiche ouverte ensuite ne le rouvre pas (même mémoire).
  p=lance({...base,lien},{extension:true});
  assert.equal(p.memoire.get('campin-lien:'+lien.id),'1','même clé que la fiche : une seule ouverture par poste');
  assert.deepEqual(p.messages.map(m=>m.action),['bonjour'],'l’extension relit ses sites avant d’ouvrir');
}
(async()=>{ const {__p:p,__guet:guet,__suites:suites}=globalThis; const tic=()=>new Promise(r=>setImmediate(r));
  guet.f(); await tic(); await tic();
  assert.equal(p.corps.length,1,'chatLire apporte le lien au portail'); assert.equal(p.corps[0].href,'https://forms.office.com/e/abc');
  suites.chatLire={ouvert:false,lien:{id:'2',url:'https://www.khanacademy.org/math',domaine:'khanacademy.org',jusqua:Date.UTC(2026,11,11,8,50)}};
  guet.f(); await tic(); await tic();
  assert.equal(p.corps.length,1); assert.equal(p.corps[0].href,'https://www.khanacademy.org/math','un nouveau lien remplace l’ancien');
  suites.chatLire={ouvert:false};
  guet.f(); await tic(); await tic();
  assert.equal(p.corps.length,0,'« Fermer » au tableau : la carte part');
  console.log('Ouvrir un lien : portail (ouverture, chat, remplacement, fermeture, fin du créneau).');
})().catch(e=>{ console.error(e); process.exit(1); });
console.log('Ouvrir un lien : case du tableau, ouverture unique sur le poste, carte pour rouvrir.');
