# Modèles faits dans Blender (26 décembre 2026)

Demande : remplacer les modèles assemblés avec des cubes par de vraies formes, d'abord les personnes, puis les armes, les véhicules, le décor et les animaux.

## Personnes et armes

- **The Isles** : dix-neuf corps et six armes. Le métier choisit le corps, la tenue et l'arme (`app/game/data/humanBodiesV1.json`) ; genoux, coudes et deux mains sur l'arme (`islesHumanBodyV1.ts`).
- **SPEE** : les quatre proies de la réserve portent le corps de leur planche 2D (`public/game/sprites/v7/enemies/humanoid-badblood/`). Le squelette du jeu garde la main sur les gestes : course, repos, à terre, captive, à genoux (`app/game/spee/humanSkin.ts`).
- Trois niveaux de détail selon la distance ; chargement à la demande. Sans fichier (version hors ligne, réseau coupé), l'ancien corps reste.

## Décor et véhicules de The Isles

- Cent dix-neuf objets en cinq feuilles (`public/game/models/decor/`) : véhicules, rue, nature, intérieurs, grandes structures. Table : `app/game/data/decorKitV1.json`.
- Une feuille se charge la première fois qu'une zone en a besoin ; les volumes simples restent visibles jusque-là, et sans réseau.
- Trois niveaux de détail, refaits pièce par pièce : les roues restent rondes, les feuillages sont éclaircis mais agrandis, les treillis gardent leurs barres.
- La circulation roule avec ces véhicules ; le poids lourd garde son modèle précédent.
- Reflet du ciel et du sol calculé dans la matière (`islesDecorKitV1.ts`), sans carte d'environnement.

## Interprétations

- Véhicules, mobilier et structures : formes courantes à taille réelle, sans marque ni modèle nommé.
- Lanterne au sommet du lampadaire, tirants de la grue, paysage de l'affiche : inventés pour le jeu.
- Anatomies, tissus et peaux de base : paquets CC0 de MakeHuman, retravaillés. Équipement et armes : modelés pour le jeu.
- Sere Voss et Ilya Rhen sont des femmes, Marek Toll et Oren Kest des hommes, selon leur texte de rôle 2D.
- Armes des proies d'après les planches ; aucun modèle réel n'est nommé.

## Contrôles

- `tests/isles-human-body-v1.test.mjs`, `tests/isles-decor-kit-v1.test.mjs`, `tests/isles-render-resources-v270.test.mjs`, recette `qa-isles-decor-kit-v1.mjs` (`--volumes` pour l'état d'avant), recette `qa-isles-living-look-v1.mjs`, recette SPEE `reserve` (vues `220a` de près).
- Comparaisons : `production/qa/evidence/modeles-blender-20261226/`.
- Non mesuré : performance sur une vraie carte graphique.

## Reste

- Vitres opaques et peu réfléchissantes.
- Animaux, oiseaux, hydravion, porte-conteneurs, chasseur Bad Blood, feux et panneaux, portes et fenêtres : encore en volumes simples.

Sources et reconstruction : `art-source/modeles-blender/README.md`.
