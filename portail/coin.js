(() => {
/* « Le coin du jour » du portail (Vincent, 06/12/2026 : « quelque chose qui tourne »). Un seul panneau, qui change
   chaque jour et pas pendant qu'on le regarde : un jour « Le savais-tu ? », le lendemain une citation, le surlendemain
   un jour de l'histoire du numérique, et ainsi de suite, week-end compris. Toute la classe voit le même ce jour-là :
   on peut en parler. Le jour exact d'un fait de l'histoire du numérique, c'est lui qui passe devant.
   Sources relues le 06/12/2026 : les citations sur Wikiquote (fr ou en, traduites ici), les dates sur Wikipédia (en).
   « Le savais-tu ? » : écrit par Claude, à relire par Vincent. Rien n'est envoyé ni enregistré. */

const SAVAIS = [
  "Le mot « ordinateur » a été proposé en 1955 par un professeur de latin, Jacques Perret, à qui IBM cherchait un nom français.",
  "Vers 1947, des ingénieurs ont trouvé un vrai papillon de nuit coincé dans un ordinateur, le Mark II : on parle depuis de « bug ».",
  "Python ne doit pas son nom au serpent, mais à une troupe d'humoristes anglais, les Monty Python.",
  "Le mot « spam » vient lui aussi des Monty Python : un sketch où tout le monde répète « spam » jusqu'à couvrir la conversation.",
  "Le premier site web de l'histoire, créé au CERN, est toujours en ligne : info.cern.ch.",
  "Le premier SMS, envoyé en 1992, disait « Merry Christmas ».",
  "« Emoji » vient du japonais : « e » (image) et « moji » (caractère). Rien à voir avec « émotion » !",
  "En néerlandais, le @ s'appelle « apenstaartje » : la petite queue de singe. En français : l'arobase.",
  "Le QR code a été inventé au Japon en 1994 pour suivre des pièces de voitures dans une usine.",
  "La première souris d'ordinateur, inventée par Douglas Engelbart, était une petite boîte en bois.",
  "Le premier disque dur d'IBM, en 1956, pesait près d'une tonne et contenait environ 5 millions de caractères.",
  "Un ordinateur ne connaît que deux chiffres, 0 et 1. Huit de ces chiffres (huit bits) font un octet.",
  "L'icône « Enregistrer » représente une disquette, un support que presque plus personne n'a jamais vu.",
  "Ada Lovelace a écrit en 1843 ce qu'on considère souvent comme le premier programme informatique.",
  "Le clavier belge n'est pas le clavier français : @, # et quelques signes n'y sont pas à la même place.",
  "Ctrl + Z annule ta dernière action. Ctrl + Y la refait.",
  "Ctrl + Shift + T rouvre l'onglet que tu viens de fermer par erreur.",
  "Windows + L verrouille l'ordinateur en un geste quand tu quittes ta place.",
  "Le signe # s'appelle un croisillon ; sur les réseaux sociaux, on parle de « hashtag ».",
  "Le nom « Wi-Fi » a été inventé par une agence de publicité : il ne veut rien dire de précis."
];

// [citation, auteur, œuvre ou date] : relues sur Wikiquote le 06/12/2026.
const CITATIONS = [
  ["Hâtez-vous lentement, et, sans perdre courage, vingt fois sur le métier remettez votre ouvrage.", "Nicolas Boileau", "L'Art poétique, 1674"],
  ["Patience et longueur de temps font plus que force ni que rage.", "Jean de La Fontaine", "Le Lion et le Rat"],
  ["Il faut cultiver notre jardin.", "Voltaire", "Candide, 1759"],
  ["Plutôt la tête bien faite que bien pleine.", "Montaigne", "Essais"],
  ["Science sans conscience n'est que ruine de l'âme.", "François Rabelais", "Pantagruel"],
  ["Je n'ai fait celle-ci plus longue que parce que je n'ai pas eu le loisir de la faire plus courte.", "Blaise Pascal", "Les Provinciales"],
  ["On ne voit bien qu'avec le cœur. L'essentiel est invisible pour les yeux.", "Antoine de Saint-Exupéry", "Le Petit Prince"],
  ["Tu deviens responsable pour toujours de ce que tu as apprivoisé.", "Antoine de Saint-Exupéry", "Le Petit Prince"],
  ["Les grandes personnes ne comprennent jamais rien toutes seules, et c'est fatigant, pour les enfants, de toujours et toujours leur donner des explications.", "Antoine de Saint-Exupéry", "Le Petit Prince"],
  ["L'avenir, tu n'as point à le prévoir mais à le permettre.", "Antoine de Saint-Exupéry", "Citadelle"],
  ["L'imagination est plus importante que le savoir.", "Albert Einstein", "1929"],
  ["Dans la vie, rien n'est à craindre, tout est à comprendre.", "Marie Curie", ""],
  ["Le génie est fait d'un pour cent d'inspiration et de quatre-vingt-dix-neuf pour cent de transpiration.", "Thomas Edison", ""],
  ["Quand bien nous pourrions être savants du savoir d'autrui, au moins sages ne pouvons-nous être que de notre sagesse.", "Montaigne", "Essais"],
  ["Nous ne voyons pas très loin devant nous, mais nous voyons qu'il y a beaucoup à faire.", "Alan Turing", "1950"],
  ["Il est plus facile de demander pardon que d'obtenir la permission.", "Grace Hopper", "1986"],
  ["La machine analytique peut faire tout ce que nous savons lui ordonner de faire.", "Ada Lovelace", "1843"],
  // Ajoutées le 07/12/2026.
  ["Déjà essayé. Déjà échoué. Peu importe. Essaie encore. Échoue encore. Échoue mieux.", "Samuel Beckett", "Cap au pire, 1983"],
  ["Ce n'est pas parce que les choses sont difficiles que nous n'osons pas, c'est parce que nous n'osons pas qu'elles sont difficiles.", "Sénèque", "Lettres à Lucilius"],
  // Ajoutées le 16/12/2026 (Vincent : « au tableau + liste vérifiée ») : relues sur Wikiquote (fr ou en, traduites ici),
  // les fables de La Fontaine sur Wikisource. Les deux « souvent attribué à …, sans preuve » sont retirées : plus aucune
  // phrase sans auteur prouvé.
  ["Rien ne sert de courir ; il faut partir à point.", "Jean de La Fontaine", "Le Lièvre et la Tortue"],
  ["On a souvent besoin d'un plus petit que soi.", "Jean de La Fontaine", "Le Lion et le Rat"],
  ["Ce que l'on conçoit bien s'énonce clairement, et les mots pour le dire arrivent aisément.", "Nicolas Boileau", "L'Art poétique, 1674"],
  ["À vaincre sans péril, on triomphe sans gloire.", "Pierre Corneille", "Le Cid, 1637"],
  ["Aux âmes bien nées, la valeur n'attend point le nombre des années.", "Pierre Corneille", "Le Cid, 1637"],
  ["L'homme n'est qu'un roseau, le plus faible de la nature ; mais c'est un roseau pensant.", "Blaise Pascal", "Pensées"],
  ["Qui craint de souffrir souffre déjà de ce qu'il craint.", "Montaigne", "Essais"],
  ["Il faut manger pour vivre et non pas vivre pour manger.", "Molière", "L'Avare, 1668"],
  ["Étudier sans réfléchir est vain, mais réfléchir sans apprendre est dangereux.", "Confucius", "Entretiens"],
  ["L'honnête homme est lent à la parole et prompt à l'action.", "Confucius", "Entretiens"],
  ["Penser par soi-même.", "Emmanuel Kant", "Critique de la faculté de juger, 1790"],
  ["La vraie générosité envers l'avenir consiste à tout donner au présent.", "Albert Camus", "L'Homme révolté, 1951"],
  ["Mal nommer un objet, c'est ajouter au malheur de ce monde.", "Albert Camus", "1944"],
  ["L'expérience, c'est le nom que chacun donne à ses erreurs.", "Oscar Wilde", "L'Éventail de Lady Windermere, 1892"],
  ["La vie, c'est comme une bicyclette : pour garder l'équilibre, il faut avancer.", "Albert Einstein", "lettre à son fils, 1930"],
  ["Nous devons tous apprendre à vivre ensemble comme des frères, sinon nous périrons ensemble comme des idiots.", "Martin Luther King", "1965"],
  ["L'éducation est l'arme la plus puissante qu'on puisse utiliser pour changer le monde.", "Nelson Mandela", "2003"],
  ["La meilleure façon de prédire l'avenir, c'est de l'inventer.", "Alan Kay", "1971"],
  ["La simplicité est la condition de la fiabilité.", "Edsger Dijkstra", "1975"],
  ["Parler ne coûte rien. Montre-moi le code.", "Linus Torvalds", "2000"],
  ["C'est pour tout le monde.", "Tim Berners-Lee, inventeur du Web", "2012"]
];

// [mois (1-12), jour, année, ce qui s'est passé] : relus sur Wikipédia le 06/12/2026.
const JOURS = [
  [9, 4, 1998, "Deux étudiants, Larry Page et Sergey Brin, fondent l'entreprise Google."],
  [9, 17, 1991, "Linus Torvalds publie la toute première version de Linux, un système que des milliers de bénévoles améliorent depuis."],
  [10, 4, 1957, "Spoutnik 1, le premier satellite artificiel, est lancé autour de la Terre."],
  [11, 20, 1985, "Microsoft sort Windows 1.0."],
  [12, 9, 1968, "Douglas Engelbart montre pour la première fois en public une souris d'ordinateur."],
  [12, 9, 1906, "Naissance de Grace Hopper, pionnière de la programmation."],
  [12, 10, 1815, "Naissance d'Ada Lovelace, souvent présentée comme la première programmeuse."],
  [1, 9, 2007, "Steve Jobs présente le premier iPhone."],
  [1, 15, 2001, "Naissance de Wikipédia, l'encyclopédie que chacun peut écrire."],
  [1, 24, 1984, "Apple met en vente le premier Macintosh."],
  [2, 4, 2004, "Mark Zuckerberg lance Facebook, d'abord pour les étudiants de son université."],
  [2, 14, 2005, "Trois amis fondent YouTube."],
  [4, 1, 1976, "Steve Jobs et Steve Wozniak fondent Apple."],
  [4, 1, 2004, "Google annonce Gmail. Beaucoup ont cru à un poisson d'avril."],
  [4, 4, 1975, "Bill Gates et Paul Allen fondent Microsoft."],
  [4, 30, 1993, "Le CERN offre le Web à tout le monde : chacun peut l'utiliser sans rien payer."],
  [6, 23, 1912, "Naissance d'Alan Turing, l'un des pères de l'informatique."]
];
const MOIS = ["janvier","février","mars","avril","mai","juin","juillet","août","septembre","octobre","novembre","décembre"];
/* La citation a sa propre place, chaque jour, sous « Bonjour » (Vincent, 07/12/2026 : l'accueil avant le cours) :
   le coin du jour alterne donc « Le savais-tu ? » et l'histoire du numérique. */
const ORDRE = ["savais", "jour"];

/* ----- Ce qui se calcule sans page (vérifié par tests/coin.cjs). ----- */
/** Le rang du jour : le nombre de jours depuis le lundi 31/08/2026, week-end compris (comme activite.js). */
function rangJour(d){ return Math.round((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(2026, 7, 31)) / 864e5); }
const mod = (a, n) => ((a % n) + n) % n;
/** Le fait du numérique : celui du jour s'il existe, sinon le plus récent avant aujourd'hui dans l'année. */
function jourDe(d){
  const cle = x => x[0] * 100 + x[1], auj = (d.getMonth() + 1) * 100 + d.getDate();
  const exacts = JOURS.filter(x => cle(x) === auj);
  if(exacts.length) return { fait: exacts[mod(d.getFullYear(), exacts.length)], exact: true };
  const avant = JOURS.filter(x => cle(x) < auj).sort((a, b) => cle(b) - cle(a));
  const fait = avant[0] || JOURS.slice().sort((a, b) => cle(b) - cle(a))[0];
  return { fait, exact: false };
}
/** Ce que le panneau montre ce jour-là : { genre, titre, texte, source }. */
function coinDu(d){
  const r = rangJour(d), j = jourDe(d);
  const genre = j.exact ? "jour" : ORDRE[mod(r, ORDRE.length)], tour = Math.floor(r / ORDRE.length);
  if(genre === "savais") return { genre, titre: "💡 Le savais-tu ?", texte: SAVAIS[mod(tour, SAVAIS.length)], source: "" };
  if(genre === "citation"){
    const [c, qui, ou] = CITATIONS[mod(tour, CITATIONS.length)];
    return { genre, titre: "💬 La phrase du jour", texte: "« " + c + " »", source: qui + (ou ? ", " + ou : "") };
  }
  const [m, jj, an, quoi] = j.fait, ans = d.getFullYear() - an - ((d.getMonth() + 1) * 100 + d.getDate() < m * 100 + jj ? 1 : 0);
  return { genre, titre: j.exact ? "📅 Ce jour-là, il y a " + ans + " ans" : "📅 Un jour dans l'histoire du numérique",
    texte: "Le " + (jj === 1 ? "1er" : jj) + " " + MOIS[m - 1] + " " + an + " : " + quoi, source: "" };
}
/** La phrase du jour, en haut du portail : { texte, source }, la même pour toute la classe ce jour-là. */
function phraseDu(d){
  const [c, qui, ou] = CITATIONS[mod(rangJour(d), CITATIONS.length)];
  return { texte: "« " + c + " »", source: qui + (ou ? ", " + ou : "") };
}
globalThis.CoinEssai = { rangJour, jourDe, coinDu, phraseDu, SAVAIS, CITATIONS, JOURS };

/* ----- La page. ----- */
if(typeof document === "undefined") return;
const $ = id => document.getElementById(id);
if($("phrase")){
  const p = phraseDu(new Date());
  $("phrase-texte").textContent = p.texte; $("phrase-source").textContent = "— " + p.source; $("phrase").hidden = false;
}
if(!$("coin")) return;
const c = coinDu(new Date());
$("coin-h").textContent = c.titre;
$("coin-texte").textContent = c.texte;
$("coin-source").textContent = c.source ? "— " + c.source : "";
$("coin-source").hidden = !c.source;
$("coin").dataset.genre = c.genre;
$("coin").hidden = false;
})();
