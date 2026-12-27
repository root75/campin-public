/* Pas à pas — le mode séquence, côté élève. Partagé par toutes les fiches.
   Quand le professeur pilote une séquence depuis le tableau de bord, la fiche ne montre que le
   moment en cours : un seul geste à la fois. Elle le demande au serveur toutes les 5 s
   (moment(cours) dans Code.gs) ; sans séquence lancée, ou au dernier moment (« fin »),
   la fiche redevient la fiche.
   Utilisation, dans la fiche : <script defer src=".../sequence-eleve.js"> dans la page, et en fin
   du script de la fiche  window.PAS_A_PAS = { cours: COURS, envoie };  (envoie = celle de la fiche).
   Chargé en différé, il démarre après la fiche et ne peut jamais l'empêcher de s'afficher.
   Champs facultatifs de PAS_A_PAS (Messagerie 01, 12/11/2026) :
   - plafond(p)    : la classe s'arrête après un bloc (blocs.js, ou la fiche) ;
   - classe        : une classe CSS de plus sur la zone #seq ;
   - contenus:true : lit sequences.json pour ce cours ; un écran ou un tri sans texte reçu du serveur montre
                     alors ses lignes, et la correction d'un vote ajoute l'explication de chaque situation ;
   - ecrans        : { "<titre du moment>": (zone, m, moi, outils) => true } — un écran propre au cours, dessiné à
                     la place de l'écran commun (rendre false pour garder l'écran commun) ;
                     outils = { el, envoie, redessine, support } (support = le moment de sequences.json, ou null) ;
   - habilleMot(e, texte, m) : retouche un mot partagé (nuage, tri) avant affichage — les icônes des applis de
                     Messagerie 01 (04/12/2026) ;
   - horsSequence(): appelé au premier appel au serveur sans moment en cours, puis à chaque sortie de séquence.
   envoie peut rendre une promesse : un envoi refusé s'affiche (« non confirmé ») au lieu d'un faux ✓. */
