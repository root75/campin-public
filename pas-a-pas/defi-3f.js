// Courtes missions intégrées à la fiche. Pas de compte, de classement ni d'envoi de score.
(() => {
  const script = document.currentScript;
  const cours = script?.dataset.lecon;
  const jeu = {'python-carte-voeux':'carte','labo-07':'pc','labo-07-revision':'pc',
    'moteur-du-jeu':'saut','labo-08':'grille'}[cours];
  if (!jeu || document.getElementById('defi-3f')) return;
  const host = document.createElement('section');
  host.id = 'defi-3f';
  host.setAttribute('aria-label','Défi du cours');
  const entete = document.querySelector('.page .entete');
  if (entete) entete.after(host);
  else script.before(host);
  const root = host.attachShadow({mode:'open'});
  const missions = {
    carte: {
      titre:'Le robot imprimeur', but:'Imprime six étoiles sur la carte.',
      code:'n = input()    # tu tapes 3\nprint("★" * (n + n))',
      question:'Quelle ligne de départ évite une erreur et donne le bon nombre ?',
      choix:['n = input()', 'n = int(input())', 'n = 6'], bon:1,
      essais:['Avec du texte, n + n donne « 33 ». Python ne peut pas multiplier deux textes.',
        '3 + 3 donne bien 6.','Avec 6 + 6, le robot imprime douze étoiles.'],
      indice:'Demande à ton binôme ce que renvoie input(). Quelle opération change du texte en nombre ?',
      suite:'Ton binôme tape 4 à la place du 3. Combien d’étoiles prévois-tu ?',
      options:['44','4','8'], reponse:2, aide:'Le robot additionne deux fois la valeur convertie.',
      preuve:'Dans Thonny, crée une bordure avec un autre symbole. Ton binôme prédit la longueur avant que tu exécutes.'
    },
    pc: {
      titre:'Sauvetage au labo', but:'Libère assez de place pour sauvegarder le jeu de la classe.',
      code:'SSD   7 Go libres sur 100 Go\nRAM   4 Go disponibles',
      question:'Le projet pèse 10 Go. Quel geste suffit à le sauvegarder sur ce SSD ?',
      choix:['Fermer 3 onglets','Ajouter 4 Go de RAM','Déplacer 5 Go de vidéos sur un autre disque'], bon:2,
      essais:['Les onglets libèrent surtout de la mémoire de travail. Le SSD a encore 7 Go libres.',
        'La RAM augmente. Le SSD n’a toujours que 7 Go libres.','Tu obtiens 12 Go libres sur le SSD.'],
      indice:'Demande à ton binôme où reste le fichier quand on éteint le PC. Vérifiez le nom du support.',
      suite:'Le projet de 10 Go est sauvegardé. Quelle place reste libre sur le SSD ?',
      options:['2 Go','5 Go','12 Go'], reponse:0, aide:'Pars des 12 Go disponibles, puis retire le poids du projet.',
      preuve:'Montre sur un schéma le composant à vérifier si le PC ralentit avec vingt onglets. Explique comment tester ton idée.'
    },
    saut: {
      titre:'Atterrissage de précision', but:'Pose le robot sur la plateforme sans traverser le sol.',
      code:'Hauteur = 5    Vitesse = −7\nSol = 0',
      question:'La prochaine hauteur calculée vaut −2. Quelle règle protège aussi les chutes rapides ?',
      choix:['Si y ≤ 0, mettre y et vitesse à 0','Si y = 0, arrêter la chute','Toujours ajouter 2 à y'], bon:0,
      essais:['Le robot rejoint le sol et sa vitesse s’annule.','Il est déjà passé de 5 à −2 sans atteindre exactement 0.',
        'Avec cette chute, cela marche par hasard. Essaie une vitesse de −9.'],
      indice:'Dessinez ensemble une flèche de 5 à −2. Demande à ton binôme à quelles hauteurs il faut intervenir.',
      suite:'Il repart de 5 avec une vitesse de −9. Quelle hauteur donnerait le calcul avant la correction ?',
      options:['0','−4','4'], reponse:1, aide:'Additionne la hauteur et la vitesse avant de replacer le robot au sol.',
      preuve:'Dans TurboWarp, teste une chute lente puis une chute rapide. Montre à ton binôme la valeur finale de y.'
    },
    grille: {
      titre:'Le pont manquant', but:'Rejoins le drapeau en complétant le chemin dans le tableur.',
      code:'     A  B  C  D  E\n 1   ·  ·  ·  ·  ·\n 2   ▶  ■  ?  ■  ⚑',
      question:'Dans quelle cellule placer la tuile manquante ?',
      choix:['B2','C2','C1'], bon:1,
      essais:['B2 contient déjà un morceau du pont.','La colonne C croise la ligne 2 au milieu du pont.','La ligne 1 passe au-dessus du pont.'],
      indice:'Demande à ton binôme de nommer la colonne. Repère toi-même la ligne.',
      suite:'Recopie le pont entier trois lignes plus bas. Où arrive la tuile que tu as ajoutée ?',
      options:['F2','C3','C5'], reponse:2, aide:'La colonne ne change pas. Avance de trois lignes à partir de la ligne 2.',
      preuve:'Crée un second chemin dans ta feuille. Ton binôme doit pouvoir le reconstruire avec tes adresses de cellules.'
    }
  };
  const m=missions[jeu];
  const cle='campin-defi-v1-'+cours;
  let etape=0, erreur=false;
  try { if (sessionStorage.getItem(cle)==='fini') etape=2; } catch {}
  root.innerHTML=`
    <style>
      :host{display:block;margin:14px auto;max-width:950px;color:#142942;font:16px/1.45 system-ui,sans-serif}
      *{box-sizing:border-box}details{border:1px solid #b1cfc7;background:#f9fffc;border-radius:16px;overflow:hidden}
      summary{cursor:pointer;padding:14px 18px;font-weight:750;background:#14324a;color:white}
      summary span{color:#8cf0cd;margin-right:10px;font-size:.85em;letter-spacing:.055em}
      article{display:grid;grid-template-columns:minmax(200px,34%) 1fr;gap:20px;padding:18px}
      figure{margin:0;background:#14324a;color:white;border-radius:12px;align-self:start;overflow:hidden}
      svg{display:block;width:100%;background:#204963}pre{margin:0;padding:14px;white-space:pre-wrap;font:600 14px/1.6 monospace;color:#d9fff3}
      h3,p{margin:0 0 9px}h3{font-size:1.16em}button{font:inherit;font-weight:650;cursor:pointer;border:1px solid #82aea3;border-radius:9px;background:white;color:#133348;text-align:left;padding:9px 13px}
      button:hover{background:#e2f6ec}button:focus-visible,summary:focus-visible{outline:3px solid #ea8c18;outline-offset:-3px}
      footer{display:flex;flex-wrap:wrap;gap:8px}#retour:not(:empty){border-left:4px solid #d88b22;padding:7px 12px;background:#fff2d6;margin:11px 0}
      small{display:block;margin:10px 0;color:#315565}#suivant{background:#086a57;color:white}#indice{border:0;background:transparent;text-decoration:underline}
      @media(max-width:610px){article{grid-template-columns:1fr;gap:12px;padding:12px}svg{max-height:110px}pre{padding:10px}}
      #fil{border-left:4px solid #08715d;padding:9px 14px;background:#edf8f3;margin-bottom:8px}
      #fil strong{display:block;color:#07634e;font-size:13px;letter-spacing:.04em}
      #fil div{font-weight:700;margin-top:3px}
      @media print{:host{display:none}}
    </style>
    <div id="fil"><strong>FESTIVAL DES JEUX</strong><span></span><div aria-live="polite"></div></div>
    <details><summary><span></span>${m.titre}</summary><article>
      <figure><svg viewBox="0 0 280 148" aria-hidden="true"></svg><pre></pre></figure>
      <div><h3 tabindex="-1"></h3><p></p><footer></footer><div id="retour" role="status"></div>
      <small></small><button id="indice" hidden>Un indice à deux</button></div>
    </article></details>`;
  const el=q=>root.querySelector(q);
  const fil=el('#fil span'), travail=el('#fil div');
  fil.textContent={
    carte:'Ton message accueillera les joueurs. Choisis ce qui change à chaque partie.',
    pc:'Prépare le poste qui fera tourner le jeu. Quel indice prouve ton diagnostic ?',
    saut:'Ton niveau prend vie. Transforme une règle de déplacement en test.',
    grille:'Trace le niveau que ton héros devra traverser. Un autre joueur peut-il suivre ton chemin ?'
  }[jeu];
  function repere(moment){
    const atelier=moment?.type==='atelier' && Array.isArray(moment.blocs);
    const texte=atelier ? moment.titre || '' : '';
    const titre=!texte || /^(À toi|En binôme|Ensemble) · /.test(texte) ? texte :
      (/binôme|tournoi/i.test(texte)?'En binôme · ':'À toi · ')+texte;
    if(travail.textContent!==titre)travail.textContent=titre;
    // Le simulateur a du sens après la première chute. La preuve finale reste individuelle.
    const bloc={saut:3,carte:1,grille:1,pc:1}[jeu];
    const visible=!moment?.type || (atelier && moment.blocs[0]<=bloc && bloc<=moment.blocs[1]);
    el('details').hidden=!visible;
    if(!visible)el('details').open=false;
  }
  host.addEventListener('campin-moment',evt=>repere(evt.detail));
  function scene() {
    const ok=etape>0, fini=etape===2;
    const decal=jeu==='saut'&&!ok? -48:0;
    const robot=`<g transform="translate(36 ${60+decal})"><path d="M22 0v12" stroke="#7eeac9" stroke-width="4"/><circle cx="22" cy="3" r="4" fill="#ffbf5d"/><rect y="11" width="46" height="35" rx="8" fill="#ffbf5d"/><rect x="7" y="18" width="32" height="16" rx="6" fill="#14324a"/><path d="M16 23v6m12-6v6" stroke="white" stroke-width="4"/><path d="M10 46v8m26-8v8" stroke="#ffbf5d" stroke-width="8"/></g>`;
    const decor=`<path d="M0 114H280" stroke="#72e5be" stroke-width="5"/><path d="M235 113V27" stroke="white" stroke-width="4"/><path d="M237 27l32 11-32 11" fill="#ffbf5d"/>`;
    const texte=(x,y,t)=>`<text x="${x}" y="${y}" fill="white" font-size="18" font-weight="bold">${t}</text>`;
    let art=decor+robot;
    if(jeu==='saut') art+=ok?texte(103,92,'y = 0'):'<path d="M100 58v69l-6-9m6 9 6-9" stroke="white" fill="none" stroke-width="3"/>'+texte(120,100,'y = ?');
    if(jeu==='carte') art+=texte(98,86,fini?'★★★★★★★★':ok?'★★★★★★':'?  ?  ?');
    if(jeu==='pc') art+=texte(99,76,(fini?2:ok?12:7)+' Go libres')+`<rect x="99" y="86" width="112" height="11" rx="5" fill="#0b2637"/><rect x="99" y="86" width="${(fini?2:ok?12:7)*8}" height="11" rx="5" fill="#72e5be"/>`;
    if(jeu==='grille') art+=`<rect x="118" y="108" width="41" height="18" fill="${ok?'#72e5be':'#204963'}"/>`+texte(124,92,ok?'C2':'?');
    el('svg').innerHTML=art;
    el('pre').textContent=etape===0?m.code:etape===1?m.essais[m.bon]:'Mission réussie !';
  }
  // Un même saut, deux règles. La position est calculée image par image dans l'axe vertical.
  function laboratoire() {
    const panneau=document.createElement('div');
    panneau.innerHTML=`
      <label>Vitesse vers le bas <output>7</output> px par image
        <input type="range" min="1" max="10" value="7" style="width:100%;accent-color:#086a57">
      </label>
      <footer style="margin:5px 0"><button type="button">Tester y = 0</button><button type="button">Tester y ≤ 0</button></footer>
      <p role="status">Trouve une vitesse où les deux règles marchent, puis une où une seule réussit.</p>`;
    el('footer').before(panneau);
    const curseur=panneau.querySelector('input'), retour=panneau.querySelector('p');
    const robot=el('svg g'), zone=el('svg text');
    el('svg').setAttribute('viewBox','0 0 280 169');
    let passage=0;
    function placer(y){
      robot.setAttribute('transform','translate(36 '+(60-y*5)+')');
      zone.textContent='y = '+y;
    }
    function reset(){
      passage++;
      panneau.querySelector('output').textContent=curseur.value;
      placer(5);
      el('pre').textContent='Départ à 5. Vitesse = −'+curseur.value;
      retour.textContent='Prédis la position du robot, puis teste les deux règles.';
    }
    curseur.oninput=reset;
    reset();
    retour.textContent='Trouve une vitesse où les deux règles marchent, puis une où une seule réussit.';
    panneau.querySelectorAll('button').forEach((btn,large)=>{
      btn.onclick=async()=>{
        reset();
        const test=passage, vitesse=Number(curseur.value), trace=[5];
        let y=5;
        do {
          if(!matchMedia('(prefers-reduced-motion: reduce)').matches)
            await new Promise(resolve=>setTimeout(resolve,300));
          if(test!==passage)return;
          y-=vitesse;
          trace.push(y);
          placer(y);
        }while(y>0);
        const arrive=large || y===0;
        el('pre').textContent='Calcul : '+trace.join(' → ');
        if(arrive)placer(0);
        retour.textContent=y===0?'Pile sur le sol ! Essaie maintenant une vitesse de 7.':
          arrive?'Le calcul donne '+y+'. La règle y ≤ 0 replace le robot au sol.':'Le robot traverse le sol ! Garde cette vitesse et essaie y ≤ 0.';
      };
    });
  }
  function afficher(focus=false){
    erreur=false;
    const fini=etape===2;
    el('summary span').textContent=fini?'✓ MISSION RÉUSSIE':'DÉFI  '+(etape+1)+'/2';
    el('h3').textContent=fini?'À toi de le prouver':etape?'Le test du binôme':m.but;
    el('p').textContent=fini?m.preuve:etape?m.suite:m.question;
    el('small').textContent=fini?'Garde une trace de ton essai dans le cours.':etape?'Explique ta prédiction avant de cliquer.':'Commence seul. Un indice se débloque après un essai.';
    el('#indice').hidden=true;el('#retour').textContent='';el('footer').replaceChildren();scene();
    const choix=fini?['Reprendre la fiche']:etape?m.options:m.choix;
    choix.forEach((nom,i)=>{
      const b=document.createElement('button');b.type='button';b.textContent=nom;
      if(fini)b.id='suivant';
      b.onclick=()=>{
        if(fini){el('details').open=false;el('summary').focus();return;}
        if(i===(etape?m.reponse:m.bon)){
          etape++;
          if(etape===2)try{sessionStorage.setItem(cle,'fini');}catch{}
          afficher(true);
        } else {
          el('#retour').textContent=(etape?m.aide:m.essais[i])+' Réessaie.';
          el('#indice').hidden=false;
          if(!erreur)el('small').textContent='Un camarade peut maintenant te donner un indice. Garde la souris.';
          erreur=true;
        }
      };
      el('footer').append(b);
    });
    if(fini && jeu==='saut')laboratoire();
    if(focus)el('h3').focus({preventScroll:true});
  }
  el('#indice').onclick=()=>{el('#retour').textContent=etape?'Explique ton calcul à un camarade. Demande-lui de changer une seule donnée et refais le calcul.':m.indice;};
  afficher();
})();
