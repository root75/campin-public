/* Mon portail : la page publique ne porte aucune donnée d'élève, et le vrai script la remplit avec la réponse du serveur. */
const fs = require('node:fs'), vm = require('node:vm'), assert = require('node:assert/strict');
const html = fs.readFileSync(require.resolve('../portail/index.html'), 'utf8');
const script = fs.readFileSync(require.resolve('../portail/portail.js'), 'utf8');

// La page au repos est l'état public.
assert.match(html, /id="non-connecte">[\s\S]*Tu n'es pas connecté/);
assert.match(html, /id="maintenant" hidden/);
assert.doesNotMatch(html, /[a-z0-9.]+@arcampin\.be/i, 'Aucune adresse dans la page publique');
// Dans l'iframe Apps Script, un lien sans target="_top" ne s'ouvre pas.
for (const a of html.match(/<a\b[^>]*>/g)) assert.match(a, /target="_top"/, a);
assert.match(html, /Professeur : M\. Louviaux/);
// Le hibou de l'école, par son adresse absolue (la page est aussi servie par Apps Script), et la place de l'extension.
assert.match(html, /src="https:\/\/root75\.github\.io\/campin-public\/assets\/logo-campin\.png"/);
assert.ok(fs.existsSync(require.resolve('../assets/logo-campin.png')));
assert.match(html, /id="bandeau-extension" hidden/);
// Le lanceur d'applis (assets/lanceur.js) : sa place dans le bandeau, et le script par son adresse absolue.
assert.match(html, /<header class="bandeau">[\s\S]*<div data-lanceur-applis><\/div>[\s\S]*<\/header>/);
assert.match(html, /<script src="https:\/\/root75\.github\.io\/campin-public\/assets\/lanceur\.js"><\/script>/);
// Mes manuels numériques (02/12/2026) : sur la page, pas dans le menu des applis. Deux liens seuls vers les plateformes,
// en https, sans paramètre ni identifiant, chacun avec son icône servie par le site.
{ const bloc = html.slice(html.indexOf('<section class="manuels" id="manuels"'), html.indexOf('<section class="bas">'));
  const cartes = [...bloc.matchAll(/<a class="manuel" target="_top" href="([^"]+)"><img src="https:\/\/root75\.github\.io\/campin-public\/assets\/applis\/([^"]+)" alt="" width="48" height="48"><b>([^<]+)<\/b><span>([^<]+)<\/span><\/a>/g)];
  assert.deepEqual(cartes.map(c => c[3]), ['Pelckmans Portail', 'Plantyn (Scoodle)']);
  for (const [, url, ico] of cartes) {
    assert.match(url, /^https:\/\/(www\.pelckmansportail\.be|apps\.plantyn\.com)\/[a-z/]*$/, `${url} : l'adresse de la plateforme, sans paramètre`);
    assert.ok(fs.existsSync(require.resolve('../assets/applis/' + ico)), `${ico} est dans assets/applis/`);
  }
  assert.match(bloc, /<h2 id="manuels-h">📚 Mes manuels numériques<\/h2>/);
  // École en ligne (02/12/2026) : sa carte juste au-dessus des manuels, même gabarit, l'identifiant à part dit.
  const ecole = html.slice(html.indexOf('<section class="manuels" id="ecole"'), html.indexOf('<section class="manuels" id="manuels"'));
  assert.match(ecole, /<a class="manuel" target="_top" href="http:\/\/arcampin\.ecoleenligne\.be\/"><img src="https:\/\/root75\.github\.io\/campin-public\/assets\/applis\/ecole-en-ligne\.svg" alt="" width="48" height="48"><b>École en ligne<\/b><span>[^<]*autre identifiant<\/span><\/a>/);
  assert.doesNotMatch(fs.readFileSync(require.resolve('../assets/lanceur.js'), 'utf8'), /pelckmans|plantyn/i, 'les manuels sont sur la page, pas dans le lanceur'); }

function noeud(id){ return { id, hidden: /^(compte|maintenant|meteo|lien-prof|devoirs|annonces|date-nommer|devoirs-plie|a-faire|retards|bientot|a-jour|retards-plus|bientot-plus|lien-choisir)$/.test(id), textContent:'', href:'', children:[],
  addEventListener(){}, replaceChildren(...e){ this.children = e; } }; }
function lance(reponse, { suivi = true, devoirs, annonces } = {}){
  const els = new Map(), ajoutes = [];
  const $ = id => { if(!els.has(id)) els.set(id, noeud(id)); return els.get(id); };
  const pont = { withSuccessHandler(f){ this.f = f; return this; }, withFailureHandler(){ return this; }, portail(){ this.f(reponse); } };
  if(devoirs !== undefined) pont.mesDevoirs = function(apercu){ ctx.devoirsDemandes = apercu; this.f({ liste: devoirs }); };
  if(annonces !== undefined) pont.mesAnnonces = function(){ this.f({ liste: annonces }); };
  const ctx = { document:{ documentElement:{ dataset:{} }, getElementById:$, addEventListener(){}, createElement:t=>({ tag:t, textContent:'', enfants:[], append(...e){ this.enfants.push(...e); } }), head:{ append:s=>ajoutes.push(s) } },
    location:{ protocol:'https:', search:'', replace(u){ ctx.parti = u; } }, localStorage:{ getItem(){ throw Error('bloqué'); }, setItem(){} } };
  ctx.guets = []; ctx.setInterval = (f, ms) => ctx.guets.push({ f, ms }); ctx.clearInterval = () => {}; ctx.document.hidden = false;
  ctx.window = ctx; ctx.globalThis = ctx;
  if(suivi) ctx.google = { script:{ run:pont } };
  vm.runInNewContext(script, ctx);
  return { $, ajoutes, ctx };
}

// Élève reconnu : son prénom, le Classroom de sa classe, sa séance ; l'avis public disparaît.
let p = lance({ email:'eleve@example.test', prenom:'Camille', classe:'2B', prof:false, mesCours:'https://x/exec', tableau:'',
  devoirs:'https://classroom.google.com/w/ABC/t/all', seance:{ titre:'Messagerie 02', url:'https://x/exec?cours=messagerie-2' } });
assert.equal(p.$('non-connecte').hidden, true);
assert.equal(p.$('bonjour').textContent, 'Bonjour Camille, ton cours t\'attend.', 'séance ouverte : le titre de la page le dit');
assert.equal(p.$('porte-devoirs').href, 'https://classroom.google.com/w/ABC/t/all');
assert.equal(p.$('devoirs-detail').textContent, 'Ouvrir le Classroom de 2B ▸');
assert.equal(p.$('maintenant').hidden, false); assert.equal(p.$('seance-lien').href, 'https://x/exec?cours=messagerie-2');
assert.equal(p.$('lien-prof').hidden, true);
assert.equal(p.ctx.document.documentElement.dataset.theme, 'light', 'Le stockage bloqué ne casse pas la page : clair par défaut');
assert.equal(p.$('theme').textContent, 'Mode sombre');
// Clair par défaut, dans la page comme dans le script ; le sombre est un choix, gardé dans le navigateur.
assert.match(html, /:root\{\s*--fond:#eef2f8;[\s\S]*?color-scheme:light;\s*\}\s*:root\[data-theme="dark"\]\{/);
assert.match(html, /id="theme" type="button">Mode sombre</);
assert.match(script, /theme\(garde === "dark" \? "dark" : "light"\)/);

// Les blocs des cours de M. Louviaux (Vincent, 06/12/2026) : cachés par la feuille de style tant que portail.js n'a pas
// posé data-mes-cours, c'est-à-dire pour la page publique et pour un élève qui n'est dans aucune de ses classes.
assert.match(html, /:root:not\(\[data-mes-cours\]\) :is\(\.portes,#du-jour,#mot-jour,#cette-annee,\.pied \.du-cours\)\{display:none!important\}/);
assert.match(html, /<a class="du-cours"[^>]*>Toutes les révisions<\/a>/);
assert.equal(p.ctx.document.documentElement.dataset.mesCours, 'oui', 'élève d\'une classe : les blocs du cours s\'affichent');
{ const x = lance({ email:'autre@example.test', prenom:'Alex', classe:'', prof:false, mesCours:'https://x/exec', devoirs:'', seance:null, tableau:'' });
  assert.equal(x.ctx.document.documentElement.dataset.mesCours, undefined, 'élève hors de ses classes : rien du cours');
  // Aucun lien pour choisir une classe (Vincent, 15/12/2026) : les élèves des autres professeurs passent ici.
  assert.ok(!/Choisir ma classe|lien-choisir/.test(html + script), 'pas de lien « Choisir ma classe »');
  assert.ok(!/classe à choisir|Choisir ma classe/.test(x.$('compte').textContent + JSON.stringify(x.$('compte').children)), 'pas de lien dans le bandeau du compte');
  const pr = lance({ email:'prof@example.test', prenom:'Vincent', classe:'', prof:true, mesCours:'https://x/exec', tableau:'https://x/exec?vue=prof', classes:[] });
  assert.equal(pr.ctx.document.documentElement.dataset.mesCours, 'oui', 'le professeur voit tout');
  // Vincent, 19/12/2026 : les portes « Mes cours » / « Je révise » et les révisions sont pour les élèves.
  assert.equal(pr.ctx.document.documentElement.dataset.prof, 'oui', 'le professeur : portes et révisions des élèves cachées');
  const ap = lance({ email:'prof@example.test', prenom:'Vincent', classe:'', prof:true, apercu:'3F', mesCours:'https://x/exec', tableau:'https://x/exec?vue=prof', classes:[] });
  assert.equal(ap.ctx.document.documentElement.dataset.prof, undefined, '« Voir en tant que » : le portail de l’élève, portes comprises'); }
// Outlook dans « Mon école », pour tous, à côté d'École en ligne.
{ const ecole = html.slice(html.indexOf('<section class="manuels" id="ecole"'), html.indexOf('<section class="manuels" id="manuels"'));
  assert.match(ecole, /href="https:\/\/outlook\.cloud\.microsoft\/mail\/"[^>]*><img[^>]*outlook\.svg"[^>]*><b>Outlook<\/b>/); }

// Classe sans Classroom noté : le lien général reste, pas de séance.
p = lance({ email:'eleve@example.test', prenom:'Sam', classe:'2E', prof:false, mesCours:'https://x/exec', devoirs:'', seance:null, tableau:'' });
assert.equal(p.$('porte-devoirs').href, ''); assert.equal(p.$('maintenant').hidden, true);
assert.equal(p.$('bonjour').textContent, 'Bonjour Sam, par où commences-tu ?');
// Le bloc du cours ouvert : en premier dans la page, avant les portes, et dans sa forme mise en avant.
assert.match(html, /<section class="avis seance" id="maintenant" hidden>[\s\S]*Continuer mon cours ▸[\s\S]*<nav class="portes"/);
assert.match(html, /\.avis\.seance\{background:var\(--accent\)/);

// Compte hors école servi par Apps Script : la page reste publique.
p = lance({ email:'' });
assert.equal(p.$('non-connecte').hidden, false); assert.equal(p.$('compte').hidden, true);

// Page publique : une seule question au serveur ; « oui » mène à la page connectée, « non » ne fait rien.
p = lance(null, { suivi:false });
assert.equal(p.ajoutes.length, 1); assert.match(p.ajoutes[0].src, /\/exec\?vue=connecte$/);
p.ctx.campinConnecte(false); assert.equal(p.ctx.parti, undefined);
p.ctx.campinConnecte(true); assert.match(p.ctx.parti, /\/exec\?vue=portail$/);

// Météo : les mots et le conseil.
const { dateNom, dateJour } = p.ctx.PortailEssai;
// La date : en toutes lettres, et sous la forme AAAAMMJJ des noms de travaux. Elle s'affiche sans connexion.
assert.equal(dateNom(new Date(2026, 0, 5)), '20260105');
assert.equal(dateJour(new Date(2026, 10, 23)), 'Lundi 23 novembre 2026');
assert.equal(p.$('date').hidden, false); assert.match(p.$('date-nom').textContent, /^\d{8}$/);
// Peu de distractions : pas de Canva ni de messagerie instantanée sur la page d'accueil.
assert.doesNotMatch(html, /canva|chat\.google/i);
assert.match(html, /href="https:\/\/www\.lejde\.be\/"/); assert.match(html, /href="https:\/\/www\.franceinfo\.fr\/replay-radio\/france-info-junior\/"/);
assert.doesNotMatch(html, /1jour1actu/i, '1jour1actu refuse notre lecteur de flux : le portail ne l\'annonce plus');
// Quelques nouvelles : le plus récent d'abord, les titres sans date à la fin, rien d'autre qu'un lien https, pas de doublon.
const { nouvelles, quandNouvelle } = p.ctx.PortailEssai;
const A = [{ titre:'Vieux', lien:'https://a.test/1', source:'A', date:'2026-11-20' }, { titre:'Sans date', lien:'https://a.test/2', source:'A' },
  { titre:'Neuf', lien:'https://b.test/3', source:'B', date:'2026-11-27' }, { titre:'Neuf aussi', lien:'https://a.test/4', source:'A', date:'2026-11-27' },
  { titre:'Piège', lien:'javascript:alert(1)', date:'2026-11-28' }, { titre:'', lien:'https://a.test/5', date:'2026-11-28' },
  { titre:'Vieux, en double', lien:'https://a.test/1', date:'2026-11-28' }, { titre:'Date illisible', lien:'https://a.test/6', date:'hier' }];
assert.deepEqual(Array.from(nouvelles(A), a => a.titre), ['Neuf', 'Neuf aussi', 'Vieux', 'Sans date', 'Date illisible']);
assert.equal(nouvelles(null).length, 0);
{ const midi = Date.UTC(2026, 10, 28, 11);   // samedi 28 novembre 2026, midi à Bruxelles
  assert.equal(quandNouvelle('2026-11-28', midi), "aujourd'hui"); assert.equal(quandNouvelle('2026-11-27', midi), 'hier');
  assert.equal(quandNouvelle('2026-11-25', midi), 'mercredi 25 novembre'); assert.equal(quandNouvelle('', midi), ''); assert.equal(quandNouvelle('27/11', midi), ''); }
// Le fichier publié : des titres, tous en https, tous d'un journal que le lecteur lit encore.
const actus = JSON.parse(fs.readFileSync(require.resolve('../portail/actus.json'), 'utf8')).actus;
assert.ok(actus.length >= 4);
{ const { SOURCES } = require('../outils/actus.cjs');
  for (const a of actus) { const s = SOURCES.find(x => x.nom === a.source); assert.ok(s, 'source inconnue : ' + a.source);
    assert.equal(new URL(a.lien).protocol, 'https:'); assert.equal(new URL(a.lien).hostname, s.domaine); assert.ok(a.titre.length >= 8); } }
// La météo : tests/meteo.cjs (portail/meteo.js, 06/12/2026).
console.log('portail : page publique, élève reconnu, hors école, redirection et météo vérifiés.');

// Mes révisions : seulement celles des cours de l'élève, sans doublon, et jamais une adresse hors du site.
{
  const { revisionsDe } = lance({ email:'' }).ctx.PortailEssai;
  const table = JSON.parse(fs.readFileSync(require.resolve('../revisions/revisions.json'), 'utf8')).cours;
  const r = revisionsDe(['python-1', 'cours-inconnu', 'python-1'], table);
  assert.equal(r.length, 1, 'python-1, une seule fois, et rien pour un cours inconnu');
  assert.deepEqual(Array.from(r[0].activites, a => a.genre), ["L'essentiel", 'Quiz', 'Cartes', 'Mots croisés']);
  const grille = r[0].activites[3];
  assert.equal(grille.url, 'https://root75.github.io/campin-public/mots-croises/?cours=python-1');
  assert.equal(grille.jeu, 'mots-croises', 'Les mots croisés se jouent dans le portail');
  assert.equal(r[0].activites[1].jeu, '', 'Le quiz reste un lien');
  assert.equal(revisionsDe([], table).length, 0); assert.equal(revisionsDe(undefined, table).length, 0);
  // Chaque activité suivie porte la clé de son « fait / à faire » ; une clé bizarre est écartée.
  assert.equal(r[0].activites.find(a => a.genre === 'Quiz').suivi, 'quiz:python-1'); assert.equal(r[0].activites.find(a => a.genre === "L'essentiel").suivi, '');
  assert.equal(revisionsDe(['x'], { x:{ titre:'X', activites:[{ genre:'Quiz', chemin:'x/', suivi:'<b>' }] } })[0].activites[0].suivi, '');
  const piege = { x:{ titre:'Piège', activites:[{ genre:'A', chemin:'//ailleurs.example/' }, { genre:'B', chemin:'../../x' }, { genre:'', chemin:'ok/' }, { genre:'C', chemin:'javascript:alert(1)' }] } };
  assert.equal(revisionsDe(['x'], piege).length, 0, 'Un cours dont aucune activité ne tient sur le site ne s\'affiche pas');
  assert.equal(revisionsDe(['__proto__'], table).length, 0);
  assert.match(html, /id="revisions" hidden/, 'Le panneau des révisions est caché tant que le serveur n\'a pas répondu');
  assert.match(html, /id="jeu-portail" hidden/, 'La grille dans le portail est fermée au départ');
}
// « Je révise » mène à l'année de la classe.
{
  const q = lance({ email:'e@example.test', prenom:'A', classe:'2B', prof:false, mesCours:'https://x/exec', tableau:'', devoirs:'', cours:[], seance:null });
  assert.equal(q.$('porte-revise').href, 'https://root75.github.io/campin-public/revisions/?niveau=2');
  assert.equal(q.$('toutes-revisions').href, 'https://root75.github.io/campin-public/revisions/?niveau=2');
}
// Mes devoirs : ce que le portail écrit à partir de la liste du serveur.
{
  const { devoirsA } = lance({ email:'' }).ctx.PortailEssai;
  const t = Date.UTC(2026, 10, 23, 9, 0);   // lundi 23 novembre 2026, 10 h à Bruxelles
  const l = Array.from(devoirsA([
    { titre:'Portrait', lien:'https://classroom.google.com/c/x/a/1', echeance:t - 3 * 86400000, etat:'retard' },
    { titre:'Pour ce soir', lien:'https://classroom.google.com/c/x/a/2', echeance:t + 3600000, etat:'a-rendre' },
    { titre:'Pour demain', lien:'https://ailleurs.example/', echeance:t + 86400000, etat:'a-rendre' },
    { titre:'Sans date', lien:'', echeance:0, etat:'a-rendre' },
    { titre:'Déjà rendu', lien:'https://classroom.google.com/c/x/a/5', echeance:t - 86400000, etat:'rendu' },
    { titre:'Corrigé', lien:'https://classroom.google.com/c/x/a/6', echeance:0, etat:'corrige' },
    { titre:'État inventé', lien:'', echeance:0, etat:'constructor' }, { titre:'  ', etat:'rendu' }, null
  ], t), x => ({ ...x }));
  assert.deepEqual(l.map(x => x.mot), ['En retard', 'À rendre', 'À rendre', 'À rendre', 'Rendu', 'Corrigé']);
  assert.equal(l[0].quand, "c'était pour le vendredi 20 novembre"); assert.equal(l[1].quand, "pour aujourd'hui");
  assert.equal(l[2].quand, 'pour demain'); assert.equal(l[2].lien, '', 'Un lien hors Classroom est retiré');
  assert.equal(l[3].quand, ''); assert.equal(l[4].quand, '', 'Un devoir rendu ne rappelle plus son échéance');
  assert.equal(l[4].classe, 'fait'); assert.equal(l[0].classe, 'retard');
  // La cote : seulement sur un devoir corrigé, avec son total ; écrite à la française.
  const { cote } = lance({ email:'' }).ctx.PortailEssai;
  assert.equal(cote(7.5, 10), '7,5 / 10'); assert.equal(cote(0, 10), '0 / 10'); assert.equal(cote(16, 20), '16 / 20');
  for (const [n, s] of [[undefined, 10], [null, 10], ['7', 10], [7, 0], [7, undefined], [-1, 10], [NaN, 10]]) assert.equal(cote(n, s), '');
  const c = Array.from(devoirsA([
    { titre:'Corrigé coté', lien:'', echeance:0, etat:'corrige', note:7.5, sur:10 },
    { titre:'Corrigé sans cote', lien:'', echeance:0, etat:'corrige' },
    { titre:'Rendu, cote glissée par erreur', lien:'', echeance:0, etat:'rendu', note:4, sur:10 }], t), x => x.cote);
  assert.deepEqual(c, ['7,5 / 10', '', ''], 'Pas de cote hors d\'un devoir corrigé');
  assert.ok(l.every(x => x.cote === ''));
  assert.match(html, /id="devoirs-points" hidden/, 'La phrase sur les points reste cachée tant qu\'aucune cote n\'est affichée');
  assert.equal(devoirsA(null, t).length, 0);
  assert.match(html, /id="devoirs" hidden/, 'Le panneau des devoirs est caché tant que le serveur n\'a rien donné');
}
// Le panneau s'ouvre quand le serveur donne une liste ; il reste caché sans service Classroom, et sur un ancien serveur.
{
  const d = { email:'e@example.test', prenom:'A', classe:'3F', prof:false, mesCours:'https://x/exec', tableau:'', devoirs:'https://classroom.google.com/w/x/t/all', cours:[], seance:null };
  let q = lance(d, { devoirs:[{ titre:'Portrait', lien:'https://classroom.google.com/c/x/a/1', echeance:0, etat:'a-rendre' }] });
  assert.equal(q.$('devoirs').hidden, false); assert.equal(q.$('bientot-liste').children.length, 1, 'Un devoir à rendre monte dans « À rendre bientôt »');
  assert.equal(q.$('devoirs-liste').children[0].textContent, 'Rien de rendu pour le moment.');
  assert.equal(q.$('devoirs-points').hidden, true, 'Aucune cote : pas de phrase sur les points');
  q = lance(d, { devoirs:[{ titre:'Portrait', lien:'https://classroom.google.com/c/x/a/1', echeance:0, etat:'corrige', note:8, sur:10 }] });
  // Les points sont repliés à l'ouverture : le devoir et son état se lisent, la cote attend « Voir mes points ».
  assert.equal(q.$('devoirs-plie').hidden, false); assert.equal(q.$('devoirs-voir').textContent, 'Voir mes points');
  assert.equal(q.$('devoirs-points').hidden, true); assert.ok(!JSON.stringify(q.$('devoirs-liste').children).includes('8 / 10'), 'Repliés : aucune cote à l\'écran');
  assert.ok(JSON.stringify(q.$('devoirs-liste').children).includes('Corrigé'));
  q.$('devoirs-voir').onclick();
  assert.equal(q.$('devoirs-points').hidden, false); assert.equal(q.$('devoirs-voir').textContent, 'Cacher mes points');
  assert.ok(JSON.stringify(q.$('devoirs-liste').children).includes('8 / 10'), 'La cote est écrite dans la ligne du devoir');
  q.$('devoirs-voir').onclick(); assert.ok(!JSON.stringify(q.$('devoirs-liste').children).includes('8 / 10'));
  assert.ok(html.indexOf('id="annonces"') < html.indexOf('id="devoirs"'), 'Les annonces passent avant les devoirs et les points');
  assert.match(html, /Pour les autres cours, ouvre <a target="_top" href="http:\/\/arcampin\.ecoleenligne\.be\/">École en ligne<\/a>/);
  q = lance(d, { devoirs:[] }); assert.equal(q.$('devoirs').hidden, false, 'Liste vide : « Aucun devoir pour le moment »');
  q = lance(d, { devoirs:null }); assert.notEqual(q.$('devoirs').hidden, false, 'Sans service Classroom, pas de panneau');
  q = lance(d); assert.notEqual(q.$('devoirs').hidden, false, 'Ancien serveur sans mesDevoirs : pas d\'erreur, pas de panneau');
  q = lance({ ...d, prof:true }, { devoirs:[] }); assert.notEqual(q.$('devoirs').hidden, false);
  // « Voir en tant que » : le professeur voit les devoirs publiés du cours de la classe ; le serveur reçoit la classe.
  q = lance({ ...d, prof:true, apercu:'3F', classes:[] }, { devoirs:[
    { titre:'Sondage', lien:'https://classroom.google.com/c/x/a/7', echeance:Date.now() + 86400000, etat:'a-rendre' },
    { titre:'Ancien devoir', lien:'https://classroom.google.com/c/x/a/8', echeance:Date.now() - 7 * 86400000, etat:'passe' }] });
  assert.equal(q.$('devoirs').hidden, false); assert.equal(q.ctx.devoirsDemandes, '3F');
  assert.equal(q.$('devoirs-liste').children.length, 1); assert.equal(q.$('bientot-liste').children.length, 1);
  assert.equal(q.$('retards').hidden, true, 'Aperçu : « Passé » n\'est jamais un retard');
  assert.ok(JSON.stringify(q.$('devoirs-liste').children).includes('Passé'), 'Échéance passée, sans remise : « Passé », ni en retard ni rendu');
  q = lance(d, { devoirs:[] }); assert.equal(q.ctx.devoirsDemandes, '', 'Un élève ne demande aucun aperçu');
  { const { devoirsA } = q.ctx.PortailEssai, t = Date.UTC(2026, 10, 23, 9, 0);
    const p = devoirsA([{ titre:'Ancien', lien:'', echeance:t - 3 * 86400000, etat:'passe' }], t)[0];
    assert.equal(p.mot, 'Passé'); assert.equal(p.classe, 'passe'); assert.equal(p.quand, "c'était pour le vendredi 20 novembre"); assert.equal(p.cote, ''); }
}
// « À faire » en haut (04/12/2026) : les retards en grand, trois au plus, puis « À rendre bientôt » ; le reste se déplie.
{
  assert.match(html, /id="a-faire" hidden/);
  assert.ok(html.indexOf('id="maintenant"') < html.indexOf('id="a-faire"'), 'Le cours en cours reste au-dessus des retards');
  assert.ok(html.indexOf('id="a-faire"') < html.indexOf('class="portes"'), 'Les retards passent avant les portes');
  const d = { email:'e@example.test', prenom:'A', classe:'3F', prof:false, mesCours:'https://x/exec', tableau:'', devoirs:'https://classroom.google.com/w/x/t/all', cours:[], seance:null };
  const t = Date.now(), L = (titre, etat, j) => ({ titre, lien:'https://classroom.google.com/c/x/a/' + titre, echeance: t + j * 86400000, etat });
  const liste = [L('R1','retard',-9), L('R2','retard',-7), L('R3','retard',-5), L('R4','retard',-2),
    L('A1','a-rendre',1), L('A2','a-rendre',2), L('A3','a-rendre',4), L('A4','a-rendre',6), L('A5','a-rendre',8),
    { titre:'Fait', lien:'', echeance:0, etat:'corrige', note:8, sur:10 }];
  let q = lance(d, { devoirs: liste });
  assert.equal(q.$('a-faire').hidden, false); assert.equal(q.$('retards').hidden, false); assert.equal(q.$('bientot').hidden, false);
  assert.equal(q.$('retards-titre').textContent, 'Tu as 4 travaux en retard');
  const titres = id => q.$(id).children.map(li => li.enfants[0].enfants[1].textContent);
  assert.deepEqual(titres('retards-liste'), ['R1','R2','R3'], 'Les trois plus anciens retards, dans l\'ordre du serveur');
  assert.ok(JSON.stringify(q.$('retards-liste').children).includes('Ouvrir dans Classroom'));
  assert.equal(q.$('retards-plus').hidden, false); assert.equal(q.$('retards-voir').textContent, "Voir l'autre ▸");
  assert.deepEqual(titres('bientot-liste'), ['A1','A2','A3']); assert.equal(q.$('bientot-voir').textContent, 'Voir tout (5) ▸');
  assert.deepEqual(titres('devoirs-liste'), ['Fait'], 'Plus bas, seulement les rendus et corrigés');
  assert.equal(q.$('a-jour').hidden, true);
  q.$('retards-voir').onclick(); assert.deepEqual(titres('retards-liste'), ['R1','R2','R3','R4']);
  assert.equal(q.$('retards-voir').textContent, 'Montrer moins');
  assert.deepEqual(titres('bientot-liste'), ['A1','A2','A3'], 'Déplier les retards ne déplie pas le reste');
  q.$('devoirs-voir').onclick(); assert.deepEqual(titres('retards-liste'), ['R1','R2','R3','R4'], 'Voir ses points garde ce qui est déplié');
  q.$('retards-voir').onclick(); assert.equal(q.$('retards-liste').children.length, 3);
  q = lance(d, { devoirs: [L('R1','retard',-1)] });
  assert.equal(q.$('retards-titre').textContent, 'Tu as 1 travail en retard'); assert.equal(q.$('retards-plus').hidden, true);
  assert.equal(q.$('bientot').hidden, true);
  q = lance(d, { devoirs: [{ titre:'Fait', lien:'', echeance:0, etat:'rendu' }] });
  assert.equal(q.$('a-jour').hidden, false, 'Tout rendu : « Tu es à jour »'); assert.equal(q.$('retards').hidden, true);
  q = lance(d, { devoirs: [] });
  assert.equal(q.$('a-jour').hidden, true, 'Aucun devoir du tout : rien à fêter');
  q = lance(d, { devoirs: null }); assert.notEqual(q.$('a-faire').hidden, false, 'Sans service Classroom : pas de bandeau');
}
// Un retard de plus de deux semaines (04/12/2026) quitte le bandeau rouge : « Non rendu », en gris, en bas de la liste.
{
  const d = { email:'e@example.test', prenom:'A', classe:'3F', prof:false, mesCours:'https://x/exec', tableau:'', devoirs:'https://classroom.google.com/w/x/t/all', cours:[], seance:null };
  const t = Date.now(), J = 86400000, L = (titre, etat, j) => ({ titre, lien:'https://classroom.google.com/c/x/a/' + titre, echeance: t + j * J, etat });
  const q = lance(d, { devoirs: [L('Septembre','retard',-80), L('Récent','retard',-13), L('Rendu','rendu',-3)] });
  const titres = id => q.$(id).children.map(li => li.enfants[0].enfants[1].textContent);
  assert.deepEqual(titres('retards-liste'), ['Récent']); assert.equal(q.$('retards-titre').textContent, 'Tu as 1 travail en retard');
  assert.deepEqual(titres('devoirs-liste'), ['Rendu', 'Septembre'], 'Le vieux retard passe en bas, après les rendus');
  const vieux = q.$('devoirs-liste').children[1];
  assert.equal(vieux.className, 'clos'); assert.equal(vieux.enfants[0].enfants[0].textContent, 'Non rendu');
  assert.equal(vieux.enfants[0].enfants.length, 2, 'Ni date à rappeler, ni bouton');
  const seul = lance(d, { devoirs: [L('Septembre','retard',-80)] });
  assert.equal(seul.$('retards').hidden, true); assert.equal(seul.$('a-jour').hidden, true, 'Un vieux retard n\'est pas « à jour »');
}
// Les annonces du flux : ce que le portail écrit, et quand le panneau s'ouvre.
{
  const { annoncesA } = lance({ email:'' }).ctx.PortailEssai;
  const l = Array.from(annoncesA([
    { texte:'Interro lundi', date:Date.UTC(2026, 10, 20, 8), lien:'https://classroom.google.com/c/x/p/1' },
    { texte:'Lien douteux', date:0, lien:'https://ailleurs.example/' }, { texte:'  ' }, null,
    { texte:'Trois', date:1, lien:'' }, { texte:'Quatre, de trop', date:1, lien:'' }
  ]), x => ({ ...x }));
  assert.deepEqual(l.map(x => x.texte), ['Interro lundi', 'Lien douteux', 'Trois']);
  assert.equal(l[0].quand, 'vendredi 20 novembre'); assert.equal(l[1].quand, ''); assert.equal(l[1].lien, '', 'Un lien hors Classroom est retiré');
  assert.match(html, /id="annonces" hidden/, 'Le panneau des annonces est caché tant que le serveur n\'a rien donné');
  const d = { email:'e@example.test', prenom:'A', classe:'3F', prof:false, mesCours:'https://x/exec', tableau:'', devoirs:'https://classroom.google.com/w/x/t/all', cours:[], seance:null };
  let q = lance(d, { annonces:[{ texte:'Interro lundi', date:1, lien:'https://classroom.google.com/c/x/p/1' }] });
  assert.equal(q.$('annonces').hidden, false); assert.equal(q.$('annonces-liste').children.length, 1);
  const boite = q.$('annonces-liste').children[0].enfants[0];
  assert.equal(boite.tag, 'div', 'Une boîte, pas un lien : l\'annonce porte ses propres liens');
  assert.equal(boite.enfants.at(-1).tag, 'a'); assert.equal(boite.enfants.at(-1).href, 'https://classroom.google.com/c/x/p/1');
  // La mise en page : gras, paragraphes, puces, liens ; tout le reste est du texte, jamais du HTML.
  const { miseEnForme } = q.ctx.PortailEssai;
  const f = JSON.parse(JSON.stringify(miseEnForme('**Journal de classe 2F**\njeudi 26 novembre\n\n- Révise la feuille\n• et le site : https://root75.github.io/campin-public/x/.\n\n<img src=x onerror=alert(1)> **pas fermé')));
  assert.deepEqual(f.map(b => b.type), ['p', 'ul', 'p']);
  assert.deepEqual(f[0].lignes, [[{ t:'gras', v:'Journal de classe 2F' }], [{ t:'texte', v:'jeudi 26 novembre' }]]);
  assert.deepEqual(f[1].lignes[1], [{ t:'texte', v:'et le site : ' }, { t:'lien', v:'https://root75.github.io/campin-public/x/' }, { t:'texte', v:'.' }], 'Le point final ne fait pas partie de l\'adresse');
  assert.deepEqual(f[2].lignes, [[{ t:'texte', v:'<img src=x onerror=alert(1)> **pas fermé' }]], 'Du HTML dans une annonce reste du texte');
  assert.ok(!/innerHTML|insertAdjacentHTML/.test(script), 'Le portail n\'écrit jamais de HTML à partir d\'un texte');
  assert.equal(JSON.stringify(miseEnForme('javascript:alert(1) et ftp://x')).includes('"lien"'), false, 'Seules les adresses http(s) deviennent des liens');
  q = lance(d, { annonces:[{ texte:'**Titre**\nligne\n- a\n- b', date:0, lien:'' }] });
  const corps = q.$('annonces-liste').children[0].enfants[0].enfants[0];
  assert.deepEqual(corps.enfants.map(x => x.tag), ['p', 'ul']); assert.deepEqual(corps.enfants[0].enfants.map(x => x.tag || x), ['b', 'br', 'ligne']);
  assert.equal(corps.enfants[1].enfants.length, 2);
  q = lance(d, { annonces:[] }); assert.notEqual(q.$('annonces').hidden, false, 'Aucune annonce : pas de panneau vide');
  q = lance(d, { annonces:null }); assert.notEqual(q.$('annonces').hidden, false);
  q = lance(d); assert.notEqual(q.$('annonces').hidden, false, 'Ancien serveur sans mesAnnonces : pas d\'erreur, pas de panneau');
  q = lance({ ...d, prof:true }, { annonces:[{ texte:'x', date:1, lien:'' }] }); assert.notEqual(q.$('annonces').hidden, false);
}
// « Pour nommer ton travail » : seulement pour une classe qui suit un cours où l'on crée et nomme un document.
{
  const d = { email:'e@example.test', prenom:'A', classe:'1B', prof:false, mesCours:'https://x/exec', tableau:'', devoirs:'', seance:null };
  assert.match(html, /id="date-nommer" hidden/);
  let q = lance({ ...d, cours:['rat-de-ville-formatif'] }); assert.equal(q.$('date-nommer').hidden, false); assert.equal(q.$('date').hidden, false);
  q = lance({ ...d, classe:'3F', cours:['python-1'] }); assert.equal(q.$('date-nommer').hidden, true, 'Pas de document à nommer en Python');
  assert.equal(q.$('date').hidden, false, 'La date du jour reste pour tout le monde');
  q = lance({ ...d, prof:true, cours:[] }); assert.equal(q.$('date-nommer').hidden, true);
  q = lance({ email:'' }); assert.equal(q.$('date-nommer').hidden, true, 'Page publique : la date seule');
}

/* ----- Le chat de la classe : le portail (page d'accueil de toute l'école) n'interroge pas le serveur sans raison. ----- */
(async () => {
  assert.doesNotMatch(html, /id="chat"/, 'plus de section dans la page : le chat est un bouton en bas à droite');
  const d = { email:'eleve@example.test', prenom:'Camille', classe:'1B', prof:false, mesCours:'https://x/exec', cours:[] };
  const tic = () => new Promise(r => setImmediate(r));
  // Ni chat ni séance : rien n'est chargé ; seule la guette de la séance (30 s, l'heure qui suit) est programmée.
  let q = lance(d); assert.deepEqual(q.ctx.guets.map(g => g.ms), [15000]);
  assert.ok(!q.ajoutes.some(s => /chat\.js/.test(s.src || '')));
  // Séance en cours, chat fermé : une question par minute, et le script du chat n'est pas chargé.
  q = lance({ ...d, seance:{ titre:'Messagerie 01', url:'https://x' } }); await tic(); await tic();
  assert.deepEqual(q.ctx.guets.map(g => g.ms), [60000]); assert.ok(!q.ajoutes.some(s => /chat\.js/.test(s.src || '')));
  // Chat ouvert : le script est chargé depuis le site, et le bouton « 💬 Chat » est posé (pas de fil dans la page).
  q = lance({ ...d, chat:true });
  assert.deepEqual(q.ctx.guets.map(g => g.ms), [60000, 15000], 'une question par minute pour le chat, la guette de la séance à côté');
  const s = q.ajoutes.find(x => /^https:\/\/root75\.github\.io\/campin-public\/chat\/chat\.js/.test(x.src || '')); assert.ok(s, 'chat.js chargé à la demande');
  let bulle = null; q.ctx.CampinChat = { monte(){ throw Error('le fil ne se monte plus dans la page'); },
    bulle: o => (bulle = { o, vus:[], signale(n){ this.vus.push(n); }, retire(){ this.retiree = true; } }) };
  s.onload(); await tic(); assert.ok(bulle, 'bouton en bas à droite'); assert.deepEqual(bulle.vus, [0]);
  // La question de la minute : du nouveau ▸ la pastille ; le professeur a fermé ▸ le bouton disparaît.
  let rep = { ouvert:true, dernier:7 }; const lus = [];
  q.ctx.google.script.run.chatLire = function(depuis){ lus.push(depuis); this.f(rep); };
  q.ctx.guets[0].f(); await tic(); assert.deepEqual(lus, [1e9], 'on ne demande que le numéro du dernier message'); assert.deepEqual(bulle.vus, [0, 7]);
  rep = { ouvert:false }; q.ctx.guets[0].f(); await tic(); assert.equal(bulle.retiree, true, 'chat fermé : le bouton disparaît');
  // Le salon se ferme pendant que le panneau est ouvert : même effet.
  const premier = bulle; rep = { ouvert:true, dernier:9 }; q.ctx.guets[0].f(); await tic(); assert.notEqual(bulle, premier, 'rouvert : un nouveau bouton');
  bulle.o.surFerme(); assert.equal(bulle.retiree, true);
  // Onglet caché : aucune question.
  q.ctx.document.hidden = true; q.ctx.guets[0].f(); await tic(); assert.equal(lus.length, 3);
  // Le professeur et l'élève sans classe n'ont pas de chat sur le portail.
  assert.equal(lance({ ...d, prof:true, chat:true }).ajoutes.some(x => /chat\.js/.test(x.src || '')), false);
  assert.equal(lance({ ...d, classe:'', chat:true }).ajoutes.some(x => /chat\.js/.test(x.src || '')), false);
  console.log('Portail : chat de la classe en bas à droite, chargé seulement quand il est ouvert.');

  /* ----- La séance s'ouvre seule (Vincent, 26/11/2026), une fois par cours et par jour dans l'onglet. ----- */
  const fiche = '<html><head><title>Messagerie 02</title></head><body><p>cours</p></body></html>';
  const avecPage = q => { const remplace = []; q.ctx.DOMParser = class { parseFromString(){ return { querySelectorAll(){ return []; },
      head:{ childNodes:['tête'] }, body:{ childNodes:['corps'] } }; } };
    q.ctx.document.head.replaceChildren = (...n) => remplace.push(['head', ...n]);
    q.ctx.document.body = { replaceChildren:(...n) => remplace.push(['body', ...n]), append(){} };
    return remplace; };
  const stockage = () => { const m = new Map(); return { getItem:k => m.has(k) ? m.get(k) : null, setItem:(k, v) => m.set(k, String(v)), removeItem:k => m.delete(k), m,
    get choix(){ return [...m.keys()].filter(k => k.startsWith('portail-choisi:')).length; } }; };
  // Séance ouverte au chargement : le cours remplace le portail, sans chat ni guette derrière lui.
  const seance = { titre:'Messagerie 02', url:'https://x/exec?cours=messagerie-2' };
  {
    const ss = stockage(), demandes = [];
    const els = new Map(), $ = id => { if(!els.has(id)) els.set(id, noeud(id)); return els.get(id); };
    const pont = { withSuccessHandler(f){ this.f = f; return this; }, withFailureHandler(){ return this; },
      portail(){ this.f({ ...d, seance }); }, rejoindreSeance(){ demandes.push(1); this.f(fiche); } };
    const clics = [];
    const ctx = { document:{ documentElement:{ dataset:{} }, getElementById:$, addEventListener(t, f){ if(t === 'click') clics.push(f); }, createElement:t=>({ tag:t, textContent:'', enfants:[], append(){} }), head:{ append(){} } },
      location:{ protocol:'https:', search:'' }, localStorage:{ getItem(){ return null; }, setItem(){} }, sessionStorage:ss, guets:[],
      google:{ script:{ run:pont } } };
    ctx.setInterval = (f, ms) => ctx.guets.push({ f, ms }); ctx.clearInterval = () => {};
    const remplace = avecPage({ ctx });
    ctx.window = ctx; ctx.globalThis = ctx;
    vm.runInNewContext(script, ctx); await tic(); await tic();
    assert.equal(demandes.length, 1, 'le cours est demandé tout de suite');
    assert.deepEqual(remplace, [['head', 'tête'], ['body', 'corps']], 'le cours remplace le portail');
    assert.deepEqual(ctx.guets.map(g => g.ms).filter(ms => ms === 60000), [], 'pas de chat du portail derrière le cours');
    const recharge = () => { const c = { ...ctx, guets:[], document:{ ...ctx.document, addEventListener(){}, head:{ append(){} } } };
      c.setInterval = (f, ms) => c.guets.push({ f, ms }); c.window = c; c.globalThis = c;
      vm.runInNewContext(script, c); return c; };
    // Le portail revient sans que l'élève l'ait choisi (page rechargée, onglet rouvert, retour d'une évaluation) :
    // le cours s'ouvre de nouveau, tant que la séance court.
    recharge(); await tic(); await tic();
    assert.equal(demandes.length, 2, 'le cours revient devant à chaque arrivée sur le portail');
    assert.equal(ss.choix, 0, 'rien de noté tant que l\'élève n\'a pas choisi le portail');
    // Dans le cours, un clic ailleurs que sur « Mon portail » ne note rien ; le clic sur « Mon portail » note le choix.
    const clic = href => clics.forEach(f => f({ target:{ closest:sel => sel === 'a[href]' && href ? { getAttribute:() => href } : null } }));
    clic(''); clic('https://root75.github.io/campin-public/revisions/'); clic('https://classroom.google.com/');
    assert.equal(ss.choix, 0, 'un autre lien ne dit pas que l\'élève a choisi le portail');
    clic('https://root75.github.io/campin-public/portail/');
    assert.equal(ss.choix, 1, 'le clic sur « Mon portail » est noté');
    // Revenu par « Mon portail » : il y reste, avec son cours en premier et le bouton « Continuer mon cours ▸ ».
    const c3 = recharge(); await tic(); await tic();
    assert.equal(demandes.length, 2, 'celui qui a choisi le portail y reste');
    assert.equal($('maintenant').hidden, false); assert.equal($('seance-lien').href, seance.url);
    assert.equal($('bonjour').textContent, 'Bonjour ' + d.prenom + ', ton cours t\'attend.');
    assert.deepEqual(c3.guets.map(g => g.ms), [60000], 'le chat de la séance reste joignable depuis le portail');
    // Le choix vaut pour CE cours : une autre séance de la journée s'ouvre seule.
    pont.portail = function(){ this.f({ ...d, seance:{ titre:'Messagerie 03', url:'https://x/exec?cours=messagerie-3' } }); };
    recharge(); await tic(); await tic();
    assert.equal(demandes.length, 3, 'un autre cours ouvert le même jour s\'ouvre seul');
  }
  // Le serveur ne rend pas la fiche : le portail reste, et un clic vers le portail n'y note aucun choix
  // (aucun cours n'a été ouvert dans cette page).
  {
    const ss = stockage(), clics = [], els = new Map(), $ = id => { if(!els.has(id)) els.set(id, noeud(id)); return els.get(id); };
    const pont = { withSuccessHandler(f){ this.f = f; return this; }, withFailureHandler(){ return this; },
      portail(){ this.f({ ...d, seance }); }, rejoindreSeance(){ this.f(null); } };
    const ctx = { document:{ documentElement:{ dataset:{} }, getElementById:$, addEventListener(t, f){ if(t === 'click') clics.push(f); }, createElement:t=>({ tag:t, textContent:'', enfants:[], append(){} }), head:{ append(){} } },
      location:{ protocol:'https:', search:'' }, localStorage:{ getItem(){ return null; }, setItem(){} }, sessionStorage:ss, guets:[],
      google:{ script:{ run:pont } } };
    ctx.setInterval = (f, ms) => ctx.guets.push({ f, ms }); ctx.clearInterval = () => {}; ctx.window = ctx; ctx.globalThis = ctx;
    vm.runInNewContext(script, ctx); await tic(); await tic();
    assert.equal($('maintenant').hidden, false, 'fiche non servie : le cours reste proposé en premier');
    assert.equal(clics.length, 1);
    clics[0]({ target:{ closest:() => ({ getAttribute:() => 'https://root75.github.io/campin-public/portail/' }) } });
    assert.equal(ss.choix, 0, 'sans cours ouvert dans la page, rien n\'est noté');
  }
  // Séance ouverte APRÈS l'arrivée : la guette de 30 s la trouve et ouvre le cours, en journée de classe.
  {
    q = lance(d); const remplace = avecPage(q); q.ctx.sessionStorage = stockage();
    let rep = { seance:null }, demandes = 0;
    q.ctx.google.script.run.mesCours = function(){ this.f(rep); };
    q.ctx.google.script.run.rejoindreSeance = function(){ demandes++; this.f(fiche); };
    const RealDate = Date;
    const horloge = t => { q.ctx.Date = class extends RealDate { constructor(...a){ super(...(a.length ? a : [t])); } static now(){ return t; } }; };
    const guette = q.ctx.guets[0]; assert.equal(guette.ms, 15000);
    // Le dimanche (hors journée de classe) : aucune question.
    let lues = 0; q.ctx.google.script.run.mesCours = function(){ lues++; this.f(rep); };
    horloge(new RealDate(2026, 10, 29, 10, 0).getTime()); guette.f(); await tic(); assert.equal(lues, 0, 'hors journée de classe : rien');
    // Un jeudi à 10 h, pas encore de séance : on attend.
    horloge(new RealDate(2026, 10, 26, 10, 0).getTime()); guette.f(); await tic(); await tic(); assert.equal(lues, 1); assert.equal(demandes, 0);
    // Le professeur ouvre la séance : le cours s'ouvre seul.
    rep = { seance }; guette.f(); for(let i = 0; i < 5; i++) await tic();
    assert.equal(demandes, 1, 'le cours est demandé'); assert.deepEqual(remplace, [['head', 'tête'], ['body', 'corps']]);
    q.ctx.document.hidden = true; const avant = demandes; guette.f(); await tic(); assert.equal(demandes, avant, 'onglet caché : aucune question');
  }
  // Un seul onglet porte le cours (Vincent, 03/12/2026) : un nouvel onglet qui voit la marque du cours reste sur le portail ;
  // l'onglet du cours, rechargé, le retrouve ; une marque vieille de plus de 3 min (onglet planté) ne retient plus.
  {
    const ls = stockage(), demandes = [];
    let horlogeMs = new Date(2026, 11, 3, 10, 0).getTime();
    const onglet = (ss = stockage()) => {
      const els = new Map(), $ = id => { if(!els.has(id)) els.set(id, noeud(id)); return els.get(id); };
      const pont = { withSuccessHandler(f){ this.f = f; return this; }, withFailureHandler(){ return this; },
        portail(){ this.f({ ...d, seance }); }, rejoindreSeance(){ demandes.push(1); this.f(fiche); } };
      const sorties = [];
      const ctx = { document:{ documentElement:{ dataset:{} }, getElementById:$, addEventListener(){}, createElement:t=>({ tag:t, textContent:'', enfants:[], append(){} }), head:{ append(){} } },
        location:{ protocol:'https:', search:'' }, localStorage:ls, sessionStorage:ss, guets:[], google:{ script:{ run:pont } },
        addEventListener(t, f){ if(t === 'pagehide') sorties.push(f); } };
      const RealDate = Date; ctx.Date = class extends RealDate { constructor(...a){ super(...(a.length ? a : [horlogeMs])); } static now(){ return horlogeMs; } };
      ctx.setInterval = (f, ms) => ctx.guets.push({ f, ms }); ctx.clearInterval = () => {}; avecPage({ ctx });
      ctx.window = ctx; ctx.globalThis = ctx;
      vm.runInNewContext(script, ctx);
      return { ctx, $, ss, ferme(){ sorties.forEach(f => f()); } };
    };
    const A = onglet(); await tic(); await tic();
    assert.equal(demandes.length, 1, 'premier onglet : le cours s\'ouvre');
    assert.ok(ls.getItem('campin-cours-ouvert'), 'l\'onglet du cours pose sa marque');
    assert.ok(A.ctx.guets.some(g => g.ms === 30000), 'la marque est rafraîchie toutes les 30 s');
    const B = onglet(); await tic(); await tic();
    assert.equal(demandes.length, 1, 'nouvel onglet : le cours ne s\'ouvre pas une deuxième fois');
    assert.equal(B.$('maintenant').hidden, false, 'nouvel onglet : le portail, avec « Continuer mon cours ▸ » en haut');
    assert.equal(B.$('seance-lien').href, seance.url);
    assert.ok(B.ctx.guets.some(g => g.ms === 60000), 'nouvel onglet : le chat de la séance reste joignable');
    // L'onglet du cours est rechargé : il retire sa marque en partant, et retrouve son cours.
    A.ferme(); assert.equal(ls.getItem('campin-cours-ouvert'), null, 'la marque part avec l\'onglet');
    onglet(A.ss); await tic(); await tic();
    assert.equal(demandes.length, 2, 'l\'onglet du cours rechargé retrouve son cours');
    // Onglet du cours caché plus de 3 min (Chrome ralentit ou gèle les onglets cachés, la marque n'est plus
    // rafraîchie) : un nouvel onglet ne rouvre PLUS le cours, déjà montré aujourd'hui dans un autre onglet
    // (Vincent, 04/12/2026 : « chaque retour sur le portail, même sur un autre onglet, lance le cours »).
    horlogeMs += 2 * 60000; onglet(); await tic(); await tic();
    assert.equal(demandes.length, 2, 'marque de 2 min : toujours tenue');
    horlogeMs += 2 * 60000; const C = onglet(); await tic(); await tic();
    assert.equal(demandes.length, 2, 'marque de plus de 3 min : le cours déjà montré aujourd\'hui ne se rouvre pas');
    assert.equal(C.$('maintenant').hidden, false, 'ce nouvel onglet : le portail, avec « Continuer mon cours ▸ » en haut');
    // L'onglet qui a montré le cours, lui, le retrouve toujours.
    onglet(A.ss); await tic(); await tic();
    assert.equal(demandes.length, 3, 'l\'onglet du cours le retrouve encore');
  }
  // La fiche du cours (servie directement par ?vue=accueil) pose la même marque.
  { const seq = fs.readFileSync(require.resolve('../pas-a-pas/sequence-eleve.js'), 'utf8');
    assert.match(seq, /localStorage\.setItem\("campin-cours-ouvert", JSON\.stringify\(\{ onglet: moi, t: Date\.now\(\) \}\)\)/);
    assert.match(seq, /sessionStorage\.getItem\("campin-onglet"\)/); assert.match(seq, /addEventListener\("pagehide"/); }
  console.log('Portail : le cours ne s\'ouvre seul que dans le premier onglet ; les suivants gardent le portail.');
  // Le professeur et l'aperçu « Voir en tant que » ne sont jamais emmenés.
  assert.equal(lance({ ...d, prof:true }).ctx.guets.length, 0);
  assert.equal(lance({ ...d, apercu:'1B' }).ctx.guets.length, 0);
  console.log('Portail : la séance de la classe s\'ouvre seule à chaque arrivée, sauf pour l\'élève qui a choisi « Mon portail ».');
})().catch(e => { console.error(e); process.exit(1); });

