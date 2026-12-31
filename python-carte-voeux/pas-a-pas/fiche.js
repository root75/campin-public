/* Le contenu de la fiche « python-carte-voeux ». Hors de index.html : servie par Apps Script, une page voit son
   script modifié au passage. Un fichier externe arrive au navigateur tel quel. */
/* ===== Contenu de « Python 03 — La carte de vœux » =====
   Un cours de pratique après « Texte, nombre et input() » : rien de nouveau à apprendre. Notions utilisées :
   print( ), variables, input( ), int( ), la virgule dans print( ), la répétition d'un texte ("*" * n).
   Aucun if. Seul sur son poste ; une correction croisée avec la grille avant de rendre.
   Sept étapes : quatre exercices dans la page (Python tourne dans la page), une prédiction, la carte écrite
   dans Thonny, puis le fichier rendu dans Classroom, coté sur 5. Les défis pour aller plus loin sont sur l'écran de fin.
   Même moteur que les autres fiches Python (questions `code` avec `essais`, input() simulé). */
const COURS = "python-carte-voeux";
const PRESENTATION = "missions";   // blocs.js : cloche, mascotte, bulle, bravo
let EMAIL = "";
const CODE = s => `<pre class="code">${s.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;")}</pre>`;
const SORTIE = r => r.sortie.replace(/\s+$/,"");
const DERNIERE = r => SORTIE(r).split("\n").pop().replace(/\s+/g," ").trim();
const LIGNES = r => SORTIE(r).split("\n").map(l => l.replace(/\s+/g," ").trim()).filter(Boolean);
const CASES = (...l) => `<ol class="etapes">${l.map(x => typeof x === "string" ? `<li><label><input type="checkbox"><span>${x}</span></label></li>` : `<li><label><input type="checkbox"><span>${x.geste}</span></label><p class="attention">${x.attention}</p></li>`).join("")}</ol>`;
const EXECUTER = `Clique sur <span class="chemin">▶ <b>Exécuter</b></span> (ou <b>Ctrl + Enter</b>).`;
const DOIT = t => `<div class="encart"><p><b>Ce que le programme doit faire :</b> ${t}</p></div>`;
const ROUGE = "Lis la <b>ligne rouge</b> : elle donne le numéro de la ligne et le nom de l'erreur.";

/* 1. La guirlande : un texte répété. Le nombre d'étoiles ne se tape pas à la main. */
const guirlande = (n, signe) => ({
  extra: DOIT(`afficher une guirlande de <b>${n}</b> fois le signe <code>${signe}</code>, sur une seule ligne.`),
  coince:[`Un texte multiplié par un nombre est répété : "ha" * 3 donne hahaha.`,
          `Le signe se met entre guillemets : "${signe}". Le nombre, lui, sans guillemets.`,
          "Une seule ligne suffit : print( ) avec le texte, le signe *, puis le nombre."],
  q:{ type:"code", q:`Écris le programme : une guirlande de ${n} « ${signe} ».`, depart:`print("${signe}")`,
      test: r => r.erreur ? ROUGE
               : !new RegExp("\\*\\s*"+n+"\\b|\\b"+n+"\\s*\\*").test(r.code) ? `Ne tape pas les ${n} signes à la main : fais répéter le texte, avec * ${n}.`
               : DERNIERE(r)===signe.repeat(n) ? true
               : `La console affiche « ${DERNIERE(r)} ». On attend ${n} fois « ${signe} », collés.`,
      juste:`"${signe}" * ${n} : Python répète le texte ${n} fois. Pratique pour une guirlande !` } });

/* 2. Le message : un prénom demandé, puis affiché avec la virgule de print( ). */
const message = (voeu, tapes) => ({
  extra: DOIT(`demander le prénom, puis afficher <b>${voeu} ${tapes[0]} !</b> quand on tape ${tapes[0]}.`),
  coince:["input( ) pose la question et range la réponse dans la boîte prenom.",
          "Dans print( ), sépare les morceaux par une virgule : le texte, la boîte, puis le point d'exclamation.",
          "La boîte s'écrit SANS guillemets : avec des guillemets, Python affiche le mot prenom."],
  q:{ type:"code", q:"Complète la ligne print( ) : le message doit contenir le prénom tapé.", depart:`prenom = input("Ton prénom ? ")\nprint("${voeu}")`,
      essais: tapes.map(t => [t]),
      test: r => r.erreur ? ROUGE
               : r.essais.every((x,i) => DERNIERE(x)===`${voeu} ${tapes[i]} !`) ? true
               : /prenom/.test(DERNIERE(r.essais[0])) ? "La console affiche le mot prenom : retire les guillemets autour de la boîte."
               : `Avec ${tapes[0]}, la console affiche « ${DERNIERE(r.essais[0])} ». On attend « ${voeu} ${tapes[0]} ! ».`,
      juste:"Une boîte sans guillemets, c'est son contenu qui s'affiche : le prénom tapé par l'utilisateur." } });

