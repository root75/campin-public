/* HTML 01 — Les balises (Labo 09, 3e). DONNÉES seulement : le moteur est pas-a-pas/blocs.js.
   Premier contact avec le HTML : l'élève écrit le code dans la page, et voit à côté ce que le navigateur affiche.
   Une étape = un écran : une consigne, l'atelier (le code, la page), puis directement la question. Ni case à cocher,
   ni bouton « c'est fait » : c'est la page qui constate que le travail est juste, puis la question arrive.
   Une seule tâche à la fois : rien à ouvrir à côté, aucun fichier à créer (les vrais fichiers viennent en HTML 03).
   Questions de preuve : preuves.json (trois versions par étape, tirées et corrigées par le serveur). */
const COURS = 'html-1';
const VERSION_PARCOURS = 'v1';
const PRESENTATION = 'missions';
const ECRAN_LEGER = true;
const PREUVES = 'https://root75.github.io/campin-public/html-1/pas-a-pas/preuves.json?v=20261223a';
const HORS_SUIVI = 'Entraînement libre : rien n’est transmis au professeur. En classe, ouvre Mes cours avec ton compte scolaire.';

const H1 = (() => {
  const BALISES = ['h1','h2','h3','p','ul','ol','li','b','i','strong','em'];
  const html = s => String(s==null ? '' : s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const court = s => { const t = String(s).replace(/\s+/g,' ').trim(); return t.length>24 ? t.slice(0,24)+'…' : t; };
  const mots = s => String(s||'').trim().split(/\s+/).filter(m => /[\p{L}\d]/u.test(m));

  /* Lit le code comme un professeur le lirait : chaque balise ouverte doit être fermée par la sienne.
     Rend { els:[{tag, texte, parent, rang}], fautes:[phrase], sur:code affichable sans danger }.
     Un élément n'est compté que s'il est fermé par sa propre balise : une balise mal fermée ne vaut rien. */
  function lit(code){
    const src = String(code||''), els = [], fautes = [], pile = [];
    let sur = '', i = 0, rang = 0;
    const faute = f => { if(!fautes.includes(f)) fautes.push(f); };
    const texte = t => {
      if(!t) return;
      sur += html(t);
      if(t.includes('>')) faute('Il manque un signe < devant une balise : regarde près de « '+court(t.slice(0, t.indexOf('>')+1))+' ».');
      if(!t.trim()) return;
      if(!pile.length) faute('Ce texte n’est dans aucune balise : « '+court(t)+' ».');
      pile.forEach(e => { e.texte += t; });
    };
    while(i < src.length){
      const d = src.indexOf('<', i);
      if(d < 0){ texte(src.slice(i)); break; }
      texte(src.slice(i, d));
      const m = /^<(\/?)([a-zA-Z][a-zA-Z0-9]*)>/.exec(src.slice(d));
      if(!m){
        faute('Une balise s’écrit collée, sans espace, et finit par le signe > : regarde près de « '+court(src.slice(d, d+14))+' ».');
        sur += '&lt;'; i = d+1; continue;
      }
      const tag = m[2].toLowerCase(); i = d + m[0].length;
      if(!BALISES.includes(tag)){ faute('La balise <'+(m[1]||'')+m[2]+'> n’existe pas : vérifie son nom.'); sur += html(m[0]); continue; }
      sur += '<'+m[1]+tag+'>';
      if(!m[1]){
        if(pile.some(e => e.tag===tag) && tag!=='ul' && tag!=='ol' && tag!=='li') faute('<'+tag+'> est ouvert deux fois de suite : la deuxième balise doit être </'+tag+'>, avec la barre.');
        pile.push({ tag, texte:'', parent: pile.length ? pile[pile.length-1].tag : '', rang: rang++ });
      } else {
        const haut = pile[pile.length-1];
        if(!haut) faute('</'+tag+'> ferme une balise qui n’est pas ouverte.');
        else if(haut.tag !== tag) faute('<'+haut.tag+'> est ouvert, mais c’est </'+tag+'> qui le ferme : écris </'+haut.tag+'>.');
        else { pile.pop(); els.push(haut); }
      }
    }
    pile.forEach(e => faute('<'+e.tag+'> est ouvert, mais jamais fermé : ajoute </'+e.tag+'> à la fin.'));
    els.sort((a,b) => a.rang-b.rang);
    return { els, fautes, sur };
  }
  const de = (A, tag) => A.els.filter(e => e.tag===tag);
  const plein = e => mots(e.texte).length >= 1;

  /* Les six défis. depart(mem) = le code proposé à l'arrivée ; points = ce que la page constate, en direct ;
     muet = les fautes ne sont pas expliquées (le défi consiste à les trouver). */
  const LINA = '<h1>Le jeu de Lina</h1>\n<p>Un héros court et saute par-dessus la lave.</p>';
  const PAGE = '<h1>Le jeu de Lina</h1>\n<p>Un héros court et saute par-dessus la lave.</p>\n<h2>Les règles</h2>\n<p>Il faut atteindre la sortie sans toucher la lave.</p>\n<h2>Les touches</h2>\n<p>Les flèches du clavier.</p>';
  const titre = mem => { const h = de(lit(mem[1] || LINA), 'h1')[0]; return h && h.texte.trim() ? h.texte.trim() : 'Mon jeu'; };
  const DEFIS = {
    1: { depart: () => LINA,
         points: [['Un grand titre à moi', A => de(A,'h1').length===1 && de(A,'h1')[0].texte.trim()!=='Le jeu de Lina' && de(A,'h1')[0].texte.trim().length>=2]] },
    2: { depart: mem => '<h1>'+html(titre(mem))+'</h1>\n',
         points: [['Mon grand titre', A => de(A,'h1').length===1 && plein(de(A,'h1')[0])],
                  ['Un paragraphe', A => de(A,'p').length>=1],
                  ['Une phrase de quatre mots ou plus', A => de(A,'p').some(e => mots(e.texte).length>=4)]] },
    3: { depart: mem => mem[2] || LINA,
         points: [['Un seul grand titre', A => de(A,'h1').length===1 && plein(de(A,'h1')[0])],
                  ['Deux sous-titres', A => de(A,'h2').filter(plein).length>=2],
                  ['Un paragraphe sous chaque sous-titre', A => { const s = A.els.filter(e => !e.parent);
                    const h = s.filter(e => e.tag==='h2'); return h.length>=2 && h.every(e => { const n = s[s.indexOf(e)+1]; return n && n.tag==='p' && plein(n); }); }]] },
    4: { muet: true, fixe: true,
         // Trois erreurs qui se VOIENT dans la page : le navigateur en pardonne d'autres (un </h3> ferme très bien un <h2>), et
         // « compare avec la page attendue » n'aurait alors aucun sens.
         depart: () => '<h1>Le jeu de Lina</h1\n<h2>Les règles<h2>\np>Il faut atteindre la sortie sans toucher la lave.</p>\n<h2>Les touches</h2>\n<p>La flèche vers le haut fait sauter.</p>',
         but: '<h1>Le jeu de Lina</h1><h2>Les règles</h2><p>Il faut atteindre la sortie sans toucher la lave.</p><h2>Les touches</h2><p>La flèche vers le haut fait sauter.</p>',
         points: [['Le grand titre', A => de(A,'h1').some(e => e.texte.trim()==='Le jeu de Lina')],
                  ['Le sous-titre « Les règles »', A => de(A,'h2').some(e => e.texte.trim()==='Les règles')],
                  ['Le premier paragraphe', A => de(A,'p').some(e => /^Il faut atteindre la sortie sans toucher la lave\.$/.test(e.texte.trim()))]] },
    5: { depart: mem => (mem[3] || PAGE).replace(/\s*$/, '\n'),
         points: [['Une liste', A => de(A,'ul').length>=1],
                  ['Trois lignes dans la liste', A => de(A,'li').filter(e => e.parent==='ul' && plein(e)).length>=3]] },
    6: { depart: () => '',
         points: [['Un grand titre', A => de(A,'h1').length===1 && plein(de(A,'h1')[0])],
                  ['Deux sous-titres', A => de(A,'h2').filter(plein).length>=2],
                  ['Deux paragraphes de quatre mots ou plus', A => de(A,'p').filter(e => mots(e.texte).length>=4).length>=2],
                  ['Une liste de trois lignes', A => de(A,'ul').length>=1 && de(A,'li').filter(e => e.parent==='ul' && plein(e)).length>=3]] }
  };
  /* Ce que la page constate : rend { points:[[nom, bool]], fautes, reussi }. */
  function constate(n, code){
    const D = DEFIS[n], A = lit(code), points = D.points.map(([nom, ok]) => { let v = false; try { v = !!ok(A); } catch(e){} return [nom, v]; });
    return { points, fautes: A.fautes, sur: A.sur, reussi: !A.fautes.length && points.every(p => p[1]) };
  }

  /* Dans la page : le code de l'élève reste sur le poste, sous son adresse, d'une étape à l'autre. */
  /* Le travail en groupe (Vincent, 23/12/2026) : « des labos en groupe, corrigés par les pairs, via le PC ».
     Un sujet par membre du groupe, pour que rien ne se recopie : le rang dans le groupe choisit le sujet. Tant que le
     mécanisme des groupes ne donne pas ce rang (window.RANG_GROUPE, 0 à 3), l'adresse de l'élève en tient lieu :
     deux voisins peuvent alors tomber sur le même sujet. */
  const SUJETS = [
    { nom:'Un jeu vidéo', aide:'son histoire, ses personnages, ce qu’il faut pour y jouer' },
    { nom:'Un sport', aide:'ses règles, son matériel, où on le pratique' },
    { nom:'Un plat', aide:'ses ingrédients, sa préparation, quand on le mange' },
    { nom:'Un animal', aide:'où il vit, ce qu’il mange, ce qui le rend étonnant' }
  ];
  const rang = () => {
    if(typeof window!=='undefined' && Number.isInteger(window.RANG_GROUPE) && window.RANG_GROUPE >= 0) return window.RANG_GROUPE % SUJETS.length;
    const e = typeof EMAIL!=='undefined' && EMAIL ? String(EMAIL) : ''; let n = 0;
    for(let i = 0; i < e.length; i++) n = (n * 31 + e.charCodeAt(i)) >>> 0;
    return n % SUJETS.length;
  };
  const sujet = r => SUJETS[(r === undefined ? rang() : r) % SUJETS.length];
  const poseSujet = zone => {
    const z = zone && zone.querySelector('.h1-sujet'); if(!z) return;
    const s = sujet(); z.textContent = '';
    const b = document.createElement('b'); b.textContent = 'Ton sujet : ' + s.nom.toLowerCase();
    z.append(b, document.createTextNode(' (' + s.aide + ').'));
  };
  const cle = () => 'html-1:code:' + (typeof EMAIL!=='undefined' && EMAIL ? EMAIL : '');
  const memoire = () => { try { return JSON.parse(localStorage.getItem(cle()) || '{}') || {}; } catch(e){ return {}; } };
  const garde = (n, code) => { try { const m = memoire(); m[n] = code; localStorage.setItem(cle(), JSON.stringify(m)); } catch(e){} };
  const STYLE = '<style>:host{display:block;font-family:"Times New Roman",Times,serif;font-size:1.05rem;line-height:1.4;color:#1d1d1f}h1{font-size:1.9rem;margin:.5em 0}h2{font-size:1.4rem;margin:.7em 0 .3em}h3{font-size:1.15rem;margin:.7em 0 .3em}p{margin:.6em 0}ul,ol{margin:.6em 0;padding-left:1.6em}</style>';
  const noeud = (tag, cls, t) => { const n = document.createElement(tag); if(cls) n.className = cls; if(t!=null) n.textContent = t; return n; };
  function fenetre(nom, adresse){
    const volet = noeud('div','at-volet'), page = noeud('div','at-page'), barre = noeud('div','at-barre'), rendu = noeud('div','at-rendu');
    barre.append(noeud('i'), noeud('i'), noeud('i'), noeud('span', null, adresse));
    const ombre = rendu.attachShadow ? rendu.attachShadow({mode:'open'}) : rendu;
    page.append(barre, rendu); volet.append(noeud('b', null, nom), page);
    return { volet, montre: sur => { ombre.innerHTML = STYLE + sur; } };
  }
  function atelier(zone){
    const cible = zone.querySelector('.atelier'); if(!cible) return;
    const n = +cible.dataset.defi, D = DEFIS[n], mem = memoire();
    const code = noeud('textarea','at-code'); code.spellcheck = false; code.setAttribute('autocapitalize','off'); code.setAttribute('autocomplete','off');
    code.setAttribute('aria-label','Mon code HTML'); code.value = mem[n]!=null ? mem[n] : D.depart(mem);
    const gauche = noeud('div','at-volet'); gauche.append(noeud('b', null, 'Mon code'), code);
    const droite = fenetre('Ma page, vue par le navigateur', 'ma-page.html');
    const points = noeud('ul','at-points'), dit = noeud('p','at-dit');
    const lignes = D.points.map(([nom]) => { const li = noeud('li', null, nom); points.append(li); return li; });
    let reussi = false, attente = 0;
    /* La page change à chaque lettre ; le verdict attend une pause dans la frappe : au milieu d'une balise, tout code est faux. */
    const maj = () => {
      code.style.height = 'auto'; code.style.height = (code.scrollHeight + 4) + 'px';   // tout le code reste visible, sans ascenseur
      const C = constate(n, code.value);
      C.points.forEach(([, ok], k) => lignes[k].classList.toggle('ok', ok));
      cible.classList.toggle('reussi', C.reussi);
      dit.className = 'at-dit' + (C.reussi ? ' bon' : C.fautes.length && !D.muet ? ' faute' : '');
      dit.textContent = C.reussi ? '✔ Ta page est juste. La question est juste en dessous.'
        : C.fautes.length ? (D.muet ? 'Il reste une erreur dans le code, ou plusieurs. Compare ta page avec la page attendue.' : C.fautes[0])
        : 'Écris dans « Mon code » : ta page change à droite, à chaque lettre.';
      if(C.reussi && !reussi){ reussi = true; cible.dispatchEvent(new Event('exercice-reussi')); }
    };
    code.addEventListener('input', () => { garde(n, code.value); droite.montre(lit(code.value).sur); clearTimeout(attente); attente = setTimeout(maj, 700); });
    cible.replaceChildren(gauche, droite.volet, points, dit);
    if(D.but){ const but = fenetre('La page attendue', 'le-but.html'); but.montre(D.but); but.volet.classList.add('at-attendu'); cible.insertBefore(but.volet, points); cible.classList.add('avec-but'); }
    if(D.fixe){ const re = noeud('button','btn vide at-encore','↻ Reprendre le code du début'); re.type = 'button';
      re.addEventListener('click', () => { code.value = D.depart(mem); garde(n, code.value); droite.montre(lit(code.value).sur); maj(); }); cible.append(re); }
    garde(n, code.value); droite.montre(lit(code.value).sur); maj();
  }
  return { lit, constate, atelier, DEFIS, html, SUJETS, sujet, poseSujet, memoire };
})();

const c = s => '<code>'+H1.html(s)+'</code>';
const ATELIER = n => '<div class="atelier" data-defi="'+n+'"></div>';
const CLAVIER = 'Je ne trouve pas un signe : < est la touche à gauche du W. Pour >, Shift + la même touche. Pour /, Shift + la touche « : ».';
const ROUGE = 'Une phrase rouge s’affiche sous ta page : elle dit quelle balise corriger. Lis-la jusqu’au bout.';

const BLOCS = [
 {partie:'1 — Je découvre les balises', titre:'Changer le titre d’une page', min:5,
  veux:'Voir qu’une page web, c’est du <b>texte</b> rangé dans des <b>balises</b>.',
  exerciceAvantPreuve:'.atelier', arrive:api=>H1.atelier(api.zone),
  fais:'<p>À gauche, le code de la page de Lina. À droite, ce que le navigateur affiche. Dans le code, remplace <b>Le jeu de Lina</b> par <b>le nom de ton jeu</b>. Ne touche pas aux balises '+c('<h1>')+' et '+c('</h1>')+'.</p>'+ATELIER(1),
  coince:['Mon titre a disparu, ou toute la page est en gros : tu as effacé un morceau de balise. Le titre s’écrit '+c('<h1>Mon titre</h1>')+'.', ROUGE, CLAVIER],
  q:{serveur:true}},

 {partie:'1 — Je découvre les balises', titre:'Écrire un paragraphe', min:8,
  veux:'Écrire <b>ma première balise</b>, de l’ouverture à la fermeture.',
  exerciceAvantPreuve:'.atelier', arrive:api=>H1.atelier(api.zone),
  fais:'<p>Sous ton titre, écris <b>un paragraphe</b> : une phrase qui présente ton jeu. Un paragraphe s’ouvre par '+c('<p>')+' et se ferme par '+c('</p>')+'.</p>'+ATELIER(2),
  coince:['Je ne sais pas quoi écrire : « Dans mon jeu, le héros doit… ». Finis la phrase avec ton idée.', CLAVIER, ROUGE, 'Ma phrase s’affiche en gros, comme le titre : elle est avant '+c('</h1>')+'. Écris-la sur la ligne suivante.'],
  q:{serveur:true}},

 {partie:'1 — Je découvre les balises', titre:'Ranger la page avec des sous-titres', min:8,
  veux:'Donner un <b>plan</b> à ma page : un grand titre, puis des sous-titres.',
  exerciceAvantPreuve:'.atelier', arrive:api=>H1.atelier(api.zone),
  fais:'<p>Ajoute <b>deux sous-titres</b> à ta page, par exemple « Les règles » et « Les touches », avec <b>un paragraphe sous chacun</b>. Un sous-titre s’écrit '+c('<h2>')+' … '+c('</h2>')+'.</p>'+ATELIER(3),
  coince:['Le troisième rond reste vide : après chaque '+c('</h2>')+', la ligne suivante est un paragraphe '+c('<p>')+' … '+c('</p>')+'.', 'Le premier rond s’est vidé : une page porte un seul '+c('<h1>')+'. Tes sous-titres sont des '+c('<h2>')+'.', CLAVIER, ROUGE],
  q:{serveur:true}},

 {partie:'2 — Je corrige et je complète', titre:'Réparer la page de Lina', min:8,
  veux:'Trouver <b>trois erreurs</b> de balises, sans que personne me les montre.',
  exerciceAvantPreuve:'.atelier', arrive:api=>H1.atelier(api.zone),
  fais:'<p>Lina a tapé trop vite : <b>trois lignes</b> de son code contiennent une erreur. Corrige-les, jusqu’à ce que ta page ressemble à la page attendue.</p>'+ATELIER(4),
  coince:['Je ne vois pas l’erreur : sur chaque ligne, lis la balise du début, puis celle de la fin. Elles portent le même nom, et celle de la fin a une barre.', 'J’ai tout cassé : clique sur ↻ Reprendre le code du début, sous les trois ronds.', CLAVIER],
  q:{serveur:true}},

 {partie:'2 — Je corrige et je complète', titre:'Ajouter une liste', min:8,
  veux:'Écrire une <b>liste à puces</b> : des balises rangées dans une autre balise.',
  exerciceAvantPreuve:'.atelier', arrive:api=>H1.atelier(api.zone),
  fais:'<p>À la fin de ta page, écris <b>la liste des touches de ton jeu</b> : trois lignes. La liste s’ouvre par '+c('<ul>')+' et se ferme par '+c('</ul>')+'. Dedans, chaque ligne s’écrit '+c('<li>')+' … '+c('</li>')+'.</p><div class="at-but"><b>Le modèle</b><pre>'+H1.html('<ul>\n  <li>Flèche droite : avancer</li>\n  <li>…</li>\n</ul>')+'</pre></div>'+ATELIER(5),
  coince:['Mes lignes n’ont pas de puce : elles doivent être entre '+c('<ul>')+' et '+c('</ul>')+'.', 'Le deuxième rond reste vide : il faut trois lignes, chacune avec son '+c('<li>')+' et son '+c('</li>')+'.', CLAVIER, ROUGE],
  q:{serveur:true}},

 {partie:'3 — Ma page, seul', titre:'Écrire une page, sans modèle', min:15,
  veux:'Montrer que je sais écrire une page, de la première balise à la dernière.',
  exerciceAvantPreuve:'.atelier', arrive:api=>{ H1.poseSujet(api.zone); H1.atelier(api.zone); },
  fais:'<p>Écris la page de <b>ton sujet</b>, en partant d’un code vide : <b>un grand titre, deux sous-titres, deux paragraphes et une liste de trois lignes</b>.</p><div class="at-but h1-sujet"></div><p class="note">Dans ton groupe, chacun a un sujet différent : personne n’écrit la même page que toi.</p>'+ATELIER(6),
  coince:['Je ne sais plus comment s’écrit une balise : ouvre 📌 Les repères, en bas de la page.', 'Je ne sais pas par où commencer : le grand titre d’abord, '+c('<h1>')+' … '+c('</h1>')+'. Puis un sous-titre et son paragraphe.', 'Un paragraphe ne compte pas : il lui faut une phrase de quatre mots ou plus.', CLAVIER, ROUGE],
  q:{serveur:true}}
];

/* La relecture par un camarade du groupe (Vincent, 23/12/2026). Des données seulement : c'est le moteur qui enverra
   la copie à la réussite du bloc et qui dessinera l'écran du relecteur. Le relecteur voit la page affichée, pas le
   code : les critères se vérifient donc tous sur la page, et ce sont des questions de sens, que la page ne sait pas
   vérifier seule. Il dit ce qui ne va pas avec des mots ; l'auteur corrige lui-même. */
const RELECTURE = {
  bloc: 6,
  sujets: H1.SUJETS.map(s => s.nom),
  criteres: [
    'Le grand titre dit de quoi parle la page.',
    'Chaque sous-titre annonce ce qui est écrit juste en dessous.',
    'La liste contient trois lignes qui vont ensemble.'
  ],
  reponses: ['Oui', 'Pas encore'],
  conseil: 'Écris une chose à améliorer, avec des mots, sans donner le code.',
  copie: () => String(H1.memoire()[6] || ''),
  rendu: texte => H1.lit(String(texte || '')).sur
};

/* L'auto-évaluation de fin de cours (grille « Moi » du moteur). Sous chaque question, la ligne du référentiel
   « Informatique » (2e degré de transition, UAA 3 : création d'un site Web), citée mot pour mot. Non cotée. */
const GRILLE = {
  intro:'<p><b>Avant de partir : où en es-tu ?</b> Trois questions. Pour chacune, lis les quatre phrases, de A à D, et clique sur celle qui te ressemble le plus. Ce n’est pas coté : ta réponse t’aide à voir ce qu’il te reste à travailler, et ton professeur voit où t’aider. ★ = le plus important.</p>',
  niveaux:{ A:'', B:'', C:'', D:'' },
  criteres:[
    { n:'1. Sais-tu écrire une page avec des titres, des paragraphes et une liste ?', inc:true, regarde:'Référentiel : En utilisant une version mise à jour du langage HTML, insérer des titres hiérarchisés, des blocs de texte',
      A:'J’écris ma page seul, et je peux guider un camarade sans toucher son clavier.',
      B:'J’écris ma page seul.',
      C:'J’y arrive avec les repères ou avec l’aide d’un camarade.',
      D:'Je n’arrive pas encore à écrire une page.' },
    { n:'2. Sais-tu trouver et corriger une erreur de balise ?', inc:true, regarde:'Référentiel : Utiliser les langages HTML et CSS',
      A:'Je trouve l’erreur en relisant mon code, avant même de regarder la page.',
      B:'Je trouve l’erreur avec la phrase rouge, et je la corrige seul.',
      C:'Je corrige quand on me montre la ligne.',
      D:'Je ne vois pas encore où est l’erreur.' },
    { n:'3. Sais-tu expliquer ce qu’est une balise ?', inc:false, regarde:'Référentiel : Communiquer en utilisant le vocabulaire spécifique et le langage adéquat',
      A:'J’explique avec mes mots la balise ouvrante, la balise fermante et ce que le navigateur en fait.',
      B:'Je sais dire à quoi sert une balise, et comment on la ferme.',
      C:'Je reconnais une balise, sans bien savoir l’expliquer.',
      D:'Je ne sais pas encore ce qu’est une balise.' }
  ]
};
const FIN = {
  titre:'Bravo : tu as écrit ta première page web',
  bulle:'Parcours terminé !',
  texte:'Tu sais écrire un titre, un paragraphe et une liste, et réparer une balise mal fermée.',
  citation:{texte:'This is for everyone.\n(« Ceci est pour tout le monde. »)', auteur:'Tim Berners-Lee, inventeur du Web', source:'message affiché pendant la cérémonie d’ouverture des Jeux olympiques de Londres (2012)', lien:'Le Web est ouvert à tous : avec quelques balises, toi aussi tu peux y écrire.'},
  plus:'Tu as fini avant les autres ? Reviens à ta dernière page avec les pastilles, en haut, et ajoute-lui un troisième sous-titre avec sa liste.'
};

if(typeof module!=='undefined') module.exports = { H1, BLOCS, FIN, GRILLE, RELECTURE, COURS };
