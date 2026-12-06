/* Messagerie 01 — la fiche est en DONNÉES sur le moteur commun pas-a-pas/blocs.js (depuis le 16/11/2026).
   Ici : les contrôles du mail d'entraînement, l'accord entre la fiche et preuves.json, la forme des blocs.
   Le parcours dans Chromium : campin-pedagogique/outils/pas-a-pas/essai-messagerie-01.js. */
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const pareil=(a,b,m)=>assert.equal(JSON.stringify(a),JSON.stringify(b),m);   // les objets de la fiche viennent d'un autre contexte (vm)
const base=__dirname+'/../messagerie/pas-a-pas/';
const s=fs.readFileSync(base+'fiche.js','utf8'),page=fs.readFileSync(base+'index.html','utf8');
const proofs=JSON.parse(fs.readFileSync(base+'preuves.json'));
const moteur=fs.readFileSync(__dirname+'/../pas-a-pas/blocs.js','utf8');
const stock=new Map();
const x=vm.createContext({module:{exports:{}},Map,console,localStorage:{getItem:k=>stock.has(k)?stock.get(k):null,setItem:(k,v)=>stock.set(k,v)}});
vm.runInContext(s,x);
const {M1,BLOCS,FIN,COURS,PARTAGE,RAPPELS}=x.module.exports;
const verifie=(k,d)=>M1.verifie(k,d,d.classe);
const good={locale:'camille.martin',domaine:'example.org',a:'camille.martin@example.org',objet:'Une question sur tes loisirs',salutation:'Bonjour Camille,',message:'Quel sport ou quel loisir pratiques-tu ?',fin:'Bonne journée,',nom:'Lina Dupont',classe:'2B',signature:'Lina Dupont, 2B',reponse:'Bonjour Camille, Je pratique le dessin. Bonne journée, Lina Dupont, 2B',questionProf:'Quel est ton sport préféré ?'};

// Les contrôles du mail d'entraînement, champ par champ.
for(const k of Object.keys(good).filter(k=>!['nom','classe'].includes(k)))assert.equal(verifie(k,good),'',k);
for(const [k,v] of Object.entries({locale:'camille',domaine:'@example.org',a:'camille.martin@example.net',objet:'Bonjour Camille, quel sport pratiques-tu ?',salutation:'Bonjour Monsieur (ou Bonjour Madame)',message:'Le sport.',signature:'Lina, 2B',reponse:'football',questionProf:''}))assert.notEqual(verifie(k,{...good,[k]:v}),'',k);
assert.match(verifie('reponse',{...good,reponse:'Coucou Camille, je pratique le dessin. Bonne journée, Lina Dupont, 2B'}),/salutation du modèle/);
assert.match(verifie('reponse',{...good,reponse:'Bonjour Camille, je suis en vacances demain. Bonne journée, Lina Dupont, 2B'}),/question de Camille/);
assert.match(verifie('reponse',{...good,reponse:'Bonjour Camille, je pratique le dessin le mercredi. Lina Dupont, 2B'}),/formule de fin/);
// La phrase sur le loisir (24/11/2026) : « moi, je fait du vélo. » restait non cochée. Un sport nommé ou « je fais… » suffit ; le hors-sujet reste refusé.
for(const phrase of ['moi, je fait du vélo.','Je fais de l’escrime le samedi.','Je nage deux fois par semaine.','Mon truc, c’est le judo.','Je vais à la piscine.','Je regarde des séries.'])
  assert.equal(M1.criteresReponse('Bonjour Camille,\n\n'+phrase+'\n\nà bientôt,\n\nLina Dupont 2B',good,'2B').filter(c=>c.err).length,0,phrase);
for(const phrase of ['Je suis en vacances demain.','Ça va bien, et toi ?'])
  assert.match(M1.criteresReponse('Bonjour Camille,\n\n'+phrase+'\n\nBonne journée,\n\nLina Dupont 2B',good,'2B')[1].err,/question de Camille/,phrase);
{const fin=M1.criteresReponse(good.reponse,good,'2B')[2].nom; assert.ok(/Bonne journée/.test(fin)&&/À bientôt/.test(fin),'le libellé de la formule de fin annonce les deux exemples acceptés');}
assert.match(verifie('reponse',{...good,reponse:'bonjour camille, je pratique le dessin. Bonne journée, Lina Dupont, 2B'}),/majuscule/);
assert.match(verifie('salutation',{...good,salutation:'Coucou Camille'}),/salutation du modèle/);
for(const [sal,motif] of [['bonjour Camille,',/majuscule : « Bonjour »/],['Bonjour camille,',/prénom prend une majuscule/],['Bonjour Camille',/virgule/],['Bonjour,',/écris le prénom/],['Bonjour Lucas,',/Salue Camille/],['Salut Camille,',/^$/],['Bonjour Camille, ça va ?',/seulement la salutation/]])assert.match(verifie('salutation',{...good,salutation:sal}),motif,sal);
// La classe : celle de la séance, sinon celle écrite dans la signature.
assert.equal(M1.verifie('signature',good,''),'','sans classe connue : lue dans la signature');
assert.notEqual(M1.verifie('signature',{...good,signature:'Lina Dupont'},''),'','sans classe nulle part : demandée');
assert.notEqual(M1.verifie('signature',{...good,signature:'Lina Dupont, 2F'},'2B'),'','la classe de la séance fait foi');

