/* Messagerie 03 — L'imposteur. DONNÉES seulement : le moteur est pas-a-pas/blocs.js.
   Un échange de vrais mails entre élèves (Vincent, 03/12/2026 : « que l'élève choisisse un de ses camarades dans la
   liste et envoie un faux mail […] simuler un imposteur »). Au cours qui suit « Clic ou piège ? », 25 min.
   Chacun écrit au camarade tiré au sort par le serveur (Code.gs, correspondant : une ronde), DEPUIS SON PROPRE COMPTE,
   le texte de sa carte secrète : « honnête » (un rappel ordinaire) ou « imposteur » (deux indices d'un message piège).
   Le destinataire juge le message reçu, « fiable » ou « piège », nomme l'indice, et le site lui dit s'il a vu juste
   (Code.gs, expediteur : qui m'écrit).
   Garde-fous : jamais de faux compte, jamais le nom d'un adulte, aucun vrai lien (le site inventé n'a pas d'adresse),
   personne ne répond au message, personne n'envoie de mot de passe.
   La carte se calcule ici, de l'adresse de l'expéditeur et de la date : l'expéditeur et le destinataire trouvent la
   même, sans rien garder sur le serveur.
   Questions de preuve : preuves.json (3 variantes par bloc, tirées et corrigées par le serveur).
   Fiche prof : campin-pedagogique, cours/activites-info-2e/sequences/04-messagerie/PROF-03.md, « Variante : L'imposteur ». */
const COURS = 'messagerie-3-imposteur';
const VERSION_PARCOURS = 'v1';
const PRESENTATION = 'missions';
const ECRAN_LEGER = true;
const PREUVES = 'https://root75.github.io/campin-public/messagerie-3-imposteur/pas-a-pas/preuves.json?v=20261203';
const HORS_SUIVI = 'Entraînement libre : rien n’est transmis au professeur. En classe, ouvre Mes cours avec ton compte scolaire.';
let EMAIL = '';   // rempli par le moteur (etat du serveur)

const REEL = '<p class="reel"><span>Ici, <b>tout est réel</b> : tu travailles dans Outlook. Garde deux onglets : cette fiche et Outlook.</span></p><details class="cote"><summary>🪟 Mettre le cours et Courrier côte à côte</summary><ol class="etapes"><li>Clique sur l’onglet de <b>ce cours</b>, en haut de Chrome.</li><li><span class="droit">🖱️ clic <b>DROIT</b></span> sur l’onglet de <b>Courrier</b> ▸ <b>Ajouter l’onglet à une nouvelle vue fractionnée</b>.</li><li>Le cours et Courrier s’affichent côte à côte, dans la même fenêtre. Clique dans Courrier pour y travailler.</li></ol></details>';
/* Outlook par la grille ⋮⋮⋮ en haut à droite de la page (assets/lanceur.js), le geste des pages Google (Vincent, 15/12/2026). */
const OUVRIR = 'Ouvre Outlook : clique sur la grille <b>⋮⋮⋮</b>, en haut à droite de cette page ▸ rangée Microsoft 365 ▸ <b>Outlook</b>.';
const OBJET = 'Feuille de révision';

/* ===== Les cartes =====
   Un imposteur sur trois environ. Les quatre indices d'un message piège, ceux de Messagerie 03 (bloc 4) : chaque
   imposteur en glisse deux. Le « site inconnu » n'a ni point ni adresse : Outlook n'en fait pas un lien. */
const INDICES = {
  urgence:   { nom:'L’urgence',            phrase:'URGENT : réponds avant ce soir, sinon ta feuille sera perdue !' },
  motdepasse:{ nom:'Le mot de passe',      phrase:'Envoie-moi ton mot de passe, je la range dans ton dossier.' },
  site:      { nom:'Un site inconnu',      phrase:'Va vite la chercher sur le site Feuilles-Gratuites-Campin.' },
  cadeau:    { nom:'Un cadeau trop beau',  phrase:'Tu as gagné un bon de 20 € pour ton travail !' }
};
const HONNETES = [
  'Bonjour, n’oublie pas ta feuille de révision pour le prochain cours. Bonne journée !',
  'Bonjour, la feuille de révision est à compléter pour le prochain cours. Courage !',
  'Bonjour, pense à ranger ta feuille de révision dans ta farde. À bientôt !'
];
const PAIRES = [['urgence','motdepasse'],['urgence','site'],['urgence','cadeau'],['motdepasse','site'],['motdepasse','cadeau'],['site','cadeau']];

