/* Messagerie 02, version 1re — démo animée « Regarde comment faire » : seulement la liste d'images.
   Les vues (Outlook, Chrome) sont communes à tous les cours : pas-a-pas/demos-communs.js, chargé avant ce fichier
   avec le lecteur pas-a-pas/demo-lecteur.js. Fichier et message fictifs ; rien n'est enregistré. */
const Demo = (() => {
  const LU = { vue: 'ol-lu', objet: 'Cinq questions pour toi', de: 'Ton professeur <prof@arcampin.be>', fichier: 'Cinq questions.docx', texte: 'Bonjour, lis le document joint et réponds à deux de ses questions.' };

  const DEMOS = {
    apercu: { titre: 'Lire la pièce jointe dans l’aperçu', images: [
      { ...LU, cible: 'carte', legende: 'Je passe la souris sur la carte du fichier, sous l’objet du message.' },
      { ...LU, survol: 1, cible: 'fleche', legende: 'Une petite flèche ▾ apparaît à droite de la carte : je clique dessus.' },
      { ...LU, survol: 1, menu: 1, hi: 'Aperçu', cible: 'item-Aperçu', ok: 1, legende: 'Un menu s’ouvre : je clique sur « Aperçu ». Le document s’affiche, je peux le lire.' }
    ] }
  };

  return DemoLecteur.lecteur({ demos: DEMOS, ecran: DemosCommuns.ecran, pas: 3200 });
})();
