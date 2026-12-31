/* Traces 01 — Ce que mon navigateur retient — FICHE GÉNÉRÉ par outils/nouveau-cours.cjs depuis sequence.json (même dossier).
   Ne rien modifier ici : changer sequence.json, puis relancer
   node outils/nouveau-cours.cjs traces-1/pas-a-pas/sequence.json */
const COURS = "traces-1";
const VERSION_PARCOURS = "v1";
const PRESENTATION = 'missions';
const ECRAN_LEGER = true;
const HORS_SUIVI = "Entraînement libre : rien n’est transmis au professeur. En classe, ouvre Mes cours avec ton compte scolaire.";

const BLOCS = [
 {
  "partie": "Mission 1 — Les traces sur ce poste",
  "titre": "Je lis mon historique",
  "min": 8,
  "veux": "Ce poste sert à d’autres élèves toute la semaine. Première question de l’enquête : que retient-il de ce que <b>toi</b>, tu y as fait ?",
  "avant": "<div class=\"encart consigne\"><p><b>📋 Ta consigne.</b> Ouvre l’historique de Chrome, lis-le sans rien effacer, puis réponds à la question sous les gestes. Tu ne recopies aucun nom de site : seulement une heure et un jour.</p></div>",
  "avantOuvert": true,
  "gestes": [
   "Appuie sur <b>Ctrl + H</b>. Autre chemin : <b class=\"chemin\">⋮ en haut à droite de Chrome ▸ Historique ▸ Historique</b>. Un nouvel onglet s’ouvre.",
   "Lis la <b>première ligne</b> : c’est la page la plus récente. Repère l’<b>heure</b> écrite à gauche.",
   "Fais défiler tout en bas, jusqu’à ce que plus rien ne se charge. Repère le <b>jour le plus ancien</b>.",
   "Reviens sur l’<b>onglet du cours</b> (ne ferme pas l’onglet Historique, il resservira)."
  ],
  "coince": [
   "Ctrl + H ne fait rien : clique d’abord une fois dans la page, puis recommence. Sinon passe par le menu ⋮ en haut à droite de Chrome ▸ Historique ▸ Historique.",
   "L’historique est vide : c’est possible si ce compte n’a jamais servi sur ce poste. Écris l’heure qu’il est et « aujourd’hui ».",
   "Je ne retrouve plus le cours : c’est l’onglet tout à gauche, en haut de Chrome.",
   "La page Historique refuse de s’ouvrir : sonne la cloche 🔔 « J’attends de l’aide » et lis déjà l’étape suivante."
  ],
  "q": {
   "type": "enquete",
   "q": "Recopie ce que tu lis dans ton historique. Aucun nom de site.",
   "champs": [
    {
     "cle": "HEURE",
     "nom": "L’heure de la ligne la plus récente",
     "max": 12,
     "exemple": "13:42"
    },
    {
     "cle": "ANCIEN",
     "nom": "Le jour le plus ancien que tu trouves tout en bas",
     "max": 40,
     "exemple": "lundi 14 septembre"
    }
   ]
  }
 },
 {
  "partie": "Mission 1 — Les traces sur ce poste",
  "titre": "Historique, cookie, cache : trois traces",
  "min": 8,
  "veux": "L’historique n’est pas la seule chose que le navigateur garde. Il y a trois traces, et chacune sert à quelque chose.",
  "avant": "<aside class=\"repere\"><table><tr><th>La trace</th><th>Ce que c’est</th><th>À quoi elle sert</th></tr><tr><td><b>L’historique</b></td><td>la liste des pages visitées, avec le jour et l’heure</td><td>retrouver une page ; Chrome la propose dès que tu tapes ses premières lettres</td></tr><tr><td><b>Les cookies</b></td><td>de petits fichiers que chaque site dépose dans le navigateur</td><td>te reconnaître : rester connecté, garder tes réglages</td></tr><tr><td><b>Le cache</b></td><td>des copies des images et des pages déjà affichées</td><td>afficher plus vite la deuxième fois</td></tr></table><p>Les trois sont rangées <b>sur ce poste</b>, dans le profil Chrome de ton compte.</p></aside>",
  "gestes": [
   "Lis le <b>tableau</b> ci-dessus, ligne par ligne.",
   "Dans l’onglet du cours, clique dans la <b>barre d’adresse</b> et tape seulement <b>cam</b>, sans appuyer sur Enter : Chrome te propose des pages. Laquelle des trois traces vient de servir ?",
   "Appuie sur <b>Esc</b> pour fermer les propositions, sans quitter le cours."
  ],
  "coince": [
   "Chrome ne propose rien quand je tape cam : ton historique est presque vide sur ce poste. Ce n’est pas grave, réponds à la question avec le tableau.",
   "J’ai appuyé sur Enter et j’ai quitté le cours : clique sur la flèche ← en haut à gauche de Chrome.",
   "Je confonds cookie et cache : le cookie te reconnaît (qui es-tu ?), le cache garde des images (à quoi ressemble la page ?)."
  ],
  "q": {
   "type": "qcm",
   "q": "Tu reviens sur un site le lendemain et tu es encore connecté, sans retaper ton mot de passe. Quelle trace a servi ?",
   "c": [
    "Un cookie",
    "Le cache",
    "L’historique"
   ],
   "p": [
    null,
    "Le cache garde des images, il ne sait pas qui tu es.",
    "L’historique est une liste de pages : il ne te garde pas connecté."
   ]
  },
  "variantes": [
   {
    "q": {
     "type": "qcm",
     "q": "Tu tapes trois lettres dans la barre d’adresse et Chrome te propose une page que tu as visitée la semaine passée. Quelle trace a servi ?",
     "c": [
      "L’historique",
      "Un cookie",
      "Le cache"
     ],
     "p": [
      null,
      "Un cookie sert à un site pour te reconnaître, pas à Chrome pour proposer une page.",
      "Le cache garde des images, pas la liste de tes visites."
     ]
    }
   },
   {
    "q": {
     "type": "qcm",
     "q": "Une page pleine d’images s’affiche bien plus vite la deuxième fois que la première. Quelle trace a servi ?",
     "c": [
      "Le cache",
      "L’historique",
      "Un cookie"
     ],
     "p": [
      null,
      "L’historique retient l’adresse de la page, pas ses images.",
      "Un cookie est un tout petit fichier : il ne contient pas les images."
     ]
    }
   }
  ]
 },
 {
  "partie": "Mission 1 — Les traces sur ce poste",
  "titre": "J’efface une heure de traces",
  "min": 10,
  "veux": "Tu effaces l’historique de la dernière heure, et rien d’autre. Puis tu vérifies ce qui a disparu et ce qui est resté.",
  "avant": "<div class=\"encart consigne\"><p><b>📋 Ta consigne.</b> Efface seulement l’<b>historique</b> de la <b>dernière heure</b>. Les deux autres cases restent décochées. Ensuite, retourne voir ton historique.</p></div>",
  "avantOuvert": true,
  "gestes": [
   "Appuie sur <b>Ctrl + Shift + Delete</b>. Autre chemin : <b class=\"chemin\">⋮ en haut à droite de Chrome ▸ Supprimer les données de navigation</b>.",
   "Dans la liste <b>Période</b>, choisis <b>Dernière heure</b>.",
   {
    "geste": "Laisse cochée la seule case <b>Historique de navigation</b>.",
    "attention": "⚠️ Décoche « Cookies et autres données des sites » et « Images et fichiers en cache ». Si tu effaces les cookies, tous les sites t’oublient d’un coup et tu dois te reconnecter partout, au milieu du cours."
   },
   "Clique sur <b>Supprimer les données</b>.",
   "Retourne dans l’onglet <b>Historique</b> et appuie sur <b>F5</b> : regarde ce qui reste de la dernière heure, et ce qui reste d’avant."
  ],
  "coince": [
   "Le bouton est gris, ou un message dit que la suppression est désactivée : sur un poste de l’école, c’est l’administrateur qui décide. Ne force rien, retiens-le (c’est aussi une réponse : tes traces ne t’appartiennent pas toutes) et passe à la question.",
   "La fenêtre ne ressemble pas à la consigne : cherche les mots Période et Historique de navigation. S’il y a deux onglets, reste sur le premier.",
   "J’ai coché les cookies par erreur et je suis déconnecté : reconnecte-toi avec ton compte de l’école, puis rouvre le cours par le portail ▸ Mes cours. Ton avancement est gardé.",
   "Mon historique montre encore des pages de la dernière heure : appuie sur F5 dans l’onglet Historique. Les pages ouvertes après l’effacement y reviennent, c’est normal."
  ],
  "q": {
   "type": "qcm",
   "q": "Tu as coché seulement « Historique de navigation ». Es-tu encore connecté au site des cours ?",
   "c": [
    "Oui : les cookies n’ont pas été effacés, le site me reconnaît toujours.",
    "Non : effacer l’historique déconnecte de tous les sites.",
    "Oui : le site des cours ne dépose jamais de cookie."
   ],
   "p": [
    null,
    "C’est le cookie qui te garde connecté, pas l’historique. Tu ne l’as pas effacé.",
    "Tout site où l’on se connecte dépose un cookie. Le tien est resté, c’est pour cela que tu es encore connecté."
   ]
  },
  "variantes": [
   {
    "q": {
     "type": "qcm",
     "q": "Tu as choisi la période « Dernière heure ». Que deviennent les pages visitées hier ?",
     "c": [
      "Elles sont toujours dans l’historique : seule la dernière heure est effacée.",
      "Elles sont effacées aussi : l’historique se vide toujours en entier.",
      "Elles passent dans le cache."
     ],
     "p": [
      null,
      "La période limite l’effacement. Pour tout vider, il faudrait choisir « Toutes les périodes ».",
      "Le cache garde des images, pas des lignes d’historique."
     ]
    }
   },
   {
    "q": {
     "type": "qcm",
     "q": "Un camarade coche aussi « Cookies et autres données des sites ». Que lui arrive-t-il sur les sites où il était connecté ?",
     "c": [
      "Il doit se reconnecter : les sites ne le reconnaissent plus.",
      "Rien : les cookies ne servent qu’à la publicité.",
      "Son compte est supprimé sur ces sites."
     ],
     "p": [
      null,
      "Un cookie sert d’abord à te reconnaître. Sans lui, le site te demande de te reconnecter.",
      "Le compte reste chez le site. Seul le petit fichier sur le poste est effacé."
     ]
    }
   }
  ]
 },
 {
  "partie": "Mission 1 — Les traces sur ce poste",
  "titre": "Ce qui reste ailleurs",
  "min": 8,
  "veux": "Tu as effacé une trace sur le poste. Mais une page web ne vient pas du poste : elle passe par le réseau, elle vient d’un site, et parfois elle est notée dans ton compte.",
  "avant": "<aside class=\"repere\"><table><tr><th>Où est la trace ?</th><th>Ce qui est noté</th><th>Ton effacement l’enlève ?</th></tr><tr><td><b>Ce poste</b> (Chrome)</td><td>historique, cookies, cache</td><td>Oui</td></tr><tr><td><b>Le réseau de l’école</b></td><td>le nom des sites demandés par chaque poste, avec l’heure</td><td>Non</td></tr><tr><td><b>Le site visité</b></td><td>quel compte s’est connecté, et quand (le site des cours note l’heure de ta connexion)</td><td>Non</td></tr><tr><td><b>Ton compte</b></td><td>ton activité, si le réglage est allumé (mission 2)</td><td>Non : cela se règle dans le compte</td></tr></table><p><b>La navigation privée</b> (Ctrl + Shift + N) n’écrit ni historique ni cookies <b>sur le poste</b> une fois la fenêtre fermée. Elle ne change rien pour le réseau, pour le site, ni pour ton compte si tu t’y connectes.</p></aside>",
  "gestes": [
   "Lis le <b>tableau</b> : quatre endroits, une seule ligne où ton effacement compte.",
   "Lis l’encadré sur la <b>navigation privée</b> : « privée » veut dire « privée pour le prochain utilisateur du poste », rien de plus."
  ],
  "coince": [
   "Je pensais que la navigation privée me rendait invisible : non. Elle évite de laisser des traces sur le poste. Le réseau et les sites te voient comme d’habitude.",
   "Pourquoi l’école note-t-elle les sites demandés ? Pour bloquer les sites interdits et retrouver l’origine d’un problème. C’est le nom du site qui est noté, pas ce que tu y écris.",
   "Je ne vois pas la différence entre le site et le réseau : le réseau, c’est la route (il voit vers quel site tu vas) ; le site, c’est la destination (il voit qui arrive)."
  ],
  "q": {
   "type": "qcm",
   "q": "Tu ouvres une fenêtre de navigation privée, tu visites un site sans te connecter, puis tu fermes la fenêtre. Qui n’en garde aucune trace ?",
   "c": [
    "Le navigateur de ce poste",
    "Le réseau de l’école",
    "Le site visité"
   ],
   "p": [
    null,
    "Le réseau a vu passer la demande : il a noté le nom du site.",
    "Le site a bien reçu une visite, même s’il ne sait pas ton nom."
   ]
  },
  "variantes": [
   {
    "q": {
     "type": "qcm",
     "q": "Tu te connectes à un site avec ton compte, puis tu effaces tout dans Chrome. Qui sait encore que ton compte s’est connecté, et à quelle heure ?",
     "c": [
      "Le site lui-même : il a noté ta connexion",
      "Plus personne : tout est effacé",
      "Seulement le cache du poste"
     ],
     "p": [
      null,
      "Tu n’as effacé que les traces du poste. Le site garde son propre journal des connexions.",
      "Le cache est sur le poste, et tu viens de le vider."
     ]
    }
   },
   {
    "q": {
     "type": "qcm",
     "q": "À l’école, tu visites un site sans t’y connecter, puis tu effaces ton historique. Qui peut encore savoir que ton poste a demandé ce site ?",
     "c": [
      "Le réseau de l’école : il a noté le nom du site",
      "Ton compte Google, toujours",
      "Le prochain élève qui ouvrira l’historique"
     ],
     "p": [
      null,
      "Ton compte ne note ton activité que si le réglage est allumé, et pas pour tous les sites.",
      "L’historique est effacé : le prochain élève n’y lira plus cette page."
     ]
    }
   }
  ]
 },
 {
  "partie": "Mission 2 — Les traces sur mon compte",
  "titre": "Où mon compte est-il ouvert ?",
  "min": 10,
  "veux": "Chaque fois que tu ouvres ton compte quelque part, Google le note : c’est une trace de connexion. Tu peux la lire.",
  "avant": "<div class=\"encart consigne\"><p><b>📋 Ta consigne.</b> Ouvre la liste des appareils où ton compte de l’école est ouvert. Tu lis, tu ne déconnectes rien.</p></div>",
  "avantOuvert": true,
  "gestes": [
   "Ouvre <a href=\"https://myaccount.google.com/device-activity\" target=\"_blank\" rel=\"noopener\"><b>la liste de tes appareils</b> ↗</a>. Le chemin, pour le refaire seul : <b class=\"chemin\">le rond de ton profil, en haut à droite d’une page Google ▸ Gérer votre compte Google ▸ Sécurité ▸ Vos appareils ▸ Gérer tous les appareils</b>.",
   "Compte les <b>appareils</b> de la liste : chaque ligne est un endroit où ton compte est ouvert, ou l’a été ces dernières semaines.",
   "Lis la <b>première ligne</b> : le type d’appareil (Windows, Android, iPhone…) et ce qui est écrit dessous.",
   "Reviens sur l’<b>onglet du cours</b>."
  ],
  "coince": [
   "La page me demande mon mot de passe : c’est normal, Google le redemande avant de montrer la sécurité d’un compte. Tape celui de ton compte de l’école.",
   "La page ne s’ouvre pas : sonne la cloche 🔔 « J’attends de l’aide », et lis l’étape suivante en attendant.",
   "Je vois un appareil que je ne reconnais pas : ne clique sur rien, sonne la cloche 🔔. On regarde ensemble.",
   "Je vois plusieurs fois Windows : chaque poste de l’école où tu t’es connecté compte pour un appareil."
  ],
  "q": {
   "type": "enquete",
   "q": "Recopie ce que tu lis dans la liste de tes appareils.",
   "champs": [
    {
     "cle": "APPAREILS",
     "nom": "Le nombre d’appareils dans la liste",
     "max": 3,
     "minimum": 1,
     "exemple": "4"
    },
    {
     "cle": "PREMIER",
     "nom": "Le type du premier appareil de la liste",
     "max": 30,
     "exemple": "Windows"
    }
   ]
  }
 },
 {
  "partie": "Mission 2 — Les traces sur mon compte",
  "titre": "Je lis et je règle la confidentialité de mon compte",
  "min": 12,
  "veux": "Un compte a des réglages qui décident ce qu’il retient de toi. Tu vas lire celui qui garde ton activité, et le régler si l’école te le permet.",
  "avant": "<div class=\"encart consigne\"><p><b>📋 Ta consigne.</b> Trouve le réglage « Activité sur le Web et les applications » de ton compte, lis son état, puis choisis une suppression automatique si le réglage n’est pas verrouillé.</p></div>",
  "avantOuvert": true,
  "gestes": [
   "Ouvre <a href=\"https://myaccount.google.com/data-and-privacy\" target=\"_blank\" rel=\"noopener\"><b>Données et confidentialité</b> ↗</a>. Le chemin : <b class=\"chemin\">le rond de ton profil ▸ Gérer votre compte Google ▸ Données et confidentialité</b>.",
   "Descends jusqu’à <b>Paramètres de l’historique</b> et lis ce qui est écrit à côté de <b>Activité sur le Web et les applications</b> : Activé, Désactivé, ou un message qui dit que ton établissement gère ce réglage.",
   "Clique sur <b>Activité sur le Web et les applications</b>. Si une <b>suppression automatique</b> est proposée, choisis la durée la plus courte.",
   {
    "geste": "Reviens sur l’<b>onglet du cours</b> et note ce que tu as lu et ce que tu as réglé.",
    "attention": "⚠️ Ne change aucun autre réglage du compte : ni le mot de passe, ni le nom, ni la validation en deux étapes."
   }
  ],
  "coince": [
   "Je ne trouve pas « Paramètres de l’historique » : fais défiler la page Données et confidentialité, c’est un grand encadré avec plusieurs lignes.",
   "Le réglage est gris, ou un message dit qu’il est géré par mon établissement : tu ne peux pas le changer, et c’est une information. Écris « verrouillé par l’école » dans le second champ.",
   "Aucune suppression automatique n’est proposée : écris « rien à régler » dans le second champ.",
   "Je ne sais pas si je dois allumer ou éteindre : tu ne changes pas l’état, tu le lis. Seule la suppression automatique se règle."
  ],
  "q": {
   "type": "enquete",
   "q": "Note ce que tu as lu, puis ce que tu as fait.",
   "champs": [
    {
     "cle": "ETAT",
     "nom": "Ce qui est écrit à côté de « Activité sur le Web et les applications »",
     "max": 80,
     "exemple": "Désactivé"
    },
    {
     "cle": "REGLAGE",
     "nom": "Ce que tu as réglé (ou « verrouillé par l’école », ou « rien à régler »)",
     "max": 80,
     "exemple": "suppression automatique après 3 mois"
    }
   ]
  }
 },
 {
  "partie": "Mission 2 — Les traces sur mon compte",
  "titre": "Je ferme ma session, pas seulement l’onglet",
  "min": 6,
  "veux": "Fermer un onglet ne ferme pas ton compte. Sur un poste partagé, le suivant s’assied dans ta session si tu ne la fermes pas.",
  "avant": "<aside class=\"repere\"><table><tr><th>Le geste</th><th>Ce qu’il fait</th><th>Quand</th></tr><tr><td><b>Fermer l’onglet</b></td><td>la page disparaît, ton compte reste ouvert dans Chrome</td><td>jamais suffisant pour partir</td></tr><tr><td><b>Windows + L</b> (verrouiller)</td><td>l’écran se bloque, tout reste ouvert derrière ton mot de passe</td><td>tu t’éloignes un instant et tu reviens</td></tr><tr><td><b>Démarrer ▸ ton nom ▸ Se déconnecter</b></td><td>ta session Windows se ferme, avec Chrome et tous tes comptes</td><td>tu quittes le poste</td></tr></table></aside>",
  "gestes": [
   "Lis le <b>tableau</b> : trois gestes, un seul qui ferme vraiment ta session.",
   "Réponds à la question. Le geste lui-même, tu le feras <b>à la fin de l’heure de cours</b>, après ton auto-évaluation : <b class=\"chemin\">Démarrer ▸ ton nom, en bas du menu ▸ Se déconnecter</b>."
  ],
  "coince": [
   "Je ne trouve pas « Se déconnecter » : clique sur Démarrer, puis sur ton nom tout en bas du menu. S’il n’y a que trois petits points ⋯ à côté de ton nom, clique dessus.",
   "Quelle différence avec Éteindre ? Éteindre ferme aussi ta session, mais le suivant doit rallumer le poste. Pendant la journée, on se déconnecte.",
   "J’ai verrouillé au lieu de me déconnecter : tape ton mot de passe pour revenir, puis fais Démarrer ▸ ton nom ▸ Se déconnecter."
  ],
  "q": {
   "type": "qcm",
   "q": "La sonnerie retentit, un autre élève prend ton poste dans cinq minutes. Que fais-tu ?",
   "c": [
    "Démarrer ▸ mon nom ▸ Se déconnecter",
    "Windows + L",
    "Je ferme tous les onglets de Chrome"
   ],
   "p": [
    null,
    "Verrouiller garde ta session ouverte : le suivant ne peut pas utiliser le poste.",
    "Les onglets sont fermés, mais ton compte reste ouvert dans Chrome : le suivant y entre en un clic."
   ]
  },
  "variantes": [
   {
    "q": {
     "type": "qcm",
     "q": "Tu vas chercher une feuille à l’imprimante et tu reviens dans deux minutes. Que fais-tu ?",
     "c": [
      "Windows + L : l’écran se verrouille, mon travail reste ouvert",
      "Démarrer ▸ mon nom ▸ Se déconnecter",
      "Rien : deux minutes, ce n’est pas long"
     ],
     "p": [
      null,
      "Se déconnecter ferme tout ton travail : c’est trop pour deux minutes.",
      "Deux minutes suffisent pour envoyer un message à ta place, depuis ton compte."
     ]
    }
   },
   {
    "q": {
     "type": "qcm",
     "q": "Un élève ferme l’onglet de sa messagerie et s’en va, sans fermer sa session. Le suivant rouvre la messagerie. Que voit-il ?",
     "c": [
      "La boîte de l’élève parti : son compte est resté ouvert",
      "La page de connexion : fermer l’onglet déconnecte",
      "Une boîte vide"
     ],
     "p": [
      null,
      "Fermer l’onglet ne déconnecte pas : le cookie est toujours là, le site reconnaît le compte.",
      "La boîte n’a pas été vidée. Le suivant lit les vrais messages de l’élève parti."
     ]
    }
   }
  ]
 }
];

