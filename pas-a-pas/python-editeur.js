/* ===== Python dans la page — code commun aux fiches Python (python-1 à python-4) =====
   L'éditeur « Mon programme » (question `code`), le code mélangé (`ordre`), le tableau de trace
   (`trace`), la ligne fautive (`ligne`) et l'affichage de la console. Une fiche ne garde que ses blocs.
   À charger AVANT blocs.js, par son adresse absolue (voir pas-a-pas/MOTEUR.md).
   Deux réglages facultatifs, déclarés par la fiche :
     const PYTHON_INPUT = true;        // input( ) lit les réponses de q.essais (Python 03) ; sinon input( ) n'est pas remplacé
     const ERREURS_FICHE = { … };      // explications d'erreurs propres au cours, ajoutées à ERREURS

   Pyodide (le vrai Python, compilé pour le navigateur), servi par campin-public/python-moteur :
   même domaine que la fiche, rien d'autre à laisser passer par le filtre de l'école.
   Chargé une seule fois, dès le premier bloc qui a un cadre « Mon programme ». */
const MOTEUR = /google/.test(location.hostname) ? "https://root75.github.io/campin-public/python-moteur/"
                                                : new URL("../../python-moteur/", location.href).href;
/* Le lanceur rend ce que les tests regardent : l'erreur (type, ligne, message comme dans Thonny)
   et les variables simples. Le compteur de lignes arrête une boucle sans fin au lieu de figer l'onglet. */
const LANCEUR = `
import json, sys, traceback
def _lance(code, entrees=None):
    g = {"__name__": "__main__"}
    if entrees is not None:
        file = json.loads(entrees)
        def _input(invite=""):
            # comme la console de Thonny : la question, puis la réponse tapée, sur la même ligne
            sys.stdout.write(str(invite))
            if not file:
                print()
                raise EOFError("EOF when reading a line")
            r = file.pop(0)
            print(r)
            return r
        g["input"] = _input
    err = None
    n = [0]
    def garde(frame, evt, arg):
        n[0] += 1
        if n[0] > 200000:
            raise TimeoutError("le programme tourne sans fin")
        return garde
    try:
        prog = compile(code, "programme.py", "exec")
        sys.settrace(garde)
        try:
            exec(prog, g)
        finally:
            sys.settrace(None)
    except SyntaxError as e:
        err = {"type": type(e).__name__, "ligne": e.lineno, "message": type(e).__name__ + ": " + str(e.msg)}
    except Exception as e:
        lignes = [f.lineno for f in traceback.extract_tb(e.__traceback__) if f.filename == "programme.py"]
        err = {"type": type(e).__name__, "ligne": lignes[-1] if lignes else None, "message": type(e).__name__ + ": " + str(e)}
    v = {k: x for k, x in g.items() if not k.startswith("__") and type(x) in (int, float, str, bool)}
    return json.dumps({"erreur": err, "vars": v})
`;
/* Le nom de l'erreur reste en anglais, comme dans Thonny ; la fiche le traduit dessous. */
const ERREURS = {
  SyntaxError:"l'écriture de la ligne est cassée : guillemet, parenthèse, signe en trop ou en moins ?",
  IndentationError:"la ligne commence par des espaces en trop ou en moins.",
  NameError:"Python ne connaît pas ce nom : majuscules ? guillemets oubliés ? variable créée avant ?",
  TypeError:"on mélange des choses qui ne vont pas ensemble, par exemple un texte et un nombre.",
  ZeroDivisionError:"une division par zéro.",
  TimeoutError:"le programme ne s'arrête jamais : relis ta boucle."
};
/* Python tourne à côté de la page, dans un « travailleur » (Web Worker), depuis le 23/12/2026 : charger Pyodide figeait
   la fiche 2 à 3 secondes (mesuré : une tâche de 2 550 ms à l'arrivée sur le premier cadre « Mon programme »), et un
   programme long la figeait aussi. La page d'Apps Script n'est pas sur le domaine des fiches : le travailleur naît d'un
   texte (Blob) et va chercher Pyodide lui-même. S'il ne démarre pas (navigateur ou règle de sécurité qui le refuse),
   Python se charge dans la page, comme avant : rien ne change pour l'élève, sauf la page qui se fige un instant.
   Dans les deux cas le moteur rend { lance(code, entrees, avecInput) → Promise({ erreur, vars, sortie }) }. */
