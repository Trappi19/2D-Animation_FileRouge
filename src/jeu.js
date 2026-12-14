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

// ==================== L'INTERFACE (HTML par-dessus le canvas) ====================
const infoNiveau = document.querySelector('#info-niveau');
const message = document.querySelector('#message');
const messageTitre = document.querySelector('#message-titre');
const messageTexte = document.querySelector('#message-texte');

function afficherMessage(titre, texte) {
  messageTitre.textContent = titre;
  messageTexte.textContent = texte;
  message.classList.add('visible');
}

function cacherMessage() {
  message.classList.remove('visible');
}

// ==================== ÉTAT DE LA PARTIE ====================
// etat : 'intro' → 'jeu' → 'perdu' | 'gagne' | 'fin' (dernier niveau réussi)
const DUREE_INTRO = 3;
const DISTANCE_SORTIE = 0.9;   // à quelle distance du centre de la sortie on a gagné

let etat = 'intro';
let chrono = 0;
let indexNiveau = 0;
let enPause = false;

// Ce qui change à chaque niveau (on les recrée à chaque chargement).
let niveau;
let joueur;
let fantomes;
let cameraSuivi;

// ==================== CHARGER UN NIVEAU ====================
// Sert au début, pour recommencer après une défaite, et pour passer au niveau suivant.
function chargerNiveau(index) {
  // 1. On retire l'ancien niveau et l'ancien joueur de la scène (s'il y en a).
  if (niveau) scene.remove(niveau.groupe, joueur.objet);

  // 2. On construit tout le nouveau niveau.
  indexNiveau = index;
  niveau = construireNiveau(niveaux[index]);
  joueur = creerJoueur(niveau);
  fantomes = creerFantomes(niveau, joueur);
  cameraSuivi = creerCameraSuivi(camera, joueur.objet, niveau.murs);
  scene.add(niveau.groupe, joueur.objet);

  // 3. On remet la lumière du jour et la vue du dessus.
  ambiance.color.set('#ffffff');
  ambiance.intensity = AMBIANCE_JOUR;
  soleil.intensity = SOLEIL_JOUR;
  cadrerCarte();

  // 4. On repart en intro.
  etat = 'intro';
  chrono = 0;
  enPause = false;
  infoNiveau.textContent = `Niveau ${index + 1} / ${niveaux.length}`;
  afficherMessage(`Niveau ${index + 1}`, 'Mémorise le plan…');
}

// ==================== FIN DE NIVEAU ====================
function perdre() {
  etat = 'perdu';
  ambiance.color.set('#ff0000');
  ambiance.intensity = 1;
  afficherMessage('Attrapé !', 'Appuie sur Entrée pour recommencer');
}

function gagner() {
  // Toute la carte se rallume : on voit le chemin parcouru.
  ambiance.intensity = AMBIANCE_JOUR;
  soleil.intensity = SOLEIL_JOUR;

  if (indexNiveau + 1 < niveaux.length) {
    etat = 'gagne';
    afficherMessage('Niveau réussi !', 'Appuie sur Entrée pour continuer');
  } else {
    etat = 'fin';
    afficherMessage('Tu as vaincu les fantômes 🌙', 'Appuie sur Entrée pour rejouer');
  }
}

// Entrée : recommencer, continuer ou rejouer selon la situation.
addEventListener('keydown', (e) => {
  if (e.code !== 'Enter') return;
  if (etat === 'perdu') chargerNiveau(indexNiveau);
  else if (etat === 'gagne') chargerNiveau(indexNiveau + 1);
  else if (etat === 'fin') chargerNiveau(0);
});

// ==================== PAUSE ====================
// La pause n'est possible que pendant la partie (pas pendant l'intro ni sur un écran de fin).
function basculerPause() {
  if (etat !== 'jeu') return;
  enPause = !enPause;
  if (enPause) afficherMessage('Pause', 'Appuie sur P pour reprendre');
  else cacherMessage();
}

addEventListener('keydown', (e) => {
  if (e.code === 'KeyP' || e.code === 'Escape') basculerPause();
});

// Pause automatique si on quitte la fenêtre (autre onglet, clic à côté de la vitrine…).
addEventListener('blur', () => {
  if (!enPause) basculerPause();
});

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

addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
  if (etat === 'intro') cadrerCarte();
});

// ==================== C'EST PARTI ====================
chargerNiveau(0);

lancerBoucle(renderer, {
  selecteur: document.querySelector('#fps'),
  affichage: document.querySelector('#fps-reel'),
  mettreAJour: (delta, temps) => {
    if (enPause) return;   // en pause, plus rien ne bouge (mais l'image reste affichée)

    chrono += delta;

    // La sortie pulse pour qu'on la repère dans le noir.
    niveau.portail.material.emissiveIntensity = 0.6 + Math.sin(temps / 300) * 0.4;

    if (etat === 'intro' && chrono >= DUREE_INTRO) {
      etat = 'jeu';
      cacherMessage();
    }

    if (etat === 'jeu') {
      // Extinction progressive : t va de 0 (jour) à 1 (nuit) en DUREE_EXTINCTION secondes.
      const t = Math.min((chrono - DUREE_INTRO) / DUREE_EXTINCTION, 1);
      ambiance.intensity = THREE.MathUtils.lerp(AMBIANCE_JOUR, AMBIANCE_NUIT, t);
      soleil.intensity = THREE.MathUtils.lerp(SOLEIL_JOUR, 0, t);

      joueur.mettreAJour(delta);
      fantomes.mettreAJour(delta, temps);
      cameraSuivi.mettreAJour(delta);   // la caméra glisse du dessus vers l'arrière de la lune

      // Fin du niveau ?
      if (fantomes.aAttrape()) {
        perdre();
      } else if (joueur.objet.position.distanceTo(niveau.sortie) < DISTANCE_SORTIE) {
        gagner();
      }
    }
  },
  dessiner: () => renderer.render(scene, camera),
});