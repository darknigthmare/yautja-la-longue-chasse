# Pirate Predator — reprise du 7 décembre 2026

## Résultat effectivement exporté

Le kit accepté lors de la nouvelle demande de reprise fournit **un personnage, 15 segments corporels, 11 équipements indépendants et 2 armes**. Le layout est `production/user-variants-series03/layouts/series03-phg-halfmask-jade-sash.json`. La compilation a été exécutée exclusivement pour ce personnage avec `--no-aggregate` : aucun catalogue ni compilateur n’a été modifié dans ce sous-travail.

L’export technique est documenté dans [export-inspection.json](export-inspection.json). La somme des quinze segments reproduit exactement la base corporelle normalisée, avec une erreur RGBA maximale de **0**. Cette preuve porte sur les pixels et leur placement au repos ; elle ne certifie pas l’apparence de toutes les poses. **Statut artistique : `generated-unvalidated` ; fidélité 1:1 non certifiée.** La revue globale en navigateur et les tests d’intégration sont consignés par la suite d’intégration, pas remplacés par ce contrôle local.

## Sources et conservation

Le [prompt](prompt.txt) et le [reçu de génération](generation-result.json) conservent la demande et le résultat. Le master natif `generated/series03-phg-halfmask-jade-sash-kit-20261207b.png` est un PNG RGBA de **1 774 × 887 pixels**, SHA-256 `988e26ed0f7a35ae02acd69323752bd72d5c96de0f9eea0716b9ba274fe0be49`. L’alias technique `generated/series03-phg-halfmask-jade-sash-kit.png` est une copie identique, requise par le format d’extraction existant.

