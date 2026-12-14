// =============================================================
//  main.js — la scène 3D de l'aperçu (section « L'aperçu »)
//  Ordre du fichier :
//    1. Outils          4. Le décor (sol + grille)
//    2. La scène        5. Le personnage (lune + fantômes)
//    3. Caméra/rendu    6. Redimensionnement + boucle d'animation
// =============================================================
// ==================== * Import ====================

import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { lancerBoucle } from './src/boucle.js';
import { creerLune, creerFantome } from './src/personnages.js';

// ==================== 1. OUTILS ====================

// Lit une couleur définie dans style.css, par exemple couleur('--accent').
const couleur = (nom) => getComputedStyle(document.documentElement).getPropertyValue(nom).trim();

// Le <canvas id="scene"> de index.html, dans lequel three.js dessine.
const canvas = document.querySelector('#scene');


// ==================== 2. LA SCÈNE ====================

// La scène : le monde qui contient tous les objets.
const scene = new THREE.Scene();
scene.background = new THREE.Color(couleur('--fond'));
// Brouillard : les objets disparaissent dans la couleur de fond entre 20 et 60 unités.
scene.fog = new THREE.Fog(couleur('--fond'), 20, 60);

// Lumière ambiante : éclaire tout uniformément (évite les zones toutes noires).
scene.add(new THREE.AmbientLight(0xffffff, 0.7));

// Lumière directionnelle : comme un soleil, crée les ombres et le relief.
const soleil = new THREE.DirectionalLight(0xffffff, 2.5);
soleil.position.set(3, 4, 5);
scene.add(soleil);


// ==================== 3. CAMÉRA ET RENDU ====================

// La caméra : le point de vue (angle de vue, ratio, distance min, distance max).
const camera = new THREE.PerspectiveCamera(55, canvas.clientWidth / canvas.clientHeight, 0.1, 100);
camera.position.set(0, 4, 8);
camera.lookAt(0, 0, -10);

// Le moteur de rendu : il dessine la scène dans le canvas.
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2)); // net sans trop charger le GPU
renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);

// Permet de tourner autour de la scène à la souris.
const controles = new OrbitControls(camera, canvas);
controles.enableDamping = true; // petit amorti quand on lâche la souris


// ==================== 4. LE DÉCOR ====================

// Grille au sol, semi-transparente, qui part au loin (z négatif).
const grille = new THREE.GridHelper(140, 35, couleur('--texte'), couleur('--texte'));
grille.position.set(0, -0.98, -55);
grille.material.transparent = true;
grille.material.opacity = 0.3;
scene.add(grille);

// La piste : un plan couché à l'horizontale, juste sous la grille.
const sol = new THREE.Mesh(
  new THREE.PlaneGeometry(9, 140),
  new THREE.MeshStandardMaterial({ color: couleur('--decor') }),
);
sol.rotation.x = -Math.PI / 2; // un plan est vertical par défaut : on le couche
sol.position.set(0, -1, -55);
scene.add(sol);


// ==================== 5. LE PERSONNAGE ====================
// Arborescence :
//   personnage (Group)          → bouge / flotte en entier
//   ├── lune (Group)            → tourne sur elle-même
//   │   ├── sphere
//   │   └── cratères ×12
//   └── inclinaison (Group)     → penche l'orbite
//       └── orbite (Group)      → tourne autour de la lune
//           └── fantômes ×2

// --- La lune 
const lune = creerLune();

// --- Les fantômes ---

// L'orbite est rangée dans un groupe penché : on fait tourner « orbite »,
// et « inclinaison » garde l'angle fixe.
const inclinaison = new THREE.Group();
inclinaison.rotation.z = 0.35;

const orbite = new THREE.Group();
inclinaison.add(orbite);

// Deux fantômes à l'opposé l'un de l'autre (0° et 180°).
const rayonOrbite = 1.6;
for (const angle of [0, Math.PI]) {
  const fantome = creerFantome();
  const dehors = new THREE.Vector3(Math.cos(angle), 0, Math.sin(angle));
  fantome.position.copy(dehors).multiplyScalar(rayonOrbite);

  // Orientation : la tête dans le sens du mouvement, les yeux vers l'extérieur.
  const sens = new THREE.Vector3(dehors.z, 0, -dehors.x);
  const cote = new THREE.Vector3(0, -1, 0);
  fantome.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(cote, sens, dehors));
  orbite.add(fantome);
}

// --- Assemblage ---

const personnage = new THREE.Group();
personnage.scale.setScalar(0.85);
personnage.add(lune, inclinaison);
scene.add(personnage);

// Aide au debug : affiche les axes X (rouge), Y (vert), Z (bleu).
scene.add(new THREE.AxesHelper(2));


// ==================== 6. REDIMENSIONNEMENT ET ANIMATION ====================

// Quand la fenêtre change de taille, on adapte la caméra et le rendu.
window.addEventListener('resize', () => {
  camera.aspect = canvas.clientWidth / canvas.clientHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);
});

// Respecte le réglage « réduire les animations » du système.
const calme = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Boucle appelée à chaque image (~60 fois/s). « temps » est en millisecondes.
renderer.setAnimationLoop((temps) => {
  if (!calme) {
    lune.rotation.y = temps / 4000;                         // la lune tourne lentement
    orbite.rotation.y = temps / 640;                        // les fantômes : un tour en ~4 s
    personnage.position.y = Math.sin(temps / 400) * 0.08;   // le tout flotte de haut en bas
  }
  controles.update(); // obligatoire avec enableDamping
  renderer.render(scene, camera);
});

lancerBoucle(renderer, {
  selecteur: document.querySelector('#fps'),
  affichage: document.querySelector('#fps-reel'),
  mettreAJour: (delta, temps) => {
    if (!calme) {
      lune.rotation.y = temps / 4000;
      orbite.rotation.y = temps / 640;
      personnage.position.y = Math.sin(temps / 400) * 0.08;
    }
    controles.update();
  },
  dessiner: () => renderer.render(scene, camera),
});