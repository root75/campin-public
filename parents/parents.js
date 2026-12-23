/* Le jeu de la page des parents : TurboWarp pèse lourd, il ne se charge donc qu'au clic.
   Sans clavier (téléphone, tablette), le bouton reste caché : le niveau se joue aux flèches. */
(function () {
  'use strict';
  const bouton = document.getElementById('jouer'), ecran = document.getElementById('ecran');
  if (!window.matchMedia('(any-pointer: fine)').matches) return;
  document.getElementById('touches').textContent = 'Flèches gauche et droite pour marcher, flèche haut pour sauter. Le but : toucher le vert sans tomber dans le rouge.';
  bouton.hidden = false;
  bouton.addEventListener('click', () => {
    const projet = new URL('../labo-08/squelette-niveau.sb3', location.href).href;
    const cadre = document.createElement('iframe');
    cadre.title = 'Le niveau de départ, à jouer';
    cadre.allowFullscreen = true;
    cadre.src = '../turbowarp/embed.html?autoplay&project_url=' + encodeURIComponent(projet);
    cadre.addEventListener('load', () => cadre.focus());
    ecran.replaceChildren(cadre);
    bouton.hidden = true;
  });
})();
