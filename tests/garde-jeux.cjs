/* La garde des pages de jeu (Vincent, 15/12/2026 : un élève de 3e jouait pendant le cours sur une page de jeu
   publique) : le tableau ajoute la clé du jour, la page la recalcule ; sans elle, la page reste fermée.
   Lancer : node tests/garde-jeux.cjs */
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert/strict');
const lis = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const garde = lis('jeux/garde.js'), tableau = lis('pas-a-pas/tableau.js');
const ctx = vm.createContext({ Intl, Date, Math, URLSearchParams, location: { search: '', pathname: '/' }, history: { replaceState() {} },
  localStorage: { m: {}, getItem(k) { return this.m[k] ?? null; }, setItem(k, v) { this.m[k] = String(v); } } });
ctx.window = ctx; vm.runInContext(garde, ctx);
const i = tableau.indexOf('function cleJeuxJour('), j = tableau.indexOf('\n}\n', i);
vm.runInContext(tableau.slice(i, j + 2), ctx);
assert.equal(ctx.cleJeuxJour(), ctx.Garde.cleJour(), 'la même clé du jour au tableau et sur la page');
assert.notEqual(ctx.Garde.cleJour('2026-12-15'), ctx.Garde.cleJour('2026-12-16'), 'la clé change chaque jour');
// Sans clé : fermé. Avec la clé du jour : ouvert, et retenu pour la journée. Une clé d'un autre jour : fermé.
assert.equal(ctx.Garde.ouvert(), false);
ctx.location.search = '?cle=' + ctx.Garde.cleJour('2020-01-01'); assert.equal(ctx.Garde.ouvert(), false);
ctx.location.search = '?cle=' + ctx.Garde.cleJour(); assert.equal(ctx.Garde.ouvert(), true);
ctx.location.search = ''; assert.equal(ctx.Garde.ouvert(), true, 'rechargée le même jour, la page reste ouverte');
ctx.localStorage.m = {}; ctx.location.search = '?prof=chouette'; assert.equal(ctx.Garde.ouvert(), true);
// Le tableau passe la clé aux pages de ce site seulement ; la page des drapeaux est gardée.
assert.match(tableau, /"cle=" \+ cleJeuxJour\(\)/); assert.match(tableau, /serveurCl\("ouvrirLien", c, adresse\)/);
const d = lis('jeux/drapeaux/index.html');
assert.match(d, /<script src="\.\.\/garde\.js/); assert.match(d, /if\(!Garde\.ouvert\(\)\)\{ Garde\.ferme\(/);
console.log('Garde des pages de jeu : clé du jour partagée, page fermée sans lancement.');
