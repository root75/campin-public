/* LogProg 05 — Le moteur du jeu — FICHE GÉNÉRÉ par outils/nouveau-cours.cjs depuis sequence.json (même dossier).
   Ne rien modifier ici : changer sequence.json, puis relancer
   node outils/nouveau-cours.cjs moteur-du-jeu/pas-a-pas/sequence.json */
const COURS = "moteur-du-jeu";
const VERSION_PARCOURS = "v1";
const PRESENTATION = 'missions';
const ECRAN_LEGER = true;
const HORS_SUIVI = "Entraînement libre : rien n’est transmis au professeur. En classe, ouvre Mes cours avec ton compte scolaire.";

const BLOCS = [
 {
  "partie": "Mission 0 — Le capot ouvert",
  "titre": "J’ouvre le projet de départ",
  "min": 15,
  "veux": "Le projet de départ, avec TON niveau en décor, enregistré à ton nom. Drapeau vert : rien ne bouge encore, c’est normal.",
  "gestes": [
   "Prépare le dossier : <b>Windows + E</b> ▸ <b>Documents</b> ▸ <b>3F</b> ▸ bouton <b>Nouveau</b> ▸ <b>Dossier</b> ▸ tape <b>Logique</b> ▸ touche <b>Enter</b>.",
   "Clic sur <a href=\"https://louviaux.com/campin-public/moteur-du-jeu/moteur-depart.sb3\" download><b>le projet de départ</b></a> : il arrive dans Téléchargements.",
   "Menu Démarrer ▸ <b>TurboWarp</b> ▸ menu <b>Fichier</b> ▸ <b>Importer depuis votre ordinateur</b> ▸ Téléchargements ▸ <b>moteur-depart.sb3</b> ▸ <b>Ouvrir</b>.",
   "Tout en bas à droite, sous <b>Scène</b> : survole le bouton rond ▸ <b>Importer un arrière-plan</b> ▸ Documents ▸ 3F ▸ Labo 08 ▸ <b>niveau.png</b> ▸ <b>Ouvrir</b>.",
   "Clic sur le lutin <b>Héros</b> : lis les blocs. <b>répéter indéfiniment</b> refait « une image du jeu » sans fin, mais « définir une image du jeu » est encore vide.",
   "Menu <b>Fichier</b> ▸ <b>Enregistrer sous...</b> ▸ Documents ▸ 3F ▸ Logique ▸ nom <b>Mon moteur – Prénom Nom</b> ▸ <b>Enregistrer</b>."
  ],
  "coince": [
   "Je n’ai plus mon niveau.png : prends le niveau exemple, il est déjà dans le projet. Tu importeras le tien plus tard.",
   "Mon niveau s’affiche dans un coin : l’image ne fait pas 480 × 360. Refais-la dans Paint, comme au Labo 08.",
   "Le héros ne bouge pas au drapeau vert : c’est normal, le moteur est vide. C’est toi qui vas le construire.",
   "Je ne trouve pas Enregistrer sous... : il est dans le menu Fichier, tout en haut à gauche de TurboWarp."
  ],
  "q": {
   "type": "qcm",
   "q": "Au drapeau vert, combien de fois le bloc « une image du jeu » s’exécute-t-il ?",
   "c": [
    "Sans fin, une fois par image",
    "Une seule fois",
    "Dix fois",
    "Jamais"
   ],
   "p": [
    null,
    "Il est dans « répéter indéfiniment » : il recommence sans s’arrêter.",
    "Le nombre de répétitions n’est écrit nulle part : la boucle ne s’arrête pas.",
    "Il est bien appelé, dans la boucle."
   ]
  },
  "variantes": [
   {
    "q": {
     "type": "qcm",
     "q": "Le bloc « aller à x: −220 y: 150 » est AU-DESSUS de « répéter indéfiniment ». Il s’exécute…",
     "c": [
      "Une seule fois, au drapeau vert",
      "Sans fin, une fois par image",
      "Jamais",
      "Seulement quand le héros tombe"
     ],
     "p": [
      null,
      "Il n’est pas dans la boucle : il passe une fois, avant elle.",
      "Il est bien dans le script du drapeau vert.",
      "Aucune condition ne l’entoure."
     ]
    }
   },
   {
    "q": {
     "type": "qcm",
     "q": "Pourquoi le héros ne bouge-t-il pas encore au drapeau vert ?",
     "c": [
      "« définir une image du jeu » est vide",
      "TurboWarp est mal installé",
      "Le niveau est trop grand",
      "Il faut cliquer deux fois sur le drapeau"
     ],
     "p": [
      null,
      "TurboWarp marche : la boucle tourne, mais elle ne fait rien.",
      "La taille du décor ne fait pas bouger le héros.",
      "Un clic suffit : il n’y a encore aucune mécanique."
     ]
    }
   }
  ]
 },
 {
  "partie": "Mission 1 — Tomber",
  "titre": "La gravité, une variable qui change",
  "min": 20,
  "veux": "Le héros tombe de plus en plus vite et traverse tout. C’est normal : il ne connaît pas encore le sol.",
  "gestes": [
   "Catégorie <b>Variables</b> ▸ <b>Créer une variable</b> ▸ nom <b>vitesse Y</b> ▸ <b>Pour ce sprite uniquement</b> ▸ <b>OK</b>.",
   "Sous « aller à x: −220 y: 150 », ajoute <b>mettre vitesse Y à 0</b> : au départ, le héros ne tombe pas encore.",
   "Dans « définir une image du jeu », pose <b>ajouter −1 à vitesse Y</b> : à chaque image, la chute s’accélère.",
   "Juste dessous, catégorie <b>Mouvement</b> ▸ <b>ajouter … à y</b> ▸ glisse la boule orange <b>vitesse Y</b> dans le trou.",
   "Coche la case à côté de <b>vitesse Y</b> dans la palette : sa valeur s’affiche sur la scène.",
   "<b>Drapeau vert</b> : regarde vitesse Y descendre (−1, −2, −3…) et le héros tomber de plus en plus vite."
  ],
  "coince": [
   "Le héros ne bouge pas : « ajouter … à y » est hors de « définir une image du jeu ». Accroche-le sous « ajouter −1 à vitesse Y ».",
   "Il tombe toujours à la même vitesse : dans « ajouter … à y », il faut la boule vitesse Y, pas le nombre −1.",
   "Je ne trouve pas « mettre … à 0 » : catégorie Variables, puis choisis vitesse Y dans le petit menu du bloc.",
   "Il disparaît en bas : c’est normal, il n’y a pas encore de sol. Le drapeau vert le remet au départ."
  ],
  "q": {
   "type": "qcm",
   "q": "vitesse Y vaut 0. Après 3 images, combien vaut-elle ?",
   "c": [
    "−3",
    "−1",
    "3",
    "−6"
   ],
   "p": [
    null,
    "Elle perd 1 à CHAQUE image, pas seulement à la première.",
    "On ajoute −1 : elle descend, elle ne monte pas.",
    "−6, c’est le chemin parcouru (1 + 2 + 3), pas la vitesse."
   ]
  },
  "variantes": [
   {
    "q": {
     "type": "qcm",
     "q": "vitesse Y vaut 0. Après 5 images, combien vaut-elle ?",
     "c": [
      "−5",
      "−1",
      "5",
      "−15"
     ],
     "p": [
      null,
      "Elle perd 1 à CHAQUE image, pas seulement à la première.",
      "On ajoute −1 : elle descend, elle ne monte pas.",
      "−15, c’est le chemin parcouru (1 + 2 + 3 + 4 + 5), pas la vitesse."
     ]
    }
   },
   {
    "q": {
     "type": "qcm",
     "q": "vitesse Y vaut 0. Après 4 images, combien vaut-elle ?",
     "c": [
      "−4",
      "−1",
      "4",
      "−10"
     ],
     "p": [
      null,
      "Elle perd 1 à CHAQUE image, pas seulement à la première.",
      "On ajoute −1 : elle descend, elle ne monte pas.",
      "−10, c’est le chemin parcouru (1 + 2 + 3 + 4), pas la vitesse."
     ]
    }
   }
  ]
 },
 {
  "partie": "Mission 1 — Tomber",
  "titre": "La vitesse limite",
  "min": 15,
  "veux": "La chute ne dépasse jamais 9 pixels par image : le héros ne pourra plus traverser une plateforme de 10 pixels.",
  "gestes": [
   "Dans « définir une image du jeu », sous « ajouter −1 à vitesse Y », pose <b>si … alors</b> (catégorie Contrôle).",
   "Dans le losange : catégorie <b>Opérateurs</b> ▸ <b>… < …</b> ▸ à gauche la boule <b>vitesse Y</b>, à droite <b>−9</b>.",
   "Dans le « si » : <b>mettre vitesse Y à −9</b>.",
   "<b>Drapeau vert</b> : vitesse Y descend jusqu’à −9, puis ne bouge plus."
  ],
  "coince": [
   "vitesse Y continue jusqu’à −30 : le « si » est sous « ajouter … à y ». Il doit être AVANT, juste sous « ajouter −1 à vitesse Y ».",
   "vitesse Y reste à −9 dès le départ : dans le losange, c’est « plus petit que » (<), pas « plus grand que » (>).",
   "Je tape −9 et TurboWarp garde 9 : le signe moins se tape au clavier, juste avant le 9."
  ],
  "q": {
   "type": "qcm",
   "q": "Pourquoi limiter la chute à 9 pixels par image ?",
   "c": [
    "Sinon, en un saut d’image, il passe à travers une plateforme de 10 pixels",
    "Pour que le jeu soit plus lent",
    "Parce que TurboWarp l’impose",
    "Pour économiser la mémoire"
   ],
   "p": [
    null,
    "Il tomberait aussi vite qu’avant, juste plafonné : ce n’est pas une question de lenteur du jeu.",
    "TurboWarp accepte n’importe quelle vitesse : c’est un choix du moteur.",
    "Une variable prend toujours la même place, quelle que soit sa valeur."
   ]
  },
  "variantes": [
   {
    "q": {
     "type": "qcm",
     "q": "vitesse Y vaut −9. À l’image suivante, après « ajouter −1 » et le « si », elle vaut…",
     "c": [
      "−9",
      "−10",
      "−8",
      "0"
     ],
     "p": [
      null,
      "−10 est plus petit que −9 : le « si » la remet à −9.",
      "On ajoute −1 : elle ne remonte pas.",
      "Rien ne la remet à 0 ici : seul le sol le fera."
     ]
    }
   },
   {
    "q": {
     "type": "qcm",
     "q": "vitesse Y vaut −5. À l’image suivante, après « ajouter −1 » et le « si », elle vaut…",
     "c": [
      "−6",
      "−9",
      "−5",
      "−4"
     ],
     "p": [
      null,
      "−6 n’est pas plus petit que −9 : le « si » ne fait rien.",
      "Elle perd 1 à chaque image.",
      "On ajoute −1 : elle descend."
     ]
    }
   }
  ]
 },
 {
  "partie": "Mission 2 — Se poser",
  "titre": "Je sors du sol",
  "min": 20,
  "veux": "Le héros tombe, touche le noir et s’arrête dessus, sans s’enfoncer.",
  "gestes": [
   "Dans « définir une image du jeu », tout en bas, pose <b>si … alors</b> ▸ losange : catégorie Capteurs ▸ <b>couleur … touchée ?</b>.",
   "Clic sur le rond de couleur du bloc ▸ <b>pipette</b> en bas ▸ clic sur le <b>noir</b> de ton sol, sur la scène.",
   "Dans le « si » : <b>répéter jusqu’à ce que</b> ▸ losange <b>non</b> (Opérateurs) ▸ dedans, <b>couleur noire touchée ?</b> (clic droit ▸ Dupliquer).",
   "Dans la boucle : <b>ajouter 1 à y</b>. Sous la boucle, toujours dans le « si » : <b>mettre vitesse Y à 0</b>.",
   "<b>Drapeau vert</b> : le héros se pose sur ton sol et ne bouge plus."
  ],
  "coince": [
   "Il traverse toujours le sol : la couleur du bloc n’est pas le noir exact. Reprends la pipette et clique bien sur le sol.",
   "Il s’envole tout en haut : il manque le « non ». La boucle doit remonter JUSQU’À ce qu’il ne touche plus le noir.",
   "Il tremble sur le sol : « mettre vitesse Y à 0 » est hors du « si ». Il doit être dedans, sous la boucle.",
   "Le jeu se fige : la boucle « répéter jusqu’à ce que » doit contenir « ajouter 1 à y », sinon il ne sort jamais du sol."
  ],
  "q": {
   "type": "qcm",
   "q": "Dans « répéter jusqu’à ce que non couleur noire touchée », quand la boucle s’arrête-t-elle ?",
   "c": [
    "Quand le héros ne touche plus le noir",
    "Quand le héros touche le noir",
    "Après 10 tours",
    "Jamais"
   ],
   "p": [
    null,
    "C’est l’inverse : tant qu’il touche le noir, il remonte encore.",
    "Aucun nombre de tours n’est écrit : elle s’arrête sur une condition.",
    "Elle s’arrête dès que le héros est sorti du sol."
   ]
  },
  "variantes": [
   {
    "q": {
     "type": "qcm",
     "q": "Le héros est entré de 6 pixels dans le sol. Combien de tours fait « répéter jusqu’à ce que » ?",
     "c": [
      "Environ 6 : il remonte de 1 pixel à chaque tour",
      "1 : il remonte d’un coup",
      "0 : il est déjà sorti",
      "Sans fin"
     ],
     "p": [
      null,
      "Il remonte de 1 pixel par tour, pas de 6 d’un coup.",
      "Il touche encore le noir : la boucle tourne.",
      "Chaque tour le remonte : il finit par sortir."
     ]
    }
   },
   {
    "q": {
     "type": "qcm",
     "q": "Pourquoi met-on vitesse Y à 0 une fois le héros posé ?",
     "c": [
      "Sinon il garde sa vitesse de chute et s’enfonce à l’image suivante",
      "Pour le faire sauter",
      "Pour le remettre au départ",
      "Pour arrêter le jeu"
     ],
     "p": [
      null,
      "Le saut, c’est mettre vitesse Y à 13, pas à 0.",
      "Le retour au départ, c’est « aller à x: y: ».",
      "Le jeu continue : seul le vert l’arrêtera."
     ]
    }
   }
  ]
 },
 {
  "partie": "Mission 3 — Sauter",
  "titre": "Je saute, seulement quand je suis posé",
  "min": 15,
  "veux": "Flèche haut OU barre d’espace : le héros saute. En l’air, il ne peut pas sauter de nouveau.",
  "gestes": [
   "Dans le « si » du sol, sous « mettre vitesse Y à 0 », pose <b>si … alors</b>.",
   "Losange : <b>… ou …</b> (Opérateurs) ▸ à gauche <b>touche flèche haut pressée ?</b> ▸ à droite <b>touche espace pressée ?</b>.",
   "Dans ce « si » : <b>mettre vitesse Y à 13</b>.",
   "<b>Drapeau vert</b> : saute avec la flèche haut, puis avec la barre d’espace. Appuie en l’air : rien ne se passe."
  ],
  "coince": [
   "Mon héros vole quand je laisse la touche enfoncée : le « si » du saut est hors du « si » du sol. Glisse-le dedans.",
   "Il ne saute pas : vérifie la touche choisie dans le petit menu de chaque bloc (flèche haut, espace).",
   "Il saute trop bas : c’est 13, pas 1.3. Il monte d’environ 9 cases."
  ],
  "q": {
   "type": "qcm",
   "q": "Pourquoi le « si » du saut est-il À L’INTÉRIEUR du « si » du sol ?",
   "c": [
    "Pour ne sauter que quand on est posé",
    "Pour sauter plus haut",
    "Pour que le saut dure plus longtemps",
    "Pour pouvoir sauter en l’air"
   ],
   "p": [
    null,
    "La hauteur dépend du 13, pas de la place du bloc.",
    "La durée dépend de la gravité.",
    "C’est justement ce qu’on veut empêcher."
   ]
  },
  "variantes": [
   {
    "q": {
     "type": "qcm",
     "q": "« touche flèche haut pressée ? OU touche espace pressée ? ». Le joueur appuie seulement sur espace. Le losange est…",
     "c": [
      "Vrai",
      "Faux",
      "Ni vrai ni faux",
      "Une erreur"
     ],
     "p": [
      null,
      "Avec OU, une seule touche suffit.",
      "Un losange est toujours vrai ou faux.",
      "Le bloc est correct."
     ]
    }
   },
   {
    "q": {
     "type": "qcm",
     "q": "« touche flèche haut pressée ? OU touche espace pressée ? ». Le joueur n’appuie sur aucune touche. Le losange est…",
     "c": [
      "Faux",
      "Vrai",
      "Vrai une image sur deux",
      "Une erreur"
     ],
     "p": [
      null,
      "Avec OU, il faut au moins une des deux.",
      "Un losange ne change pas sans raison.",
      "Le bloc est correct."
     ]
    }
   }
  ]
 },
 {
  "partie": "Mission 3 — Sauter",
  "titre": "La tête cognée",
  "min": 20,
  "veux": "Sous une plateforme, le héros se cogne la tête et retombe, au lieu de passer à travers.",
  "gestes": [
   "Saute <b>sous une plateforme</b> : le héros passe au-dessus d’elle. C’est un bug : il « sort du sol » vers le haut.",
   "Dans le « si » du sol, pose <b>si … alors … sinon</b> ▸ losange <b>vitesse Y < 0</b> (il descend).",
   "Glisse la boucle, le « mettre à 0 » et le saut dans la partie <b>alors</b> : c’est l’atterrissage.",
   "Dans <b>sinon</b> (il montait) : <b>répéter jusqu’à ce que non couleur noire touchée</b> ▸ <b>ajouter −1 à y</b>, puis <b>mettre vitesse Y à 0</b>.",
   "<b>Drapeau vert</b> : saute sous une plateforme : le héros se cogne et retombe."
  ],
  "coince": [
   "Il ne se pose plus du tout : la boucle de l’atterrissage est restée dans « sinon ». Elle va dans « alors ».",
   "Il traverse toujours la plateforme : dans « sinon », c’est −1 (il redescend), pas 1.",
   "Je ne sais pas où mettre le saut : avec l’atterrissage, dans « alors ». On ne saute pas en se cognant la tête."
  ],
  "q": {
   "type": "qcm",
   "q": "Le héros touche le noir et vitesse Y vaut 8. Quelle partie s’exécute ?",
   "c": [
    "sinon : il montait, il redescend",
    "alors : il atterrit",
    "les deux",
    "aucune"
   ],
   "p": [
    null,
    "8 n’est pas plus petit que 0 : ce n’est pas l’atterrissage.",
    "Un « si … sinon » n’exécute jamais les deux.",
    "Il touche le noir : le « si » du sol est vrai."
   ]
  },
  "variantes": [
   {
    "q": {
     "type": "qcm",
     "q": "Le héros touche le noir et vitesse Y vaut −7. Quelle partie s’exécute ?",
     "c": [
      "alors : il atterrit",
      "sinon : il redescend",
      "les deux",
      "aucune"
     ],
     "p": [
      null,
      "−7 est plus petit que 0 : il descendait.",
      "Un « si … sinon » n’exécute jamais les deux.",
      "Il touche le noir : le « si » du sol est vrai."
     ]
    }
   },
   {
    "q": {
     "type": "qcm",
     "q": "Le héros touche le noir et vitesse Y vaut 3. Quelle partie s’exécute ?",
     "c": [
      "sinon : il montait, il redescend",
      "alors : il atterrit",
      "les deux",
      "aucune"
     ],
     "p": [
      null,
      "3 n’est pas plus petit que 0 : ce n’est pas l’atterrissage.",
      "Un « si … sinon » n’exécute jamais les deux.",
      "Il touche le noir : le « si » du sol est vrai."
     ]
    }
   }
  ]
 },
 {
  "partie": "Le tournoi des moteurs",
  "titre": "Je joue avec le moteur de mon voisin",
  "min": 15,
  "veux": "Ton voisin de table joue ton niveau avec TON moteur, et toi le sien : chacun repère un bug à réparer.",
  "gestes": [
   "Enregistre : menu <b>Fichier</b> ▸ <b>Enregistrer sous...</b> ▸ même nom ▸ <b>Remplacer</b>.",
   "Change de <b>chaise</b> avec ton voisin de table, sans toucher à son code.",
   "Joue <b>cinq minutes</b> : tomber, se poser, sauter, sauter sous une plateforme.",
   "Note le <b>bug</b> le plus gênant ci-dessous, puis reprends ta place et dis-le à ton voisin."
  ],
  "coince": [
   "Je ne vois aucun bug : essaie de sauter en l’air, de sauter sous une plateforme, de tomber de très haut.",
   "Mon voisin est absent : joue le moteur du voisin suivant dans ta rangée.",
   "Son moteur ne bouge pas : c’est un bug à noter. Dis-lui quelle mission ne marche pas."
  ],
  "q": {
   "type": "enquete",
   "q": "Le moteur que tu as joué : ce qui marche, et un bug précis.",
   "champs": [
    {
     "cle": "MARCHE",
     "nom": "Ce qui marche bien",
     "max": 150,
     "exemple": "Il se pose bien sur le sol et saute seulement posé."
    },
    {
     "cle": "BUG",
     "nom": "Un bug : ce que tu fais, ce qui se passe",
     "max": 200,
     "exemple": "Quand je saute sous la plateforme, il passe à travers."
    }
   ]
  }
 },
 {
  "partie": "Mission 4 — Marcher",
  "titre": "Gauche, droite, et on s’arrête",
  "min": 20,
  "veux": "Les flèches font marcher le héros ; quand on les lâche, il s’arrête net.",
  "gestes": [
   "Crée la variable <b>vitesse X</b> ▸ <b>Pour ce sprite uniquement</b> ; sous le drapeau vert, <b>mettre vitesse X à 0</b>.",
   "Dans « définir une image du jeu », tout en bas : <b>si touche flèche droite pressée ? alors</b> ▸ <b>mettre vitesse X à 4</b>.",
   "Dessous : <b>si touche flèche gauche pressée ? alors</b> ▸ <b>mettre vitesse X à −4</b>.",
   "Dessous : <b>si</b> ▸ losange <b>… et …</b> ▸ à gauche <b>non flèche droite pressée</b>, à droite <b>non flèche gauche pressée</b> ▸ <b>mettre vitesse X à 0</b>.",
   "Dessous, hors des « si » : <b>ajouter vitesse X à x</b> (catégorie Mouvement).",
   "<b>Drapeau vert</b> : marche, lâche, marche de l’autre côté."
  ],
  "coince": [
   "Il glisse sans s’arrêter : le troisième « si » manque, ou il contient « ou » au lieu de « et ».",
   "Il ne s’arrête jamais à gauche : dans le troisième « si », les deux « non » doivent être là, un pour chaque flèche.",
   "Il ne bouge pas : « ajouter vitesse X à x » est dans un « si ». Il doit être dessous, seul.",
   "Il traverse les murs : c’est normal, c’est la mission suivante."
  ],
  "q": {
   "type": "qcm",
   "q": "« non flèche droite pressée ET non flèche gauche pressée ». Le joueur appuie sur la flèche droite. Le losange est…",
   "c": [
    "Faux",
    "Vrai",
    "Vrai une image sur deux",
    "Une erreur"
   ],
   "p": [
    null,
    "Avec ET, il faut que les deux soient vraies ; « non flèche droite » est faux.",
    "Un losange ne change pas sans raison.",
    "Le bloc est correct."
   ]
  },
  "variantes": [
   {
    "q": {
     "type": "qcm",
     "q": "« non flèche droite pressée ET non flèche gauche pressée ». Le joueur n’appuie sur rien. Le losange est…",
     "c": [
      "Vrai",
      "Faux",
      "Vrai une image sur deux",
      "Une erreur"
     ],
     "p": [
      null,
      "Aucune flèche n’est pressée : les deux « non » sont vrais, donc le ET aussi.",
      "Un losange ne change pas sans raison.",
      "Le bloc est correct."
     ]
    }
   },
   {
    "q": {
     "type": "qcm",
     "q": "« non flèche droite pressée ET non flèche gauche pressée ». Le joueur appuie sur la flèche gauche. Le losange est…",
     "c": [
      "Faux",
      "Vrai",
      "Vrai une image sur deux",
      "Une erreur"
     ],
     "p": [
      null,
      "Avec ET, il faut que les deux soient vraies ; « non flèche gauche » est faux.",
      "Un losange ne change pas sans raison.",
      "Le bloc est correct."
     ]
    }
   }
  ]
 },
 {
  "partie": "Mission 5 — Les murs",
  "titre": "Je ne traverse plus les murs",
  "min": 20,
  "veux": "Contre un bord de plateforme, le héros s’arrête au lieu d’entrer dans le noir.",
  "gestes": [
   "Marche contre le <b>bord</b> d’une plateforme : le héros entre dedans, puis jaillit au-dessus. C’est le bug du mur.",
   "Dans « définir une image du jeu », sous « ajouter vitesse X à x » : <b>si couleur noire touchée ? alors</b>.",
   "Dedans : <b>répéter jusqu’à ce que non couleur noire touchée</b>.",
   "Dans la boucle : <b>si vitesse X > 0 alors</b> <b>ajouter −1 à x</b> <b>sinon</b> <b>ajouter 1 à x</b>.",
   "<b>Drapeau vert</b> : fonce dans un bord de plateforme, à droite puis à gauche."
  ],
  "coince": [
   "Il est repoussé du mauvais côté : dans « alors », c’est −1 (il allait à droite, il recule à gauche).",
   "Il ne peut plus marcher sur le sol : ce « si » doit être APRÈS « ajouter vitesse X à x », pas avant.",
   "Le jeu se fige contre un mur : la boucle doit contenir le « si … sinon », sinon il ne sort jamais du noir."
  ],
  "q": {
   "type": "qcm",
   "q": "Le héros allait vers la droite (vitesse X vaut 4) et touche un mur. Dans la boucle, il…",
   "c": [
    "recule de 1 pixel vers la gauche, jusqu’à sortir du mur",
    "avance de 1 pixel vers la droite",
    "saute",
    "retourne au départ"
   ],
   "p": [
    null,
    "Il avancerait encore dans le mur.",
    "Le saut est dans le « si » du sol, pas ici.",
    "Seule la lave ramène au départ."
   ]
  },
  "variantes": [
   {
    "q": {
     "type": "qcm",
     "q": "Le héros allait vers la gauche (vitesse X vaut −4) et touche un mur. Dans la boucle, il…",
     "c": [
      "recule de 1 pixel vers la droite, jusqu’à sortir du mur",
      "recule de 1 pixel vers la gauche",
      "saute",
      "retourne au départ"
     ],
     "p": [
      null,
      "−4 n’est pas plus grand que 0 : c’est « sinon », +1.",
      "Le saut est dans le « si » du sol, pas ici.",
      "Seule la lave ramène au départ."
     ]
    }
   },
   {
    "q": {
     "type": "qcm",
     "q": "Dans « si vitesse X > 0 alors … sinon … », vitesse X vaut 4. Quelle partie s’exécute ?",
     "c": [
      "alors",
      "sinon",
      "les deux",
      "aucune"
     ],
     "p": [
      null,
      "4 est plus grand que 0 : c’est « alors ».",
      "Un « si … sinon » n’exécute jamais les deux.",
      "Avec « sinon », une des deux parties s’exécute toujours."
     ]
    }
   }
  ]
 },
 {
  "partie": "Mission 6 — Gagner, perdre",
  "titre": "La lave, le vide et l’arrivée",
  "min": 20,
  "veux": "La lave ou une chute dans le vide ramènent au départ ; le vert affiche « Gagné ! » et arrête le jeu.",
  "gestes": [
   "Dans « définir une image du jeu », tout en bas : <b>si … alors</b> ▸ losange <b>… ou …</b>.",
   "À gauche du « ou » : <b>couleur rouge touchée ?</b> (pipette sur ta lave) ; à droite : <b>position y < −165</b>.",
   "Dedans : <b>aller à x: −220 y: 150</b> puis <b>mettre vitesse Y à 0</b>.",
   "Dessous : <b>si couleur verte touchée ? alors</b> ▸ <b>dire Gagné ! pendant 2 secondes</b> ▸ <b>stop tout</b>.",
   "<b>Joue</b> ton niveau jusqu’au bout : tombe dans la lave, tombe dans un trou, puis gagne.",
   "Menu <b>Fichier</b> ▸ <b>Enregistrer sous...</b> ▸ même nom ▸ <b>Remplacer</b>."
  ],
  "coince": [
   "Il ne revient pas quand il tombe dans un trou : c’est « plus petit que » −165, et « position y » vient de la catégorie Mouvement.",
   "La lave ne fait rien : la couleur du bloc n’est pas le rouge exact. Reprends la pipette sur ta lave.",
   "Il revient au départ mais continue de tomber vite : il manque « mettre vitesse Y à 0 » après « aller à ».",
   "« Gagné ! » ne s’affiche pas : le héros doit toucher le vert ; vérifie la couleur du bloc avec la pipette."
  ],
  "q": {
   "type": "qcm",
   "q": "« couleur rouge touchée ? OU position y < −165 ». Le héros est dans un trou, à y = −170, loin de la lave. Le losange est…",
   "c": [
    "Vrai",
    "Faux",
    "Vrai seulement s’il touche aussi le rouge",
    "Une erreur"
   ],
   "p": [
    null,
    "−170 est plus petit que −165 : la partie droite est vraie, et avec OU cela suffit.",
    "Avec OU, une seule partie vraie suffit.",
    "Le bloc est correct."
   ]
  },
  "variantes": [
   {
    "q": {
     "type": "qcm",
     "q": "« couleur rouge touchée ? OU position y < −165 ». Le héros marche sur le sol, à y = −130, loin de la lave. Le losange est…",
     "c": [
      "Faux",
      "Vrai",
      "Vrai une image sur deux",
      "Une erreur"
     ],
     "p": [
      null,
      "Ni rouge, ni plus bas que −165 : les deux parties sont fausses.",
      "Un losange ne change pas sans raison.",
      "Le bloc est correct."
     ]
    }
   },
   {
    "q": {
     "type": "qcm",
     "q": "« couleur rouge touchée ? OU position y < −165 ». Le héros touche la lave, à y = −150. Le losange est…",
     "c": [
      "Vrai",
      "Faux",
      "Vrai seulement s’il est aussi plus bas que −165",
      "Une erreur"
     ],
     "p": [
      null,
      "Il touche le rouge : la partie gauche est vraie, et avec OU cela suffit.",
      "Avec OU, une seule partie vraie suffit.",
      "Le bloc est correct."
     ]
    }
   }
  ]
 },
 {
  "partie": "Mission 6 — Gagner, perdre",
  "titre": "Je rends mon moteur",
  "min": 10,
  "veux": "Ton fichier « Mon moteur » est rendu dans Classroom.",
  "gestes": [
   "Classroom ▸ le devoir <b>05 — Mon moteur</b> ▸ <b>Vos devoirs</b> ▸ <b>Ajouter ou créer</b> ▸ <b>Fichier</b>.",
   "<b>Parcourir</b> ▸ Documents ▸ 3F ▸ Logique ▸ ton fichier <b>.sb3</b> ▸ <b>Importer</b>.",
   "<b>Rendre le devoir</b> ▸ <b>Rendre le devoir</b> : le devoir passe à « Remis »."
  ],
  "coince": [
   "Je ne trouve pas mon fichier : TurboWarp ▸ Fichier ▸ Enregistrer sous... montre le dossier où il est.",
   "Le devoir n’existe pas encore : le professeur le publie à la fin de la mission 6. Rejoue ton niveau en attendant.",
   "J’ai rendu un mauvais fichier : Annuler l’envoi, retire-le avec la croix, joins le bon, puis Rendre le devoir."
  ],
  "q": {
   "type": "qcm",
   "q": "À chaque image, dans quel ordre ton moteur travaille-t-il ?",
   "c": [
    "Tomber, se poser ou sauter, marcher, sortir du mur, lave et arrivée",
    "Marcher, puis tomber, puis rien d’autre",
    "Lave et arrivée d’abord, puis le reste une seule fois",
    "Tout en même temps, dans le désordre"
   ],
   "p": [
    null,
    "Le moteur tombe d’abord, puis vérifie le sol : c’est l’ordre des missions.",
    "Les blocs de « une image du jeu » s’exécutent tous, à chaque image.",
    "Un programme exécute ses blocs l’un après l’autre, de haut en bas."
   ]
  },
  "variantes": [
   {
    "q": {
     "type": "qcm",
     "q": "Ton fichier TurboWarp a l’extension…",
     "c": [
      ".sb3",
      ".png",
      ".py",
      ".docx"
     ],
     "p": [
      null,
      ".png, c’est l’image de ton niveau.",
      ".py, c’est un programme Python.",
      ".docx, c’est un document Word."
     ]
    }
   },
   {
    "q": {
     "type": "qcm",
     "q": "Quel bloc fait recommencer « une image du jeu » sans fin ?",
     "c": [
      "répéter indéfiniment",
      "répéter jusqu’à ce que",
      "si … alors",
      "quand le drapeau vert est cliqué"
     ],
     "p": [
      null,
      "« répéter jusqu’à ce que » s’arrête sur une condition.",
      "« si … alors » ne répète rien.",
      "Le drapeau lance le script une fois ; c’est la boucle qui répète."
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
   "n": "1. Sais-tu faire tomber et poser le héros avec une variable ?",
   "inc": false,
   "regarde": "Critère : Reconnaître et manipuler des variables, des constantes et des types d’affectation.",
   "A": "Je construis seul la gravité et le sol, et j’explique à un camarade pourquoi vitesse Y change.",
   "B": "Je construis seul la gravité et le sol.",
   "C": "Je les construis en suivant la page, sans savoir les refaire seul.",
   "D": "Mon héros traverse encore le sol."
  },
  {
   "n": "2. Sais-tu écrire une condition, avec et, ou, non ?",
   "inc": false,
   "regarde": "Critère : Effectuer des opérations logiques de base (not, and, or).",
   "A": "Je choisis seul entre et, ou, non pour une règle de jeu nouvelle.",
   "B": "Je comprends les conditions du moteur et je dis quand elles sont vraies.",
   "C": "Je les recopie, mais je ne saurais pas dire quand elles sont vraies.",
   "D": "Je confonds encore et et ou."
  },
  {
   "n": "3. Sais-tu traduire une mécanique en blocs ?",
   "inc": false,
   "regarde": "Critère : Traduire un algorithme dans un langage informatique structuré.",
   "A": "Je pourrais ajouter seul une mécanique nouvelle (un trampoline, une clé).",
   "B": "Mon moteur marche : il tombe, se pose, saute, marche, s’arrête aux murs, gagne et perd.",
   "C": "Une ou deux missions ne marchent pas encore.",
   "D": "Mon moteur ne marche pas encore."
  }
 ]
};

const FIN = {
 "titre": "Ton moteur tourne",
 "bulle": "Gagné !",
 "texte": "Tu as construit toi-même le moteur de ton jeu : une variable pour la chute, des conditions pour le sol, le saut, les murs, la lave et l’arrivée.",
 "citation": {
  "texte": "La simplicité est une condition de la fiabilité.",
  "auteur": "Edsger W. Dijkstra",
  "source": "EWD 498, « How do we tell truths that might hurt? » (1975)",
  "lien": "Chaque mission ajoute une seule petite règle : c’est pour cela que ton moteur est fiable, et qu’un bug se trouve vite."
 },
 "plus": "Fini avant les autres ? Ajoute une case bleue qui fait rebondir très haut, seulement quand on tombe dessus.",
 "revision": {
  "titre": "LogProg 05 — Le moteur du jeu — je révise ↗",
  "texte": "L’essentiel en 6 lignes, un quiz et 5 cartes, les mots croisés.",
  "url": "https://root75.github.io/campin-public/revisions/je-revise/?cours=moteur-du-jeu"
 },
 "lien": "<a href=\"https://root75.github.io/campin-public/revisions/je-revise/?cours=moteur-du-jeu\" target=\"_blank\" rel=\"noopener\">la page « je révise » du cours</a>"
};

if(typeof module!=='undefined') module.exports = { BLOCS, FIN, GRILLE, COURS };