const GRILLE = {
 "intro": "<p><b>Avant de partir : où en es-tu ?</b> Pour chaque question, lis les quatre phrases, de A à D, et clique sur celle qui te ressemble le plus. Ce n’est pas coté : ta réponse t’aide à voir ce qu’il te reste à travailler, et ton professeur voit où t’aider.</p>",
 "niveaux": {
  "A": "",
  "B": "",
  "C": "",
  "D": ""
 },
 "criteres": [
  {
   "n": "1. Sais-tu effacer une trace de navigation, et dire ce qui reste ?",
   "inc": false,
   "regarde": "Critère : Effacer des traces de navigation sur un système informatique",
   "A": "J’efface la bonne trace pour la bonne période, et j’explique à un camarade ce que le réseau, le site et le compte gardent quand même.",
   "B": "J’efface seul l’historique d’une période, sans toucher aux cookies, et je sais que d’autres traces restent ailleurs.",
   "C": "J’efface en suivant les gestes, mais je confonds encore historique, cookie et cache.",
   "D": "Je ne sais pas encore où Chrome range mes traces."
  },
  {
   "n": "2. Sais-tu lire et régler la confidentialité de ton compte ?",
   "inc": false,
   "regarde": "Critère : Paramétrer les options de confidentialité d’un compte",
   "A": "Je retrouve seul mes appareils et mes réglages d’activité, et je sais expliquer pourquoi un réglage est verrouillé par l’école.",
   "B": "Je retrouve seul la liste de mes appareils et le réglage de mon activité.",
   "C": "Je les retrouve avec le lien du cours, pas encore par le rond de mon profil.",
   "D": "Je ne sais pas encore où sont les réglages de mon compte."
  },
  {
   "n": "3. Sais-tu quitter un poste partagé ?",
   "inc": false,
   "regarde": "Critère : Ouvrir/Fermer une session",
   "A": "Je choisis entre verrouiller et me déconnecter selon la situation, et je le rappelle à mon voisin.",
   "B": "Je ferme ma session chaque fois que je quitte le poste.",
   "C": "Je ferme mes onglets, mais j’oublie parfois de fermer ma session.",
   "D": "Je ne vois pas encore la différence entre fermer l’onglet et fermer la session."
  }
 ]
};

