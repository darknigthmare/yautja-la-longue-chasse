# V251 — Suite des corrections free roam, personnages et atelier

État du travail au **8 décembre 2026**. Ce lot poursuit V246/V249/V250 sur la branche `fix/freeroam-modular-presence-20261208`, à partir du commit local `0b4c1fe4f3cfc2c00cd51cc4f9173a81a2c3e275`. Sa base d’intégration demeure `codex/bible-consolidation-20261203` ; il ne constitue ni une fusion sur `main`, ni un déploiement du jeu.

## Changements visibles

| Observation | Correction V251 | Limite restante |
|---|---|---|
| Les compagnons d’une sortie déjà sauvegardée restent attachés au joueur. | La reprise inscrit une transition vers le suivi autonome dans la prochaine commande de simulation. Le compagnon repart de sa position réelle. | Les archives historiques restent reproductibles ; une reprise dans un intérieur attend le retour à la surface. |
| Certains habitants et le jeune joueur restent figés. | Horloges de scène raccordées aux portraits ; véritable marche native V74 du jeune Classic dans les régions, avec orientation et phase liées au déplacement. | Une respiration de portrait ne remplace pas un cycle dessiné de marche ou de combat. |
| Le pilote reste mal placé sur plusieurs transports. | Repères propres au Clan Hoverbike, au Grav-Sled, au Trophy Carrier et à Ice Fang ; postures debout sur les deux plateformes concernées. | Les autres véhicules conservent leurs repères ou leur repli existants. Les sources ne fournissent pas toutes les vues directionnelles. |
| Un membre emprunté à un autre corps ne rejoint pas correctement l’articulation suivante. | Les bras, avant-bras, cuisses et jambes sont ajustés sur leurs deux articulations ; les pièces d’armure liées suivent le même ajustement. | Les contours, couleurs et perspectives de dessins différents ne sont pas automatiquement redessinés. Tête, tronc, mains et pieds conservent leur registration existante. |
| La personnalisation diffère entre atelier, chasse et free roam. | Les trois rendus partagent la composition des pièces modulaires : pigments, matières et cinq motifs de peau existants. | Ce sont les motifs disponibles dans le jeu, sans certification qu’ils reproduisent chaque référence officielle. |
| Des armes et masques produits restent indiqués comme manquants dans le catalogue. | Raccords par identifiants source exacts aux modèles réellement utilisables ; cinq éditions natives de masque rendues accessibles. | Une simple image de fourreau, d’effet ou de pièce détachée ne devient pas un module complet sans les données nécessaires. |

## Assemblage de membres entre corps

Le raccord précédent attachait un membre au premier pivot du squelette. Si le membre provenait d’un dessin dont l’os était plus long ou plus court, son extrémité pouvait ne plus rejoindre le coude, le poignet, le genou ou la cheville du corps receveur.

`userHunterPartFitV251.ts` calcule maintenant une transformation à partir des deux pivots. Elle conserve le rapport largeur/longueur propre au segment source et utilise les coordonnées locales de l’os receveur : sa rotation, son échelle et sa réflexion restent prises en compte. Les équipements portés par le même segment suivent ce calcul. Les kits utilisés avec leurs propres pièces conservent leurs matrices précédentes.

Le contrôle couvre **2 240 configurations dynamiques** de membres étrangers, cinq corps, sept poses, deux orientations et huit segments. Il vérifie les deux pivots, la réflexion, les équipements associés et les replis dégénérés. Les **49 kits complets** conservent leurs transformations antérieures. La recette navigateur applique le rendu réel de l’atelier et du Canvas à six assemblages : les écarts distaux précédents de 2,8 à 9,8 unités du rig passent à l’erreur d’arrondi numérique.

Cette preuve géométrique ne certifie pas une fusion artistique parfaite. Elle ne modifie ni les pixels des peaux ni les vues manquantes. La tête et le tronc n’ont pas de recalage multi-pivots dans ce lot ; la largeur d’une épaule, les coutures et les changements de perspective restent à revoir sur les dessins concernés.

- [Comparaison visuelle des assemblages](../production/freeroam-modular-presence-20261208/continuation-v251/part-fit/comparison.png).
- [Mesures DOM et Canvas](../production/freeroam-modular-presence-20261208/continuation-v251/part-fit/browser-report.json).

## Couleurs, matières et motifs communs aux trois rendus

