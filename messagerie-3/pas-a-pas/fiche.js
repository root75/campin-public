/* Messagerie 03 — Bien communiquer en ligne. DONNÉES seulement : le moteur est pas-a-pas/blocs.js.
   Questions de preuve : preuves.json (3 variantes par bloc, tirées et corrigées par le serveur).
   Complète Messagerie 01 et 02 avec ce que demande aussi le référentiel FMTTN des 1res : choisir entre courriel
   et messagerie instantanée, lu / non lu, spam et courrier indésirable, hameçonnage, Cc / Cci, nétiquette et
   émoticônes, verrouiller et se déconnecter. Fiche prof : campin-pedagogique, cours/activites-info-2e/sequences/04-messagerie/PROF-03.md. */
const COURS = 'messagerie-3';
const VERSION_PARCOURS = 'v1';
const PRESENTATION = 'missions';
/* Haut de page minimal pendant le travail (Vincent, 03/12/2026) : voir ECRAN_LEGER dans pas-a-pas/blocs.js. */
const ECRAN_LEGER = true;
const PREUVES = 'https://root75.github.io/campin-public/messagerie-3/pas-a-pas/preuves.json?v=sim-20261112';
const HORS_SUIVI = 'Entraînement libre : rien n’est transmis au professeur. En classe, ouvre Mes cours avec ton compte scolaire.';

/* Un message d'exemple « De : … · Objet : … · Texte : … » affiché comme dans une boîte. */
const echappe = s => String(s||'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function carteMail(t){
  const m = {}; String(t).split(' · ').forEach(p=>{ const i=p.indexOf(' : '); if(i>0) m[p.slice(0,i)] = p.slice(i+3); });
  return '<span class="mini-mail"><span><b>De :</b> '+echappe(m['De'])+'</span><span><b>Objet :</b> '+echappe(m['Objet'])+'</span>'+(m['Texte']?'<span class="texte">'+echappe(m['Texte'])+'</span>':'')+'</span>';
}

/* Le clic droit, mis en évidence partout : beaucoup d'élèves confondent les deux boutons de la souris. */
const DROIT = '<span class="droit">🖱️ clic <b>DROIT</b></span>';
const AIDE_DROIT = 'Le clic DROIT : le bouton de DROITE de la souris, sous ton majeur. Le menu s’ouvre à côté du pointeur. Sur un pavé tactile : appuie avec deux doigts.';
const REEL = '<p class="reel"><span>Ici, <b>tout est réel</b> : tu travailles dans Outlook. Garde deux onglets : cette fiche et Courrier.</span> <a class="btn vide" data-a-cote href="https://outlook.cloud.microsoft/mail/" target="_blank" rel="noopener">Ouvrir Courrier ↗</a></p><details class="cote"><summary>🪟 Mettre le cours et Courrier côte à côte</summary><ol class="etapes"><li>Clique sur l’onglet de <b>ce cours</b>, en haut de Chrome.</li><li>'+DROIT+' sur l’onglet de <b>Courrier</b> ▸ <b>Ajouter l’onglet à une nouvelle vue fractionnée</b>.</li><li>Le cours et Courrier s’affichent côte à côte, dans la même fenêtre. Clique dans Courrier pour y travailler.</li></ol></details>';
const OUVRIR = 'Ouvre Courrier : le bouton ci-dessus, ou barre de favoris ▸ <b>Favoris du domaine arcampin.be</b> ▸ <b>Microsoft 365</b> ▸ <b>Courrier</b>.';

/* Le simulateur de l'étape 3 : une Boîte de réception où l'élève fait LUI-MÊME le clic DROIT ▸ Signaler du courrier
   indésirable sur le bon message. Rien ne part au serveur ; la preuve de l'étape porte sur ce qu'il a fait (Vincent, 12/11/2026 :
   « il doit être actif, pas juste cocher »). Menu relevé à l'écran le 12/11. */
