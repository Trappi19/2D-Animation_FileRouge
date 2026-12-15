# 🌙 Éclipse

> Un jeu d'infiltration en 3D dans le noir : tu es la lune, ta lumière est ta seule arme… et ta pire ennemie.

![Aperçu du jeu : la carte vue du dessus, puis la lumière s'éteint et la caméra descend derrière la lune](docs/images/eclipse.gif)

Projet fil rouge du module **INFET15** (CESI Caen, Hérouville-Saint-Clair), réalisé en **HTML / CSS / JavaScript** avec **[three.js](https://threejs.org/)** et **[Vite](https://vite.dev/)**.

---

## 🎮 Le concept

![Écran titre : Éclipse, le bouton Jouer et la case « Animer le fond »](docs/images/titre.png)

Tu incarnes **la lune** et tu dois traverser des labyrinthes hantés par des **fantômes** pour atteindre la sortie.

1. **Mémorise le plan** : au début de chaque niveau, la carte est éclairée et vue du dessus pendant **3 secondes**.
2. **La nuit tombe** : la lumière s'éteint et la caméra descend derrière la lune. **Tu es la seule source de lumière.**
3. **Allumé ou éteint ?** C'est tout le dilemme :
   - 💡 **allumée**, tu vois où tu vas… mais **les fantômes te voient** ;
   - 🌑 **éteinte**, les fantômes ne te voient plus… mais toi non plus.
4. **Atteins la sortie** (le disque lumineux) sans te faire attraper.

| Mémoriser le plan | La nuit tombe |
|:---:|:---:|
| ![Vue du dessus du niveau 1 pendant l'intro](docs/images/intro.png) | ![La lune éclaire seule un couloir, avec les ombres des murs](docs/images/nuit.png) |
| **Lune éteinte** | **Un fantôme t'a repéré** |
| ![Lune éteinte : on ne voit presque plus rien](docs/images/eteint.png) | ![Un fantôme aux yeux rouges fonce sur la lune](docs/images/chasse.png) |

### Les fantômes 👻

Chaque fantôme a sa petite intelligence :

- **Ronde** : il se promène dans les couloirs, au hasard.
- **Chasse** : si ta lune est **allumée**, **proche** et **sans mur entre vous**, ses yeux deviennent **rouges** et il te poursuit en contournant les murs.
- **Recherche** : s'il te perd de vue, il va là où il t'a vu pour la dernière fois, cherche 2 secondes, puis reprend sa ronde.

| Attrapé… | Niveau réussi ! |
|:---:|:---:|
| ![Écran rouge « Attrapé ! »](docs/images/perdu.png) | ![Écran « Niveau réussi ! », la carte se rallume](docs/images/gagne.png) |

---

## 🏆 Score, vies et record

Le but : **aller le plus loin possible**, ou **finir le jeu** avec le meilleur score.

| Événement | Effet |
|---|---|
| Début de partie | **5 vies**, 0 point |
| Niveau réussi | **+15 points** |
| Attrapé par un fantôme | **−1 vie** et **−5 points**, on recommence le niveau |
| Plus de vie | **Game over** |
| Dernier niveau réussi | **+10 points par vie restante** |

Le score maximum est donc de **95 points** (3 × 15 + 5 × 10). L'écran de fin donne un titre selon le score :

| Score | Titre |
|---|---|
| 90 et plus | 🌕 Maître de l'éclipse |
| 60 et plus | 🌔 Lune rusée |
| 30 et plus | 🌓 Demi-lune |
| moins de 30 | 🌒 Lune timide |

![Écran de fin : « Tu as vaincu les fantômes », Maître de l'éclipse, 95 points et le bouton Rejouer](docs/images/fin.png)

**Le record est gardé dans le navigateur** (`localStorage`, clé `eclipse-record`) et affiché en bas à gauche : score, vies, niveau atteint, date, et **total estimé**.
Le total estimé est le score qu'on aurait en allant au bout sans se refaire attraper : `score + 15 × niveaux restants + 10 × vies restantes`.

> `localStorage` ne stocke que du texte : l'objet du record est enregistré avec `JSON.stringify` et relu avec `JSON.parse`, le tout protégé par `try / catch` (le stockage peut être bloqué). Le bouton **Effacer le record** le supprime.

---

## 🏠 La page d'accueil

![Page d'accueil : le titre Éclipse et la mascotte lune entourée de deux fantômes](docs/images/accueil.png)

Toute en **HTML / CSS** :

- un **hero animé** : étoiles qui scintillent, étoiles filantes, planète qui dérive, et la mascotte (la lune et ses deux fantômes) **dessinée uniquement en CSS** ;
- des **cartes qui se retournent** en 3D au survol ou au clavier ;
- des **règles qui apparaissent au défilement** (`animation-timeline: view()`) et une barre de progression liée au scroll ;
- le **jeu jouable directement dans la page**, avec un bouton pour l'ouvrir en grand ;
- une version calme pour les personnes qui ont activé « réduire les animations » (`prefers-reduced-motion`).

---

## ⌨️ Commandes

| Touche | Action |
|---|---|
| <kbd>Z</kbd> / <kbd>S</kbd> (ou <kbd>↑</kbd> / <kbd>↓</kbd>) | Avancer / reculer |
| <kbd>Q</kbd> / <kbd>D</kbd> (ou <kbd>←</kbd> / <kbd>→</kbd>) | Tourner |
| <kbd>Espace</kbd> | Allumer / éteindre la lune |
| <kbd>P</kbd> ou <kbd>Échap</kbd> | Pause |
| <kbd>Entrée</kbd> | Recommencer / niveau suivant |

> Les touches marchent aussi bien en **AZERTY** qu'en **QWERTY** : le jeu lit la position physique des touches (`e.code`).

Un sélecteur en haut à gauche permet de **limiter les FPS** (30 → 240). Le jeu tourne à la même vitesse quel que soit l'écran.

### 📱 Sur mobile

![Le jeu sur un téléphone en paysage : la croix en bas à gauche, le bouton lumière en bas à droite, la pause en haut](docs/images/mobile.png)

Des **boutons tactiles** apparaissent sur un écran tactile, ou dès que l'écran fait **moins de 450 px** de large ou de haut :

| Bouton | Action |
|---|---|
| ▲ / ▼ | Avancer / reculer |
| ◀ / ▶ | Tourner |
| 💡 | Allumer / éteindre la lune |
| ⏸ | Pause |
| Toucher l'écran | Recommencer / niveau suivant |

- Plusieurs doigts en même temps, ça marche (avancer et tourner, par exemple).
- En **portrait**, le jeu demande de tourner le téléphone, et se met en pause si on le tourne pendant une partie.

> Chaque bouton a un attribut `data-touche` (par exemple `data-touche="KeyW"`) : il remplit le même objet `touches` que le clavier, donc le reste du jeu ne fait pas la différence. Les *pointer events* gèrent à la fois le doigt et la souris.

---

## ♿ Animations réduites

Si le système demande de **réduire les animations** (`prefers-reduced-motion`), le projet s'adapte :

- **Page d'accueil** : étoiles, planète, mascotte et halos s'arrêtent ; les textes et les règles apparaissent en simple fondu ; plus de mouvement au survol.
- **Jeu** : le fond du menu est figé par défaut (la case « Animer le fond » reste disponible) ; pas de fondus ni de zoom sur les boutons ; la caméra se place directement derrière la lune au lieu de glisser ; les fantômes ne flottent plus ; la sortie brille sans clignoter.

---

## 🚀 Lancer le projet

Il faut [Node.js](https://nodejs.org/).

```bash
npm install
npm run dev
```

Puis ouvrir l'adresse affichée (en général `http://localhost:5173`) :

- `/` → la page d'accueil, avec le jeu intégré dans la vitrine ;
- `/jeu.html` → le jeu en plein écran.

> ⚠️ Il faut passer par **Vite** (`npm run dev`). Ouvrir le fichier HTML directement, ou avec Live Server, casse `import 'three'`.

---

## 🛠️ Ce que le projet utilise en 3D

| Notion | Où | À quoi ça sert |
|---|---|---|
| `Scene`, `PerspectiveCamera`, `WebGLRenderer` | `jeu.js` | La base de toute scène three.js |
| `Group` | `personnages.js`, `joueur.js` | Assembler la lune, ses cratères et sa lumière ; la faire rouler sans faire tourner sa lumière |
| `AmbientLight` + `DirectionalLight` | `jeu.js` | Le « jour » de l'intro, qui s'éteint progressivement |
| `PointLight` + ombres (`castShadow` / `receiveShadow`) | `joueur.js`, `niveau.js` | La lumière de la lune, avec les ombres des murs et des fantômes |
| Matériaux `emissive` | `joueur.js`, `niveau.js` | La lune et la sortie brillent par elles-mêmes dans le noir |
| `Raycaster` | `camera.js`, `fantomes.js` | La caméra ne traverse pas les murs ; les fantômes ne voient pas à travers |
| `lerp` + **delta** | `camera.js`, `joueur.js` | Mouvements doux et indépendants du nombre de FPS |
| Parcours en largeur (BFS) | `fantomes.js` | Les fantômes trouvent leur chemin dans le labyrinthe |
| Machine à états | `jeu.js`, `fantomes.js` | Titre → intro → jeu → gagné / perdu → fin ; ronde → chasse → recherche |
| `localStorage` + `JSON` | `jeu.js`, `boucle.js` | Le record, le choix des FPS et de « Animer le fond » restent d'une visite à l'autre |
| *Pointer events* | `joueur.js` | Les boutons tactiles (doigt et souris, plusieurs doigts à la fois) |
| `matchMedia` | `accessibilite.js` | Détecter « réduire les animations » et le mode tactile depuis JavaScript |
| Attribut `hidden` | `jeu.html` | Cacher l'écran de fin (avec `[hidden] { display: none !important; }`) |

---

## 📁 Organisation des fichiers

```
index.html          Page d'accueil (animations CSS + jeu dans une iframe)
style.css / base.css
jeu.html            Page du jeu : canvas + interface (écrans titre et fin, messages, score, record, boutons tactiles)
plan.md             Le plan du projet
src/
  jeu.js            Point d'entrée : scène, lumières, états, chargement des niveaux
  boucle.js         Boucle d'animation : limite de FPS + delta
  niveaux.js        Les plans des niveaux (en texte)
  niveau.js         Transforme un plan en niveau 3D (sol, murs, sortie, fantômes)
  personnages.js    Modèles 3D de la lune et des fantômes
  joueur.js         Déplacements, collisions, lumière de la lune
  camera.js         Caméra à la 3ᵉ personne (anti-mur)
  fantomes.js       IA des fantômes
  accessibilite.js  Animations réduites et mode tactile (matchMedia)
docs/images/        Les captures de ce README
```

---

## 🗺️ Créer un niveau

Les niveaux sont dessinés **en texte** dans `src/niveaux.js` :

```js
[
  '#########',
  '#L..#..S#',     #  mur        .  sol
  '#.#.#.#.#',     L  départ de la lune
  '#...F...#',     F  un fantôme
  '#########',     S  la sortie
],
```

Il suffit d'ajouter un bloc dans le tableau `niveaux`. Le compteur « Niveau x / y » et l'écran de fin s'adaptent tout seuls.
Seules règles : toutes les lignes doivent avoir la **même longueur**, et il faut un `L` et un `S`.

---

## 👤 Auteur

**Sevan Quesnot**, étudiant en Développeur Informatique au CESI de Caen.
