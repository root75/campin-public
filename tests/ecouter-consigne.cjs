// « 🔊 Écouter la consigne » (idée 5, 03/12/2026) : le moteur (pas-a-pas/blocs.js) pose le bouton sous le titre de l'étape,
// lit le but et le geste affiché avec la synthèse vocale du navigateur, et coupe la lecture quand on change d'étape.
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const js = fs.readFileSync(path.join(__dirname, '../pas-a-pas/blocs.js'), 'utf8');
const bout = (a, b) => { const i = js.indexOf(a); assert.ok(i >= 0, a); return js.slice(i, js.indexOf(b, i)); };
assert.match(js, /const VOIX = typeof speechSynthesis !== "undefined" && typeof SpeechSynthesisUtterance !== "undefined";/, 'sans synthèse vocale, pas de bouton');
const lire = bout('function texteAEcouter', 'function boutonEcouter');
assert.match(lire, /\.faire ol\.etapes > li"\)\]\.filter\(vu\)/, 'seuls les gestes affichés (un geste à la fois)');
assert.match(lire, /"\.but-geste", "label > span", "\.attention"/, 'le but du geste, le geste, son « attention »');
assert.match(lire, /Extended_Pictographic/, 'les émojis ne sont pas lus');
const b = bout('function boutonEcouter', '/* Un geste à la fois');
assert.match(b, /u\.lang = "fr-BE"/); assert.match(b, /\/\^fr\/i\.test\(v\.lang\)/, 'une voix française');
assert.match(b, /if\(speechSynthesis\.speaking\)\{ speechSynthesis\.cancel\(\); return; \}/, 'un deuxième clic arrête');
assert.match(b, /h\.after\(b\)/, 'sous le titre de l’étape');
const a = bout('function affiche(){', '\n}\n');
assert.match(a, /if\(VOIX\) speechSynthesis\.cancel\(\);/, 'changer d’étape coupe la lecture');
assert.match(a, /rythmeGestes\(z, \{ avant, suite:boutonSuite \}\);\n\s+boutonEcouter\(z\);/);
assert.doesNotMatch(lire + b, /innerHTML|fetch\(|sendBeacon/, 'rien n’est lu comme du HTML ni envoyé');
console.log('Écouter la consigne : bouton sous le titre, but et geste affiché, voix française, coupée au changement d’étape.');
