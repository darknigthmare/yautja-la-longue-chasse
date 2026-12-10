# V277 — Visibilité des carcasses attachées

**PASS : 13 contrôles natifs dans `attempt04`.** Cette preuve compare deux rendus de scène contrôlée à 1 280 × 720, avec les mêmes ressources et les mêmes états. Le parcours du composant monté est documenté séparément ; ces images ne sont pas un parcours de campagne.

## Changement vérifié

La carcasse déjà attachée est dessinée après le chasseur, avant les occludeurs de décor. Le sol, le portage, le hissage et la cible d’un geste de découpe ou de prélèvement restent dans la passe arrière, pour conserver les mains et les outils au premier plan. Un clip de présentation soustrait les plateformes solides et les couvertures intactes ; deux obstacles qui se chevauchent ne rouvrent pas leur intersection.

Le support conserve sa position réelle. Dans cette scène, le crochet est à **(1 140, 482)** et le centre du chasseur à **1 136** : le corps était presque exactement derrière lui. Le tronc est dessiné avant les rites ; son illustration étendue ne constitue pas un obstacle supplémentaire. Aucun socket, volume de collision, geste, reçu ni texte n’est déplacé.

## Comparaisons

Quatre entrées visuelles : [suspension à droite](attempt04/01-right.png), [suspension à gauche](attempt04/02-left.png), [gore réduit](attempt04/04-reduced-gore.png), [extraction réellement tournée à gauche](attempt04/08-extraction-left.png). Les planches agrandissent le même cadrage par deux, sans interpolation.

| État contrôlé | Corps : avant → après | Câble : avant → après |
| --- | ---: | ---: |
| Orientation droite | 54 → 404 | 186 → 189 |
| Orientation gauche | 76 → 409 | 186 → 189 |
| Mouvements réduits | 56 → 369 | 174 → 174 |
| Gore réduit | 110 → 581 | 188 → 190 |
| Après prélèvement de la tête | 54 → 376 | 186 → 189 |
| Chasseur écarté | 401 → 408 | 186 → 189 |

Ces nombres comptent les pixels modifiés par la présence de la carcasse dans deux zones fixes de l’image native : corps 35 × 51 et câble 16 × 38. Ils mesurent une présence visible, pas la qualité perceptuelle ou artistique.

Les poses, coordonnées et nombres de corps/reçus sont identiques avant/après. L’extraction à droite, l’extraction à gauche et le dépeçage conservent **exactement les mêmes pixels**. Les deux prélèvements sont observés à 71,43 % du geste, avec `fieldwork.facing` respectivement `1` et `-1` ; la comparaison vérifie que la nouvelle couche ne recouvre pas le composite existant des mains, de la tête et de la colonne.

Le contrôle des obstacles retire 193 pixels visibles : **0 pixel traverse l’union des obstacles**, et **0 pixel extérieur n’est modifié**. La disparition du couvert restaure exactement l’image sans obstacle. Les plateformes non solides, les rectangles invalides et les obstacles lointains ne masquent pas le corps. Ce cas injecte la géométrie après l’attachement et observe le rendu sans simulation ; il ne valide pas un nouvel état physique autorisé.

## Sources et limites

[Rapport final et empreintes](attempt04/report.json) : Chromium 158.0.8127.0, Canvas CPU explicite, **65 assets chargés, aucune ressource manquante, aucune erreur de page**. Les deux fichiers comparés viennent du commit V276 `16c05dc941aa4b8bcd0e7367a39f794fac069699` puis du travail V277. Toutes les dépendances communes ont la même empreinte ; seuls HuntCanvas et le module de présentation diffèrent entre les bundles. Les snapshots exacts du driver et de la fixture sont conservés dans chaque tentative.

Le setup enregistre une proie vaincue par `damageEnemy`, puis place cet unique corps à un socket réel avec un état contrôlé déjà attaché. Les gestes actifs sont admis par le rite natif et observés à une valeur de leur horloge. Aucun temps de simulation ne défile pendant la comparaison.

Le marqueur natif **« Plaque d’unité »** reste superposé à cette zone. Son losange explique les 170 pixels différents lorsque le chasseur est écarté : la nouvelle passe restitue aussi des pixels auparavant recouverts par ce marqueur. L’illustration du tronc, le joueur et les annotations rendent encore la zone chargée. Ces cadres prouvent l’amélioration de visibilité et la conservation des couches actives ; ils ne constituent pas une validation artistique complète de la tête, de la colonne ou du corps.

## Historique conservé

| Tentative | Résultat et portée |
| --- | --- |
| `attempt01` | Non concluante : la fixture demandait 12 assets de secteurs lointains inutiles à la scène. Chargement remplacé par le culling natif des décors réellement visibles. |
| `attempt02` | Les cinq contrôles de visibilité passent ; une assertion trop forte attendait une image entièrement identique après éloignement du joueur, sans prendre en compte le marqueur secondaire. Aucun défaut de géométrie constaté. |
| `attempt03` | 13 assertions passent, mais l’inspection révèle que le simple `player.facing=-1` ne crée pas un geste gauche : le rite se tourne vers sa proie. Preuve remplacée par `attempt04`. |
| **`attempt04`** | **Référence finale, 13/13.** Le setup place réellement le joueur de l’autre côté pour le prélèvement gauche et vérifie l’orientation du geste. |

Les résultats historiques ne sont pas additionnés aux 13 contrôles finaux. Les preuves V275 et V276 sont intactes. Les six tests unitaires V277 et les vingt tests existants de sang/rites passent ; le lint des quatre fichiers de cette sous-tâche ne signale aucun avertissement.
