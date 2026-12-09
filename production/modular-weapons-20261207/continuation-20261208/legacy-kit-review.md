# Revue des masters historiques — 8 décembre 2026

## Résultat

Sept vues existantes de six modèles ont une proposition de découpe native dans `legacy-kit-specs.json` : **25 pièces, toutes fixes**. Les sept PNG ont été inspectés, puis les sept planches de pièces ont été revues sur fond opaque. Aucun master n’a été remplacé, redimensionné, repeint ou nettoyé. Cette préparation ne modifie ni le registre central ni les exports de production.

| Kit / visualId | modelId historique | Pièces | Limite de la découpe |
| --- | --- | ---: | --- |
| `feral-combistick-collapsed` | `feral-combistick` | 3 | Poignée et colliers, pointe supérieure, extrémité inférieure ; état replié uniquement. |
| `golden-angel-sword-r2` | `golden-angel-sword` | 3 | Poignée/pommeau, garde, lame entière ; aucune course fictive de la section étroite. |
| `feral-spear-gun-neca-r2` | `feral-spear-gun-neca` | 5 | Bloc central, deux branches fermées, groupe des trois canaux supérieurs, manche. |
| `jungle-plasmacaster-barrel` | `jungle-plasmacaster` | 2 | Carénage et canon ; le bras de support indépendant reste distinct. |
| `city-combistick-extended` | `city-combistick` | 5 | Poignée avec les deux décors cuivrés, deux ensembles de tiges cannelées, deux tiges et pointes terminales. |
| `city-combistick-collapsed` | `city-combistick` | 5 | Poignée centrale, deux logements, deux embouts ; état historique compact distinct. |
| `city-smart-disc-front` | `city-smart-disc` | 2 | Plaque complète et relief central, sans sections radiales artificielles. |

Les contours suivent les joints et changements de surface visibles dans chaque master. Les pivots de pièce servent au placement dans le graphe ; ils ne prouvent ni un axe mécanique ni une capacité canonique. Les joints `fixed` empêchent d’exposer comme surfaces valides les zones cachées sous les pièces.

## Identité et revue des images

