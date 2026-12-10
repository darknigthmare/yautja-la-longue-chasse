# Guerrier vert à la hache — extraction et export

Le master `generated/series03-green-axe-warrior-kit-20261207b.png` contient une étude équipée, une base corporelle frontale avec vêtement opaque et des objets détachés. Il mesure **1774 × 887**, avec transparence RGBA. Son SHA-256 est `726ce922f5e8693e64b878bfc64810ca56f884f5f62cd4b1db7631cc2b5d6449`. L’alias `generated/series03-green-axe-warrior-kit.png` est une copie exacte ; le master natif demeure intact.

La référence utilisateur est `source/2ec8242138bf8d37b2d2f1c0318b915b.webp`. L’identité canonique de ce personnage n’est pas établie. Le visage découvert, le bas des jambes, les pieds et une partie du manche de hache sont reconstruits ; la pose frontale est une adaptation de travail. Le prompt et le reçu natif sont conservés dans `prompt.txt` et `generation-result.json`.

## Masque vide et objets conservés

Le masque détaché du master contenait une mâchoire orange et des dents. La copie dérivée `generated/series03-green-axe-warrior-mask-empty-20261207b.png` conserve le crop natif `[1024,0,179,217]`, puis retire l’ouverture organique uniquement par alpha. **2 826 pixels visibles** sont retirés par un polygone explicite. Le polygone, les empreintes et le rectangle sont consignés dans `extraction-review.json`. Les couleurs RGB de chaque pixel survivant sont identiques à celles du master ; aucune peau n’est intégrée dans l’équipement et aucune surface n’est repeinte.

`mask-native-crop.png`, `mask-source-enlarged-review.png` et `mask-empty-enlarged-review.png` permettent de comparer l’objet brut et l’ouverture vide. Dans le montage réel, la mâchoire visible à travers cette ouverture appartient au segment biologique `head`. Le dernier placement vertical du masque est enregistré dans le layout ; `assembled-head-review.png` montre son raccord après export.

L’extraction conserve **14 équipements** : masque, dreadlocks, plastron, deux épaulières, deux gantelets, ceinture, tablier blindé, deux cuissards, deux ensembles genouillère/jambière et un support mécanique d’épaule. Le dispositif d’épaule reste un élément `backpack` ; aucune fonction de canon n’est affirmée. Les dreadlocks passent derrière la tête biologique pour garder les yeux et le visage visibles lorsque le masque est retiré.

La troisième jambière centrale vers `[1138,633]` est exclue comme doublon non confirmé. Pour les deux pièces de la jambe avant, le cuissard s’arrête avant `y628` et la jambière commence à `y628` ; aucun pixel source n’appartient aux deux rectangles. L’isolation des composants écarte aussi le gantelet voisin du crop du cuissard.

La **hache à disque rouge** est la seule arme ajoutée, dans la famille existante `heavy-melee`, sous l’identifiant `user-series03-green-axe-warrior-weapon-1`. Le point de prise `[0.44,0.68]`, la longueur de travail de 180 pixels de rig et la rotation de 90° sont des placements initiaux documentés, sans certification d’échelle canonique.

## Base et export réel — 7 décembre 2026

Le rectangle de l’étude équipée est `[35,8,439,865]` ; celui de la base est `[518,18,430,855]`. Le layout utilise quinze pivots source normalisés dans la bbox alpha de ce corps recadré, un contour de tête propre et un cap de cou de rayon `0.025` de la largeur. Les masques et caps ne repeignent aucun pixel.

La commande `python scripts/build-user-variants-series03.py --only series03-green-axe-warrior --no-aggregate` a produit le compilé et les PNG publics sans modifier les catalogues partagés. À ce point de passage, l’export contient **15 segments corporels + 14 équipements = 29 pièces par défaut**, ainsi que **1 modèle de hache**. La reconstruction corporelle RGBA est exacte, erreur maximale **0**. Le contrôle sur le `torso.png` effectivement exporté retrouve **zéro pixel de bouche** dans la région mesurée du corps.

Le `full.png` réel a été inspecté, avec son masque évidé recalé, sa silhouette complète et les échelles d’équipements. Les jambières sont deux pièces distinctes, le support reste derrière l’épaule, la tête est complète et les deux pieds restent dans le canevas. `export-review-base14.json` est le reçu de ce passage à quatorze équipements, avec les empreintes et les limites. `prepare-layout.py` reproduit cette extraction initiale ; il ne doit pas écraser les ajouts de filet ultérieurs du responsable d’intégration.

## Maille et limites conservées

La référence originale et l’étude équipée montrent de la maille sur **cinq zones** : abdomen/parties latérales du torse, les deux bras supérieurs et les deux cuisses. L’étude équipée confirme ces cinq zones ; la référence d’origine montre particulièrement l’abdomen, le bras côté droit de l’image et les deux cuisses. Le lot initial de quatorze équipements reste sans maille : les pixels de filet remplis de peau ne sont pas déclarés comme un accessoire. Un raccord séparé de ces cinq zones est confié au responsable d’intégration, après ce reçu. Aucune maille n’est attestée ici sur les mains, le visage, les pieds ou les mollets cachés par l’armure.

Le vêtement opaque permanent comporte des pans répartis entre bassin et cuisses par la segmentation ; leur comportement en mouvement reste à contrôler. Les bords et les surfaces sont issus d’une image générée. Le statut demeure **generated-unvalidated**, avec **fidélité 1:1 non certifiée**. Aucune animation nouvelle ni revue globale en jeu n’est revendiquée par ce travail d’extraction.

## Complément final de filet indépendant

Après le point de passage à 14 équipements, une planche native supplémentaire a livré cinq panneaux ajourés : torse, deux bras supérieurs et deux cuisses. Le layout et le personnage ont été recompilés : **15 segments corporels, 19 équipements amovibles et une hache**. Les 15 segments, les 14 équipements et la hache du point de passage sont inchangés ; seuls les cinq panneaux et l’aperçu assemblé sont ajoutés/actualisés. La transparence, les placements et la conservation des pixels sont consignés dans `../nets/registration-proof.json`. Les vêtements permanents et les autres limites de fidélité décrits plus haut restent applicables.
