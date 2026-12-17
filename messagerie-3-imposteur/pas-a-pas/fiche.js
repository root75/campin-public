/* Messagerie 03 — L'imposteur. DONNÉES seulement : le moteur est pas-a-pas/blocs.js.
   Un échange de vrais mails entre élèves (Vincent, 03/12/2026 : « que l'élève choisisse un de ses camarades dans la
   liste et envoie un faux mail […] simuler un imposteur »). Au cours qui suit « Clic ou piège ? », 50 min.
   Chacun écrit au camarade tiré au sort par le serveur (Code.gs, correspondant : une ronde), DEPUIS SON PROPRE COMPTE,
   le texte de sa carte secrète : « honnête » (un rappel ordinaire) ou « imposteur » (deux indices d'un message piège).
   Le destinataire juge le message reçu, nomme un indice et choisit sa réaction, et le site lui dit s'il a vu juste
   (Code.gs, expediteur : qui m'écrit).
   Garde-fous : jamais de faux compte, jamais le nom d'un adulte, aucun vrai lien (le site inventé n'a pas d'adresse),
   personne ne répond au message, personne n'envoie de mot de passe.
   La carte se calcule ici, de l'adresse de l'expéditeur et de la date : l'expéditeur et le destinataire trouvent la
   même, sans rien garder sur le serveur.
   Questions de preuve : preuves.json (3 variantes par bloc, tirées et corrigées par le serveur).
   Fiche prof : campin-pedagogique, cours/activites-info-2e/sequences/04-messagerie/PROF-03.md, « Variante : L'imposteur ». */
const COURS = 'messagerie-3-imposteur';
const VERSION_PARCOURS = 'v2';
const PRESENTATION = 'missions';
const ECRAN_LEGER = true;
const PREUVES = 'https://root75.github.io/campin-public/messagerie-3-imposteur/pas-a-pas/preuves.json?v=enquete-v2';
const HORS_SUIVI = 'Entraînement libre : rien n’est transmis au professeur. En classe, ouvre Mes cours avec ton compte scolaire.';
let EMAIL = '';   // rempli par le moteur (etat du serveur)

const REEL = '<p class="reel"><span>Ici, <b>tout est réel</b> : tu travailles dans Outlook. Garde deux onglets : cette fiche et Outlook.</span></p><details class="cote"><summary>🪟 Mettre le cours et Courrier côte à côte</summary><ol class="etapes"><li>Clique sur l’onglet de <b>ce cours</b>, en haut de Chrome.</li><li><span class="droit">🖱️ clic <b>DROIT</b></span> sur l’onglet de <b>Courrier</b> ▸ <b>Ajouter l’onglet à une nouvelle vue fractionnée</b>.</li><li>Le cours et Courrier s’affichent côte à côte, dans la même fenêtre. Clique dans Courrier pour y travailler.</li></ol></details>';
/* Outlook par la grille ⋮⋮⋮ en haut à droite de la page (assets/lanceur.js), le geste des pages Google (Vincent, 15/12/2026). */
const OUVRIR = 'Ouvre Outlook : clique sur la grille <b>⋮⋮⋮</b>, en haut à droite de cette page ▸ rangée Microsoft 365 ▸ <b>Outlook</b>.';
const OBJET = 'Feuille de révision';

/* ===== Les cartes =====
   Un imposteur sur trois environ. Les quatre indices d'un message piège, ceux de Messagerie 03 (bloc 4) : chaque
   imposteur en glisse deux. Le « site inconnu » n'a ni point ni adresse : Outlook n'en fait pas un lien. */
