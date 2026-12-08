# Deux compléments modulaires natifs — 8 décembre 2026

## Résultat et périmètre

Les fragments sont finalisés : **deux kits de deux modèles historiques, neuf pièces fixes**. Aucun maître nouveau n’a été généré. Les deux PNG de l’arsenal, leurs identités, leurs références et leurs calibrations existantes sont conservés sans changement.

| Kit / visualId | modelId historique | Pièces | Surfaces retenues |
| --- | --- | ---: | --- |
| `assassin-wrist-cannon-neca` | `assassin-wrist-cannon-neca` | 3 | Racine et carter inférieur ; bras oblique nervuré ; canon avec carter supérieur. |
| `warrior-flail-neca-r2` | `warrior-flail-neca` | 6 | Poignée ; quatre régions successives de liaison ; tête à pointes. |

Le fragment à ajouter au tableau `weapons` de la spec centrale est `weapon-specs.json`. `existing-catalogue.json` contient les deux entrées et les deux fiches d’assets reprises intégralement du catalogue observé. Les specs pointent vers le chemin d’intégration proposé `production/modular-weapons-20261207/continuation-20261208b/existing-catalogue.json`. Le constructeur utilise `catalogueSource` pour reconnaître cette réutilisation ; son `visualId` compilé est l’`id` de la spec et son `modelId` conserve l’identité d’inventaire.

Il ne faut pas compter ces deux compléments comme deux armes nouvellement créées. Ils ajoutent des pièces à deux armes déjà présentes et déjà jouables.

## Canon de poignet Assassin : trois surfaces fixes

Le maître `public/assets/produced-arsenal/assassin-wrist-cannon-neca.png` mesure 1 983 × 793 pixels. Les deux photographies officielles NECA et leurs empreintes sont documentées dans `production/produced-arsenal/lot11-generated-review.json` : `51579_Assassin_Armored_3_RESIZED.jpg` et `51579_Assassin_Armored_8.jpg`. La première montre le module déployé ; la seconde apporte un angle complémentaire de sa bouche. La [fiche fabricant](https://store.necaonline.com/products/predator-2018-deluxe-armored-assassin-predator-12-inch-action-figure) conserve l’identité de l’accessoire.

La découpe isole le bras nervuré entre ses deux raccords visibles. Le grand carter circulaire supérieur reste avec le canon ; le carter inférieur et sa racine restent ensemble. Les limites suivent les bords et les recouvrements observés. Les surfaces cachées derrière les carters ne sont pas reconstituées. Les centres des pièces sont des repères de placement, pas des axes mécaniques certifiés.

Le pivot global reste `(1555,683)`, la bouche `(248,272)` et la registration complète est inchangée, notamment l’ancrage `wrist-cannon`, `flipX: true` et la rotation de −360°. Le support ne devient pas un nouveau modèle d’arme autonome. Le brassard que le personnage possédait déjà reste nécessaire ; ce master n’en contient pas un remplacement.

Toutes les liaisons sont `fixed`. Le lot n’ajoute ni déploiement, ni mouvement de charnière, ni recul interne. Il prépare les surfaces visibles pour une évolution ultérieure qui devra documenter ses recouvrements.

## Fléau Warrior : six groupes de surfaces

Le maître `public/assets/produced-arsenal/warrior-flail-neca-r2.png` mesure 1 024 × 1 536 pixels. Sa provenance et sa revue historique sont conservées dans `production/produced-arsenal/lot08-generated-review.json`. La source est l’accessoire photographié de [NECA Ultimate Warrior](https://necaonline.com/2022/01/predator-2-7-scale-action-figure-ultimate-warrior-predator-30th-anniversary/), sans revendication d’apparition de cette arme dans le film.

Le maître montre une poignée verticale, plusieurs éléments rigides successifs réunis par des raccords argentés, puis une grande tête à pointes. Les coupes suivent ces zones de liaison : poignée sous y921, liaison proximale y691–921, région centrale inférieure y487–691, puis deux régions supérieures séparées par une coupe oblique au raccord visible. La dernière frontière sépare la grande tête et le premier élément situé à sa droite dans l’image.

Ces **quatre régions de liaison sont un choix de production**. Elles ne constituent ni un comptage canonique des maillons, ni une description du mécanisme interne de la figurine ou de l’arme fictive. Les six groupes restent fixes dans ce lot ; aucun mouvement de chaîne n’est ajouté. Le pivot global `(808,1210)`, l’échelle et l’orientation du rendu historique sont préservés.

La courbe du master n’est pas redressée. Les traces d’alpha très faible restent incluses. Elles peuvent agrandir les rectangles natifs de certaines pièces ; aucun seuil de nettoyage n’a été appliqué pour réduire artificiellement ces rectangles.

## Revue des découpes

Les deux maîtres ont été inspectés avant préparation. Les planches de pièces et les cartes d’attribution ont ensuite été relues :

- `review/assassin-wrist-cannon-neca-parts-review.png`
- `review/assassin-wrist-cannon-neca-ownership.png`
- `review/warrior-flail-neca-r2-parts-review.png`
- `review/warrior-flail-neca-r2-ownership.png`

Les planches réduisent seulement l’affichage de la preuve. À l’intérieur d’une même planche, le maître et chaque pièce utilisent la même échelle d’affichage et les mêmes coordonnées. Les cartes colorées montrent l’appartenance des pixels et ne sont pas des assets destinés au jeu. Les recadrages avec coordonnées sont aussi des aides de revue uniquement.

Le canon, ses deux carters et son support restent lisibles et séparés dans leurs frontières visibles. Le fléau conserve l’ordre et la forme de ses éléments, jusqu’aux raccords argentés. Aucun élément voisin ou accessoire supplémentaire n’a été extrait.

## Vérification indépendante et compilation isolée

La copie du constructeur `scripts/build-modular-weapons.mjs` utilisée dans le dossier isolé est identique à celle du checkout source. La construction de ces deux kits a réussi, puis sa commande `--check` a confirmé la fraîcheur exacte des sorties : **2 modèles, 2 kits, 9 pièces**. La source et les registres centraux du checkout d’origine n’ont pas été modifiés.

Le relevé `native-geometry-review.json`, produit séparément par `review_native.py`, confirme :

- les deux PNG maîtres sont identiques à leurs empreintes de catalogue avant et après l’extraction ;
- les deux objets d’entrée et les deux objets d’asset compilés sont exactement ceux du snapshot ;
- chaque pixel d’alpha positif appartient à une pièce unique ;
- les `sourceRect` des neuf pièces et leurs dimensions décodées concordent ;
- la recomposition native a une erreur maximale de **0 sur alpha et 0 sur tous les canaux RGB visibles** ;
- tous les joints sont fixes et les identités d’inventaire restent distinctes des identités de vue quand elles diffèrent.

Le relevé ne confond pas cette égalité visible avec l’identité de tous les octets RGBA décodés : **59 pixels pour Assassin et 846 431 pixels pour Warrior présentent des différences RGB sous alpha nul** dans la recomposition sur canevas vierge. Ces pixels sont invisibles. Les PNG maîtres demeurent inchangés ; aucune de leurs données n’a été effacée ou réencodée.

La préparation ne valide pas toute la navigation, le rendu DOM/Canvas du dépôt final, le chargement partiel en jeu, les sauvegardes ni une campagne. Ces vérifications appartiennent à l’intégration suivante. Les statuts artistiques restent `generated-unvalidated` et `not-certified-1-to-1`, sans validation humaine ni certification de dimensions physiques, de faces cachées ou de mécanique canonique.
