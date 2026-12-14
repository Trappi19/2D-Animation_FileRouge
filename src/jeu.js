import * as THREE from 'three';
import { lancerBoucle } from './boucle.js';
import { niveaux } from './niveaux.js';
import { construireNiveau, HAUTEUR_MUR } from './niveau.js';
import { creerJoueur } from './joueur.js';
import { creerCameraSuivi } from './camera.js';
import { creerFantomes } from './fantomes.js';

const canvas = document.querySelector('#jeu');

// ==================== SCÈNE, CAMÉRA, RENDU ====================
const scene = new THREE.Scene();

const camera = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, 0.05, 200);

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;                  // active les ombres
renderer.shadowMap.type = THREE.PCFShadowMap;       // ombres aux bords lissés

// ==================== LUMIÈRES D'INTRO ====================
// Elles éclairent toute la carte pendant la vue du dessus, puis s'éteignent.
const AMBIANCE_JOUR = 0.6;
const SOLEIL_JOUR = 2;
const AMBIANCE_NUIT = 0.02;   // presque rien : on devine juste les formes
const DUREE_EXTINCTION = 1.5; // secondes pour passer du jour à la nuit

const ambiance = new THREE.AmbientLight(0xffffff, AMBIANCE_JOUR);
const soleil = new THREE.DirectionalLight(0xffffff, SOLEIL_JOUR);
soleil.position.set(5, 10, 4);   // en hauteur et un peu de biais → relief sur les murs
scene.add(ambiance, soleil);

// ==================== LE NIVEAU ====================
const niveau = construireNiveau(niveaux[0]);
scene.add(niveau.groupe);

// ==================== LE JOUEUR ====================
const joueur = creerJoueur(niveau);
scene.add(joueur.objet);

// ==================== LES FANTÔMES ====================
const fantomes = creerFantomes(niveau, joueur);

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
  mettreAJour: (delta, temps) => {
    chrono += delta;
    if (etat === 'intro' && chrono >= DUREE_INTRO) etat = 'jeu';

    if (etat === 'jeu') {
        // Extinction progressive : t va de 0 (jour) à 1 (nuit) en DUREE_EXTINCTION secondes.
        const t = Math.min((chrono - DUREE_INTRO) / DUREE_EXTINCTION, 1);
        ambiance.intensity = THREE.MathUtils.lerp(AMBIANCE_JOUR, AMBIANCE_NUIT, t);
        soleil.intensity = THREE.MathUtils.lerp(SOLEIL_JOUR, 0, t);

        joueur.mettreAJour(delta);
        fantomes.mettreAJour(delta, temps);
        cameraSuivi.mettreAJour(delta);   
            
        // Attrapé ? Lumière rouge, puis on recommence le niveau.
        if (fantomes.aAttrape()) {
            etat = 'perdu';
            ambiance.color.set('#ff0000');
            ambiance.intensity = 1;
            setTimeout(() => location.reload(), 1500);
        }// la caméra glisse du dessus vers l'arrière de la lune
    }
  },
  dessiner: () => renderer.render(scene, camera),
});