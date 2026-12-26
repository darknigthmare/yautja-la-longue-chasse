# Modèles faits dans Blender (26 décembre 2026)

Demande : remplacer les modèles assemblés avec des cubes par de vraies formes, d'abord les personnes, puis les armes, les véhicules, le décor et les animaux.

## Personnes et armes

- **The Isles** : dix-neuf corps et six armes. Le métier choisit le corps, la tenue et l'arme (`app/game/data/humanBodiesV1.json`) ; genoux, coudes et deux mains sur l'arme (`islesHumanBodyV1.ts`).
- **SPEE** : les quatre proies de la réserve portent le corps de leur planche 2D (`public/game/sprites/v7/enemies/humanoid-badblood/`). Le squelette du jeu garde la main sur les gestes : course, repos, à terre, captive, à genoux (`app/game/spee/humanSkin.ts`).
- Trois niveaux de détail selon la distance ; chargement à la demande. Sans fichier (version hors ligne, réseau coupé), l'ancien corps reste.

## Interprétations

- Anatomies, tissus et peaux de base : paquets CC0 de MakeHuman, retravaillés. Équipement et armes : modelés pour le jeu.
- Sere Voss et Ilya Rhen sont des femmes, Marek Toll et Oren Kest des hommes, selon leur texte de rôle 2D.
- Armes des proies d'après les planches ; aucun modèle réel n'est nommé.

## Contrôles

- `tests/isles-human-body-v1.test.mjs`, recette `qa-isles-living-look-v1.mjs`, recette SPEE `reserve` (vues `220a` de près).
- Comparaisons : `production/qa/evidence/modeles-blender-20261226/`.
- Non mesuré : performance sur une vraie carte graphique.

Sources et reconstruction : `art-source/modeles-blender/README.md`.
