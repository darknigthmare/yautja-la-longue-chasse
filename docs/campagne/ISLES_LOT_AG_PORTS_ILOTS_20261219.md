# The Isles — lot AG : plans des deux ports et contenu des îlots (19 décembre 2026)

Story : `ISLES-LOT-AG`. Données : `app/game/data/islesBibleWorldV1.json`, `app/game/data/islesLevelDesignV1.json`.
Tests : `tests/isles-lot-ag-ports-ilots.test.mjs`. Aucun code de jeu modifié ; `IslesModeV1.tsx` n'est pas touché.

Suite du lot AC (`ISLES_LOT_AC_LEVEL_DESIGN_20261219.md`, section 8), qui laissait deux points ouverts : les ports
3.3 et 13.1 sans plan, et cinq îlots sans contenu de level design.

## 1. Ce que le format accepte, vérifié avant d'écrire

- **Un lieu en mer n'exige aucun code.** Le format porte déjà `sea: true` (36 lieux avant ce lot). Le générateur ne
  garde de la terre que pour les lieux de terre (`islesBibleZoneReachV1`) : un plan fait seulement de lieux en mer garde
  0 m de terre. Le bassin n'est donc pas comblé. Le test le vérifie sur le monde généré.
- **Un lieu de terre reste impossible** dans ces deux zones : le test existant le veut à plus de 440 m de l'ancre (hors
  du lieu nommé), et la terre gardée s'étendrait jusqu'à lui.
- **Effet de bord, à connaître** : une zone qui porte un lieu en mer est posée au niveau de la mer (`seaLevel` de
  `islesBibleGeneratorV1`). Sans effet à Northwick, déjà à 0 m. Au Vieux Port, l'effet est grand : voir la section 4.
- **Sur l'eau, le lieu nommé l'emporte** sur un lieu du plan. Les lieux sont donc posés hors des appontements, des
  bateaux à quai et des rochers du bassin ; le test le vérifie tuile par tuile.
- **Un lieu en mer de forme `deck` n'est pas lu comme traversée** par la grille (`!place.sea`), et une traversée écrite
  n'a pas de champ `place`. Les pontons flottants existent dans le monde mais ne sont pas des traversées de la grille.
- **Un îlot ne peut pas être écrit dans `iles`** de la grille : le validateur le refuse (« île inconnue »). Le contenu
  des îlots passe donc par le monde, que la grille sait lire.

## 2. Les deux ports

Le lieu nommé (`harbor`) dessine déjà le quai, sept appontements, les bateaux à quai, les grues (18 m), les entrepôts
(9 m) et la rue du port. Le plan ajoute cinq lieux en mer par port, et la grille écrit ce que le lieu nommé offre.

### Le Vieux Port (3.3, Ember)

| Rubrique | Contenu | Origine |
| --- | --- | --- |
| Sous-lieux | Caboteur à quai ; Ponton flottant des caseyeurs ; Barge des caseyeurs ; Vedette du port ; Feu d'entrée du port | monde (en mer) |
| Traversées | Lacets du sentier (existant) ; Toits des entrepôts (`toits`) ; Sous les pilotis, à la nage (`nage`) | grille |
| Perchoirs | Mât de charge du caboteur (16 m) ; Feu d'entrée (9 m) | monde |
| Perchoirs | Grues du Vieux Port (18 m) ; Toits des entrepôts (9 m) | grille |
| Alarme | Vedette du port : corne et radio vers le cordon | grille, située sur `3.3-vedette` |
| Objectif | Barge des caseyeurs : avis de prime | monde (`prime`) |
| Extraction | Ferry vers Saltmarsh (existant) | grille |
| Nuit | phrase d'Ember complétée : pêcheurs rentrés, contrebandiers au bout des appontements | grille |

### Northwick (13.1, Frost Isle)

