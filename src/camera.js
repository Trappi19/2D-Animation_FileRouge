import * as THREE from 'three';
import { mouvementReduit } from './accessibilite.js';

const DISTANCE = 3.5;   // en arrière de la lune
const HAUTEUR = 2.6;    // au-dessus du sol (plus haut que les murs)
const DOUCEUR = 4;      // plus c'est grand, plus la caméra rattrape vite
const MARGE = 0.3;      // distance gardée entre la caméra et un mur

// Caméra à la 3e personne qui suit le joueur en douceur, sans traverser les murs.
export function creerCameraSuivi(camera, joueur, murs) {
  const cible = new THREE.Vector3();         // où la caméra VEUT aller
  const visee = new THREE.Vector3();         // le point qu'elle VEUT regarder
  const viseeActuelle = new THREE.Vector3(); // le point qu'elle regarde VRAIMENT
  let premiereImage = true;                  // pour couper la transition en « animations réduites »
  const rayon = new THREE.Raycaster();       // le « laser » pour détecter les murs
  const direction = new THREE.Vector3();

  function mettreAJour(delta) {
    // 1. Position idéale : derrière le joueur = l'inverse de « devant » → (+sin a, +cos a).
    const a = joueur.rotation.y;
    cible.set(
      joueur.position.x + Math.sin(a) * DISTANCE,
      HAUTEUR,
      joueur.position.z + Math.cos(a) * DISTANCE,
    );
    visee.set(joueur.position.x, 0.6, joueur.position.z);

    // 2. On s'en rapproche en douceur. lerp = parcourir une fraction t du chemin restant.
    //    Avec t = 1 - e^(-DOUCEUR × delta), le résultat est le même quel que soit le nombre de FPS.
    //    En « animations réduites », pas de grand glissement depuis la vue du dessus :
    //    à la première image, la caméra se place directement derrière la lune (t = 1).
    const t = (mouvementReduit && premiereImage) ? 1 : 1 - Math.exp(-DOUCEUR * delta);
    premiereImage = false;
    camera.position.lerp(cible, t);
    viseeActuelle.lerp(visee, t);

    // 3. Un mur entre la lune et la caméra ? On lance un rayon de la lune vers la caméra :
    //    s'il touche un mur avant d'arriver, on avance la caméra juste devant ce mur.
    direction.subVectors(camera.position, visee);
    const distanceCamera = direction.length();
    direction.normalize();
    rayon.set(visee, direction);
    rayon.far = distanceCamera;
    const touche = rayon.intersectObjects(murs)[0];   // le mur le plus proche (ou undefined)
    if (touche) {
      camera.position.copy(visee).addScaledVector(direction, Math.max(touche.distance - MARGE, 0.5));
    }

    camera.lookAt(viseeActuelle);
  }

  return { mettreAJour };
}