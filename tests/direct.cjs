/* Le direct par srv-campin (07/12/2026) : les postes relisent moment() quand le tableau envoie un signal,
   et retombent sur Google toutes les 5 s dès que srv-campin ne répond plus. Le tableau signale après chaque
   appel qui change quelque chose, jamais après une lecture, et ses appels gardent leurs gestionnaires. */
const fs = require('node:fs'), assert = require('node:assert/strict');
const tab = fs.readFileSync(require.resolve('../pas-a-pas/tableau.js'), 'utf8');
const seq = fs.readFileSync(require.resolve('../pas-a-pas/sequence-eleve.js'), 'utf8');
const bout = (t, a, b) => { const i = t.indexOf(a), j = t.indexOf(b, i); assert.ok(i >= 0 && j > i, a); return t.slice(i, j); };

// Allumé le 07/12 (Vincent : « pose la stratégie Chrome sur EC1 et allume le direct »).
assert.match(tab, /const DIRECT = \{ essayer: true, adresse: "https:\/\/direct\.louviaux\.com:8443" \};/);
assert.match(seq, /const DIRECT = \{ essayer: true, adresse: "https:\/\/direct\.louviaux\.com:8443"/);

(async () => {
  // ---- Tableau : l'enveloppe de google.script.run
  const bloc = bout(tab, 'const DIRECT = {', '\nconst $ = id');
  const envois = [], appels = [];
  const runner = (succes, echec) => ({
    withSuccessHandler: h => runner(h, echec), withFailureHandler: h => runner(succes, h),
    withUserObject: () => runner(succes, echec),
    piloter: (...a) => { appels.push(['piloter', a]); setTimeout(() => succes && succes('ok-piloter'), 1); },
    donnees: (...a) => { appels.push(['donnees', a]); setTimeout(() => succes && succes('ok-donnees'), 1); },
    rate: () => setTimeout(() => echec && echec(new Error('non')), 1),
  });
  const google = { script: { run: runner(null, null) } };
  const fetch = (url, o) => { envois.push([url, o.method]); return Promise.resolve({}); };
  const localStorage = { getItem: () => null };
  // Le bloc porte aussi « un seul tableau à la fois » (MAIN, tests/tableau-une-main.cjs) : ici sans canal ni prise de main.
  new Function('google', 'fetch', 'localStorage', 'BroadcastChannel', 'const SUIVI = google.script.run;\n' + bloc)(google, fetch, localStorage, undefined);
  const attend = ms => new Promise(r => setTimeout(r, ms));
  const r1 = await new Promise(ok => google.script.run.withSuccessHandler(ok).withFailureHandler(() => ok('ko')).piloter('c', 1));
  assert.equal(r1, 'ok-piloter', 'le gestionnaire du tableau reçoit toujours la réponse');
  const r2 = await new Promise(ok => google.script.run.withFailureHandler(() => ok('ko')).withSuccessHandler(ok).donnees('c'));
  assert.equal(r2, 'ok-donnees', 'ordre inverse des gestionnaires');
  const e = await new Promise(ok => google.script.run.withSuccessHandler(() => ok('?')).withFailureHandler(err => ok(err.message)).rate());
  assert.equal(e, 'non', 'un échec arrive au gestionnaire d’échec');
  assert.equal(typeof google.script.run.piloter, 'function', 'typeof … === "function" reste vrai');
  google.script.run.piloter('c', 2); google.script.run.piloter('c', 3);   // sans gestionnaire, deux appels d'un clic
  await attend(400);
  assert.deepEqual(envois, [['https://direct.louviaux.com:8443/signal', 'POST']], 'un seul signal, après piloter et pas après donnees');
  assert.deepEqual(appels.map(a => a[0]), ['piloter', 'donnees', 'piloter', 'piloter']);

  // ---- Poste : écoute du direct
  const ecoute = bout(seq, 'const DIRECT = {', '\n  /* Un seul onglet');
  let flux = null, relus = 0;
  class EventSource { constructor(u){ this.u = u; this.ec = {}; flux = this; } addEventListener(n, f){ this.ec[n] = f; } }
  const f2 = () => Promise.resolve({ json: () => ({ actif: true }) });
  const timers = [];
  const env = new Function('EventSource', 'fetch', 'setTimeout', 'AbortController', ecoute + '\nreturn { ecouteDirect, direct, DIRECT };')(
    EventSource, f2, (fn, ms) => { timers.push(ms); if(ms <= 3000) fn(); }, undefined);
  env.ecouteDirect(() => relus++);
  await attend(10);
  assert.equal(flux.u, 'https://direct.louviaux.com:8443/flux');
  flux.ec.bonjour(); assert.ok(env.direct.branche, 'branché après « bonjour »'); assert.equal(relus, 1, 'une relecture à la connexion');
  flux.ec.signal(); assert.equal(relus, 2, 'un signal = une relecture'); assert.ok(timers.some(ms => ms <= 3000), 'étalée sur 0 à 3 s');
  flux.onerror(); assert.equal(env.direct.branche, false, 'coupure : retour à Google');
  flux.ec.bonjour(); assert.equal(relus, 3, 'reconnexion : on relit ce qu’on a pu manquer');

  // Interrupteur coupé côté serveur : aucune connexion.
  flux = null;
  const env2 = new Function('EventSource', 'fetch', 'setTimeout', 'AbortController', ecoute + '\nreturn { ecouteDirect, direct };')(
    EventSource, () => Promise.resolve({ json: () => ({ actif: false }) }), setTimeout, undefined);
  env2.ecouteDirect(() => {}); await attend(10);
  assert.equal(flux, null, 'srv-campin coupé : la fiche reste sur Google');
  // srv-campin injoignable (maison) : aucune erreur, aucune connexion.
  const env3 = new Function('EventSource', 'fetch', 'setTimeout', 'AbortController', ecoute + '\nreturn { ecouteDirect, direct };')(
    EventSource, () => Promise.reject(new Error('ERR_NAME_NOT_RESOLVED')), setTimeout, undefined);
  env3.ecouteDirect(() => {}); await attend(10);
  assert.equal(flux, null);
  // Le rythme : 30 s branché, 5 s sinon ; la relecture du signal repart du compteur.
  assert.match(seq, /const pas = \(\) => direct\.branche && rythme === RYTHME \? DIRECT\.calme : rythme;/);
  // Onglet caché : pas de moment(), l'extension relit le cadenas à la place (10/12/2026).
  assert.match(seq, /ecouteDirect\(\(\) => \{ dernier = Date\.now\(\); if\(document\.hidden\)\{ extension\("bonjour"\); setTimeout\(\(\) => demande\(true\), Math\.random\(\) \* 3000\); \} else demande\(\); \}\);/);
  console.log('direct : ok');
})().catch(e => { console.error(e); process.exit(1); });