const FIN = {
 "titre": "Enquête bouclée",
 "bulle": "Trouvé !",
 "texte": "Tu sais où ce poste et ton compte gardent tes traces, tu sais en effacer une partie, et tu sais lesquelles restent : sur le réseau, chez le site, dans le compte.",
 "citation": {
  "texte": "Dire que l’on se moque du droit à la vie privée parce que l’on n’a rien à cacher, c’est comme dire que l’on se moque de la liberté d’expression parce que l’on n’a rien à dire.",
  "auteur": "Edward Snowden",
  "source": "réponse aux internautes sur Reddit (21 mai 2015), traduit de l’anglais",
  "lien": "Régler ses traces n’est pas réservé à ceux qui ont quelque chose à cacher : c’est décider soi-même de ce que l’on laisse."
 },
 "plus": "Fini avant les autres ? Aide d’abord ton voisin à retrouver ses appareils (tu expliques, tu ne touches pas sa souris). Puis ferme ta session : Démarrer ▸ ton nom ▸ Se déconnecter.",
 "revision": {
  "titre": "Traces 01 — Ce que mon navigateur retient — je révise ↗",
  "texte": "L’essentiel en 7 lignes, un quiz et 5 cartes, les mots croisés.",
  "url": "https://root75.github.io/campin-public/revisions/je-revise/?cours=traces-1"
 },
 "lien": "<a href=\"https://root75.github.io/campin-public/revisions/je-revise/?cours=traces-1\" target=\"_blank\" rel=\"noopener\">la page « je révise » du cours</a>"
};

if(typeof module!=='undefined') module.exports = { BLOCS, FIN, GRILLE, COURS };