const TRAVAILLEUR = `
let pret;
onmessage = e => {
  const m = e.data;
  if(m.moteur){
    try { importScripts(m.moteur + "pyodide.js"); } catch(err){ postMessage({ echec: String(err && err.message || err) }); return; }
    pret = loadPyodide({ indexURL: m.moteur }).then(py => { py.runPython(m.lanceur); return py; });
    pret.then(() => postMessage({ pret: true }), err => postMessage({ echec: String(err && err.message || err) }));
    return;
  }
  pret.then(py => {
    let sortie = "";
    py.setStdout({ batched: s => sortie += s + "\\n" });
    py.setStderr({ batched: s => sortie += s + "\\n" });
    const lance = py.globals.get("_lance");
    const r = JSON.parse(m.avecInput ? lance(m.code, m.entrees) : lance(m.code)); lance.destroy();
    postMessage({ id: m.id, r: Object.assign(r, { sortie }) });
  }).catch(err => postMessage({ id: m.id, ko: String(err && err.message || err) }));
};
`;
function pythonTravailleur(){
  return new Promise((ok, ko) => {
    if(typeof Worker !== "function" || typeof Blob !== "function" || typeof URL === "undefined" || !URL.createObjectURL) return ko(new Error("pas de travailleur"));
    const adresse = URL.createObjectURL(new Blob([TRAVAILLEUR], { type: "text/javascript" })), w = new Worker(adresse);
    const attentes = new Map(); let n = 0, vivant = false;
    const lache = err => { attentes.forEach(a => a.ko(err)); attentes.clear(); };
    w.onmessage = e => {
      const m = e.data;
      if(m.pret){ vivant = true; URL.revokeObjectURL(adresse);
        return ok({ lance: (code, entrees, avecInput) => new Promise((oui, non) => { const id = ++n; attentes.set(id, { ok: oui, ko: non }); w.postMessage({ id, code, entrees, avecInput }); }) }); }
      if(m.echec){ w.terminate(); return ko(new Error(m.echec)); }
      const a = attentes.get(m.id); if(!a) return; attentes.delete(m.id);
      if(m.ko) a.ko(new Error(m.ko)); else a.ok(m.r);
    };
    // Une erreur avant « prêt » : pas de travailleur ici, on repasse dans la page. Après : les exécutions en cours échouent, le clic suivant recharge.
    w.onerror = e => { if(e && e.preventDefault) e.preventDefault(); const err = new Error("travailleur Python : " + (e && e.message || "erreur"));
      if(vivant){ lache(err); python = null; w.terminate(); } else { w.terminate(); ko(err); } };
    w.postMessage({ moteur: MOTEUR, lanceur: LANCEUR });
  });
}
function pythonDansLaPage(){
  return new Promise((ok, ko) => {
    const s = document.createElement("script"); s.src = MOTEUR + "pyodide.js";
    s.onload = () => loadPyodide({ indexURL: MOTEUR }).then(ok, ko);
    s.onerror = ko; document.head.append(s);
  }).then(py => { py.runPython(LANCEUR);
    return { lance: async (code, entrees, avecInput) => {
      let sortie = "";
      py.setStdout({ batched: s => sortie += s + "\n" });
      py.setStderr({ batched: s => sortie += s + "\n" });
      const lance = py.globals.get("_lance");
      const r = JSON.parse(avecInput ? lance(code, entrees) : lance(code)); lance.destroy();
      return Object.assign(r, { sortie });
    } }; });
}
let python = null;
function chargePython(){
  if(!python){
    python = pythonTravailleur().catch(() => pythonDansLaPage());
    python.catch(() => { python = null; });   // un échec n'est pas définitif : le clic suivant réessaie
  }
  return python;
}
async function executePython(code, entrees){
  const py = await chargePython();
  const avecInput = typeof PYTHON_INPUT !== "undefined" && PYTHON_INPUT;
  const r = await py.lance(code, JSON.stringify(entrees || []), !!avecInput);
  return Object.assign(r, { code });
}

