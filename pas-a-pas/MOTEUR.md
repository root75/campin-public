# Le moteur pas à pas — créer un cours

Un cours = **des données**. L'affichage, les preuves, le suivi professeur, la cloche 🔔, la reprise sur
un autre poste, l'humeur, l'avis et la phrase de fin sont faits par le moteur commun
[`blocs.js`](blocs.js). Utilisé par **tous les cours** : Python 1 à 4, le Labo 07, les Messageries 01 à 03, et le Rat de ville
(mode déclaratif, plus bas). La Messagerie 01 y est depuis le 16/11/2026 (état partagé entre les blocs, plus bas).
Le mode séquence est commun lui aussi : [`sequence-eleve.js`](sequence-eleve.js) ; une fiche lui passe ses champs
facultatifs par `const SEQUENCE = { contenus:true, classe:'…' }` (décrits en tête de ce fichier).

## Créer un cours en remplissant une fiche

Le chemin court pour un nouveau cours : **une fiche de séquence**, un seul fichier à remplir, sans toucher au moteur.

```bash
cp pas-a-pas/modele/sequence.json <dossier>/pas-a-pas/sequence.json     # puis le remplir
node outils/nouveau-cours.cjs <dossier>/pas-a-pas/sequence.json --controle   # contrôle seul, n'écrit rien
node outils/nouveau-cours.cjs <dossier>/pas-a-pas/sequence.json              # écrit le cours
node outils/verifier-cours.cjs <id>                                          # l'ouvre étape par étape
```

| Rubrique de la fiche | Ce qu'elle donne |
|---|---|
| `id`, `dossier`, `titre`, `surtitre`, `accueil`, `mascotte`, `reperes` | la page du cours (`index.html`, tirée de `modele/index.html`) et son entrée au catalogue |
| `etapes` : `partie`, `titre`, `min`, `but`, `observe` (facultatif), `gestes`, `coince`, `preuve` | les blocs de `fiche.js` |
| `preuve` = `{ q, champs:[{cle, nom, max, exemple, pourcent}] }` | **des champs qui prouvent le geste** (l'élève recopie ce qu'il lit à son écran ; gardé, non corrigé) |
| `preuve` = trois versions `qcm`, `saisie` ou `trous` | une question en trois versions (règle anti-recopie). Toutes les étapes ont une question : tirée et corrigée **par le serveur** (`preuves.json`). Une étape au moins se prouve par des champs : tirée de l'adresse de l'élève et corrigée **dans la page**, sans fichier de preuves — avec lui, `Code.gs` n'accepte un « juste » que de sa propre correction, et l'étape à champs ne serait jamais comptée |
| `moi` | l'auto-évaluation de fin (`GRILLE`, et `criteres` au catalogue) |
| `fin` | l'écran de fin, avec sa citation |
| `essentiel`, `quiz` | la page « je révise » du cours : `revisions/je-revise/?cours=<id>` (page commune, lit `revision.json`) |
| `mots_croises` | la grille du cours dans `mots-croises/grilles.json` |

La commande **contrôle la fiche avant d'écrire** et refuse, avec la raison : une preuve qui n'a pas trois versions du
même type, une étape sans « Ça coince ? » ou de plus de six gestes, un geste sans mot-clé en gras, une consigne qui
demande une photo, « je lève la main », pas d'auto-évaluation, pas de citation. Elle signale « à relire » : un nom de
touche en français, un nom de classe ou une date, l'absence de quiz ou de mots croisés. Elle inscrit le cours au
catalogue, aux révisions (avec la ligne de secours de `revisions/index.html`) et aux mots croisés.

