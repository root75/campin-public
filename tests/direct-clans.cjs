// Le vrai code du plateau, une horloge et des flux fictifs. Sans accès au labo.
const fs = require('node:fs'), assert = require('node:assert/strict');
const lire = f => fs.readFileSync(require.resolve('../pas-a-pas/'+f),'utf8');
const plateau = lire('plateau.js'), tab = lire('tableau.js'), fiche = lire('sequence-eleve.js');
const morceau = (s, a, b) => {
  const debut = s.indexOf(a), fin = s.indexOf(b, debut);
  assert.ok(debut >= 0 && fin > debut, a);
  return s.slice(debut, fin);
};
const source = morceau(plateau, 'function canalClan(', 'function eleve(o)');
assert.match(fiche, /directClan: .*direct\.branche/);
assert.match(tab, /signaleClan: SUIVI && servies\.length === 1/);
assert.match(plateau, /prevenir\(e\);/);

let t = 0, numero = 0;
const travaux = new Map(), flux = new Set(), envois = [];
function programme(fn, ms, repete = false){
  travaux.set(++numero, {fn, a:t+ms, pas:repete ? ms : 0});
  return numero;
}
function avance(ms){
  const fin = t + ms;
  while(true){
    const [id, x] = [...travaux].sort((a,b) => a[1].a - b[1].a)[0] || [];
    if(!x || x.a > fin) break;
    t = x.a;
    if(x.pas) x.a += x.pas; else travaux.delete(id);
    x.fn();
  }
  t = fin;
}
class Flux {
  constructor(url){ this.canal = new URL(url).searchParams.get('canal'); flux.add(this); }
  addEventListener(n,f){this[n] = f;}
  close(){flux.delete(this);}
}
const annule = id => travaux.delete(id);
const {canalClan, relaisClans, ecouteClan} = new Function('EventSource','Date','Math','setTimeout','clearTimeout','setInterval','clearInterval',
  source+'\nreturn {canalClan, relaisClans, ecouteClan};')(Flux,{now:()=>t},Object.assign(Object.create(Math),{random:()=>0.5}),
    programme, annule, (fn,ms)=>programme(fn,ms,true), annule);
const adresse = 'https://direct.example.invalid';
const signal = new Function('DIRECT','MAIN','localStorage','fetch',
  morceau(tab, 'let prochainEssaiClan', 'let signalDirectPrevu')+'\nreturn envoieSignal;')(
  {essayer:true, adresse}, {veille:false}, {getItem:()=>null}, (url, opt)=>{
    const canal = new URL(url).searchParams.get('canal');
    assert.match(canal, /^clan-123456-\d$/);
    assert.equal(opt.method, 'POST'); assert.equal(opt.body, undefined);
    envois.push(canal);
    // Le serveur du labo regroupe pendant 1,5 s.
    programme(()=>flux.forEach(f=>{if(f.canal===canal) f.signal();}), 1500);
    return Promise.resolve({ok:true});
  });
assert.equal(canalClan('nom de classe',1),'');
const prevenir = relaisClans(signal);
const e = {id:'123456', chats:[[],[],[],[]], pasOuvert:true};
prevenir(e); assert.equal(envois.length, 0);
e.pasOuvert = false;
const lectures = Array(24).fill(0);
let branche = true;
const postes = lectures.map((_,i)=>ecouteClan(canalClan(e.id,i%4),()=>branche && adresse,()=>lectures[i]++));
const couper = programme(()=>prevenir(e),6000,true);
prevenir(e);
const total = () => lectures.reduce((a,b)=>a+b,0);
avance(59000);
console.log('Chat au repos, 24 postes sur 60 s, ouverture comprise :',total(),'lectures Google au lieu de 360.');
assert.ok(total()<=144 && total()>=120);
assert.equal(flux.size,24);
avance(5000);
const avant = lectures.slice();
e.chats[2].push({i:1, n:'Fictif', x:'Un indice ?'});
e.chats[3].push({i:1, b:1, x:'message bloqué'});
avance(4100);
lectures.forEach((n,i)=>assert.equal(n-avant[i],i%4===2 ? 1:0,'seul le clan interrogé relit'));
postes[2].activite();
const v = lectures[2];
avance(4000); assert.ok(lectures[2]>v,'conversation active');
annule(couper);
avance(24000);
const repos = total(); avance(12000);
assert.equal(total()-repos,72,'tableau fermé, retour aux quatre secondes');
flux.forEach(f=>f.signal()); avance(1000);
flux.forEach(f=>f.onerror());
const avantPanne = total(); avance(8000);
assert.equal(total()-avantPanne,48,'coupure du canal');
branche=false; avance(4000); assert.equal(flux.size,0);
branche=true; avance(4000); assert.equal(flux.size,24);
flux.forEach(f=>f.signal());
postes.forEach(p=>p.fermer());
const fin = total(); avance(20000);
assert.equal(fin,total()); assert.equal(flux.size,0); assert.equal(travaux.size,0);
console.log('OK · relais par clan, modération, secours et fermeture');

// Changement de clan pendant une lecture réseau : ignorer toute réponse de l'ancien fil.
(async () => {
  const pending = [], recus = [], p = {};
  const appel = (nom,cours,id,depuis) => new Promise(ok=>pending.push({nom,id,depuis,ok}));
  const bloc = morceau(plateau,'let chatDernier = 0','let aideDonnee') +
    morceau(plateau,'const chatLis =','const chatEcris =') +
    morceau(plateau,'function chatSuit(e)','/* La boîte à idées');
  const chatSuit = new Function('p','o','appel','canalClan','ecouteClan','chatAjoute',
    'const chatL={replaceChildren(){}},chatT={},chatM={},chatB={},vivant=()=>true;'+bloc+';return chatSuit;')(
    p,{directClan:()=>adresse},appel,canalClan,ecouteClan,l=>recus.push(...l));
  const clan = mien => chatSuit({id:'123456',clan:{mien}});
  clan(1); clan(1); avance(6000);
  assert.equal(pending.length,1,'une seule lecture à la fois');
  clan(3);
  assert.deepEqual([...flux].map(f=>f.canal),['clan-123456-3']);
  assert.equal(pending[1].depuis,0);
  pending[0].ok({messages:['ancien']}); pending[1].ok({messages:['nouveau']});
  await Promise.resolve();
  assert.deepEqual(recus,['nouveau']);
  clan(-1);
  assert.equal(flux.size,0); assert.equal(travaux.size,0);
  console.log('OK · changement de clan et réponse tardive');
})().catch(err=>{ console.error(err); process.exitCode=1; });