/* Le cadre « Mon programme » : la preuve, c'est le programme qui passe le test. */
function editeur(zone, Q, reussi, rate){
  const ta = el("textarea","editeur"); ta.value = Q.depart || ""; ta.spellcheck = false;
  ta.setAttribute("autocapitalize","off"); ta.setAttribute("aria-label","Mon programme");
  ta.rows = Math.max(4, ta.value.split("\n").length + 1);
  const lance = txt("button","btn plein","▶ Exécuter (Ctrl+Enter)"); lance.type = "button";
  const depart = txt("button","btn vide","↺ Code de départ"); depart.type = "button";
  const ecran = el("pre","console"); ecran.hidden = true; ecran.setAttribute("aria-live","polite");
  const barre = el("div","actions"); barre.append(lance, depart);
  const scene = Q.scene && Q.essais ? sceneCree(Q) : null;   // la scène réagit à ce que le programme affiche
  zone.append(ta, barre, ...(scene ? [scene.zone] : []), ecran);
  chargePython().catch(() => {});

  ta.addEventListener("keydown", e => {
    if(e.key === "Enter" && (e.ctrlKey || e.metaKey)){ e.preventDefault(); go(); }
    else if(e.key === "Tab" && !e.shiftKey){ e.preventDefault(); ta.setRangeText("    ", ta.selectionStart, ta.selectionEnd, "end"); }
  });
  depart.addEventListener("click", () => { ta.value = Q.depart || ""; ecran.hidden = true; if(scene) scene.joue(null); ta.focus(); });
  lance.addEventListener("click", go);

  async function go(){
    if(lance.disabled) return;
    lance.disabled = true; ta.readOnly=true; depart.disabled=true; ecran.hidden = false; ecran.className = "console";
    ecran.textContent = "⏳ Python se prépare… (la première fois seulement, quelques secondes)";
    let r;
    try {
      if(Q.essais){   // un essai par jeu de réponses tapées ; r = le premier, r.essais = tous
        const tous = [];
        for(const e of Q.essais) tous.push(await executePython(ta.value, e));
        r = Object.assign({}, tous[0], { essais: tous, erreur: (tous.find(x => x.erreur) || {}).erreur || null });
      } else r = await executePython(ta.value);
    }
    catch(e){
      ecran.textContent = "Le moteur Python ne se charge pas. Réessaie dans un instant ; sinon, sonne la cloche 🔔, en haut à droite.";
      lance.disabled = false;ta.readOnly=false;depart.disabled=false; return;
    }
    if(r.essais){
      ecran.replaceChildren();
      r.essais.forEach((x,i) => { const b = el("div"); ecran.append(txt("span","vide","Essai "+(i+1)+" — on tape : "+Q.essais[i].join(", "))); montre(b, x); ecran.append(b); });
    } else montre(ecran, r);
    if(scene) scene.joue(r);
    const verdict = Q.test(r);
    if(verdict === true){ ta.readOnly = true; depart.disabled = true; reussi(ta.value); }
    else { lance.disabled = false;ta.readOnly=false;depart.disabled=false; rate(verdict, ta.value); }
  }
}

/* La scène d'un programme (Python 03 « input() », Python 04 « La porte ») : un petit décor par essai, qui réagit à
   la DERNIÈRE ligne affichée par print( ). Elle n'évalue rien — c'est Q.test qui juge — et ne dit rien que la
   console ne dise déjà.
     q.scene = { decor:"porte" | "coffre" | "garde", ouvre:"Ouvert !", ferme:"Fermé." }
     q.scene = { decor:"salut", ouvre:["Bonjour Léa","Bonjour Sam"] }      // une ligne attendue par essai
     q.scene = { decor:"coeurs", ouvre:(dit, x, i) => …, ferme:(dit, x, i) => …, montre:(dit, x, i, etat) => "❤️❤️" }
   `ouvre` et `ferme` : un texte, un tableau (un par essai), une RegExp ou une fonction (dit = dernière ligne,
   x = le résultat de l'essai, i = son rang). `montre` rend ce que le décor affiche en grand (des cœurs, un nombre).
   Décors : porte, coffre, garde (ça s'ouvre ou ça reste verrouillé) ; salut, calcul, coeurs, potion, distributeur.
   État d'un essai : "ouvert" (la ligne `ouvre`), "ferme" (la ligne `ferme`), "panne" (une erreur),
   "muet" (rien d'affiché) ou "autre" (un autre texte : le décor ne le reconnaît pas). */