**La fiche reste la seule source** : pour changer le cours, changer `sequence.json` et relancer la commande, qui
réécrit ses fichiers à l'identique près. Elle n'écrase jamais un fichier écrit à la main. Un cours qui demande plus
que la fiche ne sait dire (un simulateur, une rédaction contrôlée, du Python) s'écrit comme avant, ci-dessous ; ce
qui manque à la fiche s'ajoute à la commande, jamais dans un cours. Contrôle : `tests/nouveau-cours.cjs`, le
travail « cours » des PR (génère le modèle puis l'ouvre dans Chromium), et devant le vrai `Code.gs`
`campin-pedagogique/outils/pas-a-pas/essai-cours-genere.cjs` (les deux façons de corriger).

## Les quatre fichiers d'un cours

| Fichier | Rôle | Départ |
|---|---|---|
| `<dossier>/pas-a-pas/index.html` | la page : titre, aide-mémoire, styles propres | copie de [`modele/index.html`](modele/index.html), six « À REMPLACER » |
| `<dossier>/pas-a-pas/fiche.js` | les blocs | copie de [`modele/fiche.js`](modele/fiche.js) |
| `<dossier>/pas-a-pas/preuves.json` | les questions corrigées par le serveur (facultatif) | [`messagerie-2/pas-a-pas/preuves.json`](../messagerie-2/pas-a-pas/preuves.json) |
| [`cours.json`](cours.json) | une entrée : id, titre, chemin, nombre d'étapes, `preuves` | voir [CATALOGUE.md](CATALOGUE.md) |

Les styles communs sont dans [`fiche.css`](fiche.css) (puis [`python-missions.css`](python-missions.css) pour le style « missions ») :
la page les charge par leur adresse absolue et ne garde dans son `<style>` que ce qui lui est propre (`tests/styles-communs.cjs`).

Puis, si le cours a un moment collectif : son conducteur dans [`sequences.json`](sequences.json).
Champ facultatif `rappel` : l'adresse d'une page à projeter en début de cours ; le tableau en met le lien en haut du
cours collectif. Le bouton « Répéter sans les élèves » du tableau joue le conducteur sur le seul poste du professeur,
sans séance : rien n'est envoyé, les réponses sont fictives.
**Méthode « je fais, la page constate, bravo »** (Vie en ligne 01, à l'essai : Vincent, 23/11/2026). Au choix de la
fiche, présentation « missions » : `const METHODE = 'constate';`. Trois changements, le suivi et les preuves ne bougent pas.
(1) Une case peut se cocher toute seule quand la page voit le geste :
`{geste:'Clique sur <b>quatre familles</b>…', compte:{sel:'.emo-part', attr:'data-emo', n:4}}` = `n` éléments différents
(par leur attribut `attr`) cliqués dans le bloc ; la case affiche « 2 sur 4 » et ne se coche pas à la main. Un geste que la
page ne voit pas (lire, réfléchir, agir dans une autre application) garde sa case ordinaire. (2) Plus de bouton
« ✅ C'est vérifié » ni d'encadré « ✅ À vérifier » (`vois` n'est plus affiché) : la question arrive d'elle-même quand toutes
les cases sont cochées, ou quand l'essai a reçu une réponse. (3) Le bravo vient après la preuve et nomme l'acquis :
`bravo:'tu sais retrouver la famille d’une émotion'` → « ✅ Bravo, tu as vérifié : tu sais… », redit au retour sur le bloc.
Sans `METHODE`, rien ne change pour les autres cours.

**Vote d'avis** (Vie en ligne 01) : un moment `vote` dont aucune situation ne porte `bonne` n'a ni juste ni faux. Au tableau,
le bouton s'appelle « Montrer la mise en commun » et aucune barre n'est cochée ; sur le poste, « Ton choix : … » puis
l'`explication` de la situation. Aucun changement de Code.gs.
Puis un test `tests/<cours>.cjs` (modèle : [`tests/messagerie-02.cjs`](../tests/messagerie-02.cjs)).
**Aucun Code.gs à redéployer** pour un nouveau cours : publier, puis tableau ▸ « Actualiser le catalogue ».
Les liens prof du cours (fiche professeur, dossier Drive) : une ligne dans l'onglet « Liens prof » de la
feuille « Pas à pas — suivi », colonne Cours = l'id du catalogue ; pas de redéploiement non plus.

Les adresses des scripts restent **absolues** (`https://root75.github.io/campin-public/…`) : la page
est aussi servie par Apps Script, où une adresse relative ne mène nulle part.

## Un bloc

```js
{ partie:'A — Je découvre',   // « A » s'affiche ; le reste sert de repère
  titre:'…', min:5,            // durée indicative, affichée ⏱
  veux:'Le but en une phrase.',
  avant:'<aside class="repere">…</aside>',       // facultatif : HTML AVANT les cases (un exemple analysé, un tableau à lire)
  essai:{ q:'…', choix:[['libellé','retour'],…], apres:'<p>…</p>', suite:'👉 À toi' },   // facultatif : À LA PLACE des cases, une question d'essai sur `avant` (avec « Je ne sais pas »), puis l'analyse ; rien n'est noté
  gestes:['Une action par ligne, à l’impératif, avec le <b>chemin de clics</b>.', '…'],  // une case par geste, au moins un mot-clé en <b>
          // un geste peut porter son « ne fais pas » : {geste:'…', attention:'⚠️ …'} (encadré sous la case, jamais dans son texte)
  vois:'Ce qui est à l’écran quand c’est fait.',   // repère dans « Ça coince ? ». À omettre quand la page contrôle elle-même
                                                   // le travail (rédaction avec bouton « Vérifier ») : il ferait double emploi
  stop:true,                   // facultatif : 🛑 ne continue pas avant d'avoir vérifié
  extra:'<aside class="repere">…</aside>',          // facultatif : HTML sous les cases
  coince:['Blocage prévisible et sa solution.', '…'],  // le « Ça coince ? » du bloc
  fete:()=>{ … },              // facultatif : appelé une fois, à la première réussite du bloc (l'enveloppe de la Messagerie 01)
  arrive:api=>{ … },           // facultatif : appelé à chaque affichage du bloc. api = { zone, suivi, valeurs(), garde(cle, texte),
                               //   rappels(), serveur(nom, …arguments) → Promise } : brancher un jeu sur `avant`, demander une donnée au serveur
  q:{ … } }                    // la preuve, ci-dessous
```

La question corrigée apparaît directement sous le travail ou après le choix dans un essai. Pour une manipulation contrôlée dans la page, `exerciceAvantPreuve` désigne son élément par un sélecteur CSS. Il émet `exercice-reussi` quand le résultat demandé est atteint. Cela ouvre la question une seule fois. La réussite du bloc suit ensuite la correction habituelle.

`fais:'<ol class="etapes">…</ol>'` reste accepté à la place de `gestes` (fiches plus anciennes).

Chaque case à cocher porte **au moins un mot-clé en gras** (`<b>`, ou `<b class="chemin">` pour un chemin de clics) :
le geste ou l'objet de la case, pas un mot vide. L'œil accroche le geste avant de lire la phrase (Vincent, 13/11/2026).
Pas de gras dans un attribut ni dans un `<span data-rappel>`, que le moteur remplace. Chaque test de cours (`tests/*.cjs`)
le vérifie ; un test qui cherche une phrase de case telle quelle la compare sans balises.
Une interdiction n'est jamais une case : on ne coche pas « je n'ai pas fait ». Elle va dans l'encadré ⚠️ du geste
(`{geste, attention}` dans `gestes`, ou dans `CASES` des fiches Python), et les tests de cours le vérifient aussi.

## Un geste à la fois

Le moteur affiche un geste à la fois dans les listes à cases des consignes (au moins deux gestes),
avec le nombre de gestes accomplis. Cocher révèle le premier geste encore à faire ; les cases gardées
sont reprises au rechargement. « Voir tous les gestes » permet de relire la liste et de décocher une
case ; ce choix reste actif pendant la navigation dans la fiche. Les avertissements et les animations
restent attachés au geste. « Un coup de pouce » ouvre son animation, ou « Ça coince ? » en l’absence
d’animation. Les accords du professeur et les règles de validation restent inchangés.
Les exercices, exemples et simulateurs gardent leur présentation propre. Après une preuve réussie,
le titre de l’étape suivante annonce la suite du parcours.

**Vues regroupées** (`ensembles`, Vincent, 25/11/2026). Un geste de sens peut demander plusieurs cases : sélectionner
le titre, puis Centrer, Gras, MAJUSCULES. `ensembles:[[1,2,3],[4],[5,6,7]]` dans un bloc affiche ces cases sur une
même vue ; le statut dit alors « Partie 1 sur 3 ». Les cases et leurs clés « étape.rang » ne changent pas : rien à
toucher au Journal, à `cours.json` ni à Code.gs. Une case absente des ensembles forme une vue à elle seule.
Dans une vue de plusieurs cases, les gestes sont numérotés sans case et **un seul bouton « C'est fait »** coche en
coulisse toutes les cases de la vue (Vincent, 25/11/2026) ; grisé tant qu'une case est verrouillée. Une vue qui porte
un accord du professeur garde ses cases.
**Le but en titre** (`but`, Vincent, 30/11/2026 : « d'abord dire "passe à la page suivante", puis le comment »). La
première case d'une vue peut porter `{geste:'…', but:'Passe à la page suivante'}` : le moteur l'écrit en titre
au-dessus des gestes de la vue (`<p class="but-geste">`, style dans `fiche.css`). Le titre dit ce qu'on obtient, les
gestes disent comment ; pas d'étiquette « quoi / comment ». Du texte nu, à l'impératif, sans point final. Le Rat de
ville range ses 45 buts dans une table `BUTS` en fin de `fiche.js` (clé « étape.rang » de la première case de la vue) ;
son test refuse une vue sans but. Rien ne change aux cases, au Journal ni à Code.gs.
Messagerie 02 et sa version 1re ont la même table, pour les seuls blocs à plusieurs vues : un bloc d'une seule vue
est déjà titré par son titre et son « veux », un but de plus le répéterait. Une vue d'un seul petit geste (« Clique sur
Envoyer ») ne se titre pas non plus : on regroupe d'abord les gestes d'un même but dans une vue (`ensembles`).
Messagerie 01 (étapes 9 à 12) et Messagerie 03 (étapes 2, 3, 6, 7, 9) sont regroupées ainsi depuis le 01/12/2026 :
11 et 13 vues, chacune avec son but.
**Un seul bouton de retour** (Vincent, 02/12/2026 : les élèves confondaient « ← Geste précédent », en haut, et
« ← Étape précédente », en bas ; « étape devient geste jusqu'à l'étape »). En écran léger, il n'y a plus qu'une rangée
de boutons, sous les gestes. À gauche : « ← Geste précédent » tant qu'un geste (une vue) précède dans l'étape ; au
premier geste, le même emplacement redevient « ← Étape précédente ». À droite, pendant une relecture : « Geste
suivant → » ramène au geste en cours, puis « Étape suivante → » reprend sa place. Hors écran léger, rien ne change.
**L'exemple du résultat attendu** n'est pas un champ du moteur : c'est du HTML dans `sous`, sous la dernière case de
la vue (Rat de ville, table `ATTENDUS` en fin de `fiche.js`, styles `.attendu-vue` dans son `index.html`).
Un texte à trous peut porter `effacer:'<p>…</p>'` : une fois réussi, ce HTML remplace la phrase, pour que l'élève
écrive ensuite avec ses mots au lieu de recopier (Rat de ville, étape 8, les deux cases sur une vue).

**Écran léger** (`const ECRAN_LEGER = true` dans la fiche, Rat de ville). Le moins possible d'autres éléments
pendant l'action : le titre de l'étape n'est écrit qu'une fois, la ligne « Bloc N sur M · Partie » disparaît,
« À observer » se replie au premier geste coché. Un panneau de la page marqué `data-etapes="2"` ne s'affiche
qu'à cette étape (le texte à recopier du Rat). Les autres cours ne sont pas concernés. À l'ouverture d'une vue, seule
l'animation de la case à faire est ouverte. Hors mode déclaratif (Messagerie 02), « À observer » reste ouvert au retour sur
un bloc : les cases n'y sont gardées que sur le poste.
Ni « Voir tous les gestes » (ce qui doit se voir ensemble est regroupé en une vue), ni « Un coup de pouce » : il
faisait double emploi avec l'animation déjà ouverte et « Ça coince ? » (Vincent, 25/11/2026). Une vue de plusieurs gestes forme une seule
carte, avec un seul « Regarde comment faire » qui enchaîne leurs animations.

## Les preuves

| `q.type` | L'élève… | Corrigé |
|---|---|---|
| `qcm` | clique un choix (2 à 8) ; `c[0]` est la bonne, `p[k]` explique le piège k | page, ou serveur |
| `saisie` | tape une réponse ; `regle:{egal, exact, contient, motif, sauf}` ou `ok:(r)=>…` | page, ou serveur |
| `redaction` | écrit un texte contrôlé par `controle(texte, valeurs, {classe})`, puis le copie (`copier:true`) | page, puis serveur |
| `trous` | complète un texte à trous avec une banque de mots, puis écrit une phrase libre (`phrase`) | page ; la phrase n'est **pas** jugée |
| `ordre`, `ligne`, `trace`, `code`, `ordre-gestes` | Python et logigrammes (voir les fiches Python) | page |
| `rapport`, `enquete`, `mixte` | déclare une étape, écrit un court raisonnement (Labo 07) | non corrigé |

`enquete` : chaque champ affiche « ✓ écrit / ✗ encore vide » pendant la frappe, et un envoi incomplet nomme **tous** les
champs vides d'un coup (jamais un manque à la fois) ; ces refus ne sont pas écrits au Journal. Un champ est rempli à
3 caractères ; un champ à réponse courte (une lettre, un numéro, une case : « AV », « 2 ») porte `"minimum": 1`
(ou 2), sinon la bonne réponse est refusée — `tests/champs-courts.cjs` le vérifie (06/12/2026, Labo 08). `rapport` : `liste:[…]`
(facultatif) = une case par point à vérifier dans le document ; un enregistrement incomplet nomme tous les points
non cochés. Sans `liste`, la seule `confirmation`.

**Rappels, au lieu de « retiens »** (12/11/2026). Une réponse `enquete` enregistrée est gardée sur le poste, sous
l'adresse de l'élève. `rappel:[{ de:'2:H', titre:'Ton hypothèse de départ' }]` dans un bloc = un encadré 🔁 sous le
but ; `<span data-rappel="5:F">ton fichier</span>` dans un texte = le champ F du bloc 5 ; `data-rappel="nom"` =
`RAPPELS.nom()` de la fiche (calculé de `EMAIL`, par exemple le nom d'un fichier). Sans valeur (autre poste, aperçu),
le texte d'origine reste : il doit se lire tel quel.

`q.colle:true` (avec `q.etiquette`, le titre de la zone) : la question et sa zone de réponse viennent **juste sous les
cases**, avant « ✅ À vérifier » et les encadrés — « à ton avis… » et la réponse se lisent d'un seul tenant.

**Un « ne fais pas » = un encadré** `<p class="attention">⚠️ …</p>`, dans la case du geste qu'il concerne (après le
`</label>`) ou sous les cases ; jamais dans le texte d'une case à cocher. **Les prolongements** vont hors du fil, dans
`<details id="plus-loin">` de la page ; l'écran du cadenas (blocs ouverts) propose d'y aller.

`code`, `ordre`, `trace` et `ligne` (Python dans la page, Pyodide) sont dans [`python-editeur.js`](python-editeur.js), commun aux
fiches Python : la page le charge **avant** sa fiche et avant `blocs.js`. La fiche peut déclarer `const PYTHON_INPUT = true`
(`input( )` lit les réponses de `q.essais`) et `const ERREURS_FICHE = {…}` (explications d'erreurs du cours).
**« Explique avec tes mots » = `trous`** (10/11/2026). `texte` porte un trou par `___` ; `mots` = le bon mot de chaque trou, dans
l'ordre ; `pieges` = les intrus de la banque ; `phrase` (facultatif) = la question de la phrase libre. La fiche corrige les
trous (les faux passent en rouge) ; la phrase libre est enregistrée sans verdict (événement `phrase`, 200 caractères, au moins
quatre mots) et s'affiche au tableau, panneau « Leurs phrases », sans les noms tant que la case n'est pas cochée. Le bloc
s'ouvre après la phrase. Trois versions par `variantes`, avec **la même `phrase`** pour la corriger ensemble.
Exemple : Python 02, bloc 2 ; contrôle : `tests/trous.cjs`.

Une question `code` avec `essais` peut porter une **scène** : `scene:{ decor:"porte" | "coffre" | "garde", ouvre:"Ouvert !", ferme:"Fermé." }`
ou `scene:{ decor:"salut", ouvre:["Bonjour Léa","Bonjour Sam"] }` (une ligne attendue par essai). Un petit décor par essai,
entre les boutons et la console, réagit à la dernière ligne affichée par `print( )` : la porte s'ouvre, reste fermée 🔒, ou
le décor grise (💥 erreur, 💤 rien d'affiché, ❓ autre texte). La scène ne juge rien — `test` reste seul juge — et ne montre
rien que la console ne dise. `ouvre` et `ferme` acceptent aussi une RegExp ou une fonction `(dit, x, i)` quand le texte
affiché est libre ; `montre(dit, x, i, etat)` rend ce que le décor affiche en grand (des cœurs, un nombre). Autres décors :
`calcul`, `coeurs`, `potion`, `distributeur`. Code : `sceneCree` et `sceneEtat` ; style : `.scene` dans [`python-missions.css`](python-missions.css).

```js
q:{ type:"trous", q:"Complète la règle avec les mots de la banque.",
    texte:"Je commence par ___ le message. Il me dit quelle ___ est fautive.",
    mots:["lire","ligne"], pieges:["effacer","couleur"],
    phrase:"pourquoi faut-il lire le message avant de toucher au code ?", juste:"…" }
```

**Variantes — règle anti-recopie : trois versions du même type, chacune avec sa bonne réponse.**
Deux façons de faire :

- **Par le serveur (à préférer)** : `const PREUVES = '…/preuves.json'` dans la fiche, `q:{serveur:true}`
  dans le bloc, et dans `preuves.json` une liste de trois questions par bloc. Le serveur tire la version
  de l'élève et corrige ; la page ne peut pas se déclarer juste. Le bloc peut ajouter `rendu:(choix)=>html`
  pour dessiner les choix, ou être une `redaction` (`q:{serveur:true, type:'redaction', …}`).
- **Dans la page** : `variantes:[{q:…},{q:…}]` dans le bloc ; la version est tirée de l'adresse de l'élève.

Dans `preuves.json`, deux versions peuvent avoir le même énoncé : la fiche les distingue par leur numéro.

**Les réponses attendues, côté professeur** (06/12/2026). Le tableau porte tout en bas un volet replié « 🔑 Réponses
attendues » : pour la leçon choisie, chaque bloc et chaque version de sa question, avec ce qu'elle attend
([`reponses-prof.js`](reponses-prof.js), qui lit `fiche.js` et `preuves.json` dans un cadre isolé ; aucune page élève ne le
charge). Rien à écrire pour un QCM (`c[0]`), une saisie à `regle.egal`/`exact`, des trous ou des champs. Deux champs
facultatifs, jamais affichés à l'élève : `q.solution` (le programme modèle d'une question `code`, que le test du cours
fait passer) et `q.pourProf` (la réponse d'une saisie corrigée par une fonction `ok`). Contrôle : `tests/reponses-prof.cjs`.
Vérifier dans le test que la réponse d'une version ne valide pas les deux autres.

## « Je demande de l'aide » : la cloche, le groupe, puis la classe (21/12/2026)

`"entraide": true` en tête du `preuves.json` d'un cours, et rien dans la fiche. Coupé partout ailleurs, dans l'aperçu,
hors séance et pour un cours dont l'identifiant finit par `-eval`.

- À l'ouverture de la séquence, l'élève choisit son groupe (2 minutes, 4 places) ; le site range ensuite les autres.
- **La cloche est l'entrée, à n'importe quel bloc** : un clic demande « Qu'est-ce qui ne va pas ? ». La phrase part au
  groupe, et à toute la classe au bout de 90 secondes. Seul un élève qui a réussi ce bloc peut aider, un seul à la fois.
- « ✏️ Modifier » corrige la phrase sans perdre sa place ni son aidant. La demande se lit aussi dans la carte du groupe,
  puis sous « Mon groupe ». Seul dans son groupe : la demande part tout de suite à la classe.
- **« Tu veux un coup de main ? »** : proposé à l'élève qui dépasse le temps prévu du bloc (`min`, cinq minutes au moins), hors
  étape ensemble. S'il dit oui, le serveur invite un seul camarade à la fois, d'abord ceux qui ont fini, dans son groupe puis
  dans la classe, et le moins sollicité d'abord. Sans réponse en 60 s ou « Pas maintenant », au suivant ; plus personne, la demande
  s'ouvre à tous. « Je cherche encore » : redemandé une fois, cinq minutes plus tard, et noté dans « Entraide » avec le temps passé.
- **« 🚶 Viens me voir »** : on commence toujours par écrit, chacun à sa place. Quand le message de l'aidant n'a pas suffi, l'élève aidé
  peut lui proposer de venir ; l'aidant clique « J'y vais » s'il le veut, ou continue d'écrire. Deux élèves debout à la fois
  (`ENT_DEBOUT`), cinq minutes chacun, sans toucher la souris. Une étape ensemble les rappelle à leur place.
- **Démo** : [`aide-demo/`](../aide-demo/), deux postes côte à côte avec ce module et un faux serveur, réservée au professeur
  (`?prof=chouette` une fois). Une règle qui change dans `Code.gs` se change aussi dans `aide-demo/demo.js`. Essai : `outils/essai-aide-demo.cjs`.
- **Reprendre la main** : ouvrir une étape ensemble du déroulé (tout sauf `atelier` et `fin`) met l'aide en pause. Les
  fenêtres se cachent, les demandes et leurs délais s'arrêtent, la cloche sonne le professeur. L'étape en autonomie suivante,
  ou l'arrêt du déroulé, fait tout repartir : demandes, aidants et textes commencés. Pas de bouton de plus.
- Le professeur est sonné, avec la phrase, si personne n'a pris la demande après 3 minutes, ou si l'élève aidé clique
  « Ça ne suffit pas ». Cette sonnerie compte dans les trois par heure ; les demandes au groupe, non.
- Demande faite devant la question de preuve : l'aidant voit la question, et le message qui contient la réponse est
  refusé (« Explique sans donner le mot »). Pendant les gestes, une `redaction` ou une question `mixte` : rien à protéger.
  Le serveur reconnaît la réponse dans `c[0]`, `mots`, `regle.egal/exact/contient/motif`, à une faute près. Pour un autre
  mot à bannir : `"interdits": ["enveloppe"]` dans la question. Un `ok` dans la page n'est pas couvert.
- Hors séance ou dans un cours sans `entraide`, la cloche sonne directement le professeur, comme partout.
- Le tableau montre la demande et chaque indice sur la ligne de l'élève, et nomme ceux qui ont aidé à trouver.
  Tout est gardé dans l'onglet « Entraide », refus compris.

**À relire avant d'activer** : un `faux` ou un `aide` qui donne la réponse rend la demande inutile. Une liste peut porter
plus de trois versions : le tirage prend la longueur de la liste, et plus de versions limite le souffleur à voix haute.
Code : [`entraide.js`](entraide.js), `Code.gs` ▸ « Je demande de l'aide ». Essai : `essai-entraide.cjs` (campin-pedagogique).

## La scène de bloc (blocs sans code)

La scène de l'éditeur Python réagit à ce que le programme affiche. Pour un bloc **sans code** (QCM, texte à trous,
saisie), un bloc peut porter une scène qui réagit au verdict de sa preuve :

```js
scene:{ avant:['🎣','Un hameçon traîne dans la boîte…'], juste:['🛡️','Piège évité.'], faux:['🐟','Mordu ! Relis l’exemple.'] },
```

Chaque état : une image (émojis) et une courte phrase. Le décor s'affiche entre la question et le retour ; il s'anime
à chaque erreur et à la réussite (texte à trous : dès que les mots sont justes, avant la phrase libre). Règles : la
phrase « faux » **ne dit jamais la réponse** et ne renvoie qu'à un élément présent dans le bloc (le tableau, l'encadré,
l'exemple) ; le retour écrit reste la seule explication (`aria-hidden` sur le décor). Code : `sceneBloc` dans
[`blocs.js`](blocs.js). En service : Messagerie 02 (blocs 1, 2, 9) et Messagerie 03 (blocs 1, 3, 4, 5, 8, 9, 10).
Test : `tests/scene-bloc.cjs`.

## Le trésor de classe — retiré (07/12/2026)

Le pot à étoiles collectif (`Tresor` dans `recompense.js`, pastille en haut à droite de la fiche, tuile du tableau,
jeu de fin d'heure `defi-classe.html`) est retiré à la demande de Vincent : les élèves cochaient des gestes qu'ils
n'avaient pas faits pour remplir le pot et débloquer le jeu. Ne pas le remettre, ni une récompense du même genre liée
aux cases cochées. `tests/tresor.cjs` garde ce retrait. Le serveur (`Code.gs` ▸ `potSeance_`) envoie encore le
compte ; la fiche l'ignore.

## L'état partagé entre les blocs — un texte construit pas à pas (la Messagerie 01)

Quand ce que l'élève écrit dans un bloc sert aux suivants : un mail construit champ par champ, relu en entier,
puis une réponse qui reprend son objet. Gardé sur le poste, sous l'adresse de l'élève, comme les cases.

- **Y écrire** : une rédaction `commun:true`. Ses `champs` (et sa `zone`, par `zone.cle`) lisent et écrivent l'état
  partagé ; son `controle(texte, valeurs, {classe})` reçoit **toutes** les valeurs partagées. `zone:false` = seulement
  des champs ; un champ `{lignes:3}` est une zone de plusieurs lignes ; `{siVide:true}` n'est demandé que si la valeur
  manque (reprise sur un autre poste). `reponse:(valeurs, texte, {classe, refus})` = ce qui part au serveur et au
  Journal ; `bouton` = le libellé de « Vérifier ».
- **Les critères, cochés pendant la frappe** : `criteres:(texte, valeurs, {classe}) => [{ nom, err }]`. La liste
  s'affiche sous la zone (○ / ✓) ; « Vérifier » donne toutes les erreurs d'un coup, jamais une à la fois.
- **L'aperçu en direct** : `const PARTAGE = { apercu:(valeurs, i, {classe}) => html }` et, dans la page,
  `<aside id="apercu-direct">` : redessiné à chaque frappe et à chaque bloc (`i` = rang du bloc, à partir de 0 ;
  `""` = caché). La fiche échappe elle-même ce que l'élève a tapé.
- **Un brouillon d'avant** : `PARTAGE.depart(email)` rend les valeurs de départ quand rien n'est encore gardé.
- **Relire une valeur** : `<span data-rappel="objet">…</span>` (la clé), ou `RAPPELS.x(valeurs, {classe, email})`.
- **Écrire, puis prouver** : `q:{ serveur:true, type:'mixte', activite:{ type:'redaction', commun:true, … },
  validation:{ juste:'…' } }`. L'activité est contrôlée dans la page ; la question de validation vient de
  `preuves.json` et le serveur la corrige. `ouvre:'↶ Répondre à Camille'` = un bouton à cliquer pour faire
  apparaître la zone (une rédaction déjà commencée se rouvre seule).
- `const CONFETTIS = true` : des confettis à chaque bloc validé.

Exemple : [`messagerie/pas-a-pas/fiche.js`](../messagerie/pas-a-pas/fiche.js) ; contrôle : `tests/messagerie-01.cjs`,
et le parcours dans Chromium, `campin-pedagogique/outils/pas-a-pas/essai-messagerie-01.js`.

## L'auto-évaluation de fin — la grille « Moi » dans un cours à preuves (les Messagerie)

Chaque séquence finit par une auto-évaluation de l'élève. Dans un cours à preuves : `const GRILLE` dans la fiche (même
forme que dans le mode déclaratif, plus bas) et `"criteres": 4` dans `cours.json`, **sans** `"cases"`. L'écran de fin
affiche les cartes sous le titre ; chaque clic part au serveur (`noter`, type `moi`, « question:lettre ») et revient
avec `etat()`. Au tableau : une pastille « Moi : B · A · — · C » dans la colonne État. Non cotée.

- `n` = la question, numérotée (« 1. Sais-tu… ? ») ; `regarde` = le critère de la grille officielle, intitulé exact.
- `niveaux: { A:'', B:'', C:'', D:'' }` : pas d'étiquette, les quatre phrases sont propres à la question. A = je vais
  plus loin que demandé ; B = je fais seul ce qui est demandé ; C = avec de l'aide, ou pas à chaque fois ; D = pas encore.
- Sans `"criteres"` au catalogue, le serveur ignore les lettres : la grille s'affiche mais rien n'est gardé.
- « Recommencer » au bloc 1 vide les lettres ; à un autre bloc, elles restent.

Modèle : [`messagerie/pas-a-pas/fiche.js`](../messagerie/pas-a-pas/fiche.js) ; contrôle : `tests/auto-evaluation.cjs` et
`campin-pedagogique/outils/pas-a-pas/essai-moi.js`.

## Le mode déclaratif — des cases, pas de preuves (le Rat de ville)

`const MODE = "declaratif"` dans la fiche. Pour un travail long dans un autre outil (un document Docs), où l'élève
**déclare** ce qu'il a fait et où le professeur examine la production.

- **Pas de `q`** dans les blocs. Une étape est terminée quand toutes les cases de `gestes` sont cochées.
- **Les cases sont enregistrées par le serveur**, une ligne « case » par geste (`noter()`, le chemin de tous les
  cours) : elles reviennent d'une période à l'autre et d'un poste à l'autre. La fiche n'écrit « Enregistré » qu'après
  la réponse du serveur ; un envoi raté repart seul (2 s, 5 s, 10 s), la case reste cochée.
- **Navigation libre** : toutes les pastilles sont cliquables, « Étape suivante → » est toujours là. Le cadenas
  « Blocs ouverts » du tableau s'applique quand même : au-delà, la fiche attend.
- **La grille « Moi »** : `const GRILLE = { intro, niveaux:{A:'dépasse',…}, criteres:[{ n, inc, regarde, A, B, C, D }], legende }`
  = l'écran final (pastille 📋), une lettre par critère, enregistrée comme une case. Une carte par critère, les
  niveaux l'un sous l'autre : l'élève clique sur la phrase qui décrit son travail (pas de tableau, trop large pour la page).
  Dans `legende`, `<ul class="couleurs">` et `<span class="couleur bleu|vert|jaune|orange">Bleu</span>` donnent une pastille de couleur par ligne. `FIN.titre` est son titre,
  `FIN.bouton` le libellé du bouton qui y mène ; `FIN.plus` et `FIN.lien` sont facultatifs.
  **Les points, facultatifs** (02/12/2026, Rat de ville) : `points:{ A:4, B:3, C:2, D:1 }` dans un critère. Chaque niveau
  montre alors ses points à droite, le titre de la carte dit « sur 4 », et une ligne sous les cartes additionne les
  points des lettres « Moi » (« 3 + 4 + 2 + 3 = 12 sur 20 ») ; `GRILLE.total` = la phrase écrite sous ce total. Rien de
  plus n'est envoyé au serveur : seules les lettres sont gardées. Sans `points`, la grille est celle d'avant.
- **Sous une case** : `{ geste, sous:'<img …>' }` (un extrait, une aide repliée) ; `{ geste, trous:{ titre, intro, bravo,
  variantes:[{ texte, mots, pieges }] } }` = un texte à trous d'entraînement, corrigé dans la page, jamais enregistré.
- **La case de l'accord** : `{ geste, accord:true }` (20/11/2026, Rat de ville). L'élève ne la coche pas : le bouton
  « 🔔 Je demande l'accord du professeur » sonne la cloche avec le motif `accord` (pastille verte au tableau, hors
  « Où le groupe bute », hors limite des 3 sonneries). Au tableau, le bouton de la ligne devient « ✓ Donner l'accord » :
  la case se coche seule chez l'élève (15 s au plus, ou à la réouverture) et s'enregistre comme les autres. Les cases
  suivantes de l'étape restent fermées 🔒 jusque-là. Hors suivi ou en aperçu : case à cocher à la main. Le verrou est
  dans la page seulement — Classroom laisse rendre à tout moment.
  Plusieurs cases d'accord par cours ; `accord:{ bouton, attente, ok }` change les trois textes. Les cases grisées
  restent lisibles, animations comprises.
- Dans `BAS_ETAPE`, « À la sonnerie » est replié au bas de chaque bloc. « Je reprends mon cours » apparaît uniquement sur le premier bloc affiché à l’ouverture de la fiche, même si l’élève reprend en cours de parcours.
- **`const REPRISE = { titre, html, demos }`** : l'encadré affiché en haut quand l'élève rouvre le cours plus de
  5 min après son dernier geste, avec le bouton « C'est fait : je reprends à l'étape N ».
- `coince` accepte `{ html:'<b>…</b>' }` à côté des textes simples ; `veux` est facultatif.

**Catalogue** : l'entrée du cours porte `"cases": { "1": 3, "2": 9, … }` (numéro d'étape : nombre de cases) et
`"criteres"`. C'est ce champ qui rend le cours déclaratif pour le serveur. **Une case est enregistrée sous
« étape.rang »** : ajouter une case en fin d'étape est sans risque ; déplacer une étape ou une case déplace les
déclarations déjà faites. Le test du cours compare `cours.json` et la fiche.

**Tableau** : le même que les autres cours. Les colonnes d'erreurs deviennent « Cases cochées » et « Moi » ; la barre
montre les étapes terminées et la place de l'élève ; « Où le groupe bute » compte les cloches par étape.
« Ramener la classe » et « Recommencer » ramènent l'élève à l'étape choisie et **décochent ses cases à partir de
cette étape** (les étapes d'avant restent) ; il recharge sa fiche. « Ouvrir pour une classe… » ne remet rien à zéro ;
« Recommencer à zéro » (nouvelle séance) vide les cases et les lettres « Moi » de la classe.
Une étape terminée se fête : bravo et confettis.

## Ce que le moteur fait seul

Humeur du jour au bloc 1 ; avis en fin de parcours (« C'était comment ? » : un clic, puis une phrase facultative), juste après la grille « Moi » et avant les mots croisés (22/12/2026 : placé dessous, presque personne ne le voyait) ; cloche 🔔 « J'attends de l'aide » (à la sonnerie, « Ça coince ? » du bloc s'ouvre dans une fenêtre que l'élève referme, cloche allumée (20/11/2026) ; relue du
serveur après un rechargement, éteinte quand le professeur la traite ; **un clic sonne, sans question ni motif avant** (17/11/2026), **3 sonneries par heure au plus** (une sonnerie éteinte par l'élève dans la minute ne compte pas ; tant que la demande est en cours, la cloche bouge un peu toutes les 3 secondes) — code commun [`cloche.js`](cloche.js), à charger
avant `blocs.js` comme dans `modele/index.html`) ; bandeau « bravo » ; reprise de
l'avancement depuis le serveur ; aperçu professeur `#bloc=N` avec le choix de la version de la preuve ;
menu des étapes, repris du Rat de ville (une pastille ronde par bloc, ou par groupe de `PARCOURS` ; elle se remplit
comme un camembert selon les cases cochées — cases gardées sur le poste, sous l'adresse de l'élève, sans appel au serveur, ✓ sur fond vert une fois validée ; le nom en infobulle, celui de l'étape
affichée écrit sous les pastilles ; cliquable jusqu'au premier bloc non validé ; `rond:"📄"` dans un groupe de
`PARCOURS` = ce qui s'écrit dans sa pastille, sinon son numéro) ;
**blocs ouverts** : les blocs au-delà du dernier bloc ouvert portent un cadenas 🔒 dans la barre, sur ordre du tableau
(rangée « Blocs ouverts », un clic sur le numéro du dernier bloc à ouvrir) ou du moment `atelier` de la séquence qui porte
`"blocs": [premier, dernier]` — reçu avec `etat()` puis avec `moment()`, sans appel de plus ;
bandeau **« 🎁 Je m'occupe est ouvert pour toi jusqu'à HH:MM ▸ »** en bas de la fiche quand le professeur a coché 🎁 au
tableau, même pendant une séquence projetée — reçu avec `moment()`, affiché par le code commun [`recompense.js`](recompense.js),
à charger comme dans `modele/index.html` ;
brouillon d'une rédaction gardé sur le poste ; programme validé (question `code`) gardé sur le poste et
relu quand on revient sur le bloc : code de départ, essais ratés (programme, message de Python, explication), programme validé, lignes changées en gras,
explication `juste` ; erreurs envoyées au tableau (« Où le groupe bute »).

## Les animations « 👀 Regarde comment faire »

Un maximum de code en commun : changer une vue la change dans tous les cours (Vincent, 12/11/2026).

| Fichier | Ce qu'il porte |
|---|---|
| [`demo-lecteur.js`](demo-lecteur.js) | le lecteur (◀ ▶, numéros, Revoir), le volet « Toutes les animations », le volet sous la case (`sousCases`) |
| [`demo-lecteur.css`](demo-lecteur.css) | son style ; importé par `python-missions.css` |
| [`demos-communs.js`](demos-communs.js) | les vues : Chrome (fenêtre, vue fractionnée, onglets, nouvel onglet et profil), la gaufre Google, Windows (bureau, Démarrer, clic droit sur Démarrer), Classroom (la page d'un devoir : joindre, rendre, Remis, note), Outlook (liste, message lu, rédaction, sélecteur OneDrive, ruban), la souris DROIT — style compris |
| `<cours>/pas-a-pas/demos.js` | seulement les listes d'images du cours : `{ vue: 'ol-redac', …, cible, legende }` ; un devoir Classroom : `const rendre = DemosCommuns.devoir({ titre, fichier, … })`, puis `rendre({ joint: 1, cible, legende })` |

Charger dans l'ordre : `demo-lecteur.js`, `demos-communs.js`, puis le `demos.js` du cours. Dans un bloc,
`demos: { "4": ["cci"], "cote 1.2": ["cote"] }` met un volet sous la 4e case, et sous la 2e case du 1er
élément `.cote` (une liste `ol.etapes` dans `avant`). Une vue qui manque s'écrit dans `demos-communs.js`,
jamais dans le cours ; la liste des vues et de leurs options est en tête de ce fichier.

## Fin de séquence : les révisions et les jeux du cours

L'écran de fin propose, dans l'encart « Je révise en jouant », **un bouton par activité du cours** : mots croisés,
quiz, cartes, jeux. Le moteur les lit dans `revisions/revisions.json`, le catalogue de la page « Révisions et
entraînements » (clé : l'identifiant du cours). Ajouter une activité à un cours, c'est donc une ligne dans ce
catalogue : elle apparaît à la fin du cours, sur la page des révisions et au portail, sans toucher à la fiche.
`FIN.revision` (`titre`, `texte`, `url`) reste permis : son texte sert d'introduction, et son lien ne s'affiche que
si le catalogue ne connaît aucune activité pour ce cours.

**Les mots croisés ouverts d'office.** `FIN.motsCroises` = l'identifiant d'une grille de `mots-croises/grilles.json`
(`true` = la grille du cours). À l'écran de fin, la grille se monte alors toute seule dans la page, sous
l'auto-évaluation, sans clic ni nouvel onglet : l'élève qui a fini a de quoi faire. En mode déclaratif, elle attend
que toutes les étapes soient terminées. Si le jeu ne se charge pas, un bouton mène à la page de la grille.

**Une évaluation en mini-cours** (Messagerie 01 — Évaluation, `messagerie-eval/pas-a-pas/`). Quand la production
se fait ailleurs (un mail dans Outlook) et que le professeur la cote, l'évaluation est un cours déclaratif d'**une
étape** : la consigne dans `avant` (`avantTitre:'À lire'` remplace « À observer »), une situation par élève
(`variantes:[{avant:…},{avant:…}]`, tirées par le moteur d'après son adresse), les gestes sur une seule vue
(`ensembles:[[1,2,3,4,5]]`, une case « C’est fait »), `const ECRAN_LEGER = true`, puis l'écran de fin et
`FIN.motsCroises`. `const NOTE_ETAPE = '…'` remplace la phrase du moteur sous les boutons (« le professeur examine
ton document »). Ni preuves, ni auto-évaluation, ni chemin de clics : la page ne corrige rien, elle donne la même
consigne à tous, projetable, et occupe l'élève qui a fini. Catalogue : `"etapes": 1, "cases": { "1": 5 }` ; une ligne
dans `sites.json` pour que le mode cours laisse passer l'outil. Test : `tests/messagerie-eval.cjs`.
Son cours collectif (`sequences.json`, `"ecransSurPostes": true`) s'ouvre par un écran « Aujourd’hui » : le déroulé du
jour, un titre et trois lignes « durée · ce qu'on fait » (« 15 min · … »), projeté et affiché sur les postes ; puis un `atelier` sans
`blocs`, qui laisse la fiche libre jusqu'à l'écran de fin. Des durées, jamais une heure d'horloge : rien à réécrire avant le cours.
La grille du professeur s'affiche sous les gestes par `extra:'<aside class="encart">…</aside>'` : l'élève connaît ses
critères avant d'écrire. Le destinataire dépend de la classe de l'élève : `<span data-rappel="prof">ton professeur</span>`
dans un geste, et `const RAPPELS = { prof:(d, ctx) => … ctx.classe … }` dans la fiche ; classe inconnue, le texte
d'origine reste. Une étape qui tient sur une seule vue n'a pas de bande d'avancement (« Partie 1 sur 1 »).

**Un déroulé projeté seulement, pour une évaluation sur feuille** (Bilan mise en forme, 01/12/2026). Quand la consigne
est sur la feuille, l'écran ne la double pas : le tableau projette le déroulé du jour, puis ce qui doit rester sous les
yeux (le nom du document), et rien ne s'affiche sur les postes. Dans `sequences.json`, sous l'id d'un cours du
catalogue (ici le formatif de la même séquence, `rat-de-ville-6`) : `"projete": true` et des moments `ecran`
seulement. Le tableau n'offre alors qu'un bouton, « Projeter le déroulé » : aucune séance à ouvrir, rien ne part au
serveur, pas de case « Aussi sur les postes ». Chaque clic repart de zéro, une fois par classe.
Dans les `lignes` d'un écran, trois repères se calculent au lancement : `{h}` (l'heure, arrondie aux cinq minutes),
`{h+8}` (huit minutes plus tard) et `{date}` (AAAAMMJJ, le début d'un nom de fichier). Le conducteur ne porte donc ni
heure ni date, et sert tel quel à quatre classes comme l'an prochain. Ces repères ne valent que pour ce que le
tableau projette ou partage : pas dans un cours `"ecransSurPostes": true`, dont le poste affiche lui-même les écrans.
Un même cours peut porter **plusieurs déroulés projetés** : à la place de `moments`, `"deroules": [{ "nom", "objectif", "moments" }, …]`.
Le tableau montre alors un bouton par déroulé, « Projeter · » suivi de son nom (ici « Projeter · Révision avant le
Bilan » et « Projeter · Bilan mise en forme »). Cliquer une étape dans le panneau du conducteur ouvre la même
projection locale, à cette étape : un déroulé projeté ne pilote jamais la classe.
**Corriger une feuille ensemble** : un écran qui porte `"reponse"` projette la question seule ; « 🎲 » (touche T) tire
l'élève qui répond, la classe valide, puis le bouton « Montrer la réponse » de la barre l'affiche sous la question et
chacun corrige sa feuille. La réponse se recache au moment suivant. `reponse` ne vaut qu'en projection seule : les
postes ne la connaissent pas (le test le refuse ailleurs).
`sequences.json` doit rester sous 90 000 caractères (cache du serveur) : un conducteur stable s'écrit avec un moment
par ligne, ce qui ne change rien à son contenu.
Test : `tests/tableau-projete.cjs`.

## Vérifier avant de publier

```bash
node tests/<cours>.cjs && node tests/catalogue.cjs
node outils/verifier-cours.cjs <id-du-cours>      # sans id : tous les cours du catalogue
```

**`outils/verifier-cours.cjs`** ouvre chaque étape du cours dans Chromium, comme la voit un élève connecté qui y est
arrivé (faux serveur, site lu dans le dépôt, aucun réseau), et relève : une erreur JavaScript ou le bandeau rouge,
un fichier ou un lien du site qui n'existe pas, une image qui ne s'affiche pas, un nombre d'étapes différent du
catalogue, un « Ça coince ? » vide, un défilement horizontal à 375 px, et **tout bouton ou lien affiché au-dessus de
la tâche pendant le travail** qui n'est pas dans sa liste `HAUT_PERMIS` (menu, pastilles, cloche, grille, smiley, pot).
Il donne aussi la hauteur où commence la tâche sur un écran de 1366 × 768 et, à l'ouverture du cours, le nombre de
fichiers, leur poids compressé et le nombre d'appels au serveur ; plus de 8 appels ou de 400 Ko est un constat. Il ouvre enfin
**l'écran de fin** avec les mêmes contrôles, et vérifie qu'il propose toutes les activités de révision du cours. `--reseau` teste les liens vers d'autres
sites (signalés, jamais bloquants). Il tourne sur chaque PR (travail « cours » de `.github/workflows/tests.yml`) :
un constat nouveau la fait échouer. Un constat accepté s'écrit dans `outils/verifier-cours.connus.json`, avec sa
raison ; rien n'y est propre à un cours, un nouveau cours est vérifié dès qu'il est au catalogue.

Puis la fiche dans Chromium, avec Playwright, en interceptant `https://root75.github.io/**` vers le
dépôt local (exemple : l'essai de la Messagerie 02 décrit dans sa PR). Avec un faux
`google.script.run`, vérifier : la variante tirée, la correction, le journal (un seul « juste » par bloc),
et l'absence de défilement horizontal à 375 px.
