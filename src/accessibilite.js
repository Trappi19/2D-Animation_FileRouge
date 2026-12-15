// Le réglage système « réduire les animations » (Windows : Paramètres > Accessibilité > Effets visuels).
// true = la personne préfère moins de mouvement : on coupe les mouvements qui ne servent pas au jeu.
export const mouvementReduit = matchMedia('(prefers-reduced-motion: reduce)').matches;

// Mode tactile : écran tactile (pointer: coarse), ou écran de moins de 450 px dans un sens ou dans l'autre.
// ⚠️ La même condition est écrite dans le CSS de jeu.html : les deux doivent rester identiques.
export const requeteTactile = matchMedia('(pointer: coarse), (max-width: 449px), (max-height: 449px)');

// Choisit la consigne à afficher selon le mode : consigne('Appuie sur Entrée', "Touche l'écran").
export function consigne(clavier, tactile) {
  return requeteTactile.matches ? tactile : clavier;
}
