# Prompt à envoyer à Claude

Copier tout ce qui suit dans la conversation, en joignant l'archive `cogsworth-source.zip` (ou le
dossier du projet). Le README présent dans l'archive contient déjà la documentation technique.

---

Tu reprends le développement d'un petit jeu web appelé Cogsworth. Le dossier complet est joint :
`README.md` explique tout (lancement, compilation, format des niveaux, architecture des cinq
modules). Lis-le en entier avant de toucher au code, puis lance le jeu et joue trois ou quatre
niveaux avant de proposer quoi que ce soit.

## Le contexte

Cogsworth est un labyrinthe à bille : on dirige une bille de laiton sur un plateau quadrillé, on
ramasse tous les engrenages, on rejoint la trappe de sortie. Il y a douze niveaux, des piques, des
herses temporisées, des trappes, une boutique de billes cosmétiques, et une sauvegarde par cookie.

Le jeu est fonctionnel et sans bug connu. Le problème n'est pas là.

## Le problème à résoudre

Le jeu est brouillon et il ne donne pas envie d'y rester. Concrètement, ce que je constate :

- on ne comprend pas en trois secondes ce qu'on est censé faire, ni pourquoi on recommencerait ;
- l'accueil ressemble à une maquette : des éléments posés côte à côte, sans hiérarchie ni vie ;
- les niveaux se ressemblent, la difficulté ne raconte rien, il n'y a pas de montée en sensation ;
- rien ne récompense la curiosité, rien ne surprend, rien ne donne envie de faire « un tour de plus » ;
- l'ensemble manque de finition : les écrans, les transitions, le feedback, le son.

Ta mission : rendre ce jeu désirable et lisible, sans le dénaturer.

## Ce que j'attends, par ordre de priorité

### 1. L'accueil et la première minute

C'est le point le plus important. Un joueur qui arrive doit comprendre le jeu et avoir envie de
cliquer, sans lire un mode d'emploi.

- Une hiérarchie claire : un objectif évident, une action principale, le reste en retrait.
- Un bouton « Play » qui se voit immédiatement et qui dit où on en est.
- La grille des niveaux doit raconter une progression, pas ressembler à un calendrier.
- La boutique doit donner envie (aperçu de la bille, rareté, prix lisible) au lieu d'être un tableau.
- Donner un peu de vie : matière, profondeur, mouvement discret, sans surcharger.
- Si un tutoriel est nécessaire, il doit tenir dans le premier niveau, pas dans une fenêtre de texte.

Style visé : jeu mobile soigné, chaleureux, artisanal, cohérent avec le laiton et le papier. Pas de
néon, pas de dégradés criards, pas de glassmorphism génériques.

### 2. Les niveaux

Douze niveaux actuels, difficulté en croissance molle. Je veux une vraie courbe et de la variété.

- Chaque nouveau mécanisme doit être introduit seul, puis combiné, puis mis à l'épreuve.
- Les trois premiers niveaux doivent apprendre à jouer sans un mot d'explication.
- Un niveau doit avoir une idée, une signature, un moment mémorable. Supprimer les niveaux
  interchangeables.
- Ajouter du contenu : viser 18 à 24 niveaux, avec au moins deux nouvelles mécaniques (par exemple
  un engrenage mobile qui commande une herse, une plaque qui accélère, un aimant, un sol qui
  s'effondre). Tu peux modifier `src/mklevels.py` et son validateur.
- Vérifier chaque niveau : pas de chemin dégénéré, pas de piège invisible, temps de référence juste.
- Les piques restent rares, discrètes et jolies. La difficulté vient du rythme, des herses, du
  chronomètre et de la lecture du plateau, jamais de la densité de pièges.

### 3. La sensation de jeu

Le cœur du plaisir est dans le contrôle et le feedback.

- La bille doit sembler avoir du poids : inertie, rebond, roulement crédible.
- Chaque événement doit s'entendre et se voir : ramassage, ouverture de herse, mort, sortie.
- Les transitions entre écrans doivent exister, courtes et propres.
- Mort et recommencer doivent être indolores : on doit avoir envie de réessayer tout de suite.

### 4. La raison de revenir

- Une raison de rejouer un niveau déjà fini : temps à battre, étoiles manquantes, objectif
  secondaire, collection.
- Une progression visible qui ne soit pas qu'un numéro de niveau.
- Un enchaînement fluide : après un niveau, on doit pouvoir relancer sans repasser par un menu.

### 5. La finition

Cohérence typographique, alignements, états de survol et d'appui, comportement au redimensionnement,
écran de chargement, gestion du son, gestion de la pause quand l'onglet perd le focus.

## Contraintes à respecter

Ce sont des décisions déjà arbitrées. Ne les remets pas en cause sans me le dire explicitement.

- `index.html` est généré. On modifie `src/`, puis `python3 src/mklevels.py` et `python3 build.py`.
  Ne jamais éditer `index.html` à la main.
- La bascule du plateau dans sa caisse a été essayée et retirée : elle ne convainquait pas. Ne pas la
  réintroduire.
- Les piques ont déjà été refaites deux fois. Le rendu actuel, aiguilles fines presque ton sur ton,
  est le bon cap : discret, élégant, lisible. Ne pas revenir aux plaques sombres à clous blancs.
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
2. Lance-le, joue les douze niveaux, note ce qui te gêne, dans l'ordre où tu le ressens.
3. Écris-moi un diagnostic court et un plan en dix lignes maximum, avant de coder. Attends mon accord.
4. Ensuite, avance par petites étapes vérifiables. Après chaque étape, rebuild et vérifie avec les
   scripts de `qa/` (Playwright), plus une capture d'écran que tu inspectes toi-même.
5. Ne casse jamais un niveau existant sans le remplacer par mieux. Le validateur de `mklevels.py`
   doit passer à chaque build.
6. Termine par un récapitulatif : ce que tu as changé, pourquoi, ce que tu n'as pas fait.

## Critères de réussite

Je considère que c'est réussi si, en ouvrant le jeu sans explication :

- je comprends le but et l'action principale en moins de cinq secondes ;
- j'ai envie de cliquer sur Play sans avoir lu quoi que ce soit ;
- le premier niveau m'apprend à jouer tout seul et me laisse une impression de fluidité ;
- le cinquième niveau me surprend ;
- après une mort, je relance immédiatement, sans agacement ;
- après trois niveaux, j'ai envie de voir le suivant ;
- visuellement, l'ensemble tient debout : un seul univers, une seule main.

Sois exigeant. Si quelque chose te paraît médiocre, refais-le au lieu de l'habiller. Et quand un choix
est discutable, dis-le-moi plutôt que de le cacher.
