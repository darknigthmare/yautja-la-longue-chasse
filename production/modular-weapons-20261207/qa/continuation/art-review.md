# Revue artistique de la continuation — 7 décembre 2026

## Portée et conclusion

Revue comparative de six masters, de leurs 35 pièces PNG actuelles, puis du nouveau master V2 du shuriken Wolf. Les anciennes planches `first-four-parts.png` n'ont pas servi à évaluer les corrections. Cette revue n'a modifié ni image, ni découpe, ni catalogue ; ce document est son seul fichier créé.

Les découpes examinées préservent les formes visibles de leurs masters, après correction du fragment Viper gauche décrit ci-dessous. La V2 du shuriken corrige l'absence de transparence dans les six bras, mais elle déplace aussi les rivets et plusieurs contours : elle exige une nouvelle découpe et un nouveau placement des pivots. Aucun de ces constats ne certifie une fidélité canonique 1:1, une échelle physique ou une face cachée. Les statuts `generated-unvalidated` et `not-certified-1-to-1` restent appropriés.

## Défauts corrigés et corrections vérifiées

### Viper gauche : fragment affecté à la mauvaise lame

La première découpe examinée de `viper-wrist-gauntlet-left-neca/upper-blade.png` contenait un triangle provenant du sommet de la lame inférieure. Il formait un composant séparé de 84 pixels à alpha >128, borné dans le master par x1573–1583 / y402–417. Il aurait suivi la mauvaise lame pendant l'animation.

Après recompilation, le triangle a disparu de la lame haute et le sommet complet est revenu sur la lame basse. Les deux PNG corrigés ont été regardés directement. La lame haute corrigée ne comporte plus qu'un composant significatif à alpha >128. SHA-256 vérifié :

`861b9bf36615860980c70c71bc63cdb311a2762d01e5fc7b61f95bd4edffdb55`

### Shuriken Wolf : ajours absents de la V1, présents dans la V2

La photo `references/wolf-wix-detail-1.jpg` montre des racines ajourées : le tissu est visible entre les éléments métalliques. La V1 transformait ces espaces en reliefs métalliques pleins. La comparaison du canal alpha confirme la différence.

| Mesure dans le master natif 1254 × 1254 | V1 | V2 |
| --- | --- | --- |
| SHA-256 | `b0139709c8143acab2840682a6bc4649be4266f2bec88c1a979214139931ef49` | `cf34306e2f34d24f2ef2a6c3d2e7a4c381d04c6f5d8ea5dd03f304f647410182` |
| Cavités fermées de plus de 20 pixels, silhouette définie par alpha >128 | 2 | 14 |
| Cavités dans la poignée | 2 | 2 |
| Cavités dans les six bras | 0 | 12 : deux par bras |

Les ajours V2 sont réellement présents dans le canal alpha ; ce ne sont pas des zones noires opaques. Leur alpha médian est 0 ou 1 selon l'ajour, avec l'anticrénelage sur les bords. Le master V2 conserve un seul composant significatif à alpha >128, sans fragment opaque isolé de plus de 15 pixels détecté.

Master V2 examiné : `/workspace/scratch/f1260f7d1a8f/generated_images/exec-6e9a385c-0995-462b-9a2f-98e263a6904e.png`.

## V2 du shuriken : pivots et contours à reprendre

Les six lames, leurs rivets et la poignée décalée restent reconnaissables. La V2 ne conserve cependant pas exactement les coordonnées de la V1. Repères suivants relevés visuellement dans le canevas natif ; précision indicative de quelques pixels, à affiner par l'intégrateur sur les nouvelles pièces.

| Rivet | Pivot déclaré V1 | Centre visuel approximatif V2 | Conséquence |
| --- | --- | --- | --- |
| Haut gauche | (544, 443) | (530, 444) | Déplacement d'environ 14 px vers la gauche |
| Haut | (758, 470) | (752, 464) | Déplacement d'environ 6 px sur chaque axe |
| Haut droite | (870, 631) | (863, 630) | Déplacement d'environ 7 px vers la gauche |
| Bas droite | (803, 827) | (799, 822) | Déplacement d'environ 4–5 px |
| Bas | (628, 927) | (618, 924) | Déplacement d'environ 10 px vers la gauche |
| Gauche | (417, 554) | (405, 554) | Déplacement d'environ 12 px vers la gauche |

Le centre du bouton de poignée passe approximativement de (535, 744) à (526, 747). Des pointes et des bords de lame ont également changé. La conservation des anciens polygones ou pivots sans nouvel examen risquerait donc de découper une lame ou de la faire tourner autour d'un point décentré.

**État de cette revue : master V2 examiné ; découpes et animation V2 non encore examinées au moment de la rédaction.** Les observations sur les treize pièces du shuriken ci-dessous concernent la V1. La restauration des ajours ne constitue pas une preuve d'identité exacte des contours : certains évidements V2 sont plus rectilignes que les formes triangulaires et courbes visibles sur la photo. L'état complètement fermé, la face opposée et les surfaces masquées restent non documentés.