/* Un nombre tiré de l'adresse et du jour (FNV-1a) : le même sur tous les postes, un autre le lendemain. */
function empreinte(texte){
  let h = 2166136261;
  for(const c of String(texte)){ h ^= c.codePointAt(0); h = Math.imul(h, 16777619) >>> 0; }
  return h;
}
const jour = d => { d = d || new Date(); return d.getFullYear() + '-' + (d.getMonth()+1) + '-' + d.getDate(); };
function carte(adresse, quand){
  const h = empreinte(String(adresse).trim().toLowerCase() + '|' + jour(quand));
  if(h % 3 !== 0) return { imposteur:false, indices:[], texte:HONNETES[(h >>> 4) % HONNETES.length] };
  const paire = PAIRES[(h >>> 4) % PAIRES.length];
  return { imposteur:true, indices:paire, texte:'Bonjour, ' + paire.map(k => INDICES[k].phrase).join(' ') };
}
/* Le verdict du destinataire : { juste, titre, texte }. Un piège bien vu compte avec l'un des deux indices glissés. */
function verdict(c, choix, indice, prenom){
  const qui = prenom || 'Ton camarade';
  const glisses = c.indices.map(k => INDICES[k].nom.toLowerCase()).join(' et ');
  if(!c.imposteur) return choix === 'fiable'
    ? { juste:true, titre:'✅ Bien vu !', texte:qui + ' était honnête : un rappel ordinaire, sans rien te demander.' }
    : { juste:false, titre:'😮 Raté : c’était un vrai message.', texte:qui + ' était honnête. Rien d’urgent, pas de mot de passe, pas de site, pas de cadeau : tu pouvais lui faire confiance.' };
  if(choix === 'fiable') return { juste:false, titre:'🎭 Piégé !', texte:qui + ' était l’imposteur. Les indices : ' + glisses + '. Le message venait pourtant de son vrai compte.' };
  return c.indices.includes(indice)
    ? { juste:true, titre:'🛡️ Imposteur démasqué !', texte:qui + ' était bien l’imposteur. Les indices : ' + glisses + '.' }
    : { juste:true, titre:'🛡️ Imposteur démasqué, mais regarde mieux…', texte:'C’était bien un piège. Les indices glissés : ' + glisses + '.' };
}

/* ===== Bloc 1 : le camarade tiré au sort (même appel que Clic ou piège ?) et la carte secrète ===== */
function correspondant(api, essai){
  const repere = api.zone.querySelector('.correspondant');
  if(!api.suivi || !repere || api.valeurs().corrAdresse) return;
  api.serveur('correspondant', COURS).then(r => {
    if(!repere.isConnected) return;
    if(r && r.adresse){ api.garde('corrNom', String(r.nom||'')); api.garde('corrAdresse', String(r.adresse)); api.rappels(); }
    else if(r && r.attente && (essai||0)<20) setTimeout(() => correspondant(api, (essai||0)+1), 8000);
  }).catch(() => {});
}
function montreCarte(api, essai){
  const z = api.zone.querySelector('[data-carte]');
  if(!z || !z.isConnected) return;
  if(!EMAIL){ if((essai||0) < 20) setTimeout(() => montreCarte(api, (essai||0)+1), 500); return; }
  const c = carte(EMAIL);
  z.className = 'carte-secrete ' + (c.imposteur ? 'imposteur' : 'honnete');
  z.innerHTML = '<p class="carte-role">' + (c.imposteur ? '🎭 Tu es <b>l’imposteur</b>' : '🙂 Tu es <b>honnête</b>') + '</p>'
    + '<p>' + (c.imposteur ? 'Ton message contient deux indices d’un piège. Ton camarade doit les trouver.' : 'Ton message est un vrai rappel. Ton camarade doit te faire confiance.') + '</p>'
    + '<p class="carte-texte">' + c.texte + '</p><p class="note">Recopie ce texte dans ton message, puis signe de ton prénom.</p>';
}
const TIRE = '<aside class="repere correspondant"><b>🎲 Le camarade tiré au sort</b><p class="corr-nom"><span data-rappel="corrNom">Pas encore de nom : le tirage se fait en classe, pendant la séance. Rien ne s’affiche après quelques secondes ? Demande à ton professeur à qui écrire.</span></p><p class="corr-adresse"><span data-rappel="corrAdresse"></span></p></aside>';
const CARTE = '<details class="carte-cachee"><summary>🃏 Ta carte secrète : clique pour la retourner. Ne la montre à personne.</summary><div data-carte class="carte-secrete"><p>Ta carte arrive dans quelques secondes. Rien ? En classe, ouvre ce cours depuis Mes cours, avec ton compte scolaire.</p></div></details>';

