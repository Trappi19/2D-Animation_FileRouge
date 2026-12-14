import * as THREE from 'three';
import { creerLune } from './personnages.js';
import { lancerBoucle } from './boucle.js';
import { niveaux } from './niveaux.js';
import { construireNiveau, HAUTEUR_MUR } from './niveaux.js';

const canvas = document.querySelector('#jeu');

// ==================== SCÈNE, CAMÉRA, RENDU ====================
const scene = new THREE.Scene();

const camera = new THREE.PerspectiveCamera(50, innerWidth / innerHeight, 0.1, 200);

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);

// ==================== LUMIÈRES D'INTRO ====================
// Elles éclairent toute la carte pendant la vue du dessus (on les éteindra à l'étape 6).
const ambiance = new THREE.AmbientLight(0xffffff, 0.6);
const soleil = new THREE.DirectionalLight(0xffffff, 2);
soleil.position.set(5, 10, 4);   // en hauteur et un peu de biais → relief sur les murs
scene.add(ambiance, soleil);

// ==================== LE NIVEAU ====================
const niveau = construireNiveau(niveaux[0]);
scene.add(niveau.groupe);

// ==================== LA LUNE ====================
const lune = creerLune();
lune.scale.setScalar(0.5);            // rayon 1 → 0,5 : elle tient dans une case
lune.position.copy(niveau.depart);
lune.position.y = 0.5;                // posée sur le sol
scene.add(lune);

// ==================== CAMÉRA : VUE DU DESSUS ====================
// Place la caméra assez haut pour voir toute la carte.
function cadrerCarte() {
  const angle = THREE.MathUtils.degToRad(camera.fov / 2);   // demi-angle vertical
  // Hauteur nécessaire pour voir toute la profondeur…
  const hauteurPourProfondeur = (niveau.profondeur / 2) / Math.tan(angle);
  // …et toute la largeur (qui dépend du ratio de l'écran).
  const hauteurPourLargeur = (niveau.largeur / 2) / Math.tan(angle) / camera.aspect;
  // + 10 % de marge, + la hauteur des murs (leur sommet est plus près de la caméra)
  const hauteur = Math.max(hauteurPourProfondeur, hauteurPourLargeur) * 1.1 + HAUTEUR_MUR;

  camera.position.set(0, hauteur, 0.001);   // le 0.001 évite un bug quand on regarde pile vers le bas
  camera.lookAt(0, 0, 0);
}
cadrerCarte();

addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
  cadrerCarte();
});

// ==================== BOUCLE ====================
lancerBoucle(renderer, {
  selecteur: document.querySelector('#fps'),
  affichage: document.querySelector('#fps-reel'),
  mettreAJour: (delta) => {
    lune.rotation.y += 0.5 * delta;
  },
  dessiner: () => renderer.render(scene, camera),
});