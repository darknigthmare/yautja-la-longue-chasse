# Exiled Predator — nouvelle base corporelle, 7 décembre 2026

## Résultat

Une demande explicite de reprise a produit **une base adulte Exiled Predator complète** avec l’outil intégré `image_gen.imagegen`. Une seule génération a été demandée ; elle n’a pas été refusée. Aucun autre moteur ni nouvelle tentative n’a été utilisé.

Le [master natif](exiled-body-base-native-20261207b.png) est un PNG RGBA de **1 024 × 1 536 pixels**, conservé sans retouche. Une copie identique est disponible dans `generated/series03-bronze-engraved-body-base-20261207b.png`. Son SHA-256 est `577bb5d5640d4564a9a1adfdc73650bfe921658395cb1ddccb42c2b2665dbf57` et sa taille est de 2 071 731 octets.

La demande exacte est conservée dans [prompt.txt](prompt.txt), les entrées dans [sources.json](sources.json) et `sources/`, et le reçu dans [generation-result.json](generation-result.json). La branche de travail relevée était `feat/user-variants-second-reprise-20261207`, au commit de départ `4b14dcd0658d5edd87ebfdcc7c903cf4feeee7c9`.

## Références et refus historique

Trois images ont été inspectées avant génération : la référence utilisateur originale `4156ba5630cbb37075c28df2b51f7034.webp`, l’étude entièrement équipée produite lors de la reprise précédente et le rendu officiel IllFonic d’Exiled. Elles sont copiées intactes dans `sources/`, avec leurs empreintes et rôles respectifs.

Le [reçu historique](historical-refusal.json) indique uniquement `moderation_blocked`, au stade `output`, catégorie `other`. **Il ne donne aucune cause plus précise.** La nouvelle demande nomme clairement le personnage fictif, son usage de jeu et sa couverture opaque du bassin ; elle n’emploie ni substitution de sujet ni changement de moteur.

## Inspection de la base

La silhouette montre un Yautja adulte frontal, musclé, aux bras légèrement écartés. Les deux mains, les doigts, les jambes et les pieds à griffes sont visibles. Un short brun opaque couvre le bassin et le haut des cuisses et restera une tenue permanente. Aucune armure, arme, botte, biomask ou masse de dreadlocks n’a été observée sur cette base.

Le visage sous le masque n’est attesté par aucune des trois références. Les mandibules, la peau du torse, les surfaces sous équipement et les proportions de travail du corps entier sont des **reconstructions générées**. Le motif losangé est intégré au corps ; une revue artistique doit confirmer qu’il se lit comme une texture d’écailles plutôt que comme un filet fixé à la peau. Aucun filet indépendant n’est créé.

L’[inspection alpha](alpha-inspection.json) relève 1 073 501 pixels d’alpha nul. Le maximum natif est 254 et non 255. Au seuil 16, les 469 937 pixels visibles forment **une seule composante connexe**, bornée par `[131, 12, 891, 1524]`. La faible frange native comprend notamment un pixel de bord inférieur d’alpha 1 ; elle disparaît au seuil technique déjà utilisé par le projet. Le master n’a pas été nettoyé ni réencodé : seule la future extraction appliquera la normalisation existante, alpha inférieur à 16 mis à zéro et alpha supérieur à 240 rendu opaque.

## Proposition initiale de quinze segments, avant compilation

Le [relevé géométrique initial](rig-proposal.json) contient les quinze rectangles de source, leurs masques nécessaires, les points d’attache dans l’image et les points proposés dans le rig. Cette première analyse a utilisé en mémoire les fonctions existantes `clean`, `body_masks` et `bind_points` ; **aucun segment public ni compilé n’avait encore été produit à ce stade**. Le résultat exporté ultérieur est décrit à la fin de ce document et dans `export-inspection.json`.

| Paramètre | Proposition |
| --- | --- |
| Corps visible, format x/y/largeur/hauteur | `[131, 12, 760, 1512]` |
| Hauteur du rig | 342 |
| Facteur d’échelle uniforme | 0,2261904761904762 |
| Frontière latérale des mains | `bodyHandSideBoundary: 0.19` |
| Cou et visage | Contour de tête explicite autour du crâne, des mandibules et du cou ; côtés du trapèze conservés sur le torse |
| Coudes, coordonnées source | `(260.2, 563.88)` et `(761.8, 563.88)` |
| Genoux, coordonnées source | `(359, 1070.4)` et `(663, 1070.4)` |
| Chevilles, coordonnées source | `(328.6, 1418.16)` et `(693.4, 1418.16)` |

Les quinze masques proposés reconstruisent en mémoire la base après normalisation alpha avec une erreur RGBA maximale de **0**. Cette mesure atteste la couverture des pixels ; elle ne valide ni le placement anatomique ni l’apparence en mouvement. Les raccords des coudes et genoux, la frontière du cou et les zones intérieures des cuisses retenues avec le bassin doivent être inspectés dans les poses du jeu. Les rectangles seuls ne remplacent pas les masques de segmentation.

## Raccordement initial préparé pour une compilation séparée

Le layout `layouts/series03-bronze-engraved.json` utilise la nouvelle base par `bodyFile`. Son `equipmentCollectionId` est `series03-bronze-engraved-equipment` et `defaultEquipmentExcludedSlots` est vide. Il prévoit **15 segments corporels propres et 14 équipements existants réutilisés** ; les trois armes restent celles de cette collection. Les listes locales `gear` et `weapons` sont vides afin de ne pas dupliquer ces productions.