/* Bloc 8 (12/11/2026) : tous les critères manquants sont donnés ensemble, pas un par un ; la liste se coche pendant la frappe. */
{const crit=(d)=>M1.criteresReponse(d.reponse,d,d.classe);
 const tous=crit({...good,reponse:'bonjour, je pratique le dessin tous les mercredis après-midi.'}).filter(c=>c.err);
 assert.equal(tous.length,4,'bloc 8 : salutation, fin, signature et classe signalées en même temps');
 assert.equal(crit(good).filter(c=>c.err).length,0,'bloc 8 : une bonne réponse coche les cinq critères');
 assert.equal(crit(good).length,5,'bloc 8 : cinq critères');
 assert.match(verifie('reponse',{...good,nom:'',reponse:'Bonjour Camille, je pratique le dessin le mercredi. Bonne journée, Lina Dupont, 2B'}),/juste au-dessus de ta réponse/);
 const q=BLOCS[7].q;
 assert.ok(q.serveur&&q.type==='mixte'&&q.ouvre&&q.activite.type==='redaction'&&q.activite.commun&&q.activite.zone.cle==='reponse'&&typeof q.activite.criteres==='function','bloc 8 : la réponse (critères en direct), puis la preuve du serveur');
 assert.equal(q.activite.criteres(good.reponse,good,{classe:'2B'}).filter(c=>c.err).length,0);
 // Reprise sur un autre poste : sans brouillon, le prénom et le nom se redemandent au bloc 8.
 assert.ok(q.activite.champs.some(c=>c.cle==='nom'&&c.siVide),'bloc 8 : le nom est redemandé quand il manque');}

// La forme des blocs : 12, comme au catalogue ; chacun a son but, son « À vérifier », son « Ça coince ? » et sa preuve du serveur.
{const cat=JSON.parse(fs.readFileSync(__dirname+'/../pas-a-pas/cours.json','utf8')).cours.find(c=>c.id===COURS);
 assert.equal(BLOCS.length,12);assert.equal(cat.etapes,12);assert.equal(cat.preuves,'messagerie/pas-a-pas/preuves.json');assert.equal(proofs.blocs.length,12);
 // « À vérifier » : seulement là où la page ne voit pas le travail (blocs 9 à 12, dans Outlook) ; une phrase, pas une liste.
 BLOCS.forEach((B,i)=>{assert.ok(B.partie&&B.titre&&B.min>0&&B.veux&&(i<8 ? !B.vois : /^Dans Outlook, /.test(B.vois)&&B.vois.length<110),'bloc '+(i+1)+' : partie, titre, durée, but ; à vérifier seulement dans Outlook');
  assert.ok(Array.isArray(B.coince)&&B.coince.length>=2,'bloc '+(i+1)+' : « Ça coince ? »');assert.ok(B.q&&B.q.serveur===true,'bloc '+(i+1)+' : preuve corrigée par le serveur');});
 pareil(BLOCS.map(B=>B.titre),['Réparer un mail raté','Choisir le destinataire','Donner un objet','Saluer','Rédiger la demande','Terminer et signer','Relire le mail complet','Répondre au message reçu','Ouvrir et lire dans Outlook','Rédiger dans le corps du message','Envoyer et retrouver son mail','Répondre à son camarade'],'les 12 étapes gardent leur place : les progressions enregistrées restent valables');
 for(let i=0;i<7;i++)assert.ok(BLOCS[i].q.type==='redaction'&&BLOCS[i].q.commun&&BLOCS[i].q.zone===false,'bloc '+(i+1)+' : un champ du mail, dans l’état partagé');
 pareil(BLOCS[6].q.champs.map(c=>c.cle),['a','objet','salutation','message','fin','nom','signature'],'bloc 7 : tout le mail se relit et se corrige');
 assert.ok(BLOCS[8].q.type==='mixte'&&BLOCS[8].q.activite.champs[0].cle==='questionProf','bloc 9 : la question du professeur est recopiée');
 assert.ok(FIN.titre&&FIN.texte&&FIN.citation&&FIN.revision,'écran de fin');}

