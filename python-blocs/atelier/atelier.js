/* « Des blocs au Python » : les blocs, leur traduction en Python et le déroulement des missions.
   Règle : un bloc d'instruction = une ligne de Python. C'est ce qui permet de montrer la ligne d'un bloc, et l'inverse. */
/* Deux séries de missions (missions.js) : celle de l'adresse nue, sur Python 01 à 03, et « ?serie=si », sur le if de Python 04. */
const SERIE = new URLSearchParams(location.search).get("serie") === "si" ? "si" : "";
const LES = SERIE ? MISSIONS_SI : MISSIONS, LIB = SERIE ? LIBRE_SI : LIBRE;
const $ = id => document.getElementById(id);
const el = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h) e.innerHTML = h; return e; };
const txt = (t, c, s) => { const e = el(t, c); e.textContent = s; return e; };

/* ----- Les blocs ----- */
/** Le nom d'une variable, en liste : on ne la supprime ni ne la renomme dans une mission. */
class ChampNom extends Blockly.FieldVariable {
  getOptions(cache) {
    const o = super.getOptions(cache);
    return actuelle === LIB ? o : o.filter(x => x[1] !== Blockly.DELETE_VARIABLE_ID && x[1] !== Blockly.RENAME_VARIABLE_ID);
  }
  static fromJson(o) { return new ChampNom(o.variable); }
}
Blockly.fieldRegistry.register("champ_nom", ChampNom);
const instruction = { previousStatement: null, nextStatement: null, inputsInline: true };
const valeur = { output: null, inputsInline: true };
const SI = "#be185d", condition = { type: "input_value", name: "C", check: "Boolean" }, dedans = name => [{ type: "input_statement", name }];
const trou = name => ({ type: "input_value", name });
Blockly.common.defineBlocksWithJsonArray([
  { type: "debut", message0: "Début", nextStatement: null, colour: "#5b6873" },
  { type: "afficher", message0: "afficher %1", args0: [trou("A")], ...instruction, colour: "#2b6cb0" },
  { type: "afficher2", message0: "afficher %1 et %2", args0: [trou("A"), trou("B")], ...instruction, colour: "#2b6cb0" },
  { type: "mettre", message0: "mettre %1 à %2", args0: [{ type: "champ_nom", name: "NOM", variable: "vies" }, trou("A")], ...instruction, colour: "#b45309" },
  { type: "variable", message0: "%1", args0: [{ type: "champ_nom", name: "NOM", variable: "vies" }], ...valeur, colour: "#b45309" },
  { type: "texte", message0: "« %1 »", args0: [{ type: "field_input", name: "T", text: "écris ici" }], ...valeur, output: "String", colour: "#1f7a4d" },
  { type: "nombre", message0: "%1", args0: [{ type: "field_number", name: "N", value: 0 }], ...valeur, output: "Number", colour: "#6b46a8" },
  { type: "calcul", message0: "%1 %2 %3", args0: [trou("A"), { type: "field_dropdown", name: "OP", options: [["+", "+"], ["−", "-"], ["×", "*"], ["÷", "/"]] }, trou("B")], ...valeur, colour: "#6b46a8" },
  { type: "demander", message0: "demander « %1 »", args0: [{ type: "field_input", name: "T", text: "Ta question ? " }], ...valeur, colour: "#0f766e" },
  { type: "entier", message0: "nombre entier de %1", args0: [trou("A")], ...valeur, colour: "#6b46a8" },
  // Python 04. Le trou du « si » n'accepte qu'une comparaison (ou une variable, un calcul).
  { type: "comparaison", message0: "%1 %2 %3", args0: [trou("A"), { type: "field_dropdown", name: "OP", options: [["=", "=="], ["≠", "!="], [">", ">"], ["<", "<"], ["≥", ">="], ["≤", "<="]] }, trou("B")], ...valeur, output: "Boolean", colour: SI },
  { type: "si", message0: "si %1 alors", args0: [condition], message1: "%1", args1: dedans("OUI"), ...instruction, colour: SI },
  { type: "si_sinon", message0: "si %1 alors", args0: [condition], message1: "%1", args1: dedans("OUI"), message2: "sinon", message3: "%1", args3: dedans("NON"), ...instruction, colour: SI }
]);

