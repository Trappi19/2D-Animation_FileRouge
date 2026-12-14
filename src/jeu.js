import * as THREE from 'three';
import { lancerBoucle } from './boucle.js';
import { niveaux } from './niveau.js';
import { construireNiveau, HAUTEUR_MUR } from './niveau.js';
import { creerJoueur } from './joueur.js';
import { creerCameraSuivi } from './camera.js';

const canvas = document.querySelector('#jeu');

// ==================== SCÈNE, CAMÉRA, RENDU ====================
const scene = new THREE.Scene();

const camera = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, 0.05, 200);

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

// ==================== LE JOUEUR ====================
const joueur = creerJoueur(niveau);
scene.add(joueur.objet);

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

// ==================== CAMÉRA : 3e PERSONNE ====================
const cameraSuivi = creerCameraSuivi(camera, joueur.objet, niveau.murs);

// ==================== ÉTATS DU JEU ====================
// 'intro' : vue du dessus pendant DUREE_INTRO secondes, puis 'jeu'.
const DUREE_INTRO = 3;
let etat = 'intro';
let chrono = 0;

addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
  if (etat === 'intro') cadrerCarte();
});

// ==================== BOUCLE ====================
lancerBoucle(renderer, {
  selecteur: document.querySelector('#fps'),
  affichage: document.querySelector('#fps-reel'),
  mettreAJour: (delta) => {
    chrono += delta;
    if (etat === 'intro' && chrono >= DUREE_INTRO) etat = 'jeu';

    if (etat === 'jeu') {
      joueur.mettreAJour(delta);
      cameraSuivi.mettreAJour(delta);   // la caméra glisse du dessus vers l'arrière de la lune
    }
  },
  dessiner: () => renderer.render(scene, camera),
});