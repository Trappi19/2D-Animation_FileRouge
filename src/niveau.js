import * as THREE from 'three';
import { creerFantome } from './personnages.js';

export const TAILLE_CASE = 2;    // une case = 2 × 2 unités
export const HAUTEUR_MUR = 1.6;

// Transforme un plan (tableau de texte) en niveau 3D.
export function construireNiveau(plan) {
  const groupe = new THREE.Group();   // contient tout le niveau

  const lignes = plan.length;
  const colonnes = plan[0].length;
  const largeur = colonnes * TAILLE_CASE;     // taille en X
  const profondeur = lignes * TAILLE_CASE;    // taille en Z

  // (colonne, ligne) de la grille → position 3D du centre de la case.
  // On retire la moitié de la taille pour que le niveau soit centré sur (0, 0, 0).
  function versPosition(colonne, ligne) {
    return new THREE.Vector3(
      (colonne + 0.5) * TAILLE_CASE - largeur / 2,
      0,
      (ligne + 0.5) * TAILLE_CASE - profondeur / 2,
    );
  }

  // --- Le sol : un grand plan couché ---
  const sol = new THREE.Mesh(
    new THREE.PlaneGeometry(largeur, profondeur),
    new THREE.MeshStandardMaterial({ color: '#3a3346', roughness: 0.9 }),
  );
  sol.rotation.x = -Math.PI / 2;
  groupe.add(sol);

  // --- Les murs : la même forme et la même matière pour tous (plus léger) ---
  const formeMur = new THREE.BoxGeometry(TAILLE_CASE, HAUTEUR_MUR, TAILLE_CASE);
  const matiereMur = new THREE.MeshStandardMaterial({ color: '#6b5b95', roughness: 0.8 });

  // Ce qu'on retient du niveau, pour le reste du jeu.
  let depart = null;
  let sortie = null;
  let portail = null;     // le disque lumineux de la sortie (on l'anime dans jeu.js)
  const fantomes = [];
  const murs = [];        // la liste des murs, pour que la caméra puisse les détecter

  // On parcourt la grille case par case.
  plan.forEach((texteLigne, ligne) => {
    [...texteLigne].forEach((lettre, colonne) => {
      const position = versPosition(colonne, ligne);

      if (lettre === '#') {
        const mur = new THREE.Mesh(formeMur, matiereMur);
        mur.position.copy(position);
        mur.position.y = HAUTEUR_MUR / 2;   // posé sur le sol (le centre est au milieu de la boîte)
        mur.castShadow = true;              // projette une ombre
        mur.receiveShadow = true;           // reçoit l'ombre des autres
        groupe.add(mur);
        murs.push(mur);
      }

      if (lettre === 'L') depart = position;

      if (lettre === 'S') {
        sortie = position;
        // Un disque lumineux au sol pour repérer la sortie.
        portail = new THREE.Mesh(
          new THREE.CylinderGeometry(0.7, 0.7, 0.05, 32),
          new THREE.MeshStandardMaterial({ color: '#11c0c0', emissive: '#11c0c0', emissiveIntensity: 1 }),
        );
        portail.position.copy(position);
        groupe.add(portail);
      }

      if (lettre === 'F') {
        const fantome = creerFantome();
        fantome.scale.setScalar(1.5);
        fantome.position.copy(position);
        fantome.position.y = 0.8;
        fantome.traverse((piece) => { piece.castShadow = true; });   // chaque morceau projette une ombre
        groupe.add(fantome);
        fantomes.push(fantome);
      }
    });
  });

  // (x, z) en 3D → la case de la grille qui contient ce point. C'est l'inverse de versPosition.
  function versCase(x, z) {
    return {
      colonne: Math.floor((x + largeur / 2) / TAILLE_CASE),
      ligne: Math.floor((z + profondeur / 2) / TAILLE_CASE),
    };
  }

  // Cette case est-elle un mur ? (en dehors de la carte = mur)
  function caseEstMur(colonne, ligne) {
    const lettre = plan[ligne]?.[colonne];
    return lettre === undefined || lettre === '#';
  }

  // Cette position 3D (x, z) tombe-t-elle dans un mur ? Sert aux collisions de la lune.
  function estMur(x, z) {
    const { colonne, ligne } = versCase(x, z);
    return caseEstMur(colonne, ligne);
  }

  return { groupe, largeur, profondeur, depart, sortie, portail, fantomes, murs, estMur, versCase, versPosition, caseEstMur };
}