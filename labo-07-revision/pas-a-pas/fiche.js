/* Labo 07 — Révision avant l'interro. DONNÉES seulement ; le moteur est pas-a-pas/blocs.js, en mode déclaratif
   (mode d'emploi : pas-a-pas/MOTEUR.md, « Le mode déclaratif »).
   La révision se fait ensemble, au tableau : le cours collectif « labo-07-revision » de pas-a-pas/sequences.json
   (l'écran « Aujourd'hui », les douze questions de la feuille de révision, une à la fois, puis « Place à l'interro »).
   Cette fiche est ce que le poste affiche hors du cours collectif : une seule étape, trois gestes pour revoir seul,
   puis l'écran de fin et ses mots croisés. Rien n'est coté.
   Le nombre de cases est aussi dans pas-a-pas/cours.json (« cases ») : tests/labo-07-revision.cjs compare les deux.
   Une case est enregistrée sous « étape.rang » : en ajouter une se fait à la fin, jamais au milieu. */
const COURS = 'labo-07-revision';
const VERSION_PARCOURS = 'v1';
const PRESENTATION = 'missions';
const MODE = 'declaratif';
const ECRAN_LEGER = true;   // la consigne seule : ni « Voir tous les gestes », ni « Un coup de pouce »
const DECOUVERTES = [["🧰", "Révision faite"]];
const HORS_SUIVI = 'Aperçu libre : rien n’est transmis au professeur. En classe, ouvre Mes cours avec ton compte scolaire.';
/* Sous les boutons de l'étape, à la place de la phrase du moteur (« le professeur examine ton document »). */
const NOTE_ETAPE = 'Coche « C’est fait » quand tu as tout revu. Rien n’est coté.';
const lien = (url, texte) => '<a href="https://root75.github.io/campin-public/' + url + '" target="_blank" rel="noopener">' + texte + '</a>';

const BLOCS = [
 { partie:'Révision', titre:'Je revois le Labo 07 avant l’interro', court:'Je révise', min:10,
   ensembles:[[1,2,3]],   // les trois cases sur une seule vue
   veux:'Revoir l’essentiel du Labo 07 : la machine, Windows, les applications, les fichiers et le dépannage.',
   gestes:[
     'Ouvre ' + lien('labo-07/je-retiens.html', '« Je retiens »') + ' et réponds aux <b>trois situations</b>, sans aide.',
     '<b>Relis</b> la synthèse, sous les trois situations.',
     'Reprends le <b>quiz</b> de ta feuille de révision : cache le corrigé, puis compare.'
   ],
   vois:'Je sais expliquer chaque réponse avec un exemple, un geste ou un indice.',
   coince:['Je n’ai pas ma feuille de révision : la même est en ligne, dans « Je retiens » ▸ « La version papier ».',
           'Une réponse du quiz m’étonne : relis la partie du « Je retiens » qui en parle, puis demande à ton voisin de te l’expliquer.'] }
];

const FIN = {
  titre:'Ma révision est faite',
  bouton:'J’ai fini →',
  bulle:'Prêt pour l’interro !',
  texte:'Il te reste du temps ? Les mots croisés du Labo 07 sont juste en dessous.',
  /* Les mots croisés du Labo 07, ouverts d'office pour l'élève qui a coché toutes ses cases (MOTEUR.md). */
  motsCroises:'labo-07',
  citation:{texte:'Car ce n’est pas assez d’avoir l’esprit bon, mais le principal est de l’appliquer bien.', auteur:'René Descartes',
    source:'Discours de la méthode, première partie (1637)',
    lien:'Savoir, c’est aussi savoir expliquer : un exemple, un geste, un indice.'}
};
