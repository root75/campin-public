// Le rat de ville, sur le moteur commun (pas-a-pas/blocs.js, mode déclaratif) : la fiche ne porte que des données.
// L'essai complet dans Chromium (vrai Code.gs) est dans le dépôt privé : outils/pas-a-pas/essai-rat.js.
const assert=require('node:assert/strict'),fs=require('node:fs');
const base=__dirname+'/../rat-de-ville/pas-a-pas/';
const fiche=fs.readFileSync(base+'fiche.js','utf8'),page=fs.readFileSync(base+'index.html','utf8');
const {BLOCS,GRILLE,FIN,MODE}=new Function(fiche+';return {BLOCS,GRILLE,FIN,MODE};')();
// Moteur commun : la page charge blocs.js et le mode séquence ; la fiche ne parle pas au serveur elle-même.
assert.equal(MODE,'declaratif');
for(const f of ['pas-a-pas/blocs.js','pas-a-pas/sequence-eleve.js','pas-a-pas/cloche.js','pas-a-pas/recompense.js','pas-a-pas/demo-lecteur.js'])assert.ok(page.includes(f),'index.html charge '+f);
assert.ok(!/google\.script|addEventListener|suiviFormatif/.test(fiche),'fiche.js : des données, pas de moteur');
assert.ok(!fs.existsSync(base+'contenu.js')&&!fs.existsSync(__dirname+'/../pas-a-pas/formatif-prof.js'),'ancien moteur retiré');
// Les cases sont enregistrées sous « étape.rang » : le catalogue (lu par le serveur) doit compter les mêmes.
const c=JSON.parse(fs.readFileSync(__dirname+'/../pas-a-pas/cours.json','utf8')).cours.find(x=>x.id==='rat-de-ville-6');
assert.equal(c.etapes,BLOCS.length);
assert.deepEqual(c.cases,Object.fromEntries(BLOCS.map((b,i)=>[i+1,b.gestes.length])),'cours.json « cases » = cases de fiche.js');
assert.equal(c.criteres,GRILLE.criteres.length);assert.deepEqual(Object.keys(GRILLE.niveaux),['A','B','C','D']);
// Au moins un mot-clé en gras par case à cocher : l'œil accroche le geste avant de lire la phrase (Vincent, 13/11/2026).
const texte=g=>typeof g==='string'?g:g.geste,sansB=t=>t.replace(/<span class="a-ecrire".*?<\/span>/g,'').replace(/<[^>]+>/g,'').replace(/\s+/g,' ').trim();
const actions=BLOCS.flatMap((b,i)=>b.gestes.map(g=>[i+1,texte(g)]));
assert.ok(actions.length>=53,'cases lues : '+actions.length);
actions.forEach(([i,t])=>{
  assert.ok(/<b>[^<]+<\/b>/.test(t),'étape '+i+', case sans mot en gras : '+sansB(t).slice(0,70));
  assert.ok(!/class="a-ecrire"[^>]*>[^<]*<b>/.test(t),'étape '+i+', pas de gras dans un texte à écrire : '+sansB(t).slice(0,70));
});
// Un « ne fais pas » = un encadré ⚠️ à côté du geste, jamais dans le texte d'une case (règle du 12/11/2026, comme le Labo 07).
const interdit=/(?:^|[.;:!?]\s+)(?:Ne|N[’'])\s?\S+ (?:pas|jamais|ni|aucun|rien)/;
actions.forEach(([i,t])=>assert.ok(!interdit.test(sansB(t))&&!/^⚠/.test(sansB(t)),'étape '+i+', une interdiction dans une case : '+sansB(t).slice(0,70)));
// Une case à l'impératif, comme dans les autres cours : pas de « je… » (règle du 05/11/2026, appliquée au Rat le 13/11/2026).
actions.forEach(([i,t])=>assert.ok(!/(^|[.:] )(Je|J’)\b|\b(je|j’|mon|ma|mes)\b/.test(sansB(t)),'étape '+i+', case pas à l’impératif : '+sansB(t).slice(0,70)));
// Chaque bloc a ce que le moteur attend, et les textes à trous d'entraînement sont complets.
BLOCS.forEach((b,i)=>{
  assert.ok(b.titre&&b.partie&&b.min&&b.vois&&Array.isArray(b.coince)&&b.coince.length,'étape '+(i+1)+' : titre, partie, min, vois, coince');
  assert.ok(!b.q,'étape '+(i+1)+' : pas de question de preuve en mode déclaratif');
  b.gestes.forEach(g=>g.trous&&g.trous.variantes.forEach(v=>assert.equal(v.texte.split('___').length-1,v.mots.length,'étape '+(i+1)+' : un mot par trou')));
});
assert.ok(FIN.titre&&FIN.citation&&FIN.citation.auteur,'écran final : la grille et la phrase de la fin');
console.log('OK Rat de ville : '+actions.length+' cases, chacune avec son mot-clé en gras ; catalogue et fiche d’accord.');
// Barre d'outils des démos : les vraies icônes Google Docs (B, I, U), jamais des lettres françaises G / S (Vincent, 16/11/2026).
const demos=fs.readFileSync(base+'demos.js','utf8');
['gras','italique','souligne'].forEach(n=>{assert.ok(demos.includes("ico('"+n+"'"),'demos.js : bouton '+n+' sans son icône');assert.ok(fs.existsSync(base+'icones/'+n+'.png'),'icône manquante : '+n);});
assert.ok(!/'md-btn[^']*',\s*'[GS]'/.test(demos),'demos.js : bouton en lettre G ou S');
// Sous chaque étape : « À la sonnerie », puis « Je reprends mon cours » (Vincent, 16/11/2026). Pas d'encadré de reprise en haut : il est en bas, et chacun reprend à son étape.
const BAS=new Function(fiche+';return BAS_ETAPE;')();
assert.deepEqual(BAS.map(e=>e.classe),['sonnerie','reprise'],'« Je reprends » juste sous « À la sonnerie »');
assert.deepEqual(BAS.flatMap(e=>e.gestes.map(g=>g.demo)),['fermer','deconnecter','retrouver','cote']);
assert.ok(!/\bconst REPRISE\b/.test(fiche),'pas d’encadré « Je reprends » en haut de l’étape');
// « À moi dans Docs ! » : un encadré, avec l'icône Annuler de la barre d'outils (pas un caractère ↶).
assert.equal(BLOCS.filter(B=>B.avant.includes('class="repere agir"')).length,0,'le rappel est présenté en début de séance');
assert.match(new Function(fiche+';return RAPPEL_DEBUT_SEANCE;')(),/annuler\.png.*Ctrl.*Z/);assert.ok(!fiche.includes('↶'),'↶ : mettre l’icône annuler.png');assert.ok(fs.existsSync(base+'icones/annuler.png'));
// La grille « Moi » : une carte par critère, on clique sur la phrase de son niveau. Pas de tableau : à cinq colonnes
// il demandait 1 047 px dans une page de 648 px, donc un défilement de côté (mesuré dans Chromium le 17/11/2026).
const moteur=fs.readFileSync(__dirname+'/../pas-a-pas/blocs.js','utf8'),gm=moteur.slice(moteur.indexOf('function grilleMoi'),moteur.indexOf('/* Humeur du jour'));
assert.ok(gm.includes('rond.type = "radio"')&&gm.includes('el("fieldset")'),'grille « Moi » : une carte par critère, un bouton radio par niveau');
assert.ok(!/el\("(table|select)"\)|overflow/.test(gm),'grille « Moi » : ni tableau, ni liste déroulante, ni défilement de côté');
assert.ok(!/colonne/.test(FIN.texte)&&!actions.some(([,t])=>/colonne « Moi »/.test(t)),'la fiche ne parle plus de colonnes');
// Légende : chaque couleur du bulletin est une pastille de sa couleur (Vincent, 17/11/2026).
['bleu','vert','jaune','orange'].forEach(c=>{assert.ok(GRILLE.legende.includes('class="couleur '+c+'"'),'légende : pastille '+c);assert.ok(gm.includes('.grille-moi .'+c+'{background:'),'moteur : couleur '+c);});
// Les points sous les couleurs (Vincent, 02/12/2026) : parents et élèves lisaient mal les lettres et la couleur seules.
// Critères ★ sur 6, les deux autres sur 4, total sur 20 ; les profils unis redonnent la table du formatif (20, 14, 8, 4).
{
  const P=GRILLE.criteres.map(c=>c.points),somme=l=>P.reduce((s,p)=>s+p[l],0);
  assert.deepEqual(P,[{A:4,B:3,C:2,D:1},{A:6,B:4,C:2,D:1},{A:6,B:4,C:2,D:1},{A:4,B:3,C:2,D:1}],'barème 4 / 6 / 6 / 4');
  assert.deepEqual(['A','B','C','D'].map(somme),[20,14,8,4],'quatre A = 20, quatre B = 14, quatre C = 8, quatre D = 4');
  GRILLE.criteres.forEach(c=>assert.equal(c.points.A,c.inc?6:4,c.n+' : un critère ★ pèse 6, un autre 4'));
  assert.match(GRILLE.intro,/★ sont sur 6, les deux autres sur 4, le total sur 20/);assert.match(GRILLE.total,/mon professeur/);
  assert.match(GRILLE.legende,/tant que l’un des deux reste à C, je ne dépasse pas le jaune/,'la couleur ne suit pas la somme : c’est dit');
  assert.ok(gm.includes('ligne.dataset.points')&&gm.includes('"total-moi"')&&gm.includes('" · sur "'),'moteur : points par niveau, « sur N » au titre, total « Moi »');
  assert.match(page,/pas-a-pas\/blocs\.js\?v=[^"]*points-20261202/);assert.match(page,/rat-de-ville\/pas-a-pas\/fiche\.js\?v=[^"]*points-20261202/);
}
// Étape 10 : un bouton vers « Travaux et devoirs » de la classe, en plus du chemin par les menus (Vincent, 24/11/2026 :
// la gaufre n'est pas toujours visible). Le moteur remplace l'adresse par celle du cours Classroom de la classe.
{
  const remise=BLOCS[5].gestes[12];   // 6 étapes depuis le 27/11/2026 : la remise suit les 11 vérifications
  assert.match(remise.sous,/<a [^>]*data-classroom="travaux"[^>]*href="https:\/\/classroom\.google\.com\/"[^>]*target="_blank"/,'étape 6 : le lien Travaux et devoirs');
  assert.ok(/03 EVAL Formatif Le rat de ville/.test(remise.geste),'étape 6 : la case nomme le devoir à ouvrir');
  assert.ok(/gaufre/.test(remise.sous)&&/classroom\.google\.com<\/b>/.test(remise.sous),'étape 6 : la gaufre et l’adresse restent en secours');
  const moteur=fs.readFileSync(__dirname+'/../pas-a-pas/blocs.js','utf8');
  const lienTravaux=new Function(moteur.match(/const lienTravaux = .*\n/)[0]+';return lienTravaux;')();
  assert.equal(lienTravaux({devoirs:'https://classroom.google.com/w/ABC/t/all'}),'https://classroom.google.com/w/ABC/t/all');
  assert.equal(lienTravaux({devoirs:''}),'');assert.equal(lienTravaux(null),'');
  assert.equal(lienTravaux({devoirs:'https://ailleurs.example/'}),'','un lien hors Classroom est refusé');
  assert.ok(/liensClassroom\(z\);/.test(moteur)&&page.includes('blocs.js?v=accord-pose2-20261124'),'le moteur branche les liens, la page charge la nouvelle version');
}
// Accord du professeur : un accord donné pour une autre étape ne vaut pas pour celle qu'on attend (24/11/2026 : la case
// 10.1 s'était cochée seule avec l'accord de l'étape 3). L'essai complet, écriture lente comprise : essai-rat.js (dépôt privé).
{
  const moteur=fs.readFileSync(__dirname+'/../pas-a-pas/blocs.js','utf8');
  const accordPour=new Function(moteur.match(/const accordPour = .*\n/)[0]+';return accordPour;')();
  assert.equal(accordPour({active:false,accord:true,bloc:10},'10.1'),true);
  assert.equal(accordPour({active:false,accord:true,bloc:3},'10.1'),false,'l’accord de l’étape 3 ne vaut pas pour la remise');
  assert.equal(accordPour({active:false,accord:false,bloc:10},'10.1'),false,'une aide traitée n’est pas un accord');
  assert.equal(accordPour({active:false},'10.1'),true,'ancien serveur : fermé = accordé');
  assert.ok(/const poseAvant = accordPose;/.test(moteur)&&/if\(attendAccord && !poseAvant\)return;/.test(moteur),'un état lu avant l’écriture de la demande est ignoré');
}
// Vues regroupées (Vincent, 25/11/2026) : un geste de sens = une vue. Les cases ne bougent pas (clés « étape.rang »),
// seules leurs vues changent : 61 cases sur 45 vues. Une case appartient à une seule vue.
{
  let vues=0;
  BLOCS.forEach((b,i)=>{
    const vu=new Set();
    (b.ensembles||[]).forEach(e=>e.forEach(n=>{assert.ok(Number.isInteger(n)&&n>=1&&n<=b.gestes.length,'étape '+(i+1)+' : case '+n+' hors de l’étape');assert.ok(!vu.has(n),'étape '+(i+1)+' : case '+n+' dans deux vues');vu.add(n);}));
    vues+=(b.ensembles||[]).length+b.gestes.length-vu.size;
    (b.ensembles||[]).forEach(e=>assert.ok(e.every((n,k)=>k===0||n===e[k-1]+1),'étape '+(i+1)+' : une vue = des cases qui se suivent'));
  });
  assert.equal(vues,45,'vues du Rat de ville');
  const moteur=fs.readFileSync(__dirname+'/../pas-a-pas/blocs.js','utf8');
  assert.ok(/BLOCS\[ici\]\.ensembles/.test(moteur)&&/ECRAN_LEGER/.test(moteur)&&/ECRAN_LEGER = true/.test(fiche),'le moteur lit les ensembles ; le Rat est en écran léger');
  assert.ok(/id="texte" data-etapes="2"/.test(page),'le texte à recopier ne s’affiche qu’à l’étape 2');
  console.log('OK Rat de ville : '+vues+' vues.');
}
// Une seule case par vue (Vincent, 25/11/2026) : le bouton « C'est fait » coche en coulisse les cases d'origine ;
// une vue qui porte l'accord du professeur garde ses cases.
{const moteur=fs.readFileSync(__dirname+'/../pas-a-pas/blocs.js','utf8');
assert.ok(/"fait-vue"/.test(moteur)&&/g && g\.accord; \}\)\) return;/.test(moteur),'le moteur : une case par vue, sauf accord');
BLOCS.forEach((b,i)=>(b.ensembles||[]).forEach(e=>{if(e.length>1)assert.ok(!e.some(n=>b.gestes[n-1].accord),'étape '+(i+1)+' : l’accord reste seul dans sa vue');}));}
// Le but en titre de chaque vue, puis les gestes (Vincent, 30/11/2026 : « d'abord dire "passe à la page suivante", puis
// le comment »). La première case de chaque vue porte `but`, et elle seule ; du texte nu, à l'impératif, sans point final.
{
  let buts=0;
  BLOCS.forEach((b,i)=>{
    const premieres=new Set(),suites=new Set();
    (b.ensembles||[]).forEach(e=>{premieres.add(e[0]);e.slice(1).forEach(n=>suites.add(n));});
    b.gestes.forEach((g,k)=>{
      const ou='étape '+(i+1)+', case '+(k+1);
      if(suites.has(k+1)){assert.ok(!g.but,ou+' : le but se pose sur la première case de la vue');return;}
      assert.ok(g&&typeof g.but==='string'&&g.but.trim(),ou+' : la vue n’a pas de but en titre (BUTS de fiche.js)');
      assert.ok(!/[<>]/.test(g.but),ou+' : le but est du texte, sans balise');
      assert.ok(!/[.;:]$/.test(g.but.trim()),ou+' : un titre, sans point final');
      assert.ok(!/(^|[.:] )(Je|J’)\b|\b(je|j’|mon|ma|mes)\b/.test(g.but),ou+' : but pas à l’impératif : '+g.but);
      assert.ok(g.but.length<=60,ou+' : but trop long pour un titre ('+g.but.length+' caractères)');
      buts++;
    });
  });
  assert.equal(buts,45,'un but par vue');
  assert.equal(BLOCS[2].gestes[0].but,'Mets le titre centré, en gras et en majuscules');
  assert.equal(BLOCS[3].gestes[0].but,'Passe à la page suivante pour ton bloc-notes');
  const moteur=fs.readFileSync(__dirname+'/../pas-a-pas/blocs.js','utf8'),style=fs.readFileSync(__dirname+'/../pas-a-pas/fiche.css','utf8');
  assert.ok(/'<li>'\+\(b\?'<p class="but-geste">'\+b\+'<\/p>':''\)\+'<label>/.test(moteur),'le moteur écrit le but au-dessus de la case');
  assert.ok(/\.but-geste\{/.test(style),'fiche.css : le style du but');
  assert.match(page,/pas-a-pas\/blocs\.js\?v=[^"]*but-20261130/);assert.match(page,/pas-a-pas\/fiche\.css\?v=[^"]*but-20261130/);assert.match(page,/rat-de-ville\/pas-a-pas\/fiche\.js\?v=attendus-20261202/);
  // L'accord du texte renvoie à l'étape qui suit dans les six étapes (« étape 4 » datait des dix étapes).
  assert.ok(!/étape 4/.test(JSON.stringify(BLOCS[1].gestes)),'étape 2 : la mise en forme est l’étape 3');
  console.log('OK Rat de ville : '+buts+' vues, chacune avec son but en titre.');
}
// L'exemple du résultat attendu sous les gestes de chaque vue (Vincent, 02/12/2026 : « un exemple du résultat attendu en
// dessous de chaque étape »). Un par vue, sous sa dernière case ; il ne donne ni la fable à recopier pendant la copie,
// ni les réponses de l'élève (choses du repas, phrases de « Mes gestes »).
{
  const {ATTENDUS,BUTS}=new Function(fiche+';return {ATTENDUS,BUTS};')();
  assert.deepEqual(Object.keys(ATTENDUS).sort(),Object.keys(BUTS).sort(),'un exemple attendu par vue, aux mêmes clés que BUTS');
  let exemples=0;
  BLOCS.forEach((b,i)=>{
    const dernieres=new Set(b.gestes.map((_,k)=>k+1));
    (b.ensembles||[]).forEach(e=>e.slice(0,-1).forEach(n=>dernieres.delete(n)));
    b.gestes.forEach((g,k)=>{
      const n=((g&&g.sous||'').match(/<figure class="attendu-vue">/g)||[]).length,ou='étape '+(i+1)+', case '+(k+1);
      assert.equal(n,dernieres.has(k+1)?1:0,ou+' : un exemple attendu sous la dernière case de la vue, et là seulement');
      exemples+=n;
    });
  });
  assert.equal(exemples,45,'un exemple attendu par vue');
  Object.entries(ATTENDUS).forEach(([cle,h])=>{
    assert.match(h,/<figcaption>Résultat attendu<\/figcaption><div class="at-cadre">.+<\/div><p class="at-legende">[^<]{20,}<\/p><\/figure>$/,cle+' : un cadre et une légende');
    assert.ok(!/(^|[.:] )(Je|J’)\b|\b(je|j’|mon|ma|mes)\b/.test(h.match(/at-legende">([^<]+)/)[1].replace(/« [^»]+ »/g,'')),cle+' : la légende décrit le document, sans « je »');
  });
  const copie=Object.entries(ATTENDUS).filter(([c])=>/^2\.[1-9]$/.test(c)).map(([,h])=>h).join('');
  assert.ok(!/ortolans|Turquie|festin|rustique/.test(copie),'étape 2 : pendant la copie, l’exemple ne donne pas le texte de la fable');
  const listes=Object.entries(ATTENDUS).filter(([c])=>/^[45]\./.test(c)).map(([,h])=>h).join('');
  assert.ok(!/couvert|festins|cliqué|sélectionné/.test(listes),'étapes 4 et 5 : l’exemple ne donne pas les réponses');
  assert.ok(/\.at-cadre\{[^}]*user-select:none/.test(page)&&/\.attendu-vue\{/.test(page),'index.html : le style de l’exemple, non sélectionnable');
  assert.ok(/family=EB\+Garamond/.test(page),'index.html charge EB Garamond, pour montrer la police attendue');
  console.log('OK Rat de ville : '+exemples+' vues, chacune avec son exemple du résultat attendu.');
}
// Un seul bouton de retour (Vincent, 02/12/2026 : « ← Geste précédent » et « ← Étape précédente » se confondaient).
// En écran léger, les boutons des gestes prennent la place des boutons d'étape, et les masquent tant qu'ils servent.
{
  const moteur=fs.readFileSync(__dirname+'/../pas-a-pas/blocs.js','utf8');
  assert.ok(/function rythmeGestes\(z, navEtape\)/.test(moteur)&&/rythmeGestes\(z, \{ avant, suite:boutonSuite \}\)/.test(moteur),'le moteur passe les boutons d’étape aux gestes');
  assert.ok(/navEtape\.avant\.hidden = !avant\.hidden;/.test(moteur)&&/navEtape\.suite\.hidden = !apres\.hidden;/.test(moteur),'un seul bouton visible de chaque côté');
  assert.match(page,/pas-a-pas\/blocs\.js\?v=[^"]*retour-20261202/);
}
