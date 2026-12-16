// « Noter les points » sur le portail (Vincent, 15/12/2026) : au signal du tableau, le portail lit les points de l'élève
// par moment() d'un de ses cours et les affiche. Joué dans un vrai navigateur, serveur simulé.
const assert = require('node:assert/strict'), fs = require('node:fs');
const src = fs.readFileSync(__dirname + '/../portail/portail.js', 'utf8');
const bloc = src.slice(src.indexOf('const STYLE_POINTS'), src.indexOf('  const bon = l && typeof l.url'));
assert.ok(bloc.includes('function lienPortail(l){') && bloc.includes('if(pts){ pointsPortail(l); return; }'));
assert.ok(!/innerHTML|insertAdjacentHTML/.test(bloc), 'aucun texte lu comme du HTML');
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { console.log('points-portail : lecture seule (pas de navigateur)'); process.exit(0); }
(async () => {
  let b; try { b = await chromium.launch(); } catch (e) { console.log('points-portail : lecture seule (navigateur absent)'); return; }
  const p = await b.newPage();
  await p.route('https://essai.test/**', r => r.fulfill({ contentType: 'text/html', body: '<body></body>' }));
  await p.goto('https://essai.test/');
  const r = await p.evaluate(async (code) => {
    const appels = [];
    const rep = { mesCours: () => ({ cours: [{ cle: 'messagerie' }] }),
      moment: () => ({ type: 'atelier', repos: true, resultats: { id: 'r9', lignes: [{ cours: 'Form. Num.', evaluation: 'Bilan <b>x</b>', resultat: 'Vert (14/20)', commentaire: 'Bien.', page: '57' }] } }) };
    window.google = { script: { run: { withSuccessHandler(ok){ return { withFailureHandler(){ return new Proxy({}, { get: (_, fn) => rep[fn] ? (...a) => { appels.push([fn, ...a]); setTimeout(() => ok(rep[fn](...a)), 5); } : undefined }); } }; } } } };
    const f = new Function('let seanceOuverte = false, carteLien = null, lienMontre = "", finLien = 0;\n' + code + '  return "autre"; }\nreturn { lienPortail, montrePoints };')();
    const L = { id: 4, url: 'https://louviaux.com/campin-public/points/', jusqua: Date.now() + 60000 };
    f.lienPortail(L); f.lienPortail(L);
    await new Promise(x => setTimeout(x, 100));
    const z = document.getElementById('pt-resultats');
    const out = { appels, texte: z ? z.innerText : '', balises: z ? z.querySelectorAll('td b').length : -1, bouton: z ? z.querySelector('button').disabled : null };
    z.querySelector('button').disabled = false; z.querySelector('button').click();
    out.range = localStorage.getItem('campin-resultats:r9'); out.parti = !document.getElementById('pt-resultats');
    f.montrePoints({ id: 'r9', lignes: [{}] }, '4'); out.revient = !!document.getElementById('pt-resultats');
    f.montrePoints({ id: 'r9', lignes: [{}] }, '5'); out.nouveauClic = !!document.getElementById('pt-resultats');
    return out;
  }, bloc).catch(e => ({ erreur: String(e) }));
  await b.close();
  assert.ok(!r.erreur, r.erreur);
  assert.deepEqual(r.appels, [['mesCours'], ['moment', 'messagerie']], 'une seule lecture par signal');
  assert.ok(/Mes résultats/.test(r.texte) && /Vert/.test(r.texte) && /\(14\/20\)/.test(r.texte) && /Bilan <b>x<\/b>/.test(r.texte) && /Communication\(s\) », p\. 57, comme au tableau/.test(r.texte) && /NUMÉRIQUE : Bilan <b>x<\/b>/.test(r.texte) && /Nom et paraphe/i.test(r.texte), r.texte);
  assert.equal(r.balises, 2, 'le texte de la feuille reste du texte (deux libellés en gras, les nôtres)');
  assert.equal(r.bouton, true); assert.equal(r.range, '4'); assert.equal(r.parti, true); assert.equal(r.revient, false); assert.equal(r.nouveauClic, true, 'un nouveau clic du professeur remontre les points');
  console.log('points-portail : ok');
})().catch(e => { console.error(e); process.exit(1); });
