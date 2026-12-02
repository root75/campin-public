# Suivi du formatif « Le rat de ville »

**02/12/2026 — les points sous les couleurs (Vincent).** Parents et élèves lisaient mal les lettres et la couleur
seules. La grille garde ses lettres et ses couleurs ; chaque niveau porte son équivalent en points (`points` de chaque
critère de `GRILLE_CRITERES`) : critères ★ sur 6 (A 6, B 4, C 2, D 1), les deux autres sur 4 (A 4, B 3, C 2, D 1),
total sur 20. Quatre A font 20, quatre B 14, quatre C 8, quatre D 4. Sous les cartes, le total des lettres « Moi ».
La couleur ne suit pas la somme (un critère ★ à C reste jaune) : c'est écrit sous la légende. Le Bilan se cote
avec le même barème (sa fiche élève porte les mêmes points). Aucune clé de case ne change.

**27/11/2026 — six étapes, nouvel identifiant `rat-de-ville-6` (Vincent).** Trop d'étapes, trop de choses en haut et
en bas : recopier + structurer, titre + polices, bloc-notes + Mes gestes, vérifier + remettre deviennent chacune une
étape (fusion au chargement, en fin de `fiche.js` : les parties restent écrites séparément). Les cases changent de
numéro, d'où un nouvel identifiant : tout le monde repart proprement, l'ancien suivi en dix étapes reste au Journal
sous `rat-de-ville-formatif` (entrée retirée du catalogue, historique gardé). L'image `attendu.png` (copie d'élève
corrigée, anonyme) est à l'étape 6 et en miniature sur la première page. Garamond vaut EB Garamond.
Les clés de suivi du quiz (`quiz:rat-de-ville-formatif`) ne changent pas.

> **Depuis la migration vers le moteur commun** : cette fiche n'a plus de moteur à elle. `fiche.js` ne contient que
> des données (`BLOCS`, `GRILLE`, `FIN`, mode déclaratif) ; l'affichage, l'enregistrement des cases, la cloche,
> le cadenas et le cours collectif viennent de `pas-a-pas/blocs.js` — mode d'emploi : `pas-a-pas/MOTEUR.md`, section
> « Le mode déclaratif ». `contenu.js` et `pas-a-pas/formatif-prof.js` sont supprimés ; le tableau est le tableau commun.
> Une étape = sa place dans `BLOCS` ; ses cases sont enregistrées sous « étape.rang » et comptées dans
> `pas-a-pas/cours.json`. Les numéros internes d'avant (1, 2, 3, 6, 7, 8, 10, 11, 9) ne servent plus qu'au serveur, pour
> relire les anciennes lignes du Journal. Retirés avec l'ancien moteur : la jauge « missions », le bouton
> « Affichage compact », « Voir toutes les aides ». **La suite de ce fichier décrit l'ancien moteur : historique.**

**02/12/2026 — l'exemple du résultat attendu sous chaque vue, et un seul bouton de retour (Vincent).** « Il faudrait un
exemple du résultat attendu en dessous de chaque étape (voir la première page) » : sous les gestes de chacune des 45 vues,
une petite page blanche montre le document tel qu'il doit être une fois la vue faite, et ce qui vient de changer y est
surligné en jaune. Table `ATTENDUS`, en fin de `fiche.js` (mêmes clés que `BUTS`) ; styles `.attendu-vue` et `.at-…` dans
`index.html`. Pendant la copie (étape 2), des barres grises, jamais le texte ; les réponses de l'élève (choses du repas,
phrases de « Mes gestes ») restent des barres ; rien n'est sélectionnable. Aux vues 6.6 et 6.10, c'est `attendu.png`,
recadrée sur la page 1 puis la page 2. Aucune case ne change : ni Journal, ni `cours.json`, ni Code.gs.
Le même jour, dans le moteur : « ← Geste précédent » et « ← Étape précédente » se confondaient ; il ne reste qu'un bouton,
en bas à gauche, qui recule geste par geste puis passe à l'étape précédente (`pas-a-pas/MOTEUR.md`, « Un seul bouton de retour »).

