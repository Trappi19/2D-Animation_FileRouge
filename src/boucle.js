// Boucle d'animation partagée : limite de FPS + delta.
// Utilisée par main.js (aperçu) et src/jeu.js (le jeu).
export function lancerBoucle(renderer, { selecteur, affichage, mettreAJour, dessiner }) {
  // Le choix est gardé dans le navigateur : le même sur l'accueil et dans le jeu.
  try { selecteur.value = localStorage.getItem('fpsMax') ?? '60'; } catch {}
  let fpsMax = Number(selecteur.value);

  selecteur.addEventListener('change', () => {
    fpsMax = Number(selecteur.value);
    try { localStorage.setItem('fpsMax', selecteur.value); } catch {}
  });

  let prochaineImage = 0;   // moment (ms) où on aura le droit de dessiner
  let derniereImage = 0;    // moment de la dernière image dessinée
  let compteur = 0;
  let debutSeconde = 0;

  renderer.setAnimationLoop((temps) => {
    // Trop tôt ? On saute cette image (1 ms de tolérance).
    if (temps < prochaineImage - 1) return;
    prochaineImage = Math.max(prochaineImage + 1000 / fpsMax, temps);

    // Secondes écoulées depuis l'image précédente (max 0,1 s après une pause).
    const delta = Math.min((temps - derniereImage) / 1000, 0.1);
    derniereImage = temps;

    mettreAJour(delta, temps);
    dessiner();

    // FPS réels, mis à jour chaque seconde.
    compteur++;
    if (temps - debutSeconde >= 1000) {
      if (affichage) affichage.textContent = `(${compteur} réels)`;
      compteur = 0;
      debutSeconde = temps;
    }
  });
}