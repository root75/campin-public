/* Le plateau de la classe (Vincent, 13/12/2026) : ce qui le branche, sans navigateur. Le jeu lui-même est joué dans
   Chromium par outils/essai-plateau.cjs, et les règles par outils/pas-a-pas/essai-plateau.cjs du dépôt privé. */
const fs = require('node:fs'), assert = require('node:assert/strict');
const lis = f => fs.readFileSync(require.resolve('../pas-a-pas/' + f), 'utf8');
const js = lis('plateau.js'), fiche = lis('sequence-eleve.js'), tableau = lis('tableau.js'), html = lis('tableau.html');

// La fiche charge plateau.js au premier besoin et lui passe la partie reçue de moment().
assert.match(fiche, /plateauClasse\(m && m\.pl\);/);
assert.match(fiche, /pas-a-pas\/plateau\.js\?v=/);
// Le tableau charge plateau.js au premier lancement (19/12/2026 : plus à l'ouverture) ; l'étape de fin garde ses trois boutons : pas un de plus (Vincent, 08/12/2026).
assert.doesNotMatch(html, /pas-a-pas\/plateau\.js\?v=/);
assert.match(tableau, /pas-a-pas\/plateau\.js\?v=/);
assert.match(tableau, /await chargePlateau\(\);/);
const etape = tableau.slice(tableau.indexOf('function etapeRevisions'), tableau.indexOf('function tableTrace'));
assert.equal((etape.match(/\bb\("/g) || []).length, 3, 'trois boutons à l\'étape de fin, comme avant le plateau');
// Le bouton de fin déplie le choix des jeux (Vincent, 13/12/2026 : « moi je clique sur quel jeu on lance ») : plus d'alternance.
// Depuis l'espace jeux (13/12/2026 au soir) : le bouton ouvre la liste des jeux, qui lance l'un ou l'autre.
assert.match(etape, /ouvreJeux\(cl\)/);
assert.match(etape, /serveurCl\("plateauEnsemble", cl, "lancer"\)/); assert.match(etape, /serveurCl\("motsCroisesEnsemble", cl, j\.id\)/);
assert.ok(!/finEnsemble/.test(etape), 'plus d\'alternance décidée par le serveur');
// Au tableau du plateau : une nouvelle manche, et la partie prolongée tant que le plateau est ouvert.
assert.match(js, /Nouvelle manche/); assert.match(js, /etat\.prolonge = setInterval/); assert.match(js, /clearInterval\(ouvert\.prolonge\)/);
assert.match(etape, /Plateau\.tableau\(/); assert.match(etape, /MotsCroisesEnsemble\.ouvre\(/);
// La démo du tableau sait jouer le plateau.
['plateauEnsemble(', 'arreterPlateau(', 'plateauClasse('].forEach(f => assert.ok(tableau.includes('  ' + f), f));
// Le dessin ne connaît aucune réponse : pas de défi écrit dans le site public.
assert.ok(!/Qui suis-je/.test(js) && !/r:\s*\[/.test(js));
// Une case par numéro, de 0 à e.cases ; le pion de l'élève n'est marqué qu'une fois.
assert.match(js, /for\(let i = 0; i <= total; i\+\+\)/);
// Les surprises ne sont que du dessin : un décor par case (0 à 30), des cases cadeau hors des portes et de l'arrivée.
// Un monde par semaine (14/12/2026) : chaque monde a son décor de 31 cases ; la semaine 51 tombe sur le grand Nord.
const mondes = [...js.matchAll(/\{ nom: "([^"]+)", d: "([^"]+)" \}/g)].map(m => ({ nom: m[1], d: m[2].split(' ') }));
assert.ok(mondes.length >= 5); mondes.forEach(m => assert.equal(m.d.length, 31, m.nom));
assert.match(mondes[51 % mondes.length].nom, /Nord/);
// Les emojis tiennent sur les PC de l'école : pas d'assemblage (ZWJ), pas de sélecteur de peau.
mondes.forEach(m => m.d.forEach(x => assert.ok(!/\u200d|[\u{1F3FB}-\u{1F3FF}]/u.test(x), m.nom + ' ' + x)));
const cadeaux = [...js.matchAll(/^\s{4}(\d+): "/gm)].map(m => Number(m[1]));
assert.ok(cadeaux.length >= 8 && cadeaux.every(c => c > 0 && c < 30 && c !== 10 && c !== 20), String(cadeaux));
assert.match(js, /prefers-reduced-motion/);
console.log('plateau : OK');
// Le direct (14/12/2026) : un plateau qui bouge au tableau envoie un signal (au plus un toutes les 8 s), et le signal
// fait relire le plateau du poste tout de suite ; la relecture de 20 s reste le secours.
assert.match(js, /window\.signalDirect\(\)/); assert.match(js, /> 8000/);
assert.match(js, /window\.Plateau = \{[^}]*\brelire\b/); assert.match(fiche, /window\.Plateau\.relire\(\)/);