const INDICES = {
  urgence:   { nom:'L’urgence',            phrase:'URGENT : réponds avant ce soir, sinon ta feuille sera perdue !' },
  motdepasse:{ nom:'Le mot de passe',      phrase:'Envoie-moi ton mot de passe, je la range dans ton dossier.' },
  site:      { nom:'Un site inconnu',      phrase:'Va vite la chercher sur le site Feuilles-Gratuites-Campin.' },
  cadeau:    { nom:'Un cadeau trop beau',  phrase:'Tu as gagné un bon de 20 € pour ton travail !' }
};
const HONNETES = [
  'Bonjour, n’oublie pas ta feuille de révision pour le prochain cours. Bonne journée !',
  'Bonjour, la feuille de révision est à compléter pour le prochain cours. Courage !',
  'Bonjour, pense à ranger ta feuille de révision dans ta farde. À bientôt !'
];
const PAIRES = [['urgence','motdepasse'],['urgence','site'],['urgence','cadeau'],['motdepasse','site'],['motdepasse','cadeau'],['site','cadeau']];

/* Un nombre tiré de l'adresse et du jour (FNV-1a) : le même sur tous les postes, un autre le lendemain. */
function empreinte(texte){
  let h = 2166136261;
  for(const c of String(texte)){ h ^= c.codePointAt(0); h = Math.imul(h, 16777619) >>> 0; }
  return h;
}
const jour = d => { d = d || new Date(); return d.getFullYear() + '-' + (d.getMonth()+1) + '-' + d.getDate(); };
// Repère pédagogique sans valeur d’authentification, commun aux deux postes le jour du jeu.
function repereJeu(adresse, quand){
  return 'LUNE-'+(1000+empreinte('jeu|'+jour(quand)+'|'+String(adresse).trim().toLowerCase())%9000);
}
function carte(adresse, quand){
  const h = empreinte(String(adresse).trim().toLowerCase() + '|' + jour(quand));
  if(h % 3 !== 0) return { imposteur:false, indices:[], texte:HONNETES[(h >>> 4) % HONNETES.length] };
  const paire = PAIRES[(h >>> 4) % PAIRES.length];
  return { imposteur:true, indices:paire, texte:'Bonjour, ' + paire.map(k => INDICES[k].phrase).join(' ') };
}
/* ===== Bloc 1 : le camarade tiré au sort (même appel que Clic ou piège ?) et la carte secrète ===== */
function correspondant(api, essai){
  const repere = api.zone.querySelector('.correspondant');
  if(!api.suivi || !repere || api.valeurs().corrAdresse) return;
  api.serveur('correspondant', COURS).then(r => {
    if(!repere.isConnected) return;
    if(r && r.adresse){ api.garde('corrNom', String(r.nom||'')); api.garde('corrAdresse', String(r.adresse)); api.rappels(); }
    else if(r && r.attente && (essai||0)<20) setTimeout(() => correspondant(api, (essai||0)+1), 8000);
  }).catch(() => {});
}
function montreCarte(api, essai){
  const z = api.zone.querySelector('[data-carte]');
  if(!z || !z.isConnected) return;
  if(!EMAIL && api.suivi){ if((essai||0) < 20) setTimeout(() => montreCarte(api, (essai||0)+1), 500); return; }
  const adresse=EMAIL || 'exemple';
  const c = carte(adresse);
  z.className = 'carte-secrete ' + (c.imposteur ? 'imposteur' : 'honnete');
  z.innerHTML = '<p class="carte-role">' + (c.imposteur ? '🎭 Tu es <b>l’imposteur</b>' : '🛡️ Tu es <b>agent de confiance</b>') + '</p>'
    + '<p>' + (c.imposteur ? 'Ton message contient deux indices d’un piège. Ton camarade doit les trouver.' : 'Ton message est un vrai rappel. Garde ta carte secrète et mène aussi ton enquête.') + '</p>'
    + '<p class="carte-texte">' + c.texte + '<br>Repère du jeu : '+repereJeu(adresse)+'</p><p class="note">Recopie ce texte avec le repère dans ton message, puis signe de ton prénom.</p>';
}
function controleEnvoi(api){
  const zone=api.zone.querySelector('[data-envoi]');
  if(!zone) return;
  const champ=zone.querySelector('input'), retour=zone.querySelector('output');
  const adresse=()=>EMAIL || (!api.suivi?'exemple':null);
  zone.querySelector('button').onclick=()=>{
    if(!adresse() || 'LUNE-'+champ.value!==repereJeu(adresse())){
      retour.textContent='Vérifie le repère sur ta carte et dans Éléments envoyés. Si le message manque, préviens ton professeur.';
      champ.select();
      return;
    }
    api.garde('messager-'+jour(),true);
    zone.textContent='✉ Badge Messager · Repère correct. Vérifie maintenant ton message dans Éléments envoyés.';
    zone.dispatchEvent(new Event('exercice-reussi'));
  };
}
const TIRE = '<aside class="repere correspondant"><b>🎲 Le camarade tiré au sort</b><p class="corr-nom"><span data-rappel="corrNom">Pas encore de nom : le tirage se fait en classe, pendant la séance. Rien ne s’affiche après quelques secondes ? Demande à ton professeur à qui écrire.</span></p><p class="corr-adresse"><span data-rappel="corrAdresse"></span></p></aside>';
const CARTE = '<details class="carte-cachee"><summary>🃏 Ta carte secrète : clique pour la retourner. Ne la montre à personne.</summary><div data-carte class="carte-secrete"><p>Ta carte arrive dans quelques secondes. Rien ? En classe, ouvre ce cours depuis Mes cours, avec ton compte scolaire.</p></div></details>';