/* ===== Bloc 2 : le verdict ===== */
const JUGE = '<aside class="repere juge" data-juge><b>⚖️ Fiable ou piège ?</b><p data-de>Le site cherche qui t’a écrit…</p>'
  + '<div class="juge-choix" data-etape="choix" hidden><button type="button" class="btn vide" data-v="fiable">✅ Fiable</button><button type="button" class="btn vide" data-v="piege">🎣 Piège</button></div>'
  + '<div class="juge-choix" data-etape="indice" hidden><p>Quel indice t’a mis la puce à l’oreille ?</p>'
  + Object.keys(INDICES).map(k => '<button type="button" class="btn vide" data-i="' + k + '">' + INDICES[k].nom + '</button>').join('') + '</div>'
  + '<div class="juge-retour" data-etape="retour" hidden></div></aside>';
function juge(api, essai){
  const z = api.zone.querySelector('[data-juge]');
  if(!z || z.dataset.pret) return;
  const de = z.querySelector('[data-de]'), etapes = n => z.querySelector('[data-etape="' + n + '"]');
  const montre = n => ['choix','indice','retour'].forEach(x => { etapes(x).hidden = x !== n; });
  const fin = (c, v, i, prenom) => {
    const r = verdict(c, v, i, prenom), b = etapes('retour');
    b.className = 'juge-retour ' + (r.juste ? 'ok' : 'ko');
    b.innerHTML = '<p><b>' + r.titre + '</b></p><p>' + r.texte + '</p><p class="note">Juste ou raté, continue : la question arrive en dessous.</p>';
    montre('retour');
    api.garde('verdict', v + (i ? ':' + i : ''));
    z.dispatchEvent(new Event('exercice-reussi'));
  };
  const branche = r => {
    z.dataset.pret = '1';
    const c = carte(r.adresse), prenom = String(r.prenom || r.nom || '');
    de.innerHTML = 'Ouvre le message « ' + OBJET + ' » de <b>' + (r.nom || r.adresse) + '</b>. Lis-le, puis décide :';
    montre('choix');
    etapes('choix').addEventListener('click', e => { const v = e.target.closest('[data-v]'); if(!v) return;
      if(v.dataset.v === 'fiable') fin(c, 'fiable', '', prenom); else montre('indice'); });
    etapes('indice').addEventListener('click', e => { const i = e.target.closest('[data-i]'); if(i) fin(c, 'piege', i.dataset.i, prenom); });
  };
  if(!api.suivi){ de.textContent = 'En classe, le site te dit ici qui t’a écrit. En entraînement, rien ne s’affiche.'; return; }
  api.serveur('expediteur', COURS).then(r => {
    if(!z.isConnected) return;
    if(r && r.adresse) branche(r);
    else if(r && r.attente && (essai||0) < 20){ de.textContent = 'Personne ne t’a encore écrit : attends un peu, le message arrive.'; setTimeout(() => juge(api, (essai||0)+1), 8000); }
    else de.textContent = 'Le site ne trouve pas qui t’a écrit. Sonne la cloche 🔔 : ton professeur t’aide.';
  }).catch(() => { de.textContent = 'Le site ne trouve pas qui t’a écrit. Sonne la cloche 🔔 : ton professeur t’aide.'; });
}

