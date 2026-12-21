/* Messagerie 01, version 1re — Un mail correct. DONNÉES seulement : le moteur est pas-a-pas/blocs.js.
   Version ALLÉGÉE (Vincent, 21/12/2026) : un seul but, écrire un mail correct. Un modèle reste à l'écran, et l'élève
   envoie un vrai mail à chaque séance : à son professeur (blocs 1 à 3), à un camarade tiré au sort (blocs 4 à 6), puis
   seul, sans modèle (bloc 7). Ni Cc, ni « Répondre à tous », ni partie locale / domaine : Cc et Répondre viennent
   en Messagerie 02. La version complète (2e, cours messagerie-1) reste messagerie/pas-a-pas/ et ne change pas.
   Questions de preuve : preuves.json (6 versions par bloc, sauf les deux brouillons ; corrigées par le serveur). */
const COURS = 'messagerie-1-1re';
const VERSION_PARCOURS = 'v1';
const PRESENTATION = 'missions';
const ECRAN_LEGER = true;
const CONFETTIS = true;
const DECOUVERTES = [['🧰','Mail réparé'],['✍️','Premier mail écrit'],['📤','Premier mail envoyé'],['🙋','Question prête'],['📬','Camarade contacté'],['🔎','Mail vérifié'],['🏅','Mail écrit seul']];
const PREUVES = 'https://root75.github.io/campin-public/messagerie-1-1re/pas-a-pas/preuves.json?v=20261221';
const HORS_SUIVI = 'Entraînement libre : rien n’est transmis au professeur. En classe, ouvre Mes cours avec ton compte scolaire.';
const SEQUENCE = { contenus:true, classe:'messagerie-scene' };   // « Du message au mail » : visuel sms de messagerie/pas-a-pas/visuels.js

