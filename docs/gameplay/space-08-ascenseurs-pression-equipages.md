# SPACE-08 — Cabines d'ascenseur, atmosphère de coque et habitants des stations

**Yautja — La Longue Chasse. PR #269, suite de SPACE-07. Statut : code, interface et tests ajoutés sur la branche, non fusionné, non publié, tests non exécutés avec preuve de succès dans cette session.**

## Changements réellement développés

| Sous-système | Réalisation dans le moteur | Périmètre exact |
| --- | --- | --- |
| Cabines d'ascenseur à deux arrêts | Nouvelle primitive de terrain ship-cabin-lift, cycle bas → montée → arrêt haut → descente. Le plancher se déplace en Y dans le canvas ; un Yautja qui se tient dessus est transporté verticalement par la physique à pas fixe, y compris pendant les arrêts. | Nouveau comportement sur les trois coques originales escorte-coloniale, transport-synth et brouilleur-renegat. Les trois classes antérieures gardent leurs gravlifts V5 pour protéger leurs configurations de sauvegarde. |
| Réception d'étage | La position supérieure de la cabine correspond à celle d'une vraie passerelle WorldBlueprint à collision one-way. Le joueur peut avancer sur la passerelle ou entrer sur la plateforme au rez-de-chaussée. | Ce n'est pas encore une grande cabine de film avec commandes multi-destinations, portes, étage trois/quatre ou accompagnement des PNJ. |
| Pression multi-salles | shipPressureNetworkV8.ts simule la dépression d'une salle par les fuites déjà présentes et diffuse la perte à travers les passages ouverts, selon la distance et l'état des portes étanches. | Simulation à coefficients de jeu, non un solveur fluidique, sans propagation au-delà des instances chargées. |
| Réparations | Lorsqu'une dalle de pression colmate le conduit, l'historique de terrain existant conserve openedAt et la récupération d'air se fait progressivement, sans nouveau registre de temps. | Une réparation de conduite n'accorde aucune ressource, pièce, expérience ou droit de dockage. |
| Santé et HUD | HuntCanvas applique une faible usure respiratoire supplémentaire dans une pièce à pression critique. La paroi affiche pression %, état nominal / bas / critique ; un affichage de fuite réparée est lié au vrai terrain. | La biomask standard n'est pas présentée à tort comme une combinaison spatiale certifiée. Oxygène en bouteille, incendie, combinaisons spécialisées et audio de survie restent à construire. |
| PNJ des stations | 11 personnages ambiants originaux du jeu : gardiens Yautja, commerçants neutres, techniciens, drones et synthétiques. Chaque PNJ est attribué à une pièce réelle, possède une ronde interpolée et des dialogues de proximité ; cliquer un personnage éloigné demande une approche à pied. | Représentations CSS/2,5D simplifiées et conversations locales sans recrutement ni récompense. Les archives humaines abandonnées ne sont pas repeuplées avec des personnages historiques. |
| Ergonomie | Les comptoirs et terminaux nécessitent désormais une vraie approche : la portée a été réduite, évitant les interactions dès l'entrée. Le suivi des PNJ se met en pause pendant une conversation et ne provoque pas de téléportation de patrouille après reprise. | La position du joueur à l'intérieur d'une pièce reste temporaire ; salles, achats et opérations sont les seules données durables. |

## Respect du moteur et de la sauvegarde

La cabine n'a ni horloge murale ni nouvelle sauvegarde d'animation : sa position découle du temps de l'instance HuntCanvas. Le transport vérifie la position des pieds du Yautja, sa proximité de la plateforme et son impulsion verticale. Il ne transporte pas un personnage qui saute librement ou se trouve à distance.

La pression de l'air est reconstruite à partir du temps de l'instance, des fuites et des timestamps de portes/valves dans customTerrainV1.state.openedAt. Une cloison scellée ne transmet pas la dépressurisation aux compartiments suivants tant qu'elle n'a pas été ouverte. Après colmatage, la pression peut se rétablir par un coefficient de recyclage du jeu. Les anciens journaux V159 ne sont pas déplacés et les coques V5 plus anciennes ne sont pas changées par l'ajout de cabines sur les classes originales récentes.

Les PNJ locaux sont des agents d'ambiance pour l'exploration. Les règles de clan, la provenance des proies et l'honneur continuent de dépendre de la campagne et non de leurs dialogues. Aucun acteur des films Predator, Alien ou AVP n'est déclaré présent sans date, scène et lieu établis.

## Fichiers modifiés ou créés

- app/game/systems/shipElevatorCabinV8.ts — horaires et transport de la cabine.
- app/game/systems/huntCustomLevelV1.ts, huntCustomRuntimeV1.ts, app/game/HuntCanvas.tsx, huntTerrainPrimitivesDrawV1.ts — primitive à cabine, transfert physique Y, vues et dégâts de pression.
- app/game/systems/shipBoardingInteriorsV5.ts — cabines seulement sur les trois nouvelles coques pour préserver les classes antérieures.
- app/game/systems/shipPressureNetworkV8.ts, app/game/shipBoardingInteriorDrawV5.ts — état et affichage de pression de chaque pièce.
- app/game/systems/stationResidentsV8.ts, app/game/StationInteriorTraverseV7.tsx et sa feuille CSS — 11 PNJ, rondes, approche et dialogues de proximité.
- app/game/ShipBoardingV1.tsx — résumé de la cabine, des dangers et des champs de levage disponibles à bord.
- tests/ship-elevator-cabin-v8.test.mjs, tests/ship-pressure-network-v8.test.mjs, tests/station-residents-v8.test.mjs ; régressions V7 de portée et script npm test:space:v8.

## Recette exigée avant fusion

Sur un checkout réellement installé, exécuter npm run test:space:v8, npm run typecheck, npm run lint, npm run build, puis vérifier sur PC, petit écran et manette un aller-retour cabine, un saut depuis la cabine, une séparation de pression avec porte fermée, une ouverture de sas, la réparation de fuite et les conversations de station.

**État QA :** fichiers disponibles dans la PR mais tests et build pas attestés verts dans ce chantier ; les workflows GitHub peuvent rester en file et Vercel signale une limite de builds. Le contenu n'est pas déclaré terminé en production.

## Manquants encore prioritaires

1. Intérieurs des vaisseaux **des films** véritablement reconstruits plan par plan à partir des scènes : sections de ponts, dimensions, sas, modules, personnel, véhicules et props dans toutes les vues 2D et 2,5D, avec atlas de sprites 1:1 vérifiés.
2. Espèces à crânes inconnus : les corps animés actuels sont **des interprétations originales**. Produire des masters UHD réels multi-vues, corps segmentés, rig et attaques propres sans affirmer une anatomie canonique invisible dans les films.
3. Environnements des stations en 2,5D avancée : animation complète de marche Yautja et d'occupants, ports/hangars à plusieurs niveaux avec cabine et navettes, combats/enquêtes de territoire, IA de garde et sauvegarde des équipements physiques.
4. Vaisseaux abordables : captures/sabotages réels, séquences d'extraction sous compte à rebours, cinématiques extérieures et décisions selon discrétion ou assaut, fuite d'air selon sas et machines, équipage qui alerte des renforts.
5. Pression : segmentation d'oxygène/atmosphère complète, réservoirs et combinaisons réellement possédées, feu et fumée, exposition au vide, portes étanches d'équipage et conséquences persistantes de coque.
6. Économie spatiale : stocks, coûts de réparation de coque, transport de cargo et trophées, droits de clans et stations ; reçus transactionnels sans duplication et sans nouvelle monnaie concurrente.