const BLOCS = [
 /* Une seule vue (Vincent, 15/12/2026, à l'essai : la « partie 1 » cochée, on ne revoyait plus le camarade ni la carte) :
    le camarade tiré au sort s'affiche sous le geste « À », la carte secrète sous le geste du texte. */
 {partie:'À toi', titre:'Ta carte secrète, puis ton message', min:10, ensembles:[[1,2,3,4,5,6]],
  veux:'Écrire un vrai message à un camarade : honnête, ou piégé si je suis l’imposteur.',
  avant:REEL,
  arrive:api=>{ correspondant(api); montreCarte(api); },
  gestes:[OUVRIR,'Clique sur le bouton bleu <b>Nouveau message</b> (touche N).',{geste:'Dans <b>À</b>, ajoute le <b>camarade tiré au sort</b> (encadré 🎲 juste en dessous) : choisis la ligne qui finit par @arcampin.be.',sous:TIRE},{geste:'Dans <b>Ajouter un objet</b>, tape : '+OBJET+'.',sous:'<img src="https://root75.github.io/campin-public/messagerie-3-imposteur/pas-a-pas/nouveau-message.png" alt="Le nouveau message dans Outlook : le camarade dans À, l’objet « Feuille de révision »." style="max-width:100%;border:1px solid #c9d3db;border-radius:8px">'},{geste:'Dans le <b>corps</b>, recopie le texte de ta <b>carte secrète</b> (juste en dessous), puis signe de ton prénom.',sous:CARTE},{geste:'Relis, puis clique sur <b>Envoyer</b>.',attention:'⚠️ Ne montre ta carte à personne, pas même à ton voisin : ton camarade doit deviner.'}],
  vois:'Dans Outlook, ton message est dans Éléments envoyés : ton camarade dans À, l’objet « '+OBJET+' », le texte de ta carte.',
  demos:{'cote 1.2':['cote']},
  coince:['Pas de nom dans l’encadré 🎲 : attends quelques secondes, le site attend qu’un camarade arrive à ce bloc. Toujours rien ? Ton professeur te donne un nom.','Ma carte ne se retourne pas : clique sur la ligne « 🃏 Ta carte secrète ». Toujours rien ? Ouvre le cours depuis Mes cours.','Outlook propose plusieurs lignes : choisis celle qui finit par @arcampin.be. Évite la ligne marquée « Externe ».','Je suis l’imposteur et j’ai peur de mal faire : recopie simplement le texte de ta carte. Les indices y sont déjà.'],
  q:{serveur:true}},
 {partie:'À toi', titre:'Fiable ou piège ?', min:6, ensembles:[[1,2,3,4]],
  veux:'Juger le message que j’ai reçu, et dire à quel indice je reconnais un piège.',
  avant:JUGE,   // « tout est réel » et le côte à côte : au bloc 1 seulement (Vincent, 15/12/2026)
  arrive:api=>juge(api),
  exerciceAvantPreuve:'[data-juge]',
  gestes:['Dans <b>Boîte de réception</b>, ouvre le message « '+OBJET+' » : son expéditeur est nommé dans l’encadré ⚖️.','Lis-le en cherchant les <b>indices d’un piège</b> : l’urgence, une demande de mot de passe, un site inconnu, un cadeau trop beau.','Dans l’encadré ⚖️, clique sur <b>Fiable</b> ou sur <b>Piège</b>, puis sur l’indice.',{geste:'Lis la <b>réponse du site</b> : avais-tu vu juste ?',attention:'⚠️ Ne réponds pas au message. N’envoie jamais ton mot de passe, même à un camarade.'}],
  vois:'Dans l’encadré ⚖️, la réponse du site : honnête ou imposteur, et les indices.',
  coince:[{html:'Je n’ai pas reçu de message : regarde aussi dans <b>Courrier indésirable</b>. Toujours rien ? Ton camarade ne l’a peut-être pas encore envoyé : attends un peu.'},{html:'L’encadré ⚖️ nomme un autre camarade que celui qui m’a écrit : juge le message de <b>ce camarade-là</b>, et dis-le à ton professeur à la fin.'},'Le message vient d’une vraie adresse @arcampin.be : ça ne suffit pas. Un compte piraté écrit aussi depuis une vraie adresse. Regarde ce que le message te demande.'],
  scene:{avant:['🎭','Un imposteur se cache peut-être…'],juste:['🛡️','Bien joué : tu sais juger un message.'],faux:['🎣','Relis les quatre indices, puis réessaie.']},
  q:{serveur:true}}
];