// La fiche et preuves.json : ce que la fiche envoie pour un bon mail est accepté par la règle du serveur (même évaluateur que Code.gs).
vm.runInContext("function regle_(r, rep, email) {\n  const n = norm_(rep);\n  if (!n) return false;\n  if (r.sauf && new RegExp(r.sauf).test(n)) return false;\n  if (r.egal && !r.egal.some(function (x) { return norm_(x) === n; })) return false;\n  if (r.exact && r.exact.indexOf(rep.trim().toLowerCase()) < 0) return false;\n  if (r.contient && !r.contient.some(function (x) { return n.indexOf(norm_(x)) >= 0; })) return false;\n  if (r.motif && !new RegExp(r.motif).test(n)) return false;\n  if (r.prenom && email) {\n    // \u00ab marie-eve.dupont@\u2026 \u00bb : Marie-\u00c8ve, Marie Eve ou Marie suffisent.\n    const mots = function (s) { return s.replace(/-/g, ' ').split(' ').filter(Boolean); };\n    const p = mots(norm_(email.split('@')[0].split('.')[0])), m = mots(n);\n    const dans = function (a, b) { return a.every(function (x) { return b.indexOf(x) >= 0; }); };\n    if (!dans(m, p) && !dans(p, m)) return false;\n  }\n  return true;\n}\n\n/** Comme norm() dans les fiches : accents, majuscules, guillemets, points et espaces ignor\u00e9s. */\nfunction norm_(s) {\n  return String(s || '').normalize('NFD').replace(/[\\u0300-\\u036f]/g, '').toLowerCase()\n    .replace(/[\u2019']/g, \"'\").replace(/[\u00ab\u00bb\"\u201c\u201d.]/g, '').replace(/\\s+/g, ' ').trim();\n}\n\n",x);
const regle=(r,rep)=>{x.rule=r;x.answer=String(rep).slice(0,190);return vm.runInContext('regle_(rule,answer,"")',x);};
{const mauvais={...good,a:'camille.martin@example.net',locale:'camille',objet:'Bonjour',salutation:'Coucou',message:'Le sport.',fin:'Tchao',signature:'Lina'};
 for(let i=0;i<7;i++){const q=BLOCS[i].q,r=proofs.blocs[i][0].regle;
  assert.equal(proofs.blocs[i].length,1,'bloc '+(i+1)+' : une seule règle');
  assert.equal(q.controle('',good,{classe:'2B'}).length,0,'bloc '+(i+1)+' : un bon mail passe le contrôle de la page');
  assert.ok(regle(r,q.reponse(good,'',{classe:'2B',refus:false})),'bloc '+(i+1)+' : la réponse envoyée est acceptée par le serveur');
  assert.ok(q.controle('',mauvais,{classe:'2B'}).length>0,'bloc '+(i+1)+' : un mauvais mail est refusé dans la page');
  assert.ok(!regle(r,'n’importe quoi'),'bloc '+(i+1)+' : le serveur refuse n’importe quoi');}
 assert.equal(BLOCS[6].q.controle('',mauvais,{classe:'2B'}).length,6,'bloc 7 : les six champs fautifs nommés ensemble');
 assert.equal(BLOCS[6].q.reponse(mauvais,'',{classe:'2B',refus:true}),'a,objet,salutation,message,fin,signature','bloc 7 : un refus nomme les champs au Journal');}
// Bloc 6, 23/11/2026 : le serveur refusait « Bonne journée, | Vincent Louviaux 3F » (règle limitée aux classes 1 et 2).
// Ce que la page accepte, le serveur l'accepte aussi : toute classe de séance, avec ou sans virgule, casse et accents libres.
{const q=BLOCS[5].q,r=proofs.blocs[5][0].regle;
 for(const classe of ['1B','2F','2CB','3F','3TTF','4G','5GA','6TQ','7P','Test'])
  for(const fin of ['Bonne journée,','bonne journee','BONNE JOURNÉE !','À bientôt,','Merci d’avance,','Cordialement,','Bien à vous,','Bon week-end,','  Bonne soirée ,  '])
   for(const [nom,sig] of [['Vincent Louviaux','Vincent Louviaux '+classe],['Vincent Louviaux','Vincent Louviaux, '+classe],['Vincent Louviaux','vincent  LOUVIAUX ,'+classe.toLowerCase()],['Loïc Aubépine','Loic Aubepine - '+classe],['Dan Van Coquelicot','Dan Van Coquelicot ('+classe+')'],['Marie-Ève D’Hondt','Marie-Ève D’Hondt\n'+classe]]){
    const d={...good,fin,nom,signature:sig},ctx={classe,refus:false};
    assert.equal(q.controle('',d,ctx).length,0,'bloc 6 : la page accepte « '+fin+' | '+sig+' » en '+classe);
    assert.ok(regle(r,q.reponse(d,'',ctx)),'bloc 6 : le serveur accepte « '+fin+' | '+sig+' » en '+classe);}
 for(const rep of ['Bonne journée, | ','Bonne journée, | Vincent','Bonne journée, | Vincent Louviaux','Tchao | Vincent Louviaux 3F',' | Vincent Louviaux 3F','Vincent Louviaux 3F'])
  assert.ok(!regle(r,rep),'bloc 6 : le serveur refuse « '+rep+' »');}
// Règle anti-recopie : les preuves 8 à 12 ont 3 variantes du même type, chacune avec sa bonne réponse ; la réponse d'une variante ne valide pas les deux autres.
const variantes={7:['Répondre','RE :','À'],8:['Bienvenue dans ta boîte de l’école','vlouviaux@arcampin.be','Quelle matière préfères-tu cette année, et pourquoi ?'],9:['Corps du message','objet','la ligne Cc'],10:['Éléments envoyés','Brouillons','Envoyer'],11:['Répondre à tous','Boîte de réception','au-dessus']};
for(const [i,bons] of Object.entries(variantes)){const l=proofs.blocs[i];assert.equal(l.length,3,'3 variantes bloc '+(+i+1));assert.equal(new Set(l.map(v=>v.q)).size,3);
  l.forEach((v,k)=>{assert.ok(v.aide&&v.faux,'aide/faux '+i+'.'+k);bons.forEach((b,j)=>assert.equal(regle(v.regle,b),j===k,'bloc '+(+i+1)+' v'+(k+1)+' / '+b));});}
