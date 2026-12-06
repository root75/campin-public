/* Messagerie 01 — « Les applis que je connais » (Vincent, 04/12/2026 : « ils connaissent beaucoup Snapchat »).
   Douze applis de messagerie, chacune avec une icône dessinée ici (des formes simples, pas les logos officiels,
   aucune image externe). Chargé par la fiche Messagerie 01 (poste élève) et par le tableau (projection).
   - Poste : Applis.ecran(zone, m, moi, outils) — la grille à cliquer, puis « Envoyer » ; part comme une récolte de
     mots ordinaire (type motcle, « snapchat | whatsapp | … ») : le serveur compte les clics comme des mots.
   - Tableau et postes : Applis.habille(element, texte) — l'icône devant le nom, dans le nuage et dans le tri.
     Un mot qui n'est pas une appli de la liste reste tel quel. */
(function(){
  const R = '<rect width="48" height="48" rx="11"';
  const LISTE = [
    { id:'snapchat', nom:'Snapchat', svg: R+' fill="#FFFC00"/><path d="M24 9c-6 0-9.5 4.4-9.5 9.6v4.6l-2.6-.9c-1-.3-1.8.9-1 1.6l3 2.3c-.9 3-3 5-6 6 .3 1 1.7 1.4 3.5 1.6l.8 2.3c2-.4 3.6-.2 5.3.9 1.7 1.1 3.3 2 6.5 2s4.8-.9 6.5-2c1.7-1.1 3.3-1.3 5.3-.9l.8-2.3c1.8-.2 3.2-.6 3.5-1.6-3-1-5.1-3-6-6l3-2.3c.8-.7 0-1.9-1-1.6l-2.6.9v-4.6C33.5 13.4 30 9 24 9z" fill="#fff" stroke="#111" stroke-width="2" stroke-linejoin="round"/>' },
    { id:'whatsapp', nom:'WhatsApp', svg: R+' fill="#25D366"/><path d="M24 10a14 14 0 0 0-12 21.2L10 38l7-1.9A14 14 0 1 0 24 10z" fill="none" stroke="#fff" stroke-width="3" stroke-linejoin="round"/><path d="M19 18c-.8 0-1.6 1-1.6 2.2 0 4 4.4 8.6 8.6 9.6 1.2.3 2.4-.4 2.6-1.4l-2.6-1.6-1.2 1.2c-1.8-.8-3.6-2.6-4.4-4.4l1.2-1.2L20 18z" fill="#fff"/>' },
    { id:'instagram', nom:'Instagram', svg: '<defs><linearGradient id="ap-ig" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#FEDA75"/><stop offset=".35" stop-color="#FA7E1E"/><stop offset=".65" stop-color="#D62976"/><stop offset="1" stop-color="#4F5BD5"/></linearGradient></defs>'+R+' fill="url(#ap-ig)"/><rect x="11" y="11" width="26" height="26" rx="8" fill="none" stroke="#fff" stroke-width="3"/><circle cx="24" cy="24" r="6.5" fill="none" stroke="#fff" stroke-width="3"/><circle cx="32" cy="16" r="2" fill="#fff"/>' },
    { id:'tiktok', nom:'TikTok', svg: R+' fill="#111"/><g fill="none" stroke-width="4" stroke-linecap="round"><path d="M26 11v19a5.5 5.5 0 1 1-5.5-5.5M26 11c0 4 3 7 7 7" stroke="#25F4EE" transform="translate(-1.5 -1)"/><path d="M26 11v19a5.5 5.5 0 1 1-5.5-5.5M26 11c0 4 3 7 7 7" stroke="#FE2C55" transform="translate(1.5 1)"/><path d="M26 11v19a5.5 5.5 0 1 1-5.5-5.5M26 11c0 4 3 7 7 7" stroke="#fff"/></g>' },
    { id:'messenger', nom:'Messenger', svg: '<defs><linearGradient id="ap-ms" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#0099FF"/><stop offset=".6" stop-color="#A033FF"/><stop offset="1" stop-color="#FF5280"/></linearGradient></defs>'+R+' fill="url(#ap-ms)"/><path d="M24 10c-7.9 0-14 5.8-14 13.4 0 4 1.7 7.5 4.5 9.9V38l4.3-2.4c1.6.5 3.4.7 5.2.7 7.9 0 14-5.8 14-13.4S31.9 10 24 10z" fill="#fff"/><path d="M15 27l6-6.5 3.4 3.4L31 20l-6 6.5-3.4-3.4z" fill="#7B3FF2"/>' },
    { id:'discord', nom:'Discord', svg: R+' fill="#5865F2"/><path d="M15 15c3-1.5 5.5-2 6-2l.8 1.6a24 24 0 0 1 4.4 0L27 13c.5 0 3 .5 6 2 2.6 4 3.8 8.6 3.5 14-2 1.6-4.2 2.6-6.4 3.2l-1.5-2.4c1-.4 2-.9 2.8-1.5-5.4 2.4-11.4 2.4-16.8 0 .8.6 1.8 1.1 2.8 1.5l-1.5 2.4c-2.2-.6-4.4-1.6-6.4-3.2-.3-5.4.9-10 3.5-14z" fill="#fff"/><ellipse cx="19.5" cy="24.5" rx="2.5" ry="3" fill="#5865F2"/><ellipse cx="28.5" cy="24.5" rx="2.5" ry="3" fill="#5865F2"/>' },
    { id:'telegram', nom:'Telegram', svg: R+' fill="#26A5E4"/><path d="M10 23.5l25-10c1.2-.4 2.2.3 1.8 2.1l-4.2 20c-.3 1.4-1.2 1.8-2.4 1.1l-6.5-4.8-3.2 3c-.4.4-.7.6-1.3.6l.5-6.6 12-10.8c.5-.5-.1-.7-.8-.3l-14.8 9.3-6.4-2c-1.4-.4-1.4-1.4.3-2z" fill="#fff"/>' },
    { id:'signal', nom:'Signal', svg: R+' fill="#3A76F0"/><circle cx="24" cy="24" r="13" fill="none" stroke="#fff" stroke-width="2.6" stroke-dasharray="5 2.4"/><path d="M24 15.5a8.5 8.5 0 0 0-7.3 12.9L15.5 33l4.6-1.2A8.5 8.5 0 1 0 24 15.5z" fill="#fff"/>' },
    { id:'sms', nom:'SMS', svg: R+' fill="#34C759"/><path d="M24 11c-8.3 0-15 5.4-15 12 0 3.7 2.1 7 5.4 9.2L13 38l6.4-3.3c1.5.4 3 .5 4.6.5 8.3 0 15-5.4 15-12S32.3 11 24 11z" fill="#fff"/><text x="24" y="27.2" text-anchor="middle" font-family="Arial,sans-serif" font-weight="700" font-size="10" fill="#34C759">SMS</text>' },
    { id:'roblox', nom:'Roblox', svg: R+' fill="#393B3D"/><path d="M14.5 10.5l23 6-6 23-23-6z" fill="#fff"/><path d="M22.2 20.2l5.8 1.5-1.5 5.8-5.8-1.5z" fill="#393B3D"/>' },
    { id:'outlook', nom:'Outlook', svg: R+' fill="#0F6CBD"/><rect x="22" y="14" width="18" height="20" rx="2" fill="#7BC4F5"/><path d="M22 16l9 7 9-7" fill="none" stroke="#0F6CBD" stroke-width="2"/><rect x="8" y="12" width="20" height="24" rx="3" fill="#0A4E8C"/><ellipse cx="18" cy="24" rx="5.6" ry="7" fill="none" stroke="#fff" stroke-width="3.2"/>' },
    { id:'gmail', nom:'Gmail', svg: R+' fill="#fff" stroke="#DADCE0" stroke-width="1.5"/><path d="M10 16v18h6V22l8 6 8-6v12h6V16l-14 10.5z" fill="#EA4335"/><path d="M10 16v18h6V22z" fill="#4285F4"/><path d="M32 22v12h6V16z" fill="#34A853"/><path d="M38 16l-6 6v-6.4c1.6-1.6 4.4-1.4 6 .4z" fill="#FBBC04"/><path d="M10 16l6 6v-6.4c-1.6-1.6-4.4-1.4-6 .4z" fill="#C5221F"/>' }
  ];
  const cle = s => String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
  const PAR = {}; LISTE.forEach(a => { PAR[a.id] = a; });
  const cherche = t => PAR[cle(t)] || null;
  let n = 0;
  /* Deux icônes Instagram à l'écran : chaque copie reçoit ses propres identifiants de dégradé. */
  const icone = a => { const s = document.createElementNS('http://www.w3.org/2000/svg','svg'), k = '-' + (++n);
    s.setAttribute('viewBox','0 0 48 48'); s.setAttribute('class','appli-icone'); s.setAttribute('aria-hidden','true');
    s.innerHTML = a.svg.replace(/(ap-[a-z]+)/g, '$1' + k); return s; };

  const css = `
.appli-icone{display:inline-block;width:1.4em;height:1.4em;vertical-align:-.3em;margin-right:.3em;flex:none}
.applis-grille{display:grid;grid-template-columns:repeat(auto-fill,minmax(6.5rem,1fr));gap:10px;width:min(42rem,calc(100vw - 32px));max-width:100%;margin:0 auto;box-sizing:border-box}
.applis-grille button{display:grid;justify-items:center;gap:6px;padding:10px 4px;border:3px solid var(--trait,#cbd5e1);border-radius:14px;background:var(--carte,#fff);color:var(--encre,#1f2a33);font:inherit;font-weight:700;font-size:.95rem;cursor:pointer;position:relative}
.applis-grille button .appli-icone{width:4rem;height:4rem;margin:0}
.applis-grille button[aria-pressed="true"]{border-color:#16a34a;background:#dcfce7}
.applis-grille button[aria-pressed="true"]::after{content:"✓";position:absolute;top:4px;right:8px;color:#16a34a;font-size:1.2rem}
.applis-grille button:focus-visible{outline:3px solid #2563eb;outline-offset:2px}
.applis-choisies{display:flex;flex-wrap:wrap;gap:8px;justify-content:center}
.applis-choisies .appli-icone{width:2.6rem;height:2.6rem;margin:0}
.appli-mot{display:inline-flex;align-items:center}
`;
  const style = document.createElement('style'); style.textContent = css; document.head.append(style);

  /* L'icône devant le nom (nuage du tableau, jetons du tri, partage sur les postes). Rend true si c'est une appli. */
  function habille(e, texte){
    const a = cherche(texte); if(!a) return false;
    const t = [...e.childNodes].find(x => x.nodeType === 3 && x.textContent.trim());
    if(t) t.textContent = a.nom;
    e.prepend(icone(a)); e.classList.add('appli-mot');
    return true;
  }

  /* L'écran du poste : la grille, puis « Envoyer ». Les choix restent cochés si l'élève revient modifier. */
  function ecran(zone, m, moi, { el, envoie, redessine }){
    zone.append(el('h2','sq-grand', 'Clique les applis que tu connais.'));
    if(moi.mots && !moi.modifier){
      const l = el('div','applis-choisies');
      moi.mots.forEach(t => { const a = cherche(t); if(a){ const s = el('span'); s.title = a.nom; s.append(icone(a)); l.append(s); } });
      zone.append(el('p','sq-res juste','✓ Envoyé : ' + moi.mots.map(t => (cherche(t)||{nom:t}).nom).join(' · ')), l, el('p','sq-note','Regarde le tableau.'));
      const b = el('button','sq-btn vide','Modifier mes applis'); b.type = 'button';
      b.addEventListener('click', () => { moi.modifier = true; redessine(); });
      zone.append(b); return true;
    }
    const pris = new Set((moi.mots || []).map(cle));
    zone.append(el('p','sq-note','Clique les logos que tu reconnais. Connaître suffit : pas besoin de l’avoir sur ton téléphone. Clique encore pour enlever.'));
    const g = el('div','applis-grille'), statut = el('p','sq-note');
    statut.setAttribute('role','status');
    LISTE.forEach(a => {
      const b = el('button'); b.type = 'button'; b.setAttribute('aria-pressed', String(pris.has(a.id)));
      b.setAttribute('aria-label', a.nom); b.append(icone(a)); /* Logo seul (Vincent, 06/12/2026) : le nom se découvre au tableau. */
      b.addEventListener('click', () => { pris.has(a.id) ? pris.delete(a.id) : pris.add(a.id); b.setAttribute('aria-pressed', String(pris.has(a.id))); statut.textContent = ''; });
      g.append(b);
    });
    const env = el('button','sq-btn','Envoyer mes applis'); env.type = 'button';
    env.addEventListener('click', () => {
      if(!pris.size){ statut.textContent = 'Clique au moins une appli.'; return; }
      const noms = LISTE.filter(a => pris.has(a.id)).map(a => a.nom);
      moi.mots = noms; moi.modifier = false; env.disabled = true;
      Promise.resolve(envoie({ etape: m.n, type: 'motcle', reponse: noms.join(' | ') })).then(redessine)
        .catch(() => { delete moi.mots; moi.modifier = true; env.disabled = false; env.textContent = 'Envoi non confirmé — réessayer'; });
    });
    zone.append(g, statut, env);
    return true;
  }

  window.Applis = { LISTE, cherche, icone, habille, ecran, TITRE: 'Les applis que je connais' };
  if(typeof module !== 'undefined') module.exports = window.Applis;
})();