**30/11/2026 — le but en titre de chaque vue (Vincent).** « Mets le titre centré, en gras et en majuscules », « Passe
à la page suivante pour ton bloc-notes » : chaque vue s'ouvre sur ce qu'on obtient, puis les gestes disent comment.
45 buts dans la table `BUTS`, en fin de `fiche.js` (clé = « étape.rang » de la première case de la vue) ; le moteur les
affiche (`but`, voir `pas-a-pas/MOTEUR.md`). Aucune clé de case ne change. Au passage : l'accord du texte renvoyait à
« l'étape 4 », reste des dix étapes ; c'est l'étape 3.

**25/11/2026 — un geste de sens par vue (Vincent).** 61 cases, 45 vues (`ensembles` de chaque étape) : titre /
strophes / auteur à l'étape 4, sélectionner + Liste à puces à l'étape 6, « Mes gestes » + Liste numérotée à l'étape 7,
trous + phrase dans Docs à l'étape 8, cinq vérifications par zone à l'étape 9, joindre puis rendre à l'étape 10.
Écran léger (`ECRAN_LEGER`), texte à recopier seulement à l'étape 2. Aucune clé de case ne change.

**20/11/2026, suite.** Case 3.3 : accord intermédiaire, le professeur regarde le texte avant la mise en forme
(l'élève continue sans attendre). Étape 10 : la procédure de remise reste lisible avant l'accord, seules les cases
sont grisées ; « Ça coince ? » y parle de Classroom. À la sonnerie, « Ça coince ? » s'ouvre en fenêtre. 61 cases.

**20/11/2026, après-midi — trois temps (Vincent).** L'ancienne étape 9 « Je m'évalue et je remets » devient
**9. Je vérifie mon document** (11 cases : les dix vérifications, puis le voisin) et **10. Je remets mon document**
(7 cases : l'accord, puis la remise) ; l'auto-évaluation « Moi » vient **après** la remise, sur l'écran final
renommé « Je m'évalue ». La case « Ouvre ta grille » a disparu de l'étape 9 : c'est l'écran final qui la porte.
Les cases 9.12 à 9.19 cochées avant ce découpage ne comptent plus (le catalogue en annonce 11).

**20/11/2026 — la remise en détail et l'accord du professeur.** Étape 9 : 19 cases (14 avant). Case 13 = l'accord
(`accord:true`, voir `pas-a-pas/MOTEUR.md`) : l'élève le demande par un bouton, le professeur le donne au tableau
(« ✓ Donner l'accord »), la case se coche seule et ouvre les cases 14 à 19 : ouvrir le devoir ▸ + Ajouter ou créer ▸
Google Drive ▸ son document ▸ Ajouter ▸ vérifier « Vos devoirs » ▸ Rendre le devoir ×2 ▸ vérifier « Remis ».
Le sélecteur s'intitule « Insérer des fichiers avec Google Drive », bouton bleu « Ajouter » (relevé le 20/11/2026).

Entrée du catalogue : `rat-de-ville-formatif`, 9 étapes sur deux périodes (7 du 6/11 au 11/11 ; voir la fin de ce fichier).
Les 45 petites cases (une action ou une vérification par case) déclarent les actions terminées ; elles ne corrigent pas la copie.
Navigation libre, copie par groupes de quatre vers (strophes séparées à l’étape 3) ; grille complète et lettres « Moi » en étape finale (une carte par critère, on clique sur la phrase de son niveau) (bouton 📋). Plus de repère collectif depuis le 4/11 (voir LIVRAISON-RAT.md).
À l’étape 8, chaque partie du bloc-notes dispose d’une explication à déplier :
un élément du festin en exemple, un geste détaillé en exemple et un début de phrase
à compléter. Les productions sont écrites dans Docs ; au moins six gestes restent attendus.
Le signal « Je bloque » reste attaché à l'étape signalée jusqu'au déblocage explicite.

Les fiches papier et la révision `/rat-de-ville/` sont conservées. Le texte à recopier
reste uniquement l’image du papier, cliquable pour l’ouvrir en grand dans un nouvel
onglet et zoomer. Aucune transcription en texte brut ni restriction globale du
copier-coller n’est ajoutée. Le menu des majuscules suit
la vérification de Vincent du 19 octobre : Minuscules/majuscules.

La page publique est un aperçu sans sauvegarde. La sauvegarde scolaire utilise le
Journal existant et confirme chaque écriture côté serveur ; aucun stockage nominatif
sur le poste. Une nouvelle séance ne remet pas ce formatif à zéro. Le repère professeur,
par classe, est indépendant des fiches et du mode séquence collectif.

Les styles reprennent ceux des composants des fiches pas à pas ; le tableau et le
catalogue existants sont réutilisés. Aucun droit d'accès ne vient du catalogue public.

Source consultée le 2 novembre 2026 : dossier Drive fourni, fiche formative DOCX
(modifiée le 13 octobre), PDF de la même fiche et générateur privé `construire_rat.js`.
La grille est transcrite et la fable reste en image, sans modification des exigences.

Installation du serveur et vérifications scolaires restantes :
`campin-pedagogique/outils/pas-a-pas/LIVRAISON-RAT.md`.

## Adaptation du 4 novembre 2026

Chaque étape propose un repère d’observation, le travail dans Docs et une vérification
concrète, avec encouragement lié à la méthode. Modèle visuel des trois zones à
l’étape 6, tableau police/taille à l’étape 7, raccourci d’aide visible et animation
discrète respectant la préférence de mouvement réduit. Aucun nouveau champ élève.
Les neuf étapes, la grille et les exigences
restent identiques. Aucun contrôle ne prétend lire ou corriger le document Docs.

Vérification : essai-rat.js réussi dans Chromium avec services Google simulés ;
affichage mobile examiné. Non publié dans cette session. Le panneau « Le repère de la classe » affiche le titre, le rappel collectif et le
repère d’observation de l’étape choisie par le professeur. Actualisation à
l’ouverture, manuelle et toutes les 30 secondes si le panneau est ouvert et
l’onglet visible. La place personnelle ne change pas. Cette fonction nécessite
la nouvelle version de Code.gs ; un serveur antérieur affiche une indisponibilité
locale au panneau, sans bloquer la fiche.

## Une case par action (4 novembre 2026)

Étape 6 : 7 cases ; étape 9 : 13 cases (10 min), voisin après les lettres « Moi ». 46 cases au lieu de 35 :
`CASES_RAT` de `Code.gs` doit suivre `contenu.js`.

## Document à côté du cours (5 novembre 2026)

Étapes 1 et 5, sous les cases : courte consigne (champ `apres` de `contenu.js`) pour afficher
le cours et le document dans la vue fractionnée de Chrome (clic droit sur l'onglet du document ▸
Ajouter l'onglet à une nouvelle vue fractionnée). Pas de case : `CASES_RAT` ne change pas.
Libellé à vérifier sur un poste de l'école (Chrome en français, version récente requise).
Sous la consigne, une démo repliée « 👀 Regarde comment mettre le cours et mon document côte à
côte » (`Demo.cree('cote', false)`, 4 images, écran Chrome maquetté) ; elle ne se lance qu'à
l'ouverture du volet, pour ne pas tourner en même temps que la démo de l'étape.

## Toutes les animations (5 novembre 2026)

Volet « 👀 Toutes les animations « Regarde comment faire » », avant « Mes boutons » : un bouton
par animation (les 9 étapes + le côte à côte) ; un clic l'affiche dans le volet, sans changer
d'étape ni toucher à la progression. Une seule animation joue à la fois dans le volet.

## Animations sous les cases (6 novembre 2026)

Chaque « 👀 Regarde comment faire » est sous la case qu'il montre (champ `demos` de chaque étape
dans `contenu.js` depuis le 06/11/2026 — auparavant `PAR_CASE` dans `demos.js`) ;
plus de démo d'étape en haut. Aux étapes 1 et 5, la vue fractionnée devient une case (48 cases,
`CASES_RAT = [3, 9, 2, 1, 2, 7, 7, 4, 13]`). Les étapes 4 et 5 se font à la sonnerie et au début
de la période 2, où que l'élève en soit : rappel sur les autres étapes, bouton de reprise à l'étape 5.

## Étapes 4 et 5 retirées : « À la sonnerie » et « Je reprends » (6 novembre 2026)

Fermer et rouvrir ne sont plus des étapes : les élèves ne les faisaient pas au même moment.
- Sous chaque étape, l’encadré **🔔 À la sonnerie, où que j’en sois** (fermer l’onglet, ne pas
  remettre, animation, puis se déconnecter de Windows : touche Windows ▸ son nom ▸ Se déconnecter,
  ajouté le 12/11/2026) et le lien « Je reviens après la sonnerie : je reprends mon document ».
- L’encadré du haut **▶ Je reprends mon travail** est retiré (16/11/2026) : les mêmes gestes sont sous
  chaque étape, dans **▶ Je reprends mon cours**, et chacun reprend à l’étape où il s’est arrêté.
- **7 étapes, 45 cases.** Chaque étape garde son **id** interne (1, 2, 3, 6, 7, 8, 9 dans
  `contenu.js`) : ce sont les clés des cases et du Journal, rien n’est perdu. Le numéro affiché
  est la place (1 à 7). Une ancienne place 4 ou 5 envoie à la première étape non finie.
- Les étapes terminées sont calculées par la fiche et le tableau, depuis les cases.
- Le serveur lit les cases dans `pas-a-pas/cours.json` (`cases`, `criteres`) : la prochaine
  modification des étapes ou des cases ne demande plus de redéployer Code.gs.
- La fiche papier (`construire_rat.js`, 9 étapes) n’est pas modifiée.

## Lecteur commun et format `demos` (6 novembre 2026)

Le lecteur d'animations (scène, curseur, légende, ◀ ▶ Revoir, prefers-reduced-motion) et le volet
« Toutes les animations » sont communs à tous les cours : `pas-a-pas/demo-lecteur.js`, chargé avant
`demos.js`. `demos.js` ne garde que les maquettes (Docs, Drive, Classroom, Chrome) et les images,
rangées par clé : `etape` + l'`id` de l'étape (`etape1`, `etape2`, `etape3`, `etape6` à `etape9`),
puis `fermer`, `retrouver` et `cote`. Le placement sous les cases est au **même format que le moteur
commun** `blocs.js` : dans `contenu.js`, chaque étape porte par exemple
`"demos": { "1": ["etape1", [0, 1, 2]], "3": ["cote", [0, 1, 2, 3]] }` (case N, à partir de 1 →
animation, numéros des images). Les images 1 à 8 de la dernière étape vont sous sa case 13 (remise).
Les encadrés « À la sonnerie » et « Je reprends » ouvrent `fermer` et `retrouver` par leur nom.

Le Rat garde son propre `fiche.js` : cases enregistrées une à une (`suiviFormatif`), navigation
libre, grille « Moi » en étape finale, encadrés de sonnerie et de reprise. `blocs.js` est un
parcours linéaire (bloc validé → bloc suivant, `noter`) : y passer changerait ce que voient les
élèves. Différence assumée avec `blocs.js` : cocher une case n'ouvre pas l'animation suivante ;
l'étape est redessinée et l'animation ouverte reste où elle est.

## Revenir à une image d'une animation (9 novembre 2026)

Sous chaque animation, les points sont devenus des **numéros cliquables** (1, 2, 3…) : un clic
arrête l'animation et ramène à cette image, avec sa légende et l'écran maquetté (curseur sur la
cible). Survoler un numéro affiche la légende en infobulle. Le changement est dans le lecteur
commun `pas-a-pas/demo-lecteur.js` : il vaut pour tous les cours qui l'utilisent (Python, Labo 07,
Se connecter), dont les feuilles de style ont reçu le même style de numéros.

## Pastilles d'étape toujours cliquables (9 novembre 2026)

Les pastilles 1 à 7 (et 📋) ne sont plus désactivées pendant l'enregistrement d'une case : avec
Apps Script, chaque case les bloquait 1 à 2 s sans signe visible, et indéfiniment si le serveur ne
répondait pas. Un clic affiche l'étape tout de suite ; la place est enregistrée dès que le serveur
est libre (`va()` dans `fiche.js`). Les boutons « Étape précédente / suivante », « ← Étape 7 » et
« C’est fait : je reprends » passent par le même chemin. Au survol : main et léger grossissement.

## Limiteur de cloche (9 novembre 2026)

Au plus 3 sonneries par heure glissante. **Un clic sur 🔔 sonne, tout de suite** (17 novembre 2026) :
plus de question « As-tu demandé à ton voisin ? » ni de bouton par motif. Les élèves ouvraient le
panneau, ne cliquaient pas sur le motif et croyaient la cloche active. (Jusqu'au 14 novembre 2026,
trois cases à cocher précédaient la sonnerie ; beaucoup d'élèves ne sonnaient plus.) Le serveur
refuse la 4e sonnerie : la cloche s'éteint, passe en pointillés et un panneau donne l'heure de la
prochaine sonnerie possible. Le compte vient du serveur (`cloches`, `clocheLibre`) ; en aperçu, il
est tenu dans la page ouverte. Se débloquer ne compte pas et ne demande rien. Le tableau du
professeur lit encore le motif des anciennes sonneries ; les nouvelles s'affichent « aide ».
Détails et déploiement : `campin-pedagogique/outils/pas-a-pas/LIVRAISON-RAT.md`.

Depuis le même jour, le panneau et le compte sont du **code commun** : `pas-a-pas/cloche.js`, aussi
utilisé par `blocs.js` (Python 1 à 3, Labo 07, Messagerie 2) et Messagerie 01. Le serveur applique la
même règle à tous les cours (`verifieCloche_` dans Code.gs).

## Texte à trous à l’étape « Mon bloc-notes » (11 novembre 2026)

Constat de Vincent : les élèves butent sur « Mes gestes » et sur la phrase (ils écrivent « j’ai mis
l’auteur », pas ce qu’ils ont sélectionné ni le bouton). Sous ces deux cases, un texte à trous
d’entraînement (champ `trous` de l’étape 8 dans `contenu.js`, fonction `trous()` de `fiche.js`) :
banque de mots avec pièges, trois variantes, une tirée au hasard à l’ouverture de la page. Il est
corrigé **dans la page** : ni enregistré, ni coté, il ne bloque pas la case. Pas de case en plus :
`cases` de `pas-a-pas/cours.json` et `Code.gs` ne changent pas. L’écriture reste dans Docs.
Fiche prof : `campin-pedagogique/cours/s1-fmttn/sequences/03-eval-bilan-mise-en-forme/PROF-rat-de-ville.md`.

## Le bloc-notes en trois étapes (11 novembre 2026)

Demande de Vincent : puces, gestes et phrase dans une seule étape, c’était trop, et six gestes à
écrire seul aussi. L’ancienne étape 8 devient trois étapes — **9 étapes, 53 cases** :
- **id 8** « Mon bloc-notes : la liste à puces » (2 cases) ;
- **id 10** « Mes gestes : la liste numérotée » (8 cases) : « Mes gestes », puis six gestes, un par
  case, chacun avec sa phrase à trous (une seule variante : le geste est le même pour tous ; la
  banque est mélangée) à recopier dans Docs, puis Liste numérotée ;
- **id 11** « Ma phrase : j’explique » (2 cases) : texte à trous (trois variantes), puis la phrase dans Docs.

L’id 9 (remise) ne change pas. Les anciennes clés `8.3` et `8.4` du Journal ne sont plus lues : un
élève qui les avait cochées retrouve les étapes 10 et 11 à faire. `cases` de `pas-a-pas/cours.json`
suit ; pas de redéploiement de `Code.gs`. Animations : `etape8`, `etape10`, `etape11` dans `demos.js`.

## Le texte à écrire dans un encadré (11 novembre 2026)

Demande de Vincent : ce que l’élève tape tel quel (« Mon bloc-notes », « Mes gestes », le nom du
document, l’auteur) s’affiche à la ligne, dans un encadré. Dans une action de `contenu.js`, on
l’écrit entre doubles crochets : `"j’écris : [[Mon bloc-notes]]"` ; `fiche.js` en fait un
`span.a-ecrire`. Le point final de la phrase n’est pas dans l’encadré : l’élève ne le recopie pas.
Le tableau du professeur (`pas-a-pas/formatif-prof.js`) affiche le même texte entre guillemets.

## L'accord du professeur avant la remise (17 novembre 2026)

Étape 9 : 14 cases au lieu de 13. La case 13 demande de cliquer sur « J'attends de l'aide » et d'attendre l'accord du
professeur ; la remise devient la case 14, avec un volet « Où est le devoir dans Classroom ? » et la capture réelle
(`capture-devoir-classroom.png`, relevée par Vincent). L'animation « Regarde comment faire » suit la case 14 et porte le
vrai titre du devoir. Une case 13 cochée avant ce jour voulait dire « remis » : elle s'affiche maintenant comme
« accord demandé », et la case 14 est à recocher.
