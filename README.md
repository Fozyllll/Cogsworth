# Cogsworth — dossier de reprise

Jeu de labyrinthe à bille, en HTML5 canvas, sans dépendance ni requête réseau. Un seul fichier
`index.html` généré. Cible : portails de jeux web (Poki, CrazyGames), donc paysage 16:9, jouable au
souris et au doigt, chargement instantané, aucune API exotique.

Ce document sert de point d'entrée pour reprendre le projet (humain ou assistant). Il décrit le
fonctionnement réel du code, les conventions à ne pas casser, et les pistes d'amélioration.

---

## 1. Lancer le jeu

Le jeu se joue en ouvrant `index.html`. Sur `file://`, le son et la sauvegarde se comportent
différemment (voir §9) : pour tester sérieusement, servir le dossier en HTTP.

```bash
python3 -m http.server 8000
# puis http://localhost:8000/index.html
```

## 2. Compiler

`index.html` n'est jamais édité à la main : il est fabriqué par `build.py`, qui concatène
`src/p1.html` + `src/p2.js` + `src/p3.js` + `src/p4.js` + `src/p5.js` et y injecte les niveaux de
`levels.json`.

```bash
python3 src/mklevels.py   # régénère levels.json et valide chaque niveau (BFS)
python3 build.py          # reconstruit index.html
```

La compilation affiche le poids du fichier et le nombre de tours. Les captures `.png` à la racine
(`home-*.png`, `play-*.png`, `slam-*.png`, …) sont des restes de vérifications, pas des ressources du
jeu ; elles peuvent être supprimées.

## 3. Arborescence

```
index.html          fichier généré, seul livrable du jeu
build.py            concatène src/ et injecte levels.json
levels.json         niveaux compilés (généré)
src/p1.html         en-tête, CSS complet, markup du HUD, de l'accueil et des overlays
src/p2.js           constantes, palette, sons, sauvegarde, état G
src/p3.js           chargement d'un niveau, plateau (2 canvas hors écran), resize
src/p4.js           entités (herses, piques, presses, trappes), dessin de la scène
src/p5.js           physique, mort, HUD, accueil, boutique, boucle, entrées
src/mklevels.py     source de vérité des 20 tours + validateur
qa/                 scripts de contrôle Playwright
```

## 4. Boucle de jeu

- On pilote une bille de laiton sur un plateau quadrillé, en inclinant virtuellement le terrain :
  la position du pointeur (ou du doigt) par rapport au centre du plateau donne une accélération.
- Objectif : ramasser tous les engrenages, puis atteindre la trappe de sortie qui s'ouvre alors.
- Dangers : piques (`^`), fosses (`X`), trappes (`*`, `?`), herses temporisées (`=`), presses (`!`).
- Mort : la bille tombe, respawn immédiat au départ (0,30 s, plus de pénalité de temps depuis la
  refonte), engrenages déjà ramassés conservés.
- Fin de tour : 1 à 3 étoiles selon le temps (`t <= par` → 3, `t <= par*1.45` → 2, sinon 1), plus
  du laiton (`engrenages + 5 + 10` si trois étoiles).
- Progression : un niveau se déverrouille quand le précédent a au moins une étoile
  (`unlocked(i) = i===0 || stars[i-1] > 0`).
- Boutique : quatre billes cosmétiques (laiton, acier, cuivre, obsidienne), achetées avec du laiton.

Les 20 tours sont groupés en quatre chapitres de cinq. Le chiffre entre parenthèses est le temps de
référence (par) en secondes.

| Ch. | Chapitre | Tours |
|-----|----------|-------|
| I | The Works | First Turn (26), Corridors (34), The Drop (40), Two Rooms (44), The Long Floor (48) |
| II | The Needle Room | Needles (46), Threading (50), Crossfire (54), The Gauntlet (58), Needlework (62) |
| III | The Press Room | Shutters (56), Trapwork (60), The Press (62), False Bottom (64), Chambers (58) |
| IV | The Clock | Zigzag (64), Two Faced (66), Escapement (68), The Clock (70), The Last Turn (76) |

Le rythme voulu : le chapitre I n'utilise que murs et haies, le II introduit les piques, le III les
presses, le IV mélange tout. Un tour ne doit jamais demander plus de deux mécaniques à la fois.

