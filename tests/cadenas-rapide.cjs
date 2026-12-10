/* Le cadenas suit le professeur tout de suite (Vincent, 10/12/2026) : moment() porte l'état du cadenas de la classe
   (m.cad) ; la fiche prévient l'extension (« bonjour ») dès qu'il change, jamais à la première réponse, et une seconde
   fois 16 s plus tard (l'extension ne relit qu'une fois par 15 s). */
const fs = require('node:fs'), assert = require('node:assert/strict');
const seq = fs.readFileSync(__dirname + '/../pas-a-pas/sequence-eleve.js', 'utf8');
const a = seq.indexOf('    let cadVu;'), b = seq.indexOf('    function recoit(m){');
assert.ok(a > 0 && b > a, 'la fonction cadenas précède recoit');
const dits = [], plus_tard = [];
const cadenas = new Function('extension', 'setTimeout', seq.slice(a, b) + '\nreturn cadenas;')(x => dits.push(x), (f, ms) => plus_tard.push([f, ms]));
cadenas(undefined);                       // première réponse, sans cadenas
cadenas('');                              // toujours rien
assert.deepEqual(dits, []);
cadenas('1|2|messagerie|1');              // le professeur pose le cadenas
assert.deepEqual(dits, ['bonjour']); assert.equal(plus_tard[0][1], 16000);
plus_tard[0][0](); assert.deepEqual(dits, ['bonjour', 'bonjour']);
cadenas('1|2|messagerie|1');              // rien n'a changé : pas de question au serveur
assert.equal(dits.length, 2);
cadenas(undefined);                       // « Libre »
assert.equal(dits.length, 3);
{ // Une fiche qui s'ouvre sous cadenas ne dit rien : l'extension vient d'être prévenue par le chargement.
  const d2 = []; const c2 = new Function('extension', 'setTimeout', seq.slice(a, b) + '\nreturn cadenas;')(x => d2.push(x), () => {});
  c2('1|2||0'); assert.deepEqual(d2, []); }
assert.match(seq, /function recoit\(m\)\{\n\s+cadenas\(m && m\.cad\);/, 'lu avant que le « repos » ne réduise la réponse');
console.log('Cadenas rapide : la fiche prévient l’extension quand le cadenas change.');
