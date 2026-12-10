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

`src/mklevels.py` vérifie pour chaque niveau : 14 lignes de 24 caractères, bords fermés, tous les
engrenages et la trappe atteignables en traitant `#` et `^` comme solides. Il échoue bruyamment si un
niveau est injouable — c'est le garde-fou principal quand on touche aux cartes.

Piège historique : une version de `build.py` réinjectait l'ancienne table de niveaux (il relisait
`src/p2.js` sur disque au lieu de la version patchée en mémoire), donc les modifications de niveaux
n'arrivaient jamais dans le jeu. C'est corrigé ; si un changement de carte semble ignoré, vérifier
d'abord que `levels.json` et `index.html` contiennent bien la même chose :

```bash
grep -A2 "name:'Needles'" index.html
```

## 3. Arborescence

```
index.html            sortie générée (~74 Ko), c'est le livrable
build.py              concatène src/* → index.html + injection des niveaux
levels.json           source de vérité des 12 niveaux
README.md             ce document
src/p1.html           <head>, tout le CSS, le HUD, les overlays, l'écran d'accueil
src/p2.js             constantes, palette, niveaux, skins, audio procédural, sauvegarde, état G
src/p3.js             chargement de niveau, décor du plateau (caisse + plateau), resize
src/p4.js             entités : engrenages, piques, herses, trappes, fausses trappes, bille, draw()
src/p5.js             physique, mort/respawn, HUD, accueil, boutique, boucle, entrées, boot
src/mklevels.py       générateur + validateur de niveaux
qa/*.js               scripts Playwright de vérification (t1…t7)
qa/*.png              captures de contrôle, non nécessaires au jeu
```

Les captures `.png` à la racine (`t-*.png`, `lean-*.png`) sont des restes de vérifications
successives. Elles ne sont pas chargées par le jeu et peuvent être supprimées.

## 4. Boucle de jeu

- On pilote une bille de laiton sur un plateau quadrillé, en inclinant virtuellement le terrain :
  la position du pointeur (ou du doigt) par rapport au centre du plateau donne une accélération.
- Objectif : ramasser tous les engrenages, puis atteindre la trappe de sortie qui s'ouvre alors.
- Les piques, les fosses et les trappes tuent. La herse (`=`) s'ouvre et se ferme en boucle. La
  fausse trappe (`?`) se scelle définitivement dès qu'on la touche.
- Mort : la bille tombe, pénalité de 2 s (3 s sur piques), respawn au départ, engrenages déjà
  ramassés conservés.
- Fin de tour : 1 à 3 étoiles selon le temps (`t <= par` → 3, `t <= par*1.45` → 2, sinon 1), plus
  du laiton (`engrenages + 5 + 10` si trois étoiles).
- Progression : un niveau se déverrouille quand le précédent a au moins une étoile
  (`unlocked(i) = i===0 || stars[i-1] > 0`).
- Boutique : quatre billes cosmétiques (laiton, acier, cuivre, obsidienne), achetées avec du laiton.

Les 12 tours, dans l'ordre : First Turn (30), Corridors (42), The Drop (48), Needles (50), Shutters
(56), Chambers (58), Trapwork (60), Zigzag (62), Two Rooms (64), False Bottom (66), The Clock (68),
The Last Turn (74). Le chiffre entre parenthèses est le temps de référence (par) en secondes.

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

Ajouter un niveau : éditer la liste dans `src/mklevels.py`, relancer la génération et la
compilation. La nouvelle carte doit être atteignable partout, sinon l'assertion échoue.

## 6. Architecture du JavaScript

Tout est concaténé dans une seule portée `(function(){ "use strict"; ... })()`. Les modules se
parlent par des variables globales de portée, sans import.

- `p2.js` : `W/H/HEAD/CELL/COLS/ROWS`, `BX/BY/BW/BH`, `R`, `COG_R`, `EXIT_R`, palette `C`, polices
  `SERIF`/`SANS`, `LEVELS`, `SKINS`, utilitaires (`clamp`, `lerp`, `fmt`, `roundRect`, `gearPath`),
  `Audio` (WebAudio procédural, aucun fichier son), `Save`, objet d'état `G`.
- `p3.js` : `loadLevel(i)` remplit `G` depuis `LEVELS`, `resetBall(cold)`, `buildBoard()` fabrique
  deux canvas hors écran (`caseCanvas` = caisse en noyer, `trayCanvas` = plateau papier), `resize()`
  centre et met à l'échelle, `buildDeskPattern()` fabrique le motif du bureau.
- `p4.js` : dessin des entités et `draw()` qui compose la scène. `gatePhase`, `updateEntities`.
- `p5.js` : `physics(dt)` en pas fixe 1/120 s, `die(reason)`, HUD (`Elf`), écrans (`showOverlay`,
  `openHome`, `renderHome`, `renderShop`), `loadAndPlay`, `completeLevel`, `nextLevel`, `endGame`,
  `togglePause`, la boucle `frame()`, les entrées et le boot.

Points d'entrée : `loadLevel(i)`, `openHome()`, `startGame()`, `loadAndPlay(i)`.
Pour le débogage, la console expose `window.__cogsworth = { G, loadLevel, buildBoard, startGame,
openHome, Save, SKINS, LEVELS }`.

Exemple de saut direct dans un niveau, sans passer par l'accueil :

```js
document.querySelectorAll('.overlay,.home').forEach(o => o.classList.remove('on'));
__cogsworth.G.phase = 'playing';
__cogsworth.loadLevel(3);
```

## 7. Rendu

