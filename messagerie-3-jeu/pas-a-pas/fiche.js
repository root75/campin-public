/* Messagerie 03 — Clic ou piège ? DONNÉES seulement : le moteur est pas-a-pas/blocs.js.
   Le même contenu que Messagerie 03 (messagerie-3), sous une autre forme (Vincent, 03/12/2026, pour une classe qui bute
   sur les manipulations dans le navigateur) : presque tout se joue en votes, dans le cours collectif
   (pas-a-pas/sequences.json, clé « messagerie-3-jeu ») ; un seul passage dans Outlook, le message en copie cachée.
   Cette fiche ne porte donc que ces deux blocs, ouverts par le moment « atelier » du conducteur.
   En Cci : le camarade tiré au sort par le serveur (Code.gs, correspondant : une ronde par séance, chacun reçoit un
   message d'un autre) et le voisin de table, qui vérifie (règle du 01/12 : le tirage là où personne ne se déplace, le
   voisin pour ce qui se fait côte à côte).
   Questions de preuve : preuves.json (3 variantes par bloc, tirées et corrigées par le serveur).
   Fiche prof : campin-pedagogique, cours/activites-info-2e/sequences/04-messagerie/PROF-03.md, « Variante : le jeu ». */
const COURS = 'messagerie-3-jeu';
const VERSION_PARCOURS = 'v1';
const PRESENTATION = 'missions';
const ECRAN_LEGER = true;
const PREUVES = 'https://root75.github.io/campin-public/messagerie-3-jeu/pas-a-pas/preuves.json?v=20261208';
const HORS_SUIVI = 'Entraînement libre : rien n’est transmis au professeur. En classe, ouvre Mes cours avec ton compte scolaire.';

const REEL = '<p class="reel"><span>Ici, <b>tout est réel</b> : tu travailles dans Outlook. Garde deux onglets : cette fiche et Courrier.</span> <a class="btn vide" data-a-cote href="https://outlook.cloud.microsoft/mail/" target="_blank" rel="noopener">Ouvrir Courrier ↗</a></p><details class="cote"><summary>🪟 Mettre le cours et Courrier côte à côte</summary><ol class="etapes"><li>Clique sur l’onglet de <b>ce cours</b>, en haut de Chrome.</li><li><span class="droit">🖱️ clic <b>DROIT</b></span> sur l’onglet de <b>Courrier</b> ▸ <b>Ajouter l’onglet à une nouvelle vue fractionnée</b>.</li><li>Le cours et Courrier s’affichent côte à côte, dans la même fenêtre. Clique dans Courrier pour y travailler.</li></ol></details>';
const OUVRIR = 'Ouvre Courrier : le bouton ci-dessus, ou ton portail ▸ <b>Applications</b> ▸ rangée Microsoft 365 ▸ <b>Outlook</b>.';

/* Le camarade tiré au sort : même appel que Messagerie 01, bloc 10 (messagerie/pas-a-pas/fiche.js, M1.correspondant).
   Gardé dans l'état partagé : le serveur redonne le même nom sur un autre poste. Un élève seul à cette étape attend le
   suivant : on redemande toutes les 8 s, vingt fois au plus. Hors séance ou en aperçu : le texte d'origine reste. */
function correspondant(api, essai){
  const repere = api.zone.querySelector('.correspondant');
  if(!api.suivi || !repere || api.valeurs().corrAdresse) return;
  api.serveur('correspondant', COURS).then(r => {
    if(!repere.isConnected) return;   // l'élève a changé de bloc
    if(r && r.adresse){ api.garde('corrNom', String(r.nom||'')); api.garde('corrAdresse', String(r.adresse)); api.rappels(); }
    else if(r && r.attente && (essai||0)<20) setTimeout(() => correspondant(api, (essai||0)+1), 8000);
  }).catch(() => {});
}
const TIRE = '<aside class="repere correspondant"><b>🎲 Le camarade tiré au sort</b><p class="corr-nom"><span data-rappel="corrNom">Pas encore de nom : le tirage se fait en classe, pendant la séance. Rien ne s’affiche après quelques secondes ? Demande à ton professeur à qui écrire.</span></p><p class="corr-adresse"><span data-rappel="corrAdresse"></span></p><p class="note">Un autre camarade a tiré ton nom : toi aussi, tu vas recevoir un message en copie cachée.</p></aside>';

/* La fenêtre « Nouveau message » d'Outlook, Cci entouré (capture de Vincent, 10/12/2026, pendant le cours de la 2F :
   « ajoute les captures à l'étape 7 pour les élèves »). Montrée sur le poste à la manche « À, Cc ou Cci ? » et en tête
   du bloc 1, là où l'élève cherche Cci. */
