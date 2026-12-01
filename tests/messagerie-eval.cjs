// Messagerie 01 — Évaluation : un mini-cours d'une étape sur le moteur commun, en mode déclaratif.
// La page ne corrige rien : le mail part dans Outlook, le professeur le cote sur 5. Ce test garde ce qui fait
// de la page une évaluation (aucune aide sur les gestes évalués) et ce que le serveur lit (cases, sites permis).
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const racine = path.join(__dirname, '..'), base = path.join(racine, 'messagerie-eval/pas-a-pas/');
const fiche = fs.readFileSync(base + 'fiche.js', 'utf8'), page = fs.readFileSync(base + 'index.html', 'utf8');
const moteur = fs.readFileSync(path.join(racine, 'pas-a-pas/blocs.js'), 'utf8');
const { COURS, BLOCS, FIN, MODE, ECRAN_LEGER, NOTE_ETAPE, RAPPELS } = new Function(fiche + ';return {COURS,BLOCS,FIN,MODE,ECRAN_LEGER,NOTE_ETAPE,RAPPELS};')();
const sansBalise = t => String(t).replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();

assert.equal(COURS, 'messagerie-1-eval'); assert.equal(MODE, 'declaratif'); assert.equal(ECRAN_LEGER, true);
assert.equal(BLOCS.length, 1, 'une seule étape : la consigne');
assert.ok(!/google\.script|addEventListener/.test(fiche), 'fiche.js : des données, pas de moteur');

// Catalogue : le serveur enregistre les cases sous « étape.rang », il doit compter les mêmes que la fiche.
const c = JSON.parse(fs.readFileSync(path.join(racine, 'pas-a-pas/cours.json'), 'utf8')).cours.find(x => x.id === COURS);
assert.ok(c, 'le cours est au catalogue');
assert.equal(c.chemin, 'messagerie-eval/pas-a-pas/'); assert.equal(c.etapes, 1);
assert.deepEqual(c.cases, { 1: BLOCS[0].gestes.length }, 'cours.json « cases » = cases de fiche.js');
assert.ok(c.preuves === undefined && c.criteres === undefined, 'ni preuves ni auto-évaluation : le professeur cote le mail');

// Trois situations de même forme, tirées par élève par le moteur (variantes) : chacune a son sujet.
const B = BLOCS[0], situations = [B.avant, ...B.variantes.map(v => v.avant)].map(sansBalise);
assert.equal(situations.length, 3, 'trois situations'); assert.equal(new Set(situations).size, 3, 'trois situations différentes');
situations.forEach(s => { assert.ok(/^📌 Ta situation \(elle est inventée\)/.test(s), 'la situation est annoncée comme inventée'); assert.ok(/professeur/.test(s) && s.length < 220, 'situation courte, adressée au professeur : ' + s); });
B.variantes.forEach(v => assert.deepEqual(Object.keys(v), ['avant'], 'une variante ne change que la situation : mêmes cases pour tous'));
assert.ok(B.cle && moteur.includes('tirageMoteur(B.cle || COURS+"|"+(i+1), n)'), 'le tirage est celui du moteur, par adresse');
assert.deepEqual(B.ensembles, [B.gestes.map((g, k) => k + 1)], 'les cases sur une seule vue : une consigne, pas un pas à pas');
assert.ok(moteur.includes('B.avantTitre || "À observer"') && B.avantTitre, 'le titre de l’encadré vient de la fiche');
assert.ok(moteur.includes('typeof NOTE_ETAPE!=="undefined" ? NOTE_ETAPE') && NOTE_ETAPE && !/document/.test(NOTE_ETAPE), 'la phrase sous les boutons parle d’un mail');

// Une évaluation : ni chemin de clics, ni icône, ni raccourci, ni touche ; rien qui dise où cliquer.
const consigne = [B.veux, B.vois, ...B.gestes, ...situations, NOTE_ETAPE, B.extra].map(sansBalise).join(' | ');
assert.ok(!/▸|Ctrl|Shift|Alt\b|touche|bouton|clique|Nouveau message|Éléments envoyés|Boîte de réception|@/i.test(consigne), 'aucune aide sur les gestes évalués : ' + consigne);
assert.ok(!/<kbd|<img|class="chemin"/.test(JSON.stringify(BLOCS)), 'ni touche, ni icône, ni chemin de clics dans l’étape');
assert.ok(!/photo|smartphone|téléphone|l[eè]ve la main/i.test(fiche) && !/l[eè]ve la main/i.test(page), 'ni photo, ni main levée');
assert.ok(!/\b(Maj|Échap|Suppr|Entrée|Verr)\b/.test(consigne), 'noms des touches en anglais');
B.gestes.forEach(g => { assert.ok(/<b>[^<]+<\/b>/.test(g), 'un mot-clé en gras par ligne : ' + sansBalise(g)); assert.ok(!/(^|[.:] )(Je|J’)\b/.test(sansBalise(g)), 'à l’impératif : ' + sansBalise(g)); });
for (const mot of ['destinataire', 'objet', 'salutation', 'message', 'formule pour finir', 'signature']) assert.ok(consigne.includes(mot), 'la consigne nomme : ' + mot);
assert.ok(B.coince.length >= 1 && B.coince.every(t => !/voisin/.test(t)), '« Ça coince ? » : le poste, pas le voisin');
assert.ok(/C’est une évaluation : tu travailles seul/.test(page) && !/demande au voisin/.test(page), 'le protocole d’aide de la page est celui d’une évaluation');