## Résultats consolidés par arme

| Arme et pièces inspectées | Constat sur les découpes et le mouvement prévu | Limites de fidélité restantes |
| --- | --- | --- |
| Viper droit — gantelet et deux lames, 3 pièces | Aucun fragment opaque isolé attribué à une autre pièce mobile observé. Translation dans l'axe des lames. | Photos NECA en perspective ; dimensions, denture précise et détails gravés non certifiés. |
| Viper gauche — gantelet et deux lames, 3 pièces | Triangle réattribué à la lame basse ; correction directement vérifiée. Translation cohérente. | Les deux masters Viper convergent fortement sur un même dessin de gantelet. Les références identifient les côtés, mais ne valident pas chaque détail des deux faces reconstruites. |
| Ahab trois lames — gantelet et trois lames, 4 pièces | Trois éléments de lame indépendants ; axes cohérents. Le nombre de lames est confirmé par `ahab-review-9.jpg`. Aucun morceau opaque de lame restant dans le gantelet observé. | Les traces éloignées du gantelet ont alpha =1. Mécanisme intérieur, surfaces masquées et dimensions physiques non documentés. |
| Falconer — corps et deux ailes, 3 pièces | Séparation propre des régions visibles. Trois capteurs rouges et dessin général cohérents avec la référence Hot Toys utilisée. Toutes les articulations restent `fixed`. | Projection reconstruite depuis une vue oblique. Les points de séparation ne prouvent pas des charnières canoniques. Cette version ne valide pas la variante NECA. |
| Wolf combistick — 9 pièces | Transitions visibles suivies : poignée, tubes, colliers, tiges fines et pointes. Axes de translation alignés. Les deux évidements des pointes sont réellement transparents. Aucun fragment mobile mal affecté observé. | Course télescopique de démonstration ; sections cachées et état totalement rétracté non attestés par les photos. Gravures et dimensions restent à comparer. |
| Wolf shuriken V1 — moyeu, six bras fixes et six lames, 13 pièces | Pivots V1 placés sur les rivets visibles V1. Aucun fragment opaque isolé attribué à une autre lame mobile observé. | Ajout des vrais ajours nécessaire : corrigé dans le master V2. Le moyeu V1 conserve quelques bandes des racines fixes, notamment vers x455–515 / y531–570 ; séparation anatomique perfectible, sans erreur de mouvement tant que ces bras restent `fixed`. |

## Transparence, échelle et limites de la méthode

De faibles résidus alpha subsistent loin des silhouettes. Par exemple, le master Viper droit contient 24 993 pixels d'alpha 1–31 ; sa silhouette à alpha >16 est bornée par x26–1507 / y319–701, tandis que son rectangle contenant tout alpha >0 s'étend jusqu'à y33–1024. Ces résidus expliquent des rectangles de découpe très grands. Ils ne doivent pas être confondus avec des fragments opaques attribués à une mauvaise pièce. Pour Ahab, les marques isolées vérifiées au-delà du gantelet ont uniquement alpha =1.

La préservation des pixels et la recomposition d'un master à `sourceScale: 1` évaluent la cohérence interne de ses pièces. Elles ne prouvent pas l'identité du master avec un accessoire de film, une sculpture commerciale ou une dimension physique. Les photos exploitées sont obliques, parfois partiellement masquées, et ne documentent pas toutes les faces. La revue n'a pas certifié le mécanisme fermé ni les surfaces qui devraient apparaître au cours d'une grande rotation.

## Références réellement utilisées

Les noms locaux ci-dessous sont dans `/workspace/scratch/f1260f7d1a8f/references/`.