Le chemin de dessin de la chasse utilisait encore les découpes originales alors que l’atelier et le free roam prenaient déjà en compte une partie des pigments. `userHunterPartCanvasV251.ts` fournit maintenant la même surface composée aux trois chemins. Les cinq motifs existants — taches, rayures, marbrures, écailles et bandes — peuvent être appliqués aux quinze segments anatomiques des corps modulaires, avec leurs deux couleurs. Les règles de déverrouillage existantes restent appliquées.

Les matières sont préparées avant la composition de l’aperçu. Lorsqu’une matière et des couleurs de zones sont sélectionnées ensemble, la matière est d’abord composée, puis ses pixels sont teintés. Un kit laissé sans personnalisation garde son rendu source. Effacer la peinture rétablit ces pixels.

L’aperçu affiche une seule surface composée, afin de ne pas additionner deux fois l’alpha aux bords des découpes. La pose déplace ensuite cette surface avec le squelette. Un snapshot des seuls paramètres de peinture déclenche les recalculs ; la création d’un nouvel objet d’apparence pendant l’animation du Homeworld ne recharge plus les images. Les identités de masque restent dans ce snapshot, car elles peuvent conditionner l’accès à une matière.

La recette Chromium exécute la véritable fonction de dessin du joueur de `HuntCanvas`, le renderer de free roam et `HunterRigPreview`. Elle vérifie **15 combinaisons** de corps et de motifs, les couleurs, la restauration du dessin initial, les pixels d’alpha, ainsi qu’une matière dont le chargement est volontairement retardé. Les pixels des trois surfaces correspondent. Un contrôle de **24 images animées** impose des matrices mobiles, aucune nouvelle allocation `Image` et des pixels de source inchangés.

Ce contrôle porte sur les chemins de rendu isolés. Il ne mesure pas les performances d’une partie complète ni le débit d’images de tous les lieux.

- [Comparaison atelier, chasse et free roam](../production/freeroam-modular-presence-20261208/continuation-v251/part-paint/three-renderers.png).
- [Rapport des pixels et du cycle de peinture](../production/freeroam-modular-presence-20261208/continuation-v251/part-paint/browser-report.json).

## Reprise des compagnons, jeunesse et habitants

La transition d’une ancienne sortie V231 est une commande enregistrée. Elle ne réécrit pas le départ, les anciennes commandes, l’identité du règlement ou les récompenses déjà calculées. Les replays anciens sans cette commande gardent leurs résultats historiques. Le bit de transition est séparé des décisions narratives et des autres actions.

Le rendu d’un ancien chien peut retrouver son image à partir d’un identifiant individuel exact et unique dans la campagne. Il refuse les correspondances ambiguës. Les quatre images de Tracker 2010 déjà présentes dans le lot V246 disposent désormais d’une véritable entrée au chenil, soumise au paiement, à l’identité unique et aux règles d’adoption existantes. Aucun animal n’est accordé à l’ouverture du panneau.

Le jeune Classic régional utilise ses images de marche natives en huit directions. Les hôtes, résidents de monuments, passeurs, acteurs d’origine, partenaires de triade, chefs et sentinelles reçoivent l’horloge de leur scène. Pause et réduction des animations sont respectées. Les autres créatures qui n’ont qu’une illustration gardent ce statut ; aucun cycle absent n’est annoncé comme produit.

- [Détail des reprises et animations, règles et tests](homeworld-companions-resume-v251.md).
- [Rapport navigateur des composants Homeworld](../production/freeroam-continuation-v251/homeworld-motion/browser-report.json).

## Conduite et monte

Les quatre nouveaux profils conservent l’image source et enregistrent ses dimensions, ses coordonnées et son empreinte. Les postures debout calculent la hauteur du bassin à partir de la stature et des jambes du personnage. Le solveur conserve la longueur des segments et adapte le bassin à la portée réelle des appuis. Les rebords de selle, étriers ou pupitres visibles passent devant le corps ; les mains sont ensuite dessinées au bon niveau.

La matrice de **1 608 configurations** couvre quatre transports, 67 apparences, deux orientations et trois vitesses. Les pieds atteignent leurs appuis à moins de 0,01 pixel. Les mains atteignent un point compatible avec leurs bras, relié au contrôle dessiné par une courte liaison ; l’écart vers ce contrôle reste mesuré et peut aller jusqu’à moins de 9 pixels à zoom 1. Cette limite n’est pas assimilée à un contact artistique parfait.

