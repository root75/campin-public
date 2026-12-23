/* Les missions de « Des blocs au Python ». Une mission = une seule chose nouvelle.
     titre, consigne   ce que l'élève lit (la consigne tient sur deux lignes)
     blocs             les blocs proposés à gauche (voir BLOCS dans atelier.js)
     variables         les noms déjà créés
     depart            les blocs déjà posés, facultatif : une liste d'instructions
     indice            ce que montre « Un indice »
     essais            une liste de réponses tapées par essai ; [] = le programme ne pose pas de question
     attendu           la dernière ligne affichée, un texte par essai
     exige             facultatif : [ce que le Python doit contenir, ce qu'on dit sinon]
     retenir           la phrase affichée quand c'est réussi
     solution          le Python attendu : le test vérifie qu'il réussit la mission */
const MISSIONS = [
  { titre: "Afficher", consigne: "Affiche le mot <b>Bonjour</b>.",
    blocs: ["afficher", "texte"], variables: [],
    indice: "Accroche « afficher » sous « Début », puis glisse le bloc de texte dans son trou et écris Bonjour.",
    essais: [[]], attendu: ["Bonjour"],
    retenir: "<code>print( )</code> affiche. Un texte se met entre guillemets.",
    solution: 'print("Bonjour")' },
  { titre: "Ranger", consigne: "Range <b>3</b> dans <b>vies</b>, puis affiche <b>vies</b>.",
    blocs: ["mettre", "afficher", "variable", "nombre"], variables: ["vies"],
    indice: "D'abord « mettre vies à » avec 3 dans son trou. Dessous, « afficher » avec le bloc « vies » dans son trou.",
    essais: [[]], attendu: ["3"], exige: [/^vies = 3$[\s\S]*^print\(vies\)$/m, "Le nombre 3 se range dans vies, et c'est vies que tu affiches."],
    retenir: "Le signe <code>=</code> range la valeur de droite dans la variable de gauche. <code>vies</code> s'écrit sans guillemets.",
    solution: "vies = 3\nprint(vies)" },
  { titre: "Calculer", consigne: "Le héros touche un piège : <b>enlève une vie</b> avant d'afficher.",
    blocs: ["mettre", "calcul", "variable", "nombre"], variables: ["vies"],
    depart: [{ mettre: "vies", a: 3 }, { afficher: { variable: "vies" } }],
    indice: "Entre les deux lignes, ajoute « mettre vies à » avec un calcul dans son trou : vies − 1.",
    essais: [[]], attendu: ["2"], exige: [/^vies = vies - 1$/m, "Pars de la valeur de vies : mettre vies à « vies − 1 »."],
    retenir: "À droite du <code>=</code>, Python calcule avec l'ancienne valeur. Ensuite, il range la nouvelle.",
    solution: "vies = 3\nvies = vies - 1\nprint(vies)" },
  { titre: "Texte et nombre", consigne: "Affiche <b>Vies : 3</b> sur une seule ligne, avec la variable <b>vies</b>.",
    blocs: ["afficher2", "texte", "variable"], variables: ["vies"],
    depart: [{ mettre: "vies", a: 3 }],
    indice: "Le bloc « afficher … et … » a deux trous : le texte « Vies : » dans le premier, la variable vies dans le second.",
    essais: [[]], attendu: ["Vies : 3"], exige: [/^print\(.*vies\)$/m, "Le 3 doit venir de la variable vies."],
    retenir: "La virgule sépare le texte et la variable. Python met l'espace entre les deux.",
    solution: 'vies = 3\nprint("Vies :", vies)' },
  { titre: "Demander", consigne: "Demande le prénom du joueur, puis affiche <b>Bonjour</b> et son <b>prénom</b>.",
    blocs: ["mettre", "demander", "afficher2", "texte", "variable"], variables: ["prenom"],
    indice: "« mettre prenom à » avec « demander » dans son trou. Dessous, « afficher … et … » avec Bonjour, puis prenom.",
    essais: [["Zoé"], ["Tom"]], attendu: ["Bonjour Zoé", "Bonjour Tom"],
    retenir: "<code>input( )</code> pose la question et attend. La réponse se range dans la variable.",
    solution: 'prenom = input("Ton prénom ? ")\nprint("Bonjour", prenom)' },
  { titre: "Texte ou nombre ?", consigne: "Ce programme doit doubler les potions. Exécute-le, tape <b>5</b>, puis <b>répare-le</b>.",
    blocs: ["entier"], variables: ["potions"],
    depart: [{ mettre: "potions", a: { demander: "Combien de potions ? " } }, { afficher: { calcul: [{ variable: "potions" }, "*", 2] } }],
    indice: "Il affiche 55 : la réponse est un texte, Python l'écrit deux fois. Mets « nombre entier de » autour de « demander ».",
    essais: [["5"], ["12"]], attendu: ["10", "24"],
    retenir: "<code>input( )</code> rend toujours un texte. <code>int( )</code> en fait un nombre entier.",
    solution: 'potions = int(input("Combien de potions ? "))\nprint(potions * 2)' },
  { titre: "Tout seul", consigne: "Une place de cinéma coûte 7 €. Demande <b>combien de places</b>, puis affiche le <b>prix à payer</b>.",
    blocs: ["mettre", "afficher", "demander", "entier", "calcul", "variable", "nombre"], variables: ["places", "prix"],
    indice: "Trois lignes : places reçoit le nombre entier demandé, prix reçoit places × 7, puis on affiche prix.",
    essais: [["2"], ["5"]], attendu: ["14", "35"],
    retenir: "<b>À toi, sans les blocs :</b> ouvre Thonny, tape ces lignes au clavier, puis F5.",
    solution: 'places = int(input("Combien de places ? "))\nprix = places * 7\nprint(prix)' }
];
const LIBRE = { titre: "Atelier libre", consigne: "Invente ton programme. Quand il marche, tape-le dans Thonny.",
  blocs: ["creer", "afficher", "afficher2", "mettre", "demander", "entier", "calcul", "variable", "texte", "nombre"], variables: ["score"] };
if (typeof module !== "undefined") module.exports = { MISSIONS, LIBRE };
