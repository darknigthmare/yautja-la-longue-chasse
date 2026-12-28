# Modèles faits dans Blender (26 décembre 2026)

Demande : remplacer les modèles assemblés avec des cubes par de vraies formes, d'abord les personnes, puis les armes, les véhicules, le décor et les animaux.

## Personnes et armes

- **The Isles** : dix-neuf corps et six armes. Le métier choisit le corps, la tenue et l'arme (`app/game/data/humanBodiesV1.json`) ; genoux, coudes et deux mains sur l'arme (`islesHumanBodyV1.ts`).
- **SPEE** : les quatre proies de la réserve portent le corps de leur planche 2D (`public/game/sprites/v7/enemies/humanoid-badblood/`). Le squelette du jeu garde la main sur les gestes : course, repos, à terre, captive, à genoux (`app/game/spee/humanSkin.ts`).
- Trois niveaux de détail selon la distance ; chargement à la demande. Sans fichier (version hors ligne, réseau coupé), l'ancien corps reste.

## Décor et véhicules de The Isles

- Cent cinquante-quatre objets en dix feuilles (`public/game/models/decor/`) : véhicules, rue, nature, intérieurs, grandes structures, aéronefs, rails et poids lourds, navires, bateaux, signaux. Table : `app/game/data/decorKitV1.json`.
- Une feuille se charge la première fois qu'une zone en a besoin ; les volumes simples restent visibles jusque-là, et sans réseau.
- Trois niveaux de détail, refaits pièce par pièce : les roues restent rondes, les vitres gardent leur contour, les feuillages sont éclaircis mais agrandis, les treillis gardent leurs barres.
- La circulation roule avec ces véhicules.
- Reflet du ciel et du sol calculé dans la matière (`islesDecorKitV1.ts`), sans carte d'environnement.

## Flotte de The Isles

