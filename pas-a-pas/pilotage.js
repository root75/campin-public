/* Tableau prof. Les boutons de séance conservent leurs gestionnaires et droits d'origine. */
(() => {
  const page = document.querySelector(".page"), bandeau = $("bandeau");
  const boutonVue = (texte, action, classe="btn vide")=>{
    const b = txt("button",classe,texte);
    b.type="button"; b.addEventListener("click",action); return b;
  };
  function panneau(titre){
    const d = txt("dialog","outil-prof"), h = txt("div","entete-panneau");
    h.append(txt("h2",null,titre),boutonVue("Fermer",()=>d.close()));
    d.append(h); d.addEventListener("close",()=>d.remove()); document.body.append(d);
    return d;
  }
  function groupes(){
    const d = panneau("Groupes de travail"), taille = txt("select"), liste=txt("ol","equipes");
    taille.setAttribute("aria-label","Taille des groupes");
    for(let i=2;i<=6;i++) taille.append(new Option(i+" élèves",i));
    const tirer=()=>{
      const eleves=(dernieresDonnees?.eleves||[]).map(e=>nom(e.email)+(e.classe?" · "+e.classe:""));
      for(let i=eleves.length-1;i>0;i--){
        const j=Math.floor(Math.random()*(i+1));
        [eleves[i],eleves[j]]=[eleves[j],eleves[i]];
      }
      const n=Math.ceil(eleves.length/Number(taille.value));
      liste.replaceChildren(...Array.from({length:n},(_,k)=>txt("li",null,eleves.filter((_,i)=>i%n===k).join(" · "))));
    };
    taille.onchange=tirer;
    d.append(txt("p",null,"Répartition temporaire des élèves affichés dans la séance, toutes classes suivies confondues."),taille,boutonVue("Mélanger",tirer),liste);
    tirer(); d.showModal();
  }
  const outils=txt("div","pilotage"), menuClasse=txt("details","menu-classe");
  const classe=txt("div","reglages");
  menuClasse.append(txt("summary","btn vide","Classe ▾"),classe);
  const absents=boutonVue("Non connectés",()=>{
    if(filtreEleves!=="absents") filtreCompteur("absents");
    $("lignes").closest("section").scrollIntoView();
  });
  const journal=boutonVue("Journal ▾",()=>{
    const ouvert=bandeau.classList.toggle("journal-visible");
    journal.setAttribute("aria-expanded",String(ouvert));
  });
  const chat=boutonVue("Chat",()=>{
    const ouvrir=$("case-chat").querySelectorAll(".chat-seance-classe button:only-child");
    if(ouvrir.length===1 && $("case-chat").querySelectorAll(".chat-seance-classe").length===1 && !ouvrir[0].disabled) ouvrir[0].click();
    else afficheCase("case-chat");
  });
  const lien=boutonVue("Ouvrir un lien",()=>afficheCase("case-lien"));
  function afficheCase(id){
    const active=$("bande").dataset.active===id && !$("bande").hidden;
    $("bande").hidden=active;
    $("bande").dataset.active=active?"":id;
    $("commandes").setAttribute("aria-expanded",String(!active));
    $("commandes").textContent=active?"Commandes":"Replier";
    if(!active) $(id).querySelector("button,select")?.focus({preventScroll:true});
  }
  $("commandes").addEventListener("click",()=>delete $("bande").dataset.active);
  const avant=boutonVue("Chat, liens et journal ▾",()=>{
    const ouvert=bandeau.classList.toggle("avant-ouvert");
    avant.setAttribute("aria-expanded",String(ouvert));
  });
  const navigation=$("fil").parentElement;
  navigation.prepend(avant);
  navigation.classList.add("navigation-fil");
  navigation.append($("fil-actuel"));
  $("fil").textContent="Fil conducteur";
  bandeau.after(outils);
  const seances=$("autre-seance");
  seances.querySelector("summary").textContent="Séances et historique ▾";
  const repere=txt("div"); repere.id="repere-reprise";
  navigation.after(repere);
  function progression(){
    const dernier=repereAtteint(), suite=SEQ.contenu?.moments[dernier+1];
    repere.hidden=dernier<0 || !suite || !!SEQ.etat;
    if(!repere.hidden) repere.textContent="Dernière étape abordée · "+(dernier+1)+" — Reprise proposée · "+(dernier+2)+" · "+suite.titre;
  }
  function actualise(){
    const cours=bandeau.classList.contains("cours");
    document.body.classList.toggle("pendant",cours);
    outils.hidden=!cours;
    avant.hidden=cours;
    if(!cours) return;
    const source=dernieresDonnees;
    const actifs=(source?._chats||[[choisie().classe,source]]).filter(([,d])=>d?.chat);
    const minutes=actifs.map(([,d])=>Math.ceil((Number(d.chat.jusqua)-Date.now())/60000)).filter(n=>n>0);
    const ouvert=actifs.length || $("case-chat").classList.contains("actif");
    chat.textContent="Chat · "+(ouvert?"ouvert"+(minutes.length?" · "+Math.min(...minutes)+" min":""):"fermé")+" ▾";
    chat.hidden=$("case-chat").hidden;
    chat.classList.toggle("ouvert",!!ouvert);
    lien.hidden=$("case-lien").hidden;
    absents.hidden=!$("chiffres").querySelector("#pas-connectes");
    journal.hidden=!$("rituel-bande");
    const horloge=bandeau.querySelector(".heure-fin"), fin=bandeau.querySelector(".rituel-chrono")?.textContent;
    if(horloge) horloge.textContent=fin?.includes("sonnerie")?fin:"";
  }
  function organise(){
    const cours=bandeau.classList.contains("cours");
    delete $("bande").dataset.active;
    if(!cours){
      const lecon=bandeau.querySelector("select");
      if(lecon && FICHES[lecon.value]){
        const lien=txt("a","btn vide","Aperçu");
        lien.target="_blank"; lien.rel="noopener"; lien.href=FICHES[lecon.value]+"#bloc=1";
        lecon.after(lien);
        lecon.addEventListener("change",()=>{lien.href=FICHES[lecon.value]+"#bloc=1";});
      }
    }
    if(cours){
      const etat=bandeau.querySelector(".bd-etat"), segment=bandeau.querySelector(".bd-seg");
      const fin=Array.from(bandeau.children).find(b=>b.textContent==="Fin de séance");
      if(fin) fin.classList.add("fin-cours");
      if(etat){
        const classes=classesEnCours().join(" + ");
        etat.replaceChildren(txt("strong","pastille-classe",classes),txt("span",null,"En cours · "+titreCours($("cours").value)),txt("small","heure-fin"));
      }
      const originaux=bandeau.querySelector(".bd-outils");
      classe.replaceChildren(...Array.from(originaux?.children||[]),boutonVue("Former des groupes",groupes),absents,
        boutonVue("Où est la classe ?",()=>{ $("pli-classe").open=true; $("pli-classe").scrollIntoView(); }));
      originaux?.remove();
      outils.replaceChildren(...(segment?[segment]:[]),chat,lien,menuClasse,journal);
    }
    actualise();
  }
  function ligne(tr,e){
    const [identite,humeur,progression,bloc,ici,total,etat,activite]=tr.cells;
    const actions=txt("td","actions-ligne"), intervention=identite.querySelector(".intervenir");
    const traiter=etat.querySelector("button");
    if(intervention) intervention.textContent="Intervention"+(e.interventions?.length?" · "+e.interventions.length:"");
    if(traiter){ traiter.classList.remove("vide"); actions.append(traiter); }
    else if(intervention) actions.append(intervention);
    const autres=Array.from(identite.children).filter(x=>!x.classList.contains("qui"));
    const plus=boutonVue("•••",()=>{
      const d=panneau(nom(e.email)), liste=txt("div","reglages");
      const info=[humeur.textContent,activite.textContent,table.tHead.rows[0].cells[5].textContent+" · "+(total.textContent||"0")].filter(Boolean).join("   ·   ");
      d.append(txt("p",null,info),liste);
      liste.append(...autres);
      liste.addEventListener("click",event=>{if(event.target.closest("button")) d.close();},true);
      d.addEventListener("close",()=>{for(const x of autres) x.remove();});
      d.showModal();
    });
    plus.setAttribute("aria-label","Autres actions pour "+nom(e.email));
    for(const x of autres) x.remove();
    actions.append(plus);tr.append(actions);
    if(!etat.hasChildNodes()) etat.append(txt("span",activite.classList.contains("inactif")?"pastille silence":"astuce",activite.classList.contains("inactif")?"Inactif":"En cours"));
    tr.classList.add("ligne-prof");
  }
  const table=$("lignes").closest("table");
  table.classList.add("suivi-prof");
  table.tHead.rows[0].append(txt("th",null,"Action"));
  const ecran=txt("section","ecran-classe");
  ecran.hidden=true; document.body.append(ecran);
  const vue=boutonVue("Vue à projeter",()=>{
    if(!document.body.classList.contains("partage-classe")){
      document.body.classList.add("partage-classe");
      page.inert=true; ecran.hidden=false;
      dessineEcran(); ecran.querySelector("button")?.focus();
    }
  });
  $("plus").before(vue);
  function dessineEcran(){
    if(ecran.hidden) return;
    const c=SEQ.contenu, i=SEQ.etat?.i, courant=c?.moments[i];
    const titre=txt("h1",null,titreCours($("cours").value)||"Mes cours");
    const retour=boutonVue("Retour au suivi individuel",()=>{
      if(!confirm("Le suivi individuel contient les noms et résultats. As-tu coupé le partage de l’écran ?")) return;
      ecran.hidden=true; document.body.classList.remove("partage-classe"); page.inert=false; vue.focus();
    });
    ecran.replaceChildren(txt("strong",null,classesEnCours().join(" + ")),titre);
    if(courant){
      ecran.append(txt("p",null,"Étape "+(i+1)+" / "+c.moments.length+" · "+courant.titre),
        boutonVue("Reprendre la projection",reprendreProjection,"btn"));
    } else if(c?.moments.length){
      const choix=txt("select"); choix.setAttribute("aria-label","Étape à projeter");
      c.moments.forEach((m,k)=>choix.append(new Option((k+1)+" · "+m.titre,k)));
      choix.selectedIndex=Math.min(c.moments.length-1,repereAtteint()+1);
      const reel=seanceOuverte()&&!c.projete;
      ecran.append(choix,boutonVue(reel?"Lancer sur les postes":"Projeter sans les postes",()=>reel?allerA(+choix.value):repeter(+choix.value),"btn"));
    }
    ecran.append(retour);
  }
  document.addEventListener("keydown",ev=>{
    if(!ecran.hidden && ev.key.toLowerCase()==="e") ev.stopImmediatePropagation();
  },true);
  const retour=()=>{ if(!ecran.hidden){ page.inert=true; dessineEcran(); }};
  menuClasse.addEventListener("click",ev=>{if(ev.target.closest("button,a")) menuClasse.open=false;});
  document.addEventListener("click",ev=>{if(!menuClasse.contains(ev.target)) menuClasse.open=false;});
  // Le moteur remplace la liste et les commandes lors des rafraîchissements.
  // N'observer que les conteneurs nécessaires, sans écrire dans leurs données.
  const observe=(element,fn,options={childList:true})=>new MutationObserver(fn).observe(element,options);
  const lignes=()=>{
    const eleves=new Map((dernieresDonnees?.eleves||[]).map(e=>[e.email,e]));
    for(const tr of $("lignes").rows){
      const e=eleves.get(tr.dataset.email);
      if(e && tr.cells.length===8) ligne(tr,e);
    }
    actualise();
  };
  observe($("lignes"),lignes);
  observe(bandeau,mutations=>{
    if(mutations.some(m=>Array.from(m.addedNodes).some(n=>n.id!=="rituel-bande"))) organise();
    else actualise();
  });
  observe($("seq-etat"),progression);
  observe($("projection"),()=>{if($("projection").hidden) retour();},{attributes:true,attributeFilter:["hidden"]});
  observe($("case-chat"),actualise,{attributes:true,attributeFilter:["class","hidden"]});
  observe($("case-lien"),actualise,{attributes:true,attributeFilter:["hidden"]});
  lignes();
  progression();
  document.body.classList.add("avec-pilotage");
  organise();
})();