function sceneEtat(S, x, tape, i){
  if(!x) return { etat:"attente", dit:"" };
  const net = t => String(t).replace(/\s+/g," ").trim();
  const vaut = v => { v = Array.isArray(v) ? v[i] : v; return typeof v === "function" ? !!v(dit, x, i) : v instanceof RegExp ? v.test(dit) : v != null && dit === v; };
  // la ligne de input( ) — la question suivie de la réponse tapée — n'est pas une ligne affichée par print( )
  const questions = [...String(x.code || "").matchAll(/input\(\s*(["'])(.*?)\1/g)].map(m => m[2]);
  const echos = questions.flatMap(q => (tape || []).map(t => net(q + t)));
  const dit = String(x.sortie || "").split("\n").map(net).filter(l => l && !echos.includes(l)).pop() || "";
  return { dit, etat: x.erreur ? "panne" : dit === "" ? "muet" : vaut(S.ouvre) ? "ouvert" : vaut(S.ferme) ? "ferme" : "autre" };
}
function sceneCree(Q){
  const S = Q.scene, zone = el("div","scene scene-" + S.decor); zone.setAttribute("aria-hidden","true");   // la console dit la même chose
  const DECOR = { porte:'<span class="sc-heros">🧒</span><span class="sc-porte"><span class="sc-battant"></span></span>',
                  garde:'<span class="sc-heros">🧒</span><span class="sc-garde">💂</span><span class="sc-porte"><span class="sc-battant"></span></span>',
                  salut:'<span class="sc-robot">🤖</span><span class="sc-heros">🧒</span>',
                  calcul:'<span class="sc-objet">🧮</span><span class="sc-heros">🧒</span>',
                  coeurs:'<span class="sc-heros">🧒</span><span class="sc-valeur"></span>',
                  potion:'<span class="sc-objet">🧪</span><span class="sc-heros">🧒</span><span class="sc-valeur"></span>',
                  distributeur:'<span class="sc-heros">🧒</span><span class="sc-machine"><span class="sc-valeur"></span></span>',
                  coffre:'<span class="sc-heros">🧒</span><span class="sc-coffre"><span class="sc-tresor">💰</span><span class="sc-couvercle"></span></span>' }[S.decor];
  const SIGNE = { attente:"", ouvert:"✨", ferme:["porte","coffre","garde"].includes(S.decor) ? "🔒" : "", panne:"💥", muet:"💤", autre:"❓" };
  let minuteries = [];
  const cases = Q.essais.map(e => {
    const c = el("div","sc-case"); c.dataset.etat = "attente";
    const bulle = txt("span","sc-bulle",""), signe = txt("span","sc-signe","");
    const decor = el("div","sc-decor",DECOR); decor.append(signe);
    c.append(txt("span","sc-tape","On tape : " + e.join(", ")), bulle, decor); zone.append(c);
    return { c, bulle, signe, valeur: decor.querySelector(".sc-valeur") };
  });
  function joue(r){
    minuteries.forEach(clearTimeout); minuteries = [];
    cases.forEach(k => { k.c.dataset.etat = "attente"; k.bulle.textContent = ""; k.signe.textContent = ""; if(k.valeur) k.valeur.textContent = ""; });
    if(!r) return;
    cases.forEach((k,i) => minuteries.push(setTimeout(() => {
      const { etat, dit } = sceneEtat(S, r.essais[i], Q.essais[i], i);
      k.c.dataset.etat = etat; k.signe.textContent = SIGNE[etat];
      k.bulle.textContent = etat === "panne" ? "Erreur !" : etat === "muet" ? "…" : dit;
      if(k.valeur) k.valeur.textContent = (S.montre && S.montre(dit, r.essais[i], i, etat)) || "";
    }, 150 + 900*i)));
  }
  return { zone, joue };
}

/* Code mélangé : l'élève remet les lignes dans l'ordre (▲ ▼), puis la fiche EXÉCUTE le programme
   et applique test(r) comme pour un programme écrit : tous les ordres qui marchent sont justes. */
function ordre(zone, Q, reussi, rate){
  let lignes = melange(Q.lignes);
  let execution=false;
  while(lignes.join("\n") === Q.lignes.join("\n")) lignes = melange(Q.lignes);
  const ol = el("ol","ordre");
  const ecran = el("pre","console"); ecran.hidden = true;
  const ok = txt("button","btn plein","▶ Exécuter dans cet ordre"); ok.type = "button";
  const dessine = () => {
    ol.replaceChildren();
    lignes.forEach((l,i) => {
      const li = el("li"); const c = txt("code", null, l);
      const haut = txt("button","fleche","▲"); haut.type="button"; haut.disabled = i===0; haut.setAttribute("aria-label","Monter la ligne « "+l+" »");
      const bas = txt("button","fleche","▼"); bas.type="button"; bas.disabled = i===lignes.length-1; bas.setAttribute("aria-label","Descendre la ligne « "+l+" »");
      haut.addEventListener("click",()=>{ if(execution)return; [lignes[i-1],lignes[i]]=[lignes[i],lignes[i-1]]; dessine(); ol.children[i-1].querySelector(".fleche").focus(); });
      bas.addEventListener("click",()=>{ if(execution)return; [lignes[i+1],lignes[i]]=[lignes[i],lignes[i+1]]; dessine(); ol.children[i+1].querySelectorAll(".fleche")[1].focus(); });
      li.append(c, haut, bas); ol.append(li);
    });
  };
  dessine();
  zone.append(ol, el("div","actions"), ecran); zone.children[1].append(ok);
  chargePython().catch(() => {});
  ok.addEventListener("click", async () => {
    if(ok.disabled)return;execution=true;
    ok.disabled = true; ecran.hidden = false; ecran.textContent = "⏳ Python se prépare… (la première fois seulement, quelques secondes)";
    let r;
    try { r = await executePython(lignes.join("\n")); }
    catch(e){ ecran.textContent = "Le moteur Python ne se charge pas. Réessaie dans un instant ; sinon, sonne la cloche 🔔, en haut à droite."; ok.disabled = false; execution=false; return; }
    montre(ecran, r);
    const verdict = Q.test(r);
    if(verdict === true){ ol.querySelectorAll("button").forEach(b=>b.disabled=true); reussi(lignes.join(" / ")); }
    else { execution=false;ok.disabled = false; rate(verdict, lignes.join(" / ")); }
  });
}

/* Tableau de trace : la valeur de chaque variable après chaque ligne, comme en LogProg 03. */
function trace(zone, Q, reussi, rate){
  const t = el("table","trace"); const tete = el("tr");
  tete.append(txt("th",null,"Ligne"), txt("th",null,"Instruction"));
  Q.vars.forEach(v => tete.append(txt("th",null,v)));
  t.append(tete);
  const cases = Q.code.map((l,i) => {
    const tr = el("tr"); tr.append(txt("td",null,String(i+1)), el("td",null,"<code></code>")); tr.children[1].firstChild.textContent = l;
    const ins = Q.vars.map(v => { const td = el("td"); const inp = el("input"); inp.type="text"; inp.inputMode="numeric"; inp.autocomplete="off";
      inp.setAttribute("aria-label", v+" après la ligne "+(i+1)); td.append(inp); tr.append(td); return inp; });
    t.append(tr); return ins;
  });
  const ok = txt("button","btn plein","Vérifier ma trace"); ok.type="button";
  const barre = el("div","actions"); barre.append(ok);
  zone.append(el("div","defile"), barre); zone.firstChild.append(t);
  ok.addEventListener("click", () => {
    const reponse = cases.map(l => l.map(x => x.value.trim()).join(",")).join(" / ");
    let premiere = -1;
    cases.forEach((l,i) => l.forEach((x,j) => {
      const juste = x.value.trim().replace(",",".") === String(Q.valeurs[i][j]);
      x.classList.toggle("faux", !juste); x.classList.toggle("juste", juste);
      if(!juste && premiere<0) premiere = i;
    }));
    if(premiere < 0){ cases.flat().forEach(x=>x.disabled=true); ok.disabled=true; reussi(reponse); }
    else rate((Q.aide && Q.aide[premiere]) || "Ligne "+(premiere+1)+" : refais le calcul. À droite, on calcule avec la valeur d'avant ; à gauche, on range.", reponse);
  });
}

/* Ligne fautive : l'élève montre la ligne qui cloche AVANT de toucher au code.
   bonne = numéro de la ligne (à partir de 1), p = ce qu'on dit pour chaque autre ligne. */
function ligneFautive(zone, Q, reussi, rate){
  const liste = el("div","choix lignes-code"); const boutons = [];
  Q.code.forEach((l,i) => {
    const b = el("button"); b.type="button";
    b.append(txt("span","lettre",String(i+1)), txt("code",null,l));
    b.addEventListener("click", () => {
      if(i+1 === Q.bonne){ boutons.forEach(x=>{ x.disabled=true; if(x!==b) x.classList.add("estompe"); }); b.classList.add("juste"); reussi("ligne "+(i+1)); }
      else { b.classList.add("faux"); b.disabled = true; rate((Q.p && Q.p[i]) || "La ligne "+(i+1)+" fait bien ce qu'elle dit. Cherche ailleurs.", "ligne "+(i+1)); }
    });
    boutons.push(b); liste.append(b);
  });
  zone.append(liste);
}

function montre(ecran, r){
  ecran.replaceChildren(txt("span", null, r.sortie));
  if(r.erreur){
    ecran.append(txt("span","err", (r.erreur.ligne ? "Ligne " + r.erreur.ligne + " — " : "") + r.erreur.message));
    const explication = (typeof ERREURS_FICHE !== "undefined" && ERREURS_FICHE[r.erreur.type]) || ERREURS[r.erreur.type];
    if(explication) ecran.append(txt("span","vide","→ " + explication));
  }
  if(!r.sortie && !r.erreur) ecran.append(txt("span","vide","(rien n'est affiché)"));
}
