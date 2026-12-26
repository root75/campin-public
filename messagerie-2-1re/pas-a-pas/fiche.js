/* Messagerie 02, version 1re — Je lis, je réponds, je transfère. DONNÉES seulement : le moteur est pas-a-pas/blocs.js.
   Version SANS fichier à modifier (Vincent, 29/11/2026) : la pièce jointe se lit dans l'aperçu, l'élève répond dans le
   texte de son mail, et la pièce jointe repart toute seule au transfert. Ni Word en ligne, ni OneDrive, ni « Joindre ».
   La version complète (2e : compléter la fiche dans Word et la joindre) reste messagerie-2/pas-a-pas/.
   Questions de preuve : preuves.json (3 variantes par bloc, tirées et corrigées par le serveur). */
const COURS = 'messagerie-2-1re';
const VERSION_PARCOURS = 'v1';
const PRESENTATION = 'missions';
/* Un geste de sens par vue (Vincent, 25/11/2026) : « ensembles » d'un bloc = ses cases affichées ensemble ; écran léger. */
const ECRAN_LEGER = true;
const PREUVES = 'https://root75.github.io/campin-public/messagerie-2-1re/pas-a-pas/preuves.json?v=20261129';
const HORS_SUIVI = 'Entraînement libre : rien n’est transmis au professeur. En classe, ouvre Mes cours avec ton compte scolaire.';