/* ----- Des blocs au Python ----- */
const VIDE = "…";
const chaine = s => '"' + String(s).replace(/\\/g, "\\\\").replace(/"/g, '\\"') + '"';
const FORT = { "==": 0, "!=": 0, ">": 0, "<": 0, ">=": 0, "<=": 0, "+": 1, "-": 1, "*": 2, "/": 2 };
const operation = c => c && (c.type === "calcul" || c.type === "comparaison");
/** Une valeur en Python. Les parenthèses n'apparaissent que si le calcul en a besoin. */
function ecrit(b) {
  if (!b) return VIDE;
  const dans = n => b.getInputTargetBlock(n);
  switch (b.type) {
    case "texte": return chaine(b.getFieldValue("T"));
    case "nombre": return String(b.getFieldValue("N"));
    case "variable": return b.getField("NOM").getText();
    case "demander": return "input(" + chaine(b.getFieldValue("T")) + ")";
    case "entier": return "int(" + ecrit(dans("A")) + ")";
    case "calcul": case "comparaison": {
      const op = b.getFieldValue("OP");
      const cote = (c, droite) => {
        const f = operation(c) ? FORT[c.getFieldValue("OP")] : 3;
        return f < FORT[op] || (f === FORT[op] && (f === 0 || (droite && op !== "+"))) ? "(" + ecrit(c) + ")" : ecrit(c);
      };
      return cote(dans("A")) + " " + op + " " + cote(dans("B"), true);
    }
  }
}
/** Les lignes du programme accroché à « Début » : { bloc, code, vide } — vide = il reste un trou ; creux = un « si » sans rien dedans.
    Un bloc = une ligne, sauf le « si » : sa ligne if, ses lignes décalées de quatre espaces, et sa ligne else. */
function lignes(ws) {
  const l = [], a = (b, n) => ecrit(b.getInputTargetBlock(n));
  const trouee = b => b.inputList.some(i => i.connection && i.type === Blockly.inputs.inputTypes.VALUE && (!i.connection.targetBlock() || trouee(i.connection.targetBlock())));
  const corps = (b, nom, marge) => { const d = b.getInputTargetBlock(nom); if (d) suite(d, marge + "    "); else l.push({ bloc: b, vide: true, creux: true, code: marge + "    " + VIDE }); };
  const suite = (b, marge) => {
    for (; b; b = b.getNextBlock()) {
      if (b.type === "si" || b.type === "si_sinon") {
        l.push({ bloc: b, vide: trouee(b), code: marge + "if " + a(b, "C") + ":" }); corps(b, "OUI", marge);
        if (b.type === "si_sinon") { l.push({ bloc: b, vide: false, code: marge + "else:" }); corps(b, "NON", marge); }
      } else l.push({ bloc: b, vide: trouee(b), code: marge + (b.type === "mettre" ? b.getField("NOM").getText() + " = " + a(b, "A")
        : b.type === "afficher2" ? "print(" + a(b, "A") + ", " + a(b, "B") + ")" : "print(" + a(b, "A") + ")") });
    }
  };
  suite(ws.getBlocksByType("debut")[0]?.getNextBlock(), "");
  return l;
}

/* ----- L'état : la mission ouverte, ce qui est réussi, les blocs posés ----- */
const CLE = "python-blocs" + (SERIE && "-" + SERIE);
let memoire = { ouverte: 0, faits: [], travaux: {} };
try { memoire = Object.assign(memoire, JSON.parse(localStorage.getItem(CLE) || "{}")); } catch (e) {}
const garde = () => { try { localStorage.setItem(CLE, JSON.stringify(memoire)); } catch (e) {} };
const TOUTES = [...LES, LIB];
const visee = /^#m=(\d+)$/.exec(location.hash);   // …/atelier/#m=5 ouvre la mission 5
let rang = Math.min(Math.max(visee ? visee[1] - 1 : memoire.ouverte | 0, 0), LES.length), actuelle = TOUTES[rang], tour = 0, charge = false;

const ws = Blockly.inject("blocs", { renderer: "zelos", media: "../blockly/media/", sounds: false, trashcan: true,
  toolbox: { kind: "flyoutToolbox", contents: [] }, zoom: { startScale: innerWidth >= 1600 ? 1.05 : 0.8, wheel: false, controls: false }, move: { scrollbars: true, drag: true, wheel: true } });

/** Les blocs proposés à gauche. */
function tiroir(m) {
  const noms = ws.getVariableMap().getAllVariables().map(v => ({ id: v.getId(), name: v.getName(), type: "" }));
  const nb = n => ({ shadow: { type: "nombre", fields: { N: n } } }), contents = [];
  for (const t of m.blocs) {
    if (t === "creer") contents.push({ kind: "button", text: "Créer une variable", callbackkey: "creer" });
    else if (t === "variable") noms.forEach(v => contents.push({ kind: "block", type: t, fields: { NOM: v } }));
    else if (t === "mettre") { if (noms[0]) contents.push({ kind: "block", type: t, fields: { NOM: noms[0] } }); }
    else if (t === "calcul") contents.push({ kind: "block", type: t, inputs: { B: nb(1) } });
    else contents.push({ kind: "block", type: t });
  }
  ws.updateToolbox({ kind: "flyoutToolbox", contents });
}
/** Les blocs déjà posés d'une mission, au format d'enregistrement de Blockly. */
function depart(m) {
  const variables = m.variables.map(n => ({ name: n, id: "v-" + n }));
  const v = x => typeof x === "number" ? { type: "nombre", fields: { N: x } } : typeof x === "string" ? { type: "texte", fields: { T: x } }
    : x.variable ? { type: "variable", fields: { NOM: { id: "v-" + x.variable } } } : x.demander ? { type: "demander", fields: { T: x.demander } }
    : x.entier ? { type: "entier", inputs: { A: { block: v(x.entier) } } }
    : x.compare ? { type: "comparaison", fields: { OP: x.compare[1] }, inputs: { A: { block: v(x.compare[0]) }, B: { block: v(x.compare[2]) } } }
    : { type: "calcul", fields: { OP: x.calcul[1] }, inputs: { A: { block: v(x.calcul[0]) }, B: { block: v(x.calcul[2]) } } };
  const suite = ([x, ...reste] = []) => !x ? undefined : { block: { ...(x.si ? { type: x.sinon ? "si_sinon" : "si", inputs: { C: { block: v(x.si) }, OUI: suite(x.alors), NON: suite(x.sinon) } } : x.mettre ? { type: "mettre", fields: { NOM: { id: "v-" + x.mettre } }, inputs: { A: { block: v(x.a) } } }
    : x.et ? { type: "afficher2", inputs: { A: { block: v(x.afficher) }, B: { block: v(x.et) } } }
    : { type: "afficher", inputs: { A: { block: v(x.afficher) } } }), next: suite(reste) } };
  return JSON.parse(JSON.stringify({ variables, blocks: { languageVersion: 0, blocks: [{ type: "debut", x: 40, y: 40, deletable: false, next: suite(m.depart || []) }] } }));
}
function ouvre(i, neuf) {
  rang = i; actuelle = TOUTES[i]; memoire.ouverte = i;
  if (neuf) delete memoire.travaux[i];
  charge = true;
  try { Blockly.serialization.workspaces.load(memoire.travaux[i] || depart(actuelle), ws); }
  catch (e) { delete memoire.travaux[i]; Blockly.serialization.workspaces.load(depart(actuelle), ws); }   // un travail gardé illisible : on repart du début
  charge = false;
  tiroir(actuelle); ws.clearUndo(); garde();
  $("consigne").innerHTML = actuelle.consigne;
  rates = 0; niveau = 0; $("indice").replaceChildren(); $("indice").hidden = true; indices(); zero(false);
  barre(); dessine(); eteint();
}
/* Les indices, en deux temps : la piste en mots, puis — après deux essais ratés — le Python à obtenir. Les blocs restent à construire. */
let rates = 0, niveau = 0;
function indices() {
  const b = $("b-indice"), reste = !actuelle.indice ? 0 : niveau === 0 ? 1 : niveau === 1 && rates >= 2 && actuelle.solution ? 2 : 0;
  b.hidden = !reste; b.textContent = reste === 2 ? "Encore un indice" : "Un indice";
}
function indice() {
  niveau++;
  if (niveau === 1) $("indice").append(el("p", "", actuelle.indice));
  else $("indice").append(txt("p", "", "Voici le Python à obtenir. À toi de trouver les blocs qui l'écrivent."), txt("pre", "", actuelle.solution));
  $("indice").hidden = false; indices(); Blockly.svgResize(ws);
}
/** « Recommencer » efface tout : il demande un second clic. */
let attenteZero = 0;
function zero(arme) { clearTimeout(attenteZero); $("b-zero").textContent = arme ? "Tout effacer ?" : "Recommencer"; $("b-zero").classList.toggle("arme", arme); if (arme) attenteZero = setTimeout(() => zero(false), 4000); }
function barre() {
  $("missions").replaceChildren(...TOUTES.map((m, i) => {
    const b = txt("button", memoire.faits.includes(i) ? "fait" : "", m === LIB ? m.titre : memoire.faits.includes(i) ? "✓ " + (i + 1) : String(i + 1));
    b.type = "button"; b.title = m.titre; b.setAttribute("aria-label", m === LIB ? m.titre : "Mission " + (i + 1) + " : " + m.titre + (memoire.faits.includes(i) ? ", réussie" : ""));
    if (i === rang) b.setAttribute("aria-current", "true");
    b.addEventListener("click", () => ouvre(i)); return b;
  }));
}

/* ----- Le Python à droite, relié aux blocs ----- */
let code = "";
function dessine() {
  const l = lignes(ws);
  $("python").replaceChildren(...(l.length ? l.map((x, i) => {
    const li = el("li"), b = el("button"); b.type = "button"; b.append(txt("i", "", String(i + 1)), txt("span", "", x.code)); b.dataset.bloc = x.bloc.id;
    b.addEventListener("click", () => montreLien(x.bloc.id)); li.append(b); return li;
  }) : [txt("li", "rien", "Accroche un bloc sous « Début » : sa ligne de Python s'écrit ici.")]));
  code = l.map(x => x.code).join("\n");
}
/** Allume un bloc d'instruction et sa ligne. */
function montreLien(id) {
  document.querySelectorAll(".montre").forEach(x => x.classList.remove("montre"));
  const b = id && ws.getBlockById(id); if (!b) return;
  const les = $("python").querySelectorAll('[data-bloc="' + CSS.escape(id) + '"]'); if (!les.length) return;
  les.forEach(x => x.classList.add("montre")); b.getSvgRoot().classList.add("montre");
}
/** L'instruction qui contient ce bloc : « vies » dans un calcul montre la ligne entière. */
function instructionDe(b) { while (b && b.outputConnection) b = b.getParent(); return b; }
function eteint() { tour++; $("console").replaceChildren(); $("verdict").hidden = true; $("executer").disabled = false; }

ws.addChangeListener(Blockly.Events.disableOrphans);   // un bloc pas accroché à « Début » est grisé : il ne compte pas
ws.addChangeListener(e => {
  if (e.type === Blockly.Events.SELECTED) { const b = e.newElementId && ws.getBlockById(e.newElementId); return montreLien(b && instructionDe(b)?.id); }
  if (charge || e.isUiEvent) return;
  if (actuelle === LIB && [Blockly.Events.VAR_CREATE, Blockly.Events.VAR_DELETE, Blockly.Events.VAR_RENAME].includes(e.type)) tiroir(LIB);
  if (ws.isDragging()) return;
  const avant = code; dessine();
  if (code !== avant) eteint();
  const s = ws.getTopBlocks().length ? Blockly.serialization.workspaces.save(ws) : null;
  if (s) { memoire.travaux[rang] = s; garde(); }
});

/* ----- Nommer une variable : notre fenêtre, celle du navigateur est bloquée dans un cadre ----- */
const RESERVES = "and as assert break class continue def del elif else except False finally for from global if import in input int is lambda None nonlocal not or pass print raise return str True try while with yield float len".split(" ");
function nomRefuse(n) {
  return !/^[A-Za-z_][A-Za-z0-9_]*$/.test(n) ? "Des lettres sans accent, des chiffres et _ ; pas d'espace, et pas de chiffre au début."
    : RESERVES.includes(n) ? "« " + n + " » est un mot de Python. Choisis un autre nom." : "";
}
let rendNom = null;
Blockly.dialog.setPrompt((message, defaut, suite) => {
  rendNom = suite; $("nom").value = defaut || ""; $("nom-non").hidden = true; $("nommer").showModal(); $("nom").select();
});
Blockly.dialog.setAlert((message, suite) => { $("verdict").className = "faux"; $("verdict").textContent = message; $("verdict").hidden = false; if (suite) suite(); });
$("nommer").querySelector("form").addEventListener("submit", e => {
  const n = $("nom").value.trim(), non = nomRefuse(n);
  if (non) { e.preventDefault(); $("nom-non").textContent = non; $("nom-non").hidden = false; return; }
  const f = rendNom; rendNom = null; if (f) f(n);
});
$("nommer").addEventListener("close", () => { const f = rendNom; rendNom = null; if (f) f(null); });
$("nom-annule").addEventListener("click", () => $("nommer").close());
ws.registerButtonCallback("creer", () => Blockly.Variables.createVariableButtonHandler(ws));

/* ----- Exécuter ----- */
/** Les lignes affichées par print( ) : la ligne de input( ) — sa question suivie de la réponse tapée — n'en est pas une. */
function dites(r, tape) {
  const net = t => String(t).replace(/\s+/g, " ").trim();
  const questions = [...r.code.matchAll(/input\(\s*"((?:[^"\\]|\\.)*)"/g)].map(m => m[1].replace(/\\(.)/g, "$1"));
  const echos = questions.flatMap(q => tape.map(t => net(q + t)));
  return r.sortie.split("\n").map(net).filter(x => x && !echos.includes(x));
}
/** Le programme s'arrête sur input( ) : on affiche sa question, on attend la réponse, puis on le relance avec elle. */
async function joue(prog, moi) {
  const tape = [], ecran = $("console");
  for (;;) {
    const r = await executePython(prog, tape);
    if (moi !== tour) return null;
    if (!r.erreur || r.erreur.type !== "EOFError") { montre(ecran, r); return r; }
    const rep = el("input"); rep.type = "text"; rep.autocomplete = "off"; rep.setAttribute("aria-label", "Ta réponse, puis Enter");
    ecran.replaceChildren(txt("span", "", r.sortie.replace(/\n$/, "")), rep, txt("span", "vide", "Le programme attend : tape ta réponse, puis Enter."));
    rep.focus();
    tape.push(await new Promise(ok => rep.addEventListener("keydown", e => { if (e.key === "Enter" && !e.isComposing) ok(rep.value); })));
    if (moi !== tour) return null;
  }
}
function verdict(bien, html) { const v = $("verdict"); v.className = bien ? "juste" : "faux"; v.replaceChildren(el("div", "", html)); v.hidden = false; return v; }
const echappe = s => String(s).replace(/[&<>]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]);
/** Ce qui ne va pas encore dans la mission, ou "". Par essai, m.attendu donne la dernière ligne affichée (un texte)
    ou toutes les lignes affichées (une liste, vide = rien ne s'affiche). */