// La réponse ne quitte pas preuves.json : ni question ni message de refus recopiés dans la fiche ou la page.
{const fuites=proofs.blocs.flat().filter(v=>(s+page).includes(v.q)||(v.faux&&(s+page).includes(v.faux)));
 assert.equal(fuites.length,0,'question ou refus de preuves.json recopié dans la fiche : '+(fuites[0]||{}).q);}

// L'état partagé : l'aperçu en direct, les rappels, le brouillon de l'ancienne fiche.
{const h=PARTAGE.apercu(good,1,{classe:'2B'});
 assert.ok(/Mon mail se construit/.test(h)&&['camille.martin@example.org','Une question sur tes loisirs','Bonjour Camille,','Lina Dupont, 2B'].every(t=>h.includes(t)),'aperçu : le mail d’entraînement');
 const r=PARTAGE.apercu(good,7,{classe:'2B'});
 assert.ok(/Ma réponse se construit/.test(r)&&r.includes('RE : Une question sur tes loisirs')&&r.includes('Je pratique le dessin'),'aperçu au bloc 8 : la réponse à Camille, objet repris');
 assert.ok(!PARTAGE.apercu({...good,objet:'<img src=x onerror=alert(1)>'},1,{}).includes('<img'),'aperçu : ce que l’élève tape est affiché comme du texte');
 assert.ok(PARTAGE.apercu({},0,{}).includes('…'),'aperçu vide : des points de suspension');
 assert.equal(RAPPELS.prof({}, {classe:'2E'}),'Michiels');assert.equal(RAPPELS.prof({}, {classe:'2B'}),'Louviaux');assert.equal(RAPPELS.prof({}, {classe:''}),'');
 assert.equal(RAPPELS.signature(good,{classe:'2B'}),'Lina Dupont, 2B');assert.equal(RAPPELS.prenom(good),' Lina');assert.equal(RAPPELS.prenom({}),'');
 // Avant le 16/11/2026, la fiche gardait le brouillon sous « messagerie-01-v20261103:<adresse> » : il est relu une fois.
 stock.set('messagerie-01-v20261103:lina.dupont@arcampin.be',JSON.stringify({...good,etape:7,atteint:7,coches:{8:[0,1]},preuve:'x'}));
 const d=PARTAGE.depart('lina.dupont@arcampin.be');
 assert.ok(d.objet===good.objet&&d.nom==='Lina Dupont'&&d.reponse===good.reponse&&!('etape' in d)&&!('preuve' in d),'ancien brouillon : les champs du mail reviennent, pas l’avancement (il vient du serveur)');
 pareil(PARTAGE.depart('autre@arcampin.be'),{},'ancien brouillon : rien pour un autre élève');
 for(const m of ['function lisPartage','PARTAGE.depart','PARTAGE.apercu','Q.commun','Q.criteres','c.siVide','B.q.ouvre','typeof SEQUENCE'])assert.ok(moteur.includes(m),'moteur commun : '+m);}

// La page : le modèle commun, sans moteur propre.
{assert.ok(/pas-a-pas\/blocs\.js\?v=/.test(page)&&/pas-a-pas\/cloche\.js/.test(page)&&/pas-a-pas\/phrase-fin\.js/.test(page),'la page charge le moteur commun');
 assert.ok(page.indexOf('messagerie/pas-a-pas/fiche.js?')<page.indexOf('pas-a-pas/blocs.js?'),'la fiche (données) avant le moteur');
 assert.ok(/id="apercu-direct"/.test(page)&&/id="progres"/.test(page)&&/id="coince"/.test(page)&&/id="memo"/.test(page),'aperçu en direct, barre des blocs, « Ça coince ? », repères');
 assert.ok(!/function render|function pastilles|valideServeur|google\.script/.test(s),'fiche.js ne porte plus de moteur : des données et des contrôles');
 assert.ok(/const SEQUENCE = \{ contenus:true, classe:'messagerie-scene',/.test(s),'mode séquence commun : textes de sequences.json, habillage des visuels');
 assert.ok(/messagerie\/pas-a-pas\/applis\.js/.test(page),'la page charge les applis de l’ouverture (04/12/2026)');
 assert.ok(/messagerie\/pas-a-pas\/visuels\.js/.test(page),'la page charge les visuels des moments collectifs');
 assert.ok(!/src="(?!https:\/\/root75\.github\.io\/)[^"]+\.js/.test(page),'adresses absolues : la page est aussi servie par Apps Script');}

