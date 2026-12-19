# The Isles — lot AE : la grille de level design en jeu (19 décembre 2026)

Story : `ISLES-LOT-AE`. Réglages : `app/game/data/islesLevelDesignPlayV1.json`.
Modules : `app/game/isles/islesLevelDesignPlayV1.ts` (pur), `app/game/isles/islesLevelDesignPlayHostV1.ts` (hôte).
Tests : `tests/isles-level-design-play-v1.test.mjs`. Preuves : `production/qa/evidence/isles-lot-ae-20261219/`.

## 1. D'où l'on part

Le lot AC (`ISLES_LOT_AC_LEVEL_DESIGN_20261219.md`) a écrit, pour les quinze îles, la grille que la bible Yautja_Base
demande à un terrain de chasse : sous-lieux, traversées, perchoirs, alarmes, objectifs, extraction, variante de nuit.
Sa limite : « les perchoirs, alarmes et traversées de la grille sont des données : ils ne déclenchent encore rien ».

Ce lot leur donne une place dans le monde et un effet. Règles de la bible reprises : l'embuscade se tend d'en haut ;
pas de canopée dans les grottes ; un terrain se lit par ses perchoirs, ses traversées, ses alarmes et sa sortie.

Aucun système neuf. Chaque effet passe par un système du jeu :