| Rubrique | Contenu | Origine |
| --- | --- | --- |
| Sous-lieux | Chalutier à quai ; Ponton flottant ; Baraque du mareyeur ; Canot du veilleur ; Balise du chenal | monde (en mer) |
| Traversées | Piste de motoneige, Banquise (existants) ; Toits des entrepôts (`toits`) ; Sous les pilotis, à la nage (`nage`) | grille |
| Perchoirs | Mât du chalutier (14 m) ; Balise du chenal (6 m) | monde |
| Perchoirs | Grues (18 m, existant) ; Toits des entrepôts (9 m) | grille |
| Alarme | Veilleur du port : cloche de brume | grille, située sur `13.1-veilleur` |
| Objectif | Baraque du mareyeur : avis de prime | monde (`prime`) |
| Extraction | La baleinière échouée (repaire), Ferry du nord (existants) | repaires, grille |
| Nuit | phrase de Frost Isle complétée : un pêcheur de veille, la lampe du canot | grille |

Comptes des îles après le lot : Ember 5 / 7 / 12 / 2 / 4 / 2 / 5 ; Frost Isle 3 / 6 / 10 / 3 / 4 / 2 / 4
(sous-lieux, traversées, perchoirs, alarmes, objectifs, extraction, nuit).

## 3. Les cinq îlots

Une raison courte par îlot, avec les genres de point que le jeu joue déjà (`islesBibleSuiteWorldV1`).

| Îlot | Ajout | Genre | Raison d'y aller |
| --- | --- | --- | --- |
| Navigateur | Panneau des avis de recherche, au débarcadère | `prime` | lire une prime de la baie de Calder |
| Brisants | Reposoir des phoques | `meat` | viande fraîche à mi-chemin de la nage |
| Brisants | Épave du caseyeur (en mer) | — | couvert pour reprendre souffle |
| Rocher aux Mouettes | Rocher des nids : devient point de vue (lieu existant, 8 m) | `viewpoint` | compter les canots des contrebandiers la nuit |
| Rocher aux Mouettes | Casiers des contrebandiers | `cache` | ce que les canots laissent |
| Cendres | Bouche éteinte (7 m) | `viewpoint` | compter les gardes de la station d'ARGOS |
| Petite Ember | Aiguille de basalte (9 m) | `viewpoint` | voir le Vieux Port et la passe |
| Petite Ember | Sente des chèvres | `meat` | viande fraîche |