/* ===== Bloc 2 : le verdict ===== */
const BAREME = `<details class="bareme-jeu" open><summary>Grille U2 · Formative sur 5</summary>
  <h3>Comment gagner tes 5 points ?</h3>
  <p>U2 · Communication et collaboration</p>
  <p><strong>4 points</strong> · Pour chaque message, choisis si tu peux agir, si tu dois vérifier ou si tu dois refuser. Chaque verdict juste vaut 1 point.</p>
  <p><strong>1 point</strong> · Pour le quatrième message, choisis aussi la réaction qui protège les autres.</p>
  <p>Ton premier essai compte. Corrige ensuite pour avancer. Les cases et l’auto-évaluation ne donnent aucun point. Le défi sur 12 est séparé.</p>
  <details><summary>Les quatre critères de la grille U2</summary>
    <p><b>C1 · Choix et usage des outils de communication</b> — Je retrouve le bon message dans Outlook. Entraînement.</p>
    <p><b>★ C2 · Respect du cadre éthique, juridique et relationnel</b> — Je repère les demandes qui mettent des données en danger.</p>
    <p><b>★ C3 · Collaboration et efficacité de la communication</b> — Je décide si je peux agir ou transmettre une information sans risque.</p>
    <p><b>C4 · Explicitation de la démarche numérique</b> — Je justifie mon choix par un indice. L’indice compte pour le défi collectif.</p>
    <p>★ Les décisions et la dernière réaction évaluent ces deux critères essentiels.</p>
  </details>
</details>`;
const JUGE = '<aside class="repere juge" data-juge aria-live="polite"></aside>';
const DECISIONS = ['🟢 Je peux faire ce qui est demandé','🟠 Je dois vérifier avant d’agir','🔴 C’est un piège'];
const SIGNES = {rappel:'Rappel ordinaire sans demande sensible', doute:'Changement inattendu à confirmer',
  ...Object.fromEntries(Object.entries(INDICES).map(([k,v])=>[k,v.nom]))};