## 5. Format d'un niveau

Chaque niveau est une grille de 14 lignes × 24 caractères, 40 px par case, plateau de 960 × 560.

| Car. | Sens |
|------|------|
| `#` | mur |
| `.` | sol |
| `o` | engrenage à ramasser |
| `S` | départ |
| `E` | trappe de sortie |
| `X` | fosse (mort immédiate) |
| `^` | piques (mortelles, traitées comme solides par le validateur) |
| `=` | herse temporisée (période 3,6 s, fermée ~1,95 s, décalage par case) |
| `*` | trappe qui s'ouvre au contact et tue |
| `?` | fausse trappe qui se scelle au contact |
| `!` | presse : le vérin s'abat sur un temps de 3,2 s, mortel quand `drop > 0.6` |

Ajouter un niveau : éditer la liste dans `src/mklevels.py`, relancer la génération et la
compilation. La nouvelle carte doit être atteignable partout, sinon l'assertion échoue. Les lignes
plus courtes que 24 caractères sont complétées automatiquement avant le mur final.

## 6. Architecture du JavaScript

Tout est concaténé dans une seule portée `(function(){ "use strict"; ... })()`. Les modules se
parlent par des variables globales de portée, sans import.

- `p2.js` : `W/H/HEAD/CELL/COLS/ROWS`, `BX/BY/BW/BH`, `R`, `COG_R`, `EXIT_R`, palette `C`, polices
  `SERIF`/`SANS`, `LEVELS`, `SKINS`, utilitaires (`clamp`, `lerp`, `fmt`, `roundRect`, `gearPath`),
  `Audio` (WebAudio procédural, aucun fichier son), `Save`, objet d'état `G`.
- `p3.js` : `loadLevel(i)` remplit `G` depuis `LEVELS` (murs, piques, herses, trappes, presses),
  `resetBall(cold)`, `buildBoard()` fabrique deux canvas hors écran (`caseCanvas` = caisse en noyer,
  `trayCanvas` = plateau papier), `resize()` centre et met à l'échelle, `buildDeskPattern()` fabrique
  le motif du bureau.
- `p4.js` : dessin des entités et `draw()` qui compose la scène. `gatePhase`, `pressState`,
  `updateEntities` (chute des presses, secousse, son de piston).
- `p5.js` : `physics(dt)` en pas fixe 1/120 s, `die(reason)`, HUD (`Elf`), écrans (`showOverlay`,
  `openHome`, `renderHome`, `renderShop`, `showIntro`, `toast`), `loadAndPlay`, `completeLevel`,
  `nextLevel`, `endGame`, `togglePause`, la boucle `frame()`, les entrées et le boot.

Points d'entrée : `loadLevel(i)`, `openHome()`, `startGame()`, `loadAndPlay(i)`.
Pour le débogage, la console expose `window.__cogsworth = { G, loadLevel, buildBoard, startGame,
openHome, Save, SKINS, LEVELS, completeLevel, nextLevel, endGame, loadAndPlay, togglePause }`.

Exemple de saut direct dans un niveau, sans passer par l'accueil :

```js
document.querySelectorAll('.overlay,.home').forEach(o => o.classList.remove('on'));
__cogsworth.G.phase = 'playing';
__cogsworth.loadLevel(12);
```

## 7. Rendu

Ordre des couches dans `draw()` : fond bureau (motif), caisse rigide (`caseCanvas`), plateau
(`trayCanvas`), trappes, piques, herses, presses, fausses trappes, vraie trappe, engrenages,
particules, anneaux, ombre et traînée de la bille, bille, textes d'aide, flash rouge, vignettage.

Le plateau est volontairement fixe : un ancien effet de bascule du plateau dans sa caisse a été
essayé puis retiré, il se lisait comme un glissement et non comme une inclinaison. Ne pas le
réintroduire sans preuve visuelle nette : c'est un choix validé par le demandeur.

