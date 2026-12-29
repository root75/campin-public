/* Messagerie 01, version 1re — démo animée « Regarde comment faire » : seulement la liste d'images. Les vues d'Outlook
   sont communes (pas-a-pas/demos-communs.js), le lecteur aussi (pas-a-pas/demo-lecteur.js). Personnes fictives. */
const Demo = (() => {
  const REDAC = { vue: 'ol-redac' }, PROF = 'M. Dupont';
  const DEMOS = {
    nouveau: { titre: 'Écrire à mon professeur', images: [
      { vue: 'ol-accueil', cible: 'nouveau', legende: 'Onglet Accueil : je clique sur le bouton bleu « Nouveau message » (touche N).' },
      { ...REDAC, cible: 'ligne-a', legende: 'Un nouveau message s’ouvre. Je clique dans la ligne À.' },
      { ...REDAC, dans: 'a', tape: 'dupont', props: [[PROF + ' · dupont@arcampin.be', 'prop-a', 1], [PROF + ' · Externe']], cible: 'prop-a', legende: 'Je tape le nom de mon professeur. Je clique sur la ligne qui finit par @arcampin.be.' },
      { ...REDAC, a: [PROF], cible: 'objet', legende: 'Mon professeur est dans À. Je clique dans « Ajouter un objet ».' },
      { ...REDAC, a: [PROF], objet: 'Ma saison préférée', cible: 'objet', ok: 1, legende: 'J’écris mon objet. Ensuite, je colle mon texte dans la grande zone, en dessous.' }
    ] }
  };
  return DemoLecteur.lecteur({ demos: DEMOS, ecran: DemosCommuns.ecran, pas: 3200 });
})();
