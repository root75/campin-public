/* La météo du portail (portail/meteo.js, 06/12/2026) : le ciel, les deux prochains moments de la journée d'école,
   l'heure où il fera noir, le conseil pour la récré. Sans réseau : une réponse d'Open-Meteo fabriquée. */
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm'), assert = require('node:assert/strict');
const racine = path.join(__dirname, '..');
const ctx = vm.createContext({ globalThis: null }); ctx.globalThis = ctx;
vm.runInContext(fs.readFileSync(path.join(racine, 'portail/meteo.js'), 'utf8'), ctx);
const { ciel, picto, nuages, chute, prochains, nuit, conseil, lire } = ctx.MeteoEssai;
const mots = l => Array.from(l, x => x.mot);

assert.equal(ciel(0), 'ciel dégagé'); assert.equal(ciel(61), 'pluie'); assert.equal(ciel(95), 'orage');
assert.equal(picto(0), '☀️'); assert.equal(picto(0, false), '🌙'); assert.equal(picto(3, false), '☁️'); assert.equal(picto(61), '🌧️');
assert.deepEqual([0, 1, 2, 3, 61, 95].map(nuages), [0, 1, 2, 3, 3, 3]);
assert.deepEqual([0, 3, 45, 53, 61, 73, 81, 86, 95].map(chute), ['', '', '', 'pluie', 'pluie', 'neige', 'pluie', 'neige', 'pluie']);
assert.match(conseil(12, 61), /pluie/); assert.match(conseil(2, 3), /froid/); assert.equal(conseil(15, 1), '');
assert.match(conseil(12, 1, [{ t: 11, code: 3, proba: 70 }]), /pluie/, 'la pluie prévue tout à l\'heure compte');
assert.match(conseil(7, 1, [{ t: 4, code: 3, proba: 0 }]), /froid/);

// Les deux prochains moments : récré, midi, vers 16 h ; après 16 h 30, demain matin et demain midi.
assert.deepEqual(mots(prochains(new Date(2026, 11, 7, 8, 5))), ['À la récré', 'Ce midi']);
assert.deepEqual(mots(prochains(new Date(2026, 11, 7, 11, 0))), ['Ce midi', 'Vers 16 h']);
assert.deepEqual(mots(prochains(new Date(2026, 11, 7, 14, 0))), ['Vers 16 h', 'Demain matin']);
assert.deepEqual(mots(prochains(new Date(2026, 11, 7, 17, 0))), ['Demain matin', 'Demain midi']);
assert.equal(prochains(new Date(2026, 11, 31, 18, 0))[0].jour, '2027-01-01', 'le lendemain change de mois et d\'année');

// Une réponse d'Open-Meteo (heures locales, forecast_days=2).
const heures = [], temp = [], codes = [], probas = [];
for (const j of ['2026-12-07', '2026-12-08']) for (let h = 0; h < 24; h++) {
  heures.push(`${j}T${String(h).padStart(2, '0')}:00`); temp.push(h === 13 ? 8.4 : 6); codes.push(h === 16 ? 61 : 3); probas.push(h === 16 ? 80 : 10);
}
const m = { current: { temperature_2m: 5.6, weather_code: 3, is_day: 1 },
  hourly: { time: heures, temperature_2m: temp, weather_code: codes, precipitation_probability: probas },
  daily: { time: ['2026-12-07', '2026-12-08'], sunset: ['2026-12-07T16:39', '2026-12-08T16:39'] } };
const v = lire(m, new Date(2026, 11, 7, 11, 0));
assert.equal(v.t, 6); assert.equal(v.picto, '☁️'); assert.equal(v.ciel, 'ciel couvert');
assert.deepEqual(Array.from(v.suite, p => [p.mot, p.t, p.code, p.proba]), [['Ce midi', 8, 3, 10], ['Vers 16 h', 6, 61, 80]]);
assert.equal(v.nuages, 3); assert.equal(v.chute, '', 'ciel couvert : rien ne tombe'); assert.equal(v.nuit, '16 h 39'); assert.match(v.conseil, /pluie/);
assert.equal(nuit(m, new Date(2026, 11, 7, 17, 0)), '', 'le soleil déjà couché : rien');
assert.equal(lire({ current: { temperature_2m: null, weather_code: 0 }, hourly: { time: [] } }, new Date()), null);

// La page : le panneau garde son id, meteo.js est chargé par son adresse absolue, portail.js ne fait plus la météo.
const html = fs.readFileSync(path.join(racine, 'portail/index.html'), 'utf8');
assert.match(html, /<div class="panneau" id="meteo" hidden>[\s\S]*id="meteo-picto"[\s\S]*id="meteo-suite"[\s\S]*id="meteo-nuit" hidden/);
assert.match(html, /<script src="https:\/\/root75\.github\.io\/campin-public\/portail\/meteo\.js"><\/script>/);
assert.doesNotMatch(fs.readFileSync(path.join(racine, 'portail/portail.js'), 'utf8'), /open-meteo/);
assert.doesNotMatch(fs.readFileSync(path.join(racine, 'portail/meteo.js'), 'utf8'), /setInterval/, 'aucune minuterie : les nuages sont en CSS');
assert.match(html, /prefers-reduced-motion:reduce\)\{\.meteo-nuages span\{animation:none/, 'nuages immobiles si le poste demande moins d\'animations');
console.log('meteo : ok');
