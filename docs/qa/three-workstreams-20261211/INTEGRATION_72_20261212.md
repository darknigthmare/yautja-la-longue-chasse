# Campagne et essais de développement · 12 décembre

Cette [version du jeu](https://github.com/darknigthmare/yautja-la-longue-chasse/commit/be3427a74938b11b70f6317072d0f26d4c1d1fd3) reprend les [parcours de campagne](REPRISE_20261212.md) et les [72 poses du chapitre 23](FPS_72_20261212.md). Le [classeur](../../../production/BIBLE_CONTINUATION_20261210.xlsx) décrit 10 lots et 19 PR. Le suivi R7 de 246 lignes conserve 18 états partiels et 228 points à commencer. Aucun de ces états ne vaut homologation de l’illustration ou de la campagne.

## Rejouer les changements

1. Dans `/dev`, chercher « FPS 72 poses ». Passer du mode mobile au poste fixe avec chaque famille de mains, comparer le mouvement au repos, les gestes et le cadrage en portrait. Vérifier la reprise dans les Îles avec les événements V284.

2. Ouvrir `/dev?lieu=dev-regional-watch` puis sélectionner les dix clans. Confirmer le rapport et revenir à l’attente. En campagne, le changement de tenue suit l’écriture durable du rapport. Dans le comparateur, l’enquête est préparée.

3. En réserve, comparer les noms visibles à 390 px en présence de plusieurs compagnons. Vérifier qu’aucun texte ne couvre les commandes ou une silhouette. Les cas de non-régression mesurent deux hauteurs de fenêtre, 312 et 366 px, sans réduire la police.

4. Vérifier la correspondance des mains peintes avec le geste du filet. La sonde lit aussi les surfaces colorées après leur chargement. Les points d’ancrage des personnages et le seuil du contrôle restent identiques.

5. Recharger une partie avec un couvre-bouche Skinner V3. Contrôler que les deux positions reprennent leurs pigments et que la pièce de torse reste facultative. Au camp, déposer puis retirer une dose du stock régional et vérifier la quantité après rechargement.

## Provenance et limites

Les [contrôles du candidat précédent](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48969561337) ont réussi sur 290c2621 avec 956 résultats Node et dix recettes navigateur. Le [contrôle de son inventaire](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48969561271/job/150617021587) a également réussi. Ces résultats portent sur 39 poses. Les autres workflows de cette révision ont relevé des erreurs distinctes, notamment dans le chargement partiel des scènes.

Sur be3427a7, le [générateur officiel](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48975562806) recense 8917 entrées. Le [détail de la revue](../current-integration-20261208/bible-continuation-20261210/source-be3427a7/independent-review.json) compare leurs chemins et leurs empreintes au précédent inventaire. Les deux reçus de pigments de l’arsenal confirment les empreintes des 51 PNG de repli. La [qualification ciblée](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48975551606) et ses [résultats datés](../current-integration-20261208/bible-continuation-20261210/source-be3427a7/targeted-evidence.json) sont distincts des vérifications globales de la [PR 328](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/328). Les contrôles de scènes complètes, du matériel et de la fidélité visuelle demandent une vérification séparée.

Le [contrôle de la réserve, de la forge et des régions](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48975883007) a réussi les 74 tests de scènes et de placement. Les parcours V264, V265 et V266 totalisent 75 scénarios et 48 captures. Les [résultats détaillés](../current-integration-20261208/bible-continuation-20261210/source-be3427a7/regional-and-forge-e5e32519.json) portent sur e5e32519. Le test supplémentaire vérifie que la tenue de remplacement des guetteurs reste chargée par le composant qui la possède. Ce test n’est pas une entrée de l’inventaire. Les correctifs couvrent les images réclamées par les parcours de développement, de la clinique, du camp, de la réserve, de la première personne et du château. Ils préservent les erreurs de requête et les contrôles d’identité. Une ressource présente dans Git peut encore manquer dans une scène particulière.

Le [relevé des branches](../current-integration-20261208/bible-continuation-20261210/source-be3427a7/branches-20261212.json) se limite à la date indiquée. La version f5e3425e de la PR 323 est incluse. Le commit e60e4fc2, qui modifie entre autres les comportements FPS, reste à intégrer séparément. Les écarts [319](ecart-pr-319-20261212.json), [330](ecart-pr-330-20261212.json) et [331](ecart-pr-331-20261212.json) restent ouverts.
