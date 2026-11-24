// Le JavaScript de ton jeu. Il reste vide jusqu'au TP 3 du jour 2.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const canvas = document.querySelector('#scene');

// La scène : le monde qui contient tous les objets.
const scene = new THREE.Scene();

// Couleur accent
const accent = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim();
const decor = getComputedStyle(document.documentElement).getPropertyValue('--decor').trim();


// AmbiantLight -> lumière
scene.add(new THREE.AmbientLight(0xffffff, 0.7));
const soleil = new THREE.DirectionalLight(0xffffff, 2.5);
soleil.position.set(3, 4, 5);
scene.add(soleil);

// La caméra : le point de vue.
const camera = new THREE.PerspectiveCamera(50, canvas.clientWidth / canvas.clientHeight, 0.1, 100);
camera.position.set(0, 1.2, 4);
camera.lookAt(0, 0, 0);

// Le moteur de rendu : il dessine dans le canvas.
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);

// Bonus 1 : tourner autour à la souris.
const controles = new OrbitControls(camera, canvas);
controles.enableDamping = true; // un petit amorti quand on lâche la souris


/* ==================== LE CUBE ====================
const cube = new THREE.Mesh(
  new THREE.BoxGeometry(1.4, 1.4, 1.4),
  new THREE.MeshStandardMaterial({ color: accent }),
);
cube.rotation.x = 0.4;
scene.add(cube);

// Bonus 3 : une deuxième forme, accrochée au cube (elle le suit partout).
const chapeau = new THREE.Mesh(
  new THREE.ConeGeometry(0.6, 0.9, 32),
  new THREE.MeshStandardMaterial({ color: decor }),
);
chapeau.position.y = 1.15; // posé sur le dessus du cube
cube.add(chapeau);

// Bonus 2 : cinq petites sphères en cercle autour du personnage.
for (let i = 0; i < 5; i++) {
  const angle = (i / 5) * Math.PI * 2;
  const sphere = new THREE.Mesh(
    new THREE.SphereGeometry(0.15, 32, 16),
    new THREE.MeshStandardMaterial({ color: decor }),
  );
  sphere.position.set(Math.cos(angle) * 2, (i % 2) * 0.6 - 0.3, Math.sin(angle) * 2);
  scene.add(sphere);
}
*/

// ==================== LA LUNE 3D ====================
// Pour revenir au cube : commente ce bloc, décommente celui du cube au-dessus,
// et échange les lignes marquées « cube » / « lune » dans la boucle en bas.

// Le personnage : un groupe qui contient la lune et l'orbite des fantômes.
const personnage = new THREE.Group();
personnage.scale.setScalar(0.85);
scene.add(personnage);

// La lune : une sphère grise mate.
const lune = new THREE.Mesh(
  new THREE.SphereGeometry(1, 64, 32),
  new THREE.MeshStandardMaterial({ color: '#cccccc', roughness: 1 }),
);
personnage.add(lune);

// Les cratères : des sphères aplaties, plus foncées, posées sur la surface.
// [angle horizontal, angle vertical, taille] en degrés.
const crateres = [
  [20, 35, 0.28], [-30, 10, 0.18], [60, -20, 0.22], [0, -45, 0.3],
  [-70, 40, 0.12], [100, 15, 0.2], [150, -30, 0.25], [-120, -10, 0.16],
  [200, 45, 0.14], [-160, 25, 0.22], [40, 70, 0.1], [80, -60, 0.15],
];
const matiereCratere = new THREE.MeshStandardMaterial({ color: '#a5a5a5', roughness: 1 });
for (const [h, v, taille] of crateres) {
  const theta = THREE.MathUtils.degToRad(h);
  const phi = THREE.MathUtils.degToRad(v);
  const direction = new THREE.Vector3(
    Math.cos(phi) * Math.sin(theta),
    Math.sin(phi),
    Math.cos(phi) * Math.cos(theta),
  );
  const cratere = new THREE.Mesh(new THREE.SphereGeometry(taille, 24, 12), matiereCratere);
  cratere.scale.z = 0.15;                 // on l'aplatit comme une pastille
  cratere.position.copy(direction);       // posé sur la surface (rayon 1)
  cratere.lookAt(direction.clone().multiplyScalar(2)); // tourné vers l'extérieur
  lune.add(cratere);
}

// Un fantôme : tête ronde, corps, bas ondulé, deux yeux et une bouche.
function creerFantome() {
  const fantome = new THREE.Group();
  const blanc = new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#ffffff', emissiveIntensity: 0.25 });
  const noir = new THREE.MeshBasicMaterial({ color: '#000000' });

  const tete = new THREE.Mesh(new THREE.SphereGeometry(0.25, 32, 16), blanc);
  tete.position.y = 0.2;
  fantome.add(tete);

  const corps = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.4, 32), blanc);
  fantome.add(corps);

  // Le bas ondulé : des petites boules tout autour.
  for (let i = 0; i < 6; i++) {
    const angle = (i / 6) * Math.PI * 2;
    const vague = new THREE.Mesh(new THREE.SphereGeometry(0.09, 16, 8), blanc);
    vague.position.set(Math.cos(angle) * 0.16, -0.2, Math.sin(angle) * 0.16);
    fantome.add(vague);
  }

  // Les yeux et la bouche, sur la face avant (+z).
  for (const [x, y, r] of [[-0.09, 0.28, 0.045], [0.09, 0.28, 0.045], [0, 0.14, 0.065]]) {
    const point = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 8), noir);
    point.position.set(x, y, 0.23);
    fantome.add(point);
  }
  return fantome;
}

// L'orbite : un groupe incliné qui tourne, avec deux fantômes à l'opposé.
const inclinaison = new THREE.Group();
inclinaison.rotation.z = 0.35;
personnage.add(inclinaison);

const orbite = new THREE.Group();
inclinaison.add(orbite);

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

scene.add(new THREE.AxesHelper(2));


window.addEventListener('resize', () => {
  camera.aspect = canvas.clientWidth / canvas.clientHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);
});


// Bonus 4 : la version calme.
const calme = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

renderer.setAnimationLoop((temps) => {
  if (!calme) {
    // cube.rotation.y = temps / 1000;                      // cube
    lune.rotation.y = temps / 4000;                         // lune
    orbite.rotation.y = temps / 640;                        // lune : un tour en ~4 s
    personnage.position.y = Math.sin(temps / 400) * 0.08;   // lune : elle flotte
  }
  controles.update(); // nécessaire avec enableDamping
  renderer.render(scene, camera);
});


