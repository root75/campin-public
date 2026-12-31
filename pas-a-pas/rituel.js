/* ===== Le rituel de fin de cours (Vincent, 03/12/2026) =====
   Les élèves aiment les étoiles, mais les petites activités de fin (mots croisés, défi) ne se faisaient jamais : on
   travaillait jusqu'à la sonnerie. Décidé avec Vincent, une chose à la fois :
   - les dernières minutes sont fixes, quel que soit l'avancement : 4 min pour tout le monde depuis le 11/12/2026, bloc de
     deux heures compris, à la fin du bloc (avant : 5 min, et 10 pour un bloc) — l'horaire ci-dessous le dit ;
   - le journal de classe d'abord (il se note sur papier : la plupart des élèves n'ont ni École en ligne, ni
     ordinateur, ni connexion fiable), puis les mots croisés du cours (pas un « jeu » de plus : « le mot croisé, ça
     va très bien »), jusqu'à la sonnerie : « je déteste quand ils se lèvent deux ou
     trois minutes avant la fin ». Pas d'écran « fin », pas d'heure de sortie projetée : le compte à rebours n'est que
     dans le bandeau du professeur. Celui qui a fini reprend son projet ;
   - le journal « pour la prochaine fois » se connaît dès le début : il s'affiche aussi sur l'écran « Aujourd'hui » ;
     il vit dans l'onglet « Journal de classe » de la feuille (Code.gs ▸ journalDeClasse), parce qu'il dépend de la
     classe et pas du cours ;
   - un seul onglet du tableau : PC du professeur et télé en écran dupliqué. « Où est la classe », avec les noms, s'ouvre
     par-dessus tout (bouton 👥 ou touche E) et se referme sur ce qu'on projetait : plus d'aller-retour « Tableau ».
   Chargé après tableau.js, dont il emprunte $, txt, classesEnCours, dernieresDonnees, SUIVI, erreur.
   Les fonctions de calcul (Rituel.finDuCours, Rituel.prochainCours) ne touchent pas la page : tests/rituel.cjs. */
