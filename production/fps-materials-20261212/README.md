# FPS fixe et mobile · Mains, matières et perspective

[Lire la bible, section 22](../../docs/MODE_FPS_YAUTJA.md#22-prises-matières-et-profondeur-du-passage) · [Comparer le Burner en 4:3](qa/classic-1.png) · [Voir la prise du disque et de l’épée](qa/feral-2.png) · [Voir Ahab, Wolf, Scarface et Feral](qa/avp-3.png)

## Le Burner en mission

La main de soutien est visible sous le fût et les deux avant-bras se prolongent hors champ. Les arêtes frottées se détachent d’un métal sombre. Le passage garde le fond de la mission et sa palette. Le grain au sol est projeté dans le repère du niveau.

![Burner de Broken Tusk en vue mobile dans AME-P-M01](hosts/native-broken-tusk-mobile-burner.png)

## Captures des deux modes

Les captures proviennent de Chromium et des composants de jeu. La chasse utilise la carte AME-P-M01. Les Îles gardent leur scène 3D. Les deux profils équipés sont préparés avant le lancement dans une partie de test isolée, avec un historique déclaré, puis normalisés par le jeu. Le troisième profil commence sans cet historique. Ces essais vérifient les commandes et les ressources dans la scène. Ils ne mesurent pas la durée nécessaire pour débloquer les profils en campagne.

| Geste | Chasse mobile | Chasse à l’affût | Îles mobiles | Îles à l’affût |
| --- | --- | --- | --- | --- |
| Burner de Dachande | [Voir](hosts/native-broken-tusk-mobile-burner.png) | [Voir](hosts/native-broken-tusk-fixed-burner.png) | [Voir](hosts/isles-broken-tusk-mobile-burner.png) | [Voir](hosts/isles-broken-tusk-fixed-burner.png) |
| Fusil d’Engineer d’Ahab | [Voir](hosts/native-ahab-mobile-ahab.png) | [Voir](hosts/native-ahab-fixed-ahab.png) | [Voir](hosts/isles-ahab-mobile-ahab.png) | [Voir](hosts/isles-ahab-fixed-ahab.png) |
| Commande au poignet | [Voir](hosts/native-fresh-mobile-computer.png) | [Voir](hosts/native-fresh-fixed-computer.png) | [Voir](hosts/isles-fresh-mobile-computer.png) | [Voir](hosts/isles-fresh-fixed-computer.png) |
| Combistick | [Voir](hosts/native-ahab-mobile-combi.png) | — | [Voir](hosts/isles-ahab-mobile-combi.png) | — |
| Lames du gantelet | [Canevas pendant le geste](hosts/native-broken-tusk-mobile-wristblades-canvas.png) | — | [Voir](hosts/isles-broken-tusk-mobile-wristblades.png) | — |

Les [27 contrôles de jeu](hosts/report.json) couvrent les changements de vue, la dépense de la ressource de chaque modèle, le refus du soin à pleine santé et le rendu visible des objets. Le Burner passe de 24 à 23 munitions dans les deux scènes. La chasse vérifie aussi le retour des lames à leur état replié à la fin du geste. L’ancienne [recette du soin complet](../fps-reference-20261212/README.md) documente séparément le traitement après blessure sur la révision précédente.

## Comparer chaque famille

Les planches reprennent les images du moteur sur fond neutre avec des entrées identiques à gauche et à droite. La gauche correspond à la révision `0332dcdf`. Ces comparaisons isolent les mains et l’équipement du décor de mission.

| Sujet | Classic | AvP | Feral |
| --- | --- | --- | --- |
| Burner, commande du canon, lames de poignet et médicomp | [Planche 1](qa/classic-1.png) | [Planche 1](qa/avp-1.png) | [Planche 1](qa/feral-1.png) |
| Combistick, Smart Disc, épée et lance-filet de base | [Planche 2](qa/classic-2.png) | [Planche 2](qa/avp-2.png) | [Planche 2](qa/feral-2.png) |
| Ahab, Wolf, lance-filet PHG, Scarface et lance-projectiles Feral | [Planche 3](qa/classic-3.png) | [Planche 3](qa/avp-3.png) | [Planche 3](qa/feral-3.png) |

Le [rapport de comparaison](qa/report.json) recense 117 images avant et 117 après. Chaque combinaison de pose et de famille a été dessinée en 640 × 480, 1280 × 720 et 390 × 844. Les planches montrent la version 640 × 480. Les autres formats figurent dans les relevés. Le compteur ci-dessous mesure les pixels qui diffèrent entre deux rendus de la même scène, avec et sans le premier plan complet. Il comprend les deux bras.

| Burner Classic | Avant | Après |
| --- | ---: | ---: |
| 640 × 480 | 60 585 | 38 956 |
| 1280 × 720 | 136 032 | 87 306 |
| 390 × 844 | 94 483 | 94 670 |

La surface visible baisse d’environ 36 % en paysage. En portrait, conserver les paumes dans le cadre impose une échelle différente. Une extrémité de l’objet peut sortir du champ. Lors d’une visée très latérale sur écran étroit, le changement de bord de sortie du bras peut encore entraîner une rotation perceptible.

## Contenu livré

Le [registre actif](../../app/game/data/fpsReferenceViewmodelsV1.json) associe chaque pose à un modèle, un état et une famille. Les [30 illustrations originales](generated-assets.json) comprennent trois remplacements du Burner et 27 vues supplémentaires. Neuf illustrations existantes restent actives. Les anciennes sources du fusil sont conservées pour les comparaisons. La [matière du sol](terrain.json) se charge à la première entrée en FPS dans une chasse native. Les images générées sont intégrées telles quelles. Les chemins de génération locaux documentent leur provenance. Le jeu charge uniquement les fichiers du dépôt.

Les 235 modèles du catalogue ne possèdent pas tous une illustration complète à deux bras. Les autres conservent leurs visuels propres. Le rendu par couches utilise aussi les contacts mesurés sur 34 vues de hampes. Les poses détaillées interprètent les parties absentes des références. Leur conformité artistique à chaque œuvre reste à apprécier. Aucun relevé de fréquence d’affichage sur appareil physique n’a été effectué.

## Reproduire les contrôles

Les **523 tests ciblés** des 50 fichiers ont réussi. Le [bilan](checks.json) distingue les tests, la compilation des sources et les contrôles de rendu. La compilation vinext a été lancée sans les scripts de préparation des contenus additionnels dans une copie partielle du dépôt. Certains chemins d’interface historiques sont donc résolus à l’exécution. Le paquet final de distribution n’a pas été construit.

Les commandes ci-dessous s’exécutent à la racine avec les dépendances verrouillées du projet, le commit de référence accessible dans Git et Chromium installé. Sans option de sauvegarde, les deux scripts de navigateur écrivent dans des répertoires temporaires. Ils laissent les preuves archivées intactes.

```sh
node production/fps-materials-20261212/verify.mjs
bash production/fps-materials-20261212/regressions-command.txt
node scripts/qa-fps-materials-20261212.mjs
node scripts/qa-fps-materials-hosts-20261212.mjs
```
