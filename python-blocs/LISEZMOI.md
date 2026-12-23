# Des blocs au Python

`atelier/` : l'élève assemble des blocs et voit, ligne par ligne, le Python qu'il écrira ensuite dans Thonny. Sept missions
sur les notions de Python 01 à 03 (print, variables, calcul, input, int), puis l'atelier libre. Pour les 3e.
Un clic sur un bloc montre sa ligne, un clic sur une ligne montre son bloc.

- **Deux séries** : l'adresse nue (Python 01 à 03) et `atelier/?serie=si` (Python 04 : comparer, si, la ligne décalée, sinon ; six missions).
  La seconde n'est liée nulle part : elle attend que la classe ait vu le if.
- **L'élève qui coince** : « Un indice » donne la piste en mots ; après deux essais ratés, « Encore un indice » montre le Python à
  obtenir, les blocs restant à trouver. Un bloc gris (pas accroché), un trou ou un « si » vide sont dits en clair.
- **Où l'élève le trouve** : Révisions ▸ carte Python 03 ▸ « Des blocs au Python » (`revisions/revisions.json`). `atelier/#m=5` ouvre directement la mission 5.
- **Missions** : `atelier/missions.js`. Une mission = une consigne, ses blocs, un indice, des essais et ce qu'ils doivent afficher.
- **Blocs et traduction en Python** : `atelier/atelier.js`. Un bloc d'instruction = une ligne de Python, toujours.
- **Exécution** : le vrai Python du site (`python-moteur/`, par `pas-a-pas/python-editeur.js`).
- **Travail gardé** dans le navigateur de l'élève (profil Chrome), rien n'est envoyé au serveur.
- **`blockly/`** : [Blockly](https://github.com/RaspberryPiFoundation/blockly) 13.5.1, licence Apache-2.0 (voir `LICENSE`), servi ici
  pour ne rien demander au filtre de l'école. Mettre à jour : `npm pack blockly@<version>`, recopier `blockly_compressed.js`,
  `msg/fr.js`, `media/` et `LICENSE`, puis changer le numéro ici.
- **Vérifier** : `node tests/python-blocs.cjs` (missions) et `node outils/essai-python-blocs.cjs` (l'atelier joué dans Chromium).