const Rituel = (() => {
  /* Les heures de l'école et l'horaire du professeur (grille en vigueur depuis le 05/10/2026). À mettre à jour quand
     l'horaire change : c'est la seule chose à toucher. jour : 1 = lundi … 5 = vendredi ; de/a : première et dernière
     période du bloc. */
  const PERIODES = { 1:["08:10","09:00"], 2:["09:00","09:50"], 3:["09:50","10:40"], 4:["11:00","11:50"],
    5:["11:50","12:40"], 6:["13:25","14:15"], 7:["14:15","15:05"], 8:["15:05","15:55"], 9:["15:55","16:45"] };
  const HORAIRE = [
    { jour:1, de:1, a:2, classe:"3F", matiere:"Log. & Prog." }, { jour:1, de:4, a:4, classe:"1B", matiere:"Form. Num." }, { jour:1, de:5, a:5, classe:"1C", matiere:"Form. Num." },
    { jour:1, de:6, a:7, classe:"3F", matiere:"Info & Labo" }, { jour:1, de:8, a:8, classe:"1E", matiere:"Form. Num." },
    { jour:2, de:1, a:1, classe:"1B", matiere:"Form. Num." }, { jour:2, de:2, a:2, classe:"3F", matiere:"Log. & Prog." }, { jour:2, de:6, a:7, classe:"2B", matiere:"Act. Info" },
    { jour:3, de:3, a:3, classe:"1C", matiere:"Form. Num." }, { jour:3, de:4, a:4, classe:"1E", matiere:"Form. Num." }, { jour:3, de:5, a:5, classe:"1D", matiere:"Form. Num." },
    { jour:4, de:6, a:7, classe:"2F", matiere:"Act. Info" },
    { jour:5, de:1, a:2, classe:"3F", matiere:"Info & Labo" }, { jour:5, de:3, a:3, classe:"1D", matiere:"Form. Num." }
  ];
  // 4 minutes pour tout le monde, bloc de deux heures compris (Vincent, 11/12/2026 : 10 min perturbaient trop, et la
  // sonnerie a une minute de retard) ; dans un bloc, seulement à la fin du bloc.
  const RITUEL_HEURE = 4, RITUEL_BLOC = 4;   // minutes
  const JOURS = ["dimanche","lundi","mardi","mercredi","jeudi","vendredi","samedi"];

  /* L'heure à Bruxelles d'un instant : { jour (0 = dimanche), minute dans la journée, date AAAA-MM-JJ }. */
  function bruxelles(t){
    const p = Object.fromEntries(new Intl.DateTimeFormat("en-GB", { timeZone:"Europe/Brussels", weekday:"short", year:"numeric", month:"2-digit", day:"2-digit", hour:"2-digit", minute:"2-digit", hourCycle:"h23" })
      .formatToParts(new Date(t)).map(x=>[x.type, x.value]));
    return { jour: ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"].indexOf(p.weekday), minute: Number(p.hour) * 60 + Number(p.minute), date: p.year + "-" + p.month + "-" + p.day };
  }
  const enMinutes = h => Number(h.slice(0, 2)) * 60 + Number(h.slice(3));
  /* L'instant (ms) de « minute » le jour de t, à Bruxelles (l'écart d'heure se lit sur t lui-même). */
  function aMinute(t, minute){ const b = bruxelles(t); return t - (t % 60000) + (minute - b.minute) * 60000; }

  /* La fin du cours pour ces classes, à l'instant t : le bloc de l'horaire qui tourne (ou commence dans les
     15 minutes) pour l'une d'elles ; sinon la fin de la période en cours, comme une heure seule. Rend
     { fin (ms), minutes du rituel, bloc (true pour deux heures), horaire (true si lu dans l'horaire) } ou null
     (hors des heures de l'école). */
  function finDuCours(classes, t){
    const b = bruxelles(t), l = [].concat(classes || []);
    const bloc = HORAIRE.find(h => h.jour === b.jour && l.includes(h.classe)
      && enMinutes(PERIODES[h.de][0]) - 15 <= b.minute && b.minute < enMinutes(PERIODES[h.a][1]));
    if(bloc){
      const deux = bloc.a > bloc.de;
      return { fin: aMinute(t, enMinutes(PERIODES[bloc.a][1])), minutes: deux ? RITUEL_BLOC : RITUEL_HEURE, bloc: deux, horaire: true };
    }
    const p = Object.values(PERIODES).find(([de, a]) => enMinutes(de) <= b.minute && b.minute < enMinutes(a));
    return p ? { fin: aMinute(t, enMinutes(p[1])), minutes: RITUEL_HEURE, bloc: false, horaire: false } : null;
  }
  /* La classe du moment d'après l'horaire (Vincent, 10/12/2026 : « comme tu as mon horaire, une suggestion de quelle
     classe ») : le bloc qui tourne à l'instant t, sinon le prochain du jour ; rien le soir, le week-end ni un jour sans
     cours. Les congés n'y sont pas : ce n'est qu'une suggestion, le tableau entoure la puce sans la choisir.
     Rend { classe, matiere, de « 13:25 », a « 15:05 », enCours } ou null. */
  function classeDuMoment(t){
    const b = bruxelles(t);
    const h = HORAIRE.filter(x => x.jour === b.jour && b.minute < enMinutes(PERIODES[x.a][1])).sort((x, y) => x.de - y.de)[0];
    return h ? { classe: h.classe, matiere: h.matiere, de: PERIODES[h.de][0], a: PERIODES[h.a][1], enCours: enMinutes(PERIODES[h.de][0]) <= b.minute } : null;
  }
  /* Le prochain cours de la classe après t, d'après l'horaire seul (les congés n'y sont pas : la ligne « Pour le » de
     la feuille, quand elle est remplie, l'emporte). Rend { t (ms, minuit), texte « jeudi 10/12 » } ou null. */
  function prochainCours(classe, t){
    const b = bruxelles(t);
    for(let k = 1; k <= 14; k++){
      const jour = (b.jour + k) % 7;
      if(!HORAIRE.some(h => h.jour === jour && h.classe === classe)) continue;
      const d = new Date(Date.UTC(...b.date.split("-").map((v, i)=>i === 1 ? v - 1 : Number(v))) + k * 864e5);
      return { t: d.getTime(), texte: JOURS[jour] + " " + String(d.getUTCDate()).padStart(2, "0") + "/" + String(d.getUTCMonth() + 1).padStart(2, "0") };
    }
    return null;
  }
  /* La grille de mots croisés d'une leçon (Vincent, 03/12 : « le mot croisé, ça va très bien », pas un jeu de plus) :
     même identifiant, sinon la grille dont l'identifiant commence la leçon ou l'inverse (messagerie-1-eval →
     messagerie-1, rat-de-ville → rat-de-ville-6). Rend l'identifiant ou "". */
  function grilleDe(cours, ids){
    cours = String(cours || ""); if(!cours) return "";
    if(ids.includes(cours)) return cours;
    const l = ids.filter(g => cours.startsWith(g + "-") || g.startsWith(cours + "-")).sort((a, b) => b.length - a.length);
    return l[0] || "";
  }
  const hm = t => new Date(t).toLocaleTimeString("fr-BE", { timeZone:"Europe/Brussels", hour:"2-digit", minute:"2-digit" }).replace(":", " h ");

  /* ----- La page (rien de ce qui suit ne tourne hors du tableau) ----- */
  const ETAT = { journal: {}, lu: "", luA: 0, grilles: null, revisions: {}, fin: null, ouvert: false, vu: "", phase: "" };
  const demo = () => typeof SUIVI === "undefined" || !SUIVI || typeof google.script.run.journalDeClasse !== "function";
  const cleDemo = "rituel:journal:" + bruxelles(Date.now()).date;
  function serveurJ(fn, ...a){
    if(demo()){
      let j = {}; try { j = JSON.parse(localStorage.getItem(cleDemo) || "{}"); } catch(e){}
      if(fn === "noterJournalDeClasse"){ if(a[1]) j[a[0]] = { texte:a[1], pour:a[2] || "" }; else delete j[a[0]]; try { localStorage.setItem(cleDemo, JSON.stringify(j)); } catch(e){} }
      return Promise.resolve(j);
    }
    return new Promise((ok, ko) => google.script.run.withSuccessHandler(ok).withFailureHandler(ko)[fn](...a));
  }
  /* Les classes du journal : celles dont la séance tourne ; au repos, celles touchées dans « Classes devant moi » (Vincent,
     06/12/2026 : « je n'ai pas de bouton journal de classe tant qu'il n'y a pas de séance en cours »). Au repos, seuls la
     boutons paraissent (✎ Journal, 📓 Journal de classe pour voir le rendu, 👥) : ni chrono, ni ouverture seule, ni envoi aux postes. */
  const enSeance = () => typeof classesEnCours === "function" && classesEnCours().length > 0;
  const classes = () => enSeance() ? classesEnCours() : (typeof BD !== "undefined" && Array.isArray(BD.classes) ? BD.classes.slice() : []);
  /* Le jour dont on lit le journal (Vincent, 03/12/2026, 20 h 40 : « pourquoi la ligne d'aujourd'hui et pas celle du
     cours ? ») : le prochain cours de la classe d'après l'horaire, aujourd'hui tant que son cours du jour n'est pas
     fini ; la veille au soir, on voit donc déjà le journal du lendemain. Classe hors horaire : aujourd'hui. */
  function jourDuCours(classe, t){
    const b = bruxelles(t);
    // Un jour de cours, le journal du jour reste affiché jusqu'à 17 h (Vincent, 04/12/2026 : le bouton rouvert après la
    // sonnerie montrait les révisions, le journal étant passé au cours suivant) ; ensuite, celui du prochain cours.
    const aCours = HORAIRE.some(h => h.jour === b.jour && h.classe === classe);
    const finJour = aCours ? 17 * 60 : -1;
    if(b.minute < finJour) return b.date;
    const p = prochainCours(classe, t);
    return p ? new Date(p.t).toISOString().slice(0, 10) : b.date;
  }
  function litJournal(force){
    const l = classes(), t = Date.now(), jours = {};
    l.forEach(c => { const j = jourDuCours(c, t); (jours[j] = jours[j] || []).push(c); });
    const cle = Object.keys(jours).map(j => j + ":" + jours[j].join("+")).join("|");
    // Relu au changement de classe, après une retouche, et chaque minute (une ligne préparée pendant le cours).
    if(!l.length || (!force && cle === ETAT.lu && Date.now() - ETAT.luA < 60000)) return;
    ETAT.lu = cle; ETAT.luA = Date.now();
    Promise.all(Object.keys(jours).map(j => serveurJ("journalDeClasse", jours[j], j)))
      .then(r => { ETAT.journal = Object.assign({}, ...r.map(x => x || {})); ETAT.jours = {}; Object.keys(jours).forEach(j => jours[j].forEach(c => { ETAT.jours[c] = j; })); dessine(); })
      .catch(()=>{ ETAT.lu = ""; });
  }
  /* Les lignes à afficher : une par classe devant le professeur (deux classes ensemble peuvent avoir deux journaux). */
  function lignes(){
    const l = classes();
    return l.map(c => {
      const j = ETAT.journal[c]; if(!j || !j.texte) return null;
      return { classe: c, texte: j.texte, pour: j.pour || "" };
    }).filter(Boolean);
  }
  /* Le texte du journal comme dans le post Classroom (Vincent, 04/12/2026) : chaque retour à la ligne est une ligne, et
     **Évaluation** s'écrit en gras. Construit élément par élément : rien du texte n'est lu comme du HTML. */
  const COULEURS_COURS = { "Log. & Prog.":"#1f5fa8", "Info & Labo":"#2e7d4f", "Form. Num.":"#7b3fa0", "Act. Info":"#b2532a" };
  const PICTOS_TYPE = { "a faire":"📝", "à faire":"📝", "évaluation":"🎯", "evaluation":"🎯", "communication":"📢" };
  function lignesJournal(texte, cls){
    const z = txt("div", cls);
    // Comme une ligne du journal papier (Vincent, 04/12/2026) : la date en tête, puis « cours - type - sujet » ; une ligne ne
    // se coupe qu'entre deux morceaux, jamais au milieu de « Bilan mise en forme ».
    // Chaque jour du journal a la même tête (Vincent, 06/12/2026 : le premier bloc était tout en gras, les suivants non) :
    // une ligne qui commence par un jour de la semaine est une date, soulignée ; un trait « ____ » entre deux jours
    // s'efface, la date soulignée suffit à séparer.
    String(texte || "").split(/\r?\n/).forEach((l, i) => {
      if(/^\s*[_\-–—=]{3,}\s*$/.test(l)) return;
      const date = i === 0 || /^\s*(lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche)\b/i.test(l);
      const d = txt("div", "rituel-ligne" + (date ? " rituel-date" : ""));
      let rang = 0;
      l.split(/( - )/).forEach(seg => {
        if(seg === " - "){ d.append(document.createTextNode(" – ")); return; }
        rang++;
        const s = txt("span", seg.length <= 40 ? "rituel-seg" : null);
        // « cours - type - sujet » (Vincent, 06/12/2026 : « plus visuel pour les élèves ») : le cours dans sa couleur,
        // un pictogramme devant le type. Rien d'autre ne change : le texte reste celui du post Classroom.
        if(!date && rang === 1 && COULEURS_COURS[seg.trim()]){ s.className = "rituel-seg rituel-cours"; s.style.setProperty("--c", COULEURS_COURS[seg.trim()]); }
        if(!date && rang === 2){ const p = PICTOS_TYPE[seg.replace(/\*\*/g, "").trim().toLowerCase()]; if(p) s.append(document.createTextNode(p + " ")); }
        seg.split(/(\*\*[^*]+\*\*)/).forEach(m => { if(!m) return; const g = /^\*\*([^*]+)\*\*$/.exec(m); s.append(g ? txt("strong", null, g[1]) : document.createTextNode(m)); });
        if(s.childNodes.length) d.append(s);
      });
      if(!d.childNodes.length) d.append(document.createTextNode("\u00a0"));
      z.append(d);
    });
    return z;
  }
  /* Le journal comme le JDC papier des élèves (Vincent, 07/12/2026, photos des journaux de 1re et de 2e) : un bloc par
     jour, une ligne par heure de cours, la matière dans la première colonne, puis « J'étudie » et « Je prépare – Je
     réalise ». L'élève recopie case par case. Une Évaluation (ou ce qui est à étudier) va dans « J'étudie », un A faire
     ou une Communication dans « Je prépare – Je réalise ». Le texte reste celui du post Classroom, découpé, jamais
     réécrit ; une ligne qui n'a pas la forme « cours - type - sujet » se range sous la case précédente. */
  const JOURS_SEMAINE = /^(?:date limite\s*:\s*)?((?:lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche)\b.*)$/i;
  function jdcPapier(texte){
    const jours = []; let jour = null, heure = "", der = null;
    const nouveauJour = date => { jour = { date, lignes: [] }; jours.push(jour); };
    String(texte || "").split(/\r?\n/).forEach(l0 => {
      const l = l0.trim(); if(!l || /^[_\-–—=]{3,}$/.test(l)) return;
      const parts = l.split(" - "), d = JOURS_SEMAINE.exec(l);
      if(d && parts.length < 3){
        const m = /^(.*?)\s*[—–]\s*(H\d.*)$/.exec(d[1].replace(/\*\*/g, ""));
        const date = (m ? m[1] : d[1].replace(/\*\*/g, "")).trim(); heure = m ? m[2].trim() : "";
        if(!jour || jour.date.toLowerCase() !== date.toLowerCase()) nouveauJour(date);
        der = null; return;
      }
      if(!jour) nouveauJour("");
      if(parts.length >= 3){
        const type = parts[1].replace(/\*\*/g, "").trim(), t = type.toLowerCase();
        const etudie = /valuation|étudi|etudi|interro|contr[ôo]le/.test(t);
        // Le sujet ressort en gras (Vincent, 10/12/2026 : « le sujet en gras, puis le détail ») ; \u0001…\u0002 le marque,
          // jamais ** (le surlignage jaune reste à « Évaluation »).
          const sujet = parts[2].replace(/\*\*/g, "").trim(), reste = (sujet ? "\u0001" + sujet + "\u0002" : "") + (parts.length > 3 ? " – " + parts.slice(3).join(" – ") : "");
        const cellule = etudie ? (/valuation/.test(t) ? "**Évaluation** : " : type + " : ") + reste
          : (/communication/.test(t) ? "📢 " : "") + reste;
        der = { heure, cours: parts[0].replace(/\*\*/g, "").trim(), etudie: etudie ? cellule : "", prepare: etudie ? "" : cellule, col: etudie ? "etudie" : "prepare" };
        jour.lignes.push(der); return;
      }
      if(der){ der[der.col] += (der[der.col] ? "\n" : "") + l; return; }
      der = { heure, cours: "", etudie: "", prepare: l, col: "prepare" }; jour.lignes.push(der);
    });
    return jours.filter(j => j.lignes.length);
  }
  /* La page du JDC papier à côté de la date (Vincent, 10/12/2026 : « si on peut afficher avec, c'est mieux ») : l'élève
     ouvre son journal à la bonne page. Seules les semaines RELEVÉES dans un vrai journal sont ici (lundi → page de
     gauche) : on n'en déduit aucune autre, les congés et les pages intercalées décalent tout. 1re et 2e : lundi à
     mercredi sur la page de gauche, jeudi et vendredi sur celle de droite. 3e : la double page de la semaine.
     À compléter chaque année scolaire (JDC_RENTREE = l'année de septembre). */
  const JDC_RENTREE = 2026;
  const JDC_PAGES = { "12": { "2026-12-07": 52, "2026-12-14": 54, "2027-01-04": 58, "2027-01-11": 60 }, "3": { "2026-12-07": 50, "2026-12-14": 52, "2027-01-04": 56, "2027-01-11": 58 } };
  const JDC_MOIS = ["janvier","février","mars","avril","mai","juin","juillet","août","septembre","octobre","novembre","décembre"];
  function pageJdc(date, troisieme){
    const m = /(\d{1,2})(?:er)?\s*(?:\/\s*(\d{1,2})|\s+([a-zéû]+))/i.exec(String(date || "")); if(!m) return "";
    const mois = m[2] ? +m[2] : JDC_MOIS.indexOf(String(m[3]).toLowerCase()) + 1; if(mois < 1 || mois > 12) return "";
    const d = new Date(Date.UTC(JDC_RENTREE + (mois >= 9 ? 0 : 1), mois - 1, +m[1])), js = d.getUTCDay();
    if(js === 0 || js === 6) return "";
    const lundi = new Date(d.getTime() - (js - 1) * 86400000).toISOString().slice(0, 10);
    const p = JDC_PAGES[troisieme ? "3" : "12"][lundi]; if(!p) return "";
    return troisieme ? "p. " + p + "-" + (p + 1) : "p. " + (js <= 3 ? p : p + 1);
  }
  const teteDate = (date, troisieme) => { const th = txt("th", "jdc-date", date || "Prochain cours"), pp = pageJdc(date, troisieme); if(pp) th.append(txt("span", "jdc-page", pp)); return th; };
  // Le tableau du JDC papier, construit élément par élément (rien n'est lu comme du HTML).
  function enrichi(texte){
    const f = document.createDocumentFragment();
    String(texte || "").split(/(\*\*[^*]+\*\*|\u0001[^\u0002]*\u0002|\n)/).forEach(m => { if(!m) return; if(m === "\n"){ f.append(txt("br")); return; } if(m[0] === "\u0001"){ f.append(txt("b", "jdc-sujet", m.slice(1, -1))); return; } const g = /^\*\*([^*]+)\*\*$/.exec(m); f.append(g ? txt("strong", null, g[1]) : document.createTextNode(m)); });
    return f;
  }
  // Le JDC des 3e (Vincent, 07/12/2026, photos) est autre : pour chaque jour, des lignes numérotées de 1 à 9, une par
  // heure de cours, sans colonnes « J'étudie » / « Je prépare ». La 3F le voit ainsi : le numéro de l'heure, puis le texte.
  function tableJdc(texte, classe){
    const jours = jdcPapier(texte); if(!jours.length) return null;
    const z = txt("div", "jdc-papier");
    if(/^[3-7]/.test(String(classe || "")) || jours.some(j => j.lignes.some(x => /^(Log\. & Prog\.|Info & Labo)$/.test(x.cours)))){
      jours.forEach(j => {
        const t = txt("table", "jdc-jour jdc-3e"), tete = txt("tr"), th = teteDate(j.date, true); th.colSpan = 2;
        tete.append(th); t.append(tete);
        j.lignes.forEach(x => {
          const tr = txt("tr"), n = txt("td", "jdc-num", (x.heure || "").replace(/H/gi, "").replace(/\s*[-–à]\s*/g, "-")), a = txt("td", "jdc-case");
          if(x.cours){ const c = txt("span", "jdc-cours", x.cours + " : "); if(COULEURS_COURS[x.cours]) c.style.setProperty("--c", COULEURS_COURS[x.cours]); a.append(c); }
          a.append(enrichi([x.etudie, x.prepare].filter(Boolean).join("\n")));
          tr.append(n, a); t.append(tr);
        });
        z.append(t);
      });
      return z;
    }
    jours.forEach(j => {
      const t = txt("table", "jdc-jour"), tete = txt("tr");
      tete.append(teteDate(j.date, false), txt("th", null, "J'étudie 📖"), txt("th", null, "Je prépare – Je réalise 📌"));
      t.append(tete);
      j.lignes.forEach(x => {
        const tr = txt("tr"), m = txt("td", "jdc-matiere");
        if(x.heure) m.append(txt("span", "jdc-h", x.heure));
        const c = txt("span", "jdc-cours", x.cours); if(COULEURS_COURS[x.cours]) c.style.setProperty("--c", COULEURS_COURS[x.cours]);
        m.append(c);
        const a = txt("td", "jdc-case"), b = txt("td", "jdc-case");
        a.append(enrichi(x.etudie)); b.append(enrichi(x.prepare));
        tr.append(m, a, b); t.append(tr);
      });
      z.append(t);
    });
    return z;
  }
  /* ✎ Journal en champs séparés (Vincent, 10/12/2026, « pour la prochaine mise à jour » ; fait le 14/12) : une ligne par
     annonce, avec sa date, son heure, « Date limite », le cours, le type, le sujet et le détail. La classe est celle du
     cadre. Rien ne change ailleurs : les champs redonnent le texte au format du journal (instructions du projet), le
     même que celui du post Classroom, rangé tel quel dans la colonne Texte de la feuille ; le serveur ne voit pas la
     différence, et le soir le texte part dans Notion, Classroom et EEL comme avant.
       Date limite : jeudi 17 décembre — H6
       Act. Info - A faire - Messagerie 03 - Terminer le bloc 4.
     Un ancien texte libre se relit en champs ; s'il ne se laisse pas découper (une ligne sans date ni « cours - type -
     sujet » en tête), le cadre garde le champ texte d'avant, rien n'est perdu. */
  const TYPES_JDC = ["A faire", "Évaluation", "Communication"];
  const COURS_JDC = Object.keys(COULEURS_COURS);
  const LIGNE_DATE = /^(date limite\s*:\s*)?((?:lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche)\b.*)$/i;
  const sansAccent = s => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();
  function typeJdc(t){
    const s = sansAccent(String(t || "").replace(/\*\*/g, ""));
    return s === "a faire" ? "A faire" : s === "evaluation" ? "Évaluation" : s === "communication" ? "Communication" : String(t || "").replace(/\*\*/g, "").trim();
  }
  /* « jeudi 17 décembre », « jeudi 17/12 » → « 2026-12-17 » : l'année la plus proche de t (pas de table à tenir). */
  function isoJdc(texte, t){
    const m = /(\d{1,2})(?:er)?\s*(?:\/\s*(\d{1,2})(?:\s*\/\s*(\d{2,4}))?|\s+([a-zéû]+)(?:\s+(\d{4}))?)/i.exec(String(texte || "")); if(!m) return "";
    const mois = m[2] ? +m[2] : JDC_MOIS.indexOf(String(m[4]).toLowerCase()) + 1, jour = +m[1]; if(mois < 1 || mois > 12 || jour < 1 || jour > 31) return "";
    const an0 = m[3] ? +(m[3].length === 2 ? "20" + m[3] : m[3]) : m[5] ? +m[5] : 0, ici = new Date(t || Date.now()).getUTCFullYear();
    const ans = an0 ? [an0] : [ici - 1, ici, ici + 1];
    const d = ans.map(a => Date.UTC(a, mois - 1, jour)).sort((x, y) => Math.abs(x - (t || Date.now())) - Math.abs(y - (t || Date.now())))[0];
    const r = new Date(d); return r.getUTCDate() === jour ? r.toISOString().slice(0, 10) : "";
  }
  /* « 2026-12-17 » → « jeudi 17 décembre » (le 1er du mois : « 1er »). */
  function dateJdc(iso){
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || "")); if(!m) return "";
    const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
    return JOURS[d.getUTCDay()] + " " + (+m[3] === 1 ? "1er" : +m[3]) + " " + JDC_MOIS[+m[2] - 1];
  }
  /* Le texte du journal → les annonces { date (AAAA-MM-JJ ou ""), heure, limite, cours, type, sujet, detail },
     ou null s'il ne se laisse pas découper sans rien perdre. */
  function entreesJournal(texte, t){
    const r = []; let tete = { date: "", heure: "", limite: false }, der = null;
    for(const l0 of String(texte || "").split(/\r?\n/)){
      const l = l0.trim(); if(!l || /^[_\-–—=]{3,}$/.test(l)) continue;
      const parts = l.split(" - "), d = LIGNE_DATE.exec(l);
      if(d && parts.length < 3){
        const s = d[2].replace(/\*\*/g, ""), m = /^(.*?)\s*[—–-]\s*(H\d.*)$/.exec(s), date = isoJdc(m ? m[1] : s, t);
        if(!date) return null;
        tete = { date, heure: m ? m[2].trim() : "", limite: !!d[1] }; der = null; continue;
      }
      if(parts.length >= 3){
        der = Object.assign({}, tete, { cours: parts[0].replace(/\*\*/g, "").trim(), type: typeJdc(parts[1]), sujet: parts[2].replace(/\*\*/g, "").trim(), detail: parts.slice(3).join(" - ").trim() });
        r.push(der); continue;
      }
      if(der){ der.detail += (der.detail ? "\n" : "") + l; continue; }
      return null;
    }
    return r;
  }
  /* Les annonces → le texte du journal : une ligne de date par jour (« Date limite : » si quelque chose est à remettre),
     puis « cours - type - sujet - détail » ; une ligne vide entre deux jours. Une annonce sans sujet ni détail est retirée. */
  function texteJournal(entrees){
    const propre = s => String(s || "").replace(/\s+-\s+/g, " – ").replace(/\s+/g, " ").trim();
    const l = (entrees || []).filter(x => propre(x.sujet) || String(x.detail || "").trim())
      .map((x, i) => ({ x, i })).sort((a, b) => (a.x.date || "").localeCompare(b.x.date || "") || a.i - b.i).map(a => a.x);
    const out = []; let cle = null;
    l.forEach(x => {
      const k = [x.date || "", propre(x.heure), !!x.limite].join("|");
      if(k !== cle){
        if(out.length) out.push("");
        cle = k;
        if(x.date) out.push((x.limite ? "Date limite : " : "") + dateJdc(x.date) + (propre(x.heure) ? " — " + propre(x.heure) : ""));
      }
      const detail = String(x.detail || "").replace(/\r/g, "").split("\n").map(s => s.replace(/[ \t]+/g, " ").trim()).filter(Boolean);
      out.push([propre(x.cours) || "?", propre(x.type) || "A faire", propre(x.sujet) || "?"].concat(detail.slice(0, 1)).join(" - "));
      detail.slice(1).forEach(s => out.push(s));
    });
    return out.join("\n");
  }
  /* L'heure et le cours d'une classe à une date, d'après l'horaire (« H6-H7 », « Act. Info ») : de quoi préremplir. */
  function horaireDu(classe, iso){
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || "")); if(!m) return null;
    const h = HORAIRE.find(x => x.classe === classe && x.jour === new Date(Date.UTC(+m[1], +m[2] - 1, +m[3])).getUTCDay());
    return h ? { heure: h.de === h.a ? "H" + h.de : "H" + h.de + "-H" + h.a, cours: h.matiere } : null;
  }
  const sansGras = t => String(t || "").replace(/\*\*/g, "");
  function blocJournal(grand){
    const ls = lignes(); if(!ls.length) return null;
    const z = txt("div", "rituel-journal" + (grand ? " grand" : ""));
    const plusieurs = ls.length > 1;
    ls.forEach(x => {
      // Le même format que le post Classroom (Vincent, 03/12/2026) : « Journal de classe 3F », puis le texte tel quel,
      // la date et l'heure du créneau sur la première ligne, « <cours> - Évaluation - <sujet> - <description> » dessous.
      const p = txt("p", "rituel-pour", "📓 Journal de classe " + x.classe);
      const q = tableJdc(x.texte, x.classe) || lignesJournal(x.texte, "rituel-texte");
      z.append(p, q);
    });
    return z;
  }

  function style(){
    if($("style-rituel")) return;
    const s = txt("style"); s.id = "style-rituel";
    s.textContent = ".rituel-bande{flex-basis:100%;display:flex;flex-wrap:wrap;align-items:center;gap:6px 10px;margin-top:6px;font-size:.95rem}"
      + ".rituel-bande .rituel-chrono{font-weight:700;font-variant-numeric:tabular-nums}.rituel-bande .rituel-chrono.proche{color:#b3261e}"
      + ".rituel-bande .rituel-j{order:10;flex:1 1 100%;min-width:0;white-space:pre-line;overflow-wrap:anywhere;color:var(--doux);line-height:1.35}"
      + ".rituel-bande textarea{flex:1 1 24rem;font:inherit;min-height:3.2em;padding:4px 6px}"
      + ".rituel-jdc{flex:1 1 100%;margin:0;padding:4px 8px 6px;border:1px solid #c9d1d8;border-radius:8px}.rituel-jdc legend{font-weight:700;padding:0 4px}"
      + ".rituel-jdc-ligne{display:grid;grid-template-columns:9.5rem 4.5rem auto 8rem 8.5rem minmax(8rem,1fr) minmax(12rem,2fr);gap:4px 6px;align-items:start;margin:4px 0}"
      + ".rituel-jdc-ligne input,.rituel-jdc-ligne select,.rituel-jdc-ligne textarea{font:inherit;padding:3px 5px;min-width:0;box-sizing:border-box}.rituel-jdc-ligne textarea{min-height:2.1em;resize:vertical}"
      + ".rituel-jdc-lim{white-space:nowrap;align-self:center}.rituel-jdc-aide{margin:.2em 0 0;font-size:.85em;color:var(--doux,#5b6770)}"
      + "@media (max-width:900px){.rituel-jdc-ligne{grid-template-columns:1fr 1fr}.rituel-jdc-ligne textarea{grid-column:1/-1}}"
      + ".rituel-phrase{margin:18px auto 0;max-width:60rem;padding:10px 16px;border-left:4px solid #e3a922;background:#fbf0d4;border-radius:0 10px 10px 0;text-align:left}"
      + ".rituel-phrase blockquote{margin:0;font-size:clamp(1.1rem,1.6vw,1.6rem);font-style:italic}.rituel-phrase figcaption{margin-top:4px;color:var(--doux,#5b6770)}"
      + ".jdc-papier td.jdc-case{font-weight:400}.jdc-papier .jdc-sujet{font-weight:800}"
      + ".rituel-journal{margin:14px 0 0;padding:10px 14px;border-left:6px solid var(--fromage,#e3a922);background:var(--fromage-pale,#fbf0d4);border-radius:8px;text-align:left}"
      + ".rituel-journal p{margin:.15em 0}.rituel-pour{font-weight:700}.rituel-texte .rituel-ligne{min-height:1em}.rituel-texte strong{background:var(--fromage,#e3a922);color:#1f2a33;padding:0 6px;border-radius:6px}"
      + ".jdc-papier{display:grid;gap:.6em}.jdc-jour{width:100%;border-collapse:collapse;table-layout:fixed;background:#fff;color:#1f2a33}"
      + ".jdc-jour th,.jdc-jour td{border:1.5px solid #6b7680;padding:.3em .5em;vertical-align:top;text-align:left;overflow-wrap:anywhere}"
      + ".jdc-jour th{background:#c9ced3;font-weight:700}.jdc-jour th:first-child,.jdc-jour td:first-child{width:22%}.jdc-jour .jdc-date{background:#1f2a33;color:#fff;font-weight:800}.jdc-page{display:inline-block;margin-left:.5em;padding:0 .45em;border-radius:6px;background:#fff;color:#1f2a33;font-size:.85em;white-space:nowrap}"
      + ".jdc-jour td.jdc-matiere{background:#e4e7ea;font-weight:700}.jdc-h{display:inline-block;margin-right:.35em;font-size:.8em;color:#1f2a33}.jdc-cours{color:var(--c,#1f2a33)}"
      + ".jdc-jour.jdc-3e{table-layout:auto}.rituel-journal.grand:has(.jdc-papier){width:min(100%,68rem)}.jdc-3e td.jdc-num,.jdc-3e td:first-child{width:1%;min-width:2.6em;white-space:nowrap;padding:.3em .8em;text-align:center;background:#6b7680;color:#fff;font-weight:700}"
      + ".jdc-jour tr:nth-child(odd) td.jdc-case{background:#f1f3f5}.jdc-case strong{background:var(--fromage,#e3a922);color:#1f2a33;padding:0 6px;border-radius:6px}"
      + ".rituel-seg{white-space:nowrap}.rituel-cours{color:var(--c);font-weight:700}"
      + ".rituel-journal.grand{font-family:\"Atkinson Hyperlegible\",\"Segoe UI\",Arial,sans-serif;font-size:clamp(1.1rem,2.1vw,1.9rem);line-height:1.4;padding:.7em 1.1em;width:min(100%,52rem);margin:0 auto;box-sizing:border-box}"
      + ".rituel-journal.grand .rituel-pour{font-size:.8em;color:var(--doux,#5b6770);margin:0 0 .3em}"
      + ".rituel-journal.grand .rituel-texte{display:grid;gap:.25em;font-weight:500}"
      + ".rituel-journal.grand .rituel-texte .rituel-date{font-weight:800;border-bottom:2px solid var(--fromage,#e3a922);padding-bottom:.2em;margin-bottom:.15em}"
      + ".rituel-journal.grand .rituel-texte .rituel-date:not(:first-child){margin-top:.7em}"
      + ".rituel-plein{position:fixed;inset:0;z-index:38;background:var(--papier);color:var(--encre);display:flex;flex-direction:column;gap:12px;padding:20px 24px;overflow:auto}"
      + ".rituel-plein h2{font-family:var(--display);font-size:clamp(1.6rem,4vw,3.4rem);margin:0;text-align:center}"
      + ".rituel-plein .rituel-corps{flex:1 0 auto;display:flex;flex-direction:column;justify-content:safe center;gap:14px}"
      + ".rituel-plein iframe{flex:1;width:100%;min-height:60vh;border:0;border-radius:10px;background:#fff}"
      + ".rituel-plein .rituel-points-modele{margin:6px auto;border-collapse:collapse;background:#fff;color:#1b2733;font-size:clamp(1.1rem,2.4vw,1.8rem);max-width:min(96vw,1300px)}"
      + ".rituel-plein .rituel-points-modele th{background:#d9d9d9;border:2px solid #333;padding:.35em .7em;font-weight:700}"
      + ".rituel-plein .rituel-points-modele td{border:2px solid #333;padding:.5em .8em;text-align:center;color:#1a3fa0;font-weight:700}"
      + ".rituel-plein .rituel-points-modele td.rituel-points-prof{color:#5b6873;font-weight:400;font-style:italic;font-size:.75em}"
      + ".rituel-plein .rituel-points-modele .rituel-points-cote{display:inline-block;margin-top:.2em}"
      + ".rituel-plein .rituel-points-quoi{margin:0;text-align:center;font-size:clamp(1.6rem,4vw,2.6rem);font-weight:700;line-height:1.3}"
      + ".rituel-plein .rituel-pied{display:flex;flex-wrap:wrap;gap:10px;justify-content:center;padding:10px 0 4px}"
      + ".rituel-plein .btn{font-size:1.1rem;padding:8px 18px}"
      + ".rituel-plein .rituel-astuce{text-align:center;color:var(--doux);font-size:clamp(1rem,2vw,1.5rem);margin:0}"
      + ".rituel-classe .blocs{font-size:clamp(1rem,1.9vw,1.5rem)}.rituel-classe a{color:inherit}.rituel-classe .pastille.puce{font-size:1em}";
    document.head.append(s);
  }

  /* Le journal en entier, sous les boutons, une ligne par ligne (Vincent, 07/12/2026 : « toujours le journal classe tout
     à droite ») : il ne tient plus sur une seule ligne coupée à droite des boutons.
     Le bandeau du professeur : le compte à rebours (lui seul le voit : la projection ne le montre pas), le journal du
     jour, ✎ pour le retoucher, 🏁 pour lancer la fin plus tôt, 👥 pour « Où est la classe ». */
  let edition = false;
  function bande(){
    const z = $("bandeau"); if(!z) return;
    let b = $("rituel-bande");
    const l = classes();
    if(!l.length){ if(b) b.remove(); return; }
    if(!b || b.parentNode !== z){ b = txt("div", "rituel-bande"); b.id = "rituel-bande"; z.append(b); }
    if(edition) return;   // une saisie en cours n'est jamais redessinée
    const f = ETAT.fin, t = Date.now();
    const chrono = txt("span", "rituel-chrono");
    if(f){
      const debut = f.fin - f.minutes * 60000, reste = Math.ceil((debut - t) / 60000);
      chrono.textContent = reste > 0 ? "⏱ fin du cours dans " + reste + " min (sonnerie " + hm(f.fin) + ")" : t < f.fin ? "⏱ fin du cours : sonnerie à " + hm(f.fin) : "⏱ sonnerie passée";
      chrono.classList.toggle("proche", reste > 0 && reste <= 3);
      chrono.title = (f.bloc ? "Bloc de deux heures : " : "Heure seule : ") + f.minutes + " dernières minutes pour le journal puis les mots croisés" + (f.horaire ? "" : " (classe hors de l'horaire : fin de la période en cours)");
    } else chrono.textContent = "⏱ hors des heures de cours";
    const ls = lignes(), j = txt("span", "rituel-j", ls.length ? "📓 " + ls.map(x => (ls.length > 1 ? x.classe + " : " : "") + sansGras(x.texte).replace(/\r/g, "").replace(/[ \t]+/g, " ").replace(/\n{2,}/g, "\n").trim()).join("\n") : "📓 Pas encore de journal pour le prochain cours");
    const ed = txt("button", "btn vide", "✎ Journal"); ed.type = "button"; ed.title = "Écrire ou retoucher le journal de classe du jour";
    ed.addEventListener("click", editer);
    // Un seul bouton (Vincent, 03/12/2026, 20 h) : le journal en grand au tableau ET sur les postes, puis les mots croisés.
    const fin = txt("button", "btn vide", "📓 Journal de classe"); fin.type = "button"; fin.title = "Le journal en grand, au tableau et sur les postes des élèves, puis les mots croisés (sinon : automatique en fin de cours)";
    // Le bouton rouvre toujours le journal (Vincent, 04/12/2026), jamais les révisions ; il ne le renvoie aux postes
    // qu'une fois par classe et par jour.
    fin.addEventListener("click", () => ouvreFin(envoiFait() ? "journal" : undefined, true));
    // Un moment à part du journal (Vincent, 14/12/2026 : « on note les points et je vais parapher les points »).
    const pts = txt("button", "btn vide", "🧮 Noter les points"); pts.type = "button"; pts.title = "Chaque élève voit ses derniers points sur son poste, à recopier dans son journal de classe ; au tableau, la consigne seule, sans aucune cote";
    pts.addEventListener("click", () => ouvrePoints());
    const cl = txt("button", "btn vide", "👥 Où est la classe"); cl.type = "button"; cl.title = "Chaque élève sur son bloc, en grand, par-dessus la projection (touche E)";
    cl.addEventListener("click", () => ouvreClasse());
    // Au repos (Vincent, 06/12/2026) : les mêmes boutons qu'en séance pour voir le rendu, sans la longue ligne ni le chrono.
    // « 🗓 Prévu » (planning.js, Vincent, 07/12/2026) : le journal de classe prévu de la classe, sur plusieurs séances.
    const pr = typeof Planning !== "undefined" ? [Planning.bouton()] : [];
    if(enSeance()) b.replaceChildren(chrono, j, ed, fin, pts, ...pr, cl); else b.replaceChildren(ed, fin, pts, ...pr, cl);
  }
  /* ✎ Journal : un cadre par classe, une ligne par annonce, et toujours une ligne vide en dessous pour la suivante (pas
     de bouton « ajouter » : Vincent, règle des boutons). Vider le sujet et le détail retire la ligne. */
  function ligneJdc(classe, x, apres){
    const r = txt("div", "rituel-jdc-ligne");
    const champ = (tag, aria, ph) => { const e = txt(tag); e.setAttribute("aria-label", aria); if(ph) e.placeholder = ph; return e; };
    const date = champ("input", "Date"); date.type = "date"; date.value = x.date || "";
    const heure = champ("input", "Heure", "H6"); heure.value = x.heure || ""; heure.size = 5;
    const lim = txt("label", "rituel-jdc-lim"), coche = txt("input"); coche.type = "checkbox"; coche.checked = !!x.limite; lim.append(coche, document.createTextNode(" Date limite"));
    lim.title = "Cocher s'il y a quelque chose à remettre : la date s'écrit « Date limite : … »";
    const choix = (aria, liste, v) => { const s = champ("select", aria); [...new Set(liste.concat(v ? [v] : []))].forEach(o => s.append(Object.assign(txt("option", null, o), { value: o }))); s.value = v || liste[0]; return s; };
    const cours = choix("Cours", COURS_JDC, x.cours), type = choix("Type", TYPES_JDC, x.type);
    const sujet = champ("input", "Sujet", "Sujet (ex. Messagerie 03)"); sujet.value = x.sujet || "";
    const detail = champ("textarea", "Détail", "Le détail : ce qu'il y a à faire ou à étudier"); detail.value = x.detail || ""; detail.rows = 1;
    // Une date changée reprend l'heure et le cours de l'horaire, tant qu'on ne les a pas changés à la main.
    let auto = horaireDu(classe, date.value);
    date.addEventListener("change", () => {
      const h = horaireDu(classe, date.value);
      if(h && (!heure.value || (auto && heure.value === auto.heure))) heure.value = h.heure;
      if(h && (!auto || cours.value === auto.cours)) cours.value = h.cours;
      auto = h;
    });
    // « Date limite » suit le type (rien à remettre pour une Communication), tant qu'on ne l'a pas touchée.
    let limMain = false; coche.addEventListener("change", () => { limMain = true; });
    type.addEventListener("change", () => { if(!limMain) coche.checked = type.value !== "Communication"; });
    if(apres) [sujet, detail].forEach(e => e.addEventListener("input", apres));
    r.append(date, heure, lim, cours, type, sujet, detail);
    r.lire = () => ({ date: date.value, heure: heure.value, limite: coche.checked, cours: cours.value, type: type.value, sujet: sujet.value, detail: detail.value });
    r.vide = () => !sujet.value.trim() && !detail.value.trim();
    return r;
  }
  function cadreJdc(classe){
    const texte = (ETAT.journal[classe] || {}).texte || "", ent = entreesJournal(texte, Date.now());
    const f = txt("fieldset", "rituel-jdc"); f.append(txt("legend", null, "📓 Journal de classe " + classe));
    if(!ent){
      // Ancien texte libre qui ne se découpe pas : le champ d'avant, tel quel.
      const a = txt("textarea"); a.value = texte; a.setAttribute("aria-label", "Journal de classe " + classe);
      f.append(txt("p", "rituel-jdc-aide", "Texte libre (il ne se découpe pas en champs) : il reste tel quel. Le vider pour repartir en champs."), a);
      return { classe, f, avant: texte, texte: () => a.value.trim() };
    }
    // Une nouvelle annonce : pour le prochain cours de la classe après le jour du journal, à l'heure et dans le cours de l'horaire.
    const jour = (ETAT.jours || {})[classe] || jourDuCours(classe, Date.now());
    const p = prochainCours(classe, Date.parse(jour + "T11:00:00Z")), dp = p ? new Date(p.t).toISOString().slice(0, 10) : "";
    const h = horaireDu(classe, dp) || {};
    const neuve = () => ({ date: dp, heure: h.heure || "", limite: true, cours: h.cours || "", type: "A faire", sujet: "", detail: "" });
    const z = txt("div", "rituel-jdc-lignes");
    const ajoute = x => { const r = ligneJdc(classe, x, suite); z.append(r); return r; };
    function suite(){ const d = z.lastElementChild; if(d && !d.vide()) ajoute(neuve()); }
    ent.forEach(ajoute); ajoute(neuve());
    f.append(z, txt("p", "rituel-jdc-aide", "Une ligne par annonce. Vider le sujet et le détail retire la ligne. Le texte rendu est celui du post Classroom (sans la ligne « Journal de classe »)."));
    return { classe, f, avant: texteJournal(ent), texte: () => texteJournal([...z.children].map(r => r.lire())) };
  }
  function editer(){
    const b = $("rituel-bande"), l = classes(); if(!b || !l.length) return;
    edition = true;
    const cadres = l.map(cadreJdc);
    const ok = txt("button", "btn", "Enregistrer"), non = txt("button", "btn vide", "Annuler"); ok.type = non.type = "button";
    non.addEventListener("click", () => { edition = false; bande(); });
    ok.addEventListener("click", () => {
      ok.disabled = true;
      Promise.all(cadres.map(c => c.texte() === c.avant ? null
        : serveurJ("noterJournalDeClasse", c.classe, c.texte(), (ETAT.journal[c.classe] || {}).pour || "", (ETAT.jours || {})[c.classe] || jourDuCours(c.classe, Date.now()))))
        .then(() => { edition = false; litJournal(true); }, e => { ok.disabled = false; (typeof erreur === "function" ? erreur : console.error)(e); });
    });
    b.replaceChildren(...cadres.map(c => c.f), ok, non);
    const premier = cadres[0].f.querySelector("input[aria-label='Sujet'], textarea"); if(premier) premier.focus();
  }

  /* L'écran de fin, par-dessus tout (projection comprise, plein écran compris) : le journal, puis les mots croisés. Il s'ouvre
     seul une fois par cours, à l'heure dite ; le professeur le referme quand il veut. */
  const BASE = "https://root75.github.io/campin-public/";
  function chargeGrilles(){
    if(ETAT.grilles) return;
    ETAT.grilles = [];
    fetch(BASE + "mots-croises/grilles.json").then(r => r.ok ? r.json() : null).then(d => { if(d && d.grilles) ETAT.grilles = Object.keys(d.grilles); }).catch(()=>{});
    fetch(BASE + "revisions/revisions.json").then(r => r.ok ? r.json() : null).then(d => { if(d && d.cours) ETAT.revisions = d.cours; }).catch(()=>{});
  }
  /* Ce que l'écran de fin ouvre après le journal (Vincent, 03/12 : « toutes les leçons n'auront pas un mot croisé ;
     on peut aller sur la partie révision ») : les mots croisés de la leçon ; sinon une révision de la leçon dans
     revisions/revisions.json (le quiz d'abord) ; sinon rien, et l'élève reprend son travail. */
  function activiteFin(cours, grilles, revisions){
    const g = grilleDe(cours, grilles || []);
    if(g) return { titre: "Les mots croisés", chemin: "mots-croises/?cours=" + encodeURIComponent(g) };
    const r = grilleDe(cours, Object.keys(revisions || {})), l = r ? (revisions[r].activites || []).filter(a => a && a.chemin) : [];
    const a = l.find(x => /mots crois/i.test(x.genre)) || l.find(x => /quiz/i.test(x.genre)) || l[0];
    return a ? { titre: a.genre === "Quiz" ? "Le quiz" : a.genre, chemin: a.chemin } : null;
  }
  const finDuCoursActivite = () => activiteFin(typeof $ === "function" && $("cours") ? $("cours").value : "", ETAT.grilles, ETAT.revisions);
  const grilleDuCours = () => !!finDuCoursActivite();
  const cleEnvoi = () => classes().map(c => c + ":" + ((ETAT.jours || {})[c] || "")).join("|");
  const envoiFait = () => ETAT.envoi === cleEnvoi();
  function ouvreFin(phase, bouton){
    style(); fermeFin();
    ETAT.ouvert = true; ETAT.phase = phase || (bouton || lignes().length ? "journal" : "jeu");
    const act = finDuCoursActivite(), grille = !!act;
    const z = txt("section", "rituel-plein"); z.id = "rituel-fin"; z.setAttribute("role", "dialog"); z.setAttribute("aria-label", "Fin du cours");
    const corps = txt("div", "rituel-corps"), pied = txt("div", "rituel-pied");
    const btn = (t, cls, f, titre) => { const x = txt("button", "btn" + (cls ? " " + cls : ""), t); x.type = "button"; if(titre) x.title = titre; x.addEventListener("click", f); pied.append(x); return x; };
    if(ETAT.phase === "journal"){
      // Premier affichage (bouton ou ouverture automatique) : le même journal part sur les postes de la classe.
      // « ◀ Le journal » (phase donnée) ne le renvoie pas : les élèves qui ont cliqué « J'ai noté » ne le revoient pas.
      // Au repos : un aperçu, rien ne part aux postes.
      if(!phase && !demo() && enSeance() && lignes().length){
        // Pendant une partie, le poste range le journal comme déjà lu. Suspendre d'abord le plateau
        // sans le réinitialiser, y compris si le professeur a refermé sa fenêtre de jeu.
        const destinataires = lignes().map(x => x.classe), cle = cleEnvoi();
        ETAT.envoi = cle;
        if(window.Plateau) window.Plateau.ferme();
        const envoyer = async () => {
          await serveurJ("arreterPlateau", destinataires);
          if(cle !== cleEnvoi() || !enSeance()) return;
          await serveurJ("journalSurPostes", destinataires, act ? BASE + act.chemin : "");
        };
        envoyer().catch(e => {
          if(ETAT.envoi !== cle) return;
          ETAT.envoi = "";
          corps.append(txt("p", "rituel-astuce", "Envoi aux postes non confirmé. Faites recopier le journal projeté ou réessayez."));
          (typeof erreur === "function" ? erreur : console.error)(e);
        });
      }
      corps.append(txt("h2", null, "📓 On note le journal de classe"), blocJournal(true) || txt("p", "rituel-astuce", "Pas de journal pour ce cours : ✎ Journal, dans la bande du haut."),
        txt("p", "rituel-astuce", "Sur ton journal papier. Quand c’est noté : " + (grille ? act.titre.toLowerCase() + " de la leçon." : "tu reprends ton travail.")));
      if(grille) btn(act.titre + " ▶", "", () => ouvreFin("jeu"), "Passer à la révision (→)");
    } else if(grille){
      const f = txt("iframe"); f.src = BASE + act.chemin; f.title = act.titre + " de la leçon";
      corps.append(f, txt("p", "rituel-astuce", "Jusqu’à la sonnerie. Fini ? Tu reprends ton travail."));
      if(lignes().length) btn("◀ Le journal", "vide", () => ouvreFin("journal"));
    } else corps.append(txt("h2", null, "On termine"), txt("p", "rituel-astuce", "Tu continues ton travail jusqu’à la sonnerie."));
    btn("Fermer", "vide", fermeFin, "Revenir à ce qu’on projetait (Esc)");
    z.append(corps, pied);
    const hote = document.fullscreenElement;
    (hote && hote.isConnected ? hote : document.body).append(z);
  }
  function fermeFin(){ ETAT.ouvert = false; if($("rituel-fin")) $("rituel-fin").remove(); }

  /* « 🧮 Noter les points » (Vincent, 14/12/2026) : un moment à part, jamais mêlé au journal. Les postes de la classe
     reçoivent le signal (l'adresse de points/ par « Ouvrir un lien », jusqu'à la fin du créneau) : chacun voit SES
     derniers points, à recopier. Au tableau : la consigne seule, aucune cote, aucun nom. Séance ou non : il suffit que
     la classe soit choisie. Démo : la consigne seule, rien ne part. */
  const POINTS_URL = "https://louviaux.com/campin-public/points/";
  /* Le modèle à projeter (Vincent, 15/12/2026, photo de son JDC rempli) : la ligne de la page « Communication(s) » telle
     que l'élève doit l'écrire. Date du jour ; Motif : « INFO : » + le titre de l'évaluation, sa cote en dessous ; le
     professeur écrit son nom et paraphe ; la signature du responsable reste vide. Aucune cote réelle au tableau. */
  function modelePoints(cours){
    const t = txt("table", "rituel-points-modele"), h = txt("tr"), l = txt("tr");
    ["Date", "Motif", "Nom et paraphe", "Signature du responsable de l’élève"].forEach(x => h.append(txt("th", null, x)));
    const motif = txt("td"); motif.append(txt("b", null, (cours || "INFO") + " : "), document.createTextNode("le titre de l’évaluation"), txt("br"), txt("span", "rituel-points-cote", "ta cote"));
    l.append(txt("td", "rituel-points-main", (d => ("0" + d.getDate()).slice(-2) + "/" + ("0" + (d.getMonth() + 1)).slice(-2))(new Date())), motif,
      txt("td", "rituel-points-prof", "M. Louviaux écrit son nom et paraphe"), txt("td", "rituel-points-prof", "à faire signer à la maison"));
    t.append(h, l); return t;
  }
  function ouvrePoints(){
    style(); fermePoints();
    const cls = classes(), dit = typeof erreur === "function" ? erreur : console.error;
    if(!demo() && !cls.length){ dit(new Error("Choisis d'abord la classe : les points partent sur ses postes.")); return; }
    const z = txt("section", "rituel-plein"); z.id = "rituel-points"; z.setAttribute("role", "dialog"); z.setAttribute("aria-label", "On note ses points");
    const corps = txt("div", "rituel-corps"), pied = txt("div", "rituel-pied");
    const etat = txt("p", "rituel-astuce", demo() ? "Aperçu : rien ne part aux postes." : "Envoi aux postes…");
    // 1re et 2e : la page « Communication(s) » du JDC (Vincent, 15/12/2026, photos : Date / Motif / Nom et paraphe /
    // Signature du responsable). Le JDC des 3e est différent : consigne neutre tant que sa page n'est pas connue.
    // 15/12/2026, 9 h 07 (photos du JDC des 3e) : la même page « Communication(s) » existe aussi chez les 3e.
    const communication = true;
    // La page elle-même (Vincent, 15/12/2026 : « et aussi pour noter les points à la page ») : p. 57 en 1re et 2e, p. 54-55
    // en 3e, relevées sur ses photos pour la période qui finit le 18/12/2026 ; après, la page change : plus de numéro
    // tant qu'elle n'est pas relevée. Classes de JDC différents ensemble : pas de numéro.
    const niv = cls.map(c => /^3/.test(c) ? "3" : /^[12]/.test(c) ? "12" : ""), unSeul = niv.length > 0 && niv.every(n => n && n === niv[0]);
    // 16/12/2026, photos du JDC 1re-2e : la p. 61 (jeudi 14 et vendredi 15/01) dit « Communication(s) : voir pages 62 et
    // 63 », et la p. 63 est la page « Communication(s) » : p. 63 pour les semaines du 04/01 et du 11/01/2027.
    const t0 = Date.now();
    const pageCom = !unSeul ? "" : t0 < Date.UTC(2026, 11, 19) ? (niv[0] === "3" ? ", p. 54-55" : ", p. 57")
      : niv[0] === "12" && t0 >= Date.UTC(2027, 0, 3) && t0 < Date.UTC(2027, 0, 16) ? ", p. 63" : "";
    corps.append(txt("h2", null, "🧮 On note ses points"),
      txt("p", "rituel-points-quoi", communication ? "Sors ton journal de classe, à la page « Communication(s) »" + pageCom + ". Tes points sont sur ton écran : recopie-les, une ligne par évaluation."
        : "Sors ton journal de classe. Tes points sont sur ton écran : recopie-les."),
      // Le nom du cours comme l'élève l'écrit (Vincent, 15/12/2026) : « NUMÉRIQUE » en 1re (Form. Num.), « INFO » sinon.
      modelePoints(cls.length && cls.every(c => /^1/.test(c)) ? "NUMÉRIQUE" : "INFO"),
      txt("p", "rituel-astuce", "Quand c’est noté : « J’ai noté ✓ ». Rien à l’écran ? Tu n’as pas de nouveaux points."), etat);
    const f = txt("button", "btn vide", "Fermer"); f.type = "button"; f.title = "Revenir à ce qu’on projetait"; f.addEventListener("click", fermePoints); pied.append(f);
    z.append(corps, pied);
    (document.fullscreenElement || document.body).append(z);
    if(!demo()) Promise.all(cls.map(c => serveurJ("ouvrirLien", c, POINTS_URL)))
      .then(() => { etat.textContent = "✓ Envoyé aux postes : " + cls.join(", ") + "."; }, e => { etat.textContent = "✗ Pas envoyé aux postes."; dit(e); });
  }
  function fermePoints(){ if($("rituel-points")) $("rituel-points").remove(); }

  /* « Où est la classe », en grand : la même vue que le pli du tableau (les prénoms sur leur bloc), recopiée à chaque
     rafraîchissement. Les noms se projettent : Vincent, 03/12/2026, « ceux de l'étape 5 aident ceux de l'étape 3 ». */
  function ouvreClasse(){
    style(); fermeClasse();
    const z = txt("section", "rituel-plein rituel-classe"); z.id = "rituel-classe"; z.setAttribute("role", "dialog"); z.setAttribute("aria-label", "Où est la classe");
    const corps = txt("div", "blocs"); corps.id = "rituel-classe-corps";
    const pied = txt("div", "rituel-pied"), f = txt("button", "btn vide", "Fermer"); f.type = "button"; f.title = "Revenir à ce qu’on projetait (Esc ou E)";
    f.addEventListener("click", fermeClasse); pied.append(f);
    z.append(txt("h2", null, "👥 Où est la classe"), corps, pied);
    (document.fullscreenElement || document.body).append(z);
    copieClasse();
  }
  function copieClasse(){
    const c = $("rituel-classe-corps"), src = $("ou-classe"); if(!c) return;
    if(!src || !src.childNodes.length){ c.replaceChildren(txt("p", "rituel-astuce", "Personne n’a encore ouvert la leçon.")); return; }
    c.replaceChildren(...[...src.cloneNode(true).childNodes]);
  }
  function fermeClasse(){ if($("rituel-classe")) $("rituel-classe").remove(); }

  /* L'écran « Aujourd'hui » (le premier écran projeté) reçoit le journal du jour sous ses lignes. */
  function surScene(box, i, m){
    if(i !== 0 || !m || m.type !== "ecran") return;
    style(); const j = blocJournal(false); if(j) box.append(j);
    // La phrase du jour (Vincent, 16/12/2026) : la même que sous « Bonjour » sur les postes (portail/coin.js), projetée
    // pour toute la classe sous le déroulé du jour. Pas de bouton ; sans coin.js, rien.
    const c = typeof CoinEssai !== "undefined" && CoinEssai.phraseDu ? CoinEssai.phraseDu(new Date()) : null;
    if(c){ const f = txt("figure", "rituel-phrase"); f.append(txt("blockquote", null, "💬 " + c.texte), txt("figcaption", null, "— " + c.source)); box.append(f); }
  }

  /* Toutes les 5 s : le compte à rebours, et l'écran de fin qui s'ouvre seul. Une fois par cours (clé : classes +
     sonnerie), sur ce poste. */
  function tour(){
    const l = classes();
    ETAT.fin = l.length && enSeance() ? finDuCours(l, Date.now()) : null;
    if(l.length) litJournal(false);
    bande();
    if($("rituel-classe")) copieClasse();
    const f = ETAT.fin; if(!f) return;
    const t = Date.now(), cle = l.join("+") + "@" + f.fin;
    if(t >= f.fin - f.minutes * 60000 && t < f.fin && ETAT.vu !== cle){
      let deja = false; try { deja = sessionStorage.getItem("rituel:vu") === cle; sessionStorage.setItem("rituel:vu", cle); } catch(e){}
      ETAT.vu = cle;
      if(!deja && !ETAT.ouvert && (lignes().length || grilleDuCours())) ouvreFin();
    }
  }
  function dessine(){ bande(); }

  function demarre(){
    if(typeof document === "undefined" || !document.getElementById("bandeau")) return;
    style();
    document.addEventListener("keydown", e => {
      if(e.target.closest && e.target.closest("input,select,textarea")) return;
      if(e.key === "Escape"){ if($("rituel-classe")){ e.preventDefault(); fermeClasse(); } else if($("rituel-fin")){ e.preventDefault(); fermeFin(); } return; }
      if((e.key === "e" || e.key === "E") && classes().length){ e.preventDefault(); $("rituel-classe") ? fermeClasse() : ouvreClasse(); return; }
      // Par-dessus la projection, les touches de navigation ne font plus avancer le cours caché dessous.
      if(($("rituel-fin") || $("rituel-classe")) && ["ArrowRight","ArrowLeft","PageDown","PageUp"," "].includes(e.key)){
        e.preventDefault(); e.stopImmediatePropagation();
        if($("rituel-fin") && ETAT.phase === "journal" && grilleDuCours() && ["ArrowRight","PageDown"," "].includes(e.key)) ouvreFin("jeu");
      }
    }, true);
    const p = $("seq-suiv");
    if(p && !$("seq-classe")){ const x = txt("button", "btn vide", "👥"); x.type = "button"; x.id = "seq-classe"; x.title = "Où est la classe (E)"; x.addEventListener("click", ouvreClasse); p.before(x); }
    chargeGrilles(); tour(); setInterval(tour, 5000);
  }
  if(typeof document !== "undefined") (document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", demarre) : demarre());

  return { finDuCours, prochainCours, classeDuMoment, jourDuCours, grilleDe, activiteFin, bruxelles, HORAIRE, PERIODES, surScene, ouvreFin, ouvrePoints, ouvreClasse, tour, jdcPapier, pageJdc, entreesJournal, texteJournal, isoJdc, dateJdc, horaireDu, apercuJdc: (texte, classe) => { style(); return tableJdc(texte, classe); },
    activiteDuCours: () => finDuCoursActivite(), BASE,
    // La grille de mots croisés de la leçon (identifiant de grilles.json), ou null : « 🧩 Mots croisés ensemble ».
    grilleDuCoursId: () => grilleDe(typeof $ === "function" && $("cours") ? $("cours").value : "", ETAT.grilles || []) || null };
})();
if(typeof module !== "undefined") module.exports = Rituel;