- [Détail des quatre postes, coordonnées et limites](freeroam-driver-stations-v251.md).
- [Seize compositions contrôlées](../production/freeroam-modular-presence-20261208/profiles-v251/canvas-contact-sheet.png).

## Catalogue et références restant à produire

Le raccord aux armes exige un identifiant officiel déclaré sur le modèle durable et sur une image principale correspondante. Le choix reste cosmétique : il ne déverrouille pas une arme, n’accorde aucun objet et ne change pas l’emport. Les brouillons, la confirmation et l’annulation de l’atelier restent actifs.

Les éditions natives Viper, Scavage, Spiked Tail, Stalker Kenner et Ghost sont maintenant proposées par leurs fiches. Appliquer une telle pièce depuis un corps modulaire annonce explicitement le passage au corps natif compatible ; aucun masque non recalé n’est simplement plaqué sur un crâne d’une autre géométrie.

Le relevé de couverture distingue les modules jouables, les études de teinte ou de matière, les images fixes et les références encore à illustrer ou à relier. La présence d’un fichier n’est pas une preuve d’intégration complète. Le détail du nouveau choix Emissary nº 2, les compteurs définitifs et les causes des manques locaux sont conservés dans le rapport spécialisé.

- [Arsenal, masques, couverture et audit des images existantes](customisation-arsenal-v251.md).
- [Inventaire CSV des 406 références](customisation-yautja-v249-coverage.csv).

## Validation et limites de livraison

Les preuves techniques du lot sont regroupées dans [le relevé de vérification V251](../production/freeroam-modular-presence-20261208/continuation-v251/verification.json). Il distingue la passe d’intégration finale, les recettes navigateur, ESLint ciblé et TypeScript ciblé. Les mêmes tests présents dans plusieurs recettes ne sont pas additionnés artificiellement.

La passe finale exécute **209 tests dans 22 fichiers : 209 réussites, zéro échec, zéro annulation et zéro test ignoré**, en 142,9 secondes. Elle couvre ensemble les reprises, replays et checkpoints, l’adoption, les contacts de conduite, les choix et sauvegardes de personnalisation, les greffes, la peinture des trois rendus, la visée/tir et le pipeline d’arsenal. Les 70 fichiers sources suivis dans le snapshot n’ont pas changé pendant cette exécution. Le [journal](../production/freeroam-modular-presence-20261208/continuation-v251/integration-tests.log), la [commande et les résultats](../production/freeroam-modular-presence-20261208/continuation-v251/integration-tests-result.json) et les [empreintes des sources](../production/freeroam-modular-presence-20261208/continuation-v251/integration-source-snapshot.json) permettent d’en préciser la portée.

Le parcours cumulé de toutes les galeries d’arsenal a subi un arrêt du navigateur. Les deux scénarios ciblés Emissary ont ensuite passé dans un nouveau processus, avec les vraies sélections, l’équipement, les visées et les sauvegardes. Ces résultats ne sont pas présentés comme une certification de la session cumulée ou de ses performances ; le rapport spécialisé conserve les deux constats.

Le contrôle TypeScript élargi a été interrompu par l’environnement contraint en mémoire. Une première passe stricte des quatre modules de base avait réussi ; sa relance après le dernier ajustement du cycle de peinture a également été interrompue par `SIGKILL`, sans diagnostic TypeScript avant l’arrêt. La version finale n’est donc pas annoncée comme validée par TypeScript, et aucun build global n’est revendiqué. Les captures portent sur des composants ou des chemins de rendu réels isolés, sans parcours complet de la campagne ni qualification des performances générales.

Les trois corps V250 issus des références fournies — Spiked Tail, Hornhead et Couronne osseuse — restent disponibles parmi les 49 kits. V251 ne remplace pas leurs illustrations. Les contours des greffes, les filets et faces cachées non séparés, les vues opposées et certains cycles restent à produire. Le corps Assassin/Upgrade conserve son proxy déclaré : aucune silhouette distincte validée n’a été créée pour lui.

La fidélité 1:1 demandée n’est donc pas annoncée comme terminée. Les progrès mesurés concernent l’intégration, les articulations, les contacts, l’animation disponible et la cohérence de rendu ; les lacunes artistiques et de catalogue restent explicitement recensées.