const SIM_MSGS = [
  {de:'Secrétariat Campin', adr:'secretariat@arcampin.be', objet:'Horaire de la semaine'},
  {de:'Ton professeur', adr:'prof@arcampin.be', objet:'Ta fiche à compléter'},
  {de:'Méga Promo', adr:'gagnant@mega-promo.biz', objet:'Une console gratuite pour toi !!!', spam:true},
  {de:'Bibliothèque de l’école', adr:'bibliotheque@arcampin.be', objet:'Le livre que tu as réservé est arrivé'}
];
const SIM_MENU = ['Répondre','Répondre à tous','Transférer','—','Supprimer','Archiver','—','Marquer comme non lu','Épingler','—','Signaler du courrier indésirable','Signaler un hameçonnage','Bloquer'];
const SIMULATEUR = '<div class="sim" data-sim aria-label="Simulateur : une Boîte de réception"><div class="sim-dossiers"><button type="button" class="sim-dos on" data-dos="reception">Boîte de réception <b data-n="reception"></b></button><button type="button" class="sim-dos" data-dos="indesirable">Courrier indésirable <b data-n="indesirable"></b></button></div><div class="sim-liste" data-liste></div><div class="sim-menu" data-menu hidden></div><p class="sim-retour" data-retour role="status">Trouve le message douteux, puis '+DROIT+' dessus.</p></div>';
(function(){
  if(typeof document==='undefined') return;   // tests sous Node
  const etat = { indesirable:[], dossier:'reception', vise:null };
  const esc = t => String(t).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const dans = d => SIM_MSGS.map((m,k)=>k).filter(k => d==='indesirable' ? etat.indesirable.includes(k) : !etat.indesirable.includes(k));
  function peint(sim){
    sim.querySelector('[data-n="reception"]').textContent = dans('reception').length;
    sim.querySelector('[data-n="indesirable"]').textContent = dans('indesirable').length;
    sim.querySelectorAll('.sim-dos').forEach(b => b.classList.toggle('on', b.dataset.dos===etat.dossier));
    const l = dans(etat.dossier);
    sim.querySelector('[data-liste]').innerHTML = l.length ? l.map(k => '<div class="sim-msg" tabindex="0" data-k="'+k+'"><b>'+esc(SIM_MSGS[k].de)+'</b> <span class="sim-adr">&lt;'+esc(SIM_MSGS[k].adr)+'&gt;</span><span>'+esc(SIM_MSGS[k].objet)+'</span></div>').join('') : '<p class="sim-vide">Ce dossier est vide.</p>';
  }
  const dit = (sim, t, ok) => { const r = sim.querySelector('[data-retour]'); r.innerHTML = t; r.className = 'sim-retour'+(ok===true?' ok':ok===false?' ko':''); };
  const ferme = sim => { sim.querySelector('[data-menu]').hidden = true; };
  new MutationObserver(() => document.querySelectorAll('[data-sim]:not([data-pret])').forEach(sim => { sim.dataset.pret = 1; peint(sim); })).observe(document.body, {childList:true, subtree:true});
  document.addEventListener('contextmenu', e => {
    const m = e.target.closest && e.target.closest('.sim-msg'); if(!m) return;
    e.preventDefault(); const sim = m.closest('[data-sim]'), menu = sim.querySelector('[data-menu]');
    etat.vise = Number(m.dataset.k);
    menu.innerHTML = SIM_MENU.map(t => t==='—' ? '<hr>' : '<button type="button" data-item="'+t+'">'+t+'</button>').join('');
    const r = sim.getBoundingClientRect();
    menu.hidden = false;   // affiché d'abord, pour connaître sa hauteur : le menu reste entier dans le simulateur
    menu.style.left = Math.max(0, Math.min(e.clientX - r.left, r.width - menu.offsetWidth - 4)) + 'px';
    menu.style.top = Math.max(0, Math.min(e.clientY - r.top, r.height - menu.offsetHeight - 4)) + 'px';
  });
  function ouvreMenuAccessible(msg){
    const r = msg.getBoundingClientRect();
    msg.dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,cancelable:true,clientX:r.left,clientY:r.bottom}));
    msg.closest('[data-sim]').querySelector('[data-item]').focus();
  }
  document.addEventListener('keydown',e=>{
    if(e.target.matches('.sim-msg') && ['Enter',' '].includes(e.key)){ e.preventDefault(); ouvreMenuAccessible(e.target); }
  });
  document.addEventListener('click', e => {
    const sim = e.target.closest && e.target.closest('[data-sim]'); if(!sim) return;
    const dos = e.target.closest('.sim-dos'), item = e.target.closest('[data-item]'), msg = e.target.closest('.sim-msg');
    if(dos){
      ferme(sim); etat.dossier = dos.dataset.dos; peint(sim);
      if(etat.dossier==='indesirable' && etat.indesirable.some(k=>SIM_MSGS[k].spam)){
        dit(sim, 'Tu as retrouvé le message signalé. Réponds à la question sous le simulateur.', true);
        sim.dispatchEvent(new Event('exercice-reussi'));
      }
      return;
    }
    if(item){ ferme(sim); const k = etat.vise, m = SIM_MSGS[k], t = item.dataset.item;
      if(t !== 'Signaler du courrier indésirable'){ dit(sim, 'Pas « '+esc(t)+' » : cherche <b>Signaler du courrier indésirable</b>, en bas du menu.', false); return; }
      if(!m.spam){ dit(sim, 'Attention : ce message vient de <b>@arcampin.be</b>, l’école. Ce n’est pas un spam. Cherche l’autre.', false); return; }
      etat.indesirable.push(k); peint(sim);
      dit(sim, '✅ Signalé ! Le message est parti dans <b>Courrier indésirable</b>. Clique sur ce dossier pour le voir.', true); return; }
    if(msg && matchMedia('(pointer: coarse)').matches){ ouvreMenuAccessible(msg); return; }
    if(msg){ ferme(sim); dit(sim, 'C’est le clic <b>DROIT</b> qu’il faut : le bouton de <b>droite</b> de la souris. Sur un pavé tactile : deux doigts.', false); return; }
    ferme(sim);
  });
})();