Chaque îlot a maintenant un perchoir lu par la grille (aucun pour trois d'entre eux avant le lot) et deux genres de
point ou plus. Aucun objet yautja n'a été ajouté (pas de « trophée ancien ») : voir la section 6.

## 4. À faire valider

1. **Le Vieux Port descend au niveau de la mer.** Avant le lot, le générateur posait le port sur la terrasse de son
   ancre, à **117 m**, alors que ses appontements sont à 0,5 m : une falaise de 117 m entre la rue du port et les
   pontons. Avec un lieu en mer dans la zone, le port est posé à **0 m** et la pente alentour se raccorde.
   Mesuré sur le monde généré : la hauteur change jusqu'à 1,8 km de l'ancre ; les ancres de 3.1, 3.2 et 3.4 ne
   bougent pas ; 267 tuiles de roche deviennent de la lave et 399 tuiles de buisson de la roche, sur la bosse à
   570–690 m au sud du port (420 à 500 m d'altitude). **Non vu à l'écran.** Pour revenir en arrière : retirer la
   zone `3.3` de `islesBibleWorldV1.json` et le champ `place` de `em-vedette` ; la grille écrite reste valide, mais
   le port perd ses sous-lieux, deux perchoirs et son objectif.
2. **Hauteurs nouvelles** : caboteur 16 m, feu d'entrée 9 m, chalutier 14 m, balise du chenal 6 m, barge et baraque
   3,5 m, vedette 2,5 m, canot 2 m, bouche éteinte 7 m, aiguille de basalte 9 m.
3. **Hauteurs reprises du lieu nommé** : grues 18 m, toits des entrepôts 9 m (le test vérifie qu'elles sont bien
   celles que le tampon construit).
4. **Deux primes nouvelles** (barge des caseyeurs, baraque du mareyeur) et une sur le panneau du Navigateur : le point
   `prime` ouvre le drapeau existant ; aucune proie précise n'est écrite.
5. **Deux points de viande** (phoques des Brisants, chèvres de Petite Ember) : soin de 25 %, retour après 900 s,
   valeurs existantes du genre `meat`.
6. **Alarmes** : la vedette et le veilleur sont des civils. L'alarme joue comme les autres alarmes écrites (un cran,
   45 m, quand quelqu'un voit le chasseur) ; aucun réglage nouveau.
7. **Phrases de nuit** d'Ember et de Frost Isle : une proposition ajoutée à chacune.
8. **Rocher des nids** : lieu existant modifié (point de vue et texte ajoutés).

## 5. Vérifications

- `tests/isles-lot-ag-ports-ilots.test.mjs`, 8 tests : plan des deux ports, tout en mer, sept rubriques au minimum
  de la grille, lieux posés sur l'eau et bâtis dans le monde généré, bassin non comblé, rue du port au niveau des
  pontons, contenu de chaque îlot, aucune collision, personne à protéger exposé.
- Aucun autre test Isles n'a dû être adapté.
- Aucune vérification dans le navigateur, aucune capture.

## 6. Limites et reste à faire

- **Les lieux des cinq îlots ne sont pas dessinés.** `islesArchipelagoV1.json` ne donne pas de zone à ces îlots : le
  générateur n'a pas d'ancre pour eux, et leurs lieux (ceux d'avant le lot comme les nouveaux) ne posent aucune
  tuile. Leurs points jouent (prime, cache, viande, point de vue), mais l'aiguille, la bouche ou l'épave ne se voient
  pas. Les perchoirs des îlots ne sont donc pas tenables à leur hauteur écrite. Y remédier demande une zone par îlot
  dans les données de l'archipel, et une vérification du relief : hors de ce lot.
- **Les îlots ne sont pas dans la grille en jeu** (lot AE) : elle ne place que les quinze îles.
- **Pontons flottants** : présents dans le monde, absents des traversées de la grille (format).
- **Tracés approchés** : une traversée écrite sur une seule zone tient à 120 m de l'ancre. Les toits des entrepôts et
  le dessous des pilotis s'étendent sur 720 m de quai : seul le centre est couvert.
- **« Sous les pilotis »** : le monde est fait de colonnes, il n'y a pas de dessous de quai. La traversée est une nage
  le long des appontements.
- **Monter** au mât d'un bateau, sur une balise ou sur un toit d'entrepôt n'a pas été essayé en jeu.
- **Statue du Navigateur** : perchoir de 30 m déjà présent avant le lot, sur un lieu de patrimoine fréquenté de jour
  par des touristes. La règle `interdits` ne le voit pas (tampon `none`). Non modifié ; à trancher.
- **Culture yautja** : les textes ajoutés sont des noms de lieux humains et des lectures de terrain du chasseur ;
  aucun geste, rite ni objet yautja. La fiche de relecture n'a donc pas été remplie. Un « trophée ancien » sur un
  îlot demanderait une scène, un individu et une coutume nommée : non fait.
- **Performance** : non mesurée. Le lot ajoute 17 lieux au monde, dont 10 dessinés (ceux des ports).
- **Document du lot AC** : sa section 8 décrit encore les ports et les îlots comme non faits ; non modifié.
- Vérification de types non lancée.

## Captures dans le navigateur

Recette : `node scripts/qa-isles-lot-ag-20261219.mjs` (Chromium sans écran, rendu logiciel). Six captures retenues dans
`production/qa/evidence/isles-lot-ag-20261219/` : caboteur, barge et feu d’entrée du Vieux Port ; chalutier, baraque du
mareyeur et balise de Northwick. `verification.json` ne relève aucune erreur de page.

Ce que les captures montrent : les lieux en mer sont construits là où ils sont écrits, le bassin reste de l’eau, et le
Vieux Port est au niveau de la mer. Ce qu’elles montrent aussi : les coques du caboteur et du chalutier sont des volumes
simples couleur sable, lus comme un banc plutôt que comme un bateau, et le ponton de la barge a la même teinte. L’habillage
des bateaux reste à faire. Monter au mât, l’alarme de la vedette et les primes n’ont pas été joués.
