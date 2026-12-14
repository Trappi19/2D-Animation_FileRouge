// =============================================================
//  main.js — la scène 3D de l'aperçu (section « L'aperçu »)
//  Ordre du fichier :
//    1. Outils          4. Le décor (sol + grille)
//    2. La scène        5. Le personnage (lune + fantômes)
//    3. Caméra/rendu    6. Redimensionnement + boucle d'animation
// =============================================================
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';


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

// --- La lune ---

const lune = new THREE.Group();

// Le corps de la lune : une sphère grise mate (rayon 1).
const sphere = new THREE.Mesh(
  new THREE.SphereGeometry(1, 64, 32),
  new THREE.MeshStandardMaterial({ color: '#cccccc', roughness: 1 }),
);
lune.add(sphere);

// Les cratères : [angle horizontal, angle vertical, taille], angles en degrés.
const crateres = [
  [20, 35, 0.28], [-30, 10, 0.18], [60, -20, 0.22], [0, -45, 0.3],
  [-70, 40, 0.12], [100, 15, 0.2], [150, -30, 0.25], [-120, -10, 0.16],
  [200, 45, 0.14], [-160, 25, 0.22], [40, 70, 0.1], [80, -60, 0.15],
];
const matiereCratere = new THREE.MeshStandardMaterial({ color: '#a5a5a5', roughness: 1 });

for (const [h, v, taille] of crateres) {
  // Conversion des angles en un point de la surface de la sphère.
  const theta = THREE.MathUtils.degToRad(h);
  const phi = THREE.MathUtils.degToRad(v);
  const direction = new THREE.Vector3(
    Math.cos(phi) * Math.sin(theta),
    Math.sin(phi),
    Math.cos(phi) * Math.cos(theta),
  );

  const cratere = new THREE.Mesh(new THREE.SphereGeometry(taille, 24, 12), matiereCratere);
  cratere.scale.z = 0.15;                              // aplati comme une pastille
  cratere.position.copy(direction);                    // posé sur la surface
  cratere.lookAt(direction.clone().multiplyScalar(2)); // tourné vers l'extérieur
  lune.add(cratere);
}

// --- Les fantômes ---

// Fabrique un fantôme : tête, corps, bas ondulé, yeux et bouche.
function creerFantome() {
  const fantome = new THREE.Group();
  const blanc = new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#ffffff', emissiveIntensity: 0.25 });
  const noir = new THREE.MeshBasicMaterial({ color: '#000000' });

  const tete = new THREE.Mesh(new THREE.SphereGeometry(0.25, 32, 16), blanc);
  tete.position.y = 0.2;

  const corps = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.4, 32), blanc);

  fantome.add(tete, corps);

  // Le bas ondulé : 6 petites boules réparties en cercle.
  for (let i = 0; i < 6; i++) {
    const angle = (i / 6) * Math.PI * 2;
    const vague = new THREE.Mesh(new THREE.SphereGeometry(0.09, 16, 8), blanc);
    vague.position.set(Math.cos(angle) * 0.16, -0.2, Math.sin(angle) * 0.16);
    fantome.add(vague);
  }

  // Les yeux et la bouche [x, y, rayon], sur la face avant (+z).
  for (const [x, y, r] of [[-0.09, 0.28, 0.045], [0.09, 0.28, 0.045], [0, 0.14, 0.065]]) {
    const point = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 8), noir);
    point.position.set(x, y, 0.23);
    fantome.add(point);
  }

  return fantome;
}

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