(() => {
/* La météo du portail (Vincent, 22/11/2026 : « un petit clin d'œil » ; rendue plus vivante le 06/12/2026).
   Open-Meteo, sans clé ni compte, à Tournai : le ciel en grand, les deux prochains moments de la journée d'école
   (la récré, le temps de midi, vers 16 h ; après 16 h, demain matin et demain midi), l'heure où il fera noir, et un
   conseil pour la récré. Seuls de petits nuages dérivent lentement dans le panneau (Vincent, 06/12/2026), en CSS.
   Si le poste bloque Open-Meteo, le panneau reste caché. Chargé par son adresse absolue, comme les autres scripts. */
const ADRESSE = "https://api.open-meteo.com/v1/forecast?latitude=50.6056&longitude=3.3878"
  + "&current=temperature_2m,weather_code,is_day&hourly=temperature_2m,weather_code,precipitation_probability"
  + "&daily=sunset&forecast_days=2&timezone=Europe%2FBrussels";

/* ----- Ce qui se calcule sans page (vérifié par tests/meteo.cjs). ----- */
// Codes WMO d'Open-Meteo : le plus grand code de chaque famille, son mot et son pictogramme.
const CIEL = [[0,"ciel dégagé","☀️"],[2,"quelques nuages","🌤️"],[3,"ciel couvert","☁️"],[48,"brouillard","🌫️"],
  [57,"bruine","🌦️"],[67,"pluie","🌧️"],[77,"neige","🌨️"],[82,"averses","🌦️"],[86,"averses de neige","🌨️"],[99,"orage","⛈️"]];
function famille(code){ return CIEL.find(([max]) => code <= max) || null; }
function ciel(code){ const f = famille(code); return f ? f[1] : ""; }
/** Le pictogramme ; la nuit, un ciel dégagé ou peu nuageux montre la lune. */
function picto(code, jour = true){ const f = famille(code); if(!f) return ""; return !jour && code <= 2 ? "🌙" : f[2]; }
/** Combien de petits nuages dérivent dans le panneau : aucun par ciel dégagé, un, deux, puis trois dès que c'est couvert. */
function nuages(code){ return code <= 0 ? 0 : code <= 1 ? 1 : code <= 2 ? 2 : 3; }
/** Ce qui tombe vraiment en ce moment : « neige », « pluie » ou rien. */
function chute(code){ return code >= 71 && code <= 77 || code === 85 || code === 86 ? "neige" : code >= 51 && code <= 67 || code >= 80 && code <= 82 || code >= 95 ? "pluie" : ""; }
function pluvieux(code, proba = 0){ return code >= 51 && code <= 67 || code >= 80 && code <= 82 || code >= 95 || proba >= 50; }
const pad = n => String(n).padStart(2, "0");
const jourIso = d => d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
/** Les deux prochains moments de la journée d'école, d'après l'heure locale. */
const MOMENTS = [[10, "À la récré"], [13, "Ce midi"], [16, "Vers 16 h"]];
function prochains(maintenant){
  const h = maintenant.getHours() + maintenant.getMinutes() / 60, jour = jourIso(maintenant);
  const restent = MOMENTS.filter(([heure]) => heure + .5 > h).map(([heure, mot]) => ({ heure, mot, jour }));
  if(restent.length >= 2) return restent.slice(0, 2);
  const demain = new Date(maintenant); demain.setDate(demain.getDate() + 1);
  const d = jourIso(demain);
  return restent.concat([{ heure: 8, mot: "Demain matin", jour: d }, { heure: 13, mot: "Demain midi", jour: d }]).slice(0, 2);
}
/** Le temps prévu à un moment : relu dans la série horaire d'Open-Meteo (heures locales « AAAA-MM-JJTHH:00 »). */
function prevu(m, moment){
  const i = m.hourly.time.indexOf(moment.jour + "T" + pad(moment.heure) + ":00");
  if(i < 0) return null;
  if(typeof m.hourly.temperature_2m[i] !== "number") return null;
  const t = Math.round(m.hourly.temperature_2m[i]), code = m.hourly.weather_code[i], proba = m.hourly.precipitation_probability?.[i] ?? 0;
  return Number.isFinite(t) ? { ...moment, t, code, proba } : null;
}
/** « 16 h 41 » si le soleil se couche encore aujourd'hui, sinon rien. */
function nuit(m, maintenant){
  const s = m.daily?.sunset?.find(x => x.startsWith(jourIso(maintenant)));
  if(!s) return "";
  const [h, mn] = s.slice(11, 16).split(":").map(Number);
  return h * 60 + mn > maintenant.getHours() * 60 + maintenant.getMinutes() ? h + " h " + pad(mn) : "";
}
function conseil(t, code, suite = []){
  if(pluvieux(code) || suite.some(p => pluvieux(p.code, p.proba))) return "Pour la récré : prends de quoi te couvrir de la pluie.";
  const froid = Math.min(t, ...suite.map(p => p.t)), chaud = Math.max(t, ...suite.map(p => p.t));
  if(froid <= 5) return "Pour la récré : il fait froid, prends ta veste.";
  if(chaud >= 25) return "Pour la récré : il fait chaud, pense à boire de l'eau.";
  return "";
}
/** Tout ce que le panneau affiche, à partir de la réponse d'Open-Meteo. */
function lire(m, maintenant){
  if(typeof m.current?.temperature_2m !== "number") return null;
  const t = Math.round(m.current.temperature_2m), code = m.current.weather_code;
  const suite = prochains(maintenant).map(x => prevu(m, x)).filter(Boolean);
  return { t, picto: picto(code, m.current.is_day !== 0), ciel: ciel(code), nuages: nuages(code), chute: chute(code), suite, nuit: nuit(m, maintenant), conseil: conseil(t, code, suite) };
}
globalThis.MeteoEssai = { ciel, picto, nuages, chute, pluvieux, prochains, prevu, nuit, conseil, lire };

/* ----- La page. ----- */
if(typeof document === "undefined" || typeof fetch !== "function") return;
const $ = id => document.getElementById(id);
if(!$("meteo")) return;
fetch(ADRESSE).then(r => r.ok ? r.json() : Promise.reject()).then(m => {
  const v = lire(m, new Date());
  if(!v) return;
  $("meteo-picto").textContent = v.picto;
  $("meteo-temp").textContent = v.t + "°";
  $("meteo-ciel").textContent = v.ciel;
  $("meteo-suite").replaceChildren(...v.suite.map(p => {
    const li = document.createElement("li");
    li.textContent = p.mot + " : " + picto(p.code) + " " + p.t + "°" + (p.proba >= 30 ? " · pluie " + p.proba + " %" : "");
    return li;
  }));
  $("meteo-nuit").textContent = v.nuit ? "Il fera noir vers " + v.nuit + "." : "";
  $("meteo-nuit").hidden = !v.nuit;
  $("meteo-conseil").textContent = v.conseil;
  $("meteo").dataset.nuages = v.nuages;
  if(v.chute) $("meteo").dataset.chute = v.chute;
  $("meteo").hidden = false;
}).catch(() => {});
})();