Le lanceur Feral est effectivement très fin dans cette projection. La photographie officielle [NECA Prey — Ultimate Feral Predator](https://store.necaonline.com/cdn/shop/files/Prey-FeralPredator1.jpg?v=1722014153), consultée visuellement, montre le même accessoire complet dans le groupe supérieur gauche : trois canaux/tiges supérieurs, deux branches latérales fermées, bloc central et long manche segmenté. Sa finesse ne justifie donc pas de le déclarer incomplet. Cette image confirme la silhouette générale et l’état fermé ; elle ne permet pas de déduire une course d’ouverture continue, les faces cachées ou trois projectiles indépendants. La copie de contrôle et son empreinte sont conservées dans `qa/legacy-kit-review-20261208/Prey-FeralPredator1.jpg` et `official-feral-reference.json`.

Le combistick compact Feral est également identifiable sur cette planche. La moitié à lame déjà cataloguée reste une vue compagne ; aucune lance complète déployée n’a été fabriquée en assemblant des projections incompatibles.

La garde de l’épée Golden Angel a été isolée jusqu’à son joint oblique avec la lame ; un premier tracé laissant de petites portions de son rebord sur la lame a été corrigé avant validation. La lame étroite et la partie large restent une même pièce, car une différence de largeur ne démontre pas une rétraction. Le fourreau existant reste un compagnon du modèle historique.

Les deux états City Hunter conservent leurs sources et leur inscription au rig propres. Le compact et le déployé décrivent un même `modelId`, mais ne démontrent pas une transformation télescopique exacte entre ces deux images. Les courses, les surfaces recouvertes et une échelle physique absolue commune restent inconnues. Le disque conserve son relief central complet et toutes ses ouvertures visibles.

Les aperçus bruts de l’épée et du disque peuvent suggérer un halo de fond. La composition sur fond de contrôle montre que l’essentiel de ce signal vient de valeurs RGB sous alpha nul. Ces valeurs invisibles du PNG source n’ont pas été effacées ; les pixels d’alpha positif, y compris les franges très faibles, sont conservés sans seuil ni nettoyage.

## Contrat natif et métadonnées

Chaque candidat réutilise `public/assets/produced-arsenal/<visualId>.png`. `id` correspond au visualId ; `modelId` correspond à l’entrée historique. Le champ `catalogueSource` pointe vers `continuation-20261208/existing-catalogue.json`. Les références, le pivot global, la registration, le muzzle et la rotation de projectile lorsqu’ils existent sont repris exactement du snapshot. L’absence de muzzle sur le caster Jungle reste une absence, sans valeur inventée. Son `flipX` de registration est préservé.

Toutes les pièces restent à l’échelle **1 pixel source pour 1 pixel de pièce** et dans la même projection. Leur rectangle natif est calculé uniquement depuis les pixels possédés. Un pixel dont l’alpha est positif appartient à une seule pièce ; le `remainder` récupère tous les pixels non attribués, y compris les traces d’alpha 1. Les zones de sélection qui se recouvrent utilisent la priorité ordonnée du format existant, sans duplication de pixel.

Les planches de revue réduisent l’affichage pour inspection, à une échelle identique entre master et pièces d’un même kit. Cette réduction de preuve ne modifie pas les sources ou les coordonnées natives. Elle ne constitue pas une certification de proportions canoniques 1:1.

## Vérification ciblée

La vérification indépendante `qa/legacy-kit-review-20261208/inspect-legacy-kits.py` a produit `native-geometry-review.json` : **PASS, 7 kits, 6 modèles, 25 pièces**. Elle a contrôlé les empreintes des sept masters contre le snapshot, l’identité des métadonnées reprises, l’attribution de tous les pixels visibles et la recomposition native. Erreur maximale : **0 sur alpha et 0 sur chaque canal RGB visible**. Les sources sont identiques octet pour octet avant/après l’extraction temporaire.

Les planches `*-parts-review.png`, les vues colorées `*-ownership.png` et les agrandissements ciblés documentent la revue. Aucun test de cette préparation ne revendique une fidélité canonique certifiée ou la validité d’une articulation cachée. Le compilateur de production et les vérifications d’intégration appartiennent à l’étape suivante.

## Complément séparé : gantelet Feral NECA

`feral-gauntlet-spec.json` contient un objet candidat distinct, absent de l’array legacy : master de **1 076 × 1 462**, modèle `feral-gauntlet-neca`, trois surfaces fixes (`cuff-lining`, `inner-brace`, `outer-plate`). La projection trois-quarts est conservée. Les contours de sélection suivent les raccords observés entre doublure, renfort gauche dans l’image et plaque droite. Le côté anatomique et les surfaces masquées restent inconnus. L’identité de ce gantelet comme detonator n’est pas établie ; aucun alias ni pouvoir canonique n’a été ajouté.

La référence est l’accessoire photographié pour [NECA Prey — Ultimate Camo Reveal Feral Predator, édition 2024](https://store.necaonline.com/products/prey-ultimate-camo-reveal-feral-predator-scale-action-figure-2024-con-exclusive). L’original `51726_UNP_1.jpg` et le crop natif `feral-gauntlet-2024-native.png` sont documentés dans le manifeste `research/continuation-20261208-references/manifest.json`. La relecture de fidélité du nouveau master reste distincte de la vérification géométrique.

Le master contient **7 671 pixels d’alpha exactement 1**. Le rectangle d’alpha positif va de `(0,0)` à `(1040,1462)` ; pour alpha supérieur à 1, il va de `(70,48)` à `(1012,1418)`, bornes de droite et de bas exclusives. Ces résidus sont conservés sans nettoyage. Le placement global `(470,760)`, le rig `(200,200)`, la longueur de rig 76 et la rotation −26° sont explicitement des réglages de travail.

`inspect-feral-gauntlet.py` et `feral-gauntlet-native-geometry.json` prouvent l’attribution unique des **884 387 pixels visibles** aux trois pièces, la conservation de chaque canal visible et du PNG source : erreur alpha/RGB **0**, source inchangée. La planche `feral-gauntlet-neca-parts-review.png` a été revue après ajustement des polygones pour conserver les liserés du renfort et de la plaque dans leurs pièces respectives. Le complément porte donc la proposition totale de cette revue à **8 vues et 28 pièces fixes**, dont 7 vues historiques et 1 nouveau master.