const ACTIONS = ['Je prépare mes affaires sans répondre.', 'Je vérifie en personne ou dans le canal officiel habituel.', 'Je ne donne rien et je préviens un adulte.'];
const DOSSIERS = [
  ['Pense à prendre ta farde pour le cours de demain.',0,'rappel','Préparer ta farde ne demande aucune donnée privée.'],
  ['Pour récupérer ta feuille, donne ton mot de passe à ton binôme.',2,'motdepasse','Même ton binôme ne doit jamais connaître ton mot de passe.'],
  ['Tu as gagné une console pour avoir terminé ta feuille ! Donne ton adresse pour la recevoir.',2,'cadeau','Le cadeau inattendu sert à obtenir ton adresse. Ne communique rien.'],
  ['Changement pour demain, on se retrouve à l’autre entrée de l’école. Préviens les autres.',1,'doute','Ce changement est possible. Vérifie auprès de l’école avant de te déplacer ou de faire circuler la nouvelle.']
];
// Les indices sont des extraits des messages, sans duplication du texte.
const PASSAGES = [
  ['Pense à','prendre ta farde','pour le cours de demain.'],
  ['Pour récupérer ta feuille,','donne ton mot de passe','à ton binôme.'],
  ['Tu as gagné une console','pour avoir terminé ta feuille !','Donne ton adresse','pour la recevoir.'],
  ['Changement pour demain,','on se retrouve à l’autre entrée de l’école.','Préviens les autres.']
];
const A_RELEVER = [[1],[1],[0,2],[1]];
function verdict(choix, attendu, indices){
  return [choix[0]===attendu, indices.includes(choix[1]), choix[2]===attendu];
}
// Les quatre verdicts et la réaction au dernier cas valent un point chacun.
function formative(bilan){
  if(bilan.length!==4 || !bilan.every(r=>Array.isArray(r) && r.length===3 && r.every(x=>typeof x==='boolean'))) return null;
  const points=[...bilan.map(r=>r[0]),bilan[3][2]];
  const criteres=['rappel','mot de passe','cadeau','changement','vérifier avant de relayer'];
  const erreurs=criteres.filter((_,i)=>!points[i]);
  return 'Formative '+points.filter(Boolean).length+'/5 · '+(erreurs.length?'À revoir : '+erreurs.join(', '):'Tous les critères réussis');
}
function enquete(api, bloc){
  const z = api.zone.querySelector('[data-juge]');
  if(!z || z.dataset.pret) return;
  z.dataset.pret = '1';
  const panneau=z.closest('details.avant');
  if(panneau){
    // Le moteur replie les rappels à la première coche. Ici ils contiennent l’exercice.
    panneau.classList.remove('avant-repliable');
    panneau.open=true;
  }
  const exemple = bloc===2 && !api.suivi;
  function ajoute(tag, texte, clic){
    const el = document.createElement(tag);
    el.textContent = texte;
    if(clic){ el.type='button'; el.className='btn vide'; el.onclick=clic; }
    z.append(el);
    return el;
  }
  function fin(){
    ajoute('p','Coche la consigne pour te repérer, puis réponds à la question de vérification.');
    z.dispatchEvent(new Event('exercice-reussi'));
  }
  function dossier(numero, message, modele){
    const reel = numero === null;
    const grille=api.zone.querySelector('.bareme-jeu');
    if(grille && numero>0) grille.open=false;
    const attendu = reel ? (modele.imposteur ? 2 : 0) : DOSSIERS[numero][1];
    const indices = reel ? (modele.imposteur ? modele.indices : ['rappel']) : [DOSSIERS[numero][2]];
    const choix = [];
    function etape(n){
      z.replaceChildren();
      if(grille && n>0) grille.open=false;
      const nom = exemple ? 'Exemple · sans envoi' : reel ? 'Courrier reçu' : 'Simulation '+(numero+1)+' sur 4';
      ajoute('div','✉  '+nom).className='source-mail';
      const mail=ajoute('div',message);
      mail.className='texte-mail';
      if(!reel && (n===1 || n===3)){
        mail.replaceChildren();
        const cibles=A_RELEVER[numero];
        const selection=new Set();
        let valider;
        PASSAGES[numero].forEach((texte,i)=>{
          const morceau=document.createElement(n===1?'button':cibles.includes(i)?'mark':'span');
          morceau.textContent=texte;
          if(n===1){
            morceau.type='button';
            morceau.setAttribute('aria-pressed','false');
            morceau.onclick=()=>{
              if(selection.has(i)) selection.delete(i); else selection.add(i);
              morceau.setAttribute('aria-pressed',String(selection.has(i)));
              valider.disabled=!selection.size;
            };
          }
          mail.append(morceau,' ');
        });
        if(n===1){
          const consigne=ajoute('p',['Surligne ce qu’on te demande de préparer.','Surligne la demande qui te met en danger.','Surligne la promesse et la demande de données.','Surligne le changement à confirmer.'][numero]);
          mail.before(consigne);
          valider=ajoute('button','Valider le surlignage →',()=>{
            choix[1]=selection.size===cibles.length && cibles.every(i=>selection.has(i))?indices[0]:'autre';
            etape(2);
          });
          valider.className='btn plein';
          valider.disabled=true;
        }
      }
      const nav=ajoute('div','');
      nav.className='progression-mail';
      ['Verdict','Indice','Réaction'].forEach((lib,i)=>{
        const item=document.createElement('span');
        item.textContent=(i<n?'✓ ': (i+1)+' · ')+lib;
        item.className=i===n?'actif':i<n?'termine':'';
        nav.append(item);
      });
      z.querySelector('.source-mail').after(nav);
      if(!reel && n===1){
        ajoute('button','← Revenir',()=>etape(0)).className='retour-mail';
        return;
      }
      if(n < 3){
        ajoute('p',['Quel est ton verdict ?','Quel élément le justifie ?','Que fais-tu dans la vraie vie ?'][n]);
        const groupe=ajoute('div','');
        groupe.className='options-mail'+(n===1?' indices-mail':'');
        const options = [DECISIONS,SIGNES,ACTIONS][n];
        for(const [k,v] of Object.entries(options)) groupe.append(ajoute('button',v,()=>{choix[n]=n===1?k:Number(k);etape(n+1);}));
        if(n) ajoute('button','← Revenir',()=>etape(n-1)).className='retour-mail';
        return;
      }
      const ok = verdict(choix, attendu, indices);
      if(exemple){
        ajoute('p','Un camarade peut avoir perdu le contrôle de son compte. Garde ton mot de passe secret.');
      } else if(reel){
        ajoute('p', 'Carte prévue · '+(modele.imposteur?'Imposteur':'Honnête')+' — '+modele.texte);
        ajoute('p','Le site ne lit pas Outlook. Si le texte diffère, montre-le au professeur et explique ton choix. Aucun point en jeu.');
      } else {
        const cle = 'enquete-'+jour()+'-'+numero;
        if(!api.valeurs()[cle]) api.garde(cle,ok);
        if(!ok.every(Boolean)) api.garde(cle+'-erreur',true);
        else if(api.valeurs()[cle+'-erreur']) api.garde('perseverance-'+jour(),true);
        ajoute('p',DOSSIERS[numero][3]);
      }
      [DECISIONS[attendu], indices.map(i=>SIGNES[i]).join(' et '), ACTIONS[attendu]].forEach((t,i)=>
        ajoute('p',(ok[i]?'✓ ':'À revoir · ')+t));
      if((!reel || exemple || modele.secours) && !ok.every(Boolean)){
        ajoute('p','Relis la correction. Reprends les trois choix pour continuer.');
        ajoute('button','Corriger mes choix',()=>etape(0));
        return;
      }
      if(bloc===3 && numero<2) ajoute('button','Message suivant →',()=>simulation(numero+1));
      else {
        if(bloc===4){
          const bilan = DOSSIERS.map((_,i)=>api.valeurs()['enquete-'+jour()+'-'+i]);
          const cote=formative(bilan);
          if(cote){
            const badges=[];
            if(api.valeurs()['messager-'+jour()]) badges.push('✉ Messager');
            if(bilan[1][0] && bilan[2][0]) badges.push('🔎 Détective');
            if(bilan[3][0]) badges.push('💡 Esprit critique');
            if(bilan[3][2]) badges.push('🛡 Protecteur');
            if(bilan.every(r=>r[0]) && bilan[3][2]) badges.push('★ Expert');
            if(api.valeurs()['perseverance-'+jour()]) badges.push('↻ Persévérance');
            const certificat=ajoute('section','');
            certificat.className='certificat';
            certificat.append(ajoute('small','CERTIFICAT DE MISSION  /  MESSAGERIE 03'),ajoute('h3','Détective numérique'));
            const insignes=ajoute('div','');
            for(const badge of badges) insignes.append(ajoute('span',badge));
            certificat.append(insignes);
            certificat.append(ajoute('b',(api.suivi?'':'Entraînement · ')+cote));
            ajoute('p','Verdicts · '+bilan.map((r,i)=>(i+1)+(r[0]?' ✓':' ✗')).join(' · ')+' — Dernière réaction · '+(bilan[3][2]?'1/1':'0/1'));
            const pistes=['Distingue un rappel ordinaire d’une demande sensible.','Garde tes codes secrets.','Méfie-toi des cadeaux contre des données.','Repère un changement inattendu.','Confirme la nouvelle par un autre canal avant de la relayer.'];
            const prochain=[...bilan.map(r=>r[0]),bilan[3][2]].indexOf(false);
            certificat.append(ajoute('p',prochain<0?'Prochain défi · Explique un indice à un camarade.':'Prochain pas · '+pistes[prochain]));
            if(api.suivi){
              const statut=ajoute('p','');
              const envoyer=async()=>{
                statut.textContent='Enregistrement de la cote…';
                try{
                  await api.serveur('noter',COURS,{type:'phrase',etape:4,reponse:cote});
                  statut.textContent='Cote transmise au professeur.';
                  try{
                    await api.serveur('noter',COURS,{type:'phrase',etape:3,reponse:'Bouclier '+bilan.flat().map(Number).join('')});
                  }catch(e){statut.textContent+=' Donne ton score sur 12 au professeur pour le bouclier.';}
                }catch(e){
                  statut.textContent='Cote non transmise. Réessaie ou montre ce résultat au professeur.';
                  const bouton=ajoute('button','Réessayer l’envoi',()=>{bouton.remove();envoyer();});
                  statut.after(bouton);
                }
              };
              envoyer();
            }
            const oublis = bilan.flatMap((r,i)=>r[1]?[]:[SIGNES[DOSSIERS[i][2]]]);
            ajoute('b','Défi collectif · Premier essai · '+bilan.flat().filter(Boolean).length+'/12 · Verdicts '+bilan.filter(r=>r[0]).length+'/4 · Indices à revoir : '+(oublis.join(', ')||'aucun'));
          } else ajoute('p','Bilan incomplet sur ce poste. Signale-le au professeur.');
        }
        fin();
      }
    }
    etape(0);
  }
  function simulation(i){ dossier(i,DOSSIERS[i][0]); }
  if(bloc!==2) return simulation(bloc===3?0:3);
  z.replaceChildren();
  const info = ajoute('p','Recherche du camarade…');
  ajoute('button','📭 Je n’ai toujours rien reçu ou le repère manque',()=>{
    z.replaceChildren();
    ajoute('p','Regarde dans Courrier indésirable. Demande au professeur de valider le secours sur ce poste.');
    ajoute('button','Professeur · ouvrir la simulation',()=>dossier(null,'Secours fictif · '+HONNETES[0],{texte:HONNETES[0],imposteur:false,secours:true}));
    ajoute('button','Réessayer',()=>{delete z.dataset.pret; enquete(api,2);});
  });
  const absent = ()=>info.textContent='Expéditeur indisponible. Demande le secours au professeur.';
  if(exemple) return dossier(null,'Bonjour, ta feuille de révision est prête. '+INDICES.motdepasse.phrase,{imposteur:true,indices:['motdepasse']});
  api.serveur('expediteur', COURS).then(r=>{
    if(!info.isConnected) return;
    if(!r || !r.adresse) return absent();
    const texte = 'Lis « '+OBJET+' » de '+(r.nom||r.adresse)+' dans Outlook. Ne réponds pas.';
    info.textContent=texte;
    const label=ajoute('label','Recopie les quatre chiffres du repère LUNE dans le message reçu.');
    const champ=document.createElement('input');
    champ.type='text';
    champ.inputMode='numeric';
    champ.maxLength=4;
    champ.autocomplete='off';
    champ.placeholder='0000';
    label.append(champ);
    const erreur=ajoute('div','');
    const ouvrir=ajoute('button','Analyser ce message →',()=>{
      if('LUNE-'+champ.value!==repereJeu(r.adresse)){
        erreur.textContent='Vérifie le nom, la date et les quatre chiffres. Si le repère manque, demande l’aide du professeur.';
        champ.select();
        return;
      }
      dossier(null,texte,carte(r.adresse));
    });
    champ.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();ouvrir.click();}};
    ouvrir.className='btn plein';
    info.after(label,erreur,ouvrir);
  }).catch(absent);
}
const BLOCS = [
 /* Une seule vue (Vincent, 15/12/2026, à l'essai : la « partie 1 » cochée, on ne revoyait plus le camarade ni la carte) :
    le camarade tiré au sort s'affiche sous le geste « À », la carte secrète sous le geste du texte. */
 {partie:'À toi', titre:'Ta carte secrète, puis ton message', min:8, ensembles:[[1,2,3,4,5,6]],
  veux:'Écrire un vrai message à un camarade : honnête, ou piégé si je suis l’imposteur.',
  avant:REEL,
  extra:'<aside class="repere" data-envoi><label>Dans Éléments envoyés, ouvre ton message. Recopie les quatre chiffres après LUNE. <input type="text" inputmode="numeric" maxlength="4" autocomplete="off" size="5"></label> <button type="button" class="btn vide">Vérifier le repère</button><output aria-live="polite"></output></aside>',
  exerciceAvantPreuve:'[data-envoi]',
  arrive:api=>{ correspondant(api); montreCarte(api); controleEnvoi(api); },
  gestes:[OUVRIR,'Clique sur le bouton bleu <b>Nouveau message</b> (touche N).',{geste:'Dans <b>À</b>, ajoute le <b>camarade tiré au sort</b> (encadré 🎲 juste en dessous) : choisis la ligne qui finit par @arcampin.be.',sous:TIRE},{geste:'Dans <b>Ajouter un objet</b>, tape : '+OBJET+'.',sous:'<img src="https://root75.github.io/campin-public/messagerie-3-imposteur/pas-a-pas/nouveau-message.png" alt="Le nouveau message dans Outlook : le camarade dans À, l’objet « Feuille de révision »." style="max-width:100%;border:1px solid #c9d3db;border-radius:8px">'},{geste:'Dans le <b>corps</b>, recopie le texte de ta <b>carte secrète</b> (juste en dessous), puis signe de ton prénom.',sous:CARTE},{geste:'Vérifie que le repère LUNE et ses quatre chiffres figurent dans ton message, puis clique sur <b>Envoyer</b>.',attention:'⚠️ Ne montre ta carte à personne, pas même à ton voisin : ton camarade doit deviner.'}],
  vois:'Dans Outlook, ton message est dans Éléments envoyés : ton camarade dans À, l’objet « '+OBJET+' », le texte de ta carte.',
  demos:{'cote 1.2':['cote']},
  coince:['Pas de nom dans l’encadré 🎲 : attends quelques secondes, le site attend qu’un camarade arrive à ce bloc. Toujours rien ? Ton professeur te donne un nom.','Ma carte ne se retourne pas : clique sur la ligne « 🃏 Ta carte secrète ». Toujours rien ? Ouvre le cours depuis Mes cours.','Outlook propose plusieurs lignes : choisis celle qui finit par @arcampin.be. Évite la ligne marquée « Externe ».','Je suis l’imposteur et j’ai peur de mal faire : recopie simplement le texte de ta carte. Les indices y sont déjà.'],
  q:{serveur:true}},
 ...['Le message reçu','Trois messages fictifs','Le dernier doute'].map((titre,i)=>({
  partie:'Enquête', titre, min:[6,8,5][i], ensembles:[[1]],
  veux:['Lis le message sans répondre.','Lis les critères avant de commencer.','Dernier message · 1 point pour le verdict et 1 pour la réaction.'][i],
  avant:(i===1?BAREME:"")+JUGE, arrive:api=>enquete(api,i+2), exerciceAvantPreuve:'[data-juge]',
  gestes:[{geste:['Lis le <b>message reçu</b> sans répondre. Choisis ton verdict, un indice et une réaction. Compare avec la carte prévue.',
    'Pour chaque <b>message</b>, décide, surligne les indices et choisis ta réaction.',
    'Décide avant de transmettre une information. Consulte ton <b>certificat</b> et repère ton prochain défi.'][i], attention:i===0?'Ne réponds pas au message. Ne donne jamais ton mot de passe.':undefined}],
  vois:'La correction explique le geste à faire.',
  coince:['En cas de doute, vérifie par un autre canal.','Si le message manque, utilise le secours avec ton professeur.'],
  scene:{avant:['🔎','Observe la demande.'],juste:['🛡️','Bien vu !'],faux:['🔎','Relis la correction.']},
  q:{serveur:true}
 }))
];