// Le code commun que la Messagerie 01 a fait naître : plafond, « On écrit ensemble », tri du tableau, visuels.
{
  const seq = fs.readFileSync(__dirname + '/../pas-a-pas/sequence-eleve.js', 'utf8');
  assert.ok(/if\(o\.plafond\) o\.plafond\(m && m\.plafond\)/.test(seq), 'sequence-eleve.js transmet le plafond reçu avec moment()');
  // « On écrit ensemble » (15/11/2026) : sans `saisie` envoyée par le serveur, la page la lit dans sequences.json —
  // sinon l'élève reçoit « Tape 1 à 3 mots » sans la mise en situation.
  assert.ok(/\(m\.saisie \|\| \(support\(m\) \|\| \{\}\)\.saisie\) === "texte"/.test(seq), 'sequence-eleve.js lit saisie:"texte" dans sequences.json');
  // Tableau (15/11/2026) : les réponses écrites suivent l'ordre des champs, pas l'ordre alphabétique du serveur.
  {
    const tab = fs.readFileSync(__dirname + '/../pas-a-pas/tableau.js', 'utf8');
    const corps = tab.match(/const rang = (x => \{[^\n]*\});\n\s*mots\.sort\(([^\n]*)\);/);
    assert.ok(corps, 'tableau.js trie les réponses écrites par champ');
    const m = { champs: ['Salutation', 'Formule de fin', 'Signature'] };
    const mots = [{ texte: 'Formule de fin : Amitié', n: 1 }, { texte: 'Salutation : Salut Léo,', n: 1 },
      { texte: 'Signature : Vincent', n: 1 }, { texte: 'Salutation : Bonjour Léo,', n: 3 }];
    const rang = eval(corps[1]); mots.sort(eval('(a, b) => ' + corps[2].replace(/^\(a, b\) => /, '')));
    assert.deepStrictEqual(mots.map(x => x.texte), ['Salutation : Bonjour Léo,', 'Salutation : Salut Léo,', 'Formule de fin : Amitié', 'Signature : Vincent']);
  }
  // Mode séquence commun (12/11/2026) : plus de copie propre au cours.
  assert.ok(!fs.existsSync(__dirname + '/../messagerie/pas-a-pas/sequence.js'), 'plus de sequence.js propre à la Messagerie 01');
  const page = fs.readFileSync(__dirname + '/../messagerie/pas-a-pas/index.html', 'utf8');
  assert.ok(/pas-a-pas\/sequence-eleve\.js/.test(page) && !/messagerie\/pas-a-pas\/sequence\.js/.test(page), 'la page charge le mode séquence commun');
  const seqData = JSON.parse(fs.readFileSync(__dirname + '/../pas-a-pas/sequences.json', 'utf8'))['messagerie-1'];
  // « Quelle adresse pose problème ? » : le vote commun (16/11/2026), plus d'écran propre à cases à cocher.
  const adr = seqData.moments.find(x => x.titre === 'Quelle adresse pose problème ?');
  assert.ok(adr.type === 'vote' && adr.choix.join('|') === 'À utiliser|À écarter' && adr.situations.length === 4 && adr.situations.every(x => x.explication), 'le vote sur les adresses : deux choix, quatre adresses, une explication chacune');
  assert.ok(!/coche/i.test(adr.question) && !/ECRANS_SEQUENCE/.test(s) && (s.match(/^ *ecrans *: *\{ *'([^']+)'/m) || [])[1] === 'Les applis que je connais', 'plus d’écran propre pour les adresses : la fiche ne déclare que la grille des applis (04/12/2026)');
  // Depuis le 14/11 : « observe le mail » et « une adresse en trois parties » passent par le moteur commun, avec un visuel.
  const mo = t => seqData.moments.find(x => x.titre === t);
  assert.ok(mo('Avant d’écrire : observe le mail').visuel === 'email' && !s.includes("'Avant d’écrire : observe le mail':"), 'observe le mail : visuel « email », plus d’écran propre');
  const dom = mo('Une adresse en trois parties');
  assert.ok(dom.visuel === 'adresse' && dom.saisie === 'texte' && dom.champs.join() === 'Domaine' && !s.includes("'Une adresse en trois parties':"), 'le domaine : réponse écrite commune, visuel « adresse »');
  const vis = fs.readFileSync(__dirname + '/../messagerie/pas-a-pas/visuels.js', 'utf8');
  assert.ok(/window\.Visuels=Object\.assign\(window\.Visuels\|\|\{\},\{adresse,email,sms\}\)/.test(vis) && !/MessagerieVisuels/.test(vis), 'visuels.js s’inscrit au registre commun Visuels');
  // 17/11 : « Du message au mail » (le message du téléphone devient un mail) remplace « Choisir l’outil » — même rang, la Bascule reste le moment 13.
  const sms = mo('Du message au mail');
  assert.ok(seqData.moments.indexOf(sms) === 4 && seqData.moments.length === 14 && !seqData.moments.some(m => /Choisir l’outil/.test(m.titre)), 'Du message au mail : cinquième moment, quatorze moments en tout (le nuage « Un e-mail, c’est… » avant la Bascule, 04/12/2026)');
  assert.ok(sms.type === 'mots' && sms.saisie === 'texte' && sms.visuel === 'sms' && sms.champs.length === 1 && sms.correction.length === 4 && sms.lignes.length, 'Du message au mail : réponse écrite, visuel « sms », version texte et correction');
  assert.ok(/function sms\(/.test(vis) && /window\.MessagerieEnvol=envol/.test(vis) && /prefers-reduced-motion/.test(vis), 'visuels.js : le téléphone, l’enveloppe, et pas d’animation pour qui n’en veut pas');
  // L’enveloppe : le mail d’entraînement s’envole à l’étape 7, la réponse de Camille s’ouvre à l’étape 8, qui clôt la première partie.
  assert.ok(typeof BLOCS[6].fete === 'function' && typeof BLOCS[7].fete === 'function' && BLOCS.filter(B => B.fete).length === 2, 'une fête aux étapes 7 et 8 seulement');
  assert.doesNotThrow(() => { BLOCS[6].fete(); BLOCS[7].fete(); }, 'sans visuels.js, la fête ne casse rien');
  assert.ok(/<details class="enveloppe"><summary>[\s\S]*<\/summary><div class="email">[\s\S]*<\/div><\/details>$/.test(BLOCS[7].avant), 'étape 8 : le message de Camille est dans une enveloppe à ouvrir');
  assert.ok(/typeof BLOCS\[ici\]\.fete==="function"/.test(fs.readFileSync(__dirname + '/../pas-a-pas/blocs.js', 'utf8')), 'le moteur appelle la fête du bloc à sa première réussite');
  // 17/11 (suite) : le mail raté au bloc 1, le correspondant tiré au sort au bloc 10, le permis de mail à la fin.
  const moteurJs = fs.readFileSync(__dirname + '/../pas-a-pas/blocs.js', 'utf8');
  assert.ok(/typeof B\.arrive==="function"/.test(moteurJs) && /typeof FIN\.diplome==="function"/.test(moteurJs) && /typeof google\.script\.run\[nom\]!=="function"/.test(moteurJs),
    'le moteur : arrive() à l’affichage d’un bloc, diplome() sur l’écran de fin, et un serveur pas à jour ne casse rien');
  assert.ok(M1.RATE.length === 6 && M1.RATE.filter(l => l[2]).length === 4 && M1.RATE.every(l => l[3]) && typeof BLOCS[0].arrive === 'function',
    'bloc 1 : six lignes, quatre à réparer, un rôle expliqué pour chacune');
  { // Bloc 6 : la classe de la séance fait foi, même si elle ne ressemble pas à « 1B » (classe d'essai, 3e).
    const sig = (signature, classe) => M1.verifie('signature', { nom: 'Lina Dupont', signature }, classe);
    assert.ok(sig('Lina Dupont, Test', 'Test') === '' && sig('Lina Dupont, 3F', '3F') === '' && sig('Lina Dupont, 1C', '1C') === '', 'bloc 6 : signature acceptée avec la classe de la séance, quelle qu’elle soit');
    assert.ok(sig('Lina Dupont', 'Test') !== '' && sig('Lina Dupont, 1B', 'Test') !== '', 'bloc 6 : sans la classe de la séance, la signature est refusée');
    assert.ok(sig('Lina Dupont TEST', '') === '' && sig('Lina Dupont, Test', undefined) === '' && sig('Lina Dupont', '') !== '' && sig('moi', '') !== '', 'bloc 6 : sans séance (aperçu professeur), une classe écrite après le nom suffit, même « TEST » ; sans rien après le nom, refus');
    assert.ok(sig('Lina Dupont, 3F', '') === '' && /exemple : 1B/.test(sig('Lina Dupont', '')), 'bloc 6 : hors séance, la classe est lue dans la signature (1re à 7e)');
  }
  assert.ok(/let trouve = 0, clics = total;/.test(s) && /Un clic perdu\./.test(s) && /quatre clics/.test(BLOCS[0].avant), 'bloc 1 : autant de clics que de lignes à réparer — cliquer partout ne répare pas le mail');
  assert.ok(/class="email mail-rate"/.test(BLOCS[0].avant) && /Bonjour Camille,/.test(BLOCS[0].avant) && !/<details>/.test(BLOCS[0].avant.split('<h3>')[0]),
    'bloc 1 : sans script, le mail réparé est lisible ; plus de repères à déplier un par un');
  assert.ok(/data-rappel="corrNom"/.test(BLOCS[9].avant) && /data-rappel="corrAdresse"/.test(BLOCS[9].avant) && /Demande à ton professeur/.test(BLOCS[9].avant) && typeof BLOCS[9].arrive === 'function',
    'bloc 10 : le correspondant tiré au sort, et « demande à ton professeur » tant qu’aucun nom n’est là');
  { // Le correspondant : demandé au serveur, gardé, jamais redemandé ; seul, l'élève attend ; hors suivi, rien.
    const gardes = {}, appels = [], repere = { isConnected: true };
    const api = r => ({ suivi: true, zone: { querySelector: () => repere }, valeurs: () => gardes, garde: (k, v) => { gardes[k] = v; }, rappels: () => { gardes.redessine = true; },
      serveur: (nom, cours) => { appels.push(nom + ':' + cours); return Promise.resolve(r); } });
    M1.correspondant(Object.assign(api({}), { suivi: false }));
    assert.ok(!appels.length, 'bloc 10 : hors suivi, aucun appel');
    M1.correspondant(api({ adresse: 'lucas.dupont@arcampin.be', nom: 'Lucas Dupont', prenom: 'Lucas' }));
    setImmediate(() => {
      assert.ok(appels.join() === 'correspondant:messagerie-1' && gardes.corrAdresse === 'lucas.dupont@arcampin.be' && gardes.corrNom === 'Lucas Dupont' && gardes.corrPrenom === 'Lucas' && gardes.redessine,
        'bloc 10 : le nom, le prénom et l’adresse du correspondant sont gardés et affichés');
      M1.correspondant(api({ adresse: 'autre@arcampin.be' }));
      assert.ok(appels.length === 1, 'bloc 10 : un correspondant déjà connu n’est pas redemandé');
    });
  }
  assert.ok(M1.nomDe('jean-luc.van.den.berg2@arcampin.be') === 'Jean-Luc Van Den Berg' && M1.GESTES_PERMIS.length === 5 && typeof FIN.diplome === 'function' && FIN.diplome({}) === null,
    'écran de fin : le permis de mail, cinq gestes, le nom lu dans l’adresse');
  assert.ok(/\.permis-tampon\{/.test(page) && /\.rate-ligne\{/.test(page) && /\.repere\.correspondant\{/.test(page), 'la page porte les styles du mail raté, du correspondant et du permis');
  for (const f of ['tableau.js', 'sequence-eleve.js'])
    assert.ok(!/MessagerieVisuels|'domaine'|value *===? *["'][a-z0-9-]+["']/.test(fs.readFileSync(__dirname + '/../pas-a-pas/' + f, 'utf8')),
      f + ' : aucun test sur le nom d’un cours');
}

// La grille du message coté : un tableau sur 5 au bloc 10, rappelé au bloc 11 avant l'envoi ; le bloc 12 a sa grille sur 5.
{const points=h=>[...h.matchAll(/<td>(\d)<\/td>/g)].map(m=>Number(m[1]));
 for(const [i,champ] of [[9,'extra'],[10,'avant'],[11,'avant']]){const p=points(BLOCS[i][champ]);assert.equal(p.length,5,'bloc '+(i+1)+' : cinq lignes');assert.equal(p.reduce((a,v)=>a+v,0),5,'bloc '+(i+1)+' : grille sur 5');}
 assert.match(BLOCS[10].avant,/Avant d’envoyer/);assert.match(BLOCS[11].avant,/Répondre à tous/);assert.match(BLOCS[11].avant,/RE:/);
 assert.ok(!/n’est pas cotée/.test(s),'plus aucune mention « pas cotée » dans la fiche');}

// La vue d'Outlook est une image à part, demandée à l'ouverture du volet.
{assert.ok(fs.existsSync(base+'capture.webp')&&!fs.existsSync(base+'capture.js'),'capture.webp remplace capture.js');
 assert.ok(fs.statSync(base+'capture.webp').size<500000,'capture.webp reste sous 500 Ko');
 assert.ok(/<details><summary>Voir les champs dans Outlook<\/summary><img loading="lazy" src="[^"]*capture\.webp/.test(BLOCS[9].extra),'bloc 10 : image chargée à l’ouverture du volet');}

/* Bloc 9 → 10 (12/11/2026) : la question du professeur est recopiée, puis rappelée ; « n'envoie pas » en avertissement. */
{const g=BLOCS[9].gestes;
 assert.ok(g.some(c=>/data-rappel="questionProf"/.test(c.geste||c)),'bloc 10 : la question recopiée au bloc 9 est rappelée');
 assert.ok(/n’envoie pas encore/.test(g[g.length-1].attention)&&/adresse fictive de Camille/.test(g[0].attention),'bloc 10 : deux avertissements ⚠️, hors des cases');
 pareil(BLOCS[9].demos,{'6':['nouveau']},'bloc 10 : démo Nouveau message sous la case Objet');
 assert.ok(/Dans <b>Objet<\/b>/.test(g[5].geste||g[5]),'bloc 10 : la 6e case est celle de l’objet');}   // elle porte un but depuis le 01/12/2026

// Blocs 9 à 12 (dans le vrai Outlook) : une case à cocher par consigne, au moins un mot-clé en gras par case (Vincent, 13/11/2026).
// Un « ne fais pas » = un encadré ⚠️ à côté du geste, jamais dans le texte d'une case (règle du 12/11/2026).
{const cases=BLOCS.slice(8).flatMap(B=>B.gestes.map(c=>c.geste||c));
 pareil(BLOCS.slice(8).map(B=>B.gestes.length),[5,9,5,6],'les cases des blocs 9 à 12');
 const interdit=/(?:^|[.;:!?]\s+)(?:Ne|N[’'])\s?\S+ (?:pas|jamais|ni|aucun|rien)/,sansB=c=>c.replace(/<[^>]+>/g,'').replace(/\s+/g,' ').trim();
 cases.forEach(c=>{assert.ok(/<b[\s>]/.test(c),'case sans mot en gras : '+sansB(c).slice(0,70));
  assert.ok(!/<b[^>]*>[^<]*<span data-rappel/.test(c),'pas de rappel dans un gras : '+sansB(c).slice(0,70));
  assert.ok(!interdit.test(sansB(c))&&!/^⚠|class="attention"/.test(sansB(c)+c),'une interdiction dans une case : '+sansB(c).slice(0,70));});}
console.log('OK : Messagerie 01 sur le moteur commun — contrôles, 12 preuves, état partagé, cases, page.');
// Un but par vue, en titre, puis les gestes (Vincent, 30/11 et 01/12/2026). Les gestes d'un même but sont regroupés
// (« ensembles ») ; dans un bloc à plusieurs vues, la première case de chaque vue porte `but`, et elle seule.
{const fsB=require('node:fs'),assertB=require('node:assert/strict'),FB=require('../messagerie/pas-a-pas/fiche.js'),pageB=fsB.readFileSync(__dirname+'/../messagerie/pas-a-pas/index.html','utf8');let buts=0,vues=0;
FB.BLOCS.forEach((B,i)=>{if(!B.gestes)return;const premieres=new Set(),dans=new Set();
  (B.ensembles||[]).forEach(e=>{premieres.add(e[0]);e.forEach((n,k)=>{assertB.ok(n>=1&&n<=B.gestes.length&&!dans.has(n),'bloc '+(i+1)+' : case '+n+' hors du bloc ou dans deux vues');assertB.ok(k===0||n===e[k-1]+1,'bloc '+(i+1)+' : une vue = des cases qui se suivent');dans.add(n);});});
  B.gestes.forEach((g,k)=>{if(!dans.has(k+1))premieres.add(k+1);});vues+=premieres.size;
  assertB.ok(premieres.size<B.gestes.length,'bloc '+(i+1)+' : les gestes d’un même but sont regroupés');
  B.gestes.forEach((g,k)=>{const ou='bloc '+(i+1)+', case '+(k+1),but=g&&g.but;
    if(premieres.size<2||!premieres.has(k+1)){assertB.ok(!but,ou+' : pas de but ici (case qui n’ouvre pas sa vue)');return;}
    assertB.ok(typeof but==='string'&&but.trim(),ou+' : la vue n’a pas de but en titre (BUTS de fiche.js)');
    assertB.ok(!/[<>]/.test(but)&&!/[.;:]$/.test(but.trim())&&but.length<=60,ou+' : un titre court, en texte, sans point final : '+but);
    assertB.ok(!/(^|[.:] )(Je|J’)\b|\b(je|j’|mon|ma|mes)\b/.test(but),ou+' : but pas à l’impératif : '+but);buts++;});});
assertB.equal(buts,11,'buts de messagerie');assertB.equal(vues,11,'vues de messagerie');
assertB.match(pageB,/pas-a-pas\/blocs\.js\?v=[^"]*but-20261130/);assertB.match(pageB,/pas-a-pas\/fiche\.css\?v=[^"]*but-20261130/);assertB.match(pageB,/messagerie\/pas-a-pas\/fiche\.js\?v=[^"]*buts-20261201/);
console.log('OK messagerie : '+vues+' vues, chacune titrée par son but.');}

// Ouverture « Les applis que je connais » (04/12/2026) : la grille du poste, les icônes au tableau et dans le tri.
{const doc={head:{append(){}},createElement:()=>({}),createElementNS:()=>({setAttribute(){},set innerHTML(v){this.h=v;}})};
 const ctx=vm.createContext({window:{},document:doc,module:{exports:{}}});
 vm.runInContext(fs.readFileSync(base+'applis.js','utf8'),ctx);
 const A=ctx.module.exports, seq=JSON.parse(fs.readFileSync(__dirname+'/../pas-a-pas/sequences.json','utf8'))['messagerie-1'].moments;
 assert.equal(A.LISTE.length,12,'douze applis');
 const m=seq[1], tri=seq[2];
 assert.ok(m.type==='mots'&&m.applis===true&&m.titre===A.TITRE&&m.max>=A.LISTE.length,'moment 2 : la récolte des applis, au titre de l’écran du poste');
 assert.ok(tri.type==='tri'&&tri.source===1&&tri.titre==='On les classe','moment 3 : le tri range les applis récoltées');
 for(const [t] of m.exemples)assert.ok(A.cherche(t),'exemple reconnu : '+t);
 // Le serveur renvoie les mots en minuscules, sans accents : ils doivent retrouver leur appli.
 for(const a of A.LISTE)assert.equal(A.cherche(a.nom.toLowerCase()).id,a.id,a.nom);
 assert.equal(A.cherche('lent'),null,'un mot ordinaire n’est pas une appli');
 assert.ok(/APPLIS_MOMENTS = \['Les applis que je connais', 'On les classe'\]/.test(s),'les icônes seulement dans les deux moments de l’ouverture');
 const fin=seq[seq.length-2]; assert.ok(fin.type==='mots'&&fin.question==='Un e-mail, c’est…'.replace('’',"'")&&!fin.applis&&seq[seq.length-1].titre==='Bascule','le nuage « Un e-mail, c’est… » gardé, juste avant la Bascule');
 // Vincent, 06/12/2026 : à la Bascule, la fiche s'ouvre plafonnée aux blocs 1 à 8 (atelier) ; la suite s'ouvre au tableau.
 {const b=seq[seq.length-1]; assert.ok(b.type==='atelier'&&b.blocs[0]===1&&b.blocs[1]===8,'la Bascule ouvre les blocs 1 à 8 seulement');}
 assert.ok(!/<image|href=|url\(http/.test(fs.readFileSync(base+'applis.js','utf8')),'icônes dessinées : aucune image externe');}