L’inventaire rattache le sujet 7 à la référence utilisateur `c8fd96240f174c8db0053a95bfc324c1.webp`, crédit Pedro Varella, et identifie **Pirate Predator** par les sources primaires déjà relevées : [projet ArtStation de Pedro Varella](https://pedro-varella.artstation.com/projects/qQg8zy) et [site officiel IllFonic](https://predator.illfonic.com/). L’inventaire reste la source de ces identifications ; aucune nouvelle affirmation canonique n’est déduite des reconstructions générées.

Le master possède un alpha maximal de 255, mais seulement 1 018 pixels sont nativement à 255. Les valeurs 252 et 253 prédominent parmi les pixels presque opaques. L’extraction applique la normalisation technique existante : alpha inférieur à 16 mis à zéro, alpha supérieur à 240 rendu opaque. Les maxima de bord natifs sont 1 en haut, en bas et à gauche, 0 à droite ; aucun pixel visible au seuil 16 ne touche le cadre du master. Le master original n’est ni nettoyé ni réencodé.

## Corps et reconstruction

La vue équipée originale occupe `[18, 10, 472, 862]` et la base centrale `[541, 14, 439, 858]`, au format x/y/largeur/hauteur. Le crâne, les deux mains, les jambes et les pieds sont présents. Le corps est adapté au rig de hauteur 342 avec une échelle uniforme de `342/858`.

Le gilet croisé en cuir, le pantalon, sa ceinture intégrée et les sandales font partie du corps permanent. **Les fines mailles visibles sur les avant-bras et les cuisses restent intégrées à la base.** Aucun filet indépendant n’a été produit pour Pirate. Le visage découvert, la pose neutre et les surfaces cachées par les accessoires sont reconstruits ; leur correspondance avec un modèle officiel démasqué n’est pas attestée.

Les points d’attache sont mesurés dans la bbox alpha de la base réellement extraite. Ils servent aux attaches du runtime et aux raccords opaques de segmentation.

| Articulation | Coordonnées du master |
| --- | --- |
| Cou / tête | `(759, 174)` |
| Épaules | `(665, 208)` et `(854, 210)` |
| Coudes | `(614, 323)` et `(907, 323)` |
| Poignets | `(574, 439)` et `(954, 439)` |
| Hanches de travail | `(702, 430)` et `(815, 430)` |
| Genoux | `(667, 624)` et `(858, 624)` |
| Chevilles | `(640, 803)` et `(890, 803)` |

Le contour de tête explicite conserve le crâne et les mandibules en laissant les côtés du trapèze au torse. Le raccord de tête utilise un rayon de 2,5 % de la largeur source ; les autres rayons de travail sont conservés dans le layout. Les mouvements du bassin, des tissus permanents et des genoux restent à examiner dans les poses du jeu.

## Onze équipements natifs

| Pièce | Slot | Traitement |
| --- | --- | --- |
| Demi-masque | `mask` | Pixels visibles partitionnés du groupe masque/œillère |
| Œillère et lanière | `head-crown` | Pièce autonome, devant le masque |
| Dreadlocks | `dreads` | Silhouette native, derrière la tête |
| Foulard, collier turquoise et anneau | `neck-wrap` | Silhouette déjà distincte du harnais |
| Harnais de cuir et dents | `chest` | Silhouette native |
| Deux épaulières asymétriques | `shoulder-back`, `shoulder-front` | Deux silhouettes natives |
| Deux gantelets | `gauntlet-back`, `gauntlet-front` | Gantelet avant réfléchi horizontalement pour le bras |
| Ceinture, poche et bande horizontale de jade | `belt` | Deux composantes visibles de part et d’autre du tissu |
| Étoffe jade pendante | `loincloth` | Tissu et nœud visibles partitionnés du groupe ceinture |

Les quatre dérivés de partition sont dans `generated/` avec le suffixe `20261207b`. La recette [prepare-native-partitions.py](prepare-native-partitions.py) et le reçu [native-partitions.json](native-partitions.json) donnent les polygones, l’attribution des composantes, les rectangles et les empreintes. Les paires œillère/demi-masque et jade/ceinture reconstruisent chacune leur groupe source normalisé avec une erreur RGBA maximale de **0**, avant l’isolation standard des franges par l’exporteur. Aucune couleur, surface cachée ni bord manquant n’a été repeint ou inventé.

Le métal caché par l’œillère et la ceinture cachée par le drapé ne sont pas reconstruits. La fine bande de jade horizontale demeure avec la ceinture. La poche demeure avec cette même pièce. Le collier et son foulard restent un seul accessoire car leurs surfaces se recouvrent dans le master.

Les onze équipements conservent leur ratio natif par une échelle uniforme. Les dreadlocks, le foulard et le drapé détachés ont des proportions relatives différentes de leur représentation sur l’étude équipée. Le montage en conserve les pixels et le ratio ; il utilise un placement de travail. Le demi-masque est placé sous les yeux du visage reconstruit ; certaines surfaces de bouche et de mandibules restent visibles au-dessus de son bord. Cette adaptation ne vaut pas validation canonique.

### Correction du calage du visage après revue — 7 décembre 2026

La revue indépendante a constaté que le premier montage plaçait l’œillère au-dessus de l’œil reconstruit et que le demi-masque cachait l’œil libre. Le correctif déplace uniquement ces deux équipements dans le layout. Les 26 fichiers de corps et d’équipements, ainsi que les deux PNG d’armes, conservent exactement leurs empreintes ; aucune génération, peinture ni modification de ratio n’est intervenue.

Dans la base corporelle de 439 × 858, les centres observés sont `(197, 92)` pour l’œil libre et `(244, 92)` pour l’œil couvert. Le centre opaque de l’œillère native, `(113, 68)`, est désormais projeté sur `(244, 92)` avec une erreur inférieure à `0.0001` pixel de corps. Son placement commence à `(164.9, 44.4)` et son échelle uniforme reste `0.7`. Le demi-masque commence maintenant à `(165, 87)`, également à échelle `0.7`.

Le contrôle des fichiers exportés mesure un alpha nul pour les deux équipements au centre de l’œil libre et un alpha de 255 pour l’œillère au centre de l’œil couvert. La preview finale montre l’œil libre jaune et l’œillère à la hauteur de l’autre œil. Les mesures détaillées et les empreintes sont dans la section `faceRegistration` de [l’inspection finale](export-inspection.json). Ce contrôle géométrique ne change pas le statut artistique du personnage.

## Deux armes confirmées

| Arme | Famille existante | Calage natif |
| --- | --- | --- |
| Lame de poignet complète et son collier | `wristblades` | Source 77 × 252, pivot `(51, 28)`, rotation `−97,3°`, longueur de rig 88 |
| Canon plasma complet et son support | `plasma-caster` | Source 179 × 231, pivot du support `(52, 206)`, bouche `(29, 96)`, `flipX: true`, rotation `−12°`, longueur de rig 62, épaule `armFrontUpper` |

La bouche du canon correspond au centre observé de son ouverture frontale. Le profil natif pointe à gauche ; la réflexion et la rotation sont déclarées dans les métadonnées et appliquées par le runtime. Les deux armes utilisent les familles existantes et ne sont comptées qu’une fois.

Le canon reste une arme active avec son support natif. Aucune pièce cosmétique de canon n’est ajoutée au dos ou au torse. Par conséquent, `full.png` montre le corps et ses onze équipements ; l’arme apparaît lorsqu’elle est équipée dans le jeu. `equipped-source.png` conserve l’étude équipée originale pour comparaison.
