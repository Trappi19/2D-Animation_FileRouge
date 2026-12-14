# Plan — « Éclipse »

## 1. L'idée

Jeu d'infiltration en 3D. Le joueur incarne **la lune** (le personnage déjà modélisé dans `main.js`) et doit traverser des niveaux plongés dans le noir, hantés par des **fantômes**.

- **Au début de chaque niveau**, la scène est éclairée et vue **du dessus** pendant **3 secondes** : le joueur mémorise le plan (murs, sortie, fantômes).
- **Ensuite, la lumière se coupe** et la caméra descend derrière la lune (**vue à la 3ᵉ personne**). Il ne reste qu'**une seule source de lumière : la lune**.
- **La lune peut s'allumer ou s'éteindre** (touche Espace) :
  - **allumée**, elle éclaire autour d'elle et on voit où on va, mais **les fantômes la voient** ;
  - **éteinte**, on avance presque à l'aveugle, mais **les fantômes ne la voient plus**.
- **But** : atteindre la sortie (un portail) sans se faire toucher par un fantôme.
- **Défaite** : un fantôme touche la lune, et le niveau recommence (vue du dessus comprise).

Le jeu tourne autour de la 3D : lumière dynamique, ombres portées, déplacement de caméra et brouillard.

## 2. Règles et contrôles

| Action | Touche |
|---|---|
| Avancer / reculer | Z / S (ou ↑ / ↓) |
| Tourner | Q / D (ou ← / →) |
| Allumer / éteindre la lune | Espace |
| Recommencer le niveau | R |

- **Les fantômes** ont deux états :
  - **Errance** : ils suivent une ronde (liste de points de passage) ;
  - **Chasse** : ils foncent vers la lune si elle est **allumée** et à moins de `rayonDetection` (par exemple 6 unités). Si la lune s'éteint, ils vont à sa **dernière position connue**, attendent environ 2 s, puis reprennent leur ronde.
- **Bonus (si le temps le permet)** : la lune a une **jauge d'énergie** qui se vide quand elle est allumée et se recharge éteinte. Ça empêche de rester allumé tout le temps.
- **3 niveaux**, de plus en plus grands, avec de plus en plus de fantômes.

## 3. Mise en place technique

### 3.1 Organisation des fichiers

```
index.html        → page d'accueil (existante), bouton « Jouer » vers jeu.html
jeu.html          → page plein écran : un <canvas id="jeu"> + le HUD (niveau, énergie, messages)
main.js           → aperçu 3D de la page d'accueil (existant)
src/
  personnages.js  → creerLune() et creerFantome(), sortis de main.js pour être partagés
  niveaux.js      → les plans des niveaux (tableaux de texte)
  niveau.js       → construit un niveau 3D à partir d'un plan (sol, murs, sortie)
  joueur.js       → déplacement de la lune, collisions, allumer/éteindre
  fantome.js      → IA des fantômes (errance / chasse)
  camera.js       → vue du dessus puis suivi du joueur
  jeu.js          → boucle de jeu, états (intro, jeu, gagné, perdu), passage au niveau suivant
vite.config.js    → déclare index.html et jeu.html pour que `npm run build` construise les deux pages
```

### 3.2 Décrire un niveau

Chaque niveau est un tableau de chaînes : simple à écrire et à modifier.

```js
// # mur · . sol · L départ de la lune · F fantôme · S sortie
export const niveau1 = [
  '##########',
  '#L...#...#',
  '#.##.#.F.#',
  '#....#...#',
  '###.##.###',
  '#F.......S',
  '##########',
];
```

`niveau.js` parcourt la grille : une case vaut 1 unité, chaque `#` devient un `BoxGeometry` et un grand `PlaneGeometry` sert de sol. Pour garder un bon nombre d'images par seconde, les murs passent par un **`InstancedMesh`** (un seul objet pour tous les murs).

### 3.3 La lumière, le cœur du jeu