L’étude équipée précédente est conservée. L’alias technique `generated/series03-bronze-engraved-kit.png` est sa copie exacte ; les rectangles `full` et `body` du kit restent valides, mais `bodyFile` remplace réellement la source corporelle. L’alias n’est pas une nouvelle génération d’équipements.

À ce stade initial, la compilation, l’agrégation des catalogues et la vérification en jeu restaient à effectuer dans la suite d’intégration. Cette préparation n’avait modifié aucun compilateur ni catalogue. **Statut : `generated-unvalidated` ; fidélité 1:1 non certifiée.**

## Résultat final de l’export isolé — 7 décembre 2026

Après livraison du pipeline de liaison et de géométrie source, la commande `python scripts/build-user-variants-series03.py --only series03-bronze-engraved --no-aggregate` a réussi. Le [contrôle de l’export](export-inspection.json) relève **15 segments corporels propres, 29 pièces par défaut au total et aucune nouvelle pièce d’équipement ni nouvelle arme dupliquée**. Les quatorze équipements et les trois armes restent ceux de `series03-bronze-engraved-equipment`. L’interface retrouve les armes par les propriétaires des équipements sélectionnés ; la liste `variant.weaponEntryIds` demeure vide parce que ce compilé ne possède aucune arme propre.

Les quinze images corporelles publiques recomposent la base extraite de 760 × 1 512 pixels avec une erreur RGBA maximale de **0**, vérifiée à partir de leurs fichiers réellement exportés et de leurs placements. Leur échelle est uniforme. Les empreintes des fichiers, les rectangles de segments, les pivots actuels et les données de liaison sont consignés dans `export-inspection.json` ; le relevé `rig-proposal.json` reste le diagnostic historique précédant cette compilation.

Le layout enregistre désormais les `sourceBindPoints` dans la bbox réelle `[131, 12, 760, 1512]`. Le pivot de tête retenu est `(511, 303)` dans le master ; les pivots de coudes, genoux et chevilles du tableau initial sont conservés. Le raccord de tête utilise un rayon de `0.025` fois la largeur corporelle source. Ces points servent simultanément aux raccords opaques et aux attaches du runtime.

Le réglage `linkedEquipmentAnchors` lie la pièce `series03-bronze-engraved-equipment-backpack` à `armFrontUpper`. Il conserve sa rotation de torse et translate son ancre vers la vraie épaule avant. Le runtime et la composition de `full.png` utilisent ce même contrat. La collection et ses PNG d’origine restent intacts ; aucun second canon n’est créé.

`full.png` a été inspecté après export : tête, mains, jambes et pieds complets, corps et quatorze accessoires présents. La preview mesure 1 024 × 1 536 pixels et aucun pixel non transparent ne touche son bord. Elle contient le canon porté de la collection ; les autres armes apparaissent à leur activation dans le jeu. Le casque et les dreadlocks conservent leurs proportions natives de la collection antérieure et leur taille relative reste un calage de travail.

Ce contrôle final valide l’extraction et le montage au repos. Il ne valide pas toutes les poses, la fidélité du visage sous le masque, l’interprétation du motif cutané ou les déplacements du tissu au bassin. La revue globale en navigateur et les tests d’intégration sont consignés par la suite d’intégration. L’agrégation des catalogues reste une opération séparée. **Statut maintenu : `generated-unvalidated` ; fidélité 1:1 non certifiée.**

## Correction ciblée du plastron — 7 décembre 2026

La revue indépendante de la collection antérieure a relevé deux fines bandes de filet sur une surface beige pleine autour de la languette gravée inférieure du plastron. Le contour existant de `chest` dans `layouts/series03-bronze-engraved-equipment.json` a été resserré uniquement à cet endroit. Les notes de la collection, ses identifiants, les placements, les échelles et les autres contours n’ont pas été modifiés.

La recompilation isolée `python scripts/build-user-variants-series03-accessories.py --only series03-bronze-engraved-equipment` a supprimé **1 319 pixels visibles** par alpha. Le master natif est intact et les valeurs RGBA de tous les pixels survivants sont identiques. Le canevas du plastron reste **274 × 264**, avec la même bbox. Son SHA-256 passe de `19347f17b626241c1761e8c5617dba1c0580ea933418455e95719583de91eddd` à `6a8f76891531206e5fd02a230752c8473b039cfed515782312842dc2b3f49d63`.

Les objets compilés `collection`, `parts`, `weapons` et `weaponAssets` sont strictement identiques avant/après. Les **17 autres PNG de pièces, étude équipée et armes de cette collection** conservent leurs empreintes exactes. Seuls le PNG du plastron et les preuves dérivées qui en dépendent changent ; les catalogues partagés n’ont pas été modifiés par ce passage.

Le reçu [chest-alpha-correction.json](chest-alpha-correction.json) conserve les deux polygones, les empreintes, la comparaison des records et les contrôles d’invariance. [chest-alpha-correction-review.png](chest-alpha-correction-review.png) montre le plastron et le détail inférieur avant/après. Le personnage lié sera recompilé par le responsable de l’intégration pour reprendre cette correction dans sa preuve d’assemblage ; aucun export corporel n’a été relancé par cette opération.