/* ===== La réponse au professeur (bloc 6), contrôlée ligne par ligne ===== */
const NORM_M2 = s => String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/[’]/g,"'").replace(/\s+/g,' ').trim();
const FINS = ['bonne journee','bonne soiree','a bientot','merci','merci d\'avance','cordialement','bien a vous','bon week-end','bon weekend'];
const SMS = /(^|[^a-z])(slt|bjr|stp|mrc|tkt|pk|pq|jsp|mdr|ptdr|wsh|bsr|dsl|koi|kan|bcp|tjr|jsuis|chui|svp)(?![a-z])/;
const classeDe = s => (/(?:^|[\s,:])([1-7]\s*[a-z]\d?)(?=$|[\s,.;])/i.exec(String(s||''))||[])[1]||'';
function erreursReponse(texte, nom, classe){
  const t = String(texte||'').replace(/\r/g,'');
  const lignes = t.split('\n').map(l=>l.trim()).filter(Boolean);
  const err = [];
  if(lignes.length<4) return ['Écris ta réponse sur plusieurs lignes, comme le modèle : la salutation, tes phrases, la formule de fin, puis ta signature. Passe à la ligne avec la touche Enter ↵.'];
  if(/\[|\]/.test(t)) err.push('Remplace les indications entre crochets [ ] par ton propre texte, et retire les crochets.');
  const sal = lignes[0];
  if(!/^bonjour/i.test(sal)) err.push('Commence par la salutation : « Bonjour Monsieur, » ou « Bonjour Madame, ».');
  else if(!/^Bonjour/.test(sal)) err.push('« Bonjour » prend une majuscule.');
  else if(!/^Bonjour (monsieur|madame)\b/i.test(sal)) err.push('Pour un professeur, écris « Bonjour Monsieur, » ou « Bonjour Madame, ».');
  else if(!/^Bonjour (Monsieur|Madame)\b/.test(sal)) err.push('« Monsieur » et « Madame » prennent une majuscule.');
  else if(!/^Bonjour (Monsieur|Madame),/.test(sal)) err.push('Mets une virgule juste après « Monsieur » ou « Madame ».');
  else if(!/^Bonjour (Monsieur|Madame),$/.test(sal)) err.push('Écris seulement la salutation sur la première ligne, puis passe à la ligne (Enter ↵).');
  const iFin = lignes.findIndex((l,i)=>i>0 && FINS.includes(NORM_M2(l).replace(/[\s!,.]+$/,'')));
  if(iFin<0){ err.push('Ajoute une formule de fin seule sur sa ligne, avant ta signature : « Bonne journée, » (ou Merci, Cordialement, À bientôt).'); return err; }
  const milieu = lignes.slice(1,iFin).join(' ');
  const phrases = milieu.split(/(?<=[.!?…])\s+/).filter(Boolean);
  if(phrases.length<2) err.push('Il faut deux phrases : ta réponse à une question du document, puis ta réponse à une autre question.');
  for(const p of phrases){ if(!/^[A-ZÀ-ÖØ-Þ]/.test(p)){ err.push('Chaque phrase commence par une majuscule : « '+p.slice(0,30)+'… ».'); break; } }
  for(const p of phrases){ if(!/[.!?…]$/.test(p)){ err.push('Chaque phrase finit par un point : « …'+p.slice(-30)+' ».'); break; } }
  if(milieu.length<40) err.push('Tes réponses sont trop courtes : reprends les mots de la question dans ta phrase. Exemple : « Mon plat préféré est… ».');
  if(SMS.test(NORM_M2(t))) err.push('Pas de langage SMS : écris les mots en entier (s’il vous plaît, bonjour, merci…).');
  const sig = lignes.slice(iFin+1).join(' ');
  if(!sig) err.push('Signe sous la formule de fin : ton prénom, ton nom et ta classe.');
  else {
    const mots = NORM_M2(nom).split(/[^a-z0-9'-]+/).filter(Boolean);
    if(mots.length<2) err.push('Écris ton prénom et ton nom dans la case au-dessus : ils servent à vérifier ta signature.');
    else if(!mots.every(m=>NORM_M2(sig).split(/[^a-z0-9'-]+/).includes(m))) err.push('Ta signature reprend ton prénom et ton nom : '+String(nom).trim()+'.');
    const c = classe || classeDe(sig);
    if(!c || !NORM_M2(sig).replace(/\s/g,'').includes(NORM_M2(c).replace(/\s/g,''))) err.push('Ajoute ta classe dans ta signature'+(classe?' : '+classe:'')+', après ton prénom et ton nom.');
  }
  return err;
}

/* Un message d'entraînement « De : … · Objet : … · Pièce jointe : … » affiché comme dans une boîte. */
const echappe = s => String(s||'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function carteMail(t){
  const m = {}; String(t).split(' · ').forEach(p=>{ const i=p.indexOf(' : '); if(i>0) m[p.slice(0,i)] = p.slice(i+3); });
  return '<span class="mini-mail"><span><b>De :</b> '+echappe(m['De']||t)+'</span>'+(m['Objet']?'<span><b>Objet :</b> '+echappe(m['Objet'])+'</span>':'')+(m['Pièce jointe']?'<span class="pj">📎 '+echappe(m['Pièce jointe'])+'</span>':'')+'</span>';
}

const PROF = 'tape le nom de ton professeur';
/* Les mails cotés : une petite grille critériée sous l'avertissement, un point par critère, pour que l'élève sache
   comment obtenir tous ses points. La réponse (blocs 6 et 7) sur 5, le transfert (bloc 8) sur 3. */
const grilleMail = (titre, criteres) => '<aside class="repere cote grille-mail"><h3>⚠ '+titre+'</h3><ol>'
  +criteres.map(([nom, texte])=>'<li><span class="critere"><b class="nom">'+nom+'</b><span>'+texte+'</span></span><span class="pt">/1</span></li>').join('')
  +'</ol><p class="total"><span>Total</span><span class="pt">/'+criteres.length+'</span></p></aside>';
const COTE = grilleMail('Ta réponse au professeur est cotée sur 5', [
  ['Objet', 'C’est une <b>réponse</b> à son message (bouton Répondre) : l’objet commence par <b>RE:</b>.'],
  ['Réponses', 'Tu réponds à <b>deux questions</b> du document joint, une phrase pour chacune.'],
  ['Salutation', 'Le texte commence par « <b>Bonjour Monsieur,</b> » ou « <b>Bonjour Madame,</b> ».'],
  ['Phrases', 'Des <b>phrases complètes</b>, avec une majuscule et un point ; pas de langage SMS.'],
  ['Signature', 'Le message finit par ton <b>prénom</b>, ton <b>nom</b> et ta <b>classe</b>.']]);
const COTE_TR = grilleMail('Ton transfert est coté sur 3', [
  ['Objet', 'C’est un <b>transfert</b> (bouton Transférer) : l’objet commence par <b>TR:</b>.'],
  ['Pièce jointe', 'Le <b>document</b> part avec le message : sa carte est sous l’objet.'],
  ['Destinataires', 'Ton <b>voisin</b> est dans <b>À</b>, ton <b>professeur</b> dans <b>Cc</b>, deux adresses en <b>@arcampin.be</b>.']]);
const REEL = '<p class="reel"><span>À partir d’ici, <b>tout est réel</b> : tu travailles dans Outlook. Garde deux onglets : cette fiche et Courrier.</span> <a class="btn vide" href="https://outlook.cloud.microsoft/mail/" target="_blank" rel="noopener">Ouvrir Courrier ↗</a></p>';

const BLOCS = [
 {partie:'A — Je m’entraîne, rien n’est envoyé', titre:'Repérer le mail piège', min:5,
  veux:'Avant d’ouvrir une pièce jointe, je regarde <b>QUI</b> l’envoie et <b>QUEL</b> fichier c’est.',
  extra:'<aside class="repere regle"><h3>⭐ La règle de la leçon</h3><p>Un inconnu, une adresse mal écrite, un fichier inattendu en <b>.exe</b> ou <b>.zip</b> : je n’ouvre pas, je ne clique sur rien dans le message, et je le supprime.</p></aside>',
  avant:'<aside class="repere exemple"><h3>👀 Un exemple, pour commencer</h3>'+carteMail('De : Concours Tablette <gagnant@super-cadeaux.biz> · Objet : Bravo, tu as gagné une tablette ! · Pièce jointe : ton-cadeau.zip')+'<p>Vérifie l’<b>adresse</b>, après « De : ». Puis regarde le <b>fichier joint</b>, à côté du 📎.</p></aside>',
  essai:{q:'Ce message te semble-t-il sûr ?', choix:[['Oui, je peux l’ouvrir','Attention : regarde mieux.'],['Non, je n’ouvre pas','Bien vu.'],['Je ne sais pas','Normal : voici comment on décide.']], apres:'<p><b>① Qui l’envoie ?</b> L’adresse finit par <b>super-cadeaux.biz</b>, pas par @arcampin.be : c’est un inconnu.</p><p><b>② Quel fichier ?</b> Son nom finit par <b>.zip</b> : un paquet fermé, on ne sait pas ce qu’il contient.</p><p><b>Donc :</b> je n’ouvre pas, et je supprime le message.</p>', suite:'👉 À toi : un autre message'},
  coince:['.docx, .pdf, .pptx : un document Word, un PDF, une présentation. Normaux s’ils sont attendus.','.exe est un programme qui s’installe ; .zip est un paquet fermé de fichiers. D’un inconnu : on n’ouvre jamais.','Les adresses de l’école finissent par @arcampin.be. Une seule lettre change, et ce n’est plus l’école.'],
  scene:{avant:['🎣','Un message bizarre vient d’arriver…'],juste:['🛡️','Piège repéré : tu n’as rien ouvert.'],faux:['🐟','Mordu ! Relis le message, ligne par ligne.']},
  q:{serveur:true}},
 {partie:'A — Je m’entraîne, rien n’est envoyé', titre:'Répondre, Répondre à tous ou Transférer ?', min:5,
  veux:'Avant de cliquer, je sais <b>qui</b> va recevoir mon message.',
  avant:'<table class="lettre"><tr><th>Bouton</th><th>Pour une lettre</th><th>Qui reçoit ?</th></tr><tr><td><b>↩ Répondre</b></td><td>je réponds à celui qui m’a écrit</td><td>l’expéditeur, seul</td></tr><tr><td><b>↩↩ Répondre à tous</b></td><td>je réponds à tous ceux qui ont reçu la lettre</td><td>l’expéditeur et tous les autres destinataires</td></tr><tr><td><b>↪ Transférer</b></td><td>je fais suivre la lettre à quelqu’un d’autre</td><td>la personne que je choisis ; la pièce jointe part avec</td></tr></table>',
  essai:{q:'Sam t’écrit, à toi seul : « Tu viens samedi ? » Tu veux lui dire oui. Quel bouton ?', choix:[['↩ Répondre','Oui : Sam t’a écrit, Sam reçoit ta réponse.'],['↩↩ Répondre à tous','Pas nécessaire : Sam est le seul à avoir écrit et reçu. Répondre suffit.'],['↪ Transférer','Non : Transférer envoie le message de Sam à quelqu’un d’autre.'],['Je ne sais pas','Normal : regarde la colonne « Qui reçoit ? » du tableau.']], apres:'<p>Avant de cliquer, une seule question : <b>qui</b> doit lire ma réponse ?</p>', suite:'👉 À toi : une autre situation'},
  coince:['Presque toujours Répondre. Répondre à tous seulement si tout le monde doit lire ta réponse : si le message a été envoyé à toute la classe, toute la classe la lit !'],
  scene:{avant:['↩️ ↪️','Trois boutons, un seul convient…'],juste:['📬','Le message arrive chez la bonne personne.'],faux:['📭','Le message n’arrive pas où il faut. Relis le tableau.']},
  q:{serveur:true}},
 {partie:'B — J’ouvre la pièce jointe sans risque', titre:'Ouvrir le message et vérifier', min:5, ensembles:[[1,2,3],[4,5,6]],
  veux:'Lire le message « Cinq questions pour toi » et vérifier sa pièce jointe avant de l’ouvrir.',
  avant:REEL,
  gestes:['Ouvre Courrier : le bouton ci-dessus, ou barre de favoris ▸ <b>Favoris du domaine arcampin.com</b> ▸ <b>Microsoft 365</b> ▸ <b>Courrier</b>.','À gauche, clique sur <b>Boîte de réception</b>.','Clique sur le message « <b>Cinq questions pour toi</b> » de ton professeur.','Regarde l’expéditeur, en haut du message : est-ce bien le <b>nom de ton professeur</b> ?','Compare le nom complet du fichier avec <b>Cinq questions.docx</b>.','Le message et le fichier correspondent à l’annonce ? <b>Continue</b>. En cas de doute, laisse le fichier fermé et demande au professeur.'],
  vois:'Tu retrouves le message annoncé et Cinq questions.docx. Outlook peut afficher seulement le nom du professeur.', stop:true,
  coince:['Je ne trouve pas le message : regarde l’onglet Autres, au-dessus de la liste. Ou tape le nom de ton professeur dans Rechercher, tout en haut.','Je ne vois pas la carte du fichier : c’est le petit rectangle sous l’objet du message, avec le nom du fichier.'],
  q:{serveur:true}},
 {partie:'B — J’ouvre la pièce jointe sans risque', titre:'Lire la pièce jointe dans l’aperçu', min:4, ensembles:[[1,2,3],[4]],
  veux:'Lire le document joint sans rien installer ni enregistrer : l’aperçu me le montre, je ne peux pas le modifier.',
  gestes:['Passe la souris sur la <b>carte du fichier</b>, sous l’objet.','Clique sur la petite flèche <b>▾</b>, à droite de la carte.',{geste:'Clique sur <b>Aperçu</b>.', sous:'<p class="note">Le document s’affiche dans Outlook, par-dessus ton message. C’est comme lire une lettre sans la sortir de l’enveloppe.</p>'},{geste:'Lis les <b>cinq questions</b> du document, puis choisis les <b>deux</b> auxquelles tu vas répondre.',attention:'⚠️ Ne clique pas sur le bouton bleu « Ouvrir dans Word » : ici, tu lis seulement.'}],
  demos:{'2':['apercu',[0,1]],'3':['apercu',[2]]},
  vois:'Dans Outlook, le document « Cinq questions » est affiché : tu peux lire ses cinq questions.',
  coince:['Je ne vois pas la flèche ▾ : passe la souris sur la carte du fichier, la flèche apparaît à droite.','Je ne peux pas écrire dans le document : c’est normal, l’aperçu sert seulement à lire. Tu répondras dans ton mail.','Un nouvel onglet s’est ouvert avec Word : tu as cliqué sur « Modifier dans le navigateur ». Ferme cet onglet avec sa croix ✕, en haut de Chrome, puis recommence avec Aperçu.'],
  q:{serveur:true}},
 {partie:'C — Je réponds', titre:'Répondre à ton professeur', min:3, ensembles:[[1,2,3]],
  veux:'Répondre à celui qui m’a écrit, et à lui seul.',
  gestes:['Ferme l’aperçu : clique sur la croix <b>✕</b> « Fermer », en haut à droite du document.','Vérifie : tu vois le <b>texte du message</b> de ton professeur.',{geste:'Clique sur <b>↩ Répondre</b> (touche R) : sous le message, ou l’icône en haut à droite du message. Pas « Répondre à tous ».',attention:'⚠️ N’écris rien pour l’instant : tu prépares ton texte au bloc suivant.'}],
  vois:'Dans Outlook, la ligne À porte déjà le nom de ton professeur, et l’objet est déjà rempli.',
  coince:['J’ai cliqué sur Répondre à tous : ferme ta réponse (elle va dans Brouillons), puis recommence avec Répondre.','La ligne À est vide : tu as cliqué sur Nouveau message. Ferme-le, rouvre le message de ton professeur, puis Répondre.'],
  q:{serveur:true}},
 {partie:'C — Je réponds', titre:'Écrire ta réponse', min:10, ensembles:[[1,2,3],[4,5]],
  veux:'Une réponse polie et complète, vérifiée <b>ici</b> avant de la coller dans Outlook.',
  extra:COTE,
  gestes:['Écris ta réponse dans la case, en suivant le <b>modèle</b> : une phrase par question choisie.','Clique sur <b>Vérifier</b> et corrige ce qui est signalé.','Clique sur <b>📋 Copier mon texte</b> (ou sélectionne le texte, puis Ctrl+C).','Onglet <b>Courrier</b> ▸ clique dans la zone blanche de ta réponse, <b>au-dessus</b> du message de ton professeur.',{geste:'Colle : <b>Ctrl+V</b> (ou clic droit ▸ Coller).',attention:'⚠️ N’envoie pas encore : tu relis au bloc suivant.'}],
  vois:'Dans Outlook, ta réponse est collée au-dessus du message de ton professeur.',
  coince:['Je ne me souviens plus des questions : elles parlent de ton jeu ou de ton application, de ton plat, du métier que tu aimerais faire, de ta matière et de l’informatique. Choisis-en deux.','Je ne sais pas quoi répondre : une réponse simple suffit. Reprends les mots de la question : « Mon plat préféré est… ».','Le texte collé n’a pas les mêmes lignes : remets les retours à la ligne avec Enter ↵ dans Outlook.','Monsieur ou Madame ? Ton professeur est un homme : Monsieur. Une femme : Madame. Toujours avec une majuscule et une virgule.'],
  q:{serveur:true, type:'redaction', copier:true,
     modele:'Bonjour Monsieur,          (ou : Bonjour Madame,)\n[Ma réponse à une question du document, en une phrase.]\n[Ma réponse à une autre question, en une phrase.]\nBonne journée,\n[Prénom Nom], [classe]',
     champs:[{cle:'nom', nom:'Ton prénom et ton nom', aide:'Ils servent à vérifier ta signature.'}],
     zone:{nom:'Ta réponse', aide:'Une ligne pour la salutation, tes deux phrases, une ligne pour la formule de fin, une ligne pour ta signature. Passe à la ligne avec Enter ↵.', lignes:8},
     controle:(texte, v, ctx) => erreursReponse(texte, v.nom, ctx.classe)}},
 {partie:'C — Je réponds', titre:'Envoyer et vérifier', min:5, ensembles:[[1,2],[3,4,5]],
  veux:'Retrouver ma réponse dans Éléments envoyés.',
  extra:COTE,
  gestes:['<b>Relis ta réponse</b> dans Outlook, point par point.','Clique sur <b>Envoyer</b>.','À gauche, clique sur <b>Éléments envoyés</b>.','Ta réponse est <b>en haut de la liste</b>.','Pas là ? Regarde dans <b>Brouillons</b> : elle n’est pas partie. Ouvre-la, puis Envoyer.'],
  vois:'Dans Outlook, ta réponse est dans Éléments envoyés, en haut de la liste.',
  coince:['J’ai envoyé trop vite, il manque une phrase : Répondre à nouveau au même message, écris « Voici la suite de ma réponse. », ta phrase, ta signature, puis Envoyer.'],
  scene:{avant:['📤','Dernière vérification avant de souffler…'],juste:['📬','Retrouve bien ta réponse dans Éléments envoyés.'],faux:['🔎','Pas encore : regarde à nouveau dans Outlook.']},
  q:{serveur:true}},
 {partie:'D — Je transfère', titre:'Transférer au voisin, professeur en Cc', min:8, ensembles:[[1,2],[3,4],[5,6]],
  veux:'Faire suivre le message de mon professeur à mon voisin. Je n’ai rien à joindre : le document part tout seul avec le message.',
  extra:COTE_TR,
  gestes:['À gauche, <b>Boîte de réception</b> ▸ ouvre le <b>message original</b> « Cinq questions pour toi ». Tes réponses restent privées.','Clique sur <b>↪ Transférer</b> (touche Shift+F) : sous le message, ou l’icône en haut à droite du message.','Dans <b>À</b>, tape le nom de ton voisin ▸ clique sur la ligne qui finit par <b>@arcampin.be</b>.','Dans <b>Cc</b>, '+PROF+' ▸ clique sur la ligne qui finit par <b>@arcampin.be</b>.','Au-dessus du message, écris : « <b>Bonjour</b> » et le prénom de ton voisin, puis « Voici les questions que nous avons reçues. », puis ton prénom.','Vérifie le document et les destinataires. Clique sur <b>Envoyer</b>, puis retrouve le transfert dans <b>Éléments envoyés</b>.'],
  vois:'Dans Éléments envoyés, ouvre le transfert. L’objet commence par <b>TR:</b> et la carte du document est là.',
  coince:['Ton voisin est absent ? Demande au professeur à qui écrire.','Le nom de mon voisin ne s’affiche pas : tape son adresse en entier, prenom.nom@arcampin.be, vérifiée avec lui.','Outlook propose plusieurs lignes pour mon professeur : choisis celle qui finit par @arcampin.be. Évite la ligne marquée « Externe ».'],
  q:{serveur:true}}
];

/* L'auto-évaluation de fin de cours (grille « Moi » du moteur) : une question simple par critère de la grille
   (le critère est rappelé sous la question, intitulé exact)
   « Communication et collaboration », quatre phrases propres à la question. A = je vais plus loin que demandé,
   B = je fais seul ce qui est demandé, C = avec de l'aide ou pas à chaque fois, D = pas encore. Non cotée. */
const GRILLE = {
  intro: '<p><b>Avant de partir : où en es-tu ?</b> Quatre questions. Pour chacune, lis les quatre phrases, de A à D, et clique sur celle qui te ressemble le plus. Ce n’est pas coté : ta réponse t’aide à voir ce qu’il te reste à travailler, et ton professeur voit où t’aider. ★ = le plus important.</p>',
  niveaux: { A:'', B:'', C:'', D:'' },
  criteres: [
    { n:'1. Sais-tu lire une pièce jointe, répondre et transférer ?', inc:false, regarde:'Critère : Choix et usage des outils de communication',
      A:'Je fais les trois seul, et je connais une autre façon de faire (un raccourci clavier, par exemple).',
      B:'Je lis une pièce jointe, je réponds et je transfère seul.',
      C:'J’y arrive avec de l’aide, ou pas encore pour les trois.',
      D:'Je n’y arrive pas encore.' },
    { n:'2. Vérifies-tu qui t’écrit avant d’ouvrir une pièce jointe ?', inc:true, regarde:'Critère : Respect du cadre éthique, juridique et relationnel',
      A:'Je vérifie toujours l’expéditeur et le fichier, et je sais dire pourquoi un mail est un piège.',
      B:'Je vérifie l’expéditeur et le fichier avant d’ouvrir.',
      C:'J’y pense parfois.',
      D:'J’ouvre sans regarder.' },
    { n:'3. Ta réponse aide-t-elle celui qui la reçoit ?', inc:true, regarde:'Critère : Collaboration et efficacité de la communication',
      A:'Ma réponse répond aux deux questions par des phrases complètes, et j’ajoute une précision qui aide à me comprendre.',
      B:'Ma réponse répond aux deux questions par des phrases complètes.',
      C:'J’ai répondu, mais à une seule question, ou sans phrase complète.',
      D:'Je n’ai pas réussi à répondre.' },
    { n:'4. Sais-tu expliquer quand choisir Répondre, Répondre à tous ou Transférer ?', inc:false, regarde:'Critère : Explicitation de la démarche numérique',
      A:'J’explique les trois, avec un exemple pour chacun.',
      B:'Je dis quand choisir chacun des trois.',
      C:'J’en confonds encore deux.',
      D:'Je ne vois pas encore la différence.' },
  ]
};
const FIN = {
  titre:'Bravo : tu sais lire une pièce jointe, répondre et transférer',
  bulle:'Parcours terminé !',
  texte:'Retrouve tes deux envois dans Outlook. Ton professeur vérifie ta réponse sur 5 et la copie du transfert sur 3.',
  motsCroises:'messagerie-2-1re',   // la grille s'ouvre toute seule à l'écran de fin (mots-croises/grilles.json)
  citation:{texte:'Verba volant, scripta manent.', auteur:'Proverbe latin', source:'« Les paroles s’envolent, les écrits restent. »', lien:'Un mail envoyé reste : on le relit avant de cliquer sur Envoyer.'},
  plus:'Ajoute ton voisin à tes contacts, ton carnet d’adresses : dans Courrier, colonne d’icônes tout à gauche, icône Contacts ▸ Nouveau contact ▸ Prénom, Nom de famille, Adresse e-mail professionnelle ▸ Enregistrer. Si ton professeur te le propose, deviens aidant : va voir un camarade qui a sonné la cloche 🔔, explique avec des mots, ne touche pas sa souris.'
};

/* Le but de chaque vue, en titre au-dessus de ses gestes (Vincent, 30/11/2026 : « d'abord dire "passe à la page
   suivante", puis le comment »). Clé = « bloc.rang » de la PREMIÈRE case de la vue. Seulement dans les blocs qui ont
   plusieurs vues : un bloc d'une seule vue est déjà titré par son titre et son but (« veux »). Du texte seul, sans
   point final, à l'impératif. Le test du cours refuse une vue sans but dans un bloc à plusieurs vues. */
const BUTS = {
  '3.1': 'Ouvre le message de ton professeur',
  '3.4': 'Vérifie l’expéditeur et le fichier joint',

  '4.1': 'Ouvre le document joint dans l’aperçu',
  '4.4': 'Lis les questions et choisis-en deux',

  '6.1': 'Écris ta réponse ici et fais-la vérifier',
  '6.4': 'Colle ta réponse dans Outlook',

  '7.1': 'Relis, puis envoie ta réponse',
  '7.3': 'Vérifie que ta réponse est bien partie',

  '8.1': 'Transfère le message de ton professeur',
  '8.3': 'Mets ton voisin en À et ton professeur en Cc',
  '8.5': 'Ajoute un mot pour ton voisin, puis envoie'
};
Object.keys(BUTS).forEach(cle => {
  const [bloc, rang] = cle.split('.').map(Number), G = BLOCS[bloc - 1].gestes, g = G[rang - 1];
  G[rang - 1] = Object.assign(typeof g === 'string' ? { geste: g } : g, { but: BUTS[cle] });
});

if(typeof module!=='undefined') module.exports = { erreursReponse, BLOCS, FIN, GRILLE, COURS };