const BLOCS = [
 {partie:'A — Le bon outil', titre:'Courriel ou messagerie instantanée ?', min:5,
  veux:'Choisir l’outil qui convient à la personne à qui j’écris.',
  avant:'<table class="lettre"><tr><th></th><th>📧 Le courriel</th><th>💬 La messagerie instantanée (chat)</th></tr><tr><td>Exemples</td><td>Outlook, Gmail</td><td>WhatsApp, Messenger, Snapchat</td></tr><tr><td>Il faut</td><td>une adresse, un objet</td><td>un numéro de téléphone ou un pseudo</td></tr><tr><td>Pour</td><td>un professeur, l’école, un document à envoyer</td><td>une conversation rapide entre amis, un groupe</td></tr><tr><td>Le ton</td><td>poli : je salue et je signe</td><td>plus libre, mais toujours respectueux</td></tr></table>',
  essai:{q:'Tu as une question sur le devoir de sciences. Tu écris à ton professeur. Quel outil ?', choix:[['Un courriel, avec Outlook','Oui : un professeur, l’école, une question sérieuse. Courriel.'],['Un message sur WhatsApp','Non : on n’écrit pas à un professeur sur une messagerie instantanée. Et il n’a pas à avoir ton numéro.'],['Je ne sais pas','Normal : regarde la ligne « Pour » du tableau.']], apres:'<p>Avant d’écrire, une question : <b>à qui</b> j’écris ? Un professeur, l’école : <b>courriel</b>. Des amis, pour aller vite : <b>messagerie instantanée</b>.</p>', suite:'👉 À toi'},
  coince:['« Chat » est un autre mot pour messagerie instantanée : une conversation écrite, en direct.','Un SMS n’est pas une messagerie instantanée par internet, mais il sert à la même chose : une conversation rapide.'],
  scene:{avant:['✉️ 💬','Deux outils attendent ton choix…'],juste:['📬','Bien choisi : chaque message part par le bon outil.'],faux:['📭','Un message s’est trompé de chemin. Relis le tableau.']},
  q:{serveur:true}},
 {partie:'B — Ma boîte de réception', titre:'Lu ou non lu ?', min:5, ensembles:[[1,2,3],[4,5]],
  veux:'Repérer les messages que je n’ai pas encore lus, et garder un message à lire plus tard.',
  avant:REEL,
  gestes:[OUVRIR,'À gauche, clique sur <b>Boîte de réception</b>.','Regarde la liste : un message <b>non lu</b> est en <b>gras</b>, avec une <b>barre bleue</b> à gauche.',DROIT+' sur un message que tu as déjà lu ▸ <b>Marquer comme non lu</b>.','Regarde : il <b>repasse en gras</b>, avec la barre bleue.',DROIT+' sur le même message ▸ <b>Marquer comme lu</b>.'],
  demos:{'4':['nonlu'],'cote 1.2':['cote']},
  vois:'Dans Outlook, ton message est repassé en gras, puis il est redevenu normal.',
  coince:[AIDE_DROIT,'Sans la souris : onglet <b>Accueil</b> ▸ bouton <b>Lu / non lu</b> (l’enveloppe), dans le ruban agrandi. Le ruban tient sur une ligne ? Petite flèche ˅ tout en bas à droite du ruban.','Je ne vois pas « Marquer comme non lu » : fais le clic droit sur le message lui-même, dans la liste, pas dans le volet de lecture.','Tous mes messages sont en gras : tu ne les as pas encore ouverts. Ouvre-en un, puis recommence.'],
  q:{serveur:true}},
 {partie:'B — Ma boîte de réception', titre:'Le spam et le courrier indésirable', min:5, ensembles:[[1,2],[3,4,5]],
  veux:'Savoir où Outlook range les messages douteux, et ne pas me faire avoir.',
  avant:'<aside class="repere"><h3>📮 Le spam</h3><p>Un <b>spam</b>, c’est un message envoyé à des milliers de personnes : publicité, faux cadeau, arnaque. Outlook le range souvent tout seul dans le dossier <b>Courrier indésirable</b>.</p><p>Un spam est arrivé dans ta Boîte de réception ? '+DROIT+' dessus ▸ <b>Signaler du courrier indésirable</b>.</p></aside>',
  gestes:['Dans Courrier, à gauche, clique sur <b>Courrier indésirable</b>. Regarde la liste, n’ouvre rien.','Retourne dans <b>Boîte de réception</b>.','Dans le simulateur ci-dessous, trouve le <b>message douteux</b> : lis l’adresse de chaque expéditeur.',DROIT+' sur ce message ▸ <b>Signaler du courrier indésirable</b>.','Clique sur le dossier <b>Courrier indésirable</b> du simulateur : ton message y est.'],
  extra:SIMULATEUR, exerciceAvantPreuve:"[data-sim]",
  demos:{'4':['signaler']},
  vois:'Dans le simulateur, le message douteux est dans Courrier indésirable.',
  coince:[AIDE_DROIT,'Les mêmes boutons sont dans le ruban : onglet <b>Accueil</b> ▸ groupe Signaler ▸ <b>Signaler du courrier indésirable</b> ou <b>Signaler un hameçonnage</b>.','Je ne vois pas Courrier indésirable : dans la colonne des dossiers, à gauche, sous Éléments supprimés. Si la colonne est repliée, clique sur les trois traits ☰ en haut à gauche.','Un message de mon professeur est dans Courrier indésirable : ne fais rien, montre-le-lui à la fin du cours.'],
  scene:{avant:['📥','Un message douteux traîne dans la boîte…'],juste:['🧹','Signalé : la boîte de réception est propre.'],faux:['📥','Le message douteux est toujours là. Regarde le simulateur.']},
  q:{serveur:true}},
 {partie:'B — Ma boîte de réception', titre:'Le message qui veut mon mot de passe', min:5,
  veux:'Reconnaître un message piège qui veut voler mon compte : on l’appelle l’hameçonnage.',
  avant:'<aside class="repere exemple"><h3>👀 Un exemple</h3>'+carteMail('De : Microsoft Sécurité <securite@micros0ft-compte.com> · Objet : Ton compte sera bloqué ce soir ! · Texte : Clique ici et tape ton mot de passe pour garder ton compte.')+'<p>Lis l’<b>adresse</b> lettre par lettre. Puis lis ce que le message te <b>demande</b>.</p></aside>',
  essai:{q:'Ce message vient-il vraiment de Microsoft ?', choix:[['Oui, c’est écrit Microsoft','Attention : n’importe qui peut écrire « Microsoft » comme nom. Regarde l’adresse.'],['Non, c’est un piège','Bien vu.'],['Je ne sais pas','Normal : voici comment on décide.']], apres:'<p><b>① L’adresse :</b> micros<b>0</b>ft, avec un <b>zéro</b> à la place du o. Ce n’est pas Microsoft.</p><p><b>② La demande :</b> ton mot de passe, et vite. Personne de sérieux ne demande ton mot de passe par message.</p><p><b>Donc :</b> je ne clique pas, je le signale ('+DROIT+' ▸ <b>Signaler un hameçonnage</b>), et je le montre à mon professeur.</p>', suite:'👉 À toi'},
  coince:['L’hameçonnage, c’est comme la pêche : le message est l’hameçon, ton mot de passe est le poisson.','J’ai déjà cliqué et tapé mon mot de passe : préviens ton professeur tout de suite, il faut le changer.'],
  scene:{avant:['🎣','Un hameçon traîne dans la boîte…'],juste:['🛡️','Piège évité : ton mot de passe reste à l’abri.'],faux:['🐟','Mordu ! Relis l’exemple, puis réessaie.']},
  q:{serveur:true}},
 {partie:'C — Écrire à plusieurs', titre:'Cc ou Cci ?', min:5,
  veux:'Choisir la bonne ligne quand j’écris à plusieurs personnes.',
  avant:'<table class="lettre"><tr><th>Ligne</th><th>Qui la voit ?</th><th>Quand ?</th></tr><tr><td><b>À</b></td><td>tout le monde</td><td>la personne à qui j’écris</td></tr><tr><td><b>Cc</b> : copie</td><td>tout le monde</td><td>quelqu’un qui doit être au courant (un professeur, un parent)</td></tr><tr><td><b>Cci</b> : copie cachée</td><td><b>personne d’autre</b></td><td>beaucoup de destinataires qui ne se connaissent pas : leurs adresses restent cachées</td></tr></table>',
  essai:{q:'Ton club écrit à 40 parents qui ne se connaissent pas. Où mettre leurs adresses ?', choix:[['Dans Cc','Non : chaque parent verrait les 39 autres adresses.'],['Dans Cci','Oui : chacun reçoit le message, personne ne voit les adresses des autres.'],['Je ne sais pas','Normal : regarde la colonne « Qui la voit ? ».']], apres:'<p>Une adresse est personnelle. Écrire à beaucoup de monde : <b>Cci</b>, et ma propre adresse dans <b>À</b>.</p>', suite:'👉 À toi'},
  coince:['« Cci » veut dire « copie carbone invisible ». En anglais : Bcc.'],
  scene:{avant:['👥','Plusieurs personnes attendent le message…'],juste:['📨','Chacun reçoit le message sur la bonne ligne.'],faux:['🤔','Pas encore : relis le tableau des trois lignes.']},
  q:{serveur:true}},
 {partie:'C — Écrire à plusieurs', titre:'Écrire un message en copie cachée', min:5, ensembles:[[1,2],[3,4,5]],
  veux:'Préparer un vrai message pour deux camarades, sans qu’ils voient l’adresse l’un de l’autre.',
  avant:REEL,
  gestes:[OUVRIR,'Clique sur le bouton bleu <b>Nouveau message</b> (touche N).','Dans <b>À</b>, tape ton propre nom ▸ clique sur la ligne qui finit par <b>@arcampin.be</b>.','Au bout de la ligne À, à droite, clique sur <b>Cci</b> : une nouvelle ligne apparaît.','Dans <b>Cci</b>, tape le nom d’un camarade ▸ sa ligne en @arcampin.be. Puis un deuxième camarade.',{geste:'Dans <b>Ajouter un objet</b>, tape : Essai de copie cachée.',attention:'⚠️ N’envoie pas encore : tu écris le message au bloc suivant.'}],
  vois:'Dans Outlook, avant d’envoyer : ton adresse dans À, tes deux camarades dans Cci, l’objet « Essai de copie cachée ».',
  demos:{'4':['cci'],'cote 1.2':['cote']},
  coince:['Je ne vois pas Cci : il est au bout de la ligne À, à droite. Clique dans la ligne À d’abord.','Outlook propose plusieurs lignes : choisis celle qui finit par @arcampin.be. Évite la ligne marquée « Externe ».'],
  q:{serveur:true}},
 {partie:'C — Écrire à plusieurs', titre:'Envoyer et vérifier avec un camarade', min:4, ensembles:[[1,2],[3,4]],
  veux:'Envoyer mon message, puis vérifier avec un camarade que la copie cachée a marché.',
  gestes:['Dans le <b>corps</b> : « Bonjour, ceci est un essai de copie cachée. », puis ton prénom.','Clique sur <b>Envoyer</b>.','À gauche, <b>Éléments envoyés</b> ▸ ouvre ton message.','Demande à un de tes deux camarades d’ouvrir ton message chez lui : <b>voit-il l’adresse de l’autre</b> ?'],
  vois:'Dans Outlook, ton message est dans Éléments envoyés : ton adresse dans À, tes deux camarades dans Cci.', stop:true,
  coince:['Mon camarade n’a rien reçu : vérifie ensemble son adresse, lettre par lettre, dans ton message envoyé.','Mon message est dans Brouillons : il n’est pas parti. Ouvre-le, puis Envoyer.'],
  q:{serveur:true}},
 {partie:'C — Écrire à plusieurs', titre:'La nétiquette et les émoticônes', min:5,
  veux:'Connaître les règles de politesse d’internet : la nétiquette.',
  avant:'<aside class="repere"><h3>🤝 La nétiquette</h3><ul><li>Je <b>salue</b> et je <b>signe</b>.</li><li>J’écris en minuscules : TOUT EN MAJUSCULES, c’est <b>crier</b>.</li><li>Les <b>émoticônes</b> 🙂 😂 : avec mes amis, oui ; dans un courriel à un professeur, non.</li><li>Je <b>relis</b> avant d’envoyer : un message envoyé ne se reprend pas.</li><li>Je ne transfère pas le message de quelqu’un sans son accord, et jamais un message pour se moquer.</li></ul></aside>',
  essai:{q:'Un courriel à ton professeur finit par « MERCI ENCORE 😂😂😂 ». Bonne idée ?', choix:[['Oui, c’est gentil','L’intention est gentille, mais les majuscules crient et les émoticônes sont pour les amis.'],['Non','Bien vu : « Merci, » puis ta signature suffit.'],['Je ne sais pas','Normal : relis la règle des majuscules et celle des émoticônes.']], apres:'<p>À un professeur : « <b>Merci,</b> », puis mon prénom, mon nom et ma classe.</p>', suite:'👉 À toi'},
  coince:['« Nétiquette » : le mot vient de « net » (internet) et « étiquette » (les règles de politesse).'],
  scene:{avant:['💬','Un message est prêt à partir…'],juste:['🤝','Message poli : il sera bien reçu.'],faux:['😬','Aïe : regarde encore l’encadré, puis réessaie.']},
  q:{serveur:true}},
 {partie:'D — Je quitte mon poste', titre:'Verrouiller ou se déconnecter ?', min:5, ensembles:[[1,2],[3,4]],
  veux:'Que personne n’utilise mon compte quand je quitte mon ordinateur.',
  avant:'<table class="lettre"><tr><th>Quand ?</th><th>Je fais</th><th>Le chemin</th></tr><tr><td>Une <b>pause</b> : je me lève quelques minutes</td><td>🔒 Je <b>verrouille</b></td><td><b>Ctrl + Alt + Delete</b> ▸ <b>Verrouiller</b> (ou touche Windows ⊞ + L)</td></tr><tr><td>La <b>fin de l’heure</b> de cours</td><td>🚪 Je me <b>déconnecte</b></td><td>Touche Windows ⊞ ▸ clic sur <b>mon nom</b>, en bas à gauche du menu ▸ <b>Se déconnecter</b> (ou <b>Ctrl + Alt + Delete</b> ▸ <b>Se déconnecter</b>)</td></tr></table><p>Sinon, l’élève suivant arrive dans <b>ma</b> session : mes courriels, mon Drive, en mon nom.</p>',
  gestes:['Appuie en même temps sur <b>Ctrl + Alt + Delete</b>.','Clique sur <b>Verrouiller</b> : l’écran de verrouillage s’affiche.','Appuie sur une touche, tape ton mot de passe, puis <b>Enter</b>.','Tu <b>retrouves cette fiche</b>, ouverte : rien n’est perdu.','Retiens : à la fin de l’heure, touche Windows ⊞ ▸ ton nom (en bas à gauche du menu) ▸ <b>Se déconnecter</b>.'],
  vois:'Ton poste s’est verrouillé, puis tu as retrouvé cette fiche, ouverte.',
  coince:['Le bouton ⏻ du menu Démarrer propose Verrouiller, Arrêter, Redémarrer : pas « Se déconnecter ». Pour te déconnecter, clique sur ton nom, en bas à gauche du menu. N’arrête pas l’ordinateur.','Ctrl + Alt + Delete : trois touches en même temps. Garde Ctrl et Alt enfoncées, puis appuie sur Delete.','Mon mot de passe ne passe pas : vérifie que Caps Lock est éteint.'],
  scene:{avant:['🔓','Ton poste est ouvert…'],juste:['🔒','Poste protégé : personne n’entre dans ton compte.'],faux:['🔓','Le poste est toujours ouvert. Relis le tableau.']},
  q:{serveur:true}},
 {partie:'D — Je quitte mon poste', titre:'Et sur l’ordinateur de quelqu’un d’autre ?', min:5,
  veux:'Ne laisser aucune trace de mon compte sur un ordinateur partagé : chez un ami, à la bibliothèque.',
  avant:'<aside class="repere"><h3>🏫 À l’école</h3><p>Ton profil Chrome est à toi. Chrome propose d’enregistrer ton mot de passe ? <b>Enregistre-le</b> : Chrome le garde pour toi, et ta session Windows le protège. Microsoft demande « <b>Rester connecté ?</b> » : clique sur <b>Oui</b>. <b>Ne te déconnecte pas d’Outlook</b> : tu serais déconnecté de tout (Drive, Word…). En fin d’heure, tu te déconnectes de <b>Windows</b>.</p></aside><aside class="repere"><h3>🏠 Sur l’ordinateur de quelqu’un d’autre</h3><ul><li>Avant de partir : dans Courrier, clique sur <b>le rond de ton compte</b> (tes initiales), en haut à droite ▸ <b>Se déconnecter</b>, en haut à droite du panneau qui s’ouvre.</li><li>Microsoft demande « <b>Rester connecté ?</b> » : clique sur <b>Non</b>.</li><li>Puis ferme <b>toutes</b> les fenêtres de Chrome.</li></ul></aside>',
  essai:{q:'À la bibliothèque, tu as lu tes courriels. Tu fermes juste l’onglet et tu pars. Ton compte est-il protégé ?', choix:[['Oui, l’onglet est fermé','Non : le compte reste souvent connecté. Le suivant rouvre Courrier… et lit tes messages.'],['Non','Bien vu : il faut se déconnecter avant de partir.'],['Je ne sais pas','Normal : relis le deuxième encadré.']], apres:'<p>Fermer un onglet ne déconnecte pas. Sur un ordinateur partagé : <b>Se déconnecter</b>, puis fermer Chrome.</p>', suite:'👉 À toi'},
  coince:['Le rond de ton compte : en haut à droite de Courrier, avec tes initiales ou ta photo.'],
  scene:{avant:['💻','Tu es sur l’ordinateur de quelqu’un d’autre…'],juste:['👋','Tu repars sans rien laisser derrière toi.'],faux:['🕵️','Tu as laissé une trace sur cet ordinateur. Relis l’encadré.']},
  q:{serveur:true}}
];