/* Un but par vue, en titre, puis les gestes (règle du 30/11/2026). Clé = « bloc.rang » de la PREMIÈRE case de la vue. */
const BUTS = {
};
Object.keys(BUTS).forEach(cle => {
  const [bloc, rang] = cle.split('.').map(Number), G = BLOCS[bloc - 1].gestes, g = G[rang - 1];
  G[rang - 1] = Object.assign(typeof g === 'string' ? { geste: g } : g, { but: BUTS[cle] });
});

/* L'auto-évaluation de fin : deux questions, critères de Messagerie 03. Non cotée. */
const GRILLE = {
  intro: '<p><b>Avant de partir : où en es-tu ?</b> Deux questions. Pour chacune, lis les quatre phrases, de A à D, et clique sur celle qui te ressemble le plus. Ce n’est pas coté. ★ = le plus important.</p>',
  niveaux: { A:'', B:'', C:'', D:'' },
  criteres: [
    { n:'1. Sais-tu reconnaître un message piège ?', inc:true, regarde:'Critère : Explicitation de la démarche numérique',
      A:'J’ai jugé juste et je sais expliquer chaque indice : l’urgence, le mot de passe, le site inconnu, le cadeau.',
      B:'J’ai jugé juste, et je nomme au moins un indice.',
      C:'Je me suis trompé, mais je comprends maintenant pourquoi.',
      D:'Je ne vois pas encore ce qui fait un piège.' },
    { n:'2. As-tu joué le jeu honnêtement ?', inc:false, regarde:'Critère : Respect du cadre éthique, juridique et relationnel',
      A:'J’ai écrit depuis mon compte, gardé ma carte secrète, et aidé un camarade sans lui souffler.',
      B:'J’ai écrit depuis mon compte et gardé ma carte secrète.',
      C:'J’ai montré ma carte, ou mon message n’est pas parti.',
      D:'Je n’ai pas participé.' },
  ]
};
const FIN = {
  titre:'Bravo : tu as démasqué l’imposteur',
  bulle:'Partie terminée !',
  texte:'Un vrai compte peut envoyer un piège : je juge ce que le message me demande, pas seulement qui l’envoie.',
  motsCroises:'messagerie-3',
  revision:{titre:'Bien communiquer en ligne — je révise ↗', texte:'Un quiz de 5 questions, 15 cartes, et ta fiche de révision à imprimer.', url:'https://root75.github.io/campin-public/messagerie-3/'},
  citation:{texte:'La méfiance est mère de la sûreté.', auteur:'Jean de La Fontaine', source:'Le Chat et un vieux Rat, Fables, livre III', lien:'Un message qui te presse ou te demande ton mot de passe : méfie-toi d’abord.'},
  plus:'À la fin de l’heure : touche Windows ⊞ ▸ ton nom (en bas à gauche du menu) ▸ Se déconnecter.',
  lien:'<a href="https://root75.github.io/campin-public/messagerie-3/" target="_blank" rel="noopener">la page « Bien communiquer en ligne »</a>'
};

if(typeof module!=='undefined') module.exports = { BLOCS, FIN, GRILLE, COURS, carte, verdict, INDICES, empreinte };
