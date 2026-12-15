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
// etat : 'titre' → 'intro' → 'jeu' → 'perdu' | 'gagne' | 'fin' (dernier niveau réussi) | 'gameover' (plus de vie)
const DUREE_INTRO = 3;
const DISTANCE_SORTIE = 0.9;   // à quelle distance du centre de la sortie on a gagné

// ---------- Score et vies ----------
const VIES_DEPART = 5;
const POINTS_NIVEAU = 15;      // gagnés à chaque niveau réussi
const MALUS_ATTRAPE = 5;       // perdus à chaque fois qu'un fantôme t'attrape
const BONUS_PAR_VIE = 10;      // à la fin du jeu, pour chaque vie restante

let etat = 'intro';
let chrono = 0;
let indexNiveau = 0;
let enPause = false;
let vies = VIES_DEPART;
let score = 0;
let recordBattu = false;   // cette partie a-t-elle battu le record ?

// Ce qui change à chaque niveau (on les recrée à chaque chargement).
let niveau;
let joueur;
let fantomes;
let cameraSuivi;

// ==================== SCORE ET VIES ====================
const infoVies = document.querySelector('#info-vies');
const infoScore = document.querySelector('#info-score');

const coeurs = (n) => '❤️'.repeat(n) + '🖤'.repeat(VIES_DEPART - n);

// Met à jour l'affichage en haut à droite : ❤️ pour les vies restantes, 🖤 pour les vies perdues.
function afficherScore() {
  infoVies.textContent = coeurs(vies);
  infoScore.textContent = `Score : ${score}`;
  afficherRecord();
}

// Le score qu'on aurait en allant au bout du jeu SANS se faire attraper à nouveau :
// score actuel + 15 par niveau restant + 10 par vie restante.
function totalEstime() {
  if (etat === 'fin' || etat === 'gameover') return score;   // partie terminée : c'est le score final
  const niveauxReussis = indexNiveau + (etat === 'gagne' ? 1 : 0);
  return score + (niveaux.length - niveauxReussis) * POINTS_NIVEAU + vies * BONUS_PAR_VIE;
}

// Une partie complète : 5 vies, 0 point, niveau 1.
function nouvellePartie() {
  vies = VIES_DEPART;
  score = 0;
  recordBattu = false;
  chargerNiveau(0);
}

// ==================== RECORD (stockage du navigateur) ====================
// localStorage garde des données dans le navigateur, même après avoir fermé la page.
// Il ne stocke que du texte : on transforme l'objet en texte avec JSON.stringify,
// et on le retransforme en objet avec JSON.parse.
const CLE_RECORD = 'eclipse-record';
const infoRecord = document.querySelector('#info-record');
const infoEstime = document.querySelector('#info-estime');
const boutonEffacer = document.querySelector('#effacer-record');

function lireRecord() {
  try {
    return JSON.parse(localStorage.getItem(CLE_RECORD));   // null s'il n'y a rien
  } catch {
    return null;   // stockage bloqué, ou texte abîmé
  }
}

// Enregistre l'état de la partie s'il bat le record (plus de points, ou autant avec plus de vies).
function sauverSiRecord() {
  const actuel = {
    score,
    vies,
    niveau: indexNiveau + 1,
    totalEstime: totalEstime(),
    termine: etat === 'fin',
    date: new Date().toLocaleDateString('fr-FR'),
  };
  const record = lireRecord();
  const meilleur = !record || actuel.score > record.score
    || (actuel.score === record.score && actuel.vies > record.vies);

  if (meilleur) {
    try { localStorage.setItem(CLE_RECORD, JSON.stringify(actuel)); } catch {}
    recordBattu = true;
  }
  afficherRecord();
}

// Affiche le record en bas à gauche (et l'estimation de la partie en cours).
function afficherRecord() {
  const r = lireRecord();
  infoRecord.textContent = r
    ? `🏆 Record : ${r.score} pts · ${coeurs(r.vies)} · niveau ${r.niveau}/${niveaux.length}`
      + ` · total estimé ${r.totalEstime}${r.termine ? ' (jeu fini)' : ''} · ${r.date}`
    : "🏆 Pas encore de record";
  infoEstime.textContent = etat === 'titre' ? '' : `Partie en cours : total estimé ${totalEstime()}`;
}

