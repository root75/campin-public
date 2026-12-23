/* « Des blocs au Python » : les blocs, leur traduction en Python et le déroulement des missions.
   Règle : un bloc d'instruction = une ligne de Python. C'est ce qui permet de montrer la ligne d'un bloc, et l'inverse. */
const $ = id => document.getElementById(id);
const el = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h) e.innerHTML = h; return e; };
const txt = (t, c, s) => { const e = el(t, c); e.textContent = s; return e; };

/* ----- Les blocs ----- */
/** Le nom d'une variable, en liste : on ne la supprime ni ne la renomme dans une mission. */
class ChampNom extends Blockly.FieldVariable {
  getOptions(cache) {
    const o = super.getOptions(cache);
    return actuelle === LIBRE ? o : o.filter(x => x[1] !== Blockly.DELETE_VARIABLE_ID && x[1] !== Blockly.RENAME_VARIABLE_ID);
  }
  static fromJson(o) { return new ChampNom(o.variable); }
}
Blockly.fieldRegistry.register("champ_nom", ChampNom);
const instruction = { previousStatement: null, nextStatement: null, inputsInline: true };
const valeur = { output: null, inputsInline: true };
const trou = name => ({ type: "input_value", name });
Blockly.common.defineBlocksWithJsonArray([
  { type: "debut", message0: "Début", nextStatement: null, colour: "#5b6873" },
  { type: "afficher", message0: "afficher %1", args0: [trou("A")], ...instruction, colour: "#2b6cb0" },
  { type: "afficher2", message0: "afficher %1 et %2", args0: [trou("A"), trou("B")], ...instruction, colour: "#2b6cb0" },
  { type: "mettre", message0: "mettre %1 à %2", args0: [{ type: "champ_nom", name: "NOM", variable: "vies" }, trou("A")], ...instruction, colour: "#b45309" },
  { type: "variable", message0: "%1", args0: [{ type: "champ_nom", name: "NOM", variable: "vies" }], ...valeur, colour: "#b45309" },
  { type: "texte", message0: "« %1 »", args0: [{ type: "field_input", name: "T", text: "écris ici" }], ...valeur, colour: "#1f7a4d" },
  { type: "nombre", message0: "%1", args0: [{ type: "field_number", name: "N", value: 0 }], ...valeur, colour: "#6b46a8" },
  { type: "calcul", message0: "%1 %2 %3", args0: [trou("A"), { type: "field_dropdown", name: "OP", options: [["+", "+"], ["−", "-"], ["×", "*"], ["÷", "/"]] }, trou("B")], ...valeur, colour: "#6b46a8" },
  { type: "demander", message0: "demander « %1 »", args0: [{ type: "field_input", name: "T", text: "Ta question ? " }], ...valeur, colour: "#0f766e" },
  { type: "entier", message0: "nombre entier de %1", args0: [trou("A")], ...valeur, colour: "#6b46a8" }
]);

/* ----- Des blocs au Python ----- */
const VIDE = "…";
const chaine = s => '"' + String(s).replace(/\\/g, "\\\\").replace(/"/g, '\\"') + '"';
const FORT = { "+": 1, "-": 1, "*": 2, "/": 2 };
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
    case "calcul": {
      const op = b.getFieldValue("OP");
      const cote = (c, droite) => {
        const f = c && c.type === "calcul" ? FORT[c.getFieldValue("OP")] : 3;
        return f < FORT[op] || (droite && f === FORT[op] && op !== "+") ? "(" + ecrit(c) + ")" : ecrit(c);
      };
      return cote(dans("A")) + " " + op + " " + cote(dans("B"), true);
    }
  }
}
/** Les lignes du programme accroché à « Début » : { bloc, code, vide } — vide = il reste un trou. */
function lignes(ws) {
  const l = [], a = (b, n) => ecrit(b.getInputTargetBlock(n));
  const trouee = b => b.inputList.some(i => i.connection && i.type === Blockly.inputs.inputTypes.VALUE && (!i.connection.targetBlock() || trouee(i.connection.targetBlock())));
  for (let b = ws.getBlocksByType("debut")[0]?.getNextBlock(); b; b = b.getNextBlock())
    l.push({ bloc: b, vide: trouee(b), code: b.type === "mettre" ? b.getField("NOM").getText() + " = " + a(b, "A")
      : b.type === "afficher2" ? "print(" + a(b, "A") + ", " + a(b, "B") + ")" : "print(" + a(b, "A") + ")" });
  return l;
}

/* ----- L'état : la mission ouverte, ce qui est réussi, les blocs posés ----- */
const CLE = "python-blocs";
let memoire = { ouverte: 0, faits: [], travaux: {} };
try { memoire = Object.assign(memoire, JSON.parse(localStorage.getItem(CLE) || "{}")); } catch (e) {}
const garde = () => { try { localStorage.setItem(CLE, JSON.stringify(memoire)); } catch (e) {} };
const TOUTES = [...MISSIONS, LIBRE];
let rang = Math.min(Math.max(memoire.ouverte | 0, 0), MISSIONS.length), actuelle = TOUTES[rang], tour = 0, charge = false;