- Air : hydravion de brousse, avion de ligne de 37 m, hélicoptère léger, hélicoptère militaire, hélicoptère ARGOS. Rotors et hélice s'élancent et ralentissent avec le mouvement ; le train de l'avion se rentre en vol.
- Rail : métro de quatre voitures, train de voyageurs (locomotive et trois voitures), fret (locomotive et neuf wagons). Chaque voiture suit la courbe de la voie (`islesTrainCarsV1`), au lieu d'une seule boîte de 60 à 160 m. La longueur totale reste celle des règles : on marche toujours sur un toit.
- Mer : porte-conteneurs de 180 m, vraquier, ferry, chalutier, caseyeur, voilier, vedette de promenade, patrouilleur, vedette rapide, hydroglisseur. Les huit types de bateaux du trafic étaient des boîtes.
- Route : semi-remorque, porteur bâché, pick-up de chasse, cabine de téléphérique.
- Feux et panneaux : le feu allumé est celui de la simulation ; panneaux « cédez », « priorité à droite » et limites 20, 30, 50.
- Données : `vehicles` (modèle, pièces mobiles, lentilles, tirant d'eau) et `trains` de `decorKitV1.json`.

## Animaux de The Isles

- 141 espèces portent un corps sculpté (139 fichiers) (`public/game/models/faune/`), à la place des boîtes ou d'un modèle emprunté et teinté. Table : `app/game/data/animalBodiesV1.json`.
- Le corps est calculé dans Blender : volumes d'anatomie fondus ensemble, puis plumes, nageoires, cornes, crinières et griffes posées une à une. Robe et relief (poil, écailles, plumes, rides) peints par espèce (`scripts/blender/faune/`).
- Taille réelle tirée des données du jeu ; trois niveaux de détail, plus tôt simplifiés pour une petite bête.
- Mouvement propre (`islesAnimalBodyV1.ts`) : pattes qui plient, encolure qui broute, ailes qui battent en vol, oiseau redressé sur ses pattes et ailes repliées au sol, queue qui nage de côté (poissons) ou de haut en bas (cétacés), anneaux de serpent, tentacules, cloche de méduse.
- Robes variées pour les chevaux, poneys, vaches et chèvres. Une légendaire garde sa teinte et ses cicatrices.
- Loup, cerf, ours, sanglier, lion, jaguar, buffle, crocodile, requin et leurs proches gardent leur modèle animé précédent.

## Villes, nature vue de dessus et vitres

- Façades (`islesFacadeV1.ts`) : quatre parements selon le bâtiment et sa hauteur (enduit, brique, bardage, mur-rideau), soubassement, corniche, coulures. Fenêtres avec encadrement, appui, croisée, rideaux ou store ; pièce visible en profondeur derrière la vitre, reflet du ciel. Les lampes de nuit restent à leur place.
- Portes (`islesDoorV1.ts`) : encadrement, auvent, marche, panneaux, imposte vitrée, poignée ; quatre couleurs.
- Vue de dessus : les arbres, buissons, fleurs, herbes et sols détaillés de la vue subjective remplacent les polyèdres et les aplats sur tout l'écran. Qualité basse : sans herbe.
- Vitres des véhicules (`islesDecorKitV1.ts`) : reflet de la rue et des nuages, habitacle sombre de face.
- Règles inchangées : collisions, couverts et lignes de vue ne lisent aucun de ces dessins.

## Yautja des Îles

- Sœur-de-Pierre et les chasseurs dissidents quittent leurs volumes simples : même sculpture que les chasseurs de SPEE (peau, plaques, prédlocks, mandibules), cuite d'avance par `scripts/make-isles-yautja-v1.mjs`. Trois niveaux de détail (120 000 à 140 000 triangles de près, 26 000 à 31 000 de loin), 3,4 à 3,8 Mo par corps.
- Sœur-de-Pierre suit la bible du projet (`ISLES_PROMPTS_IMAGE_20261122.md`) : très âgée, peau grise marbrée, longs prédlocks blancs à perles de pierre, robe de cérémonie sur armure ancienne, bâton sculpté, sans masque.
- Trois allures de dissidents, toujours la même pour un même chasseur. Elles recombinent l'équipement des chasseurs déjà relus dans SPEE : ce ne sont pas des personnages connus.
- Marche, garde, accroupi, coup et chute suivent la pose de la simulation. Caméra, coupe des toits et visions s'appliquent comme aux autres corps.
- Le joueur, ses renforts et ses compagnons de clan gardent leur chasseur peint et modulaire.

## Interprétations

- Animaux : anatomie générale de chaque espèce, sans photo comparée une par une.

- Véhicules, mobilier et structures : formes courantes à taille réelle, sans marque ni modèle nommé.
- Capteurs et nacelles armées de l'hélicoptère ARGOS, livrées et couleurs de la flotte : inventés pour le jeu.
- Lanterne au sommet du lampadaire, tirants de la grue, paysage de l'affiche : inventés pour le jeu.
- Anatomies, tissus et peaux de base : paquets CC0 de MakeHuman, retravaillés. Équipement et armes : modelés pour le jeu.
- Sere Voss et Ilya Rhen sont des femmes, Marek Toll et Oren Kest des hommes, selon leur texte de rôle 2D.
- Armes des proies d'après les planches ; aucun modèle réel n'est nommé.

## Contrôles

- `tests/isles-human-body-v1.test.mjs`, `tests/isles-decor-kit-v1.test.mjs`, `tests/isles-animal-body-v1.test.mjs`, `tests/isles-yautja-body-v1.test.mjs`, `tests/isles-render-resources-v270.test.mjs`, recette `qa-isles-decor-kit-v1.mjs` (`--volumes` pour l'état d'avant ; `--flotte` pour les trains, aéronefs, navires, feux et panneaux ; `--only ville,facades,pres,tours,dessus-ville` pour les façades), recette `qa-isles-living-look-v1.mjs` (`--faune` pour les corps d'animaux, `--yautja` pour les chasseurs), recette SPEE `reserve` (vues `220a` de près).
- Comparaisons : `production/qa/evidence/modeles-blender-20261226/`.
- Non mesuré : performance sur une vraie carte graphique.

## Reste

- Sur les virages en un seul point des voies (jusqu'à 151°), deux voitures voisines se recoupent.
- Épaves et façades des événements : encore en volumes simples.

Sources et reconstruction : `art-source/modeles-blender/README.md`.

## Allègement automatique de la vue de dessus (27/12)

Le nouveau rendu de la vue de dessus allongeait chaque image d'environ 15 % sur une machine sans carte graphique (sol ≈ 10 %, mobilier fin ≈ 5 %), et bien plus à deux clients : c'est la cause des échecs répétés de la recette V277.
Après douze images de suite au-dessus de 125 ms, le jeu passe à l'ancien sol, à la même luminosité, sans brins d’herbe, et au mobilier simplifié (`islesReliefV1.ts`). La qualité « haute » le refuse. Captures : `production/qa/evidence/isles-relief-20261227/`.

Les brins d’herbe ont été ajoutés à cet allègement après un échec de la recette PHG (scène de l’arbalète) sur une machine de CI lente. Mesure locale en rendu logiciel, quatre passages en alternance : `main` 0,28 s par image, cette branche 0,32 s ; elle était à 0,40 s avec l’herbe (trois passages).