const M1R = (() => {
  const norm = s => String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/[’]/g,"'").replace(/\s+/g,' ').trim();
  const html = s => String(s||'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const FINS = ['bonne journee','bonne soiree','bonne fin de journee','a bientot','a demain','merci','merci beaucoup','merci d\'avance','merci et bonne journee','cordialement','bien a vous','bien a toi','bon week-end','bon weekend'];
  const SMS = /(^|[^a-z])(slt|bjr|stp|mrc|tkt|pk|pq|jsp|mdr|ptdr|wsh|bsr|dsl|koi|kan|bcp|tjr|jsuis|chui|svp)(?![a-z])/;
  const mots = s => norm(s).split(/[^a-z0-9'-]+/).filter(Boolean);
  const estFin = l => FINS.includes(norm(l).replace(/[\s!,.]+$/,''));

  /* Les cinq points d'un mail correct, contrôlés TOUS ensemble : la liste se coche pendant la frappe, et « Vérifier »
     donne toutes les corrections d'un coup. L'orthographe et le sujet ne sont pas jugés ici : le professeur lit.
     o = { objet, qui:'prof'|'camarade', question:bool } */
  function criteres(texte, nom, classe, o){
    const lignes = String(texte||'').replace(/\r/g,'').split('\n').map(l=>l.trim()).filter(Boolean);
    const c = (titre, err) => ({ nom:titre, err:err||'' });
    const exemple = o.qui==='prof' ? '« Bonjour Monsieur, » ou « Bonjour Madame, »' : '« Bonjour Noé, »';

    const ob = String(o.objet||'').trim(), nob = norm(ob).replace(/[\s!,.]+$/,'');
    const errObjet = !ob ? 'L’objet est vide : écris un titre de quelques mots.'
      : /^(bonjour|salut|coucou|merci|mail|un mail|mon mail|message|un message|mon message|objet|question|une question)$/.test(nob) ? 'L’objet « '+ob+' » ne dit pas de quoi parle ton mail. Écris un titre plus précis.'
      : /\?/.test(ob) || ob.length>60 ? 'L’objet est un titre court, pas une phrase entière : garde quelques mots.' : '';

    const tete = lignes[0]||'', salue = /^(bonjour|salut|bonsoir)\b/i.test(tete);
    const mot = (/^\S+?(?=[\s,]|$)/.exec(tete)||[''])[0];
    let errSalut = '';
    if(!salue || (o.qui==='prof' && !/^bonjour/i.test(tete))) errSalut = 'Commence par saluer : '+exemple+'.';
    else if(mot[0]!==mot[0].toUpperCase()) errSalut = '« '+mot[0].toUpperCase()+mot.slice(1)+' » prend une majuscule.';
    else if(o.qui==='prof' && !/^\S+ (monsieur|madame)(?![a-zà-ÿ])/i.test(tete)) errSalut = 'Pour un professeur, écris '+exemple+'.';
    else if(o.qui==='prof' && !/^\S+ (Monsieur|Madame)/.test(tete)) errSalut = '« Monsieur » et « Madame » prennent une majuscule.';
    else if(o.qui!=='prof' && !/^\S+ \p{L}/u.test(tete)) errSalut = 'Après « '+mot+' », écris le prénom de ton camarade, puis une virgule.';
    else if(o.qui!=='prof' && !/^\S+ \p{Lu}/u.test(tete)) errSalut = 'Le prénom de ton camarade prend une majuscule.';
    else if(!tete.includes(',')) errSalut = 'Mets une virgule à la fin de ta salutation : '+exemple+'.';
    else if(!/,$/.test(tete)) errSalut = 'Après la virgule, passe à la ligne avec la touche Enter ↵ : la salutation est seule sur sa ligne.';

    const iFin = lignes.findIndex((l,i)=>i>0 && estFin(l));
    // Salutation et message sur la même ligne : le message est lu quand même, sinon l'élève verrait deux erreurs pour une.
    const reste = salue && tete.includes(',') ? tete.slice(tete.indexOf(',')+1).trim() : '';
    const milieu = [reste, ...lignes.slice(salue ? 1 : 0, iFin<0 ? lignes.length : iFin)].filter(Boolean).join(' ');
    const phrases = milieu.split(/(?<=[.!?…])\s+/).filter(Boolean);
    const errMessage = milieu.length<15 ? 'Ton message est trop court : écris une phrase complète.'
      : SMS.test(norm(milieu)) ? 'Pas de langage SMS : écris les mots en entier.'
      : phrases.some(p=>!/^[^\p{L}\d]*[\p{Lu}\d]/u.test(p)) ? 'Chaque phrase commence par une majuscule.'
      : iFin>=0 && !/[.!?…]$/.test(milieu) ? 'Ta dernière phrase finit par un point'+(o.question ? ' d’interrogation « ? »' : '')+'.'
      : o.question && !/\?/.test(milieu) ? 'Pose ta question, avec un point d’interrogation « ? » à la fin.' : '';

    const errFin = iFin<0 ? 'Avant ta signature, écris une formule de fin, seule sur sa ligne : « Bonne journée, ».' : '';

    const sig = iFin<0 ? (lignes.length>2 ? lignes[lignes.length-1] : '') : lignes.slice(iFin+1).join(' '), n = mots(nom);
    const cl = String(classe||'').trim() || (/(?:^|[\s,:])([1-7]\s*[a-z]\d?)(?=$|[\s,.;])/i.exec(sig)||[])[1] || '';
    const errSig = n.length<2 ? 'Écris ton prénom et ton nom dans la première case : ils servent à vérifier ta signature.'
      : !sig ? 'Signe sous la formule de fin : ton prénom, ton nom et ta classe.'
      : !n.every(m=>mots(sig).includes(m)) ? 'Ta signature reprend ton prénom et ton nom : '+String(nom).trim()+'.'
      : !cl || !norm(sig).replace(/\s/g,'').includes(norm(cl).replace(/\s/g,'')) ? 'Ajoute ta classe après ton nom'+(cl ? ' : '+cl : '')+'.' : '';

    return [c('Un objet court, qui dit de quoi parle le mail', errObjet),
      c('Une salutation, seule sur sa ligne : '+(o.qui==='prof' ? '« Bonjour Monsieur, »' : '« Bonjour » et le prénom'), errSalut),
      c(o.question ? 'Une question complète, avec « ? »' : 'Un message en phrases complètes', errMessage),
      c('Une formule de fin, seule sur sa ligne', errFin),
      c('Ta signature : prénom, nom et classe', errSig)];
  }

  /* Bloc 1 — le mail raté : le jeu de Messagerie 01 (messagerie/pas-a-pas/fiche.js, M1.mailRate), avec un autre mail.
     Une fois réparé, ce mail EST le modèle des blocs suivants. */
  const RATE = [
    ['Objet', '(rien)', 'Ma saison préférée', 'L’objet : un titre court. Il dit de quoi parle le mail, avant même de l’ouvrir.'],
    ['', 'slt', 'Bonjour Monsieur,', 'La salutation : « Bonjour », puis « Monsieur » ou « Madame », et une virgule. Ensuite, on passe à la ligne.'],
    ['', 'Ma saison préférée est l’été, car je peux nager dans la mer.', '', 'Cette ligne est juste. Le message : une phrase complète, avec une majuscule et un point.'],
    ['', 'Bonne journée,', '', 'Cette ligne est juste. La formule de fin : elle termine le mail poliment.'],
    ['', 'moi', 'Lina Dupont, 1Z', 'La signature : le prénom, le nom et la classe. « moi » ne dit pas qui écrit.']
  ];
  const noeud = (tag, cls, texte) => { const n = document.createElement(tag); if(cls) n.className = cls; if(texte!=null) n.textContent = texte; return n; };
  function mailRate(zone){
    const cible = zone && zone.querySelector('.mail-rate'); if(!cible) return;
    const total = RATE.filter(l=>l[2]).length, dit = noeud('p','rate-dit','Lis tout le mail, puis clique sur une ligne à réparer.'), compte = noeud('p','rate-compte');
    dit.setAttribute('role','status');
    const encore = noeud('button','btn vide rate-encore','↻ Recommencer'); encore.type = 'button';
    encore.addEventListener('click', () => mailRate(zone));
    let trouve = 0, clics = total;   // autant de clics que de lignes à réparer : cliquer partout ne marche pas
    const fini = () => trouve>=total, perdu = () => !fini() && clics<=0;
    const maj = () => {
      compte.textContent = fini() ? '✔ Mail réparé ! Ce mail devient ton modèle.'
        : perdu() ? 'Plus de clic. Relis chaque ligne avant de cliquer, puis recommence.'
        : 'Lignes réparées : '+trouve+' sur '+total+' · Clics restants : '+clics;
      cible.classList.toggle('repare', fini()); cible.classList.toggle('perdu', perdu()); encore.hidden = !perdu();
    };
    const lignes = RATE.map(([champ, mauvais, bon, role]) => {
      const b = noeud('button','rate-ligne'), texte = noeud('span', null, mauvais); b.type = 'button';
      if(champ) b.append(noeud('b', null, champ+' : '));
      b.append(texte);
      b.addEventListener('click', () => {
        if(perdu()) return;
        if(fini() || b.classList.contains('reparee') || b.classList.contains('juste')){ dit.textContent = role; return; }
        clics--;
        if(bon){ texte.textContent = bon; b.classList.add('reparee'); trouve++; dit.textContent = role; if(fini()) cible.dispatchEvent(new Event('exercice-reussi')); }
        else { b.classList.add('juste'); dit.textContent = 'Un clic perdu. '+role; }
        maj();
      });
      return b;
    });
    cible.replaceChildren(...lignes, dit, compte, encore); maj();
  }

  /* Bloc 4 — le camarade tiré au sort par le serveur (Code.gs, correspondant), comme en Messagerie 01. */
  function correspondant(api, essai){
    const repere = api.zone.querySelector('.correspondant');
    if(!api.suivi || !repere || api.valeurs().corrAdresse) return;
    api.serveur('correspondant', COURS).then(r => {
      if(!repere.isConnected) return;
      if(r && r.adresse){ api.garde('corrNom', String(r.nom||'')); api.garde('corrAdresse', String(r.adresse)); api.rappels(); }
      else if(r && r.attente && (essai||0)<20) setTimeout(() => correspondant(api, (essai||0)+1), 8000);
    }).catch(() => {});
  }

  /* Le panneau de droite, toujours visible : le modèle quand l'élève écrit, son propre mail (à copier) quand il passe
     dans Outlook, les cinq points sans modèle au bloc 7. */
  const LIGNES = salut => [['Objet','Ma saison préférée'],['Salutation',salut],['Message','Ma saison préférée est l’été, car je peux nager dans la mer.'],['Formule de fin','Bonne journée,'],['Signature','Lina Dupont, 1Z']];
  const modele = (salut, message) => '<ol class="modele-mail">'+LIGNES(salut).map(([n,t],i)=>'<li class="m'+(i+1)+'"><b>'+(i+1)+' · '+n+'</b><span>'+(i===2 && message ? message : t)+'</span></li>').join('')+'</ol>';
  const monMail = (objet, texte) => '<h2>Ton mail, prêt à partir</h2><div class="email"><div class="ligne-mail"><b>Objet</b><span>'+html(objet)+'</span></div><div class="corps"><p>'+html(texte)+'</p></div></div>'
    +'<p><button type="button" class="btn plein" data-copie>📋 Copier mon texte</button> <span class="note" data-copie-dit role="status"></span></p><p class="note">L’objet, lui, se tape à la main dans Outlook.</p>';
  const CINQ = ['L’objet dit de quoi parle le mail.','La salutation est seule sur sa ligne, avec une virgule.','Le message est en phrases complètes : majuscule et point.','Une formule de fin termine le mail.','La signature donne le prénom, le nom et la classe.'];
  const NOTE_MODELE = '<p class="note">Garde les cinq parties et leur ordre. Change le contenu : ton mail parle de toi.</p>';
  const MODELE_PROF = '<h2>📌 Le modèle</h2>'+modele('Bonjour Monsieur,')+NOTE_MODELE;
  const MODELE_CAMARADE = '<h2>📌 Le modèle</h2>'+modele('Bonjour Noé,','Quelle est ta saison préférée ?')+NOTE_MODELE;
  const POINTS = '<h2>📌 Les cinq points</h2><ol class="cinq-points">'+CINQ.map(t=>'<li>'+t+'</li>').join('')+'</ol>';
  function apercu(d, i){
    if(i===1) return MODELE_PROF;
    if(i===2) return d.mail1 ? monMail(d.objet1, d.mail1) : MODELE_PROF;   // reprise sur un autre poste : le brouillon n'y est pas
    if(i===3) return MODELE_CAMARADE;
    if(i===4) return d.mail2 ? monMail(d.objet2, d.mail2) : MODELE_CAMARADE;
    return i===5 || i===6 ? POINTS : '';
  }
  if(typeof document!=='undefined') document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('[data-copie]'); if(!b) return;
    const p = b.closest('#apercu-direct').querySelector('.corps p'), dit = b.parentNode.querySelector('[data-copie-dit]');
    const choisit = () => { const s = getSelection(), r = document.createRange(); r.selectNodeContents(p); s.removeAllRanges(); s.addRange(r); dit.textContent = 'Texte sélectionné : Ctrl + C.'; };
    if(navigator.clipboard) navigator.clipboard.writeText(p.textContent).then(()=>{ dit.textContent = '✓ Copié. Dans Outlook : Ctrl + V.'; }, choisit); else choisit();
  });
  return { criteres, mailRate, RATE, correspondant, apercu, CINQ };
})();
const PARTAGE = { apercu:M1R.apercu };