const ws = Blockly.inject("blocs", { renderer: "zelos", media: "../blockly/media/", sounds: false, trashcan: true,
  toolbox: { kind: "flyoutToolbox", contents: [] }, zoom: { startScale: 0.8, wheel: false, controls: false }, move: { scrollbars: true, drag: true, wheel: true } });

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
    : { type: "calcul", fields: { OP: x.calcul[1] }, inputs: { A: { block: v(x.calcul[0]) }, B: { block: v(x.calcul[2]) } } };
  const suite = ([x, ...reste]) => !x ? undefined : { block: { ...(x.mettre ? { type: "mettre", fields: { NOM: { id: "v-" + x.mettre } }, inputs: { A: { block: v(x.a) } } }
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
  $("indice").innerHTML = actuelle.indice || ""; $("indice").hidden = true; $("b-indice").hidden = !actuelle.indice;
  barre(); dessine(); eteint();
}
function barre() {
  $("missions").replaceChildren(...TOUTES.map((m, i) => {
    const b = txt("button", memoire.faits.includes(i) ? "fait" : "", m === LIBRE ? m.titre : memoire.faits.includes(i) ? "✓ " + (i + 1) : String(i + 1));
    b.type = "button"; b.title = m.titre; b.setAttribute("aria-label", m === LIBRE ? m.titre : "Mission " + (i + 1) + " : " + m.titre + (memoire.faits.includes(i) ? ", réussie" : ""));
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
  const li = $("python").querySelector('[data-bloc="' + CSS.escape(id) + '"]'); if (!li) return;
  li.classList.add("montre"); b.getSvgRoot().classList.add("montre");
}
/** L'instruction qui contient ce bloc : « vies » dans un calcul montre la ligne entière. */
function instructionDe(b) { while (b && b.outputConnection) b = b.getParent(); return b; }
function eteint() { tour++; $("console").replaceChildren(); $("verdict").hidden = true; $("executer").disabled = false; }

ws.addChangeListener(Blockly.Events.disableOrphans);   // un bloc pas accroché à « Début » est grisé : il ne compte pas
ws.addChangeListener(e => {
  if (e.type === Blockly.Events.SELECTED) { const b = e.newElementId && ws.getBlockById(e.newElementId); return montreLien(b && instructionDe(b)?.id); }
  if (charge || e.isUiEvent) return;
  if (actuelle === LIBRE && [Blockly.Events.VAR_CREATE, Blockly.Events.VAR_DELETE, Blockly.Events.VAR_RENAME].includes(e.type)) tiroir(LIBRE);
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
const derniere = r => r.sortie.split("\n").map(s => s.replace(/\s+/g, " ").trim()).filter(Boolean).pop() || "";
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
/** Ce qui ne va pas encore dans la mission, ou "" : chaque essai doit afficher la ligne attendue. */
async function juge(m, prog) {
  for (const [i, tape] of m.essais.entries()) {
    const r = await executePython(prog, tape), dit = r.erreur ? "" : derniere(r);
    if (dit !== m.attendu[i]) return (tape.length ? "Quand on tape <b>" + echappe(tape.join(", ")) + "</b>, il" : "Il") + " faut afficher <b>" + echappe(m.attendu[i]) + "</b>."
      + (dit ? " Ton programme affiche <b>" + echappe(dit) + "</b>." : "");
  }
  return m.exige && !m.exige[0].test(prog) ? m.exige[1] : "";
}
async function execute() {
  eteint();
  const moi = tour, m = actuelle, i = rang, l = lignes(ws), prog = code, vide = l.find(x => x.vide);
  if (!l.length) return verdict(false, "Accroche d'abord un bloc sous « Début ».");
  if (vide) { montreLien(vide.bloc.id); return verdict(false, "Il reste un trou à la ligne " + (l.indexOf(vide) + 1) + "."); }
  $("executer").disabled = true;
  $("console").replaceChildren(txt("span", "vide", "Python se prépare… (la première fois, quelques secondes)"));
  try {
    const r = await joue(prog, moi); if (!r) return;
    if (r.erreur) { $("python").children[r.erreur.ligne - 1]?.firstChild.classList.add("panne"); return; }
    if (m === LIBRE) return;
    const non = await juge(m, prog); if (moi !== tour) return;
    if (non) return verdict(false, non);
    if (!memoire.faits.includes(i)) memoire.faits.push(i);
    garde(); barre();
    const v = verdict(true, "<b>Réussi.</b> " + m.retenir), b = txt("button", "btn", TOUTES[i + 1] === LIBRE ? "Atelier libre" : "Mission " + (i + 2));
    b.type = "button"; b.addEventListener("click", () => ouvre(i + 1)); v.append(b); v.scrollIntoView({ block: "nearest" });
  } catch (e) {
    if (moi === tour) $("console").replaceChildren(txt("span", "err", "Python ne se charge pas. Réessaie dans un instant."));
  } finally { if (moi === tour) $("executer").disabled = false; }
}
$("executer").addEventListener("click", execute);
$("b-indice").addEventListener("click", () => { $("indice").hidden = !$("indice").hidden; Blockly.svgResize(ws); });
$("b-zero").addEventListener("click", () => ouvre(rang, true));
new ResizeObserver(() => Blockly.svgResize(ws)).observe($("blocs"));
ouvre(rang);
chargePython().catch(() => {});   // Python se charge pendant que l'élève lit la consigne