const CAPTURE_CCI = 'https://root75.github.io/campin-public/messagerie-3-jeu/pas-a-pas/nouveau-message-cci.png?v=20261210';
const FIGURE_CCI = '<figure class="capture-cci" style="margin:10px 0"><img src="' + CAPTURE_CCI + '" alt="Nouveau message dans Outlook : les lignes À et Cc à gauche ; Cci est au bout de la ligne À, à droite." style="display:block;width:100%;height:auto;border:1px solid #d5dce2;border-radius:8px;background:#fff"><figcaption style="font-size:.9rem;margin-top:4px">Dans Outlook : À et Cc à gauche, <b>Cci</b> au bout de la ligne À, à droite.</figcaption></figure>';
const SEQUENCE = { ecrans: { "Manche 5 — À, Cc ou Cci ?": zone => { zone.insertAdjacentHTML('beforeend', FIGURE_CCI); return false; } } };

/* La mission en tête du bloc 1 (Vincent, 08/12/2026 : la consigne n'était pas claire ; et le professeur en À, pour voir
   qui l'a vraiment fait, dans une classe difficile). */
const MISSION = '<aside class="repere"><b>Ta mission : un message en copie cachée</b><ul>'
 + '<li><b>À</b> : M. Louviaux (vlouviaux@arcampin.be)</li>'
 + '<li><b>Cci</b> : <mark><b>2 élèves</b></mark>, pas un seul : ① le camarade tiré au sort (encadré 🎲 ci-dessous) <b>ET</b> ② ton voisin de table</li>'
 + '<li><b>Objet</b> : Essai de copie cachée</li>'
 + '<li><b>Texte</b>, sur trois lignes : « Bonjour, » ▸ touche Enter (à la ligne) ▸ « Ceci est un essai de copie cachée. » ▸ touche Enter ▸ ton prénom</li>'
 + '<li><b>Ensuite</b> : ton voisin ouvre ton message et vérifie qu’il ne voit pas l’adresse de l’autre camarade.</li></ul>'
 + '<p><b>Ce message est coté sur 5</b>, un point par élément :</p><ol>'
 + '<li>M. Louviaux dans <b>À</b></li><li>le camarade tiré au sort dans <b>Cci</b></li><li>ton voisin dans <b>Cci</b></li>'
 + '<li>l’objet <b>Essai de copie cachée</b></li><li>le texte, avec ton prénom</li></ol>'
 + '<p>Pas de message reçu par M. Louviaux : 0 sur 5. Les deux points Cci se vérifient avec la preuve du bloc 2 : complète-la.</p></aside>';

const BLOCS = [
 {partie:'À toi', titre:'Écrire un message en copie cachée', min:8, ensembles:[[1,2],[3,4,5],[6]],
  veux:'Envoyer un message en copie cachée à deux camarades.',
  avant:MISSION+FIGURE_CCI+TIRE+REEL,
  arrive:api=>correspondant(api),
  gestes:[OUVRIR,'Clique sur le bouton bleu <b>Nouveau message</b> (touche N).','Dans <b>À</b>, tape <b>Louviaux</b> ▸ clique sur la ligne <b>vlouviaux@arcampin.be</b>.','Au bout de la ligne À, à droite, clique sur <b>Cci</b> : une nouvelle ligne apparaît.','Dans <b>Cci</b>, ajoute <b>2 élèves</b> : ① le <b>camarade tiré au sort</b> (encadré 🎲 au-dessus), puis ② ton <b>voisin de table</b>. Chaque fois, choisis la ligne en @arcampin.be.',{geste:'Dans <b>Ajouter un objet</b>, tape : Essai de copie cachée.',attention:'⚠️ N’envoie pas encore : tu écris le message au bloc suivant.'}],
  vois:'Dans Outlook, avant d’envoyer : M. Louviaux dans À, 2 élèves dans Cci (le camarade tiré au sort et ton voisin), l’objet « Essai de copie cachée ».',
  demos:{'4':['cci'],'cote 1.2':['cote']},
  coince:['Je ne vois pas Cci : il est au bout de la ligne À, à droite. Clique dans la ligne À d’abord.','Outlook propose plusieurs lignes : choisis celle qui finit par @arcampin.be. Évite la ligne marquée « Externe ».','Pas de nom dans l’encadré 🎲 : attends quelques secondes, le site attend qu’un camarade arrive à ce bloc. Toujours rien ? Ton professeur te donne un nom.'],
  q:{serveur:true}},
 {partie:'À toi', titre:'Envoyer et vérifier avec ton voisin', min:6, ensembles:[[1,2],[3,4]],
  veux:'Envoyer mon message, puis vérifier avec mon voisin qu’il ne voit pas l’autre adresse.',
  gestes:['Dans le <b>corps</b>, sur trois lignes : « Bonjour, » ▸ touche <b>Enter</b> (à la ligne) ▸ « Ceci est un essai de copie cachée. » ▸ touche <b>Enter</b> ▸ ton prénom.','Clique sur <b>Envoyer</b>.','À gauche, <b>Éléments envoyés</b> ▸ ouvre ton message.','Ton <b>voisin de table</b> ouvre ton message chez lui : <b>voit-il l’adresse</b> du camarade tiré au sort ?'],
  vois:'Dans Outlook, ton message est dans Éléments envoyés : M. Louviaux dans À, tes deux camarades dans Cci.', stop:true,
  coince:['Mon voisin n’a rien reçu : vérifiez ensemble son adresse, lettre par lettre, dans ton message envoyé.','Mon message est dans Brouillons : il n’est pas parti. Ouvre-le, puis Envoyer.','Le message de mon voisin est arrivé chez moi : c’est normal, lui aussi t’a mis en Cci. Montre-lui ce que tu vois.'],
  q:{serveur:true}}
];

