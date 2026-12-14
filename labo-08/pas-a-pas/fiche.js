/* Labo 08 — Construis ton niveau — FICHE GÉNÉRÉ par outils/nouveau-cours.cjs depuis sequence.json (même dossier).
   Ne rien modifier ici : changer sequence.json, puis relancer
   node outils/nouveau-cours.cjs labo-08/pas-a-pas/sequence.json */
const COURS = "labo-08";
const VERSION_PARCOURS = "v1";
const PRESENTATION = 'missions';
const ECRAN_LEGER = true;
const HORS_SUIVI = "Entraînement libre : rien n’est transmis au professeur. En classe, ouvre Mes cours avec ton compte scolaire.";

const BLOCS = [
 {
  "partie": "Mission 1 — La carte du niveau",
  "titre": "Je crée une grille de 48 colonnes",
  "min": 10,
  "veux": "<b>Ce que tu obtiendras à la fin de ce labo</b> : ton niveau, dessiné en couleurs dans le tableur, devient le décor d’un jeu où ton héros court, saute et doit atteindre le vert.<br><img src=\"https://louviaux.com/campin-public/labo-08/pas-a-pas/captures/resultat-attendu.png\" alt=\"À gauche, la carte en couleurs dans Sheets ; à droite, le même niveau dans TurboWarp, avec le héros\" style=\"max-width:100%;border:1px solid #ccc;border-radius:6px;margin:.4em 0\"><br>Pour commencer : une feuille de calcul à ton nom, qui va de la colonne A à la colonne AV.",
  "gestes": [
   {
    "geste": "Grille <b>⋮⋮⋮</b> en haut à droite de Google ▸ <b>Sheets</b> ▸ <b>Feuille de calcul vierge</b>.",
    "sous": "<img src=\"https://louviaux.com/campin-public/labo-08/pas-a-pas/captures/sheets-vierge.png\" alt=\"Feuille de calcul vierge, en haut de la page de Sheets\" style=\"max-width:100%;border:1px solid #ccc;border-radius:6px\">"
   },
   "Clic sur <b>Feuille de calcul sans titre</b>, en haut à gauche ▸ tape <b>AAAAMMJJ Mon niveau – Prénom Nom</b> (la date du jour, ton prénom, ton nom) ▸ touche <b>Enter</b>.",
   "Clic sur la lettre <b>A</b>, garde le bouton enfoncé et glisse jusqu’à la lettre <b>V</b> : 22 colonnes sont en bleu.",
   {
    "geste": "Clic droit sur une des lettres en bleu ▸ <b>Insérer 22 colonnes à droite</b>.",
    "sous": "<img src=\"https://louviaux.com/campin-public/labo-08/pas-a-pas/captures/sheets-inserer-colonnes.png\" alt=\"Le menu du clic droit : Insérer 22 colonnes à droite\" style=\"max-width:100%;border:1px solid #ccc;border-radius:6px\">"
   },
   "Fais défiler vers la droite : la dernière colonne s’appelle <b>AV</b>."
  ],
  "coince": [
   "Je ne trouve pas Sheets dans la grille ⋮⋮⋮ : fais défiler la liste des applications vers le bas.",
   "Un panneau Tableaux s’ouvre à droite : ferme-le avec la croix ✕, il ne sert pas ici.",
   "Pas de clic droit possible ? Autre chemin : menu Insertion ▸ Colonnes ▸ Insérer 22 colonnes à droite.",
   "Mon tableur s’arrête à Z : l’insertion n’a pas marché. Recommence le clic droit sur les lettres sélectionnées.",
   "Ma dernière colonne n’est pas AV : compte les colonnes que tu as ajoutées. Il en faut 48 en tout : 26 au départ + 22.",
   "Je n’arrive pas à renommer : le nom est tout en haut à gauche, à côté de l’icône verte de Sheets."
  ],
  "q": {
   "type": "enquete",
   "q": "Recopie ce que tu lis dans ta feuille.",
   "champs": [
    {
     "cle": "NOM",
     "nom": "Le nom de ta feuille de calcul, comme il est écrit en haut à gauche",
     "max": 80
    },
    {
     "cle": "DERNIERE",
     "minimum": 1,
     "nom": "La lettre (ou les lettres) de ta dernière colonne",
     "max": 4
    }
   ]
  }
 },
 {
  "partie": "Mission 1 — La carte du niveau",
  "titre": "Je fais des cases de 10 pixels",
  "min": 10,
  "veux": "48 colonnes et 36 lignes, chacune de 10 pixels : des petits carrés.",
  "gestes": [
   "Clic sur la lettre <b>A</b>, puis <b>Shift</b> + clic sur la lettre <b>AV</b> : les 48 colonnes sont en bleu.",
   {
    "geste": "Clic droit sur une lettre en bleu ▸ <b>Redimensionner les colonnes A à AV</b> ▸ tape <b>10</b> ▸ <b>OK</b>.",
    "sous": "<img src=\"https://louviaux.com/campin-public/labo-08/pas-a-pas/captures/sheets-redimensionner.png\" alt=\"La fenêtre Redimensionner les colonnes, avec 10 et OK\" style=\"max-width:100%;border:1px solid #ccc;border-radius:6px\">"
   },
   "Clic sur le numéro de ligne <b>1</b>, puis <b>Shift</b> + clic sur le numéro <b>36</b>.",
   "Clic droit sur un numéro en bleu ▸ <b>Redimensionner les lignes 1 à 36</b> ▸ coche <b>Spécifier la hauteur de ligne</b> ▸ tape <b>10</b> ▸ <b>OK</b>.",
   {
    "geste": "Regarde ta grille : des <b>petits carrés</b>, de A1 à AV36.",
    "sous": "<img src=\"https://louviaux.com/campin-public/labo-08/pas-a-pas/captures/sheets-cases-etroites.png\" alt=\"Des colonnes étroites, de 10 pixels\" style=\"max-width:100%;border:1px solid #ccc;border-radius:6px\">"
   }
  ],
  "coince": [
   "Mes cases ne sont pas carrées : une des deux tailles n’est pas à 10. Refais le redimensionnement des colonnes ou des lignes.",
   "Je ne vois pas « Redimensionner » : le clic droit doit se faire sur une lettre ou un numéro, pas dans une case.",
   "Mes cases sont minuscules, je n’arrive plus à cliquer dedans : agrandis l’affichage avec Ctrl + molette de la souris vers le haut. La taille des cases, elle, ne change pas."
  ],
  "q": {
   "type": "saisie",
   "q": "Ta grille a 48 cases de 10 pixels en largeur. Combien de pixels de large fait-elle ? (un nombre)",
   "regle": {
    "egal": [
     "480",
     "480 px",
     "480 pixels"
    ]
   },
   "faux": "48 cases de 10 pixels : 48 × 10.",
   "juste": "480 pixels : la largeur exacte de la scène du jeu."
  },
  "variantes": [
   {
    "q": {
     "type": "saisie",
     "q": "Ta grille a 36 cases de 10 pixels en hauteur. Combien de pixels de haut fait-elle ? (un nombre)",
     "regle": {
      "egal": [
       "360",
       "360 px",
       "360 pixels"
      ]
     },
     "faux": "36 cases de 10 pixels : 36 × 10.",
     "juste": "360 pixels : la hauteur exacte de la scène du jeu."
    }
   },
   {
    "q": {
     "type": "saisie",
     "q": "Une plateforme fait 12 cases de 10 pixels. Combien de pixels de long fait-elle ? (un nombre)",
     "regle": {
      "egal": [
       "120",
       "120 px",
       "120 pixels"
      ]
     },
     "faux": "12 cases de 10 pixels : 12 × 10.",
     "juste": "120 pixels : 12 cases de 10 pixels."
    }
   }
  ]
 },
 {
  "partie": "Mission 1 — La carte du niveau",
  "titre": "Je cache les chiffres et le quadrillage",
  "min": 5,
  "veux": "Une grille toute blanche : seules les couleurs se verront dans le jeu.",
  "gestes": [
   "Sélectionne toute la feuille : <b>Ctrl + A</b>.",
   "Barre d’outils ▸ icône <b>A</b> souligné (Couleur du texte) ▸ <b>blanc</b>.",
   "Menu <b>Affichage</b> ▸ <b>Afficher</b> ▸ clic sur <b>Quadrillage</b> pour le décocher."
  ],
  "coince": [
   "Je ne trouve pas la couleur du texte : c’est le A souligné d’un trait de couleur, à droite des boutons B, I et S.",
   "Le quadrillage est toujours là : c’est une coche, un clic l’enlève, un second clic la remet.",
   "Je ne vois plus mes cases : c’est normal, la grille est blanche. Les couleurs arrivent à l’étape suivante."
  ],
  "q": {
   "type": "qcm",
   "q": "Pourquoi écrit-on les chiffres en blanc ?",
   "c": [
    "Un chiffre noir serait pris pour du sol par le jeu.",
    "Pour économiser l’encre.",
    "Pour que le fichier soit plus léger.",
    "Parce que Sheets l’exige."
   ],
   "p": [
    null,
    "On n’imprime rien : la carte devient une image.",
    "La couleur du texte ne change presque pas le poids du fichier.",
    "Sheets écrit en noir par défaut : c’est toi qui changes."
   ]
  },
  "variantes": [
   {
    "q": {
     "type": "qcm",
     "q": "Pourquoi cache-t-on le quadrillage ?",
     "c": [
      "Pour que l’image du niveau n’ait que les couleurs du jeu.",
      "Pour que les cases soient plus grandes.",
      "Pour imprimer plus vite.",
      "Pour bloquer les cases."
     ],
     "p": [
      null,
      "La taille des cases ne change pas.",
      "On n’imprime pas la carte.",
      "Le quadrillage ne bloque rien : il se dessine seulement à l’écran."
     ]
    }
   },
   {
    "q": {
     "type": "qcm",
     "q": "Le jeu reconnaît le sol à quoi ?",
     "c": [
      "À sa couleur noire.",
      "Au chiffre 1 écrit dans la case.",
      "À la taille de la case.",
      "Au nom de la feuille."
     ],
     "p": [
      null,
      "Le jeu ne lit pas le tableur : il voit une image, donc seulement des couleurs.",
      "Toutes les cases ont la même taille.",
      "Le jeu ne connaît pas le nom de ta feuille."
     ]
    }
   }
  ]
 },
 {
  "partie": "Mission 1 — La carte du niveau",
  "titre": "Les couleurs se mettent toutes seules",
  "min": 15,
  "veux": "Trois règles : 1 devient noir, 2 devient vert, 3 devient rouge.",
  "gestes": [
   {
    "geste": "Clic sur la case <b>A1</b>, puis <b>Shift</b> + clic sur la case <b>AV36</b>.",
    "sous": "<p style=\"margin:.3em 0\">Toute l’étape en une minute, en boucle :</p><img src=\"https://louviaux.com/campin-public/labo-08/pas-a-pas/captures/sheets-regles-couleurs.webp\" alt=\"Animation : les trois règles de couleur, de Format ▸ Mise en forme conditionnelle jusqu’aux cases noire, verte et rouge\" loading=\"lazy\" style=\"max-width:100%;border:1px solid #ccc;border-radius:6px\">"
   },
   {
    "geste": "Menu <b>Format</b> ▸ <b>Mise en forme conditionnelle</b> : le panneau « Règles de mise en forme conditionnelle » s’ouvre à droite. Sous « Appliquer à la plage », tu lis <b>A1:AV36</b>.",
    "sous": "<img src=\"https://louviaux.com/campin-public/labo-08/pas-a-pas/captures/sheets-menu-format.png\" alt=\"Le menu Format ▸ Mise en forme conditionnelle\" style=\"max-width:100%;border:1px solid #ccc;border-radius:6px\">"
   },
   {
    "geste": "Règle 1 : sous « Mettre en forme les cellules si… », clic sur la liste ▸ <b>Est égal(e) à</b> ▸ tape <b>1</b> dans la case en dessous.",
    "sous": "<img src=\"https://louviaux.com/campin-public/labo-08/pas-a-pas/captures/sheets-regle-egal.png\" alt=\"La liste des conditions : Est égal(e) à\" style=\"max-width:100%;border:1px solid #ccc;border-radius:6px\">"
   },
   {
    "geste": "Sous « Style de mise en forme » : pot de peinture <b>🪣▾</b> (couleur de remplissage) ▸ le <b>noir</b>, tout en haut à gauche ▸ <b>OK</b>.",
    "sous": "<img src=\"https://louviaux.com/campin-public/labo-08/pas-a-pas/captures/sheets-palette.png\" alt=\"La palette : noir en haut à gauche, rouge et vert dans la deuxième rangée\" style=\"max-width:100%;border:1px solid #ccc;border-radius:6px\">"
   },
   "<b>+ Ajouter une règle</b> ▸ <b>Est égal(e) à</b> ▸ <b>2</b> ▸ pot de peinture ▸ le <b>vert vif</b>, 5e de la deuxième rangée ▸ <b>OK</b>.",
   "<b>+ Ajouter une règle</b> ▸ <b>Est égal(e) à</b> ▸ <b>3</b> ▸ pot de peinture ▸ le <b>rouge vif</b>, 2e de la deuxième rangée (le 1er est un rouge foncé) ▸ <b>OK</b>. Essaie : tape <b>1</b>, <b>2</b>, <b>3</b> dans trois cases, puis touche <b>Delete</b>."
  ],
  "coince": [
   "La case reste blanche : la règle doit s’appliquer à A1:AV36. Sous « Appliquer à la plage », clic sur l’icône ⊞ ▸ efface ▸ tape A1:AV36 ▸ OK.",
   "Ma case devient vert pâle : c’est le style « Par défaut » de Sheets. Clic sur la règle dans le panneau ▸ pot de peinture ▸ la bonne couleur ▸ OK.",
   "Le jeu ne verra pas mes couleurs si ce sont des nuances : prends le noir de la première rangée, le vert et le rouge de la deuxième rangée. Pas ceux de la rangée STANDARD, en bas : ce sont des nuances.",
   "Je ne retrouve plus le panneau : menu Format ▸ Mise en forme conditionnelle le rouvre, avec tes règles."
  ],
  "q": {
   "type": "qcm",
   "q": "Tu tapes 3 dans une case de ta grille. Elle devient…",
   "c": [
    "rouge : de la lave.",
    "noire : du sol.",
    "verte : l’arrivée.",
    "blanche : du ciel."
   ],
   "p": [
    null,
    "Noir, c’est la règle du 1.",
    "Vert, c’est la règle du 2.",
    "Elle reste blanche seulement si aucune règle ne s’applique."
   ]
  },
  "variantes": [
   {
    "q": {
     "type": "qcm",
     "q": "Tu tapes 1 dans une case de ta grille. Elle devient…",
     "c": [
      "noire : du sol.",
      "rouge : de la lave.",
      "verte : l’arrivée.",
      "blanche : du ciel."
     ],
     "p": [
      null,
      "Rouge, c’est la règle du 3.",
      "Vert, c’est la règle du 2.",
      "Elle reste blanche seulement si aucune règle ne s’applique."
     ]
    }
   },
   {
    "q": {
     "type": "qcm",
     "q": "Tu tapes 2 dans une case de ta grille. Elle devient…",
     "c": [
      "verte : l’arrivée.",
      "noire : du sol.",
      "rouge : de la lave.",
      "blanche : du ciel."
     ],
     "p": [
      null,
      "Noir, c’est la règle du 1.",
      "Rouge, c’est la règle du 3.",
      "Elle reste blanche seulement si aucune règle ne s’applique."
     ]
    }
   }
  ]
 },
 {
  "partie": "Mission 1 — La carte du niveau",
  "titre": "Je dessine mon niveau",
  "min": 25,
  "veux": "Un niveau qu’on peut gagner : un sol, des trous, des plateformes, de la lave et une arrivée.",
  "gestes": [
   "Laisse <b>vide</b> le coin du départ, de A1 à D5 : le héros y apparaît, puis il tombe. Mets du <b>sol</b> plus bas, sous ce coin.",
   "Pour un sol d’un coup : tape <b>1</b> dans une case ▸ <b>Ctrl + C</b> ▸ sélectionne toute une rangée de cases ▸ <b>Ctrl + V</b>.",
   "Laisse des <b>trous</b> et pose des <b>plateformes</b> : le héros saute au plus 6 cases de haut et 8 cases de long.",
   "Ajoute au moins une case de <b>lave</b> (3) sur le chemin.",
   "Place l’<b>arrivée</b> (2) : 2 cases de large, 3 de haut, posée sur du sol, loin du départ.",
   "Une erreur ? Sélectionne les cases ▸ touche <b>Delete</b>."
  ],
  "coince": [
   "Mon héros devra sauter trop haut : compte les cases entre le sol et la plateforme. Six au plus.",
   "Coller remplit une seule case : sélectionne d’abord toute la rangée, puis Ctrl + V.",
   "Je ne vois pas mes chiffres : c’est normal, ils sont blancs. Clique sur une case : son contenu s’affiche dans la barre de formule, en haut.",
   "Je dessine sous la ligne 36 ou après AV : tout ce qui sort de la grille ne sera pas dans le jeu."
  ],
  "q": {
   "type": "enquete",
   "q": "Décris ton niveau en lisant ta grille.",
   "champs": [
    {
     "cle": "TROUS",
     "minimum": 1,
     "nom": "Le nombre de trous dans ton sol",
     "max": 10
    },
    {
     "cle": "ARRIVEE",
     "minimum": 2,
     "nom": "La case en haut à droite de ton arrivée (exemple : AT18)",
     "max": 6,
     "exemple": "AT18"
    },
    {
     "cle": "DIFFICILE",
     "nom": "Le passage le plus difficile, en une phrase",
     "max": 160
    }
   ]
  }
 },
 {
  "partie": "Mission 1 — La carte du niveau",
  "titre": "Je présente ma carte en une page",
  "min": 15,
  "veux": "Une page Docs : la capture de ta carte et trois phrases, jointe au devoir sans le rendre.",
  "gestes": [
   "Grille <b>⋮⋮⋮</b> ▸ <b>Docs</b> ▸ <b>Vierge</b> ▸ nomme-le <b>AAAAMMJJ Mon niveau, rapport – Prénom Nom</b>.",
   "Reviens sur l’onglet de ta carte, dans Sheets ▸ <b>Windows + Shift + S</b> ▸ <b>Rectangle</b> ▸ entoure ta grille, de A1 à AV36, sans les lettres ni les numéros.",
   "Reviens sur l’onglet de ton rapport ▸ clic dans la page ▸ <b>Ctrl + V</b> : la capture de ta carte arrive dans la page.",
   "Sous l’image, écris <b>trois phrases</b> : « Ma carte mesure … cases sur …, soit … × … pixels. » « Le passage le plus difficile est … » « Pour gagner, il faut … » Les pixels se <b>calculent</b>, sans Paint : une case fait 10 pixels de côté (étape 2), multiplie par 10.",
   "Classroom ▸ le devoir <b>Labo 08 (1/2) — Mon niveau</b> ▸ <b>Vos devoirs</b> ▸ <b>Ajouter ou créer</b> ▸ <b>Google Drive</b> ▸ ton rapport ▸ <b>Insérer</b>.",
   "<b>Ne clique pas encore sur Rendre</b> : le jeu s’ajoutera au même devoir."
  ],
  "coince": [
   "Rien ne se colle : la capture n’a pas été faite. Refais Windows + Shift + S et attends le petit message en bas à droite.",
   "Ma capture montre les lettres ou les numéros : recommence le rectangle, en partant juste dans la case A1.",
   "Je ne sais pas combien de pixels mesure ma carte : pas besoin de Paint, c’est un calcul. Une case = 10 pixels : multiplie chaque nombre de cases par 10.",
   "J’ai cliqué sur Rendre trop tôt : n’annule rien, sonne la cloche 🔔 « J’attends de l’aide »."
  ],
  "q": {
   "type": "enquete",
   "q": "Recopie la première phrase de ton rapport.",
   "champs": [
    {
     "cle": "PHRASE",
     "nom": "« Ma carte mesure … »",
     "max": 160
    }
   ]
  }
 },
 {
  "partie": "Mission 2 — Le jeu",
  "titre": "Je joue au niveau exemple",
  "min": 10,
  "veux": "Le squelette du jeu ouvert dans TurboWarp, et le niveau exemple gagné.",
  "gestes": [
   {
    "geste": "Prépare le dossier du projet : <b>Windows + E</b> ▸ <b>Documents</b>, à gauche ▸ bouton <b>Nouveau</b>, en haut à gauche ▸ <b>Dossier</b> ▸ tape <b>3F</b> ▸ touche <b>Enter</b> ▸ double-clic sur <b>3F</b> ▸ <b>Nouveau</b> ▸ <b>Dossier</b> ▸ tape <b>Labo 08</b> ▸ touche <b>Enter</b>. Tout ce que tu fabriques à partir d’ici va dans Documents ▸ 3F ▸ Labo 08.",
    "sous": "<img src=\"https://louviaux.com/campin-public/labo-08/pas-a-pas/captures/explorateur-nouveau-dossier.png\" alt=\"L’Explorateur, Documents : bouton Nouveau ▸ Dossier\" style=\"max-width:100%;border:1px solid #ccc;border-radius:6px\"><p style=\"margin:.5em 0 .3em\">À la fin, la barre du haut de l’Explorateur montre ce chemin, avec ton prénom à la place de « Toi » :</p><img src=\"https://louviaux.com/campin-public/labo-08/pas-a-pas/captures/explorateur-chemin-labo-08.png\" alt=\"L’Explorateur ouvert dans OneDrive ▸ Documents ▸ 3F ▸ Labo 08\" style=\"max-width:100%;border:1px solid #ccc;border-radius:6px\">"
   },
   "Clic sur <a href=\"https://louviaux.com/campin-public/labo-08/squelette-niveau.sb3\" download><b>le squelette du jeu</b></a> : il arrive dans Téléchargements.",
   {
    "geste": "Menu Démarrer ▸ <b>TurboWarp</b> ▸ menu <b>Fichier</b> ▸ <b>Importer depuis votre ordinateur</b> ▸ Téléchargements ▸ <b>squelette-niveau.sb3</b> ▸ <b>Ouvrir</b>.",
    "sous": "<img src=\"https://louviaux.com/campin-public/labo-08/pas-a-pas/captures/turbowarp-fichier.png\" alt=\"Le menu Fichier de TurboWarp : Importer depuis votre ordinateur, Enregistrer sous...\" style=\"max-width:100%;border:1px solid #ccc;border-radius:6px\">"
   },
   "Clic sur le <b>drapeau vert</b>, au-dessus de la scène.",
   "Joue : <b>flèche gauche</b> et <b>flèche droite</b> pour marcher, <b>flèche haut</b> ou <b>barre d’espace</b> pour sauter.",
   "Va jusqu’au <b>vert</b> : le héros dit « Gagné ! »."
  ],
  "coince": [
   "Windows dit que « 3F » existe déjà : c’est ton dossier de la classe, ouvre-le et crée Labo 08 dedans.",
   "Les flèches ne font rien : clique d’abord une fois sur la scène, puis rejoue.",
   "TurboWarp n’est pas dans le menu Démarrer : change de poste avec l’accord du professeur, ou sonne la cloche 🔔.",
   "Je ne retrouve pas le fichier : regarde dans Téléchargements, il s’appelle squelette-niveau.sb3.",
   "Le héros recommence en haut à gauche : il a touché la lave ou il est tombé dans un trou. C’est le jeu !"
  ],
  "q": {
   "type": "qcm",
   "q": "Le héros touche du rouge. Que se passe-t-il ?",
   "c": [
    "Il repart du départ, en haut à gauche.",
    "Il gagne.",
    "Il s’arrête et le jeu se ferme.",
    "Il traverse le rouge sans rien changer."
   ],
   "p": [
    null,
    "On gagne en touchant le vert.",
    "Le jeu continue : seul le vert l’arrête.",
    "Le rouge, c’est la lave : elle renvoie au départ."
   ]
  },
  "variantes": [
   {
    "q": {
     "type": "qcm",
     "q": "Le héros tombe dans un trou, jusqu’en bas de l’écran. Que se passe-t-il ?",
     "c": [
      "Il repart du départ, en haut à gauche.",
      "Il gagne.",
      "Il reste coincé en bas pour toujours.",
      "Le jeu affiche une erreur."
     ],
     "p": [
      null,
      "On gagne en touchant le vert.",
      "Le moteur du jeu le renvoie au départ.",
      "Tomber fait partie du jeu : pas d’erreur."
     ]
    }
   },
   {
    "q": {
     "type": "qcm",
     "q": "Le héros touche le vert. Que se passe-t-il ?",
     "c": [
      "Il dit « Gagné ! » et le jeu s’arrête.",
      "Il repart du départ.",
      "Il saute plus haut.",
      "Rien du tout."
     ],
     "p": [
      null,
      "Le retour au départ, c’est pour la lave et les trous.",
      "Le vert ne change pas le saut.",
      "Le vert, c’est l’arrivée."
     ]
    }
   }
  ]
 },
 {
  "partie": "Mission 2 — Le jeu",
  "titre": "Ma carte devient une image de 480 × 360",
  "min": 15,
  "veux": "Un fichier PNG de ta carte qui fait exactement 480 × 360 pixels, la taille de la scène.",
  "avant": "<div class=\"encart consigne\"><p><b>📋 Ta consigne.</b> Deux logiciels, dans cet ordre. <b>① Sheets : tu captures</b> ta grille (une nouvelle capture : celle du rapport ne compte plus). <b>② Paint : tu colles</b> cette capture, <b>une seule fois</b>, puis tu rognes, tu mets l’image à 480 × 360 et tu l’enregistres dans Documents ▸ 3F ▸ Labo 08, sous <b>niveau.png</b>. Ton rapport Docs ne sert pas ici : rien ne se colle dedans.</p></div>",
  "avantOuvert": true,
  "gestes": [
   "<b>Capturer</b>, dans Sheets : <b>Windows + Shift + S</b> ▸ <b>Rectangle</b> ▸ entoure ta grille seule, de A1 à AV36. Rien ne s’ouvre : la capture attend, prête à être collée.",
   {
    "geste": "<b>Coller dans Paint</b> : menu Démarrer ▸ <b>Paint</b> ▸ <b>Ctrl + V</b>, une seule fois : ta capture arrive, entourée de pointillés ▸ sans cliquer ailleurs, groupe <b>Image</b> ▸ icône <b>Rogner</b> (la première, en haut à gauche) : la page prend la taille de ta capture ▸ lis la <b>taille de l’image</b>, en bas de Paint, la deuxième taille (la première, après le carré en pointillés, est celle de la sélection).",
    "sous": "<img src=\"https://louviaux.com/campin-public/labo-08/pas-a-pas/captures/paint-coller-rogner.png\" alt=\"Paint après Ctrl + V : la capture sélectionnée, le groupe Image avec l’icône Rogner\" style=\"max-width:100%;border:1px solid #ccc;border-radius:6px\"> <img src=\"https://louviaux.com/campin-public/labo-08/pas-a-pas/captures/paint-tailles.png\" alt=\"La barre du bas de Paint : taille de la sélection, puis taille de l’image\" style=\"max-width:100%;border:1px solid #ccc;border-radius:6px\">"
   },
   {
    "geste": "<b>Redimensionner</b> : groupe <b>Image</b> ▸ icône <b>Redimensionner et incliner</b> (le carré à droite du groupe, <b>Ctrl + W</b>) ▸ <b>Pixels</b> ▸ clic sur la <b>chaîne</b> 🔗 entre Horizontal et Vertical : elle devient grise ▸ Horizontal <b>480</b> ▸ Vertical <b>360</b> ▸ <b>OK</b>.",
    "sous": "<img src=\"https://louviaux.com/campin-public/labo-08/pas-a-pas/captures/paint-icone-redimensionner.png\" alt=\"Le groupe Image de Paint : Redimensionner et incliner (Ctrl+W)\" style=\"max-width:100%;border:1px solid #ccc;border-radius:6px\"> <img src=\"https://louviaux.com/campin-public/labo-08/pas-a-pas/captures/paint-redimensionner.png\" alt=\"La fenêtre Redimensionner et incliner : Pixels, chaîne grise, 480 et 360\" style=\"max-width:100%;border:1px solid #ccc;border-radius:6px\">"
   },
   {
    "geste": "💾 <b>Enregistrer, le geste à ne pas oublier</b> : menu <b>Fichier</b> ▸ <b>Enregistrer sous</b> ▸ <b>Image PNG</b> ▸ Documents ▸ <b>3F</b> ▸ <b>Labo 08</b> ▸ nom <b>niveau</b> ▸ <b>Enregistrer</b>.",
    "sous": "<p style=\"margin:.3em 0;padding:.6em .8em;background:#fff3cd;border-left:6px solid #e0a800;border-radius:6px;color:#3a2f00\"><b>Sans ce fichier, pas de décor à l’étape suivante.</b> Vérifie : <b>Windows + E</b> ▸ Documents ▸ 3F ▸ Labo 08 ▸ tu vois <b>niveau.png</b>.</p>"
   }
  ],
  "coince": [
   "J’ai collé ma capture dans mon rapport Docs : Ctrl + Z dans le rapport pour l’enlever. Cette capture-ci se colle dans Paint, nulle part ailleurs.",
   "Paint garde une grande page blanche à côté de ma capture (les deux tailles du bas sont différentes) : Ctrl + Z jusqu’à la page vide, puis de nouveau Ctrl + V dans Paint et, sans cliquer ailleurs, Image ▸ Rogner.",
   "Rien ne se colle dans Paint : la capture est aussi enregistrée. Fichier ▸ Ouvrir ▸ Images ▸ Captures d’écran ▸ la plus récente.",
   "Ma carte est déformée après le redimensionnement : la capture contenait autre chose que la grille. Refais-la, plus juste, en recommençant à Capturer.",
   "Je tape 480 et la hauteur change toute seule : la chaîne 🔗 est encore bleue. Clique dessus pour qu’elle devienne grise, puis retape 360.",
   "Pourquoi PNG ? Le JPG brouille les couleurs franches, et le jeu reconnaît le sol à sa couleur exacte."
  ],
  "q": {
   "type": "enquete",
   "q": "Tu as noté les deux tailles sous les gestes « Coller dans Paint » et « Redimensionner ». Vérifie-les, puis enregistre.",
   "champs": [
    {
     "cle": "AVANT",
     "nom": "✏️ Note ici la taille de l’image, lue en bas de Paint après Rogner",
     "max": 20,
     "exemple": "487 × 366",
     "sous": 2
    },
    {
     "cle": "APRES",
     "nom": "✏️ Note ici la taille de l’image après Redimensionner",
     "max": 20,
     "sous": 3
    }
   ]
  }
 },
 {
  "partie": "Mission 2 — Le jeu",
  "titre": "Mon niveau devient le décor du jeu",
  "min": 10,
  "veux": "Ta carte en arrière-plan de TurboWarp, et le héros qui marche sur ton sol.",
  "gestes": [
   {
    "geste": "TurboWarp, tout en bas à droite, sous <b>Scène</b> : survole le bouton rond ▸ un menu monte ▸ la flèche du haut, <b>Importer un arrière-plan</b> ▸ Documents ▸ 3F ▸ Labo 08 ▸ <b>niveau.png</b> ▸ <b>Ouvrir</b>.",
    "sous": "<img src=\"https://louviaux.com/campin-public/labo-08/pas-a-pas/captures/turbowarp-importer-arriere-plan.png\" alt=\"Le bouton rond sous Scène : Importer un arrière-plan, la flèche du haut\" style=\"max-width:100%;border:1px solid #ccc;border-radius:6px\">"
   },
   "Onglet <b>Arrière-plans</b>, en haut à gauche : sous ta carte, lis sa <b>taille</b>. Il faut 480 x 360.",
   "<b>Drapeau vert</b> : le héros apparaît en haut à gauche et tombe sur <b>ton sol</b>.",
   "Joue jusqu’à l’<b>arrivée</b>. Trop dur ? Corrige dans Sheets, puis refais l’image et importe-la de nouveau."
  ],
  "coince": [
   "Ma carte ne remplit pas la scène : elle ne faisait pas 480 × 360. Refais l’étape précédente, puis supprime le mauvais arrière-plan (la croix sur sa vignette).",
   "Le héros tombe à travers mon sol : ton noir n’est pas le noir de la première rangée de Sheets. Change la règle 1.",
   "Le héros traverse un mur fin : une case de sol suffit pour marcher dessus, mais un mur de deux cases l’arrête mieux.",
   "Le jeu montre encore le niveau exemple : clique sur ta carte, à gauche dans l’onglet Arrière-plans, puis rejoue."
  ],
  "q": {
   "type": "qcm",
   "q": "Sous ton arrière-plan, TurboWarp affiche 241 x 181 et la carte n’occupe qu’un coin de la scène. Pourquoi ?",
   "c": [
    "L’image ne faisait pas 480 × 360 : il fallait la redimensionner dans Paint.",
    "TurboWarp est mal installé.",
    "La grille de Sheets a trop de lignes.",
    "Le héros est trop grand."
   ],
   "p": [
    null,
    "TurboWarp marche : c’est l’image qui n’a pas la taille de la scène.",
    "Même avec 36 lignes, une capture n’a presque jamais la bonne taille en pixels : c’est Paint qui corrige.",
    "Le héros n’a rien à voir avec la taille du décor."
   ]
  },
  "variantes": [
   {
    "q": {
     "type": "qcm",
     "q": "Le héros tombe à travers ton sol gris foncé. Pourquoi ?",
     "c": [
      "Le jeu ne reconnaît que le noir exact.",
      "Le sol est trop épais.",
      "Le héros saute trop haut.",
      "L’image est trop grande."
     ],
     "p": [
      null,
      "L’épaisseur ne joue pas : c’est la couleur que le jeu regarde.",
      "Le saut n’a rien à voir : il tombe à travers.",
      "Une image trop grande se verrait mal placée, pas traversée."
     ]
    }
   },
   {
    "q": {
     "type": "qcm",
     "q": "Pourquoi l’image du niveau doit-elle faire 480 × 360 pixels ?",
     "c": [
      "C’est la taille exacte de la scène de TurboWarp.",
      "C’est la taille de l’écran du poste.",
      "C’est la taille la plus légère possible.",
      "C’est la taille imposée par Paint."
     ],
     "p": [
      null,
      "L’écran du poste est bien plus grand que la scène.",
      "Le poids n’est pas la raison : c’est la place sur la scène.",
      "Paint accepte toutes les tailles : c’est toi qui choisis."
     ]
    }
   }
  ]
 },
 {
  "partie": "Mission 2 — Le jeu",
  "titre": "Je dessine mon héros et je remets mon niveau",
  "min": 15,
  "veux": "Ton héros dessiné, le jeu enregistré à ton nom et rendu avec ton rapport.",
  "gestes": [
   "Clic sur le lutin <b>Héros</b>, sous la scène ▸ onglet <b>Costumes</b>.",
   "Dessine ton héros avec le <b>pinceau</b> et le <b>rectangle</b>, sans sortir du rectangle bleu : plus grand, il resterait coincé.",
   "Drapeau vert : rejoue ton niveau avec ton <b>héros</b>.",
   "Menu <b>Fichier</b> ▸ <b>Enregistrer sous...</b> ▸ Documents ▸ <b>3F</b> ▸ <b>Labo 08</b> ▸ nom <b>AAAAMMJJ Mon niveau – Prénom Nom</b> ▸ <b>Enregistrer</b>.",
   "Classroom ▸ le devoir <b>Labo 08 (1/2) — Mon niveau</b> ▸ <b>Vos devoirs</b> ▸ <b>Ajouter ou créer</b> ▸ <b>Fichier</b> ▸ <b>Parcourir</b> ▸ Documents ▸ 3F ▸ Labo 08 ▸ ton fichier .sb3 ▸ <b>Importer</b>.",
   "Ton rapport et ton jeu sont joints : <b>Rendre le devoir</b> ▸ <b>Rendre le devoir</b>."
  ],
  "coince": [
   "Mon héros reste coincé dans le sol : il est trop grand. Onglet Costumes, réduis ton dessin à la taille du rectangle bleu.",
   "Je ne trouve pas mon fichier : TurboWarp l’enregistre là où tu l’as choisi. Refais Fichier ▸ Enregistrer sous..., et regarde le dossier affiché.",
   "Mon rapport n’est plus joint au devoir : rajoute-le (Ajouter ou créer ▸ Google Drive) avant de rendre.",
   "Le jeu à l’ouverture montre le niveau exemple : avant d’enregistrer, clique ta carte dans l’onglet Arrière-plans de la Scène."
  ],
  "q": {
   "type": "qcm",
   "q": "Ton jeu TurboWarp est enregistré avec l’extension…",
   "c": [
    ".sb3",
    ".png",
    ".docx",
    ".exe"
   ],
   "p": [
    null,
    ".png, c’est l’image de ta carte.",
    ".docx, c’est un document Word.",
    ".exe, c’est un programme : ton jeu n’en est pas un."
   ]
  },
  "variantes": [
   {
    "q": {
     "type": "qcm",
     "q": "L’image de ta carte, enregistrée par Paint, a l’extension…",
     "c": [
      ".png",
      ".sb3",
      ".docx",
      ".xlsx"
     ],
     "p": [
      null,
      ".sb3, c’est le projet TurboWarp entier.",
      ".docx, c’est un document Word.",
      ".xlsx, c’est un classeur Excel."
     ]
    }
   },
   {
    "q": {
     "type": "qcm",
     "q": "Quel logiciel ouvre un fichier .sb3 ?",
     "c": [
      "TurboWarp",
      "Paint",
      "Google Sheets",
      "Google Docs"
     ],
     "p": [
      null,
      "Paint ouvre les images, comme .png.",
      "Sheets ouvre les feuilles de calcul.",
      "Docs ouvre les documents de texte."
     ]
    }
   }
  ]
 },
 {
  "partie": "Mission 3 — Le tournoi",
  "titre": "Je teste trois niveaux de la classe",
  "min": 25,
  "veux": "Trois niveaux joués, et pour chacun un avis utile à son auteur.",
  "gestes": [
   "Ouvre le dossier <b>Labo 08 — Niveaux</b>, dont le lien est dans Classroom : les niveaux sont numérotés, sans nom.",
   "Prends les <b>trois numéros</b> qui suivent ton numéro de poste (poste 7 : niveaux 8, 9 et 10). Si c’est le tien, prends le suivant.",
   "Clic sur un niveau ▸ <b>Télécharger</b> ▸ TurboWarp ▸ <b>Fichier</b> ▸ <b>Importer depuis votre ordinateur</b> ▸ <b>drapeau vert</b>.",
   "Joue <b>cinq minutes</b> au plus par niveau, puis écris ton avis ci-dessous."
  ],
  "coince": [
   "Le dossier est vide ou introuvable : le professeur le prépare juste après la remise. Attends en jouant de nouveau à ton niveau.",
   "Je n’arrive pas à gagner un niveau : c’est une information utile à son auteur. Dis où tu bloques.",
   "Le niveau s’affiche dans un coin de la scène : son image ne fait pas 480 × 360. Dis-le dans ton avis."
  ],
  "q": {
   "type": "enquete",
   "q": "Pour chaque niveau : son numéro, ce qui marche, où c’est trop dur. Un avis utile, sans moquerie.",
   "champs": [
    {
     "cle": "NIVEAU_1",
     "minimum": 1,
     "nom": "Premier niveau : son numéro",
     "max": 4
    },
    {
     "cle": "AVIS_1",
     "nom": "Ce qui marche, puis où c’est trop dur",
     "max": 200,
     "exemple": "Les plateformes sont bien placées. Trop dur : le saut au-dessus de la lave."
    },
    {
     "cle": "NIVEAU_2",
     "minimum": 1,
     "nom": "Deuxième niveau : son numéro",
     "max": 4
    },
    {
     "cle": "AVIS_2",
     "nom": "Ce qui marche, puis où c’est trop dur",
     "max": 200
    },
    {
     "cle": "NIVEAU_3",
     "minimum": 1,
     "nom": "Troisième niveau : son numéro",
     "max": 4
    },
    {
     "cle": "AVIS_3",
     "nom": "Ce qui marche, puis où c’est trop dur",
     "max": 200
    }
   ]
  }
 },
 {
  "partie": "Mission 4 — Seul sur mon niveau",
  "titre": "Je modifie mon niveau, seul",
  "min": 20,
  "veux": "Ton niveau changé de trois façons, rejoué, et rendu dans le devoir « Labo 08 (2/2) — Preuve ».",
  "gestes": [
   "Dans ta feuille Sheets, ajoute : un <b>trou de 3 cases</b> de large, une <b>plateforme de 5 cases</b>, une case de <b>lave</b> de plus.",
   "Refais l’<b>image</b> : capture, Paint, Rogner, Redimensionner à 480 × 360, Enregistrer dans Documents ▸ 3F ▸ Labo 08, sous <b>niveau-modifie</b>, en PNG.",
   "TurboWarp : ouvre <b>ton</b> jeu ▸ <b>Importer un arrière-plan</b> ▸ niveau-modifie.png ▸ rejoue jusqu’à l’<b>arrivée</b>.",
   "<b>Fichier</b> ▸ <b>Enregistrer sous...</b> ▸ Documents ▸ 3F ▸ Labo 08 ▸ <b>AAAAMMJJ Mon niveau modifié – Prénom Nom</b>.",
   "Classroom ▸ le devoir <b>Labo 08 (2/2) — Preuve</b> ▸ <b>Ajouter ou créer</b> ▸ <b>Fichier</b> ▸ ton fichier ▸ <b>Rendre le devoir</b>."
  ],
  "coince": [
   "C’est une preuve individuelle : ton voisin peut t’expliquer, mais il ne touche pas ta souris ni ton clavier.",
   "Je ne retrouve pas mon jeu : il est dans Documents ▸ 3F ▸ Labo 08, au nom que tu lui as donné.",
   "Mon niveau n’est plus gagnable : déplace la plateforme, puis refais l’image."
  ],
  "q": {
   "type": "saisie",
   "q": "Ton nouveau trou fait 3 cases de large. Combien de pixels de large mesure-t-il dans le jeu ? (un nombre)",
   "regle": {
    "egal": [
     "30",
     "30 px",
     "30 pixels"
    ]
   },
   "faux": "Une case de ta grille fait 10 pixels.",
   "juste": "3 cases de 10 pixels : 30 pixels."
  },
  "variantes": [
   {
    "q": {
     "type": "saisie",
     "q": "Ta nouvelle plateforme fait 5 cases de long. Combien de pixels de long mesure-t-elle dans le jeu ? (un nombre)",
     "regle": {
      "egal": [
       "50",
       "50 px",
       "50 pixels"
      ]
     },
     "faux": "Une case de ta grille fait 10 pixels.",
     "juste": "5 cases de 10 pixels : 50 pixels."
    }
   },
   {
    "q": {
     "type": "saisie",
     "q": "Ta capture faisait 600 × 450 pixels. Quelle largeur tapes-tu dans Redimensionner, case Horizontal ? (un nombre)",
     "regle": {
      "egal": [
       "480",
       "480 px",
       "480 pixels"
      ]
     },
     "faux": "La largeur de la scène du jeu, quelle que soit la capture.",
     "juste": "480 : la largeur de la scène, toujours."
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
   "n": "1. Sais-tu préparer une grille à la bonne taille en pixels ?",
   "inc": false,
   "regarde": "Critère : Appliquer l’emploi des unités informatiques à des situations concrètes.",
   "A": "Je calcule seul la taille en pixels d’une grille ou d’un objet, et je l’explique à un camarade.",
   "B": "Je prépare seul ma grille de 48 × 36 cases de 10 pixels.",
   "C": "Je prépare ma grille en suivant les gestes, mais je ne saurais pas refaire le calcul.",
   "D": "Je ne vois pas encore le lien entre les cases et les pixels."
  },
  {
   "n": "2. Sais-tu faire colorier le tableur tout seul ?",
   "inc": false,
   "regarde": "Critère : Maîtriser des invariants fonctionnels de logiciels.",
   "A": "Je crée les trois règles seul et je sais les corriger si une couleur ne vient pas.",
   "B": "Je crée les trois règles seul.",
   "C": "Je crée les règles avec de l’aide.",
   "D": "Je ne sais pas encore où se trouve la mise en forme conditionnelle."
  },
  {
   "n": "3. Sais-tu adapter l’image de ta carte au jeu ?",
   "inc": false,
   "regarde": "Critère : Adapter une image à son domaine d’utilisation.",
   "A": "Je refais seul l’image à 480 × 360 et je sais expliquer pourquoi cette taille.",
   "B": "Je refais seul l’image à 480 × 360 en PNG.",
   "C": "Je redimensionne l’image avec de l’aide.",
   "D": "Mon image ne remplit pas encore la scène."
  }
 ]
};

const FIN = {
 "titre": "Ton niveau est jouable",
 "bulle": "Gagné !",
 "texte": "Tu as dessiné une carte dans le tableur, tu en as fait une image à la taille exacte de la scène, et d’autres élèves ont joué à ton niveau.",
 "citation": {
  "texte": "Il semble que la perfection soit atteinte non quand il n’y a plus rien à ajouter, mais quand il n’y a plus rien à retrancher.",
  "auteur": "Antoine de Saint-Exupéry",
  "source": "Terre des hommes (1939)",
  "lien": "Un bon niveau n’est pas le plus rempli : chaque trou et chaque plateforme y ont une raison."
 },
 "plus": "Fini avant les autres ? Dessine un deuxième niveau, plus difficile, et importe-le comme nouvel arrière-plan.",
 "revision": {
  "titre": "Labo 08 — Construis ton niveau — je révise ↗",
  "texte": "L’essentiel en 6 lignes, un quiz et 5 cartes, les mots croisés.",
  "url": "https://root75.github.io/campin-public/revisions/je-revise/?cours=labo-08"
 },
 "lien": "<a href=\"https://root75.github.io/campin-public/revisions/je-revise/?cours=labo-08\" target=\"_blank\" rel=\"noopener\">la page « je révise » du cours</a>"
};

if(typeof module!=='undefined') module.exports = { BLOCS, FIN, GRILLE, COURS };
