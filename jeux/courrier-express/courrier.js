/* Exercice local. Les noms et les messages sont fictifs, aucune saisie libre ni requête. */
'use strict';
const zone = document.getElementById('mission');
const actions = [
  {
    titre:'Une invitation à garder', notion:'Choisir le canal',
    contexte:'<b>Le stand de jeux ouvre vendredi à 14 h en salle 12.</b><p>Les deux équipes ont besoin d’une invitation avec un objet, facile à retrouver la semaine prochaine.</p>',
    demande:'Comment leur annoncer le rendez-vous ?',
    choix:['Un courriel avec un objet précis','Un message instantané « RDV là-bas »','Une annonce orale pendant la pause'],
    raison:'Un courriel avec un objet précis laisse une trace facile à retrouver. Une discussion instantanée convient pour un échange rapide.'
  },
  {
    titre:'Une drôle de pièce jointe', notion:'Repérer un piège',
    contexte:'<p><b>● Non lu</b> Bureau du festival</p><p><b>Objet</b> URGENT · Places gratuites</p><p>Ouvre vite le fichier et donne ton mot de passe pour réserver !</p><p>📎 places.zip</p>',
    demande:'Ce fichier était inattendu. Que fais-tu ?',
    choix:['Je laisse le fichier fermé et je vérifie auprès du professeur.','J’ouvre, car le nom du festival est correct.','Je transfère le message à mon groupe pour qu’il teste.'],
    raison:'« Non lu » indique seulement que le message est marqué comme tel. L’urgence et la demande de mot de passe alertent. Vérifie en classe, sans relayer le message.'
  },
  {
    titre:'Deux invités, une seule adresse visible', notion:'Utiliser À, Cc et Cci',
    contexte:'<p><b>Objet</b> Festival des jeux · Vendredi à 14 h</p><p>Bonjour, le stand ouvre à 14 h en salle 12. Merci de confirmer ta présence. À vendredi !</p>',
    demande:'Place ta propre adresse dans À. Envoie une copie à Lina et à Noé en cachant leurs adresses l’une à l’autre.',
    personnes:['Moi','Lina','Noé'],
    raison:'À et Cc sont visibles. Ici, Lina et Noé doivent chacun recevoir le mail en Cci. Ils ne voient pas l’adresse de l’autre.'
  },
  {
    titre:'Le mail est-il parti ?', notion:'Contrôler l’envoi',
    contexte:'<p><b>Brouillons (1)</b></p><p>Festival des jeux · Vendredi à 14 h</p><p><b>Éléments envoyés (0)</b></p>',
    demande:'Tu viens de fermer ton invitation sans cliquer sur Envoyer. Comment la faire partir une seule fois ?',
    choix:['Je rouvre le brouillon, je relis, j’envoie et je regarde dans Éléments envoyés.','Je rafraîchis la boîte de réception.','Je crée deux nouvelles invitations, au cas où.'],
    raison:'Le brouillon est un message en attente. Après l’envoi, cherche l’objet dans Éléments envoyés. Cela ne garantit pas la lecture.'
  },
  {
    titre:'Le dernier message', notion:'Respecter les autres et fermer sa session',
    contexte:'<p><b>De</b> Lina</p><p>Je ne peux pas venir vendredi. Désolée !</p>',
    demande:'Le cours se termine. Un autre élève va utiliser ton PC. Que fais-tu ?',
    choix:['Je réponds à Lina « Merci de prévenir ! » et je me déconnecte.','Je publie son message dans le groupe et je ferme l’onglet.','Je réponds « TANT PIS !!! » puis je verrouille le PC.'],
    raison:'Réponds avec respect et garde sa réponse privée. Pour une courte absence, verrouille. En quittant le poste partagé, déconnecte-toi.'
  }
];
function melange(liste) {
  const copie = [...liste];
  for(let i=copie.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1));
    [copie[i],copie[j]]=[copie[j],copie[i]];
  }
  return copie;
}
const reussites = new Map();
let ordre = actions, rang = 0;
function bouton(texte, suite, classe='principal') {
  const b = document.createElement('button');
  b.type='button'; b.className=classe; b.textContent=texte;
  b.addEventListener('click',suite);
  return b;
}
function apercu(form) {
  const boite = zone.querySelector('article');
  const ligne = champ => [...form.querySelectorAll('select')].filter(s=>s.value===champ).map(s=>s.name).join(', ') || '—';
  const visible = form.elements.Lina.value !== 'Absent';
  boite.innerHTML = visible
    ? '<small>Ce que reçoit Lina</small><p><b>À</b> '+ligne('À')+'</p><p><b>Cc</b> '+ligne('Cc')+'</p><p>Festival des jeux · Vendredi à 14 h</p>'
    : '<small>Boîte de Lina</small><p>Aucun message reçu.</p>';
}
function affiche(){
  const m=ordre[rang];
  document.getElementById('compteur').textContent=m?'Mission '+(rang+1)+' / '+ordre.length:'Bilan';
  document.getElementById('avance').innerHTML=ordre.map((_,i)=>'<i class="'+(i<rang?'fait':i===rang?'actif':'')+'"></i>').join('');
  if(!m) return bilan();
  zone.innerHTML='<h2 id="titre" tabindex="-1">'+m.titre+'</h2><article>'+m.contexte+'</article><p>'+m.demande+'</p>';
  zone.querySelector('h2').focus();
  function valide(bon){
    if(reussites.has(m)) return;
    reussites.set(m,bon);
    zone.querySelectorAll('button,select').forEach(el=>el.disabled=true);
    const retour=document.createElement('div');
    retour.setAttribute('tabindex','-1');
    retour.className='feedback'+(bon?' succes':'');
    retour.textContent=(bon?'Bien joué ! ':'À revoir. ')+m.raison;
    zone.append(retour,bouton(rang+1===ordre.length?'Voir mon bilan':'Mission suivante',()=>{rang++;affiche()}));
    retour.focus();
    if(m.personnes) zone.querySelector('article').scrollIntoView({block:'nearest'});
  }
  if(m.personnes){
    const form=document.createElement('form');
    m.personnes.forEach(nom=>{
      const ligne=document.createElement('label');
      ligne.className='ligne';
      ligne.textContent=nom;
      const s=document.createElement('select');
      s.name=nom; s.required=true;
      s.add(new Option('Choisir…',''));
      for(const valeur of ['À','Cc','Cci','Absent']) s.add(new Option(valeur,valeur));
      ligne.append(s);form.append(ligne);
    });
    const envoi=document.createElement('button');
    envoi.className='principal';envoi.textContent='Simuler l’envoi et voir la boîte de Lina';
    form.append(envoi);
    form.addEventListener('submit',e=>{
      e.preventDefault();
      apercu(form);
      valide(form.elements.Moi.value==='À' && form.elements.Lina.value==='Cci' && form.elements['Noé'].value==='Cci');
    });
    zone.append(form);
  } else {
    const liste=document.createElement('div'); liste.className='choix';
    for(const texte of melange(m.choix)){
      const b=bouton(texte,()=>{b.className='choisi';valide(texte===m.choix[0])},'');
      liste.append(b);
    }
    zone.append(liste);
  }
}
function bilan(){
  const erreurs=actions.filter(m=>!reussites.get(m));
  zone.innerHTML='<h2 id="titre" tabindex="-1">'+(5-erreurs.length)+' / 5 · Mon bilan</h2>'+
    '<p>Entraînement sur ce poste. Ton résultat reste ici jusqu’à la fermeture ou au rechargement de la page.</p>'+
    '<ul>'+actions.map(m=>'<li>'+(reussites.get(m)?'Réussi · ':'À revoir · ')+m.notion+'</li>').join('')+'</ul>'+
    '<article><b>À deux</b> Explique pourquoi Lina reçoit le message sans voir Noé. Ton camarade explique comment vérifier l’envoi. Seul ? Dis les deux réponses à voix basse.</article>'+
    '<details><summary>Avec le professeur · Dans Outlook</summary><p>Attends son feu vert. Écris à ta propre adresse scolaire avec le professeur en Cci. Mets « Festival des jeux » en objet. Indique poliment le rendez-vous du vendredi à 14 h en salle 12, puis signe. Vérifie le destinataire avant l’envoi. Retrouve ton message dans Éléments envoyés.</p></details>'+
    '<details><summary>Prochaine mission · Dans Drive</summary><p>Rappelle-toi le rendez-vous du vendredi à 14 h en salle 12. Retrouve ta farde Activités Info 2026-2027. Crée un document d’essai « Invitation » avec le lieu et l’heure. Fais-en une copie « Test ». Change la salle dans la copie et vérifie que l’original est intact. Montre la différence à ton voisin.</p></details>';
  function rejoue(liste){ordre=liste;rang=0;liste.forEach(m=>reussites.delete(m));affiche()}
  if(erreurs.length) zone.append(bouton('Reprendre mes erreurs',()=>rejoue(erreurs)));
  zone.append(bouton('Rejouer les cinq missions',()=>rejoue(actions),''));
  zone.querySelector('h2').focus();
}
affiche();