Ordre des couches dans `draw()` : fond bureau (motif), caisse rigide (`caseCanvas`), plateau
(`trayCanvas`), trappes, piques, herses, fausses trappes, vraie trappe, engrenages, particules,
anneaux, ombre et traînée de la bille, bille, textes d'aide, flash rouge, vignettage.

Le plateau est volontairement fixe : un ancien effet de bascule du plateau dans sa caisse a été
essayé puis retiré, il se lisait comme un glissement et non comme une inclinaison. Ne pas le
réintroduire sans preuve visuelle nette : c'est un choix validé par le demandeur.

Les piques sont des lits de quatre aiguilles fines, ton acier clair proche du papier, ombre très
douce, filet d'un pixel seulement sur les bords extérieurs d'un groupe. Le rendu doit rester discret :
des plaques noires et des clous blancs ont déjà été refusés. La zone mortelle est la case entière
(`|dx| < CELL/2 - R*0.55`) pour coller au dessin.

Tout est dessiné en canvas, sauf le HUD et les écrans qui sont du DOM par-dessus. Aucune police ni
image externe : uniquement des piles système (`Iowan Old Style`, `Georgia`, `Segoe UI`…).

## 8. Physique et entrées

- Pas fixe `STEP = 1/120`, accumulateur dans `frame()`, maximum 8 sous-pas par image.
- `ACCEL = 1320`, `DAMP = 3.4` (amortissement exponentiel), `REST = 0.34` (rebond).
- La « pente » vient de `G.tilt` (cible) et `G.tiltSmooth` (lissé).
- Souris : position absolue rapportée au centre du plateau, `(wx-cx)/235`.
- Tactile (`pointer: coarse`) : joystick relatif ancré au point de contact, diviseur 95.
- Clavier : flèches et WASD.
- Les murs sont des AABB avec résolution par axe ; les herses ajoutent des murs dynamiques dans
  `G.dynWalls` quand elles sont fermées.

## 9. Sauvegarde

`Save` écrit un cookie `cogsworth` (JSON encodé, un an), avec repli en mémoire si l'écriture échoue.

Pourquoi pas `localStorage` : l'hébergement utilisé pour l'aperçu refuse les fichiers qui contiennent
`localStorage`, `sessionStorage`, `indexedDB`, le Pointer Lock ou le Fullscreen. Le cookie est le
contournement retenu. Conséquence connue : sur `file://` la sauvegarde ne survit pas à un
rechargement, et selon les navigateurs elle peut être perdue en navigation privée. Si le projet est
un jour publié, `localStorage` redevient préférable : il suffit de réécrire `Save.load` et
`Save.flush` (l'interface ne change pas).

## 10. Écran d'accueil et boutique

Un seul écran plein cadre (`#ovHome`), en deux colonnes :

- à gauche : titre, accroche, gros bouton `Play` (reprend au premier tour non terminé), grille des
  douze tours en pastilles rondes (numéro, petites étoiles, cadenas), rappels de règles ;
- à droite : panneau boutique « Marbles » avec porte-monnaie et quatre lignes (pastille, nom, prix
  ou bouton `Wear`).

Le style visé est celui des jeux mobiles récents : boutons dorés en relief, pastilles crème cerclées
de laiton, capsule sombre pour les compteurs. `renderHome()` reconstruit la grille et la boutique à
chaque ouverture ; `renderShop()` est appelée par la première.

## 11. Tests

Scripts Playwright autonomes, à lancer depuis la racine du projet :

```bash
node qa/t1.js   # démarrage, état du jeu après Play
node qa/t4.js   # traversée de herse, ramassage, fin de tour, persistance
node qa/t5.js   # parcours mobile 844×390 + retour à l'accueil
node qa/t6.js   # achat d'une bille et application du skin
node qa/t7.js   # rendu des 12 niveaux + mort sur piques
```

Chacun écrit ses captures dans `qa/` et journalise `errs []` quand aucune erreur JS n'est survenue.
`qa/t4.js` affiche `persist -> stars:[0,…]` sur `file://` : c'est attendu (cookie), pas une
régression.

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
- La bascule du plateau a été retirée après refus explicite.
- Les piques doivent rester discrètes et peu nombreuses : la difficulté vient des herses, des trappes
  et du chronomètre, pas de la densité de piques.
- Le HUD, les overlays et l'accueil sont en DOM ; le canvas ne fait que le jeu. Ne pas mélanger.
- Les écrans secondaires (pause, fin de tour, fin de run) restent des cartes crème centrées, plus
  sobres que l'accueil : c'est voulu.

## 14. Pistes d'amélioration

Par ordre d'intérêt :

1. Sensation de jeu : traînée et rebond plus vivants, micro-secousse à l'impact, son de roulement
   continu modulé par la vitesse.
2. Contenu : 18 à 24 tours, avec une nouvelle mécanique par palier (aimants, plaque tournante,
   engrenage mobile qui ouvre une herse).
3. Méta : objectifs secondaires par niveau (sans mourir, sous 20 s), série quotidienne, classement
   local.
4. Habillage : décor de fond plus riche derrière le plateau, transitions entre écrans.
5. Accessibilité : option daltonisme, taille de bille réglable, mode sans chrono.
6. Portail : intégration SDK, écran de chargement, gestion des événements de partie, analytics.

## 15. Contact technique

Le code tient en ~1 900 lignes utiles (`src/*.js` + CSS). Il n'y a aucune dépendance npm, aucun
build Node, aucun framework. Un `python3` suffit pour générer et servir le jeu.