const OUVRIR = 'Ouvre Outlook : clique sur la grille <b>⋮⋮⋮</b>, en haut à droite de cette page ▸ rangée Microsoft 365 ▸ <b>Outlook</b>.';
const NOUVEAU = 'Onglet <b>Accueil</b> ▸ bouton bleu <b>Nouveau message</b> (touche N).';
const COLLER = 'Clique dans la <b>grande zone</b> sous l’objet, puis colle ton texte : <b>Ctrl + V</b> (ou clic droit ▸ Coller).';
const VERIFIER = 'À gauche, clique sur <b>Éléments envoyés</b> : ton mail doit être en haut de la liste.';
const PAS_PARTI = 'Mon mail n’est pas dans Éléments envoyés : regarde dans Brouillons, à gauche. Ouvre-le, puis clique sur Envoyer.';
const GRILLE_MAIL = '<aside class="repere cote"><h3>📌 Ce que ton professeur regarde : un point par partie, sur 5</h3><table class="grille-cote">'
  +[['Objet','un titre court, qui dit de quoi parle ton mail'],['Salutation','« Bonjour Monsieur, » ou « Bonjour Madame, », seule sur sa ligne'],['Message','ta situation et ta demande, en phrases complètes'],['Formule de fin','une formule polie, avant ta signature'],['Signature','ton prénom, ton nom et ta classe']]
    .map(([a,b])=>'<tr><td><b>'+a+'</b></td><td>'+b+'</td><td>/1</td></tr>').join('')+'</table></aside>';