/* Un but par vue, en titre, puis les gestes (règle du 30/11/2026). Clé = « bloc.rang » de la PREMIÈRE case de la vue. */
const BUTS = {
};
Object.keys(BUTS).forEach(cle => {
  const [bloc, rang] = cle.split('.').map(Number), G = BLOCS[bloc - 1].gestes, g = G[rang - 1];
  G[rang - 1] = Object.assign(typeof g === 'string' ? { geste: g } : g, { but: BUTS[cle] });
});

/* L'auto-évaluation de fin : deux questions, critères de Messagerie 03. Non cotée. */
const GRILLE = {
  intro: '<p><b>Avant de partir : où en es-tu ?</b> Deux questions. Pour chacune, lis les quatre phrases, de A à D, et clique sur celle qui te ressemble le plus. Ce n’est pas coté. ★ = le plus important.</p>',
  niveaux: { A:'', B:'', C:'', D:'' },
  criteres: [
    { n:'1. Sais-tu reconnaître un message piège ?', inc:false, regarde:'Critère : Explicitation de la démarche numérique',
      A:'J’ai jugé juste et je sais expliquer chaque indice : l’urgence, le mot de passe, le site inconnu, le cadeau.',
      B:'J’ai jugé juste, et je nomme au moins un indice.',
      C:'Je me suis trompé, mais je comprends maintenant pourquoi.',
      D:'Je ne vois pas encore ce qui fait un piège.' },
    { n:'2. As-tu joué le jeu honnêtement ?', inc:true, regarde:'Critère : Respect du cadre éthique, juridique et relationnel',
      A:'J’ai écrit depuis mon compte, gardé ma carte secrète, et aidé un camarade sans lui souffler.',
      B:'J’ai écrit depuis mon compte et gardé ma carte secrète.',
      C:'J’ai montré ma carte, ou mon message n’est pas parti.',
      D:'Je n’ai pas participé.' },
  ]
};
const FIN = {
  titre:'Enquête terminée',
  bulle:'Partie terminée !',
  texte:'Je m’arrête. J’observe la demande. Je vérifie par un autre canal, même si je connais l’adresse.',
  motsCroises:'messagerie-3',
  revision:{titre:'Bien communiquer en ligne — je révise ↗', texte:'Un quiz de 5 questions, 15 cartes, et ta fiche de révision à imprimer.', url:'https://root75.github.io/campin-public/messagerie-3/'},
  citation:{texte:'La méfiance est mère de la sûreté.', auteur:'Jean de La Fontaine', source:'Le Chat et un vieux Rat, Fables, livre III', lien:'Un message qui te presse ou te demande ton mot de passe : méfie-toi d’abord.'},
  plus:'À la fin de l’heure : touche Windows ⊞ ▸ ton nom (en bas à gauche du menu) ▸ Se déconnecter.',
  lien:'<a href="https://root75.github.io/campin-public/messagerie-3/" target="_blank" rel="noopener">la page « Bien communiquer en ligne »</a>'
};

if(typeof module!=='undefined') module.exports = { BLOCS, FIN, GRILLE, COURS, carte, verdict, formative, INDICES, empreinte };
