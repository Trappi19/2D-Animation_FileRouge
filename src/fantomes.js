import * as THREE from 'three';
import { mouvementReduit } from './accessibilite.js';

const VITESSE_RONDE = 1.5;      // unités par seconde quand il se promène
const VITESSE_CHASSE = 3.2;     // un peu moins vite que la lune (4) : on peut lui échapper
const DISTANCE_VUE = 7;         // au-delà, il ne voit pas la lune, même allumée
const DUREE_RECHERCHE = 2;      // secondes à « chercher » là où il t'a perdu
const DISTANCE_CAPTURE = 0.85;  // rayon de la lune + rayon du fantôme
const HAUTEUR_VOL = 0.8;

// Les 4 voisins d'une case : droite, gauche, bas, haut.
const DIRECTIONS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const memeCase = (a, b) => a.colonne === b.colonne && a.ligne === b.ligne;

export function creerFantomes(niveau, joueur) {
  const rayon = new THREE.Raycaster();
  const direction = new THREE.Vector3();

  // ---------- Outils sur la grille ----------

  // Les cases voisines où on peut aller (pas de mur).
  function voisinsLibres(c) {
    return DIRECTIONS
      .map(([dc, dl]) => ({ colonne: c.colonne + dc, ligne: c.ligne + dl }))
      .filter((v) => !niveau.caseEstMur(v.colonne, v.ligne));
  }

  // Le prochain pas pour aller de « depart » à « arrivee » sans traverser de mur.
  // Parcours en largeur : on « inonde » la carte depuis l'arrivée, chaque case reçoit sa
  // distance à l'arrivée, puis on choisit le voisin de départ le plus proche de l'arrivée.
  function prochainPas(depart, arrivee) {
    const cle = (c) => `${c.colonne},${c.ligne}`;
    const distances = new Map([[cle(arrivee), 0]]);
    const file = [arrivee];
    while (file.length > 0) {
      const c = file.shift();
      for (const v of voisinsLibres(c)) {
        if (!distances.has(cle(v))) {
          distances.set(cle(v), distances.get(cle(c)) + 1);
          file.push(v);
        }
      }
    }
    let meilleur = depart;
    let meilleureDistance = distances.get(cle(depart)) ?? Infinity;
    for (const v of voisinsLibres(depart)) {
      const d = distances.get(cle(v)) ?? Infinity;
      if (d < meilleureDistance) {
        meilleur = v;
        meilleureDistance = d;
      }
    }
    return meilleur;
  }

  // Le fantôme voit-il la lune ? Il faut qu'elle soit allumée, assez proche, et sans mur entre eux.
  function voitLaLune(f) {
    if (!joueur.estAllumee()) return false;
    const depart = f.objet.position;
    const cible = joueur.objet.position.clone().setY(0.5);
    direction.subVectors(cible, depart);
    const distance = direction.length();
    if (distance > DISTANCE_VUE) return false;
    rayon.set(depart, direction.normalize());
    rayon.far = distance;
    return rayon.intersectObjects(niveau.murs).length === 0;   // aucun mur touché = il voit
  }

  // ---------- Création : un « cerveau » pour chaque fantôme ----------
  const fantomes = niveau.fantomes.map((objet, i) => {
    const depart = niveau.versCase(objet.position.x, objet.position.z);
    return {
      objet,
      etat: 'ronde',          // 'ronde' | 'chasse' | 'recherche'
      caseActuelle: depart,
      caseSuivante: depart,
      casePrecedente: null,
      derniereVue: null,      // la case où il a vu la lune pour la dernière fois
      attente: 0,
      phase: i * 1.7,         // décale le flottement pour qu'ils ne bougent pas tous pareil
    };
  });

  // Choisit la case où aller ensuite (appelé quand le fantôme arrive au centre d'une case).
  function choisirSuite(f) {
    if (f.etat === 'chasse' || f.etat === 'recherche') {
      f.caseSuivante = prochainPas(f.caseActuelle, f.derniereVue);
      return;
    }
    // Ronde : une case voisine au hasard, sans faire demi-tour (sauf cul-de-sac).
    let choix = voisinsLibres(f.caseActuelle);
    if (choix.length > 1 && f.casePrecedente) {
      choix = choix.filter((v) => !memeCase(v, f.casePrecedente));
    }
    f.caseSuivante = choix[Math.floor(Math.random() * choix.length)] ?? f.caseActuelle;
  }

  // ---------- Mise à jour, à chaque image ----------
  function mettreAJour(delta, temps) {
    const caseJoueur = niveau.versCase(joueur.objet.position.x, joueur.objet.position.z);

    for (const f of fantomes) {
      // 1. Que voit-il ? → on change d'état si besoin.
      if (voitLaLune(f)) {
        f.etat = 'chasse';
        f.derniereVue = caseJoueur;
      } else if (f.etat === 'chasse') {
        f.etat = 'recherche';               // il t'a perdu : il va voir là où tu étais
      }

      // 2. Les yeux : rouges quand il te poursuit.
      f.objet.userData.matiereYeux.color.set(f.etat === 'ronde' ? '#000000' : '#ff2020');

      // 3. Recherche terminée ? Il attend un peu sur place, puis reprend sa ronde.
      if (f.etat === 'recherche' && memeCase(f.caseActuelle, f.derniereVue)) {
        f.attente += delta;
        if (f.attente >= DUREE_RECHERCHE) {
          f.etat = 'ronde';
          f.attente = 0;
          choisirSuite(f);
        }
      } else {
        f.attente = 0;
      }

      // 4. Où va-t-il ? Vers le centre de la case suivante… ou droit sur toi si vous êtes dans la même case.
      const cible = (f.etat === 'chasse' && memeCase(f.caseActuelle, caseJoueur))
        ? joueur.objet.position.clone()
        : niveau.versPosition(f.caseSuivante.colonne, f.caseSuivante.ligne);

      // 5. Il avance vers la cible.
      const vitesse = f.etat === 'ronde' ? VITESSE_RONDE : VITESSE_CHASSE;
      const pas = vitesse * delta;
      const dx = cible.x - f.objet.position.x;
      const dz = cible.z - f.objet.position.z;
      const reste = Math.hypot(dx, dz);

      if (reste > 0.001) {
        f.objet.rotation.y = Math.atan2(dx, dz);   // il regarde là où il va (sa face est vers +Z)
      }

      if (reste <= pas) {
        // Arrivé : il se pose au centre et choisit la suite.
        f.objet.position.x = cible.x;
        f.objet.position.z = cible.z;
        if (!memeCase(f.caseSuivante, f.caseActuelle)) {
          f.casePrecedente = f.caseActuelle;
          f.caseActuelle = f.caseSuivante;
        }
        if (f.attente === 0) choisirSuite(f);
      } else {
        f.objet.position.x += (dx / reste) * pas;
        f.objet.position.z += (dz / reste) * pas;
      }

      // 6. Il flotte de haut en bas.
      //    (pas de flottement en « animations réduites »)
      const flottement = mouvementReduit ? 0 : Math.sin(temps / 1000 * 3 + f.phase) * 0.1;
      f.objet.position.y = HAUTEUR_VOL + flottement;
    }
  }

  // Un fantôme touche-t-il la lune ?
  function aAttrape() {
    return fantomes.some((f) => {
      const dx = f.objet.position.x - joueur.objet.position.x;
      const dz = f.objet.position.z - joueur.objet.position.z;
      return Math.hypot(dx, dz) < DISTANCE_CAPTURE;
    });
  }

  return { mettreAJour, aAttrape };
}