const champNom = { cle:'nom', nom:'Ton prénom et ton nom', aide:'Ils servent à vérifier ta signature.', max:80 };
/* Un brouillon contrôlé dans la page : l'objet et le mail entier, les cinq points cochés pendant la frappe. */
const brouillon = (n, qui, question, aideObjet) => ({ serveur:true, type:'redaction', commun:true, colle:true, etiquette:'Ton mail',
  q:'Écris ton mail en entier. La liste se coche pendant que tu écris.',
  champs:[champNom, {cle:'objet'+n, nom:'Objet', aide:aideObjet, max:80}],
  zone:{cle:'mail'+n, nom:'Ton mail', aide:'De la salutation à la signature. Passe à la ligne avec la touche Enter ↵.', lignes:8, max:600},
  criteres:(texte, d, ctx)=>M1R.criteres(texte, d.nom, ctx.classe, { objet:d['objet'+n], qui, question }),
  bouton:'Vérifier mon mail', juste:'Les cinq points y sont. Ton mail est prêt : à l’étape suivante, tu l’envoies pour de vrai.' });

const BLOCS = [
 {partie:'1 — J’écris à mon professeur', titre:'Réparer un mail raté', min:4,
  veux:'Reconnaître les cinq parties d’un mail correct.',
  exerciceAvantPreuve:'.mail-rate', arrive:api=>M1R.mailRate(api.zone),
  fais:'<p><b>Lina a écrit ce mail trop vite.</b> Trois lignes sont à réparer, et tu as <b>trois clics</b>. Lis d’abord tout le mail, puis clique sur les lignes ratées.</p><div class="email mail-rate"><div class="ligne-mail"><b>Objet</b><span>Ma saison préférée</span></div><div class="corps"><p>Bonjour Monsieur,\n\nMa saison préférée est l’été, car je peux nager dans la mer.\n\nBonne journée,\nLina Dupont, 1Z</p></div></div>',
  coince:['Une ligne ratée : elle est vide, écrite comme un SMS, ou elle ne dit pas qui écrit.','Je n’ai plus de clic : relis chaque ligne, puis clique sur ↻ Recommencer.'],
  q:{serveur:true}},

 {partie:'1 — J’écris à mon professeur', titre:'Écrire mon premier mail', min:10,
  veux:'Dire à mon professeur <b>quel animal j’aimerais avoir</b>, et pourquoi.',
  fais:'<p>Suis le <b>modèle</b> : les cinq parties, dans le même ordre.</p>',
  coince:['Je ne sais pas quoi écrire : « J’aimerais avoir un chat, car… ». Finis la phrase avec ton idée.','Un point reste ○ : clique sur « Vérifier mon mail », la correction te dit quoi changer.','Monsieur ou Madame ? Ton professeur est un homme : Monsieur. Une femme : Madame.'],
  q:brouillon(1, 'prof', false, 'Quelques mots, comme le titre d’un livre.')},

 {partie:'1 — J’écris à mon professeur', titre:'L’envoyer pour de vrai', min:7, ensembles:[[1,2],[3,4,5],[6,7]],
  veux:'Mon mail arrive vraiment chez mon professeur.',
  gestes:[OUVRIR, NOUVEAU,
   'Dans <b>À</b>, tape le <b>nom</b> de ton professeur ▸ clique sur la ligne qui finit par <b>@arcampin.be</b>.',
   'Dans <b>Ajouter un objet</b>, écris ton <b>objet</b>.', COLLER,
   '<b>Relis</b> ton mail, puis clique sur <b>Envoyer</b>.', VERIFIER],
  demos:{'2':['nouveau']},
  vois:'Dans Outlook, ton mail est en haut de Éléments envoyés.',
  coince:['Je ne retrouve plus mon texte : il est dans le panneau « Ton mail, prêt à partir ». Clique sur 📋 Copier mon texte.','Outlook propose plusieurs lignes pour mon professeur : choisis celle qui finit par @arcampin.be, jamais une ligne marquée « Externe ».', PAS_PARTI],
  q:{serveur:true}},

 {partie:'2 — J’écris à un camarade', titre:'Écrire à un camarade', min:8,
  veux:'Demander à un camarade <b>quel est son sport ou son loisir préféré</b>.',
  arrive:api=>M1R.correspondant(api),
  fais:'<aside class="repere correspondant"><b>🎲 Ton camarade, tiré au sort</b><p class="corr-nom"><span data-rappel="corrNom">Pas encore de nom : le tirage se fait en classe. Rien après quelques secondes ? Demande à ton professeur à qui écrire.</span></p><p class="corr-adresse"><span data-rappel="corrAdresse"></span></p></aside><p>Les <b>mêmes cinq parties</b>. Une seule différence : tu salues ton camarade par son <b>prénom</b>.</p>',
  coince:['Je ne sais pas comment poser ma question : commence par « Quel est ton… » et finis par « ? ».','Le prénom de mon camarade porte un accent : écris-le comme lui.','Un autre camarade a tiré ton nom : toi aussi, tu vas recevoir un mail.'],
  q:brouillon(2, 'camarade', true, 'Le sujet de ta question, en quelques mots.')},

 {partie:'2 — J’écris à un camarade', titre:'L’envoyer à ton camarade', min:5, ensembles:[[1,2],[3,4,5],[6,7]],
  veux:'Mon camarade reçoit ma question.',
  gestes:[OUVRIR, NOUVEAU,
   'Dans <b>À</b>, écris l’<b>adresse</b> de ton camarade : <span class="corr-ici" data-rappel="corrAdresse">celle du bloc précédent</span> ▸ clique sur la ligne proposée.',
   'Dans <b>Ajouter un objet</b>, écris ton <b>objet</b>.', COLLER,
   '<b>Relis</b> ton mail, puis clique sur <b>Envoyer</b>.', VERIFIER],
  vois:'Dans Outlook, ton mail est en haut de Éléments envoyés.',
  coince:['Outlook ne propose pas mon camarade : vérifie l’adresse, lettre par lettre. Elle finit par @arcampin.be.', PAS_PARTI],
  q:{serveur:true}},

 {partie:'2 — J’écris à un camarade', titre:'Vérifier le mail que tu as reçu', min:7, ensembles:[[1,2],[3,4,5,6,7]],
  veux:'Relire le mail d’un camarade avec les cinq points : un œil neuf voit mieux.',
  gestes:['Dans Outlook, à gauche, clique sur <b>Boîte de réception</b>.',
   {geste:'Ouvre le mail de ton <b>camarade</b>. Pas là ? Regarde l’onglet <b>Autres</b>, au-dessus de la liste.', attention:'⚠️ Ici, tu lis seulement. Répondre, ce sera la leçon suivante.'},
   'L’<b>objet</b> : dit-il de quoi parle le mail ?','La <b>salutation</b> : ton prénom, une virgule, puis une nouvelle ligne ?','Le <b>message</b> : une question complète, avec « ? » ?','La <b>formule de fin</b> : est-elle là ?','La <b>signature</b> : prénom, nom et classe ?'],
  vois:'Dans Outlook, le mail de ton camarade est ouvert, et tu sais quels points y sont.',
  coince:['Je n’ai rien reçu : ton camarade n’a peut-être pas fini. En attendant, vérifie ton propre mail, dans Éléments envoyés, avec les mêmes cinq points.','Il manque un point dans son mail : garde-le pour la mise en commun, sans dire son nom.'],
  q:{serveur:true}},

 {partie:'3 — J’écris seul', titre:'Écrire un mail, sans modèle', min:15, ensembles:[[1],[2,3],[4,5]],
  veux:'Montrer que je sais écrire un mail correct, directement dans Outlook.',
  gestes:[{geste:'Choisis <b>une situation</b> :', sous:'<ul class="situations"><li><b>Absent</b> : tu étais malade hier. Demande ce que tu dois rattraper.</li><li><b>Feuille perdue</b> : tu ne retrouves plus ta feuille de révision. Demande une nouvelle feuille.</li><li><b>Pas compris</b> : un exercice du cours te bloque. Demande une explication.</li></ul>'},
   'Dans Outlook, ouvre un <b>nouveau message</b> pour ton professeur.',
   'Écris ton <b>mail</b> en entier : l’objet, puis les quatre parties du texte.',
   '<b>Relis</b> ton mail avec les cinq points, et corrige-le.',
   '<b>Envoie</b>-le, puis vérifie qu’il est dans <b>Éléments envoyés</b>.'],
  extra:GRILLE_MAIL,
  vois:'Dans Outlook, ton mail est en haut de Éléments envoyés. Ton professeur va le lire.',
  coince:['Je ne sais plus comment ouvrir un nouveau message ou choisir mon professeur : reviens au bloc 3 avec les pastilles, en haut, puis reviens ici.','Je ne sais pas par où commencer : la salutation d’abord, puis « Je… » et ta situation.', PAS_PARTI],
  q:{serveur:true}}
];