| Rubrique | Effet | Système existant qui le porte |
| --- | --- | --- |
| Perchoir | vue des gens réduite | couloir de `islesTraverseeV1` (`islesTraverseeWeatherV1`), en plus de `regardHaut` de la verticalité |
| Perchoir | lecture du Bio-mask élargie | option `range` de `islesEnemyStateMarksV1` (états lus sur les corps) |
| Perchoir | première frappe | dégâts de `damageIslesPeopleV1` × facteur ; honneur par son `unseen` (`unseenFactor`, 1,2) |
| Alarme | l'alerte monte d'un cran | `islesPeopleTrespassV1`, cinq niveaux de `islesLivingWorldV1.json` |
| Alarme | sabotage | sabotages du cordon (`islesCordonV1.json`) déjà faits |
| Traversée | pas, vue, bruit, odeur | couloir de `islesTraverseeV1` (même forme que canopée, ligne, cours d'eau) |
| Extraction | sortie | repaires et vaisseau de `islesHunterTravelV1` ; points « transport » de la suite |

## 2. Placer la grille dans le monde

`islesLevelDesignPlayPointsV1` donne des coordonnées à chaque entrée, depuis les ancres des zones du monde généré :

- entrée tenue par un lieu de `islesBibleWorldV1.json` : l'ancre de la zone plus le décalage du lieu ; son emprise est
  le rectangle du lieu (marge de 4 m pour un perchoir) ou un disque ;
- entrée sans lieu au plan : l'ancre de sa zone, avec un rayon plus large (`precis: false`) ;
- traversée écrite sur plusieurs zones : la ligne brisée de leurs ancres, 30 m de part et d'autre ; sur une seule
  zone : 120 m autour de l'ancre ; passerelle du monde : son tablier ;
- liaison entre îles : entre les zones qu'elle nomme, sinon entre les deux ancres les plus proches des deux îles ;
- structure de la verticalité (château d'eau, grue, pylône…) : pas de point fixe, le monde la pose selon ses tampons ;
  elle est reconnue sous les pieds du chasseur.

Sur le monde généré : 248 points pour les quinze îles. Le test vérifie que chaque entrée des quatre rubriques est
placée, dans les bornes du monde.

## 3. Règles et valeurs

Toutes les valeurs sont dans le JSON, avec leur raison (`why`). Ce sont des valeurs de départ, à valider en jeu.

### Perchoirs

- **Tenu** quand le chasseur est posé dans l'emprise du perchoir et que ses pieds sont au-dessus du sol le plus bas à
  24 m à la ronde (anneaux de 8, 16 et 24 m) d'au moins **la moitié de la hauteur écrite**, jamais moins de 3,5 m
  (seuil de la grille et de la verticalité). La moitié : le monde construit n'atteint pas toujours la hauteur écrite.
  Exemple mesuré en jeu : la corniche nord de Halcyon Cay, écrite à 18 m, donne 11 m au bord de la butte.
- Une structure de la verticalité compte quand le chasseur est perché dessus (`islesVerticalitePercheV1`) et que la
  grille d'une île la nomme.
- **Jamais sous terre** ni dans un intérieur (règle `canopeeSousTerre` de la grille).
- **Vue des gens × 0,75**, en plus du regard rarement levé (0,45 pour un passant calme).
- **Lecture du Bio-mask** : 45 m (portée ordinaire) + 2,5 m par mètre de hauteur, 120 m au plus. À 11 m : 72,5 m.
- **Première frappe** : lancée du perchoir ou dans les 4 s après l'avoir quitté (le temps d'un bond), sur une personne
  qui ne voit pas le chasseur : dégâts × 1,5, mise à mort comptée sans témoin. Réarmée 20 s plus tard, depuis un
  perchoir. Le journal écrit « Embuscade d'en haut · (perchoir) ».
- Aucun perchoir dans un lieu d'enfants, de culte ou de patrimoine (garanti par la grille, revérifié ici). La frappe
  ne change rien à la règle existante : un enfant n'est jamais blessé (`damageIslesPeopleV1`).

### Points d'alarme

- **Sonne** quand une personne au moins voit le chasseur (état `seeing` existant) et qu'il est à moins de 45 m du
  point (90 m autour de l'ancre quand l'alarme n'a pas de lieu au plan). L'alerte monte d'**un cran**, au plus une
  fois toutes les 12 s par point, jamais au-dessus de 5. La banque de Calder monte de deux crans.
- **Projecteurs du monde** : la nuit seulement.
- **Zones interdites** : elles gardent leur règle propre (`restricted`) ; la grille ne les rejoue pas.
- **S'en garder** : rester hors du rayon ; ne pas être vu (camouflage, perchoir, traversée) ; saboter quand un
  sabotage du cordon existe au même endroit. Un seul lien aujourd'hui : les bouées sonar des Shallows (`sh-bouees`)
  se taisent une fois `south-buoys` saboté.
- Le Bio-mask porté annonce le point à 110 m.

### Traversées

| Type | Pas | Vue | Bruit couvert | Odeur | Condition |
| --- | --- | --- | --- | --- | --- |
| sentier | × 1,08 | × 0,9 | 15 % | × 1 | à pied |
| toits | × 1 | × 0,8 | 10 % | × 1 | perché |
| gué | × 1 | × 1 | 30 % | × 0,5 | à pied |
| pont | × 1,05 | × 1 | 10 % | × 1 | à pied |
| nage | × 1 | × 0,85 | 25 % | × 0,4 | à la nage |
| glace | × 1,05 | × 1 | 15 % | × 0,8 | à pied |

- Les couloirs `canopee`, `ligne` et `riviere` restent ceux du terrain : quand l'un d'eux tient, il l'emporte.
- `souterrain` : sans effet ici, les règles des souterrains jouent déjà sous terre.
- Liaisons entre îles : situées, sans effet (un pont gardé n'est pas un trajet discret).

### Extraction

Une sortie ne crée pas de voyage, elle nomme celui qui existe sur place :

- **repaire** : celui de `islesHunterTravelV1.json` ; la ligne dit si le vaisseau s'y pose ;
- **embarquement du monde** : point « transport » de la suite (une fois noté, le vaisseau peut y déposer) ;
- **sortie écrite** (ferry, pont, gué, bateau, nage) : appel du vaisseau avec sa touche existante (`callShip`, Y),
  sous ses règles inchangées : ciel ouvert, aucune alerte, jamais à Calder ni à Ironhook, un repaire découvert ;
- île où le vaisseau ne vient pas : la ligne nomme le repaire de l'île.

Le test appelle le vrai `callIslesHunterShipV1` à chaque sortie écrite et vérifie qu'il accepte.

## 4. Affichage

- **Ligne contextuelle** : une carte du bas à gauche (`contextCard`, style existant), une seule à la fois, la plus
  pressante d'abord : dans le rayon d'une alarme, à une sortie, sur un perchoir, sur une traversée, près d'une alarme.
  Exemple : « Perchoir · Corniche nord · 11 m · vue sur le parc entier par-dessus le mur nord · embuscade prête ».
- Le perchoir et la sortie se lisent sans masque. La traversée et l'alarme sont des lectures du Bio-mask : masque
  porté seulement, comme les couloirs existants. L'alarme prend le liseré d'alerte (`data-tone="alert"`).
- **Carte** : perchoirs situés sur un lieu et sorties de l'île où se tient le chasseur, avec les tons existants
  (`site`, `lair`). Aucun glyphe ni dessin neuf.

## 5. Ce qui change dans `IslesModeV1.tsx`

Onze petits ajouts : un import, un champ du HUD, une carte, la création de l'hôte, un appel dans le pas de
simulation, un appel après le pas des gens, la frappe (trois lignes), la portée des états, la ligne du HUD, les
marques de la carte, un crochet de recette en lecture (`window.__islesV1.grille`). Tout le reste vit dans les deux
modules. Aucune sauvegarde n'est touchée : l'embuscade et les alarmes sonnées ne sont pas gardées d'une session à
l'autre.

## 6. Vérifications

- **Tests** : `tests/isles-level-design-play-v1.test.mjs`, 15 tests. Les tests ont été écrits après le module pur et
  avant le branchement dans le mode.
- **Navigateur** : `scripts/qa-isles-lot-ae-20261219.mjs` (Chromium sans écran, rendu logiciel), six captures à
  Halcyon Cay dont deux de nuit. Voir le LISEZMOI du dossier de preuves.

## 7. Décisions à confirmer

1. **Moitié de la hauteur écrite** pour tenir un perchoir. Plus strict, plusieurs perchoirs écrits ne seraient pas
   tenables sur le monde tel qu'il est construit.
2. **Dégâts × 1,5** sur la première frappe : c'est un facteur nouveau, posé sur les dégâts existants.
3. **L'extraction n'ajoute aucun avantage** : elle montre et nomme le voyage existant. Le vaisseau s'appelle déjà
   partout sous ciel ouvert. À l'embarcadère de Halcyon Cay, le jeu affiche aussi son arrêt de bateau existant
   (`islesTransportV1`) : lier les sorties écrites à ces arrêts plutôt qu'au vaisseau est une autre option.
4. **Carte dans la pile de contexte** plutôt que dans le tiroir « État » : la ligne du couloir existant
   (`data-isles-couloir`) reste dans le tiroir, fermé par défaut ; elle n'a pas été déplacée.
5. **Un seul sabotage lié** (bouées des Shallows). Le relais du barrage de Hollowpine (`dam-relay`, zone 2.2) est
   dans la zone du guetteur de la tour, mais le lien n'est pas écrit dans les données : non fait.

## 8. Limites et ce qui n'a pas été vérifié

- **Tracés approchés.** Une traversée écrite suit la ligne droite entre deux ancres de zones, pas un sentier dessiné.
  Neuf perchoirs et treize alarmes sans lieu au plan sont placés à l'ancre de leur zone.
- **Monter sur les perchoirs** : seule la corniche nord a été essayée en jeu. Qu'on puisse atteindre les toits du
  manoir, les phares ou les mâts du Meridian à la moitié de leur hauteur n'a pas été essayé.
- **Non joué dans le navigateur** : une alarme qui sonne sous le regard d'un garde, la frappe d'embuscade sur une
  personne, la lecture élargie des états, l'appel du vaisseau depuis une sortie, les marques sur la carte, le
  sabotage des bouées. Ces règles sont couvertes par les tests du module et de l'hôte, pas par une partie.
- **Types** : les deux modules passent une vérification de types ciblée ; `IslesModeV1.tsx` est laissé à la
  vérification complète, lancée à part, comme la suite de tests complète.
- **Performance** : non mesurée. Par pas : un parcours de 248 points, et 25 lectures de hauteur.
- **Culture yautja** : les textes ajoutés n'ont pas été passés à la fiche de relecture.
- **Modes en salle** : l'état est local au chasseur ; rien n'est envoyé aux compagnons.
