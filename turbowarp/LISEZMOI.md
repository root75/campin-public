# TurboWarp, hébergé sur le site

Copie construite de l'éditeur TurboWarp (compatible Scratch 3), servie par le site pour que les élèves
codent en blocs sans rien installer ni passer par un service extérieur.

- **Source** : https://github.com/TurboWarp/scratch-gui, commit `de2dbff` (18/12/2026), construit sans modification
  (`npm ci`, puis `NODE_ENV=production npm run build`, dossier `build/`). Seuls `embedtest*.html` ont été retirés.
- **Licence** : GPL-3.0 (voir `LICENSE` dans le dépôt source). Ce fichier indique où se trouve le code source
  correspondant, comme la licence le demande. Les marques Scratch (nom, logo, chat) restent la propriété du MIT :
  ne pas présenter cet outil comme « Scratch ».
- **Ouvrir un projet de départ** : `turbowarp/editor.html?project_url=<adresse du .sb3>`, par exemple
  `https://louviaux.com/campin-public/turbowarp/editor.html?project_url=https://louviaux.com/campin-public/labo-08/squelette-niveau.sb3`.
  Sans `editor.html` (page `index.html`), le projet s'ouvre en mode joueur.
- **Ce qui reste extérieur** : la bibliothèque de lutins, d'arrière-plans et de sons vient de
  `cdn.assets.scratch.mit.edu` (d'où la ligne d'autorisation dans `dns/blocklist.txt`) ; la galerie d'extensions vient
  de `extensions.turbowarp.org`. Un projet .sb3 contient ses propres images et sons : il s'ouvre sans eux.
- **Mettre à jour** : reconstruire depuis le dépôt source et remplacer le dossier en entier, en notant le nouveau commit ici.
