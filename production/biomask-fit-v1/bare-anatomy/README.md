# Revérification des biomasks sans équipement — 10 décembre 2026

Suite de ce chantier : [audit complémentaire, corrections de l’éditeur et inventaire
des combinaisons à revoir](../audit-20261210/README.md). Le nouveau passage complet
est `bare-audit-final-20261210/report-all.json`. Le présent document et
`bare-final-20261210` conservent le contexte de la première revérification.

Les essais ont été refaits avec **les pièces anatomiques sélectionnées et, lorsqu’il est porté, le biomask seul**. La demande était d’enlever l’armure et les autres éléments susceptibles de masquer un défaut de taille, de position ou de pivot. Le précédent montage d’essai retirait certaines couches dans l’aperçu DOM, alors que le Canvas conservait encore de l’équipement : cette comparaison ne permettait pas une inspection anatomique équivalente.

Cette révision part du commit `c8345f74a01ef491f1145fd20d71f72c0cf04766`, qui contient déjà le système d’ajustement de la PR #309. Elle ajoute un mode d’inspection aux deux vrais rendus et corrige les défauts constatés pendant cette nouvelle inspection. **Elle ne crée aucune nouvelle calibration de production et ne certifie pas la fidélité artistique 1:1 de chaque couple masque/tête.**

## Ce qui est affiché

`inspectionMode="biomask"` est une option temporaire du rendu. Elle conserve les quinze pièces anatomiques d’origine, leur pose, leurs placements et le réglage du biomask actif. Elle ne modifie ni l’apparence possédée, ni l’équipement sauvegardé, ni les profils d’ajustement.

Les deux rendus excluent les couches séparées d’armure, de filet, de dreadlocks, de couronne, de cape, de gantelets, d’armes, de backpack, de fourreau et de trophées. Les pigments, décalcomanies, usures, yeux lumineux et autres effets sont également écartés. Les filtres de peau historiques sont conservés de la même façon dans les deux rendus. Les substitutions de mains et de corps pour une monture, ainsi qu’une image temporaire de masque, ne remplacent pas l’anatomie inspectée.

Un masque fermé utilise toujours la tête avec les mandibules repliées prévue par le système. Un viseur ouvert conserve la tête découverte. L’inspection ne force donc pas une tête ouverte sous une coque fermée. Si une pièce anatomique modulaire manque, elle reste signalée comme manquante : le rendu ne substitue pas silencieusement une autre anatomie.

Les détails déjà peints dans une image anatomique restent présents. Des variantes modulaires possèdent notamment un casque, un vêtement ou une structure mécanique dans leur image de tête ou de torse. Cacher les équipements séparés ne peut pas produire une anatomie nue à partir de ces images. Le cas modulaire photographié ici, `observations-spiked-tail`, dispose de pièces adaptées à cette inspection ; cela ne qualifie pas les autres variantes.

## Comparatifs finaux

La pose, le zoom et la caméra sont identiques entre les états comparés. Les vues rapprochées placent l’aperçu DOM à gauche et le Canvas à droite. Les planches de six corps assemblent les captures DOM des gabarits en entier ; chaque cellule fait également l’objet des vérifications Canvas.

![Six gabarits avec leur tête découverte, sans équipement séparé](bare-final-20261210/all-six-gabarits-corps-entier-tete-nue.jpg)

![Les mêmes six gabarits avec le biomask Jungle](bare-final-20261210/all-six-gabarits-corps-entier-jungle.jpg)

Les clés de gabarit sont distinctes, mais Young et Huntress réutilisent actuellement le dessin de tête de référence Classic. Les six clés ne représentent donc pas six dessins de tête de référence différents. Les silhouettes visibles permettent de repérer les couples qui nécessitent un réglage artistique spécifique ; les tests ne remplacent pas ce réglage.

## Défauts trouvés et corrigés

| Constat | Correction | Preuve et limite |
| --- | --- | --- |
| Un fragment de l’ancienne mâchoire restait dans l’image du bras avant d’Elder. | Découpe commune aux rendus DOM et Canvas de 47 pixels à alpha non nul. | Les 1 767 pixels du composant principal du bras sont conservés. L’image source reste intacte. |
| Le même type de fragment restait sur Feral. | Découpe commune de 16 pixels à alpha non nul. | Les 1 852 pixels du composant principal du bras sont conservés. L’image source reste intacte. |
| La vue rapprochée du Super avec une tête `legacy-clan` coupait le bord du biomask Jungle. | Caméra élargie à 320 × 264 pixels CSS, toujours à un grossissement de 2. | Chaque pixel non transparent du masque est maintenant contrôlé dans les limites visibles des deux rendus. Aucune proportion du masque n’a été modifiée pour le faire entrer dans l’image. |

La découpe Super existante est conservée. L’analyse des pixels et des composantes connexes est disponible dans [alpha-island-analysis.json](alpha-island-analysis.json) et dans le test dédié. Une ligne claire connectée au torse d’Elder reste une question de dessin source ; elle n’a pas été effacée sur une supposition.

Exemples après correction : [Elder découvert](bare-final-20261210/all-reference-elder-tete-nue.jpg), [Feral découvert](bare-final-20261210/all-reference-feral-tete-nue.jpg), [Super legacy avec le masque entier](bare-final-20261210/all-legacy-super-jungle-essai.jpg), [Spiked Tail modulaire](bare-final-20261210/all-spiked-tail-masque.jpg), [interface mobile](bare-final-20261210/all-mobile-anatomie-et-reglage.jpg).

## Résultats vérifiés

