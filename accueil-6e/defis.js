/* Les défis de l'accueil des 6e primaires : de la logique d'informaticien, sans vocabulaire à connaître.
   Écrits pour le site. L'esprit est celui des concours de logique (suivre un chemin, coder, trier, trouver la règle) ;
   aucun énoncé ni dessin n'est repris d'ailleurs.
   Types :
     choix  { q, img?, choix: [la bonne, puis les autres], dit }   le jeu mélange les réponses
     mot    { q, img?, rep: [réponses sans accent ni majuscule], dit }
     ordre  { q, items: [dans le bon ordre], dit }                 le jeu mélange les étiquettes
     robot  { q, carte: ["R.#", …], max?, dit }                    R robot, B batterie, # mur, . libre
     pixels { q, lignes: ["01010", …], dit }                       1 = case à noircir
   tests/accueil-6e.cjs vérifie que chaque défi a une solution. */
(function (racine) {
  const grand = t => '<div class="d-grand">' + t + '</div>';
  const table = l => '<table class="d-table">' + l.map(x => '<tr>' + x.map(c => '<td>' + c + '</td>').join('') + '</tr>').join('') + '</table>';
  racine.DEFIS6 = [
    { t: 'robot', q: 'Amène le robot jusqu\'à la batterie.', carte: ['R..', '.#.', '..B'], dit: 'Un programme, c\'est ça : des ordres simples, dans le bon ordre.' },
    { t: 'choix', q: 'Quelle image vient ensuite ?', img: grand('🍎 🍌 🍌 🍎 🍌 🍌 🍎 …'), choix: ['🍌', '🍎', '🍇'], dit: 'Le motif « 🍎 🍌 🍌 » se répète. Un ordinateur adore ce qui se répète.' },
    { t: 'pixels', q: 'Noircis les cases marquées 1. Que vois-tu apparaître ?', lignes: ['01010', '11111', '11111', '01110', '00100'], dit: 'Un cœur ! À l\'écran, chaque image est faite de petites cases : des pixels.' },
    { t: 'mot', q: 'Chaque lettre a avancé d\'une place dans l\'alphabet (A devient B). Quel est l\'animal caché ?', img: grand('D I B U'), rep: ['chat'], dit: 'CHAT : D recule en C, I en H, B en A, U en T. C\'est un code secret !' },
    { t: 'choix', q: 'Léa est plus grande que Tom. Tom est plus grand que Sami. Qui est le plus petit ?', choix: ['Sami', 'Tom', 'Léa'], dit: 'Léa > Tom > Sami. Comparer deux par deux, c\'est ainsi qu\'un ordinateur trie.' },
    { t: 'ordre', q: 'Remets les étapes dans l\'ordre pour envoyer un dessin à ta grand-mère.', items: ['Dessiner', 'Enregistrer le dessin', 'Joindre le dessin au message', 'Envoyer'], dit: 'Si une étape manque ou change de place, ça ne marche plus.' },
    { t: 'robot', q: 'Attention aux murs : amène le robot à la batterie.', carte: ['R#..', '.#.B', '....'], dit: 'Bien vu : contourner un mur, c\'est prévoir plusieurs coups d\'avance.' },
    { t: 'choix', q: 'La machine double le nombre, puis ajoute 1. On lui donne 5. Que sort-elle ?', img: grand('5 → ⚙️ × 2 → ⚙️ + 1 → ?'), choix: ['11', '12', '10', '16'], dit: '5 × 2 = 10, puis 10 + 1 = 11.' },
    { t: 'choix', q: 'Quel mot de passe est le plus difficile à deviner ?', choix: ['girafe-VELO-72-nuage', '123456', 'motdepasse', 'azerty'], dit: 'Long et inattendu : c\'est ce qui protège le mieux.' },
    { t: 'mot', q: 'Une boîte a 2 lampes. Chacune est allumée ou éteinte. Combien de dessins différents peux-tu faire ?', img: grand('💡 💡'), rep: ['4', 'quatre'], dit: '4 : les deux éteintes, la première, la deuxième, les deux allumées.' },
    { t: 'pixels', q: 'Noircis les cases marquées 1. Quelle lettre se cache ici ?', lignes: ['01110', '10001', '11111', '10001', '10001'], dit: 'La lettre A. Sous chaque lettre de l\'écran, il y a des 0 et des 1.' },
    { t: 'choix', q: 'Le robot suit ces ordres : avance, avance, tourne à droite, avance. Il part vers le haut. Où arrive-t-il ?', img: table([['A', 'B', 'C'], ['·', '·', '·'], ['🤖', '·', '·']]), choix: ['B', 'A', 'C'], dit: 'Deux cases vers le haut, puis une vers la droite : B.' },
    { t: 'ordre', q: 'Du plus petit au plus grand.', items: ['une lettre', 'un mot', 'une page', 'un livre'], dit: 'C\'est pareil dans un ordinateur : une photo prend bien plus de place qu\'un mot.' },
    { t: 'robot', q: 'Deux murs cette fois. À toi !', carte: ['R...', '###.', 'B...'], dit: 'Le chemin est long, mais chaque ordre reste tout simple.' },
    { t: 'choix', q: 'Un seul de ces messages est normal. Lequel ?', choix: ['« Coucou, on répète la chanson mercredi à 14 h ? »', '« Tu as GAGNÉ un téléphone ! Clique vite ! »', '« Donne ton mot de passe, sinon ton compte est supprimé. »'], dit: 'Un cadeau trop beau ou une menace pressée : c\'est un piège.' },
    { t: 'mot', q: 'Quel nombre vient ensuite ?', img: grand('1 · 2 · 4 · 8 · 16 · ?'), rep: ['32', 'trentedeux'], dit: '32 : on double à chaque fois. Ces nombres sont partout en informatique.' },
    { t: 'choix', q: 'Si la lampe est rouge, on s\'arrête. Sinon, on avance. La lampe est verte. Que fait-on ?', img: grand('🟢'), choix: ['On avance', 'On s\'arrête', 'On recule'], dit: '« Si… sinon… » : c\'est comme ça qu\'un programme prend ses décisions.' },
    { t: 'choix', q: 'Trois boîtes. Une seule étiquette dit vrai. Où est le trésor ?', img: table([['📦 Rouge', '« Il est ici »'], ['📦 Bleue', '« Il n\'est pas ici »'], ['📦 Verte', '« Il n\'est pas dans la rouge »']]), choix: ['Dans la bleue', 'Dans la rouge', 'Dans la verte'], dit: 'S\'il est dans la bleue : la rouge ment, la bleue ment, la verte dit vrai. Une seule vraie étiquette !' },
    { t: 'pixels', q: 'Noircis les cases marquées 1. Qui te regarde ?', lignes: ['00000', '01010', '00000', '10001', '01110'], dit: 'Un sourire, avec seulement 25 cases !' },
    { t: 'mot', q: 'Chaque dessin vaut une lettre. Quel est le mot ?', img: table([['🌙 = L', '⭐ = I', '☀️ = N', '☁️ = O']]) + grand('🌙 ⭐ ☁️ ☀️'), rep: ['lion'], dit: 'LION. Dans un ordinateur, chaque lettre a aussi son code.' },
    { t: 'robot', q: 'Un vrai labyrinthe : trouve le passage.', carte: ['R.#.B', '#...#', '..#..'], dit: 'Tu as cherché le passage avant d\'écrire : c\'est le bon réflexe.' },
    { t: 'choix', q: 'On répète 3 fois : 👏 👏 🦶. Combien de fois tape-t-on dans les mains ?', choix: ['6', '3', '9', '2'], dit: '2 fois par tour, 3 tours : 6. Une boucle évite de tout réécrire.' },
    { t: 'ordre', q: 'Ces prénoms, dans l\'ordre du dictionnaire.', items: ['Adam', 'Chloé', 'Lina', 'Noah', 'Zoé'], dit: 'Une fois triés, les noms se retrouvent très vite.' },
    { t: 'choix', q: 'Je pense à un nombre entre 1 et 100. Je réponds « plus grand » ou « plus petit ». Quel premier essai est le plus malin ?', choix: ['50', '1', '99', '10'], dit: '50 : quelle que soit ma réponse, la moitié des nombres disparaît d\'un coup.' },
    { t: 'mot', q: 'Trois amis se serrent tous la main une fois. Combien de poignées de main ?', img: grand('🧒 🧒 🧒'), rep: ['3', 'trois'], dit: '3 : le premier avec les deux autres, puis les deux autres entre eux.' },
    { t: 'choix', q: 'Quel dessin est l\'intrus ?', img: grand('🔺 🔴 🔺 🟦 🔺 🔴'), choix: ['🟦', '🔴', '🔺'], dit: 'Le carré est le seul de sa sorte. Repérer ce qui ne colle pas, c\'est chercher un bug.' },
    { t: 'pixels', q: 'Noircis les cases marquées 1. Dans quelle direction va-t-on ?', lignes: ['00100', '00110', '11111', '00110', '00100'], dit: 'Une flèche vers la droite.' },
    { t: 'choix', q: 'Il y a un bug dans cette recette de tartine. Quelle étape est mal placée ?', img: '<ol class="d-liste"><li>Prendre le pain</li><li>Manger la tartine</li><li>Étaler le choco</li></ol>', choix: ['Manger la tartine', 'Prendre le pain', 'Étaler le choco'], dit: 'On étale avant de manger. Trouver l\'erreur, ça s\'appelle déboguer.' },
    { t: 'robot', q: 'Le grand parcours : prends ton temps.', carte: ['R#...', '.#.#.', '.#.#.', '...#B'], dit: 'Long programme, zéro bug. Bravo !' },
    { t: 'mot', q: 'Lis ce mot à l\'envers, comme dans un miroir.', img: grand('S I R U O S'), rep: ['souris'], dit: 'SOURIS. Celle de l\'ordinateur ou celle du chat ?' },
    { t: 'choix', q: 'Une photo est faite de 10 cases sur 10. Combien de pixels en tout ?', choix: ['100', '20', '10', '1000'], dit: '10 × 10 = 100. Une vraie photo en a des millions.' },
    { t: 'ordre', q: 'Aide la chouette à préparer son jeu vidéo.', items: ['Avoir une idée', 'Dessiner les personnages', 'Écrire le programme', 'Essayer le jeu', 'Corriger les bugs'], dit: 'On essaie avant de corriger : on ne connaît pas encore les bugs !' }
  ];
  /* Ce que le jeu et le test partagent : l'arrivée d'un programme de robot. Un ordre vers un mur ou hors de la carte
     arrête le robot sur place. */
  racine.robot6 = function (carte, ordres) {
    let y = carte.findIndex(l => l.includes('R')), x = carte[y].indexOf('R');
    const pas = { H: [0, -1], B: [0, 1], G: [-1, 0], D: [1, 0] }, trace = [[x, y]];
    for (const o of ordres) {
      const nx = x + pas[o][0], ny = y + pas[o][1], c = (carte[ny] || '')[nx];
      if (!c || c === '#') return { ok: false, choc: true, trace };
      x = nx; y = ny; trace.push([x, y]);
      if (c === 'B') return { ok: true, trace };
    }
    return { ok: false, trace };
  };
  racine.norme6 = s => String(s == null ? '' : s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '').replace(/^(le|la|les|un|une)(?=.{3})/, '');
})(typeof window === 'undefined' ? globalThis : window);
