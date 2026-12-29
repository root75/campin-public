/* Les missions de « Des blocs au Python ». Une mission = une seule chose nouvelle.
     titre, consigne   ce que l'élève lit (la consigne tient sur deux lignes)
     blocs             les blocs proposés à gauche (voir BLOCS dans atelier.js)
     variables         les noms déjà créés
     depart            les blocs déjà posés, facultatif : une liste d'instructions
     indice            ce que montre « Un indice »
     essais            une liste de réponses tapées par essai ; [] = le programme ne pose pas de question
     attendu           par essai : la dernière ligne affichée (un texte), ou toutes les lignes affichées (une liste, [] = rien)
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

/* La série « si… sinon » (adresse ?serie=si), pour Python 04 : comparer, si, la ligne décalée, sinon. */
const V = n => ({ variable: n }), PIECES = { mettre: "pieces", a: { entier: { demander: "Combien de pièces ? " } } };
const MISSIONS_SI = [
  { titre: "Comparer", consigne: "Demande à Python si <b>7 est plus grand que 5</b> : affiche la comparaison.",
    blocs: ["afficher", "comparaison", "nombre"], variables: [],
    indice: "Accroche « afficher ». Dans son trou, le bloc rose à deux trous : 7 à gauche, 5 à droite, et le signe > au milieu.",
    essais: [[]], attendu: ["True"], exige: [/^print\(7 > 5\)$/m, "Compare 7 et 5, dans cet ordre, avec le signe >."],
    retenir: "Python compare et répond <code>True</code> (vrai) ou <code>False</code> (faux).",
    solution: "print(7 > 5)" },
  { titre: "Si… alors", consigne: "Avec <b>5 pièces ou plus</b>, affiche <b>Bonus !</b> Sinon, n'affiche rien.",
    blocs: ["si", "comparaison", "afficher", "texte", "variable", "nombre"], variables: ["pieces"], depart: [PIECES],
    indice: "Accroche le bloc « si » sous la première ligne. Dans son trou : pieces ≥ 5. Dans sa bouche : « afficher » avec le texte Bonus !",
    essais: [["7"], ["3"], ["5"]], attendu: [["Bonus !"], [], ["Bonus !"]],
    retenir: "La ligne <code>if</code> finit par deux-points. La ligne décalée ne s'exécute que si la comparaison est vraie.",
    solution: 'pieces = int(input("Combien de pièces ? "))\nif pieces >= 5:\n    print("Bonus !")' },
  { titre: "Décalé ou pas", consigne: "Ajoute <b>Fin du tour</b>, affiché <b>dans tous les cas</b>, bonus ou pas.",
    blocs: ["afficher", "texte"], variables: ["pieces"],
    depart: [PIECES, { si: { compare: [V("pieces"), ">=", 5] }, alors: [{ afficher: "Bonus !" }] }],
    indice: "Accroche « afficher » SOUS le bloc « si », pas dans sa bouche : sa ligne de Python ne doit pas être décalée.",
    essais: [["7"], ["3"]], attendu: [["Bonus !", "Fin du tour"], ["Fin du tour"]],
    retenir: "Une ligne qui n'est plus décalée est sortie du <code>if</code> : elle s'exécute toujours.",
    solution: 'pieces = int(input("Combien de pièces ? "))\nif pieces >= 5:\n    print("Bonus !")\nprint("Fin du tour")' },
  { titre: "Si… sinon", consigne: "La porte : si la réponse est <b>oui</b>, affiche <b>Ouvert !</b> Sinon, affiche <b>Fermé.</b>",
    blocs: ["si_sinon", "comparaison", "afficher", "texte", "variable"], variables: ["cle"],
    depart: [{ mettre: "cle", a: { demander: "As-tu la clé ? " } }],
    indice: "Le bloc « si … sinon » a deux bouches. Dans le trou : cle = « oui ». En haut, afficher Ouvert ! En bas, afficher Fermé.",
    essais: [["oui"], ["non"]], attendu: [["Ouvert !"], ["Fermé."]],
    retenir: "Pour comparer, Python écrit <code>==</code>, avec deux signes. <code>else:</code> n'a pas de condition : c'est « dans tous les autres cas ».",
    solution: 'cle = input("As-tu la clé ? ")\nif cle == "oui":\n    print("Ouvert !")\nelse:\n    print("Fermé.")' },
  { titre: "Réparer", consigne: "Exécute, tape <b>5</b> : le héros a −2 vies et joue encore. <b>Répare la condition.</b>",
    blocs: ["comparaison", "variable", "nombre"], variables: ["vies", "degats"],
    depart: [{ mettre: "vies", a: 3 }, { mettre: "degats", a: { entier: { demander: "Dégâts ? " } } }, { mettre: "vies", a: { calcul: [V("vies"), "-", V("degats")] } },
      { si: { compare: [V("vies"), "==", 0] }, alors: [{ afficher: "Game over" }], sinon: [{ afficher: "Vies :", et: V("vies") }] }],
    indice: "La partie est perdue à 0 vie, mais aussi en dessous de 0. Change le signe de la comparaison : clique sur sa petite flèche.",
    essais: [["5"], ["3"], ["1"]], attendu: [["Game over"], ["Game over"], ["Vies : 2"]],
    retenir: "<code>==</code> ne dit vrai que pour une seule valeur. <code>&lt;=</code> dit vrai pour 0 et pour tout ce qui est plus petit.",
    solution: 'vies = 3\ndegats = int(input("Dégâts ? "))\nvies = vies - degats\nif vies <= 0:\n    print("Game over")\nelse:\n    print("Vies :", vies)' },
  { titre: "Tout seul", consigne: "Demande <b>l'âge</b>. Avant 12 ans, affiche <b>Tarif enfant</b>. Sinon, affiche <b>Tarif plein</b>.",
    blocs: ["mettre", "si_sinon", "comparaison", "afficher", "demander", "entier", "texte", "variable", "nombre"], variables: ["age"],
    indice: "D'abord, age reçoit le nombre entier demandé. Ensuite « si … sinon » : age < 12 dans le trou, un « afficher » dans chaque bouche.",
    essais: [["8"], ["12"], ["30"]], attendu: [["Tarif enfant"], ["Tarif plein"], ["Tarif plein"]],
    retenir: "<b>À toi, sans les blocs :</b> tape ces lignes dans Thonny. Après les deux-points, Enter : Thonny décale la ligne tout seul.",
    solution: 'age = int(input("Ton âge ? "))\nif age < 12:\n    print("Tarif enfant")\nelse:\n    print("Tarif plein")' }
];
const LIBRE_SI = { titre: "Atelier libre", consigne: "Invente un programme qui décide. Quand il marche, tape-le dans Thonny.",
  blocs: ["creer", "afficher", "afficher2", "mettre", "si", "si_sinon", "comparaison", "demander", "entier", "calcul", "variable", "texte", "nombre"], variables: ["score"] };
if (typeof module !== "undefined") module.exports = { MISSIONS, LIBRE, MISSIONS_SI, LIBRE_SI };
