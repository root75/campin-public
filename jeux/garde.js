/* La garde des pages de jeu (Vincent, 15/12/2026 : un élève de 3e jouait pendant le cours sur une page de jeu publique).
   Une page de jeu ne s'ouvre que si le tableau du professeur l'a lancée aujourd'hui (« Ouvrir un lien » ajoute
   ?cle=<clé du jour>, calculée comme ici), ou sur le poste du professeur (?prof=chouette une fois, retenu). Sinon :
   « Le jeu s'ouvre quand le professeur le lance. Retourne sur ton cours. » La clé change chaque jour : un lien gardé
   ne sert plus le lendemain. Ce n'est pas un secret (le site est public), juste une porte fermée pendant le cours.
   Usage : <script src="../garde.js"></script> en tête du <body>, puis Garde.ouvert() avant de lancer le jeu. */
(function () {
  function jour() { try { return new Intl.DateTimeFormat('fr-CA', { timeZone: 'Europe/Brussels' }).format(new Date()); } catch (e) { return new Date().toISOString().slice(0, 10); } }
  function cleJour(j) {
    const s = 'campin-jeux|' + (j || jour()); let h = 2166136261;
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
    return h.toString(36);
  }
  function ouvert() {
    const q = new URLSearchParams(location.search), cle = cleJour();
    try {
      if (q.get('prof') === 'chouette') localStorage.setItem('jeux-prof', '1');
      if (q.get('cle') === cle) localStorage.setItem('jeux-cle', cle);
      if (q.has('prof') || q.has('cle')) { q.delete('prof'); q.delete('cle'); history.replaceState(null, '', location.pathname + (q.toString() ? '?' + q : '')); }
      return localStorage.getItem('jeux-prof') === '1' || localStorage.getItem('jeux-cle') === cle;
    } catch (e) { return false; }
  }
  function ferme(titre) {
    document.body.innerHTML = '<main style="max-width:520px;margin:12vh auto;padding:0 20px;font:18px/1.5 system-ui,sans-serif;text-align:center">'
      + '<h1>' + (titre || '🎲 Jeu de la classe') + '</h1><p>Le jeu s\'ouvre quand le professeur le lance.</p><p><b>Retourne sur ton cours.</b></p></main>';
  }
  window.Garde = { ouvert, ferme, cleJour, jour };
})();
