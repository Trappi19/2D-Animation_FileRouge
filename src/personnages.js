import * as THREE from 'three';

// ==================== LA LUNE ====================
// Une sphère grise + 12 cratères, rangés dans un Group.
export function creerLune() {
  const lune = new THREE.Group();

  const sphere = new THREE.Mesh(
    new THREE.SphereGeometry(1, 64, 32),
    new THREE.MeshStandardMaterial({ color: '#cccccc', roughness: 1 }),
  );
  lune.add(sphere);

  // [angle horizontal, angle vertical, taille], angles en degrés.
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
    cratere.scale.z = 0.15;                              // aplati comme une pastille
    cratere.position.copy(direction);                    // posé sur la surface
    cratere.lookAt(direction.clone().multiplyScalar(2)); // tourné vers l'extérieur
    lune.add(cratere);
  }

  return lune;
}

// ==================== UN FANTÔME ====================
// Tête, corps, bas ondulé, yeux et bouche, rangés dans un Group.
export function creerFantome() {
  const fantome = new THREE.Group();
  const blanc = new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#ffffff', emissiveIntensity: 0.25 });
  const noir = new THREE.MeshBasicMaterial({ color: '#000000' });

  const tete = new THREE.Mesh(new THREE.SphereGeometry(0.25, 32, 16), blanc);
  tete.position.y = 0.2;
  const corps = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.4, 32), blanc);
  fantome.add(tete, corps);

  // Le bas ondulé : 6 petites boules en cercle.
  for (let i = 0; i < 6; i++) {
    const angle = (i / 6) * Math.PI * 2;
    const vague = new THREE.Mesh(new THREE.SphereGeometry(0.09, 16, 8), blanc);
    vague.position.set(Math.cos(angle) * 0.16, -0.2, Math.sin(angle) * 0.16);
    fantome.add(vague);
  }

  // Yeux et bouche [x, y, rayon], sur la face avant (+z).
  for (const [x, y, r] of [[-0.09, 0.28, 0.045], [0.09, 0.28, 0.045], [0, 0.14, 0.065]]) {
    const point = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 8), noir);
    point.position.set(x, y, 0.23);
    fantome.add(point);
  }
  
  // On garde la matière des yeux sous la main pour pouvoir changer leur couleur (yeux rouges en chasse).
  fantome.userData.matiereYeux = noir;
  return fantome;
}