/* Un but par vue, en titre, puis les gestes (règle du 30/11/2026, comme Messagerie 03). Clé = « bloc.rang » de la
   PREMIÈRE case de la vue. */
const BUTS = {
  '1.1': 'Ouvre un nouveau message',
  '1.3': 'Mets M. Louviaux en À et deux camarades en copie cachée',
  '1.6': 'Donne un objet à ton message',
  '2.1': 'Écris ton message, puis envoie-le',
  '2.3': 'Vérifie avec ton voisin que la copie cachée a marché'
};
Object.keys(BUTS).forEach(cle => {
  const [bloc, rang] = cle.split('.').map(Number), G = BLOCS[bloc - 1].gestes, g = G[rang - 1];
  G[rang - 1] = Object.assign(typeof g === 'string' ? { geste: g } : g, { but: BUTS[cle] });
});

/* L'auto-évaluation de fin : les quatre questions de Messagerie 03 (critères « Communication et collaboration »),
   la troisième dite avec le voisin qui vérifie. Non cotée. */
const GRILLE = {
  intro: '<p><b>Avant de partir : où en es-tu ?</b> Quatre questions. Pour chacune, lis les quatre phrases, de A à D, et clique sur celle qui te ressemble le plus. Ce n’est pas coté : ta réponse t’aide à voir ce qu’il te reste à travailler, et ton professeur voit où t’aider. ★ = le plus important.</p>',
  niveaux: { A:'', B:'', C:'', D:'' },
  criteres: [
    { n:'1. Sais-tu choisir entre le courriel et la messagerie instantanée (chat) ?', inc:false, regarde:'Critère : Choix et usage des outils de communication',
      A:'Je choisis le bon outil selon la personne et la situation, et je trouve moi-même des exemples.',
      B:'Je choisis le bon outil selon la personne à qui j’écris.',
      C:'J’hésite encore dans certaines situations.',
      D:'Je ne vois pas encore la différence.' },
    { n:'2. Respectes-tu les autres quand tu écris ?', inc:true, regarde:'Critère : Respect du cadre éthique, juridique et relationnel',
      A:'J’applique la nétiquette et la copie cachée (Cci), et j’explique en quoi elles protègent les autres.',
      B:'J’applique la nétiquette, et je mets les adresses en Cci quand j’écris à plusieurs personnes.',
      C:'Je connais ces règles, mais je ne les applique pas toujours.',
      D:'Je ne connais pas encore ces règles.' },
    { n:'3. Ton message en copie cachée est-il bien arrivé ?', inc:true, regarde:'Critère : Collaboration et efficacité de la communication',
      A:'Mon message est arrivé, mon voisin a vérifié, et j’ai aidé quelqu’un d’autre à réussir le sien.',
      B:'Mon message est arrivé, et mon voisin a vérifié qu’il ne voit pas l’autre adresse.',
      C:'Mon message est parti, mais nous n’avons pas vérifié, ou une adresse était visible.',
      D:'Je n’ai pas réussi à l’envoyer.' },
    { n:'4. Sais-tu repérer un message piège et protéger ton compte ?', inc:false, regarde:'Critère : Explicitation de la démarche numérique',
      A:'J’explique à quoi je reconnais un piège (l’adresse, ce qu’il demande) et ce qui pourrait arriver si je cliquais.',
      B:'Je repère un message qui veut mon mot de passe, et je sais quand verrouiller ou me déconnecter.',
      C:'Je repère les pièges les plus visibles, pas encore ceux qui ressemblent à un vrai message.',
      D:'Je ne sais pas encore les repérer.' },
  ]
};
const FIN = {
  titre:'Bravo : tu as déjoué les pièges',
  bulle:'Partie terminée !',
  texte:'Le bon outil, les spams et l’hameçonnage repérés, la copie cachée, la nétiquette, un poste fermé derrière toi.',
  /* Les mots croisés de Messagerie 03, ouverts d'office à l'écran de fin (MOTEUR.md, FIN.motsCroises). */
  motsCroises:'messagerie-3',
  revision:{titre:'Bien communiquer en ligne — je révise ↗', texte:'Un quiz de 5 questions, 15 cartes, et ta fiche de révision à imprimer.', url:'https://root75.github.io/campin-public/messagerie-3/'},
  citation:{texte:'Il faut tourner sa langue sept fois dans sa bouche avant de parler.', auteur:'Proverbe français', source:'Proverbe', lien:'Un message aussi : je le relis avant de l’envoyer.'},
  plus:'À la fin de l’heure : touche Windows ⊞ ▸ ton nom (en bas à gauche du menu) ▸ Se déconnecter.',
  lien:'<a href="https://root75.github.io/campin-public/messagerie-3/" target="_blank" rel="noopener">la page « Bien communiquer en ligne »</a>'
};

if(typeof module!=='undefined') module.exports = { BLOCS, FIN, GRILLE, COURS };
