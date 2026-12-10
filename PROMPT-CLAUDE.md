# Prompt à envoyer à Claude

Copier tout ce qui suit dans la conversation, en joignant l'archive `cogsworth-source.zip` (ou le
dossier du projet). Le `README.md` présent dans l'archive contient déjà la documentation technique.

---

Tu reprends le développement d'un petit jeu web appelé Cogsworth. Le dossier complet est joint :
`README.md` explique tout (lancement, compilation, format des niveaux, architecture des cinq
modules). Lis-le en entier avant de toucher au code, puis lance le jeu et joue cinq ou six tours
avant de proposer quoi que ce soit.

## Le contexte

Cogsworth est un labyrinthe à bille : on dirige une bille de laiton sur un plateau quadrillé, on
ramasse tous les engrenages, on rejoint la trappe de sortie. Vingt tours répartis en quatre
chapitres de cinq, quatre dangers (piques, fosses, herses temporisées, trappes, presses à vérin),
une boutique de billes cosmétiques, un écran d'accueil plein cadre, une sauvegarde par cookie.

Le jeu est fonctionnel, sans bug connu, et l'accueil a déjà été refait une fois. Le problème n'est
plus là.

## Où en est le jeu

- Les 20 tours sont écrits, validés (BFS sur la grille) et jouables ; la courbe est I murs, II
  piques, III presses, IV mélange.
- L'accueil est sur trois colonnes : sceau de chapitre + Play à gauche, carte des vingt tours au
  centre avec un chemin pointillé, boutique à droite. Il remplit l'écran et tient en 844×390.
- Il y a un écran de chargement, un bandeau de chapitre en début de tour, des bulles d'aide au
  premier essai, un son de roulement continu, une mort à 0,30 s sans pénalité.
- Ce qui a déjà été refusé, ne pas y revenir : bascule du plateau, piques en plaques sombres à
  clous blancs, accueil en deux colonnes, niveaux en grille de calendrier.

## Ta mission

Le jeu est propre mais il reste générique : on y joue une fois, on n'y revient pas. Fais en sorte
qu'il ait une identité et une raison de revenir.

### 1. Une identité, pas un template

- Choisis un cap visuel et tiens-le partout : plateau, accueil, cartes de fin de tour, boutique.
  L'univers du laiton, du papier et de l'atelier est le bon ; il faut qu'il se sente dessiné par
  une main, pas assemblé par un thème.
- Cherche une signature reconnaissable en une capture d'écran : un motif de fond, une matière, un
  traitement de lumière, une façon de dessiner les murs.
- Traque ce qui fait « généré » : dégradés partout, ombres identiques, composants centrés sans
  hiérarchie, texte explicatif qui comble un vide, écrans vides.

### 2. Le chapitre V, et une mécanique de plus

- Ajouter un cinquième chapitre de cinq tours (25 au total) qui combine tout ce qui précède et
  introduit une mécanique nouvelle. Deux pistes possibles, à toi de choisir ou de proposer mieux :
  un engrenage mobile qui ouvre une herse quand on le pousse, une plaque qui accélère la bille dans
  un axe, un aimant qui courbe la trajectoire, un sol qui s'effondre après un passage.
- La nouvelle mécanique doit être introduite seule, puis combinée, puis mise à l'épreuve, comme les
  autres. Aucun tour ne doit demander trois mécaniques à la fois.
- Recalibrer les pars : un tour doit se finir du premier coup en 15 à 40 s, et les trois étoiles
  doivent rester atteignables sans connaître la carte par cœur.

### 3. La raison de revenir

- Chaque tour doit avoir un objectif secondaire lisible (sans mourir, sous X secondes, en ramassant
  dans un ordre impossible) et une récompense qui se voit sur l'accueil.
- La boutique doit devenir un vrai objet de collection : une bille visible en rotation sur son
  présentoir, une rareté, un motif de traînée propre à chaque bille.
- Prévoir un enchaînement direct : après un tour, une touche relance le suivant sans repasser par
  l'accueil.

### 4. La finition

Transitions entre écrans, états de survol et d'appui, gestion du son (bouton muet accessible en
jeu), pause à la perte de focus, comportement au redimensionnement, écran de chargement crédible,
textes du HUD cohérents. Rien de tout cela ne doit coûter une frame.

## Contraintes à respecter

Ce sont des décisions déjà arbitrées. Ne les remets pas en cause sans me le dire explicitement.

- `index.html` est généré. On modifie `src/`, puis `python3 src/mklevels.py` et `python3 build.py`.
  Ne jamais éditer `index.html` à la main.
- La bascule du plateau dans sa caisse a été essayée et retirée : elle ne convainquait pas. Ne pas la
  réintroduire.
- Les piques ont déjà été refaites trois fois. Le rendu actuel, cinq aiguilles fines presque ton sur
  ton, sans cadre, est le bon cap : discret, élégant, lisible. Ne pas revenir aux plaques sombres.
- Aucune ressource externe : pas de police, pas d'image, pas de CDN, pas de bibliothèque. Le jeu doit
  rester un dossier statique autonome, chargeable hors ligne.
- Interdiction d'utiliser `localStorage`, `sessionStorage`, `indexedDB`, le Pointer Lock et le
  Fullscreen : l'hébergement les refuse. La sauvegarde passe par un cookie. Si tu changes le stockage,
  garde l'interface de `Save`.
- Le jeu doit rester jouable en 844×390 (téléphone en paysage) et en 1920×1080.
- L'interface du jeu est en anglais, le code et les commentaires aussi. La documentation peut rester
  en français.
- Pas de dépendance npm, pas de framework, pas d'étape de build Node. Python suffit pour générer.
- Le jeu vise Poki et CrazyGames : charger vite, démarrer sans clic inutile, pas de faux boutons, pas
  de lien sortant.

## Méthode de travail

1. Lis `README.md`, puis le code. Le jeu tient en cinq fichiers dans `src/`.
2. Lance-le, joue les vingt tours, note ce qui te gêne, dans l'ordre où tu le ressens.
3. Écris-moi un diagnostic court et un plan en dix lignes maximum, avant de coder. Attends mon accord.
4. Ensuite, avance par petites étapes vérifiables. Après chaque étape : `mklevels.py`, `build.py`,
   les scripts de `qa/` (Playwright), et une capture que tu inspectes toi-même.
5. Ne casse jamais un tour existant sans le remplacer par mieux. Le validateur de `mklevels.py` doit
   passer à chaque build, et `node qa/look.js` doit finir sur `errs: []`.
6. Termine par un récapitulatif : ce que tu as changé, pourquoi, ce que tu n'as pas fait.

## Critères de réussite

Je considère que c'est réussi si, en ouvrant le jeu sans explication :

- je comprends le but et l'action principale en moins de cinq secondes ;
- l'accueil donne l'impression d'un jeu fini, pas d'une maquette ;
- le premier tour m'apprend à jouer tout seul, sans texte ;
- le douzième tour me surprend encore ;
- après une mort, je relance immédiatement, sans agacement ;
- après trois tours, j'ai envie de voir le suivant et de dépenser mon laiton ;
- une capture d'écran du jeu est reconnaissable entre mille.

Sois exigeant. Si quelque chose te paraît médiocre, refais-le au lieu de l'habiller. Et quand un
choix est discutable, dis-le-moi plutôt que de le cacher.
