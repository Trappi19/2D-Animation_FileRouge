import * as THREE from 'three';
import { creerLune } from './personnages.js';
import { TAILLE_CASE } from './niveau.js';

const RAYON = 0.5;              // taille de la lune dans le jeu
const VITESSE = 4;              // unités par seconde
const VITESSE_ROTATION = 2.5;   // radians par seconde (≈ 140°/s)

const INTENSITE_LUMIERE = 25;   // puissance de la lumière de la lune
const PORTEE_LUMIERE = 9;       // au-delà de cette distance, elle n'éclaire plus
const LUEUR_ALLUMEE = 0.3;      // à quel point la lune brille elle-même
const LUEUR_ETEINTE = 0.04;     // éteinte : on la devine à peine
const VITESSE_BASCULE = 10;     // vitesse d'allumage / extinction

// ==================== CLAVIER ====================
// On note quelles touches sont enfoncées. e.code = touche PHYSIQUE :
// 'KeyW' est la touche Z sur un clavier AZERTY (et W en QWERTY) → ça marche partout.
const touches = {};
// Espace (ou 💡) est une touche « à bascule » : on retient l'appui jusqu'à la prochaine image,
// pour ne jamais le rater, même si le doigt est relevé très vite.
let demandeBascule = false;
const touchesDuJeu = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'];

addEventListener('keydown', (e) => {
  touches[e.code] = true;
  if (e.code === 'Space' && !e.repeat) demandeBascule = true;   // repeat = touche maintenue enfoncée
  if (touchesDuJeu.includes(e.code)) e.preventDefault();   // empêche la page de défiler
});
addEventListener('keyup', (e) => { touches[e.code] = false; });

// ==================== BOUTONS TACTILES ====================
// Chaque bouton qui a un attribut data-touche (ex. data-touche="KeyW") fait EXACTEMENT comme la touche :
// doigt posé → touches.KeyW = true, doigt levé → false. Le reste du code ne voit pas la différence.
// Les « pointer events » marchent avec le doigt ET la souris, et gèrent plusieurs doigts à la fois.
for (const bouton of document.querySelectorAll('[data-touche]')) {
  const code = bouton.dataset.touche;

  bouton.addEventListener('pointerdown', (e) => {
    e.preventDefault();                                     // pas de zoom / sélection de texte
    try { bouton.setPointerCapture(e.pointerId); } catch {} // garde le doigt même s'il glisse un peu
    touches[code] = true;
    if (code === 'Space') demandeBascule = true;
    bouton.classList.add('appuye');
  });

  const relacher = () => {
    touches[code] = false;
    bouton.classList.remove('appuye');
  };
  bouton.addEventListener('pointerup', relacher);
  bouton.addEventListener('pointercancel', relacher);       // ex. appel entrant, geste système
  bouton.addEventListener('lostpointercapture', relacher);
}

// ==================== LE JOUEUR ====================
export function creerJoueur(niveau) {
  // « joueur » porte la position et l'orientation ; « lune » est dedans et roule.
  const joueur = new THREE.Group();
  const lune = creerLune();
  lune.scale.setScalar(RAYON);
  lune.position.y = RAYON;          // posée sur le sol
  joueur.add(lune);
  joueur.position.copy(niveau.depart);

  // ---------- La lumière de la lune ----------
  // PointLight = une ampoule : elle éclaire dans toutes les directions autour d'elle.
  const lumiere = new THREE.PointLight('#cfe0ff', INTENSITE_LUMIERE, PORTEE_LUMIERE, 2);
  lumiere.position.y = 1.8;            // au-dessus de la lune (sinon la lune la bloque)
  lumiere.castShadow = true;           // les murs et les fantômes projettent une ombre
  lumiere.shadow.mapSize.set(512, 512);   // précision des ombres
  lumiere.shadow.bias = -0.005;           // évite des « rayures » parasites sur les murs
  joueur.add(lumiere);                 // accrochée au groupe → elle suit la lune (sans rouler avec elle)

  // La lune brille elle-même (emissive) : on récupère les matières de ses morceaux.
  const matieresLune = new Set();
  lune.traverse((piece) => { if (piece.isMesh) matieresLune.add(piece.material); });
  for (const matiere of matieresLune) matiere.emissive.set('#cfe0ff');

  let allumee = true;
  demandeBascule = false;    // un appui fait avant ce niveau ne compte pas

  // Orientation de départ : la première direction sans mur (haut, droite, bas, gauche).
  for (const angle of [0, -Math.PI / 2, Math.PI, Math.PI / 2]) {
    const x = joueur.position.x - Math.sin(angle) * TAILLE_CASE;
    const z = joueur.position.z - Math.cos(angle) * TAILLE_CASE;
    if (!niveau.estMur(x, z)) {
      joueur.rotation.y = angle;
      break;
    }
  }

  // La lune (un cercle de rayon RAYON) tient-elle à la position (x, z) ?
  // On teste 8 points autour d'elle : s'il y en a un dans un mur → non.
  function estLibre(x, z) {
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      if (niveau.estMur(x + Math.cos(a) * RAYON, z + Math.sin(a) * RAYON)) return false;
    }
    return true;
  }

  function mettreAJour(delta) {
    // ---------- Allumer / éteindre avec Espace ----------
    // On bascule seulement au MOMENT où la touche est enfoncée (pas tant qu'elle reste enfoncée).
    if (demandeBascule) {
      allumee = !allumee;
      demandeBascule = false;
    }

    // On va en douceur vers l'intensité voulue (même technique que la caméra).
    const t = 1 - Math.exp(-VITESSE_BASCULE * delta);
    lumiere.intensity = THREE.MathUtils.lerp(lumiere.intensity, allumee ? INTENSITE_LUMIERE : 0, t);
    const lueur = THREE.MathUtils.lerp(
      [...matieresLune][0].emissiveIntensity, allumee ? LUEUR_ALLUMEE : LUEUR_ETEINTE, t,
    );
    for (const matiere of matieresLune) matiere.emissiveIntensity = lueur;

    // -1, 0 ou 1 selon les touches
    let tourner = 0;
    let avancer = 0;
    if (touches.KeyA || touches.ArrowLeft) tourner += 1;    // Q en AZERTY
    if (touches.KeyD || touches.ArrowRight) tourner -= 1;
    if (touches.KeyW || touches.ArrowUp) avancer += 1;      // Z en AZERTY
    if (touches.KeyS || touches.ArrowDown) avancer -= 1;

    // Tourner sur place
    joueur.rotation.y += tourner * VITESSE_ROTATION * delta;

    // Avancer dans la direction où on regarde.
    // En three.js, « devant » = -Z. Après une rotation d'angle a : devant = (-sin a, -cos a).
    const distance = avancer * VITESSE * delta;
    const a = joueur.rotation.y;
    const dx = -Math.sin(a) * distance;
    const dz = -Math.cos(a) * distance;

    // X et Z testés séparément : contre un mur, on glisse le long au lieu de se bloquer.
    if (estLibre(joueur.position.x + dx, joueur.position.z)) joueur.position.x += dx;
    if (estLibre(joueur.position.x, joueur.position.z + dz)) joueur.position.z += dz;

    // La lune roule : tourner d'un angle = distance / rayon (comme une roue).
    lune.rotation.x -= distance / RAYON;
  }

  // estAllumee() servira aux fantômes : ils ne voient la lune que si elle brille.
  return { objet: joueur, mettreAJour, estAllumee: () => allumee };
}