// La ligne à afficher en fin de partie.
function ligneRecord() {
  return recordBattu ? '🏆 Nouveau record !' : `Record : ${lireRecord()?.score ?? 0} points`;
}

boutonEffacer.addEventListener('click', () => {
  try { localStorage.removeItem(CLE_RECORD); } catch {}
  boutonEffacer.blur();   // sinon Espace « recliquerait » sur le bouton
  afficherRecord();
});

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
  afficherScore();
  afficherMessage(`Niveau ${index + 1}`, 'Mémorise le plan…');
}

// ==================== FIN DE NIVEAU ====================
function perdre() {
  ambiance.color.set('#ff0000');
  ambiance.intensity = 1;

  vies -= 1;
  score -= MALUS_ATTRAPE;
  afficherScore();

  if (vies > 0) {
    etat = 'perdu';
    sauverSiRecord();
    afficherMessage('Attrapé !', `−1 vie, −${MALUS_ATTRAPE} points\nAppuie sur Entrée pour recommencer`);
  } else {
    etat = 'gameover';
    sauverSiRecord();
    afficherMessage('Game over', [
      `Tu es arrivé au niveau ${indexNiveau + 1} / ${niveaux.length}`,
      `Score : ${score}`,
      ligneRecord(),
      'Appuie sur Entrée pour rejouer',
    ].join('\n'));
  }
}

function gagner() {
  // Toute la carte se rallume : on voit le chemin parcouru.
  ambiance.intensity = AMBIANCE_JOUR;
  soleil.intensity = SOLEIL_JOUR;

  score += POINTS_NIVEAU;

  if (indexNiveau + 1 < niveaux.length) {
    etat = 'gagne';
    sauverSiRecord();
    afficherMessage('Niveau réussi !', `+${POINTS_NIVEAU} points\nAppuie sur Entrée pour continuer`);
  } else {
    // Dernier niveau : bonus pour chaque vie restante.
    const bonus = vies * BONUS_PAR_VIE;
    score += bonus;
    etat = 'fin';
    sauverSiRecord();
    afficherMessage('Tu as vaincu les fantômes 🌙', [
      `+${POINTS_NIVEAU} points, et +${bonus} pour ${vies > 1 ? `tes ${vies} vies restantes` : 'ta vie restante'}`,
      `Score final : ${score}`,
      ligneRecord(),
      'Appuie sur Entrée pour rejouer',
    ].join('\n'));
  }
  afficherScore();
}

// Entrée : recommencer, continuer ou rejouer selon la situation.
addEventListener('keydown', (e) => {
  if (e.code !== 'Enter') return;
  if (etat === 'titre') demarrer();
  if (etat === 'perdu') chargerNiveau(indexNiveau);
  else if (etat === 'gagne') chargerNiveau(indexNiveau + 1);
  else if (etat === 'fin' || etat === 'gameover') nouvellePartie();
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

// ==================== ÉCRAN TITRE ====================
// On prépare le niveau 1 (pour avoir une scène à dessiner), mais on attend le joueur :
// l'intro et ses 3 secondes de mémorisation ne démarrent qu'au clic sur « Jouer ».
const ecranTitre = document.querySelector('#ecran-titre');
const boutonJouer = document.querySelector('#bouton-jouer');

chargerNiveau(0);
etat = 'titre';
cacherMessage();
afficherRecord();
try { localStorage.removeItem('eclipseRecord'); } catch {}   // ancien format du record (un simple nombre)

function demarrer() {
  ecranTitre.classList.add('cache');
  boutonJouer.blur();   // sinon Espace « re-cliquerait » sur le bouton
  nouvellePartie();     // repart de zéro : le chrono de l'intro commence maintenant
}

boutonJouer.addEventListener('click', demarrer);

// ==================== C'EST PARTI ====================

lancerBoucle(renderer, {
  selecteur: document.querySelector('#fps'),
  affichage: document.querySelector('#fps-reel'),
  mettreAJour: (delta, temps) => {
    if (enPause || etat === 'titre') return;   // en pause ou sur l'écran titre, rien ne bouge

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