/* L'auto-évaluation de fin de cours (grille « Moi » du moteur) : une question simple par critère de la grille
   (le critère est rappelé sous la question, intitulé exact)
   « Communication et collaboration », quatre phrases propres à la question. A = je vais plus loin que demandé,
   B = je fais seul ce qui est demandé, C = avec de l'aide ou pas à chaque fois, D = pas encore. Non cotée. */
const GRILLE = {
  intro: '<p><b>Avant de partir : où en es-tu ?</b> Quatre questions. Pour chacune, lis les quatre phrases, de A à D, et clique sur celle qui te ressemble le plus. Ce n’est pas coté : ta réponse t’aide à voir ce qu’il te reste à travailler, et ton professeur voit où t’aider. ★ = le plus important.</p>',
  niveaux: { A:'', B:'', C:'', D:'' },
  criteres: [
    { n:'1. Sais-tu choisir entre le courriel et la messagerie instantanée (chat) ?', inc:false, regarde:'Critère : Choix et usage des outils de communication',
      A:'Je choisis le bon outil selon la personne et la situation, et je trouve moi-même des exemples.',
      B:'Je choisis le bon outil selon la personne à qui j’écris.',
      C:'J’hésite encore dans certaines situations.',
      D:'Je ne vois pas encore la différence.' },
    { n:'2. Respectes-tu les autres quand tu écris ?', inc:true, regarde:'Critère : Respect du cadre éthique, juridique et relationnel',
      A:'J’applique la nétiquette et la copie cachée (Cci), et j’explique en quoi elles protègent les autres.',
      B:'J’applique la nétiquette, et je mets les adresses en Cci quand j’écris à plusieurs personnes.',
      C:'Je connais ces règles, mais je ne les applique pas toujours.',
      D:'Je ne connais pas encore ces règles.' },
    { n:'3. Ton message en copie cachée est-il bien arrivé ?', inc:true, regarde:'Critère : Collaboration et efficacité de la communication',
      A:'Mon message est arrivé, j’ai vérifié avec mon camarade, et j’ai aidé quelqu’un d’autre à réussir le sien.',
      B:'Mon message est arrivé, et j’ai vérifié avec mon camarade qu’il ne voit pas l’autre adresse.',
      C:'Mon message est parti, mais je n’ai pas vérifié, ou une adresse était visible.',
      D:'Je n’ai pas réussi à l’envoyer.' },
    { n:'4. Sais-tu expliquer comment tu protèges ton compte ?', inc:false, regarde:'Critère : Explicitation de la démarche numérique',
      A:'J’explique mes précautions (mail piège, verrouiller, se déconnecter) et ce qui pourrait arriver sans elles.',
      B:'J’explique quoi faire devant un mail qui demande mon mot de passe, et quand verrouiller ou me déconnecter.',
      C:'Je connais les gestes, sans savoir les expliquer.',
      D:'Je ne sais pas encore quoi faire.' },
  ]
};
const FIN = {
  titre:'Bravo : tu sais communiquer en ligne sans risque',
  bulle:'Parcours terminé !',
  texte:'Le bon outil, une boîte bien rangée, les pièges repérés, la copie cachée, la nétiquette, un poste fermé derrière toi.',
  revision:{titre:'Bien communiquer en ligne — je révise ↗', texte:'Un quiz de 5 questions, 15 cartes, et ta fiche de révision à imprimer.', url:'https://root75.github.io/campin-public/messagerie-3/'},
  citation:{texte:'Il faut tourner sa langue sept fois dans sa bouche avant de parler.', auteur:'Proverbe français', source:'Proverbe', lien:'Un message aussi : je le relis avant de l’envoyer.'},
  plus:'À la fin de l’heure : touche Windows ⊞ ▸ ton nom (en bas à gauche du menu) ▸ Se déconnecter. En attendant, si ton professeur te le propose, deviens aidant : va voir un camarade qui a sonné la cloche 🔔, explique avec des mots, ne touche pas sa souris.',
  lien:'<a href="https://root75.github.io/campin-public/messagerie-3/" target="_blank" rel="noopener">la page « Bien communiquer en ligne »</a>'
};

