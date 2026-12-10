/* « Ouvrir un lien » (Vincent, 03/12/2026, « un peu comme dans Veyon ») : le tableau envoie une adresse à une classe,
   la fiche de chaque poste l'ouvre une fois à côté du cours, et garde une petite carte pour la rouvrir. */
const fs=require('node:fs'),assert=require('node:assert/strict');
const js=fs.readFileSync(require.resolve('../pas-a-pas/tableau.js'),'utf8'),html=fs.readFileSync(require.resolve('../pas-a-pas/tableau.html'),'utf8');
const seq=fs.readFileSync(require.resolve('../pas-a-pas/sequence-eleve.js'),'utf8');
const bout=(t,a,b)=>{const i=t.indexOf(a),j=t.indexOf(b,i);assert.ok(i>=0&&j>i,a);return t.slice(i,j);};
// Tableau : une case cachée tant que le serveur ne connaît pas les liens (serveur pas encore republié).
const tete=html.slice(html.indexOf('<header>'),html.indexOf('</header>'));
assert.match(tete,/<div class="case" id="case-lien" hidden><span class="cl-etiquette">Ouvrir un lien<\/span><div class="cl-actions" id="bloc-seance-liens"><\/div><\/div>/);
assert.ok(tete.indexOf('id="case-chat"')<tete.indexOf('id="case-lien"'),'après le chat de la classe');
const c=bout(js,'function caseLien','/* Vue cours');
assert.match(c,/if\(!d\.liens\) return null;/,'rien sans « liens » du serveur');
assert.match(c,/serveurCl\("ouvrirLien", n, v\)/); assert.match(c,/serveurCl\("fermerLien", n\)/);
assert.match(c,/champ\.type = "url"/); assert.match(c,/e\.key === "Enter"/,'Enter envoie');
assert.match(c,/LIEN_SAISI\[n\]/,'ce qui est tapé survit au redessin');
const bloc=bout(js,'function dessineBlocSeance','/* Les devoirs Classroom');
assert.match(bloc,/Number\(l\.jusqua\) > maintenant/,'un lien dont l’heure est passée ne s’affiche plus');
assert.match(bloc,/d\.liens && d\.liens\[c\]\]\)\]\)/,'la signature suit les liens : pas de redessin pendant la saisie');
assert.match(bloc,/caseLien\(c, d\)/);
// Démo : le faux serveur sait ouvrir et fermer, et refuse une adresse sans https.
assert.match(js,/liens:\{\}/); assert.match(js,/ouvrirLien\(c, u\)\{/); assert.match(js,/fermerLien\(c\)\{/);
// Fiche : le lien arrive avec moment(), s'ouvre une fois par poste, sans extension seulement par un clic.
const l=bout(seq,'const ouverts = new Set();','function recoit');
assert.match(seq,/function recoit\(m\)\{\n(?:\s+(?:\/\/[^\n]*|cadenas\(m && m\.cad\);|rythme = [^\n]*|if\(m && m\.repos\)[^\n]*)\n)*\s+courant = m;\n\s+journal\(m && m\.journal\);\n\s+lien\(m && m\.lien\);/);
// Hors séance (« repos » du serveur) : une question par minute ; la réponse se lit ensuite comme « rien » (04/12/2026).
assert.match(seq,/if\(m && m\.repos\)\{ reposDepuis = reposDepuis \|\| Date\.now\(\); m = m\.plafond \? \{ type: \"atelier\", plafond: m\.plafond \} : null; \} else reposDepuis = 0;/);   // le repos garde le cadenas des blocs (07/12/2026)assert.match(seq,/REPOS = 60000, REPOS_APRES = 15 \* 60000/);
assert.match(l,/\/\^https:\\\/\\\/\/\.test\(l\.url\)/,'https seulement');
assert.match(l,/localStorage\.getItem\("campin-lien:" \+ id\)/,'un rechargement ne rouvre pas');
assert.match(l,/if\(vu \|\| !document\.documentElement\.dataset\.campinExtension\) return;/,'sans extension, jamais d’onglet sans clic');
assert.match(l,/extension\("bonjour"\)\.then\(\(\) => setTimeout\(\(\) => extension\("ouvrir-a-cote", l\.url\)/,'l’extension relit ses sites (cadenas) avant d’ouvrir');
assert.match(l,/setTimeout\(\(\) => extension\("bonjour"\), 16000\)/,'une deuxième relecture à 16 s : l’extension ne relit qu’une fois par 15 s');
assert.match(l,/"sq-lien" \+ \(range \? "" : " grand"\)/,'la carte arrive en grand');
assert.match(seq,/\.sq-lien\.grand\{left:50%;/,'en grand : en haut au milieu');
assert.match(l,/localStorage\.setItem\("campin-lien-clic:" \+ id, "1"\)/,'un clic la range, même après un rechargement');
assert.doesNotMatch(l,/innerHTML/,'rien n’est lu comme du HTML');
console.log('Ouvrir un lien : case du tableau, ouverture unique sur le poste, carte pour rouvrir.');
