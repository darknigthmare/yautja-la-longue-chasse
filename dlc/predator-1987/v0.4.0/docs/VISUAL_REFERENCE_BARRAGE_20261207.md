# Predator 1987 — végétation et fumée du barrage, 7 décembre 2026

Quatre ressources natives guidées par les captures du film : deux effets de fumée, une palme endommagée et un décor de jungle après le barrage. Elles couvrent les concepts `smoke_plumes` et `cut_foliage`. Aucune validation humaine ou fidélité 1:1 n’est déclarée.

## Ressources

| Ressource | Références | Dimensions | Utilisation prévue et limites |
|---|---|---|---|
| [barrage-smoke-puff](../assets/barrage-smoke-puff.png) · [provenance](../art-source/barrage-smoke-puff.json) | [301](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-301.jpg), [304](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-304.jpg) | 1024 × 1536 | Les captures 301 et 304 attestent une fumée courte gris bleuté autour du tir. Son contour complet et ses volutes sont reconstruits ; la capture 304 coupe le haut du panache. Un seul dessin fixe. Apparition, dérive et fondu éventuels relèvent du moteur et ne constituent pas une animation dessinée image par image. Le panache doit rester bref et relié à un événement réel de tir ; aucun effet passif ne prouve une action d’un personnage. |
| [barrage-smoke-haze](../assets/barrage-smoke-haze.png) · [provenance](../art-source/barrage-smoke-haze.json) | [309](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-309.jpg), [312](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-312.jpg) | 1774 × 887 | Les captures 309 et 312 attestent un voile gris bleuté dans la forêt après le barrage. La forme autonome du patch et les ouvertures de transparence sont reconstruites. La sortie est plus dense lorsqu’elle est affichée seule ; le rendu doit rester à faible opacité et ne pas doubler une brume opaque déjà peinte dans le décor. Un seul dessin fixe ; le déplacement et le fondu calculés ne constituent pas un cycle dessiné de fumée. |
| [barrage-cut-palm](../assets/barrage-cut-palm.png) · [provenance](../art-source/barrage-cut-palm.json) | [309](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-309.jpg), [297](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-297.jpg) | 1536 × 1024 | La capture 309 montre des palmes affaissées, tiges rompues et feuillage endommagé derrière Dutch ; 297 apporte un contexte de végétation couchée. Le segment isolé, son extrémité et sa courbure complète sont reconstruits. La section de palme conserve une silhouette végétale précise mais ne reproduit pas une mesure ou un objet complet isolable du film à l’échelle 1:1. Un seul état fixe de végétation endommagée. Il ne prouve pas une trajectoire de chute, des éclats de bois animés ou une destruction physique. |
| [barrage-aftermath-background](../assets/barrage-aftermath-background.png) · [provenance](../art-source/barrage-aftermath-background.json) | [309](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-309.jpg), [312](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-312.jpg) | 1672 × 941 | La capture 309 atteste les troncs et palmes endommagés après le barrage ; 312 confirme la fumée résiduelle. Les distances, densité et positions sont adaptées à un décor de jeu latéral. Le sol horizontal praticable et les marges latérales sont une reconstruction compatible avec jungle-background ; le cadrage du plan du film n’est pas reproduit au pixel près. Le décor contient une faible brume lointaine. La fumée de premier plan reste une ressource distincte dont l’opacité doit être vérifiée en jeu. Un seul décor fixe d’après-barrage, sans animation de troncs qui se rompent ni validation humaine de fidélité canonique. |

## Cadre de production

Le DLC utilise son rendu Canvas 2D latéral existant. Les trois sprites autonomes possèdent un alpha réel ; le décor est volontairement opaque. Les effets ont une texture réaliste douce, sans grille de pixel art imposée. Le fond conserve la composition horizontale et le niveau du sol du décor existant `jungle-background`. Chaque sortie est un seul dessin fixe.

Les PNG sont des copies natives identiques par SHA-256. Aucune découpe, recoloration, modification d’alpha, remise à l’échelle ou conversion ne touche les fichiers livrés. Les bornes `alpha > 16` servent uniquement au placement. Les minuscules valeurs d’alpha aux limites des trois sprites ne dépassent respectivement 1, 2 et 1 sur 255 ; les contours visibles restent à l’intérieur du canevas.

## Références et décisions

61 captures de la galerie ont été téléchargées et inspectées sur planches de contact. Les captures 293,297,301,304,309,312 ont aussi été inspectées en plein format. Les indices identifient les fichiers de la galerie et ne sont pas des timecodes. Les empreintes de ces 61 fichiers sont consignées dans le JSON associé ; les JPEG ne sont pas ajoutés au dépôt.

La capture 309 justifie le nouvel état de décor : des tiges sont rompues, les palmes sont affaissées et une fumée grise masque partiellement la profondeur. Le raccord de jeu reconstruit un espace praticable ; il ne prétend pas mesurer la géométrie du tournage. Les captures 301/304 justifient un panache court près du tir, et 309/312 un voile résiduel.

| Concept gardé ouvert | Observation |
|---|---|
| `forest_hit_splinters` | Les images examinées montrent des dégâts et du feuillage, mais pas de forme isolable assez nette pour de petits éclats de bois en vol. |
| `spent_cases` | Les armes et leurs bandes sont visibles ; aucune douille éjectée isolable n’a été confirmée dans les captures examinées. |
| `foliage_disturbance` | Autour de Hawkins, les captures fixes de végétation ne suffisent pas à établir un cycle précis de feuilles déplacées. |
| `mud_tracks` | Les captures 250,260,270 ne prouvent pas de traces de chaussures boueuses ; ce nom d’inventaire ne constitue pas une preuve visuelle. |
| `falling_branches` | Les captures 432,433,436,438 montrent filet, flash ou jungle ; elles ne permettent pas d’isoler une branche et sa trajectoire de chute. |

## Raccord prévu

Le fond, la palme et le voile résiduel sont destinés à l’état après les tirs du barrage. Le panache court doit apparaître uniquement lors d’un événement réel de tir. La brume peinte dans le fond reste discrète pour permettre un voile supplémentaire de faible opacité. Les phases exactes, la disposition et les observations en navigateur relèvent du raccord runtime et du rapport de livraison ; ce document ne déclare pas leur validation.

## Contrôles

`asset_report.py` a été exécuté séparément sur les quatre sorties avec leurs dimensions exactes ; `--require-alpha` a été appliqué aux trois sprites. Les quatre commandes ont terminé avec le code 0. Une planche sur damier créée avec `build_preview_sheet.py` a été inspectée visuellement : transparence réelle et aucun fond rectangulaire peint. Le voile et le panache restent des images fixes, même si le moteur les déplace ou les fait disparaître.

[Rapport raster](BARRAGE_ASSET_REPORT_20261207.json) · [Données complètes, références et SHA-256](VISUAL_REFERENCE_BARRAGE_20261207.json).
