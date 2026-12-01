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
/* Le destinataire est le professeur de la classe de l'élève (Vincent, 01/12/2026 : cours commun, deux professeurs).
   Le moteur donne la classe au rappel <span data-rappel="prof"> ; classe inconnue (aperçu libre) : « ton professeur »,
   sans nom, plutôt qu'un nom faux. Même règle que Messagerie 01 (M1.prof). */
const professeurDe = classe => { const c = String(classe || '').replace(/\s/g, '').toUpperCase(); return /^2E/.test(c) ? 'Mme Michiels' : c ? 'M. Louviaux' : ''; };
const RAPPELS = { prof: (d, ctx) => { const p = professeurDe(ctx.classe); return p ? 'ton professeur, ' + p : ''; } };
/* Sous les boutons de l'étape, à la place de la phrase du moteur (« le professeur examine ton document »). */
const NOTE_ETAPE = 'Coche « C’est fait » quand ton mail est parti. Ton professeur le reçoit et le lit.';

/* La grille, sous la consigne (Vincent, 01/12/2026 : « comme ça, ils savent comment ils sont cotés ») : les cinq
   critères du professeur, un point chacun. Elle dit ce qui est attendu, jamais comment le faire. */
const GRILLE_MAIL = '<aside class="encart grille-mail"><h3>📌 Comment ton mail est coté : sur 5, un point par critère</h3><table>'
  + [['Le destinataire', 'ton mail est arrivé chez ton professeur'],
     ['L’objet', 'un titre court annonce le sujet de ta situation'],
     ['La salutation', 'elle est là, avec sa majuscule et sa virgule'],
     ['Le message', 'il dit ta situation, en phrases complètes, avec majuscules et ponctuation'],
     ['La fin', 'une formule pour finir, puis ton prénom, ton nom et ta classe']]
    .map(([c, t], k) => '<tr><td>' + (k + 1) + '</td><td style="white-space:nowrap"><b>' + c + '</b></td><td>' + t + '</td></tr>').join('') + '</table></aside>';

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
     'Ouvre Outlook et écris un <b>mail</b> à <span data-rappel="prof">ton professeur</span>.',
     'Vérifie que ton mail est <b>complet</b> : le destinataire, un objet, une salutation, ton message, une formule pour finir, ta signature (prénom, nom, classe).',
     '<b>Relis</b> ton mail et corrige-le.',
     '<b>Envoie</b> ton mail.'
   ],
   extra:GRILLE_MAIL,
    vois:'Mon mail est parti. Mon professeur le lit et le cote sur 5, avec la grille sous la consigne.',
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