async function juge(m, prog) {
  const plat = t => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]/g, "");
  for (const [i, tape] of m.essais.entries()) {
    const r = await executePython(prog, tape), tout = dites(r, tape), veut = m.attendu[i], liste = Array.isArray(veut);
    const dit = liste ? tout.join(" puis ") : tout.at(-1) || "", bon = liste ? veut.join(" puis ") : veut;
    if (!r.erreur && dit === bon) continue;
    const quand = tape.length ? "Quand on tape <b>" + echappe(tape.join(", ")) + "</b>, " : "";
    const maj = t => quand ? t : t[0].toUpperCase() + t.slice(1);
    if (r.erreur) return quand + maj("ton programme s'arrête sur une erreur : ") + echappe(r.erreur.message) + ".";
    return quand + maj(bon ? "il faut afficher <b>" + echappe(bon) + "</b>." : "il ne faut rien afficher.")
      + (dit ? " Ton programme affiche <b>" + echappe(dit) + "</b>." : " Ton programme n'affiche rien.")
      + (dit && bon && plat(dit) === plat(bon) ? " C'est presque ça : compare lettre par lettre, majuscules, accents, espaces et ponctuation." : "");
  }
  return m.exige && !m.exige[0].test(prog) ? m.exige[1] : "";
}
async function execute() {
  eteint();
  const moi = tour, m = actuelle, i = rang, l = lignes(ws), prog = code, vide = l.find(x => x.vide);
  const gris = ws.getTopBlocks().some(b => b.type !== "debut") ? " Un bloc gris n'est pas accroché : il ne compte pas." : "";
  if (!l.length) return verdict(false, gris ? "Tes blocs ne sont pas accrochés. Glisse-les sous « Début », jusqu'à ce qu'ils s'emboîtent." : "Accroche d'abord un bloc sous « Début ».");
  if (vide) { montreLien(vide.bloc.id); return verdict(false, vide.creux ? "Ton « si » est vide à la ligne " + (l.indexOf(vide) + 1) + " : glisse un bloc dedans." : "Il reste un trou à la ligne " + (l.indexOf(vide) + 1) + " : glisse un bloc dedans."); }
  $("executer").disabled = true;
  $("console").replaceChildren(txt("span", "vide", "Python se prépare… (la première fois, quelques secondes)"));
  try {
    const r = await joue(prog, moi); if (!r) return;
    if (r.erreur) { $("python").children[r.erreur.ligne - 1]?.firstChild.classList.add("panne"); return; }
    if (m === LIB) return;
    const non = await juge(m, prog); if (moi !== tour) return;
    if (non) { rates++; indices(); return verdict(false, non + gris + (rates >= 2 && !$("b-indice").hidden ? " Un indice t'attend, en haut à droite." : "")); }
    if (!memoire.faits.includes(i)) memoire.faits.push(i);
    garde(); barre();
    const v = verdict(true, "<b>Réussi.</b> " + m.retenir), b = txt("button", "btn", TOUTES[i + 1] === LIB ? "Atelier libre" : "Mission " + (i + 2));
    b.type = "button"; b.addEventListener("click", () => ouvre(i + 1)); v.append(b); v.scrollIntoView({ block: "nearest" });
  } catch (e) {
    if (moi === tour) $("console").replaceChildren(txt("span", "err", "Python ne se charge pas. Réessaie dans un instant."));
  } finally { if (moi === tour) $("executer").disabled = false; }
}
$("executer").addEventListener("click", execute);
$("b-indice").addEventListener("click", indice);
$("b-zero").addEventListener("click", () => $("b-zero").classList.contains("arme") ? ouvre(rang, true) : zero(true));
if (SERIE) { $("titre").textContent = "Des blocs au Python : si… sinon"; document.title = $("titre").textContent; }
new ResizeObserver(() => Blockly.svgResize(ws)).observe($("blocs"));
ouvre(rang);
chargePython().catch(() => {});   // Python se charge pendant que l'élève lit la consigne