| Élément | Photographies locales | Provenance |
| --- | --- | --- |
| Viper droit et gauche | `1300-Viper1.jpg`, `1300-Viper4.jpg`, `1300-Viper5.jpg`, `1300-Viper.jpg` | [Galerie officielle NECA, Series 12 Viper](https://store.necaonline.com/blogs/behind-the-scenes/closer-look-viper-predator-action-figure-from-series-12) |
| Ahab, trois lames | `ahab-review-9.jpg` | [Photographies de la figurine Ultimate Ahab, FigureFan Zero](https://figurefanzero.com/2019/02/01/predator-ultimate-ahab-by-neca/) ; [annonce officielle NECA](https://store.necaonline.com/blogs/news/shipping-this-week-ultimate-ahab-ultimate-dream-sequence-jason-and-chucky-thanos-groot-head-knockers-1) pour la provenance de l'édition |
| Falconer, édition Hot Toys | `falconer-drone-1.jpg` | [Photographie de l'accessoire détaché, Machinegun](https://www.machinegun.fr/drone-de-surveillance-de-falconer-predator-bronze-p-53247) |
| Wolf combistick | `wolf-review-combi2.jpg` | [Photographies de la figurine Cleaner Wolf, JackJackV12](https://jackjackv12.wixsite.com/mysite-2/hot-toys-cleaner-wolf-predator) |
| Wolf shuriken, comparaison V1/V2 | `wolf-wix-detail-1.jpg` | [Photographies de la figurine Cleaner Wolf, JackJackV12](https://jackjackv12.wixsite.com/mysite-2/hot-toys-cleaner-wolf-predator) |

Les photographies de collectionneurs et de revendeur servent ici de références visuelles des objets qu'elles montrent. Elles ne constituent pas une preuve des dimensions ou de chaque mécanisme du modèle de cinéma.

## Complément du 7 décembre 2026 — contrôle final des découpes V2 actives

Contrôle effectué après le signal de fin de recompilation de l'intégrateur et son dernier affinement des frontières entre bras fixes et moyeu. Cette section complète l'historique V1/V2 ci-dessus : la mention antérieure de découpes V2 non encore examinées décrivait l'état de la première revue, désormais complétée par ce contrôle.

Le master actif est bien la V2 de SHA-256 `cf34306e2f34d24f2ef2a6c3d2e7a4c381d04c6f5d8ea5dd03f304f647410182`. Les treize PNG actifs de `public/assets/modular-weapons/wolf-shuriken-avpr/` ont été regardés : les six lames mobiles, les six bras fixes et le moyeu. Le SHA-256 de chaque PNG correspond à celui du manifeste actif `app/game/data/modularWeaponKits.json`.

### Six lames et pivots

| Pièce mobile V2 | Pivot actif dans le master natif | Alpha du rivet au pivot | Résultat de l'inspection |
| --- | --- | --- | --- |
| `blade-upper-left` | (531, 444) | 253 | Lame et rivet propres à cette pièce ; un seul composant significatif |
| `blade-upper` | (751, 463) | 253 | Lame et rivet propres à cette pièce ; un seul composant significatif |
| `blade-upper-right` | (863, 630) | 253 | Lame et rivet propres à cette pièce ; un seul composant significatif |
| `blade-lower-right` | (799, 824) | 253 | Lame et rivet propres à cette pièce ; un seul composant significatif |
| `blade-lower` | (617, 925) | 253 | Lame et rivet propres à cette pièce ; un seul composant significatif |
| `blade-left` | (405, 553) | 253 | Lame et rivet propres à cette pièce ; un seul composant significatif |

Dans ce contrôle, « significatif » désigne un composant connexe d'au moins 16 pixels à alpha >128. Les six centres déclarés correspondent visuellement aux centres des rivets du nouveau master. Aucun fragment opaque isolé significatif ni aucune portion identifiable d'un bras voisin n'a été observé sur les six pièces mobiles. Les ajours des bras fixes sont conservés dans les PNG correspondants. Aucune nouvelle correction de découpe n'a été demandée à l'intégrateur à l'issue de ce contrôle.

### Limites maintenues après intégration

Ce contrôle porte sur les pixels, les raccords visibles à la pose du master et le placement des pivots. Il ne valide pas une séquence de repli complète. Le manifeste ne propose qu'une démonstration de rotation de **−12° à 0°** autour de chaque rivet ; la revue n'a pas inspecté toutes les images de cette animation. Les surfaces cachées sous les raccords ne sont pas dessinées et peuvent apparaître lors d'une rotation. Les racines restent déclarées `fixed`, sans nouvelle articulation canonique attestée.

La présence des vrais ajours corrige le défaut structurel majeur relevé en V1. La forme exacte de ces ajours, la texture, les proportions issues de la projection et la face opposée restent à valider face à d'autres références. La cohérence de découpe interne ne transforme donc pas la V2 en reproduction canonique certifiée 1:1.

## Réserve de couverture du 7 décembre 2026 — canons d'épaule Wolf

La [fiche officielle Sideshow / Hot Toys Wolf Heavy Weaponry, MMS443](https://www.sideshow.com/collectibles/aliens-vs-predator-requiem-wolf-predator-heavy-weaponry-hot-toys-903149/), relue pendant ce complément, annonce deux canons d'épaule. Cette quantité ne correspond pas au nombre de canons actuellement livré par le modèle `wolf-plasma-caster-avpr`.

Le registre historique `research/films-neca.json` décrit un « Canon complet, support articulé » et conditionne une variante gauche/droite à l'établissement d'une géométrie distincte. La spécification et le catalogue actuels livrent **un modèle unitaire** : une fixation `mount-base`, un bras `support-arm`, un élément `cannon`, un seul ancrage `shoulder-cannon` et une seule bouche `muzzle`. Le profil dans `app/game/systems/weaponModelGameplay.ts` ne définit aucun double tir propre à Wolf ; il conserve le `burstCount: 1` par défaut.

En conséquence, le statut de kit disponible vaut pour **ce canon unitaire et son support visible**. Il ne prouve ni un second côté documenté, ni la géométrie de sa fixation, ni le montage et l'usage simultanés des deux canons. Ces aspects restent non couverts par ce kit ; aucun deuxième canon ni duo livré ne doit en être déduit. Cette réserve précise la portée de l'entrée existante et **ne modifie pas l'inventaire historique de 103 candidats**.