/* Un but par vue, en titre, puis les gestes (Vincent, 30/11 et 01/12/2026 : « d'abord dire "passe à la page suivante",
   puis le comment »). Les gestes d'un même but sont regroupés sur une vue (« ensembles » de chaque bloc) : un seul
   bouton « C'est fait » pour le groupe. Les cases et leurs clés « bloc.rang » ne changent pas.
   Clé = « bloc.rang » de la PREMIÈRE case de la vue. Du texte seul, sans point final, à l'impératif. */
const BUTS = {
  '2.1': 'Repère les messages non lus dans ta boîte',
  '2.4': 'Garde un message à lire plus tard',
  '2.6': 'Remets ce message comme lu',

  '3.1': 'Va voir où Outlook range les messages douteux',
  '3.3': 'Signale un message douteux, dans le simulateur',

  '6.1': 'Ouvre un nouveau message',
  '6.3': 'Mets-toi en À et deux camarades en copie cachée',
  '6.6': 'Donne un objet à ton message',

  '7.1': 'Écris ton message, puis envoie-le',
  '7.3': 'Vérifie que la copie cachée a marché',

  '9.1': 'Verrouille ton ordinateur',
  '9.3': 'Rouvre ta session',
  '9.5': 'Retiens le geste de la fin de l’heure'
};
Object.keys(BUTS).forEach(cle => {
  const [bloc, rang] = cle.split('.').map(Number), G = BLOCS[bloc - 1].gestes, g = G[rang - 1];
  G[rang - 1] = Object.assign(typeof g === 'string' ? { geste: g } : g, { but: BUTS[cle] });
});

if(typeof module!=='undefined') module.exports = { BLOCS, FIN, GRILLE, COURS };