/* 3. Autant d'étoiles que je veux : le bug de input( ), à réparer avec int( ). */
const etoiles = (tapes) => ({
  extra: DOIT(`demander un nombre, puis afficher autant d'étoiles. On tape <b>${tapes[0]}</b> : il affiche <b>${"*".repeat(+tapes[0])}</b>.`),
  coince:["TypeError : on ne peut pas répéter un texte un « texte » de fois.",
          "input( ) rend toujours un TEXTE, même si on tape des chiffres.",
          "Pour obtenir un nombre : int( ) autour du input( ), parenthèses comprises."],
  q:{ type:"code", q:"Répare le programme : il doit afficher autant d'étoiles que le nombre tapé.", depart:`n = input("Combien d'étoiles ? ")\nprint("*" * n)`,
      essais: tapes.map(t => [t]),
      test: r => r.erreur ? (r.erreur.type==="TypeError" ? "TypeError : n est un texte. Que rend input( ) ? Comment en faire un nombre ?" : ROUGE)
               : r.essais.every((x,i) => DERNIERE(x)==="*".repeat(+tapes[i])) ? true
               : `Avec ${tapes[0]}, la console affiche « ${DERNIERE(r.essais[0])} ». On attend ${tapes[0]} étoiles.`,
      juste:"int(input( )) : la réponse tapée devient un nombre, et le texte peut être répété ce nombre de fois." } });

/* 4. Prédire avant d'exécuter : la répétition colle les morceaux. */
const predis = (code, bonne, pieges, juste) => ({
  extra: CODE(code),
  q:{ type:"qcm", q:"Prédis, sans exécuter : qu'affiche ce programme ?", c:[bonne].concat(pieges.map(([c]) => c)),
      p:[null].concat(pieges.map(([,t]) => t)), juste } });

/* 5. Le budget des cadeaux : deux input( ), deux int( ), un calcul. */
const budget = (tapes, attendus) => ({
  extra: DOIT(`demander le prix d'un cadeau, puis le nombre d'amis, et afficher le total. On tape <b>${tapes[0][0]}</b> puis <b>${tapes[0][1]}</b> : il affiche <b>${attendus[0]}</b>.`),
  coince:["Deux questions, donc deux input( ), chacun dans sa boîte.",
          "Les deux réponses servent à un calcul : int( ) autour de chaque input( ).",
          `Dans print( ), sépare par des virgules : "Total :", le calcul, "euros".`],
  q:{ type:"code", q:"Écris le programme du budget des cadeaux.",
      depart:`# Le budget des cadeaux\nprix = int(input("Prix d'un cadeau ? "))\n# À toi : demande le nombre d'amis\nprint("Total :")`,
      essais: tapes,
      test: r => r.erreur ? (r.erreur.type==="TypeError" ? "TypeError : un texte est utilisé dans un calcul. Chaque input( ) a-t-il son int( ) ?"
                           : r.erreur.type==="EOFError" ? "Il faut exactement deux input( ) : le prix, puis le nombre d'amis." : ROUGE)
               : r.essais.every((x,i) => DERNIERE(x)===attendus[i]) ? true
               : `Avec ${tapes[0].join(" puis ")}, la console affiche « ${DERNIERE(r.essais[0])} ». On attend « ${attendus[0]} ».`,
      juste:"Deux réponses tapées, deux nombres, un calcul : c'est exactement ce que fait une calculatrice." } });

const EXEMPLE = `Ton prénom ? Léa
Combien d'étoiles ? 12
************
Bonne année Léa !
Meilleurs vœux pour 2027 !
************`;
const MODELE = `# Ma carte de vœux : elle demande un prénom et un nombre d'étoiles
prenom = input("Ton prénom ? ")
n = int(input("Combien d'étoiles ? "))
print("*" * n)
...`;