- **Intro (3 s)** : une `HemisphereLight` ou une `AmbientLight` forte éclaire tout le niveau.
- **Coupure** : on fait descendre son intensité jusqu'à 0 en environ 0,5 s (interpolation dans la boucle), puis on active `scene.fog` (brouillard noir) pour que le fond se perde dans l'obscurité.
- **La lune** porte une **`PointLight`** (couleur blanc bleuté, `distance` d'environ 5, `decay` à 2) avec `castShadow = true` : les murs projettent des ombres autour d'elle.
  - Allumée : `light.intensity` à sa valeur normale et `emissiveIntensity` du matériau de la lune assez élevé (elle brille).
  - Éteinte : intensité à 0 et lune presque noire. On garde une **lumière ambiante très faible** (≈ 0.03) pour deviner les contours.
- **Fantômes** : matériau légèrement `emissive` pour qu'on les aperçoive dans le noir, sans éclairer le décor. Ça permet de jouer éteint sans être totalement aveugle.
- Activer `renderer.shadowMap.enabled = true` ; les murs ont `castShadow` et le sol `receiveShadow`.

### 3.4 La caméra

1. **Intro** : `PerspectiveCamera` placée au-dessus du centre du niveau et qui regarde vers le bas. La hauteur est calculée pour que tout le niveau tienne dans l'écran.
2. **Transition** : en environ 1 s, la caméra glisse (`position.lerp()`) vers sa place de jeu.
3. **Jeu** : **vue à la 3ᵉ personne**, derrière la lune (≈ 3,5 en arrière, 2,6 de haut), qui la suit avec un léger retard (`lerp` à chaque image).
4. **Anti-mur** : un `THREE.Raycaster` part de la lune vers la caméra ; s'il touche un mur, la caméra est avancée juste devant ce mur (elle ne passe jamais à travers).

Les `OrbitControls` ne servent pas dans le jeu (ils restent sur l'aperçu de l'accueil).

### 3.5 Déplacements et collisions

- Le clavier est lu avec `keydown` / `keyup` (via `e.code`, qui marche en AZERTY comme en QWERTY) et stocké dans un objet `touches`.
- Contrôles « 3ᵉ personne » : Q/D font tourner la lune, Z/S la font avancer dans la direction où elle regarde (`-sin(angle), -cos(angle)`). La lune roule en avançant.
- Le déplacement de chaque image vaut `vitesse × delta`, avec `delta` donné par `THREE.Clock` (même vitesse quel que soit le nombre d'images par seconde).
- **Collisions avec les murs** : on teste la case de la grille visée, en X puis en Z séparément, pour que la lune glisse le long des murs. Pas besoin de moteur physique.
- **Collision avec un fantôme** : la distance entre la lune et le fantôme est inférieure à la somme de leurs rayons, et c'est perdu.
- **Sortie** : la lune entre dans la case `S`, et on passe au niveau suivant.

### 3.6 IA des fantômes

```
à chaque image :
  si lune allumée ET distance < rayonDetection ET pas de mur entre les deux :
      état = CHASSE, cible = position de la lune
  sinon si état == CHASSE :
      cible = dernière position vue → attendre 2 s → état = ERRANCE
  si état == ERRANCE : cible = prochain point de la ronde
  avancer vers la cible
```

- Le test « pas de mur entre les deux » utilise un `THREE.Raycaster` de la lune vers le fantôme, testé contre les murs. À ne faire que si le temps le permet (sinon, la distance seule suffit).
- Petite animation : les fantômes flottent (`sin(temps)`), comme dans l'aperçu actuel. En chasse, leurs yeux deviennent rouges.

### 3.7 États du jeu

`INTRO (3 s, vue du dessus)` → `TRANSITION (lumière qui s'éteint + caméra)` → `JEU` → `GAGNÉ` (niveau suivant) ou `PERDU` (on recommence le niveau).

Un simple `let etat = 'intro'` et un `switch` dans `renderer.setAnimationLoop()` suffisent.

## 4. Étapes de réalisation

1. **Préparer** : créer `jeu.html`, `vite.config.js`, et sortir `creerLune()` / `creerFantome()` de `main.js` vers `src/personnages.js`.
2. **Niveau statique** : afficher un niveau à partir de la grille, éclairé, vue du dessus.
3. **Déplacer la lune** dans le niveau, avec les collisions contre les murs.
4. **Lumière** : intro de 3 s, coupure, `PointLight` sur la lune, ombres, bascule avec Espace.
5. **Caméra** : passage de la vue du dessus au suivi du joueur.
6. **Fantômes** : ronde, puis chasse quand la lune est allumée, puis collision et défaite.
7. **Sortie et niveaux** : victoire, passage au niveau suivant, 3 niveaux.
8. **HUD** : numéro du niveau, message « Mémorise le plan… », écran de victoire ou de défaite (en HTML/CSS par-dessus le canvas, réutilise les animations du cours).
9. **Bonus** : jauge d'énergie, raycast pour la vue des fantômes, sons.
10. **Page d'accueil** : remplacer les textes de « Comète » (cartes, règles, pitch) par ceux d'« Éclipse » et faire pointer le bouton « Jouer » vers `jeu.html`.

## 5. Points d'attention

- **Toujours lancer le projet avec `npm run dev`** (Vite). Ouvrir le fichier HTML directement ou avec Live Server casse `import 'three'`.
- **Performances** : limiter le nombre de lumières qui projettent des ombres (une seule, la lune), et utiliser `InstancedMesh` pour les murs.
- **`prefers-reduced-motion`** : garder la version calme (moins d'animations de caméra), comme dans l'aperçu actuel.
