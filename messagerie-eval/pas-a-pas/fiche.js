/* Messagerie 01 — Évaluation : un mail à mon professeur. DONNÉES seulement ; le moteur est pas-a-pas/blocs.js, en
   mode déclaratif (mode d'emploi : pas-a-pas/MOTEUR.md, « Le mode déclaratif »).
   Une seule étape : la consigne, une situation tirée par élève (« variantes » : le moteur choisit d'après son
   adresse, toujours la même pour lui), cinq gestes sur une seule vue et une case « C'est fait » qui les coche
   ensemble, puis l'écran de fin et ses mots croisés.
   Le mail part dans Outlook : c'est lui qui est coté, sur 5, par le professeur. La page ne corrige rien.
   C'est une évaluation : ni chemin de clics, ni icône, ni raccourci pour les gestes évalués.
   Le nombre de cases est aussi dans pas-a-pas/cours.json (« cases ») : tests/messagerie-eval.cjs compare les deux.
   Une case est enregistrée sous « étape.rang » : en ajouter une se fait à la fin, jamais au milieu. */
const COURS = 'messagerie-1-eval';
const VERSION_PARCOURS = 'v1';
const PRESENTATION = 'missions';
const MODE = 'declaratif';
const ECRAN_LEGER = true;   // la consigne seule : ni « Voir tous les gestes », ni « Un coup de pouce »
const DECOUVERTES = [["✉️", "Mail envoyé"]];
const HORS_SUIVI = 'Aperçu libre : rien n’est transmis au professeur. En classe, ouvre Mes cours avec ton compte scolaire.';
const PROFESSEUR = 'M. Louviaux';
/* Sous les boutons de l'étape, à la place de la phrase du moteur (« le professeur examine ton document »). */
const NOTE_ETAPE = 'Coche « C’est fait » quand ton mail est parti. Ton professeur le reçoit et le lit.';

/* Les trois situations : même forme, même difficulté, un sujet différent. Celle de l'élève se lit dans l'objet de son mail. */
const situation = texte => '<aside class="repere"><h3>📌 Ta situation (elle est inventée)</h3><p>' + texte + '</p></aside>';

const BLOCS = [
 { partie:'Évaluation', titre:'J’écris un mail à mon professeur', court:'Mon mail', min:15, cle:'situation',
   ensembles:[[1,2,3,4,5]],   // les cinq cases sur une seule vue : c'est une consigne d'évaluation, pas un pas à pas
   veux:'Montrer que je sais écrire et envoyer un mail complet, seul.',
   avantTitre:'À lire',
   avant:situation('Tu seras <b>absent vendredi</b>. Tu préviens ton professeur et tu lui demandes ce que tu devras rattraper.'),
   variantes:[
     {avant:situation('Tu veux savoir <b>à quelle date</b> aura lieu la prochaine évaluation. Tu le demandes à ton professeur.')},
     {avant:situation('Tu voudrais rendre ton travail <b>lundi au lieu de vendredi</b>. Tu demandes à ton professeur si c’est possible.')}
   ],
   gestes:[
     'Lis <b>ta situation</b>, dans l’encadré au-dessus.',
     'Ouvre Outlook et écris un <b>mail</b> à ton professeur, ' + PROFESSEUR + '.',
     'Vérifie que ton mail est <b>complet</b> : le destinataire, un objet, une salutation, ton message, une formule pour finir, ta signature (prénom, nom, classe).',
     '<b>Relis</b> ton mail et corrige-le.',
     '<b>Envoie</b> ton mail.'
   ],
   vois:'Mon mail est parti. Mon professeur le lit et le cote sur 5 : les critères sont dans « 📌 Les critères », en bas de la page.',
   coince:['Mon poste bloque : sonne la cloche 🔔, en haut à droite. Ton professeur te dit où continuer.',
           'Je ne sais plus comment faire un geste : c’est ce que l’évaluation mesure. Fais de ton mieux, avec ce que tu sais.'] }
];

const FIN = {
  titre:'Mon mail est parti',
  bouton:'J’ai fini →',
  bulle:'C’est envoyé !',
  texte:'Ton professeur lit ton mail et le cote sur 5.',
  /* Les mots croisés de Messagerie 02, ouverts d'office pour l'élève qui a coché toutes ses cases (MOTEUR.md). */
  motsCroises:'messagerie-2',
  citation:{texte:'Je n’ai fait celle-ci plus longue que parce que je n’ai pas eu le loisir de la faire plus courte.', auteur:'Blaise Pascal',
    source:'Les Provinciales, seizième lettre (1656)',
    lien:'Un message court et clair demande du soin : c’est ce que tu viens de montrer.'}
};