/* 7. La grille du rendu, sur 5. */
const GRILLE_RENDU = `<div class="encart"><p><b>Grille — sur 5.</b> Le professeur ouvre ton fichier, l'exécute (F5) et le lit.</p><table>
  <tr><th>Dans ton fichier</th><th>Points</th></tr>
  <tr><td>Il s'appelle <b>03_Carte-de-voeux_</b> suivi de ton nom, et finit par .py.</td><td>1</td></tr>
  <tr><td>Ligne 1, un <b>commentaire</b> (#) qui dit ce que fait le programme.</td><td>1</td></tr>
  <tr><td>Il <b>demande le prénom</b> et l'affiche dans un message de vœux.</td><td>1</td></tr>
  <tr><td>Il <b>demande un nombre</b> et affiche une guirlande d'autant d'étoiles, sans ligne rouge.</td><td>1</td></tr>
  <tr><td>Il affiche <b>au moins quatre lignes</b> : guirlande, deux messages, guirlande.</td><td>1</td></tr></table>
  <p class="stop">Ta carte est à toi : une carte copiée sur un autre élève, c'est 0 sur 5, pour les deux fichiers.</p></div>`;

const BLOCS = [
  { partie:"A — Je m'entraîne dans la page", titre:"La guirlande", min:5,
    bulle:"Aujourd'hui, tu programmes une carte de vœux. D'abord, la guirlande.",
    veux:"Afficher une guirlande en répétant un texte.",
    fais:CASES("Lis, dans l'encadré, <b>ce que le programme doit faire</b>.", "Modifie la ligne : fais <b>répéter</b> le signe.", EXECUTER),
    ...guirlande(20, "*"), variantes:[guirlande(15, "*"), guirlande(25, "*")] },
  { partie:"A — Je m'entraîne dans la page", titre:"Le message", min:5,
    bulle:"Une carte de vœux, c'est personnel : le programme demande le prénom.",
    veux:"Afficher un message de vœux avec le prénom tapé.",
    fais:CASES("Lis, dans l'encadré, <b>ce que le programme doit faire</b>.", "Complète <b>la ligne print( )</b>.", EXECUTER+" Tape un prénom dans la console."),
    ...message("Bonne année", ["Léa","Noah"]),
    variantes:[message("Meilleurs vœux", ["Inès","Tom"]), message("Bonne rentrée", ["Sami","Zoé"])] },
  { partie:"A — Je m'entraîne dans la page", titre:"Autant d'étoiles que je veux", min:6, indices:true,
    bulle:"Le programme demande combien d'étoiles… et plante. Tu connais ce bug !",
    veux:"Réparer un programme arrêté par une TypeError, avec int( ).",
    fais:CASES(EXECUTER+" Tape un nombre.", ROUGE, "Répare, puis exécute à nouveau."),
    ...etoiles(["5","12"]), variantes:[etoiles(["7","3"]), etoiles(["10","4"])] },
  { partie:"A — Je m'entraîne dans la page", titre:"Je prédis", min:3,
    bulle:"Avant d'exécuter, un bon programmeur prédit.",
    veux:"Prédire ce qu'affiche un texte répété.",
    fais:CASES("Lis <b>le programme</b> ci-dessous.",
               "Clique sur <span class=\"chemin\">✅ <b>C'est vérifié</b></span> : réponds seul à la question."),
    coince:["Un texte × 3, c'est le texte écrit trois fois, collé.", "L'espace fait partie du texte : il est répété aussi."],
    ...predis(`print("Ho" * 3)`, "HoHoHo", [["Ho Ho Ho","Python colle les morceaux : aucun espace n'est ajouté."],["Ho3","Le * répète le texte, il ne colle pas le nombre."],["Une ligne rouge TypeError","Un texte × un nombre, Python sait le faire."]],
              "\"Ho\" * 3 donne HoHoHo : le texte répété trois fois, collé."),
    variantes:[predis(`print("Bravo " * 2)`, "Bravo Bravo ", [["BravoBravo","L'espace est DANS le texte : il est répété aussi."],["Bravo 2","Le * répète le texte, il ne colle pas le nombre."],["Une ligne rouge TypeError","Un texte × un nombre, Python sait le faire."]],
                       "\"Bravo \" * 2 donne « Bravo Bravo  » : l'espace fait partie du texte, il est répété."),
               predis(`print("*" * 3 + "!")`, "***!", [["*3!","Le * répète le texte, il ne colle pas le nombre."],["Une ligne rouge TypeError","\"*\" * 3 est un texte, et un texte + un texte, ça se colle."],["*!*!*!","Python calcule d'abord la répétition, puis colle le point d'exclamation."]],
                       "\"*\" * 3 donne ***, puis + \"!\" colle le point d'exclamation : ***!")] },
  { partie:"A — Je m'entraîne dans la page", titre:"Le budget des cadeaux", min:6, indices:true,
    bulle:"Combien vont coûter les cadeaux ? Le programme fait le calcul.",
    veux:"Écrire un programme qui demande deux nombres et calcule un total.",
    fais:CASES("Lis, dans l'encadré, <b>ce que le programme doit faire</b>.", "Ajoute <b>la question du nombre d'amis</b>, puis complète <b>le print( )</b>.", EXECUTER+" Tape les deux nombres."),
    ...budget([["5","4"],["3","10"]], ["Total : 20 euros","Total : 30 euros"]),
    variantes:[budget([["6","3"],["2","8"]], ["Total : 18 euros","Total : 16 euros"]), budget([["4","5"],["7","2"]], ["Total : 20 euros","Total : 14 euros"])] },
  { partie:"B — Ma carte dans Thonny", titre:"Ma carte de vœux", min:15, stop:true,
    bulle:"À toi : ta carte, dans Thonny. Elle sera rendue et cotée sur 5.",
    veux:"Écrire dans Thonny un programme de carte de vœux qui demande un prénom et un nombre d'étoiles.",
    fais:CASES(`Ouvre <b>Thonny</b> : touche Windows ⊞, tape Thonny, puis Enter.`,
               `Nouveau fichier : <span class="chemin">menu <b>Fichier ▸ Nouveau</b></span> (ou <b>Ctrl + N</b>).`,
               `Enregistre-le tout de suite : <span class="chemin">menu <b>Fichier ▸ Enregistrer sous…</b></span> ▸ <span class="chemin">Documents ▸ Python</span> ▸ dans Nom du fichier, tape <b>03_Carte-de-voeux_Nom.py</b>, avec TON nom à la place de Nom ▸ Enregistrer.`,
               "Ligne 1 : un <b>commentaire</b> qui dit ce que fait ton programme (le # est AltGr + 3).",
               "Écris ta carte : <b>le prénom</b>, <b>le nombre d'étoiles</b>, une guirlande, deux messages, une guirlande. Inspire-toi de l'exemple, change les messages.",
               `Exécute (<span class="chemin">▶</span> ou <b>F5</b>), réponds aux questions dans la console du bas, puis enregistre (<b>Ctrl + S</b>).`),
    vois:"Dans la console de Thonny, ta carte s'affiche avec le prénom et le nombre d'étoiles tapés, sans ligne rouge.",
    extra:`<p>Un exemple d'affichage (on a tapé Léa, puis 12) :</p>` + CODE(EXEMPLE) + `<p>Le début du programme :</p>` + CODE(MODELE) +
          `<div class="encart"><p><b>Meilleurs vœux pour 2027 !</b> Pour l'écrire sans taper 2027 : <code>print("Meilleurs vœux pour", 2026 + 1, "!")</code></p></div>`,
    coince:["Le # est AltGr + 3. Une ligne qui commence par # n'est pas exécutée : elle est écrite pour celui qui lit le programme.",
            "TypeError à la ligne de la guirlande : int( ) autour du input( ) du nombre d'étoiles.",
            "Rien ne s'affiche après la question : clique dans la console du bas de Thonny, tape ta réponse, puis Enter.",
            "Le fichier n'est pas dans Documents ▸ Python : refais Fichier ▸ Enregistrer sous… et choisis bien ce dossier."],
    q:{ type:"rapport", q:"Ta carte s'exécute-t-elle dans Thonny ?",
        confirmation:"Ma carte 03_Carte-de-voeux s'exécute dans Thonny, sans ligne rouge, et elle est enregistrée.",
        trace:"carte de vœux écrite dans Thonny",
        juste:"Bravo ! Tu as écrit un vrai programme qui parle à son utilisateur." } },
  { partie:"B — Ma carte dans Thonny", titre:"Correction croisée, puis je rends", min:8, stop:true, cle:"rendu",
    bulle:"Avant de rendre : ton voisin corrige ta carte avec la grille, tu corriges la sienne.",
    veux:"Rendre ton fichier 03_Carte-de-voeux dans Classroom, pour qu'il soit coté sur 5.",
    fais:CASES(`<b>Correction croisée</b> : change de place avec ton voisin. Exécute SA carte (F5) et vérifie, ligne par ligne, la <b>grille</b> ci-dessous.`,
               `Sur un papier, écris-lui <b>le numéro des lignes de la grille qui manquent</b>. Reprends ta place et corrige ta carte d'après son papier.`,
               `Dans Thonny, enregistre une dernière fois : <span class="chemin">menu <b>Fichier ▸ Enregistrer</b></span> (ou <b>Ctrl + S</b>).`,
               `Ouvre un nouvel onglet (<b>Ctrl + T</b>), tape <b>classroom.google.com</b>, puis appuie sur <b>Enter</b>.`,
               `Clique sur le cours de <b>Logique et programmation</b> ▸ onglet <span class="chemin">Travaux et devoirs</span> ▸ le devoir <b>Python 03 — La carte de vœux</b> ▸ <span class="chemin">Afficher le devoir</span>.`,
               `À droite, dans <span class="chemin">Vos devoirs</span> : <b class="chemin">＋ Ajouter ou créer ▸ Fichier ▸ Parcourir</b>.`,
               `Dans la fenêtre : <span class="chemin">Documents ▸ double-clic sur Python ▸ clic sur 03_Carte-de-voeux_… ▸ Ouvrir</span>, puis <b class="chemin">Importer</b>.`,
               `Ton fichier apparaît sous Vos devoirs : clique sur <b class="chemin">Rendre le devoir ▸ Rendre le devoir</b>.`),
    vois:"Dans Classroom, le devoir affiche « Remis » et ton fichier 03_Carte-de-voeux_… .py.",
    extra: GRILLE_RENDU,
    coince:["Pas de devoir « Python 03 — La carte de vœux » dans Travaux et devoirs : vérifie que tu es dans le cours de Logique et programmation. Toujours rien : sonne la cloche 🔔.",
            "Ton fichier n'est pas dans Documents ▸ Python : dans la fenêtre, tape 03_Carte dans la case Rechercher, en haut à droite, puis Enter.",
            "Le bouton dit « Marquer comme terminé » : ton fichier n'est pas joint. Reprends à l'étape ＋ Ajouter ou créer.",
            "Tu as rendu le mauvais fichier : clique sur Annuler l'envoi ▸ Annuler l'envoi, retire-le avec la ✕ à droite de son nom, puis reprends à l'étape ＋ Ajouter ou créer."],
    q:{ type:"rapport", q:"Ta carte est-elle rendue ?",
        confirmation:"J'ai rendu 03_Carte-de-voeux dans Classroom : je vois « Remis ».",
        trace:"rendu Classroom : 03_Carte-de-voeux",
        juste:"Le professeur ouvre ta carte, l'exécute avec son prénom et la cote sur 5." } }
];