(function(){
  const RYTHME = 5000, REPOS = 60000, REPOS_APRES = 15 * 60000;
  let rythme = RYTHME, reposDepuis = 0;
  /* En direct par srv-campin (07/12/2026, Vincent : « Google semble limiter les appels »). Le 07/12, 24 postes qui
     demandaient moment() toutes les 5 s ont fait tomber le serveur Apps Script (30 exécutions simultanées par compte,
     366 refus). À l'école, srv-campin (serveur du labo) garde une connexion ouverte avec chaque poste et lui dit
     « relis » quand le tableau du professeur change quelque chose : le poste ne demande plus moment() qu'à ce
     moment-là (après 0 à 3 s au hasard, pour ne pas tous tomber ensemble), plus une fois toutes les 30 s par sécurité.
     srv-campin ne sait rien des élèves : il ne transporte qu'un signal vide ; tout le reste vient toujours de Google.
     Panne, maison, autre réseau : aucune connexion, la fiche reste sur Google toutes les 5 s, comme avant.
     essayer:false tant que la stratégie Chrome « réseau local » n'est pas posée sur les postes (sinon Chrome
     demanderait l'autorisation à chaque élève). Même réglage dans tableau.js (DIRECT). Service :
     campin-infra/ansible/serveurs/direct/. */
  const DIRECT = { essayer: true, adresse: "https://direct.louviaux.com:8443", calme: 30000, etale: 3000 };
  const direct = { branche: false };
  function ecouteDirect(relis){
    if(!DIRECT.essayer || typeof EventSource !== "function" || typeof fetch !== "function") return;
    const arret = typeof AbortController === "function" ? new AbortController() : null;
    if(arret) setTimeout(() => arret.abort(), 4000);
    fetch(DIRECT.adresse + "/etat", { cache: "no-store", signal: arret ? arret.signal : undefined })
      .then(r => r.json()).then(e => {
        if(!e || !e.actif) return;
        const flux = new EventSource(DIRECT.adresse + "/flux");
        // « bonjour » à chaque (re)connexion : une relecture, un signal a pu passer pendant la coupure.
        flux.addEventListener("bonjour", () => { const avant = direct.branche; direct.branche = true; if(avant === false) relis(); });
        // Le plateau de la classe ouvert sur ce poste relit aussi la classe (pas-a-pas/plateau.js, Plateau.relire).
        flux.addEventListener("signal", () => setTimeout(() => { relis(); if(typeof window !== "undefined" && window.Plateau && window.Plateau.relire) window.Plateau.relire(); if(typeof window !== "undefined" && window.Quiz && window.Quiz.relire) window.Quiz.relire(); }, Math.random() * DIRECT.etale));
        // Coupure : retour immédiat au rythme de Google ; EventSource se reconnecte seul (toutes les 5 s).
        flux.onerror = () => { direct.branche = false; };
      }).catch(() => {});
  }
  /* Un seul onglet porte le cours (Vincent, 03/12/2026 : « le cours automatique doit se limiter au premier onglet »).
     Cette fiche le dit aux autres onglets : une marque dans localStorage, rafraîchie toutes les 30 s, retirée quand
     l'onglet se ferme ou change de page. Le portail d'un nouvel onglet qui la voit ne rouvre pas le cours
     (portail/portail.js, même clé). */
  try {
    let moi = sessionStorage.getItem("campin-onglet");
    if(!moi){ moi = Date.now().toString(36) + Math.random().toString(36).slice(2, 8); sessionStorage.setItem("campin-onglet", moi); }
    const pose = () => { try { localStorage.setItem("campin-cours-ouvert", JSON.stringify({ onglet: moi, t: Date.now() })); } catch(e) {} };
    pose(); setInterval(pose, 30000);
    addEventListener("pagehide", () => { try { const m = JSON.parse(localStorage.getItem("campin-cours-ouvert") || "null"); if(m && m.onglet === moi) localStorage.removeItem("campin-cours-ouvert"); } catch(e) {} });
  } catch(e) { /* pas de mémoire : le portail rouvrira le cours, comme avant */ }
  const css = `
.en-sequence .page > :not(header):not(#seq):not(#seq-commun):not(.aide-fixe){display:none!important}
#seq.sq-partage .sq-regarde{display:none}
#seq-commun{background:var(--carte);border:1px solid var(--trait);border-radius:14px;padding:18px clamp(16px,4vw,32px);display:grid;gap:12px;margin-top:12px}
#seq-commun .sq-sur{font-size:.85rem;letter-spacing:.08em;text-transform:uppercase;color:var(--doux);font-weight:700;margin:0;text-align:center}
#seq-commun h3{margin:0;font-size:1.2rem}#seq-commun p{margin:0}
#seq-commun .sq-nuage,#seq-commun .sq-jetons{display:flex;flex-wrap:wrap;gap:8px;justify-content:center}
#seq-commun .sq-jetons{justify-content:flex-start}
#seq-commun .sq-mot{border:1px solid var(--trait);border-radius:999px;padding:4px 12px;font-weight:700;overflow-wrap:anywhere}
#seq-commun .sq-mot sup{font-weight:400;color:var(--doux);margin-left:3px}
#seq-commun .sq-colonnes{display:grid;grid-template-columns:repeat(auto-fit,minmax(11rem,1fr));gap:10px}
#seq-commun .sq-colonne{border:1px solid var(--trait);border-radius:10px;padding:10px;display:grid;gap:8px;align-content:start}
#seq-commun .sq-vote{display:grid;gap:6px;border-top:1px solid var(--trait);padding-top:10px}
#seq-commun .sq-vb{display:grid;grid-template-columns:minmax(6rem,14rem) 1fr auto;gap:8px;align-items:center}
#seq-commun .sq-vb.bonne{font-weight:700;color:var(--juste)}
#seq-commun .sq-jauge{height:14px;border-radius:7px;background:var(--trait);overflow:hidden}
#seq-commun .sq-jauge i{display:block;height:100%;background:var(--encre-bouton,#1f4e79)}
#seq-commun .sq-vb.bonne .sq-jauge i{background:var(--juste)}
#seq-commun .sq-programme{white-space:pre;overflow-x:auto;font-family:"SFMono-Regular",Consolas,"Liberation Mono",monospace;background:#111827;color:#e5e7eb;border-radius:10px;padding:10px;margin:0}
#seq-commun .sq-paires{display:grid;grid-template-columns:auto 1fr;gap:4px 12px;margin:0}#seq-commun .sq-paires dt{font-weight:700}#seq-commun .sq-paires dd{margin:0}
#seq-commun ul{margin:0;padding-left:1.2em;display:grid;gap:4px}
#seq{background:var(--carte);border:1px solid var(--trait);border-radius:14px;padding:28px clamp(16px,4vw,32px);display:grid;gap:18px;text-align:center}
#seq .sq-sur{font-size:.85rem;letter-spacing:.08em;text-transform:uppercase;color:var(--doux);font-weight:700;margin:0}
#seq .sq-grand{font-family:var(--display);font-weight:800;font-size:clamp(2rem,6vw,2.8rem);line-height:1.1;margin:0}
#seq .sq-oeil{font-size:3.5rem;line-height:1;margin:0}
#seq .sq-note{color:var(--doux);margin:0}
#seq .sq-champs{display:grid;gap:10px;max-width:24rem;width:100%;margin:0 auto}
#seq input{font:inherit;font-size:1.3rem;padding:10px 14px;border-radius:10px;border:2px solid var(--trait);background:var(--carte);color:var(--encre);text-align:center}
#seq .sq-btn{font:inherit;font-weight:700;padding:10px 20px;border-radius:10px;cursor:pointer;border:2px solid var(--encre-bouton);background:var(--encre-bouton);color:var(--carte);justify-self:center}
#seq .sq-btn.vide{background:transparent;color:var(--encre-bouton)}
#seq .sq-btn:disabled{opacity:.5;cursor:default}
#seq .sq-sit{display:grid;gap:10px;text-align:left;border-top:1px solid var(--trait);padding-top:14px}
#seq .sq-sit p{margin:0;font-weight:700}
#seq .sq-programme{white-space:pre;text-align:left;font-family:"SFMono-Regular",Consolas,"Liberation Mono",monospace;font-size:clamp(1rem,3vw,1.4rem);line-height:1.55;background:#111827;color:#e5e7eb;border:1px solid #475569;border-radius:10px;padding:14px;margin:0;max-width:100%;min-width:0;overflow-x:auto;tab-size:4}
#seq .sq-programme code{font:inherit;color:inherit;white-space:inherit}
#seq .sq-choix{display:flex;flex-wrap:wrap;gap:10px}
#seq .sq-choix button{flex:1;min-width:8rem}
#seq .sq-choix button.pris{background:var(--fromage-pale,#ffd990);border-color:var(--fromage,#b7791f);color:var(--encre,#172b42);box-shadow:0 0 0 3px var(--fromage,#b7791f);transform:scale(1.03)}#seq .sq-choix button.pris::before{content:"✓ "}#seq .sq-case:has(input:checked){background:#ffe9a8;outline:3px solid #b7791f;border-radius:10px;padding:6px 10px}
#seq .sq-res{font-weight:700;margin:0}
#seq .sq-res.juste{color:var(--juste)} #seq .sq-res.faux{color:var(--faux)}
#seq .sq-copie{display:grid;gap:8px;text-align:left;border-top:1px solid var(--trait);padding-top:14px;font-size:1.1rem}
#seq .sq-copie h3{margin:0;font-size:1.3rem}#seq .sq-copie p{margin:0}
#seq .sq-sous{font-weight:700;color:var(--doux)}#seq .sq-questions{margin:0;padding-left:1.2em;display:grid;gap:4px}
#seq .sq-situation{margin:0;font-size:1.15rem;white-space:pre-line;text-align:left}#seq .sq-texte label{text-align:left;font-weight:700;margin-bottom:-6px}#seq .sq-texte input{text-align:left}
#seq .sq-paires{display:grid;grid-template-columns:auto 1fr;gap:4px 12px;margin:0}#seq .sq-paires dt{font-weight:700}#seq .sq-paires dd{margin:0}
.sq-lien{position:fixed;left:12px;bottom:12px;z-index:61;display:grid;gap:2px;max-width:min(22rem,calc(100vw - 24px));padding:12px 18px;font-size:1.1rem;border:3px solid var(--fromage,#e3a922);border-radius:12px;background:var(--carte,#fff);color:var(--encre,#1f2a33);box-shadow:0 4px 14px rgba(0,0,0,.18);text-decoration:none;line-height:1.25}
.sq-lien small{font-size:.85rem;color:var(--doux,#5b6873)}.sq-lien b{overflow-wrap:anywhere}.sq-lien:hover b,.sq-lien:focus b{text-decoration:underline}
.sq-lien.grand{left:50%;right:auto;top:14px;bottom:auto;transform:translateX(-50%);width:max-content;max-width:min(36rem,calc(100vw - 24px));gap:6px;padding:16px 26px;border-width:4px;font-size:1.25rem;text-align:center;box-shadow:0 10px 36px rgba(0,0,0,.35)}
.sq-lien.grand small{font-size:1rem;font-weight:700;color:var(--encre,#1f2a33)}.sq-lien.grand i{font-style:normal;font-size:1rem;color:var(--doux,#5b6873)}
.sq-lien:not(.grand) i{display:none}
.sq-suite{position:fixed;inset:0;z-index:60;display:grid;place-items:center;padding:16px;background:rgba(31,42,51,.72)}
.sq-suite>div{display:grid;gap:12px;justify-items:center;text-align:center;max-width:32rem;padding:24px 28px;border:3px solid var(--fromage,#e3a922);border-radius:16px;background:var(--carte,#fff);color:var(--encre,#1f2a33);box-shadow:0 10px 30px rgba(0,0,0,.3)}
.sq-suite b{font-size:1.3rem}.sq-suite p{margin:0;color:var(--doux,#5b6873)}
.sq-suite a{font-weight:700;font-size:1.15rem;padding:10px 20px;border-radius:12px;background:var(--fromage,#e3a922);color:#1f2a33;text-decoration:none}.sq-suite a:hover,.sq-suite a:focus{text-decoration:underline}
#sq-journal{position:fixed;inset:0;z-index:90;display:grid;place-items:center;padding:16px;background:rgba(20,28,36,.55)}
#sq-journal .sq-j{box-sizing:border-box;width:min(46rem,100%);max-height:calc(100vh - 32px);overflow:auto;display:grid;gap:16px;padding:24px clamp(16px,4vw,36px);border:4px solid var(--fromage,#e3a922);border-radius:16px;background:var(--carte,#fff);color:var(--encre,#1f2a33);box-shadow:0 12px 40px rgba(0,0,0,.35);text-align:center}
button.sq-lire-jdc{background:#154c64;color:#fff;border:0;border-radius:9px;padding:10px 15px;font:700 1rem/1.35 system-ui,sans-serif;cursor:pointer;margin:4px 10px 4px 0}
#sq-relecture{box-sizing:border-box;width:min(60rem,94vw);max-height:90vh;padding:clamp(16px,3vw,30px);border:0;border-top:6px solid #08715d;border-radius:14px;color:#142942;background:white}
#sq-relecture::backdrop{background:rgba(20,28,36,.55)}
#sq-relecture [aria-live]{margin:20px 0;overflow-wrap:anywhere}
:is(#sq-journal,#sq-relecture) h2{margin:0;font-size:clamp(1.4rem,4vw,2rem)}
:is(#sq-journal,#sq-relecture) .sq-j-texte{margin:0;display:grid;gap:4px;text-align:left;font-size:clamp(1.15rem,3vw,1.5rem);line-height:1.45;font-weight:600;overflow-wrap:anywhere}
:is(#sq-journal,#sq-relecture) .sq-j-seg{white-space:nowrap}
:is(#sq-journal,#sq-relecture) .sq-j-texte strong{font-weight:800;background:var(--fromage,#e3a922);color:#1f2a33;padding:0 6px;border-radius:6px}
:is(#sq-journal,#sq-relecture) .sq-j:has(.jdc-papier){width:min(64rem,100%)}
:is(#sq-journal,#sq-relecture) .jdc-papier{display:grid;gap:12px;text-align:left;font-size:clamp(1rem,2.4vw,1.35rem);line-height:1.4}
:is(#sq-journal,#sq-relecture) .jdc-jour{width:100%;border-collapse:collapse;table-layout:fixed;background:#fff;color:#1f2a33}
:is(#sq-journal,#sq-relecture) .jdc-jour th,:is(#sq-journal,#sq-relecture) .jdc-jour td{border:1.5px solid #6b7680;padding:.3em .5em;vertical-align:top;text-align:left;overflow-wrap:anywhere}
:is(#sq-journal,#sq-relecture) .jdc-jour th{background:#c9ced3}:is(#sq-journal,#sq-relecture) .jdc-jour th:first-child,:is(#sq-journal,#sq-relecture) .jdc-jour td:first-child{width:22%}:is(#sq-journal,#sq-relecture) .jdc-date{background:#1f2a33;color:#fff;font-weight:800}:is(#sq-journal,#sq-relecture) .jdc-page{display:inline-block;margin-left:.5em;padding:0 .45em;border-radius:6px;background:#fff;color:#1f2a33;font-size:.85em;white-space:nowrap}
:is(#sq-journal,#sq-relecture) td.jdc-matiere{background:#e4e7ea;font-weight:700}:is(#sq-journal,#sq-relecture) .jdc-h{margin-right:.35em;font-size:.8em;color:#1f2a33}:is(#sq-journal,#sq-relecture) .jdc-cours{color:var(--c,#1f2a33);font-weight:700}
:is(#sq-journal,#sq-relecture) .jdc-jour.jdc-3e{table-layout:auto}:is(#sq-journal,#sq-relecture) .jdc-3e td:first-child{width:1%;white-space:nowrap;padding:.3em .8em;text-align:center;background:#6b7680;color:#fff;font-weight:700}
:is(#sq-journal,#sq-relecture) .jdc-case strong{font-weight:800;background:var(--fromage,#e3a922);color:#1f2a33;padding:0 6px;border-radius:6px}
:is(#sq-journal,#sq-relecture) td.jdc-case{font-weight:400}:is(#sq-journal,#sq-relecture) .jdc-sujet{font-weight:800}
#sq-resultats{position:fixed;inset:0;z-index:91;display:grid;place-items:center;padding:16px;background:rgba(20,28,36,.55)}
#sq-resultats .sq-r{box-sizing:border-box;width:min(52rem,100%);max-height:calc(100vh - 32px);overflow:auto;display:grid;gap:14px;padding:24px clamp(16px,4vw,36px);border:4px solid var(--fromage,#e3a922);border-radius:16px;background:var(--carte,#fff);color:var(--encre,#1f2a33);box-shadow:0 12px 40px rgba(0,0,0,.35)}
#sq-resultats h2{margin:0;text-align:center;font-size:clamp(1.4rem,4vw,2rem)}
#sq-resultats table{width:100%;border-collapse:collapse;background:#fff;color:#1f2a33;font-size:clamp(1rem,2.4vw,1.3rem);line-height:1.4}
#sq-resultats th,#sq-resultats td{border:1.5px solid #6b7680;padding:.4em .6em;text-align:left;vertical-align:top;overflow-wrap:anywhere}
#sq-resultats th{background:#c9ced3}#sq-resultats th.sq-r-titre{background:#1f2a33;color:#fff}
#sq-resultats .sq-r-page{display:inline-block;margin-left:.5em;padding:0 .45em;border-radius:6px;background:#fff;color:#1f2a33;font-size:.85em;white-space:nowrap}
#sq-resultats .sq-r-res{font-weight:800;font-size:1.2em;white-space:nowrap}
#sq-resultats .sq-r-couleur{display:inline-block;padding:.05em .7em;border-radius:8px;color:#fff;text-shadow:0 1px 1px rgba(0,0,0,.45)}
#sq-resultats .sq-r-note{margin:0;text-align:center;color:var(--doux,#5b6873)}
#sq-resultats button{justify-self:center;font:inherit;font-weight:700;font-size:1.1rem;padding:10px 20px;border-radius:12px;cursor:pointer;border:2px solid var(--encre-bouton,#1f4e79);background:var(--encre-bouton,#1f4e79);color:var(--carte,#fff)}
#sq-resultats button:disabled{opacity:.6;cursor:default}
#sq-resultats th{font-size:.8em}#sq-resultats td.sq-r-date{white-space:nowrap}#sq-resultats td.sq-r-date,#sq-resultats td.sq-r-motif{color:#1a3fa0;font-weight:700;text-align:center;vertical-align:middle}#sq-resultats td.sq-r-prof{color:#5b6873;font-style:italic;font-size:.8em;text-align:center;vertical-align:middle}#sq-resultats .sq-r-res{margin-top:.2em;color:#1f2a33}#sq-resultats tr.sq-r-com td{font-size:.85em;color:#1f2a33;background:#f4f6f8}
#sq-journal .sq-j-note{margin:0;color:var(--doux,#5b6873)}
#sq-journal .sq-j-choix{display:flex;flex-wrap:wrap;gap:10px;justify-content:center}
#sq-journal button,#sq-journal a{font:inherit;font-weight:700;font-size:1.1rem;padding:10px 20px;border-radius:12px;cursor:pointer;border:2px solid var(--encre-bouton,#1f4e79);background:var(--encre-bouton,#1f4e79);color:var(--carte,#fff);text-decoration:none}
#sq-journal .vide{background:var(--carte,#fff);color:var(--encre-bouton,#1f4e79)}
#sq-journal button:disabled{opacity:.55;cursor:default}
#sq-mc{position:fixed;inset:0;z-index:89;overflow:auto;padding:12px clamp(8px,2vw,24px) 24px;background:var(--fond,#f6f3ea);color:var(--encre,#1f2a33)}
#sq-mc .sq-mc-tete{display:flex;flex-wrap:wrap;gap:6px 18px;align-items:baseline;justify-content:space-between;margin:0 0 10px}
#sq-mc h2{margin:0;font-size:clamp(1.3rem,3vw,1.8rem)}
#sq-mc .sq-mc-note{margin:0;color:var(--doux,#5b6873);font-weight:600}`;

  const el = (tag, cls, t) => { const n = document.createElement(tag); if(cls) n.className = cls; if(t != null) n.textContent = t; return n; };

  let deja = false;
  function suivre(o){
    if(deja) return;   // la fiche peut l'appeler elle-même, et ce fichier aussi en se chargeant
    if(typeof google === "undefined" || !google.script || !google.script.run) return;
    deja = true;
    // Le cours a été montré aujourd'hui sur ce poste : le portail ne le rouvrira plus seul (portail/portail.js, même clé).
    try { localStorage.setItem("campin-cours-auto:" + o.cours + ":" + new Date().toDateString(), sessionStorage.getItem("campin-onglet") || "?"); } catch(e) {}
    const style = el("style"); style.textContent = css; document.head.append(style);
    const zone = el("section"); zone.id = "seq"; if(o.classe) zone.classList.add(o.classe); zone.hidden = true; zone.setAttribute("aria-live", "polite");
    const page = document.querySelector(".page"), tete = page.querySelector("header");
    tete ? tete.after(zone) : page.prepend(zone);
    // La mise en commun partagée par le professeur (« Aussi sur les postes ») : une boîte à part, sous le moment,
    // pour ne jamais toucher à ce que l'élève est en train de taper.
    const boite = el("section"); boite.id = "seq-commun"; boite.hidden = true; boite.setAttribute("aria-live", "polite");
    zone.after(boite);
    let sigCommun = "";

    let cle = "", courant = null, hors = null, contenus = null;
    const mes = {};   // ce que l'élève a envoyé, par moment de cette séquence
    const envoie = evt => Promise.resolve(o.envoie(evt));
    const support = m => (contenus && contenus.moments || []).find(x => x.titre === m.titre) || null;
    const redessine = () => dessine(courant);
    // Le « visuel » d'un moment (window.Visuels, chargé par la page) : remplace ses lignes et sa correction, qui en
    // sont la version texte. null si le cours n'en déclare pas ou si le script n'est pas chargé.
    const visuel = (m, s) => { const v = m.visuel || (s && s.visuel); return v && window.Visuels && Visuels[v] ? Visuels[v]({ corrige: m.phase === "corrige" }) : null; };
    if(o.contenus) fetch("https://root75.github.io/campin-public/pas-a-pas/sequences.json?v=sms-20261117")
      .then(r => { if(!r.ok) throw Error(); return r.json(); })
      .then(d => { contenus = d[o.cours] || null; cle = ""; }).catch(() => {});   // cle vide : redessiner au prochain appel

    /* « Ouvrir un lien » du tableau (Vincent, 03/12/2026) : comme le bouton de Veyon, le professeur ouvre une adresse
       sur les postes de la classe ; elle arrive ici avec moment() (m.lien : id, url, domaine). Avec l'extension, le
       site s'ouvre une seule fois à côté du cours (le poste s'en souvient : un rechargement ne le rouvre pas) ; sous
       cadenas, le serveur a ajouté son domaine aux sites permis, et l'extension relit ses sites avant d'ouvrir.
       Tant que le lien court, une petite carte en bas à gauche le rouvre d'un clic (aussi sans extension, où un
       onglet ne s'ouvre jamais sans clic). Lien fermé ou heure passée : la carte disparaît.
       Rangée, elle reste bien lisible (11/12/2026, Vincent : « il faut vraiment qu'il reste visible ») ; le lien court
       jusqu'à la fin du créneau de la classe (serveur), et le portail montre la même carte (portail/portail.js). */
    const ouverts = new Set();
    let carteLien = null, lienAffiche = "";
    const extension = (action, url) => new Promise(ok => {
      if(!document.documentElement.dataset.campinExtension) return ok({ ok: false });
      const id = "lien-" + Date.now() + "-" + Math.random().toString(36).slice(2);
      const fin = setTimeout(() => { removeEventListener("message", ecoute); ok({ ok: false }); }, 3000);
      function ecoute(ev){
        if(ev.source !== window || !ev.data || ev.data.campin !== "reponse" || ev.data.id !== id) return;
        clearTimeout(fin); removeEventListener("message", ecoute); ok(ev.data);
      }
      addEventListener("message", ecoute);
      postMessage({ campin: "demande", id, action, url }, "*");
    });
    function lien(l){
      if(!l || typeof l.url !== "string" || !/^https:\/\//.test(l.url) || !l.id){
        if(carteLien){ carteLien.remove(); carteLien = null; lienAffiche = ""; }
        return;
      }
      const id = String(l.id);
      if(lienAffiche !== id){
        lienAffiche = id;
        if(carteLien) carteLien.remove();
        /* La carte est le lien lui-même. Elle arrive en grand, en haut au milieu (Vincent, 03/12/2026 : « il faudrait
           vraiment que les élèves le voient ») ; un clic, ou le site ouvert à côté par l'extension, la range en petit
           en bas à gauche, hors de la zone de travail, pour le rouvrir. */
        let range = false;
        try { range = localStorage.getItem("campin-lien-clic:" + id) === "1"; } catch(e) {}
        const carte = carteLien = el("a", "sq-lien" + (range ? "" : " grand")); carte.href = l.url; carte.target = "_blank"; carte.rel = "noopener";
        carte.setAttribute("role", "status");
        const ranger = () => { carte.classList.remove("grand"); try { localStorage.setItem("campin-lien-clic:" + id, "1"); } catch(e) {} };
        carte.addEventListener("click", ev => {
          ranger();
          if(!document.documentElement.dataset.campinExtension) return;   // sans extension, le lien fait son travail
          ev.preventDefault(); extension("ouvrir-a-cote", l.url);
        });
        carte.append(el("small", null, "Ton professeur t'ouvre ce site"), el("b", null, "🔗 " + (l.domaine || "Le site") + " ↗"), el("i", null, "Clique ici pour l'ouvrir."));
        carte.ranger = ranger;
        document.body.append(carte);
      }
      if(ouverts.has(id)) return;
      ouverts.add(id);
      let vu = true;
      try { vu = localStorage.getItem("campin-lien:" + id) === "1"; localStorage.setItem("campin-lien:" + id, "1"); } catch(e) { /* pas de mémoire : la carte suffit */ }
      if(vu || !document.documentElement.dataset.campinExtension) return;
      /* L'extension relit ses sites (le cadenas) avant d'ouvrir. Elle ne le fait qu'une fois par 15 s : si elle venait
         de relire, la première demande est ignorée et le site s'ouvrait bloqué jusqu'à sa relecture suivante, deux
         minutes plus tard (vu le 03/12/2026). Une deuxième demande à 16 s la rattrape ; la page « Ce site n'est pas dans
         le cours » se rend seule dès que le site est permis. */
      const carte = carteLien;
      extension("bonjour").then(() => setTimeout(() => extension("ouvrir-a-cote", l.url).then(r => {
        if(r && r.ok && carte && carte.ranger) setTimeout(carte.ranger, 8000);
      }), 2500));
      setTimeout(() => extension("bonjour"), 16000);
    }

    /* « ▶ Passer à… » du tableau (Vincent, 03/12/2026 : « tous les élèves ont la dernière leçon en cours en même temps ;
       les autres, ils le refont après chez eux ou pendant les temps libres ») : le professeur a ouvert une autre leçon
       pendant l'heure, la séance de celle-ci est fermée. La fiche se couvre et mène à la nouvelle leçon. Un clic reste
       nécessaire : le cadre Apps Script ne laisse changer la page qu'après un geste de l'élève. Ce qu'il a fait ici est
       gardé. Le voile tombe seul quand la nouvelle leçon n'est plus en cours (3 h sans activité, ou terminée). */
    let carteSuite = null, suiteAffichee = "";
    function suite(x){
      const bon = x && typeof x.url === "string" && /^https:\/\//.test(x.url) && x.titre;
      if(!bon){ if(carteSuite){ carteSuite.remove(); carteSuite = null; suiteAffichee = ""; } return; }
      if(suiteAffichee === x.url) return;
      suiteAffichee = x.url;
      if(carteSuite) carteSuite.remove();
      carteSuite = el("div", "sq-suite"); carteSuite.setAttribute("role", "alertdialog"); carteSuite.setAttribute("aria-modal", "true");
      const boite = el("div"), a = el("a", null, "Aller à " + x.titre + " ▸"); a.href = x.url; a.target = "_top";
      boite.append(el("b", null, "Ton professeur passe à " + x.titre + "."),
        el("p", null, "Ce que tu as fait ici est gardé : tu pourras finir cette leçon chez toi ou pendant un temps libre."), a);
      carteSuite.append(boite); document.body.append(carteSuite);
      setTimeout(() => { try { a.focus(); } catch(e) {} }, 0);
    }
    /* « 📓 Journal de classe » du tableau (Vincent, 03/12/2026, 20 h) : le journal du jour en grand sur le poste, par-dessus
       la fiche, pour que chacun le recopie dans son journal papier. L'élève en sort lui-même par « J'ai noté », possible
       après une minute (le temps d'écrire), puis choisit les mots croisés de la leçon ou reprend son travail : le
       professeur n'a rien à débloquer. Une fois par envoi (m.journal.id) : une fiche rechargée ne le remontre pas. */
    let journalAffiche = "";
    // Une ligne par retour à la ligne, **Évaluation** en gras (Vincent, 04/12/2026) ; jamais lu comme du HTML.
    function lignesJournal(texte){
      const z = el("div", "sq-j-texte");
      String(texte || "").split(/\r?\n/).forEach(l => {
        const d = el("div");
        l.split(/( - )/).forEach(seg => {
          if(seg === " - "){ d.append(document.createTextNode(" – ")); return; }
          const s = el("span", seg.length <= 40 ? "sq-j-seg" : null);
          seg.split(/(\*\*[^*]+\*\*)/).forEach(m => { if(!m) return; const g = /^\*\*([^*]+)\*\*$/.exec(m); s.append(g ? el("strong", null, g[1]) : document.createTextNode(m)); });
          if(s.childNodes.length) d.append(s);
        });
        if(!d.childNodes.length) d.append(document.createTextNode("\u00a0"));
        z.append(d);
      });
      return z;
    }
    /* Copie de rituel.js ▸ jdcPapier (les deux fichiers sont chargés séparément : garder les deux pareils).
       Le journal comme le JDC papier des élèves (Vincent, 07/12/2026, photos des journaux de 1re et de 2e) : un bloc par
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

    /* Copie de rituel.js ▸ pageJdc (garder les deux pareils).
       La page du JDC papier à côté de la date (Vincent, 10/12/2026 : « si on peut afficher avec, c'est mieux ») : l'élève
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
    const COULEURS_JDC = { "Log. & Prog.":"#1f5fa8", "Info & Labo":"#2e7d4f", "Form. Num.":"#7b3fa0", "Act. Info":"#b2532a" };
    function enrichiJdc(texte){
      const f = document.createDocumentFragment();
      String(texte || "").split(/(\*\*[^*]+\*\*|\u0001[^\u0002]*\u0002|\n)/).forEach(m => { if(!m) return; if(m === "\n"){ f.append(el("br")); return; } if(m[0] === "\u0001"){ f.append(el("b", "jdc-sujet", m.slice(1, -1))); return; } const g = /^\*\*([^*]+)\*\*$/.exec(m); f.append(g ? el("strong", null, g[1]) : document.createTextNode(m)); });
      return f;
    }
    // 1re et 2e : « J'étudie » / « Je prépare – Je réalise » ; 3e (Log. & Prog., Info & Labo) : lignes numérotées par heure.
    function tableJdc(texte){
      const jours = jdcPapier(texte); if(!jours.length) return null;
      const troisieme = jours.some(j => j.lignes.some(x => /^(Log\. & Prog\.|Info & Labo)$/.test(x.cours)));
      const z = el("div", "jdc-papier");
      jours.forEach(j => {
        const t = el("table", "jdc-jour" + (troisieme ? " jdc-3e" : "")), tete = el("tr");
        const th = el("th", "jdc-date", j.date || "Prochain cours"); const pp = pageJdc(j.date, troisieme); if(pp) th.append(el("span", "jdc-page", pp));
        if(troisieme){ th.colSpan = 2; tete.append(th); } else tete.append(th, el("th", null, "J'étudie 📖"), el("th", null, "Je prépare – Je réalise 📌"));
        t.append(tete);
        j.lignes.forEach(x => {
          const tr = el("tr"), c = el("span", "jdc-cours", x.cours + (troisieme && x.cours ? " : " : "")); if(COULEURS_JDC[x.cours]) c.style.setProperty("--c", COULEURS_JDC[x.cours]);
          if(troisieme){
            const a = el("td", "jdc-case"); if(x.cours) a.append(c); a.append(enrichiJdc([x.etudie, x.prepare].filter(Boolean).join("\n")));
            tr.append(el("td", "jdc-num", (x.heure || "").replace(/H/gi, "").replace(/\s*[-–à]\s*/g, "-")), a);
          } else {
            const m = el("td", "jdc-matiere"); if(x.heure) m.append(el("span", "jdc-h", x.heure)); m.append(c);
            const a = el("td", "jdc-case"), b = el("td", "jdc-case"); a.append(enrichiJdc(x.etudie)); b.append(enrichiJdc(x.prepare));
            tr.append(m, a, b);
          }
          t.append(tr);
        });
        z.append(t);
      });
      return z;
    }
    /* « Mes résultats » (Vincent, 14/12/2026 : « on commence par prendre son journal de classe, noter les points du
       bilan ») : le résultat d'une évaluation corrigée et son commentaire, sur le poste de l'élève et seulement le sien
       (rien ne se projette), à recopier à la page des points de son JDC papier. Le serveur joint ses lignes à la réponse
       de moment() (onglet « Résultats » de la feuille, rempli après la relecture du professeur). Montré une fois par
       contenu (r.id) : « J'ai noté » le range ; une ligne changée le remontre. Rien du texte n'est lu comme du HTML. */
    let resultatsAffiches = "";
    const COULEURS_RESULTAT = { bleu:"#1f5fa8", vert:"#2e9e5b", jaune:"#e3a922", orange:"#d9691e" };
    const ATTENTE_RESULTATS = 20;
    // « J'ai noté ✓ » vaut pour CE clic du professeur (signal) : un nouveau « 🧮 Noter les points » remontre les points
    // (Vincent, 15/12/2026 : « si l'élève clique sur noté il ne peut pas revoir les points »).
    function mesResultats(r, signal){
      const vu = r && r.id ? r.id + "|" + signal : "";
      if(!r || !r.id || !Array.isArray(r.lignes) || !r.lignes.length || resultatsAffiches === vu) return;
      try { if(localStorage.getItem("campin-resultats:" + r.id) === String(signal)) return; } catch(e) {}
      resultatsAffiches = vu;
      const ancien = document.getElementById("sq-resultats"); if(ancien) ancien.remove();
      const fond = el("div"); fond.id = "sq-resultats"; fond.setAttribute("role", "dialog"); fond.setAttribute("aria-modal", "true"); fond.setAttribute("aria-label", "Mes résultats");
      const boite = el("div", "sq-r"), t = el("table"), page = (r.lignes.find(x => x.page) || {}).page;
      // La vue de l'élève ressemble à la ligne modèle du tableau (Vincent, 16/12/2026) : la page « Communication(s) » de son
      // JDC, une ligne par évaluation, déjà remplie comme il doit l'écrire. Date du jour ; Motif : « NUMÉRIQUE » (Form. Num.)
      // ou « INFO », le titre de l'évaluation, sa cote en dessous. Le commentaire se lit, il ne se recopie pas.
      const jour = (d => ("0" + d.getDate()).slice(-2) + "/" + ("0" + (d.getMonth() + 1)).slice(-2))(new Date());
      const noms = el("tr"); ["Date", "Motif", "Nom et paraphe", "Signature du responsable de l’élève"].forEach(x => noms.append(el("th", null, x))); t.append(noms);
      r.lignes.forEach(x => {
        const tr = el("tr"), motif = el("td", "sq-r-motif"), res = el("div", "sq-r-res"), mc = /^(bleu|vert|jaune|orange)\b\s*(.*)$/i.exec(String(x.resultat || "").trim());
        if(mc){ const p = el("span", "sq-r-couleur", mc[1]); p.style.background = COULEURS_RESULTAT[mc[1].toLowerCase()]; res.append(p); if(mc[2]) res.append(document.createTextNode(" " + mc[2])); } else res.textContent = x.resultat || "";
        motif.append(el("b", null, (/^form/i.test(x.cours || "") ? "NUMÉRIQUE" : "INFO") + " : "), document.createTextNode(x.evaluation || ""), res);
        tr.append(el("td", "sq-r-date", jour), motif, el("td", "sq-r-prof", "M. Louviaux paraphe"), el("td", "sq-r-prof", "à faire signer")); t.append(tr);
        if(x.commentaire){ const tc = el("tr", "sq-r-com"), td = el("td"); td.colSpan = 4; td.append(el("b", null, "Commentaire du professeur (à lire, pas à recopier) : "), document.createTextNode(x.commentaire)); tc.append(td); t.append(tc); }
      });
      const ok = el("button", null, ""); ok.type = "button"; ok.disabled = true;
      let reste = ATTENTE_RESULTATS;
      const compte = () => { ok.textContent = reste > 0 ? "J'ai noté ✓ (dans " + reste + " s)" : "J'ai noté ✓"; ok.disabled = reste > 0; };
      compte();
      const minuterie = setInterval(() => { reste -= 1; compte(); if(reste <= 0) clearInterval(minuterie); }, 1000);
      ok.addEventListener("click", () => { try { localStorage.setItem("campin-resultats:" + r.id, String(signal)); } catch(e) {} clearInterval(minuterie); fond.remove(); });
      boite.append(el("h2", null, "🧮 Mes résultats"), t,
        el("p", "sq-r-note", "Recopie chaque ligne dans ton journal de classe, à la page « Communication(s) »" + (page ? ", p. " + page : "") + ", comme au tableau."), ok);
      fond.append(boite); document.body.append(fond);
    }
    // Relire le dernier envoi du jour sans toucher au décompte ni à la confirmation automatique.
    let relecture = null;
    function fermerRelecture(){
      if(relecture) relecture.close();
      relecture = null;
    }
    function ajouterJournalAuMenu(){
      if(!document.body || !document.body.hasAttribute || !document.body.hasAttribute("data-jdc-eleve")) return;
      const menu = document.querySelector('.campin-menu-liens') || document.querySelector('nav[aria-label="Outils du cours"]');
      if(!menu) return;
      const bouton = el("button", "sq-lire-jdc", "Journal de classe");
      bouton.type = "button";
      bouton.setAttribute("aria-haspopup", "dialog");
      bouton.addEventListener("click", () => {
        if(relecture || document.getElementById("sq-journal")) return;
        const volet = bouton.closest("details");
        if(volet){ volet.open = false; volet.querySelector("summary")?.focus(); }
        const dialogue = el("dialog");
        relecture = dialogue;
        dialogue.id = "sq-relecture";
        dialogue.setAttribute("aria-labelledby", "sq-titre-jdc");
        const titre = el("h2", null, "Mon journal de classe");
        titre.id = "sq-titre-jdc";
        const contenu = el("div", null, "Chargement du journal…");
        contenu.setAttribute("aria-live","polite");
        const retour = el("button","sq-lire-jdc","Retour au cours");
        retour.type = "button";
        retour.onclick = fermerRelecture;
        dialogue.addEventListener("close", () => {
          if(relecture === dialogue) relecture = null;
          dialogue.remove();
        }, {once:true});
        dialogue.append(titre, contenu, retour);
        document.body.append(dialogue);
        dialogue.showModal();
        const echec = () => {
          if(relecture === dialogue) contenu.textContent = "Journal indisponible. Ferme cette fenêtre et réessaie.";
        };
        try {
          google.script.run.withSuccessHandler(j => {
            if(relecture !== dialogue) return;
            if(!j || !j.texte) contenu.textContent = "Aucun journal envoyé à ta classe aujourd’hui.";
            else contenu.replaceChildren(tableJdc(j.texte) || lignesJournal(j.texte));
          }).withFailureHandler(echec).relireJournalDuJour(o.cours);
        } catch(e) { echec(); }
      });
      menu.prepend(bouton);
    }
    ajouterJournalAuMenu();
    const ATTENTE_JOURNAL = 60;
    function sansJournal(j){
      fermerRelecture();
      const f = document.getElementById("sq-journal"); if(f) f.remove();
      if(j && j.id){ journalAffiche = j.id; try { localStorage.setItem("campin-journal:" + j.id, "1"); } catch(e) {} }
    }
    function journal(j){
      if(!j || !j.id || !j.texte || journalAffiche === j.id) return;
      try { if(localStorage.getItem("campin-journal:" + j.id) === "1") return; } catch(e) {}
      fermerRelecture();
      journalAffiche = j.id;
      const vu = () => { try { localStorage.setItem("campin-journal:" + j.id, "1"); } catch(e) {} };
      const fond = el("div"); fond.id = "sq-journal"; fond.setAttribute("role", "dialog"); fond.setAttribute("aria-modal", "true"); fond.setAttribute("aria-label", "Journal de classe");
      const boite = el("div", "sq-j"), choix = el("div", "sq-j-choix");
      const ok = el("button", null, ""); ok.type = "button"; ok.disabled = true;
      // Une fiche rechargée ne refait pas attendre la minute entière (Vincent, 13/12/2026 : des élèves rechargeaient et
      // attendaient « chaque fois 1 minute ») : l'attente compte depuis le premier affichage de CE journal sur ce poste.
      let depuis = Date.now();
      try { depuis = Number(localStorage.getItem("campin-journal-vu:" + j.id)) || depuis; localStorage.setItem("campin-journal-vu:" + j.id, String(depuis)); } catch(e) {}
      let reste = Math.max(0, ATTENTE_JOURNAL - Math.floor((Date.now() - depuis) / 1000));
      const compte = () => { ok.textContent = reste > 0 ? "J'ai noté ✓ (dans " + reste + " s)" : "J'ai noté ✓"; ok.disabled = reste > 0; };
      compte();
      const minuterie = setInterval(() => { reste -= 1; compte(); if(reste <= 0) clearInterval(minuterie); }, 1000);
      ok.addEventListener("click", () => {
        vu();
        const note = el("p", "sq-j-note", j.jeu ? "Bravo. Et maintenant ?" : "Bravo. Tu reprends ton travail jusqu'à la sonnerie.");
        const reprendre = el("button", j.jeu ? "vide" : null, "Reprendre mon travail"); reprendre.type = "button";
        reprendre.addEventListener("click", () => fond.remove());
        const boutons = [];
        if(j.jeu){ const a = el("a", null, "🧩 Les mots croisés"); a.href = j.jeu; a.target = "_top"; boutons.push(a); }
        boutons.push(reprendre);
        choix.replaceChildren(...boutons);
        ok.remove(); boite.querySelector(".sq-j-note").replaceWith(note);
        boutons[0].focus();
      });
      choix.append(ok);
      boite.append(el("h2", null, "📓 Mon journal de classe"), tableJdc(j.texte) || lignesJournal(j.texte),
        el("p", "sq-j-note", "Recopie-le dans ton journal papier."), choix);
      fond.append(boite);
      document.body.append(fond);
    }

    /* « 🧩 Mots croisés ensemble » du tableau (Vincent, 07/12/2026 : « qu'ils soient tous actifs ») : la grille de la
       leçon par-dessus la fiche, chacun la remplit sur son poste. Chaque mot complet et juste part au serveur
       (motsTrouves), par paquets : le premier tout de suite, puis au plus un envoi toutes les 30 s. Le tableau montre la
       grille de la classe qui se remplit et « Prénom a trouvé MOT ». Le professeur referme : la grille disparaît. */
    const MC_PAQUET = 30000, JEU = "https://root75.github.io/campin-public/mots-croises/";
    let mcPartie = null, mcOutils = null;
    function mcCharge(){
      if(mcOutils) return mcOutils;
      const script = src => new Promise((oui, non) => { const x = document.createElement("script"); x.src = src; x.onload = oui; x.onerror = non; document.head.append(x); });
      const css = document.createElement("link"); css.rel = "stylesheet"; css.href = JEU + "jeu.css"; document.head.append(css);
      mcOutils = Promise.all([fetch(JEU + "grilles.json").then(r => r.ok ? r.json() : Promise.reject()),
        script(JEU + "grille.js").then(() => script(JEU + "jeu.js?v=ensemble-20261207"))]).then(([d]) => d.grilles || {});
      mcOutils.catch(() => { mcOutils = null; });
      return mcOutils;
    }
    function mcEnvoie(p, fin){
      if(!p.file.size || p.enVol) return;
      const t = Date.now() - p.dernier;
      if(!fin && t < MC_PAQUET){ if(!p.minuterie) p.minuterie = setTimeout(() => { p.minuterie = 0; mcEnvoie(p); }, MC_PAQUET - t); return; }
      const lot = [...p.file]; p.file.clear(); p.enVol = true; p.dernier = Date.now();
      google.script.run.withSuccessHandler(r => {
        p.enVol = false;
        if(r && typeof r.n === "number"){ p.n = r.n; p.note.textContent = r.n + " mot" + (r.n > 1 ? "s" : "") + " au tableau. Continue !"; }
        if(p.file.size) mcEnvoie(p);
      }).withFailureHandler(() => { p.enVol = false; lot.forEach(x => p.file.add(x)); if(mcPartie === p) mcEnvoie(p); }).motsTrouves(o.cours, p.id, lot);
    }
    function motsCroises(mc){
      if(mcPartie && (!mc || mc.id !== mcPartie.id)){
        const p = mcPartie; mcPartie = null; clearTimeout(p.minuterie); p.fond.remove();
      }
      if(!mc || !mc.id || !/^[\w-]+$/.test(mc.grille || "") || mcPartie) return;
      const fond = el("div"); fond.id = "sq-mc"; fond.setAttribute("role", "dialog"); fond.setAttribute("aria-label", "Mots croisés de la classe");
      const tete = el("div", "sq-mc-tete"), note = el("p", "sq-mc-note", "Chaque mot trouvé s'affiche au tableau, avec ton prénom."), boite = el("div");
      tete.append(el("h2", null, "🧩 Les mots croisés, ensemble"), note);
      boite.textContent = "La grille arrive…";
      fond.append(tete, boite); document.body.append(fond);
      const p = mcPartie = { id: mc.id, fond, note, file: new Set(), dernier: 0, minuterie: 0, enVol: false, n: 0 };
      mcCharge().then(g => {
        if(mcPartie !== p) return;
        if(!Object.prototype.hasOwnProperty.call(g, mc.grille)) throw new Error("grille absente");
        MotsCroises.monte(boite, mc.grille, g[mc.grille], { memoire: "mots-croises-ensemble:" + mc.id,
          trouve: mot => { if(mcPartie !== p) return; p.file.add(mot); mcEnvoie(p); } });
      }).catch(() => { boite.textContent = "La grille ne se charge pas sur ce poste : recharge la page (F5)."; });
    }

    /* Le plateau de la classe (Vincent, 13/12/2026) : l'étape de fin l'ouvre une séance sur deux, à la place des mots
       croisés. Chacun son personnage, ses défis du jour (un essai par défi, corrigé par le serveur), et le plateau de
       toute la classe. Le dessin et le jeu sont dans pas-a-pas/plateau.js, chargé au premier besoin. */
    let plOutil = null, plVoulu = null;
    function plateauClasse(pl){
      plVoulu = pl && pl.id ? pl : null;
      if(window.Plateau) return Plateau.eleve({ pl: plVoulu, cours: o.cours, directClan: () => direct.branche ? DIRECT.adresse : "" });
      if(!plVoulu || plOutil) return;
      plOutil = new Promise((oui, non) => { const x = document.createElement("script"); x.src = "https://root75.github.io/campin-public/pas-a-pas/plateau.js?v=escales-20261226-clans-20261227"; x.onload = oui; x.onerror = non; document.head.append(x); });
      plOutil.then(() => Plateau.eleve({ pl: plVoulu, cours: o.cours, directClan: () => direct.branche ? DIRECT.adresse : "" }), () => { plOutil = null; });
    }

    /* Le quiz de la classe (Vincent, 14/12/2026 : « c'est mieux quand c'est nous ») : la question au tableau, chacun répond
       ici. pas-a-pas/quiz.js n'est chargé qu'au premier quiz. */
    let qzOutil = null, qzVoulu = null;
    function quizClasse(qz){
      qzVoulu = qz && qz.id ? qz : null;
      if(window.Quiz) return Quiz.eleve({ qz: qzVoulu, cours: o.cours });
      if(!qzVoulu || qzOutil) return;
      qzOutil = new Promise((oui, non) => { const x = document.createElement("script"); x.src = "https://root75.github.io/campin-public/pas-a-pas/quiz.js?v=quiz-20261214"; x.onload = oui; x.onerror = non; document.head.append(x); });
      qzOutil.then(() => Quiz.eleve({ qz: qzVoulu, cours: o.cours }), () => { qzOutil = null; });
    }

    /* Le cadenas suit le professeur tout de suite (Vincent, 10/12/2026 : « on peut accélérer le mode libre / cadenas ? »).
       C'est l'extension qui limite les sites, et elle ne reposait la question au serveur qu'à sa minuterie : 2 min au
       pire vers Libre, 5 min vers Cadenas. Le serveur joint l'état du cadenas de la classe à moment() (m.cad, absent
       sans cadenas) : dès qu'il change, la fiche prévient l'extension, qui relit ses sites. Elle ne relit qu'une fois
       par 15 s : une seconde demande à 16 s rattrape un aller-retour rapide. Première réponse : rien à dire,
       l'extension a déjà été prévenue au chargement de la fiche. */
    let cadVu;
    function cadenas(c){
      c = typeof c === "string" ? c : "";
      if(cadVu !== undefined && c !== cadVu){ extension("bonjour"); setTimeout(() => extension("bonjour"), 16000); }
      cadVu = c;
    }
    /* « Journal de classe » au tableau : tout le monde revient sur l'onglet du cours (Vincent, 14/12/2026). Une page ne
       peut pas se mettre elle-même devant : l'extension (0.5.2, action « revenir ») le fait ; une extension plus ancienne
       répond « action inconnue », rien ne change. Une fois par journal, et pas pour un journal déjà noté. */
    let retourDemande = "";
    function retourAuCours(j){
      if(!document.hidden || !j || !j.id || !j.texte || retourDemande === String(j.id) || journalAffiche === j.id) return;
      try { if(localStorage.getItem("campin-journal:" + j.id) === "1") return; } catch(e) {}
      retourDemande = String(j.id); extension("revenir");
    }
    /* « 🧮 Noter les points » du tableau (Vincent, 14/12/2026, 22 h 34 : « C'est 2 choses différentes, on peut pas les
       mélanger ») : le journal de classe n'affiche plus les points. Le tableau envoie aux postes, par « Ouvrir un lien »,
       l'adresse de la page points/ : ce n'est pas un lien à ouvrir, c'est le signal « on note ses points ». Rien à changer
       sur le serveur. Onglet caché : l'extension (0.5.2) ramène au cours, une fois par signal. */
    const POINTS = /^https:\/\/(?:root75\.github\.io|louviaux\.com)\/campin-public\/points\/(?:[?#].*)?$/;
    const signalPoints = l => !!(l && typeof l.url === "string" && POINTS.test(l.url) && l.id && !(Number(l.jusqua) <= Date.now()));
    let retourPoints = "";
    function points(l, r){
      if(!signalPoints(l) || !r || !r.id) return;
      let note = false; try { note = localStorage.getItem("campin-resultats:" + r.id) === String(l.id); } catch(e) {}
      if(document.hidden && !note && retourPoints !== String(l.id)){ retourPoints = String(l.id); extension("revenir"); }
      mesResultats(r, String(l.id));
    }
    // Seule l'autorisation du professeur fait apparaître le bouton. Aucun lien libre.
    let codeFin = 0, codeBouton = null, codeTimer, codeModule;
    function proposeCode(fin){
      if(!fin || fin <= Date.now()){
        if(codeBouton) codeBouton.remove();
        codeBouton = null; codeFin = 0; clearTimeout(codeTimer);
        if(window.Orbite) window.Orbite.fermer();
        return;
      }
      if(codeFin === fin) return;
      proposeCode(0);
      codeFin = fin;
      const b = codeBouton = document.createElement("button");
      b.type = "button";
      b.style.cssText = "position:fixed;right:16px;bottom:16px;z-index:48;background:#073d46;color:white;padding:13px 18px;font:bold 16px system-ui;border:2px solid #7cebd1;border-radius:14px;cursor:pointer";
      const texte = "▶ Atelier code · jusqu’à " + new Date(fin).toLocaleTimeString("fr-BE",{hour:"2-digit",minute:"2-digit"});
      b.textContent = texte;
      b.onclick = async () => {
        b.disabled = true;
        try {
          if(!codeModule) codeModule = new Promise((ok, non) => {
            const s = document.createElement("script");
            s.src = "https://root75.github.io/campin-public/pas-a-pas/atelier-code.js?v=orbite-projets1";
            s.onload = ok; s.onerror = non; document.head.append(s);
          });
          await codeModule;
          if(codeBouton === b && codeFin > Date.now()) window.Orbite.ouvrir(fin);
          b.textContent = texte;
        } catch(_){ codeModule = null; b.textContent = "Chargement impossible · Réessayer"; }
        finally { b.disabled = false; }
      };
      document.body.append(b);
      codeTimer = setTimeout(() => proposeCode(0), fin - Date.now());
    }
    function recoit(m){
      cadenas(m && m.cad);
      if(m && m.journal && !((m.mc && m.mc.id) || (m.pl && m.pl.id) || (m.qz && m.qz.id))) retourAuCours(m.journal);
      // Hors séance, le serveur le dit (« repos »). Après 15 min de repos sans interruption (poste resté ouvert après
      // l'heure), une question par minute au lieu de toutes les 5 s (04/12/2026). Avant, on garde 5 s : le professeur
      // qui démarre la séance avec les élèves déjà sur la fiche doit les voir suivre tout de suite.
      // Le repos peut porter le cadenas des blocs (avancement du cours, séance neuve fermée après le bloc 1 : 07/12/2026).
      // Jamais tout seul (Vincent, 14/12/2026) : les points ne viennent qu'au signal « Noter les points » du professeur.
      points(m && m.lien, m && m.resultats);
      if(m && m.repos){ reposDepuis = reposDepuis || Date.now(); m = m.plafond ? { type: "atelier", plafond: m.plafond } : null; } else reposDepuis = 0;
      rythme = reposDepuis && Date.now() - reposDepuis >= REPOS_APRES ? REPOS : RYTHME;
      courant = m;
      // Un jeu lancé au tableau (mots croisés ou plateau) passe devant le journal (Vincent, 13/12/2026 : « quand je lance
      // le jeu ensemble, le journal de classe ne s'affiche plus ») : le journal ouvert se ferme, il n'est plus montré.
      if(m && ((m.mc && m.mc.id) || (m.pl && m.pl.id) || (m.qz && m.qz.id))) sansJournal(m.journal); else journal(m && m.journal);
      lien(m && signalPoints(m.lien) ? null : m && m.lien);
      motsCroises(m && m.mc);
      plateauClasse(m && m.pl);
      quizClasse(m && m.qz);
      suite(m && m.suite);
      if(signalPoints(m && m.lien)) fermerRelecture();
      // Le repère du défi ne reçoit que le moment pédagogique. Aucun compte ni résultat.
      const defiCours = document.getElementById('defi-3f');
      if (defiCours) defiCours.dispatchEvent(new CustomEvent('campin-moment', {
        detail: m && { type: m.type, titre: m.titre, blocs: m.blocs }
      }));
      if(window.Recompense) Recompense.montre(m);   // « Je m'occupe » ouvert : bandeau en bas (recompense.js)
      proposeCode(m && m.type === "atelier" && !m.journal && !m.pl && !m.mc && !m.qz && !m.commun && Number(m.atelierCode));
      if(window.Entraide) Entraide.recoit(m && m.ent);   // un camarade demande de l'aide (entraide.js)
      if(o.rappelDeSeance && m && m.tresorSeance) o.rappelDeSeance(m.tresorSeance);
      if(o.plafond) o.plafond(m && m.plafond);   // la classe s'arrête après un bloc
      if(!m || m.type === "fin" || m.type === "atelier"){
        if(hors !== true && o.horsSequence) o.horsSequence();
        hors = true;
        commun(null);
        if(cle){ cle = ""; zone.hidden = true; document.body.classList.remove("en-sequence"); scrollTo(0, 0); }
        return;
      }
      hors = false;
      commun(m);
      const k = m.lance + ":" + m.n + ":" + m.phase;
      if(k === cle) return;            // rien n'a changé : on ne touche pas à ce qu'il tape
      cle = k; zone.hidden = false; document.body.classList.add("en-sequence");
      dessine(m);
    }

    /* Ce que le professeur projette et partage. Rien tant que l'élève n'a pas envoyé sa propre réponse (sinon il
       recopie celle des autres) ; l'écran d'un cours qui affiche déjà son texte sur le poste n'est pas répété. */
    function commun(m){
      const c = m && m.commun, moi = (m && mes[m.lance + ":" + m.n]) || {};
      const ferme = m && (m.phase === "clos" || m.phase === "corrige");
      const attend = m && m.type === "mots" && !ferme && (!(moi.mots || moi.reponse) || moi.modifier);
      const blocs = [];
      if(c && !attend){
        const mot = x => { const s = el("span", "sq-mot", x.texte); if(x.n > 1) s.append(el("sup", null, "×" + x.n)); if(o.habilleMot) o.habilleMot(s, x.texte, m); return s; };
        const e = c.ecran;
        if(e && !support(m) && !m.lignes && !m.questions){
          (e.lignes || []).forEach((l, k) => blocs.push(el(k ? "p" : "h3", null, l)));
          if(e.paires && e.paires.length){ const g = el("dl", "sq-paires"); e.paires.forEach(([a, b]) => g.append(el("dt", null, a), el("dd", null, b))); blocs.push(g); }
          if(e.exemple) blocs.push(el("p", "sq-note", e.exemple));
          if(e.questions && e.questions.length){ const q = el("ul"); e.questions.forEach(t => q.append(el("li", null, t))); blocs.push(q); }
        }
        if(c.mots){ const n = el("div", "sq-nuage"); c.mots.forEach(x => n.append(mot(x))); blocs.push(c.mots.length ? n : el("p", "sq-note", "Pas encore de mot.")); }
        if(c.tri){
          if(c.tri.reserve.length){ const r = el("div", "sq-nuage"); c.tri.reserve.forEach(x => r.append(mot(x))); blocs.push(el("p", "sq-note", "À ranger :"), r); }
          const cols = el("div", "sq-colonnes");
          c.tri.colonnes.forEach(k => { const d = el("div", "sq-colonne"), j = el("div", "sq-jetons"); k.mots.forEach(x => j.append(mot(x))); d.append(el("h3", null, k.titre), j); cols.append(d); });
          blocs.push(cols);
        }
        if(c.votes && m.situations && m.choix) m.situations.forEach((s, k) => {
          const d = el("div", "sq-vote"), l = c.votes[k] || [], tot = m.choix.reduce((a, _, j) => a + (l[j] || 0), 0);
          if(o.cours.startsWith("python-")){ const pre = el("pre", "sq-programme"); pre.append(el("code", null, s)); d.append(el("p", null, "Programme " + (k+1)), pre); }
          else if(s) d.append(el("p", null, (m.situations.length > 1 ? (k+1) + ". " : "") + s));   // une seule situation : pas de numéro ; sans texte, la question suffit
          m.choix.forEach((t, j) => {
            const v = l[j] || 0, ligne = el("div", "sq-vb" + (m.bonnes && m.bonnes[k] === j ? " bonne" : "")), jauge = el("div", "sq-jauge"), i = el("i");
            i.style.width = (tot ? v / tot * 100 : 0) + "%"; jauge.append(i);
            ligne.append(el("span", null, (m.bonnes && m.bonnes[k] === j ? "✓ " : "") + t), jauge, el("span", null, v + (tot ? " · " + Math.round(v / tot * 100) + " %" : "")));
            d.append(ligne);
          });
          blocs.push(d);
        });
      }
      // Même contenu qu'au dernier appel : on ne redessine pas (toutes les 5 s, l'écran ne doit pas sauter).
      const sig = blocs.length ? JSON.stringify(c) + "|" + (m.bonnes ? m.bonnes.join() : "") : "";
      if(sig === sigCommun) return;
      sigCommun = sig;
      boite.hidden = !blocs.length;
      zone.classList.toggle("sq-partage", !!blocs.length);   // le partage remplace « 👀 Regarde le tableau »
      boite.replaceChildren(...(blocs.length ? [el("p", "sq-sur", "Au tableau en ce moment"), ...blocs] : []));
    }

    function dessine(m){
      if(!m || m.type === "fin" || m.type === "atelier") return;
      const id = m.lance + ":" + m.n, moi = mes[id] || (mes[id] = {});
      zone.replaceChildren(el("p", "sq-sur", m.titre));
      const propre = o.ecrans && o.ecrans[m.titre];
      if(propre && propre(zone, m, moi, { el, envoie, redessine, support: support(m) })) return;
      // saisie lue aussi dans sequences.json (contenus:true) : un Code.gs pas encore redéployé ne l'envoie pas,
      // et l'élève recevait « Tape 1 à 3 mots » sans la situation.
      if(m.type === "mots" && (m.saisie || (support(m) || {}).saisie) === "texte") return texte(m, moi);
      if(m.type === "mots") return mots(m, moi);
      if(m.type === "vote") return vote(m, moi);
      const s = support(m);
      const vis = visuel(m, s);
      if(vis){ zone.append(el("h2", "sq-grand", (s && s.question) || m.question || m.titre), el("p", "sq-note", "ENSEMBLE — OBSERVE ET RÉPONDS AU PROFESSEUR"), vis); return; }
      if(s && !m.lignes && !m.questions){   // contenus:true : le texte de l'écran, lu dans sequences.json
        zone.append(el("h2", "sq-grand", m.titre), el("p", "sq-note", "ENSEMBLE — OBSERVE ET RÉPONDS AU PROFESSEUR"));
        (s.lignes || []).forEach(l => zone.append(el("p", null, l)));
        (s.paires || []).forEach(p => zone.append(el("p", null, Array.isArray(p) ? p.join(" — ") : JSON.stringify(p))));
        if(s.exemple) zone.append(el("p", null, s.exemple));
        if(m.type === "tri") zone.append(el("p", null, "Classement collectif : " + (s.colonnes || []).map(x => typeof x === "string" ? x : x.titre || x.nom || "").join(" / ")),
          el("p", "sq-note", "Propose oralement où placer les mots et explique pourquoi. Le déplacement des mots est visible au tableau."));
        return;
      }
      // « Regarde le tableau » : seulement quand le poste n'a rien à montrer. L'écran recopié sur le poste
      // (ecransSurPostes) ou partagé par le professeur (« Aussi sur les postes ») le remplace (Vincent, 26/11/2026).
      if(!m.lignes && !m.questions){
        const oeil = el("p", "sq-oeil sq-regarde", "👀"), titre = el("h2", "sq-grand sq-regarde", "Regarde le tableau");
        zone.append(oeil, titre);
      }
      zone.append(el("p", "sq-note", m.type === "tri" ? "On range vos mots ensemble. Prépare-toi à dire pourquoi." : "Rien à taper pour le moment."));
      // Écran collectif recopié sur le poste (cours avec « ecransSurPostes ») : à relire de près.
      if(m.lignes || m.questions){
        const copie = el("div", "sq-copie");
        (m.lignes || []).forEach((l, k) => copie.append(el(k ? "p" : "h3", null, l)));
        if(m.paires){ const g = el("dl", "sq-paires"); m.paires.forEach(([a, b]) => g.append(el("dt", null, a), el("dd", null, b))); copie.append(g); }
        if(m.exemple) copie.append(el("p", "sq-note", m.exemple));
        if(m.questions && m.questions.length){ const q = el("ul", "sq-questions"); m.questions.forEach(t => q.append(el("li", null, t))); copie.append(el("p", "sq-sous", "On en parle ensemble :"), q); }
        zone.append(copie);
      }
    }

    function mots(m, moi){
      zone.append(el("h2", "sq-grand", m.question));
      if(moi.mots && !moi.modifier){
        zone.append(el("p", "sq-res juste", "✓ Envoyé : " + moi.mots.join(" · ")), el("p", "sq-note", "Regarde le tableau."));
        const b = el("button", "sq-btn vide", "Modifier mes mots"); b.type = "button";
        b.addEventListener("click", () => { moi.modifier = true; redessine(); });
        return zone.append(b);
      }
      const f = el("form", "sq-champs");
      zone.append(el("p", "sq-note", "Tape 1 à " + m.max + " mots. Un mot par case."), f);
      const champs = [];
      for(let i = 0; i < m.max; i++){
        const c = el("input"); c.maxLength = 30; c.autocomplete = "off"; c.placeholder = "Mot " + (i+1);
        c.setAttribute("aria-label", "Mot " + (i+1)); c.value = (moi.mots && moi.mots[i]) || "";
        champs.push(c); f.append(c);
      }
      const b = el("button", "sq-btn", "Envoyer mes mots"); f.append(b);
      f.addEventListener("submit", e => {
        e.preventDefault();
        const l = champs.map(c => c.value.replace(/\|/g, " ").replace(/\s+/g, " ").trim()).filter(Boolean);
        if(!l.length){ champs[0].focus(); return; }
        moi.mots = l; moi.modifier = false; b.disabled = true;
        envoie({ etape: m.n, type: "motcle", reponse: l.join(" | ") }).then(redessine)
          .catch(() => { delete moi.mots; moi.modifier = true; b.disabled = false; b.textContent = "Envoi non confirmé — réessayer"; });
      });
      champs[0].focus();
    }

    /* Réponse écrite (saisie: 'texte') : une case par champ (À, Cc, Objet…), majuscules gardées. Avec plusieurs
       cases, chacune part au tableau précédée de son nom (« À : … ») : un champ inversé s'y voit aussi. */
    function texte(m, moi){
      const s = support(m) || {}, champs = m.champs || s.champs || ["Ta réponse"], vis = visuel(m, s);
      zone.append(el("h2", "sq-grand", m.question));
      if(vis) zone.append(vis); else (m.lignes || s.lignes || []).forEach(l => zone.append(el("p", "sq-situation", l)));
      const envoyee = () => { const d = el("div", "sq-copie"); (moi.reponse || []).forEach(l => d.append(el("p", "sq-res", l))); return d; };
      if(m.phase === "corrige"){
        zone.append(el("p", "sq-note", "ENSEMBLE — compare ta réponse à la correction."));
        if(!vis){ const c = el("div", "sq-copie"); (m.correction || s.correction || []).forEach(l => c.append(el("p", null, l))); zone.append(c); }
        if(moi.reponse) zone.append(el("p", "sq-sous", "Ta réponse :"), envoyee());
        return;
      }
      if(m.phase === "clos"){
        zone.append(el("p", "sq-note", "RÉPONSES FERMÉES — juste ou faux ? Prépare ton explication."));
        if(moi.reponse) zone.append(el("p", "sq-sous", "Ta réponse :"), envoyee());
        return;
      }
      if(moi.reponse && !moi.modifier){
        zone.append(el("p", "sq-res juste", "✓ Envoyé"), envoyee(), el("p", "sq-note", "Regarde le tableau."));
        const b = el("button", "sq-btn vide", "Modifier ma réponse"); b.type = "button";
        b.addEventListener("click", () => { moi.modifier = true; redessine(); });
        return zone.append(b);
      }
      zone.append(el("p", "sq-note", "À TOI D’ÉCRIRE — chacun seul. On compare ensuite au tableau."));
      const f = el("form", "sq-champs sq-texte"), cases = [];
      moi.brouillon = moi.brouillon || [];
      champs.forEach((nom, k) => {
        const label = el("label", null, nom), c = el("input");
        c.type = "text"; c.maxLength = 60; c.autocomplete = "off"; c.spellcheck = false; c.id = "sq-champ-" + k; label.htmlFor = c.id;
        c.value = moi.brouillon[k] ?? ((moi.reponse && moi.valeurs) ? moi.valeurs[k] : "") ?? "";
        c.addEventListener("input", () => { moi.brouillon[k] = c.value; });
        cases.push(c); f.append(label, c);
      });
      const b = el("button", "sq-btn", moi.reponse ? "Modifier ma réponse" : "Envoyer ma réponse"), statut = el("p", "sq-note", "");
      statut.setAttribute("role", "status"); f.append(b, statut); zone.append(f);
      f.addEventListener("submit", e => {
        e.preventDefault(); if(b.disabled) return;
        const v = cases.map(c => c.value.replace(/\|/g, " ").replace(/\s+/g, " ").trim());
        const vide = v.findIndex(x => !x);
        if(vide >= 0){ statut.textContent = "Remplis aussi la case « " + champs[vide] + " »."; cases[vide].focus(); return; }
        const lignes = champs.length > 1 ? v.map((x, k) => champs[k] + " : " + x) : v;
        b.disabled = true; statut.textContent = "Envoi…";
        envoie({ etape: m.n, type: "motcle", reponse: lignes.join(" | ") })
          .then(() => { moi.reponse = lignes; moi.valeurs = v; moi.brouillon = []; moi.modifier = false; redessine(); })
          .catch(() => { b.disabled = false; statut.textContent = "Envoi non confirmé — garde ta réponse et réessaie."; });
      });
      cases[0].focus();
    }

    function vote(m, moi){
      zone.append(el("h2", "sq-grand", m.question));
      const ouvert = m.phase === "ouvert";
      zone.append(el("p", "sq-note", ouvert ? "Un clic par situation. Tu peux changer d'avis tant que le vote est ouvert."
        : m.phase === "clos" ? "Le vote est clos. Regarde le tableau." : m.bonnes && m.bonnes.every(b => b == null) ? "Regarde le tableau : on en parle ensemble." : "Regarde le tableau : on corrige ensemble."));
      if(moi.enCours || moi.erreur) zone.append(el("p", "sq-note", moi.enCours ? "Enregistrement du choix…" : moi.erreur));
      const sup = support(m);
      m.situations.forEach((s, k) => {
        const d = el("div", "sq-sit"), c = el("div", "sq-choix");
        if(o.cours.startsWith("python-")){
          const pre = el("pre", "sq-programme"); pre.append(el("code", null, s));
          d.append(el("p", null, "Programme " + (k+1)), pre, c);
        } else { if(s) d.append(el("p", null, (m.situations.length > 1 ? (k+1) + ". " : "") + s)); d.append(c); }
        m.choix.forEach((t, j) => {
          const b = el("button", "sq-btn vide" + (moi[k] === j ? " pris" : ""), t); b.type = "button"; b.disabled = !ouvert || !!moi.enCours;
          b.addEventListener("click", () => {   // un seul envoi à la fois ; le ✓ attend la réponse du serveur
            if(moi.enCours || moi[k] === j) return;
            moi.enCours = true; redessine();
            envoie({ etape: m.n, type: "vote", reponse: k + ":" + j })
              .then(() => { moi[k] = j; moi.erreur = ""; }, () => { moi.erreur = "Choix non confirmé. Réessaie avant de continuer."; })
              .then(() => { moi.enCours = false; redessine(); });
          });
          c.append(b);
        });
        if(m.bonnes){
          const bon = m.bonnes[k];
          // Vote d'avis (sequences.json : une situation sans « bonne ») : rien n'est juste ni faux, on rappelle le choix.
          if(bon == null){ if(moi[k] != null) d.append(el("p", "sq-res", "Ton choix : " + m.choix[moi[k]])); }
          else d.append(moi[k] == null ? el("p", "sq-res", "Bonne réponse : " + m.choix[bon])
            : moi[k] === bon ? el("p", "sq-res juste", "✓ Juste : " + m.choix[bon])
            : el("p", "sq-res faux", "✗ La bonne réponse : " + m.choix[bon]));
          const ex = sup && sup.situations && sup.situations[k] && sup.situations[k].explication;
          if(ex) d.append(el("p", "sq-note", ex));
        }
        zone.append(d);
      });
    }

    /* Onglet caché (Classroom ouvert à côté, fenêtre réduite, poste laissé sur un autre onglet) : pas d'appel au serveur.
       Au retour sur l'onglet, une lecture tout de suite : rien n'est perdu (lien, journal, moment), seulement différé.
       Audit du 03/12/2026 : 24 postes × un appel toutes les 5 s = 288 appels par minute, même onglet caché. */
    /* Serveur saturé (07/12/2026, 11 h 33 à 11 h 36 : `moment` à 80–190 s, puis 366 appels refusés, « Nombre trop élevé
       de scripts exécutés simultanément ») : un appel raté double l'attente (10, 20, 40, 60 s), le suivant réussi la remet
       à 5 s. Sans cela, 24 postes relancent toutes les 5 s pendant la panne et l'entretiennent. */
    const rate = () => { rythme = Math.min(REPOS, Math.max(rythme, RYTHME) * 2); };
    const demande = force => { if(document.hidden && force !== true) return; google.script.run.withSuccessHandler(recoit).withFailureHandler(rate).moment(o.cours); };
    // Le prochain appel part au rythme donné par la dernière réponse : 5 s en séance, 60 s hors séance.
    // Branché sur srv-campin (direct, plus bas) : 30 s au lieu de 5, et une relecture à chaque signal du tableau.
    let dernier = 0;
    const pas = () => direct.branche && rythme === RYTHME ? DIRECT.calme : rythme;
    // Onglet caché sans srv-campin : une lecture par minute, pour que le journal envoyé du tableau ramène quand même au cours.
    const tour = () => { if(Date.now() - dernier >= (document.hidden ? REPOS : pas()) - 250){ dernier = Date.now(); demande(document.hidden && !direct.branche); } };
    dernier = Date.now(); demande(); setInterval(tour, RYTHME);
    /* Onglet caché (élève en « Libre » sur un autre onglet) : pas de moment(), mais le signal du tableau est peut-être
       un cadenas : l'extension relit ses sites, une question au serveur à la place de celle de la fiche (10/12/2026). */
    /* 14/12/2026 : ce signal est peut-être aussi le journal de classe. L'onglet caché lit une fois le serveur (étalé sur
       3 s, une lecture par signal comme les onglets visibles) : s'il porte un journal neuf, l'extension ramène au cours. */
    ecouteDirect(() => { dernier = Date.now(); if(document.hidden){ extension("bonjour"); setTimeout(() => demande(true), Math.random() * 3000); } else demande(); });
    if(document.addEventListener) document.addEventListener("visibilitychange", () => { if(!document.hidden){ dernier = Date.now(); demande(); } });
  }

  window.PasAPasSequence = { suivre };
  if(window.PAS_A_PAS) suivre(window.PAS_A_PAS);
})();
