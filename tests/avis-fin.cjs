/* « C'était comment ? », à la fin de chaque fiche : un clic part tout de suite, la phrase est facultative ;
   au tableau, une colonne par smiley, et les réponses d'avant (trois questions) à part. */
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const lis=f=>fs.readFileSync(require.resolve('../pas-a-pas/'+f),'utf8');
const bout=(s,a,b)=>{const i=s.indexOf(a),j=s.indexOf(b,i);assert.ok(i>=0&&j>i,a);return s.slice(i,j);};
class N{ constructor(tag,cls,t){this.tag=tag;this.className=cls||'';this.textContent=t==null?'':t;this.children=[];this.ecoute={};this.attrs={};
    this.classList={toggle:(c,oui)=>{this.className=oui?c:'';}};}
  append(...n){this.children.push(...n);} replaceChildren(...n){this.children=n;}
  setAttribute(k,v){this.attrs[k]=v;} addEventListener(e,f){this.ecoute[e]=f;}
  tous(){return [this,...this.children.flatMap(x=>x.tous())];} texte(){return this.tous().map(n=>n.textContent).join('');} }
const blocs=lis('blocs.js'),tableau=lis('tableau.js');

const envois=[];
const c=vm.createContext({SUIVI:true,APERCU:false,BLOCS:[1,2,3],etat:{},ecrit(){},envoie:e=>envois.push({...e}),el:(t,k)=>new N(t,k),txt:(t,k,x)=>new N(t,k,x)});
vm.runInContext(bout(blocs,'const AVIS =','/* « J\'attends de l\'aide »'),c);
const monte=()=>{const f=vm.runInContext('bilan()',c),t=f.tous();return{f,smileys:t.find(n=>n.className==='smileys').children,ta:t.find(n=>n.tag==='textarea'),merci:t.find(n=>n.attrs.role==='status'),envoie:()=>f.ecoute.submit({preventDefault(){}})};};
let p=monte();
assert.equal(p.smileys.length,3);assert.equal(p.merci.textContent,'');
p.envoie();assert.equal(envois.length,0,'phrase vide : rien ne part');
p.smileys[1].ecoute.click();
assert.deepEqual(envois,[{etape:3,type:'avis-plu',reponse:'😐 Moyen'}],'le clic part tout de suite');
assert.equal(p.smileys[1].attrs['aria-pressed'],'true');assert.match(p.merci.textContent,/Merci/);
p.smileys[1].ecoute.click();assert.equal(envois.length,1,'le même clic ne repart pas');
p.ta.value='  mon voisin ';p.envoie();p.envoie();
assert.deepEqual(envois.slice(1),[{etape:3,type:'avis-progres',reponse:'mon voisin'}],'la phrase part une fois');
p=monte();assert.equal(p.smileys[1].className,'choisi','retrouvé au retour');assert.equal(p.ta.value,'mon voisin');
for(const {type} of envois) assert.ok(['avis-plu','avis-progres'].includes(type),'noms déjà connus du serveur');

const zone=new N('div');let resume='';
const vue=el=>{vm.runInContext('(function(){'+bout(tableau,'  const za = $("avis")','  phrasesLibres(el);')+'})()',
  vm.createContext({AVIS:vm.runInContext('AVIS',c),el,$:()=>zone,txt:(t,k,x)=>new N(t,k,x),nom:e=>e,resume:(_,t)=>{resume=t;}}));return zone.children.map(n=>n.texte());};
assert.equal(bout(tableau,'const AVIS =',';'),bout(blocs,'const AVIS =',';'),'mêmes smileys dans la fiche et au tableau');
assert.deepEqual(vue([{email:'a'}]),['Pas encore de réponse.']);assert.match(resume,/pas encore/);
assert.deepEqual(vue([{email:'a',avis:{plu:'🙂 Bien',progres:'le schéma'}},{email:'b',avis:{plu:'🙁 Pas bien'}},{email:'c',avis:{plu:'tout',gene:'rien'}},{email:'d'}]),
  ['🙂 Bien · 1le schéma — a','😐 Moyen · 0Personne.','🙁 Pas bien · 1b','Sans smileytout · rien — c']);
assert.equal(resume,'3 élèves ont répondu · 🙂 1 · 🙁 1');
console.log('Avis de fin : un clic, une phrase facultative, trois colonnes au tableau.');