/* L'auto-évaluation de fin de cours (grille « Moi » du moteur) : une question par critère de la grille
   « Communication et collaboration », intitulé exact sous la question. Non cotée. */
const GRILLE = {
  intro:'<p><b>Avant de partir : où en es-tu ?</b> Quatre questions. Pour chacune, lis les quatre phrases, de A à D, et clique sur celle qui te ressemble le plus. Ce n’est pas coté : ta réponse t’aide à voir ce qu’il te reste à travailler, et ton professeur voit où t’aider. ★ = le plus important.</p>',
  niveaux:{ A:'', B:'', C:'', D:'' },
  criteres:[
    { n:'1. Sais-tu écrire et envoyer un mail dans Outlook ?', inc:false, regarde:'Critère : Choix et usage des outils de communication',
      A:'J’écris et j’envoie mon mail seul, et je peux guider un camarade sans toucher sa souris.',
      B:'J’écris et j’envoie mon mail seul.',
      C:'J’y arrive avec l’aide du cours ou d’un camarade.',
      D:'Je n’arrive pas encore à envoyer un mail.' },
    { n:'2. Ton mail est-il poli et complet ?', inc:true, regarde:'Critère : Respect du cadre éthique, juridique et relationnel',
      A:'Je mets les cinq parties, et je choisis mes mots selon la personne : un professeur ou un camarade.',
      B:'Je mets les cinq parties.',
      C:'Il manque parfois une partie.',
      D:'J’écris encore comme dans un SMS.' },
    { n:'3. Celui qui te lit comprend-il ce que tu veux ?', inc:true, regarde:'Critère : Collaboration et efficacité de la communication',
      A:'Mon objet et mon message sont clairs du premier coup, et je me relis en me mettant à la place du lecteur.',
      B:'Mon objet dit de quoi parle le mail, et mon message se comprend.',
      C:'Mon objet ou mon message n’est pas toujours clair.',
      D:'Mon lecteur ne comprend pas ce que je veux.' },
    { n:'4. Sais-tu expliquer comment on construit un mail ?', inc:false, regarde:'Critère : Explicitation de la démarche numérique',
      A:'Je nomme les cinq parties, et j’explique à quoi sert chacune.',
      B:'Je nomme les cinq parties d’un mail.',
      C:'J’en nomme quelques-unes.',
      D:'Je ne sais pas encore les nommer.' }
  ]
};
const FIN = {
  titre:'Bravo : tu sais écrire un mail correct',
  bulle:'Parcours terminé !',
  texte:'Tu as envoyé trois vrais mails. Ton professeur lit le dernier avec les cinq points.',
  motsCroises:'messagerie-1',   // la grille s'ouvre toute seule à l'écran de fin (mots-croises/grilles.json)
  revision:{titre:'Mon premier message — je révise ↗', texte:'Réponds aux questions, puis retourne les cartes mémoire.', url:'https://root75.github.io/campin-public/messagerie/'},
  citation:{texte:'Ce que l’on conçoit bien s’énonce clairement,\nEt les mots pour le dire arrivent aisément.', auteur:'Nicolas Boileau', source:'L’Art poétique, chant I (1674)', lien:'Un bon mail aussi : je sais ce que je veux dire, puis je l’écris simplement.'},
  plus:'Si ton professeur te le propose, deviens aidant : va voir un camarade qui a sonné la cloche 🔔. Tu expliques avec des mots, tu ne touches pas sa souris.'
};

/* Le but de chaque vue, en titre (blocs à plusieurs vues). Clé = « bloc.rang » de la PREMIÈRE case de la vue. */
const BUTS = {
  '3.1':'Ouvre un nouveau message', '3.3':'Remplis ton mail, de haut en bas', '3.6':'Envoie, puis vérifie qu’il est parti',
  '5.1':'Ouvre un nouveau message', '5.3':'Remplis ton mail, de haut en bas', '5.6':'Envoie, puis vérifie qu’il est parti',
  '6.1':'Ouvre le mail reçu', '6.3':'Vérifie les cinq points',
  '7.1':'Choisis ta situation', '7.2':'Écris ton mail, seul', '7.4':'Relis, puis envoie'
};
Object.keys(BUTS).forEach(cle => {
  const [bloc, rang] = cle.split('.').map(Number), G = BLOCS[bloc-1].gestes, g = G[rang-1];
  G[rang-1] = Object.assign(typeof g==='string' ? { geste:g } : g, { but:BUTS[cle] });
});

if(typeof module!=='undefined') module.exports = { M1R, BLOCS, FIN, GRILLE, COURS, PARTAGE };
