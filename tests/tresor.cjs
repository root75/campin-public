// node tests/tresor.cjs — le trésor de classe (pot à étoiles) est retiré (Vincent, 07/12/2026) : les élèves cochaient
// des gestes non faits pour remplir le pot et débloquer le jeu de fin d'heure. Ce test garde qu'il ne revienne pas.
const fs = require('node:fs'), vm = require('node:vm'), assert = require('node:assert/strict');
const lis = f => fs.readFileSync(__dirname + '/../' + f, 'utf8');
const sansCommentaires = s => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');

/* La fiche : même si le serveur envoie encore r.tresor, rien ne s'affiche. */
const crees = [];
const noeud = tag => { const n = { tag, id: '', enfants: [], classList: { add(){}, remove(){} }, setAttribute(){}, append(...e){ n.enfants.push(...e); },
  remove(){}, querySelector: () => noeud('a') }; crees.push(n); return n; };
const ctx = vm.createContext({ document: { createElement: noeud, getElementById: () => null, addEventListener(){}, head: noeud('head'), body: noeud('body') },
  window: {}, setTimeout: () => 0, clearTimeout() {} });
vm.runInContext(lis('pas-a-pas/recompense.js') + '\nglobalThis.R = Recompense;', ctx);
assert.equal(ctx.window.Tresor, undefined, 'plus de module Tresor');
crees.length = 0;
ctx.R.montre({ type: 'atelier', tresor: 12, tresorPresents: 8, tresorPot: 3, tresorPaliers: 1, tresorSeance: 5000 });
assert.equal(crees.length, 0, 'une réponse qui porte encore des étoiles ne dessine rien');

/* Ni la fiche, ni le tableau, ni le style n'en parlent encore. */
const src = sansCommentaires(lis('pas-a-pas/recompense.js'));
assert.doesNotMatch(src, /tresor|pot-classe/i);
assert.doesNotMatch(src, /google\.script/, 'recompense.js n\'appelle pas le serveur');
const tableau = lis('pas-a-pas/tableau.js');
assert.doesNotMatch(tableau, /d\.tresor|t\.id = "tresor"|defi-classe|projeter-defi-pot/, 'le tableau n\'affiche plus le trésor ni le jeu');
assert.doesNotMatch(lis('pas-a-pas/tableau.html'), /\.tresor\b/);
assert.doesNotMatch(lis('pas-a-pas/fiche.css'), /pot-classe|#tresor|\.bocal/);
assert.ok(!fs.existsSync(__dirname + '/../pas-a-pas/defi-classe.html'), 'le jeu débloqué par le pot est retiré');
console.log('tresor (retiré) : OK');
