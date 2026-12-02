/* La couleur du portail au choix de l'élève (portail/couleur.js) : chaque couleur doit rester lisible, en clair comme en
   sombre. On calcule ici les contrastes (WCAG) : la couleur comme texte sur les fonds du portail, et le texte posé sur un
   bouton de cette couleur. Sous 4,5 pour 1, la couleur est refusée. Jouée dans Chromium : outils/essai-saisons.cjs. */
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm'), assert = require('node:assert/strict');
const racine = path.join(__dirname, '..');
const source = fs.readFileSync(path.join(racine, 'portail/couleur.js'), 'utf8');
const html = fs.readFileSync(path.join(racine, 'portail/index.html'), 'utf8');
const ctx = vm.createContext({ globalThis: null }); ctx.globalThis = ctx;
vm.runInContext(source, ctx);
const COULEURS = Array.from(ctx.CouleurEssai.COULEURS);

const lum = h => { const [r, g, b] = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(v => v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * r + .7152 * g + .0722 * b; };
const contraste = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); };
// Les fonds du portail, relus dans la page : en clair et en sombre (--fond, --fond2, --carte).
const fonds = bloc => ['fond', 'fond2', 'carte'].map(n => bloc.match(new RegExp(`--${n}:(#[0-9a-f]{6})`))[1]);
const clairs = fonds(html.match(/:root\{([^}]*)\}/)[1]), sombres = fonds(html.match(/:root\[data-theme="dark"\]\{([^}]*)\}/)[1]);
assert.equal(clairs.length + sombres.length, 6);

assert.equal(COULEURS.length, 6); assert.equal(new Set(COULEURS.map(c => c.id)).size, 6);
// La première est celle de la page : mêmes valeurs que la feuille de style, rien n'est réécrit pour elle.
assert.deepEqual([COULEURS[0].id, COULEURS[0].clair, COULEURS[0].sombre, COULEURS[0].sur], ['ecole', '#1f4e79', '#ffbe2e', '#1a1400']);
assert.match(html, /--accent:#1f4e79; --sur-accent:#ffffff;/); assert.match(html, /--accent:#ffbe2e; --sur-accent:#1a1400;/);
let pire = 99;
for (const c of COULEURS) {
  assert.match(c.id, /^[a-z]+$/); assert.ok(c.nom.length >= 4, c.id + ' : un nom lu à l\'élève');
  for (const v of [c.clair, c.sombre, c.sur]) assert.match(v, /^#[0-9a-f]{6}$/);
  const mesures = [...clairs.map(f => contraste(c.clair, f)), contraste('#ffffff', c.clair), ...sombres.map(f => contraste(c.sombre, f)), contraste(c.sur, c.sombre)];
  for (const m of mesures) { pire = Math.min(pire, m); assert.ok(m >= 4.5, `${c.id} : contraste ${m.toFixed(2)} sous 4,5 pour 1`); }
}
// Le choix reste dans le navigateur ; le script n'appelle personne et ne touche que le portail.
assert.match(source, /localStorage\.setItem\("portail-couleur"/);
assert.doesNotMatch(source, /https?:\/\/|\bfetch\(|google\.script|innerHTML/);
assert.equal(html.split('<script src="https://root75.github.io/campin-public/portail/couleur.js"></script>').length, 2);
console.log(`couleur : six couleurs lisibles en clair et en sombre (contraste le plus faible : ${pire.toFixed(2)} pour 1).`);
