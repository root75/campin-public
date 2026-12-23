// node outils/essai-python-travailleur.cjs [fiche=python-1/pas-a-pas/]
// Python des fiches (pas-a-pas/python-editeur.js) dans Chromium, quatre fois : sur le domaine du site ; servi d'un autre
// domaine, comme la page d'Apps Script ; sans Web Worker ; avec une règle de sécurité qui refuse le travailleur.
// Dans les deux premiers cas Python tourne à côté de la page (aucune tâche longue) ; dans les deux derniers il retombe
// dans la page, comme avant. Partout : même sortie, même erreur, boucle sans fin arrêtée.
const {chromium}=require('playwright'),fs=require('fs'),path=require('path');
const RACINE=path.join(__dirname,'..'),SITE='https://root75.github.io/campin-public/';
const pg=process.argv[2]||'python-1/pas-a-pas/';
const essai=async mode=>{const b=await chromium.launch();const c=await b.newContext();
await c.route('**/*',async r=>{const u=r.request().url();
  if(u.startsWith('https://n-abc-script.googleusercontent.com/')){ // la fiche servie d'un autre domaine, comme Apps Script
    let h=fs.readFileSync(path.join(RACINE,pg,'index.html'),'utf8').replace('<head>','<head><base href="'+SITE+pg+'">');
    return r.fulfill({contentType:'text/html',body:h,headers:mode==='csp'?{'content-security-policy':"worker-src 'none'"}:{}});}
  if(u.startsWith(SITE)){let f=path.join(RACINE,decodeURIComponent(u.slice(SITE.length).split(/[?#]/)[0]));if(f.endsWith('/'))f+='index.html';
    if(fs.existsSync(f))return r.fulfill({path:f,headers:{'access-control-allow-origin':'*'}});return r.fulfill({status:404,body:''});}
  return r.abort();});
const p=await c.newPage();const err=[];p.on('pageerror',e=>err.push(e.message.slice(0,200)));p.on('console',m=>{if(m.type()==='error')err.push('console: '+m.text().slice(0,160));});
await p.addInitScript(m=>{window.__long=[];new PerformanceObserver(l=>l.getEntries().forEach(e=>window.__long.push(Math.round(e.duration)))).observe({entryTypes:['longtask']});
  if(m==='sans')delete window.Worker;},mode);
await p.goto((mode==='autre'||mode==='csp')?'https://n-abc-script.googleusercontent.com/exec':SITE+pg,{waitUntil:'load'});
await p.waitForFunction(()=>typeof executePython==='function');
const t0=Date.now();
const r1=await p.evaluate(()=>executePython('x = 6 * 7\nprint("bonjour", x)\n'));const t1=Date.now()-t0;
const r2=await p.evaluate(()=>executePython('print(inconnu)\n'));
const t2=Date.now();const r3=await p.evaluate(()=>executePython('while True:\n    pass\n'));const t3=Date.now()-t2;
const ok=r1.sortie==='bonjour 42\n'&&r1.vars.x===42&&r1.erreur===null&&r2.erreur.type==='NameError'&&r2.erreur.ligne===1&&r3.erreur.type==='TimeoutError'&&r1.code.startsWith('x = 6');
const long=await p.evaluate(()=>window.__long);await b.close();
if(!ok) throw new Error(mode+' : résultat inattendu '+JSON.stringify({r1,r2,r3}));
const dansLaPage=mode==='sans'||mode==='csp';
if(!dansLaPage && long.some(t=>t>500)) throw new Error(mode+' : la page se fige encore ('+long.join(', ')+' ms)');
console.log('✓ '+mode+' : '+(dansLaPage?'Python dans la page (repli)':'Python à côté de la page')+', premier résultat en '+t1+' ms, tâches longues : '+(long.join(', ')||'aucune'));
};
(async()=>{for(const m of ['meme','autre','sans','csp']) await essai(m);console.log('essai-python-travailleur : OK');})().catch(e=>{console.error('✗',e.message);process.exit(1);});