Les murs sont des plaques de fonte chaude (dégradé vertical, arête claire en haut, bandeau sombre en
bas, rivets de laiton aux angles extérieurs d'un bloc). Les rivets ne sont dessinés que sur les
angles libres, sinon la carte se lit comme un quadrillage de tuiles.

Les piques sont cinq aiguilles de laiton par case, sans cadre : une simple tache dans le papier, des
aiguilles fines et claires, une ombre diffuse. Le rendu doit rester discret ; des plaques noires et
des clous blancs ont déjà été refusés deux fois. La zone mortelle est la case entière
(`|dx| < CELL/2 - R*0.55`) pour coller au dessin.

Les presses sont des socles de fonte boulonnés dans le papier (`#cfc6ae`), avec un vérin sombre qui
grossit jusqu'à remplir le socle, une marque d'engrenage estampée et un cerne de rouille pendant
l'avertissement. Elles doivent se lire comme des machines, pas comme des trous.

Tout est dessiné en canvas, sauf le HUD et les écrans qui sont du DOM par-dessus. Aucune police ni
image externe : uniquement des piles système (`Iowan Old Style`, `Georgia`, `Segoe UI`…).

## 8. Physique, entrées, sons

- Pas fixe `STEP = 1/120`, accumulateur dans `frame()`, maximum 8 sous-pas par image.
- `ACCEL = 1320`, `DAMP = 3.4` (amortissement exponentiel), `REST = 0.34` (rebond).
- La « pente » vient de `G.tilt` (cible) et `G.tiltSmooth` (lissé).
- Souris : position absolue rapportée au centre du plateau, `(wx-cx)/235`.
- Tactile (`pointer: coarse`) : joystick relatif ancré au point de contact, diviseur 95.
- Clavier : flèches et WASD. `Échap` met en pause, `Espace` aussi.
- Les murs sont des AABB avec résolution par axe ; les herses ajoutent des murs dynamiques dans
  `G.dynWalls` quand elles sont fermées.
- Sons 100 % synthétisés (`Audio.tone`, `thud`, `chime`, `hatch`, `fall`, `sting`, `clang`, `piston`,
  `ready`, `shutter`, `win`, `buy`, `click`). Le roulement continu est un bruit filtré bouclé
  (`Audio.buildRoll` / `Audio.roll`) dont le gain et la fréquence suivent la vitesse de la bille.
  Attention : `roll` est la méthode, les nœuds sont `rollNode` et `humNode`.

## 9. Sauvegarde

`Save` écrit un cookie `cogsworth` (JSON encodé, un an), avec repli en mémoire si l'écriture échoue.
Il contient `stars[]`, `times[]` (meilleur temps par tour), `brass`, `owned[]` et `skin`.

Pourquoi pas `localStorage` : l'hébergement utilisé pour l'aperçu refuse les fichiers qui contiennent
`localStorage`, `sessionStorage`, `indexedDB`, le Pointer Lock ou le Fullscreen. Le cookie est le
contournement retenu. Conséquence connue : sur `file://` la sauvegarde ne survit pas à un
rechargement, et selon les navigateurs elle peut être perdue en navigation privée. Si le projet est
un jour publié, `localStorage` redevient préférable : il suffit de réécrire `Save.load` et
`Save.flush` (l'interface ne change pas).

## 10. Écran d'accueil et boutique

Un seul écran plein cadre (`#ovHome`), sur trois colonnes, à la manière des jeux mobiles récents :

- bandeau haut : marque et sous-titre, jeton de laiton, jeton d'étoiles sur 60 ;
- colonne gauche : sceau de chapitre (cadran de laiton numéroté en romain), nom du chapitre en
  serif, accroche, barre d'étoiles du chapitre, gros bouton `Play` (reprend au premier tour non
  terminé), rappel de règle ;
- colonne centrale : `The winding floor`, une ligne par chapitre (numéro romain, nom, cinq pastilles
  rondes avec étoiles ou cadenas) et un chemin pointillé doré qui relie les tours, rempli jusqu'à la
  progression ;
- colonne droite : panneau boutique « Marbles » (porte-monnaie, quatre cartes avec pastille, nom,
  accroche et prix ou `Worn`), puis la progression par chapitre et une note de bas de panneau.

`renderHome()` reconstruit la carte et les compteurs, `renderShop()` la boutique, `drawPath()` le
chemin. Le fond est un atelier sombre avec deux grands engrenages qui tournent lentement en
transparence ; ils doivent rester à peine visibles.

Vérifié à 1280×800, 1366×768, 1920×1080 et 844×390 : le contenu est plafonné à 1620 px de large pour
que le plateau ne se dilue pas sur grand écran, et la boutique passe en grille 2×2 sous 900 px.

## 11. Tests

Scripts Playwright autonomes, à lancer depuis la racine du projet :

```bash
node qa/look.js     # captures accueil / jeu / presses, desktop + mobile, journalise les erreurs
node qa/sizes.js    # accueil en 1366, 1920 et portrait
node qa/err.js      # erreurs JS + état du boot
node qa/flow3.js    # fin de tour, tour suivant, fin de run
node qa/shop.js     # achat d'une bille, persistance après rechargement (serveur HTTP local)
node qa/presskill.js# une bille posée sur une presse au moment de l'abattage meurt bien
node qa/slam.js     # rendu d'une presse au repos, en avertissement et en abattage
node qa/spikes.js   # rendu des piques (tour 6)
node qa/pilot.js    # pilote automatique : tente les tours dans l'ordre, journalise morts et temps
```

`qa/pilot.js` n'est pas un test de qualité de jeu : il prouve seulement qu'un tour se traverse et se
termine. Il ignore les trappes et meurt donc souvent ; c'est normal.

## 12. Contraintes de publication

Ce que demandent les portails, et où le jeu en est :

- Fichier unique ou dossier statique, sans requête réseau : conforme (`index.html` autonome).
- Paysage, jouable au doigt, redimensionnement propre : conforme, testé en 844×390 et 1920×1080.
- Pas de pause publicitaire imposée par le jeu, pas de faux boutons, pas de lien sortant : conforme.
- Ratio : 960×620 vaut ~1,55 et non 16:9 ; sur un écran 16:9 il reste des bandes latérales de
  bureau. Piste d'amélioration : bureaux plus larges ou zone de jeu 16:9.
- Un SDK de portail (Poki, CrazyGames) devra être branché pour les pubs et les événements de partie.
  Rien n'est intégré pour l'instant.
- Vérifier les règles du portail sur l'usage d'outils IA dans la production du jeu avant soumission.

## 13. Décisions et pièges à ne pas rouvrir

- `index.html` est généré. Toute modification manuelle sera écrasée par `build.py`.
- Les niveaux ne doivent être édités que dans `src/mklevels.py` (ou `levels.json` puis recompiler),
  jamais directement dans `index.html`.
- `build.py` repère les niveaux par les marqueurs `/*LEVELS_START*/` et `/*LEVELS_END*/` : une regex
  trop gourmande a déjà avalé `SKINS` et cassé la boutique. Ne pas y revenir.
- La bascule du plateau a été retirée après refus explicite.
- Les piques doivent rester discrètes et peu nombreuses : la difficulté vient des herses, des
  trappes, des presses et du chronomètre, pas de la densité de piques.
- Le HUD, les overlays et l'accueil sont en DOM ; le canvas ne fait que le jeu. Ne pas mélanger.
- Les écrans secondaires (pause, fin de tour, fin de run) restent des cartes crème centrées, plus
  sobres que l'accueil : c'est voulu.
- Les textes du jeu sont en anglais (les portails l'exigent), les commentaires et la documentation
  en français.

## 14. Pistes d'amélioration

Par ordre d'intérêt :

1. Sensation de jeu : micro-secousse à l'impact des murs, traînée plus vivante, variation de timbre
   du roulement selon la surface.
2. Contenu : un cinquième chapitre, une mécanique de plus (aimant, plaque tournante, engrenage
   mobile qui ouvre une herse), et un tour bonus par chapitre.
3. Méta : objectifs secondaires par tour (sans mourir, sous 20 s), série quotidienne, classement
   local.
4. Habillage : décor de fond plus riche derrière le plateau, transitions entre écrans, écran de
   chargement avec une vraie barre de progression.
5. Accessibilité : option daltonisme, taille de bille réglable, mode sans chrono.
6. Portail : intégration SDK, gestion des événements de partie, analytics.

## 15. Contact technique

Le code tient en ~2 200 lignes utiles (`src/*.js` + CSS). Il n'y a aucune dépendance npm, aucun
build Node, aucun framework. Un `python3` suffit pour générer et servir le jeu.