| Vérification | Résultat |
| --- | --- |
| Tests Node de profils, rendus, inspection, retargeting et sockets historiques | **37 réussis, 0 échec, 0 ignoré** : 35 dans le groupe principal et 2 dans le groupe historique. |
| Groupes de vérification dans le navigateur | **17 réussis**. |
| Captures finales | **42**, avec les sources et empreintes enregistrées. |
| Ressources originales distinctes chargées | **123** ; aucune ressource absente et aucun cas ignoré. |
| Contrôles de couches | **55**, avec sources anatomiques effectivement chargées et matrices DOM/Canvas comparées. |
| Cas portant un masque avec contrôle de cadrage | **30** ; la plus petite marge mesurée est d’environ 8,92 pixels CSS. |
| Erreurs JavaScript, HTTP et requêtes échouées | **0**. |
| Syntaxe du script de capture et ESLint des quatre fichiers ciblés | Réussis. |
| TypeScript local, projet `tsconfig.biomask-fit-v1.json` | **Non terminé** : processus arrêté avec le code 137, sans diagnostic. Ce résultat n’est pas un succès de compilation. |

Les scénarios couvrent les six gabarits en styles `reference` et `legacy-clan` avec le masque Jungle, les états tête découverte/masque porté, des poses de course et de saut dans les deux orientations, le viseur Feral ouvert sur Super, la variante modulaire Spiked Tail, les réglages indépendants par couple, la sauvegarde/relecture du normaliseur, la remise à zéro du seul couple actif et les commandes mobiles au clavier. City sert au contrôle d’indépendance sans capture dédiée. Les poses animées sont échantillonnées à la phase 0,37 ; aucune validation de toutes les images d’animation n’est revendiquée. Le contrôle mobile porte sur une fenêtre de 390 × 844 pixels.

Le navigateur utilise les vrais `BiomaskFitEditorV1`, `HunterRigPreview` et `drawTraversalAvatarV246` dans une fixture dédiée. Chaque capture vérifie le chargement effectif des quinze couches anatomiques et du masque éventuel, l’absence des couches interdites et la correspondance des sources et matrices. La tolérance de comparaison des matrices CSS est de 0,001 unité du rig. Le contrôle de cadrage porte sur l’alpha réel du masque, et non sur les marges transparentes de son fichier.

Les empreintes SHA-256 des onze fichiers sources enregistrés et des 42 captures finales ont été comparées aux fichiers présents après le dernier passage. Les 123 images d’entrée correspondent aux blobs Git d’origine ; aucune image n’a été régénérée pour ces essais.

Preuves : [verification.json](verification.json), [rapport navigateur final](bare-final-20261210/report-all.json), [tests principaux](unit-tests.log), [tests des sockets](legacy-sockets.log), [journal navigateur](browser-final.log), [état du contrôle TypeScript](local-typecheck.json).

## Limites de qualification

- Les valeurs déplacées dans l’éditeur pendant les essais servent à tester les réglages, leur indépendance et leur persistance. Elles ne sont pas ajoutées au catalogue de calibrations de production.
- Le bon raccord DOM/Canvas ne démontre ni l’absence de toute intersection anatomique ni une fidélité artistique 1:1. L’inspection porte sur un rendu 2D ; elle ne mesure pas un volume physique de casque ou des vues avant/arrière inédites.
- Les collisions de gameplay et les contacts avec les dreadlocks, armures et accessoires ne sont pas évalués par cette série réalisée sans ces éléments.
- Tous les masques et toutes les variantes modulaires n’ont pas été photographiés individuellement. Les poses de course et de saut documentées ne constituent pas une revue de chaque frame de chaque animation.
- Certains dessins `legacy-clan` sont plus pixelisés que les masques récents. Cette différence de style appartient aux ressources, pas à une différence de zoom entre les deux rendus.
- Le jeu complet, `GameClient`, et la version déployée n’ont pas été parcourus dans cette fixture. Le workflow ciblé a été mis à jour pour les nouveaux fichiers et tests ; son résultat distant doit être lu sur la PR.

## Reproduction

Depuis un checkout du projet avec ses dépendances et un Chromium disponible :

```bash
node --test --test-concurrency=1 tests/biomask-fit-profiles-v1.test.mjs tests/biomask-modular-fit-v1.test.mjs tests/biomask-native-render-fit-v1.test.mjs tests/biomask-inspection-v1.test.mjs tests/user-hunter-part-fit-v251.test.mjs
node --test --test-name-pattern='every wearable|full shells' tests/biomask-socket-fit.test.mjs
node --check scripts/qa-biomask-fit-v1.mjs
BIOMASK_QA_PHASE=all BIOMASK_QA_RUN_ID=bare-new-run CHROMIUM_PATH=/path/to/chromium node scripts/qa-biomask-fit-v1.mjs
```

Le script accepte aussi `BIOMASK_QA_LAUNCH_CONFIG`, chemin vers un JSON contenant `executablePath` et les `args` du navigateur. Le passage final emploie Chromium `158.0.8127.0` ; les paramètres effectivement utilisés figurent dans son rapport. Les phases `primary`, `remaining`, `matrix` et `modular` peuvent être lancées séparément. Chaque passage écrit dans un répertoire nommé et refuse de remplacer un rapport de phase existant.

Les premières captures sans équipement sont conservées dans `bare-primary-20261210`, `bare-remaining-20261210`, `bare-matrix-20261210` et `bare-modular-20261210`. Elles montrent l’état **avant** les deux nouvelles découpes et l’élargissement du cadrage. Leur index est [verification-before-corrections.json](verification-before-corrections.json). Seul `bare-final-20261210/report-all.json` constitue le passage complet après ces corrections.