const FIN = {
  titre:"🎆 Carte de vœux terminée !",
  bulle:"Bravo ! Ton programme parle à son utilisateur. Bonne année !",
  texte:"Tu sais demander une réponse avec input( ), la transformer en nombre avec int( ), répéter un texte avec * et assembler un message avec les virgules de print( ).",
  plus:"Défis, dans une copie de ta carte (Fichier ▸ Enregistrer sous… 03_Carte-defi_Nom.py) : (1) une pyramide de cinq lignes, chaque ligne avec plus d'étoiles, centrées par des espaces : print(\" \" * 4 + \"*\" * 1), puis print(\" \" * 3 + \"*\" * 3)… (2) un cadre autour du message : une ligne \"*\" * 20, puis \"* \" + prenom + \" *\". (3) le compte à rebours : demande le jour de janvier et affiche combien de jours il reste avant la fin du mois (31 moins le jour). (4) Aide un voisin qui cherche encore : tu poses des questions, tu ne touches pas sa souris.",
  citation:{
    texte:"Les programmes doivent être écrits pour être lus par des humains, et seulement accessoirement pour être exécutés par des machines.",
    auteur:"Harold Abelson et Gerald Jay Sussman", source:"Structure and Interpretation of Computer Programs (1985), préface, traduit de l'anglais",
    lien:"C'est pour cela que ta carte commence par un commentaire : pour celui qui la lira."
  }
};

/* ===== Python dans la page : pas-a-pas/python-editeur.js ===== */
const PYTHON_INPUT = true;   // input( ) lit les réponses de q.essais, comme dans la console de Thonny
const ERREURS_FICHE = {
  ValueError:"int( ) a reçu un texte qui n'est pas un nombre entier.",
  EOFError:"le programme veut lire une réponse de plus que ce qui a été tapé : un input( ) de trop ?"
};