// Les critères sont connus avant de commencer : la grille sur 5 est SOUS la consigne (Vincent, 01/12/2026), pas dans
// une fenêtre à ouvrir. Cinq lignes, un point chacune.
for (const critere of ['Le destinataire', 'L’objet', 'La salutation', 'Le message', 'La fin']) assert.ok(B.extra.includes('<b>' + critere + '</b>'), 'critère affiché : ' + critere);
assert.equal((B.extra.match(/<tr>/g) || []).length, 5, 'cinq critères'); assert.ok(/sur 5, un point par critère/.test(B.extra));
assert.ok(moteur.includes('if(B.extra) z.append(el("div",null,B.extra));'), 'le moteur pose « extra » sous les gestes');
assert.ok(/id="memo-btn" hidden/.test(page) && !/<dialog id="memo">\s*<h3>/.test(page), 'plus de fenêtre « Les critères » : une seule grille');

// Le destinataire est le professeur de la classe de l'élève (cours commun, deux professeurs) ; classe inconnue : aucun nom.
assert.ok(B.gestes[1].includes('à <span data-rappel="prof">ton professeur</span>.'), 'le nom vient du rappel « prof »');
assert.equal(RAPPELS.prof({}, { classe: '2E' }), 'ton professeur, Mme Michiels'); assert.equal(RAPPELS.prof({}, { classe: ' 2e ' }), 'ton professeur, Mme Michiels');
assert.equal(RAPPELS.prof({}, { classe: '2B' }), 'ton professeur, M. Louviaux'); assert.equal(RAPPELS.prof({}, { classe: '' }), '', 'aperçu libre : « ton professeur », sans nom');
assert.ok(moteur.includes('f(lisPartage(), { classe:classeMoteur, email:emailMoteur })'), 'le moteur donne la classe au rappel');

// Une seule vue : la bande « Partie 1 sur 1 » ne dit rien, le moteur la cache (Vincent, 01/12/2026).
assert.ok(moteur.includes('if(vues.length===1) outils.hidden = true;'), 'pas de bande d’avancement pour une seule vue');

// Écran de fin : les mots croisés s'ouvrent d'office pour l'élève qui a tout coché ; une citation réelle, avec sa source.
const grilles = JSON.parse(fs.readFileSync(path.join(racine, 'mots-croises/grilles.json'), 'utf8')).grilles;
assert.ok(typeof FIN.motsCroises === 'string' && grilles[FIN.motsCroises], 'la grille de l’écran de fin existe');
assert.ok(FIN.titre && FIN.bouton && FIN.texte && FIN.citation.auteur && FIN.citation.source, 'écran de fin complet');
assert.ok(moteur.includes('BLOCS.length>1 ? "Étape finale · après les "+BLOCS.length+" étapes" : "Étape finale"'), 'une seule étape : pas de « après les 1 étapes »');

// Sans kiosque : le mode cours de l'extension laisse passer Outlook pour ce cours.
const sites = JSON.parse(fs.readFileSync(path.join(racine, 'pas-a-pas/sites.json'), 'utf8')).cours;
assert.deepEqual(sites[COURS], sites['messagerie-1'], 'sites permis : ceux de Messagerie 01 (Outlook)');

// La page : fichiers communs par leur adresse absolue, versions à jour, plus rien du modèle.
assert.ok(!/À REMPLACER/.test(page), 'plus de « À REMPLACER »');
for (const f of ['pas-a-pas/blocs.js?v=', 'pas-a-pas/sequence-eleve.js', 'pas-a-pas/cloche.js', 'pas-a-pas/recompense.js', 'messagerie-eval/pas-a-pas/fiche.js?v='])
  assert.ok(page.includes('https://root75.github.io/campin-public/' + f), 'index.html charge ' + f);
assert.ok(/blocs\.js\?v=[^"]*grille-20261201[^"]*note-20261201[^"]*vue-20261201/.test(page), 'la page charge le moteur qui porte les mots croisés de fin et NOTE_ETAPE');

// Bloc 0 « Aujourd'hui » (Vincent, 01/12/2026) : le cours collectif s'ouvre par le déroulé du jour, projeté ET sur
// les postes ; puis la correction du devoir ; puis l'évaluation, fiche libre (pas de "blocs" : l'écran de fin et les
// mots croisés restent atteignables).
{
  const seq = JSON.parse(fs.readFileSync(path.join(racine, 'pas-a-pas/sequences.json'), 'utf8'))[COURS];
  assert.ok(seq, 'un conducteur collectif pour ' + COURS);
  assert.equal(seq.ecransSurPostes, true, 'les écrans collectifs partent aussi sur les postes');
  const [jour, correction, evaluation] = seq.moments;
  assert.equal(seq.moments.length, 3);
  assert.equal(jour.type, 'ecran'); assert.equal(jour.titre, 'Aujourd’hui');
  assert.equal(jour.lignes.length, 4, 'un titre et trois lignes : le déroulé tient en trois temps');
  jour.lignes.slice(1).forEach(l => assert.ok(/^\d{1,2} h \d{2} · /.test(l), 'chaque temps commence par son heure : ' + l));
  assert.equal(correction.type, 'ecran'); assert.ok(/tiré au sort/.test(correction.lignes.join(' ')));
  assert.ok(!/bin[ôo]me|déplace|photo|smartphone/i.test(JSON.stringify(seq)), 'ni binôme dispersé, ni photo');
  assert.equal(evaluation.type, 'atelier'); assert.equal(evaluation.blocs, undefined, 'évaluation : la fiche reste libre jusqu’à l’écran de fin');
}
console.log('messagerie-eval : ok');
